import crypto from "node:crypto";
import fs from "node:fs/promises";

const API = "https://api.elevenlabs.io/v1/text-to-speech";
const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb";
const CACHE_DIR = new URL("../../.tts-cache/", import.meta.url);
const USAGE_FILE = new URL("elevenlabs-usage.json", CACHE_DIR);
const memory = new Map();
const inflight = new Map();
let running = 0;
const waiting = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function withSlot(task) {
  const limit = Math.max(1, Number(process.env.ELEVENLABS_CONCURRENCY || 2));
  if (running >= limit) await new Promise((resolve) => waiting.push(resolve));
  running += 1;
  try { return await task(); } finally { running -= 1; waiting.shift()?.(); }
}

async function addUsage(chars) {
  let usage;
  try { usage = JSON.parse(await fs.readFile(USAGE_FILE, "utf8")); } catch { usage = null; }
  const month = new Date().toISOString().slice(0, 7);
  if (!usage || usage.month !== month) usage = { month, chars: 0 };
  usage.chars += chars;
  try { await fs.mkdir(CACHE_DIR, { recursive: true }); await fs.writeFile(USAGE_FILE, JSON.stringify(usage)); } catch { /* informational */ }
}

async function readDisk(key) { try { return await fs.readFile(new URL(key + ".mp3", CACHE_DIR)); } catch { return null; } }
async function writeDisk(key, audio) {
  try { await fs.mkdir(CACHE_DIR, { recursive: true }); await fs.writeFile(new URL(key + ".mp3", CACHE_DIR), audio); }
  catch (error) { console.warn("Could not save the voice cache:", error.message); }
}
function remember(key, audio) { if (memory.size >= 200) memory.delete(memory.keys().next().value); memory.set(key, audio); }

export function normalizeElevenLabsError(error) {
  const status = Number(error?.status || 0);
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "");
  if (code === "quota_exceeded" || code === "credits_exhausted" || code === "free_users_not_allowed" || status === 402 || status === 429 || /quota|credit.{0,20}(used|exceed|limit)|free_users_not_allowed/i.test(message)) {
    return { kind: "limit", message: "The ElevenLabs voice limit has been reached.", detail: message };
  }
  if (status === 401 || status === 403 || code === "free_users_not_allowed" || code === "missing_permissions" || /api.?key|unauthori[sz]|forbidden|invalid voice/i.test(message)) {
    return { kind: "config", message: "The ElevenLabs voice is not configured correctly.", detail: message };
  }
  if (status >= 400 && status < 500) return { kind: "blocked", message: "ElevenLabs refused this text.", detail: message };
  return { kind: "busy", message: "The ElevenLabs voice is busy.", detail: message };
}

async function callElevenLabs(text, voiceId, model, apiKey, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(API + "/" + encodeURIComponent(voiceId) + "?output_format=mp3_44100_64", {
      method: "POST", headers: { "Content-Type": "application/json", "xi-api-key": apiKey },
      body: JSON.stringify({ text, model_id: model }), signal: controller.signal,
    });
    if (!response.ok) {
      const raw = await response.text();
      let detail = raw.slice(0, 300);
      try { const parsed = JSON.parse(raw).detail; detail = typeof parsed === "string" ? parsed : JSON.stringify(parsed || ""); } catch { /* text detail */ }
      const error = new Error("ElevenLabs error " + response.status + ": " + detail);
      error.status = response.status; error.code = detail; throw error;
    }
    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.length) { const error = new Error("ElevenLabs returned no audio"); error.emptyAudio = true; throw error; }
    return audio;
  } finally { clearTimeout(timer); }
}

export async function synthesizeElevenLabsSpeech({ text, lang = "tamil" }) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  const model = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
  const timeoutMs = Number(process.env.ELEVENLABS_TIMEOUT_MS || 30000);
  const key = crypto.createHash("sha1").update("elevenlabs|" + model + "|" + voiceId + "|" + lang + "|" + text).digest("hex");
  const mime = "audio/mpeg";
  if (memory.has(key)) return { ok: true, audio: memory.get(key), mime, cached: true };
  const saved = await readDisk(key);
  if (saved) { remember(key, saved); return { ok: true, audio: saved, mime, cached: true }; }
  if (!apiKey) return { ok: false, kind: "config", message: "ELEVENLABS_API_KEY is missing in .env" };
  if (inflight.has(key)) return inflight.get(key);
  const job = withSlot(async () => {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const audio = await callElevenLabs(text, voiceId, model, apiKey, timeoutMs);
        await addUsage([...text].length); remember(key, audio); await writeDisk(key, audio);
        return { ok: true, audio, mime, cached: false };
      } catch (error) {
        lastError = error;
        const normalized = normalizeElevenLabsError(error);
        if (normalized.kind !== "busy" || attempt === 1) return { ok: false, ...normalized };
        await sleep(1000);
      }
    }
    return { ok: false, ...normalizeElevenLabsError(lastError) };
  }).finally(() => inflight.delete(key));
  inflight.set(key, job);
  return job;
}
