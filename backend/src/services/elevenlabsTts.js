// Realistic speech from ElevenLabs. The free plan needs NO credit card:
// 10,000 credits a month (about 1 credit per character, roughly 10 minutes of speech), reset every
// month, free for personal / non-commercial use. Check elevenlabs.io/pricing for the current numbers.
// Same job as sarvamTts.js / edgeTts.js, so routes/tts.routes.js can use any of them.
//
// .env:
//   TTS_PROVIDER=elevenlabs
//   ELEVENLABS_API_KEY=your-key                 (elevenlabs.io > your name > API keys)
//   ELEVENLABS_VOICE_ID=voice-id                (elevenlabs.io > Voices > pick a voice > copy its ID)
//   ELEVENLABS_MODEL=eleven_multilingual_v2     (optional)
//   ELEVENLABS_CONCURRENCY=2                    (optional: how many requests run at the same time)
//
// Every sentence is saved in backend/.tts-cache/, so a sentence that was spoken once is never
// sent again (it survives a server restart) and costs no credits.

import crypto from "node:crypto";
import fs from "node:fs/promises";

const API = "https://api.elevenlabs.io/v1/text-to-speech";
const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb"; 
const CACHE_DIR = new URL("../../.tts-cache/", import.meta.url);
const USAGE_FILE = new URL("elevenlabs-usage.json", CACHE_DIR);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const memory = new Map();
const MAX_MEMORY = 200;
const inflight = new Map();

// The free plan only allows a few requests at the same time, so extra ones wait here
// instead of failing with "too many concurrent requests".
let running = 0;
const waiting = [];

async function withSlot(task) {
  const limit = Math.max(1, Number(process.env.ELEVENLABS_CONCURRENCY || 2));

  if (running >= limit) await new Promise((resolve) => waiting.push(resolve));
  running += 1;

  try {
    return await task();
  } finally {
    running -= 1;
    const next = waiting.shift();
    if (next) next();
  }
}

// ---------- characters used this month (only to show how much of the free credit is gone) ----------

let usage = null; // { month, chars }
const monthNow = () => new Date().toISOString().slice(0, 7);

async function addUsage(chars) {
  try {
    if (!usage) usage = JSON.parse(await fs.readFile(USAGE_FILE, "utf8"));
  } catch {
    usage = null;
  }

  if (!usage || usage.month !== monthNow()) usage = { month: monthNow(), chars: 0 };
  usage.chars += chars;

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(USAGE_FILE, JSON.stringify(usage));
  } catch {
    // the counter is only for information
  }

  console.log(`ElevenLabs voice: about ${usage.chars} characters used this month (the free plan has 10,000)`);
}

// ---------- audio cache ----------

async function readDisk(key) {
  try {
    return await fs.readFile(new URL(`${key}.mp3`, CACHE_DIR));
  } catch {
    return null;
  }
}

async function writeDisk(key, audio) {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(new URL(`${key}.mp3`, CACHE_DIR), audio);
  } catch (error) {
    console.warn("Could not save the voice cache:", error.message);
  }
}

function remember(key, audio) {
  if (memory.size >= MAX_MEMORY) memory.delete(memory.keys().next().value);
  memory.set(key, audio);
}

// ---------- one request ----------

async function callElevenLabs(text, voiceId, model, apiKey, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API}/${encodeURIComponent(voiceId)}?output_format=mp3_44100_64`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": apiKey },
      body: JSON.stringify({ text, model_id: model }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const raw = await response.text();
      let status = "";
      try {
        const detail = JSON.parse(raw).detail;
        status = (detail && (detail.status || detail.code)) || "";
      } catch {
        // not JSON
      }

      const error = new Error(`ElevenLabs error ${response.status} ${status}: ${raw.slice(0, 300)}`);
      error.status = response.status;
      error.code = status;
      throw error;
    }

    const audio = Buffer.from(await response.arrayBuffer());
    if (!audio.length) throw new Error("ElevenLabs returned no audio");
    return audio;
  } finally {
    clearTimeout(timer);
  }
}

// Returns { ok: true, audio, mime, cached } or { ok: false, kind: "config" | "limit" | "busy", message, detail }
export async function synthesizeElevenLabsSpeech({ text }) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  const model = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
  const timeoutMs = Number(process.env.ELEVENLABS_TIMEOUT_MS || 30000);
  const key = crypto.createHash("sha1").update(`elevenlabs|${model}|${voiceId}|${text}`).digest("hex");
  const mime = "audio/mpeg";

  if (memory.has(key)) return { ok: true, audio: memory.get(key), mime, cached: true };

  const saved = await readDisk(key);
  if (saved) {
    remember(key, saved);
    return { ok: true, audio: saved, mime, cached: true };
  }

  if (!apiKey) return { ok: false, kind: "config", message: "ELEVENLABS_API_KEY is missing in .env" };
  if (inflight.has(key)) return inflight.get(key);

  const job = withSlot(async () => {
    let lastError = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const audio = await callElevenLabs(text, voiceId, model, apiKey, timeoutMs);
        await addUsage([...text].length);
        remember(key, audio);
        await writeDisk(key, audio);
        return { ok: true, audio, mime, cached: false };
      } catch (error) {
        lastError = error;

        // the free monthly credit is used up: trying again cannot help
        if (error.code === "quota_exceeded") {
          console.error("ElevenLabs voice: the free credit for this month is used up.", error.message);
          return { ok: false, kind: "limit", message: "The free voice credit is used up for this month." };
        }

        // wrong key, wrong voice id, a voice the free plan cannot use, bad request: trying again cannot help
        if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) break;

        if (attempt < 2) await sleep(error.status === 429 ? 3000 * (attempt + 1) : 1500 * (attempt + 1));
      }
    }

    console.error("ElevenLabs TTS failed:", lastError && lastError.message);

    if (lastError && lastError.status >= 400 && lastError.status < 500 && lastError.status !== 429) {
      // Free plan + a Voice Library voice is the most common mistake, so say it in plain words
      const libraryVoice = lastError.status === 402 || lastError.code === "free_users_not_allowed" || /library voice/i.test(lastError.message);
      const detail = libraryVoice
        ? "This voice is from the ElevenLabs Voice Library, and the free plan cannot use library voices through the API. Set ELEVENLABS_VOICE_ID to a default voice (run: node list-voices.mjs)."
        : lastError.code === "missing_permissions"
          ? "This ElevenLabs API key is restricted. Edit the key on the API keys page and turn ON Text to Speech (or create a key with no restrictions)."
          : lastError.message;
      return { ok: false, kind: "config", message: "The voice service is not set up correctly on the server.", detail };
    }

    return { ok: false, kind: "busy", message: "The voice service is busy.", detail: lastError && lastError.message };
  }).finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}
