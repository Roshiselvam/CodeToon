// Expressive Tamil speech from Sarvam AI (Bulbul voices). No credit card is needed to start:
// a new Sarvam account gets free trial credits (currently Rs 100 - check your dashboard).
// Same job as googleTts.js / edgeTts.js, so routes/tts.routes.js can use any of them.
//
// .env:
//   TTS_PROVIDER=sarvam
//   SARVAM_API_KEY=your-key                  (dashboard.sarvam.ai > API keys)
//   SARVAM_TTS_MODEL=bulbul:v3               (optional; bulbul:v4-flash is the newer one)
//   SARVAM_TTS_SPEAKER=shreya                (optional; see the list below)
//   SARVAM_TTS_TEMPERATURE=0.7               (optional, 0.01-1.0: higher = more expressive)
//   SARVAM_TTS_CODEC=mp3                     (optional: mp3 = small files (default, known to work), wav = try it if sentences click)
//
// Speakers for bulbul:v3 (lowercase): shreya, ishita, kavitha, priya, ritu (female)
//                                     shubh, sumit, manan, aayan, vijay, gokul (male)
// Speakers for bulbul:v4-flash with Tamil narration: vijay_ta_narration, gokul_ta_narration
//
// Every sentence is saved in backend/.tts-cache/, so a sentence that was spoken once is never
// sent again (it survives a server restart) and costs no credits.

import crypto from "node:crypto";
import fs from "node:fs/promises";

const ENDPOINT = "https://api.sarvam.ai/text-to-speech";
const CACHE_DIR = new URL("../../.tts-cache/", import.meta.url);
const USAGE_FILE = new URL("sarvam-usage.json", CACHE_DIR);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const memory = new Map();
const MAX_MEMORY = 200;
const inflight = new Map();

const CODECS = { wav: "audio/wav", mp3: "audio/mpeg" };

function settings(lang) {
  const codec = String(process.env.SARVAM_TTS_CODEC || "mp3").toLowerCase();

  return {
    codec: CODECS[codec] ? codec : "mp3",
    model: process.env.SARVAM_TTS_MODEL || "bulbul:v3",
    speaker: process.env.SARVAM_TTS_SPEAKER || "shreya",
    temperature: Number(process.env.SARVAM_TTS_TEMPERATURE || 0.7),
    languageCode: lang === "english" ? "en-IN" : "ta-IN", // tamil + tanglish use the Tamil voice
  };
}

// ---------- characters used so far (only to show how much of the free credit is gone) ----------

let used = null;

async function addUsage(chars) {
  try {
    if (used === null) used = Number(JSON.parse(await fs.readFile(USAGE_FILE, "utf8")).chars) || 0;
  } catch {
    used = 0;
  }

  used += chars;

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(USAGE_FILE, JSON.stringify({ chars: used }));
  } catch {
    // the counter is only for information
  }

  console.log(`Sarvam voice: ${used} characters used so far (about Rs ${((used / 10000) * 30).toFixed(1)} of credit)`);
}

// ---------- audio cache ----------

async function readDisk(key, ext) {
  try {
    return await fs.readFile(new URL(`${key}.${ext}`, CACHE_DIR));
  } catch {
    return null;
  }
}

async function writeDisk(key, ext, audio) {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(new URL(`${key}.${ext}`, CACHE_DIR), audio);
  } catch (error) {
    console.warn("Could not save the voice cache:", error.message);
  }
}

function remember(key, audio) {
  if (memory.size >= MAX_MEMORY) memory.delete(memory.keys().next().value);
  memory.set(key, audio);
}

// ---------- one request ----------

async function callSarvam(text, s, apiKey, timeoutMs, languageField) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-subscription-key": apiKey },
      body: JSON.stringify({
        text,
        [languageField]: s.languageCode,
        speaker: s.speaker,
        model: s.model,
        temperature: s.temperature,
        output_audio_codec: s.codec,
      }),
      signal: controller.signal,
    });

    const raw = await response.text();

    if (!response.ok) {
      let code = "";
      try {
        code = JSON.parse(raw).error.code || "";
      } catch {
        // not JSON
      }
      const error = new Error(`Sarvam TTS error ${response.status} ${code}: ${raw.slice(0, 300)}`);
      error.status = response.status;
      error.code = code;
      throw error;
    }

    const audios = JSON.parse(raw).audios;
    if (!Array.isArray(audios) || !audios.length) throw new Error("Sarvam TTS returned no audio");

    // one sentence = one audio (joining several WAV files would break the header)
    return Buffer.concat(s.codec === "wav" ? [Buffer.from(audios[0], "base64")] : audios.map((a) => Buffer.from(a, "base64")));
  } finally {
    clearTimeout(timer);
  }
}

// Returns { ok: true, audio, mime, cached } or { ok: false, kind: "config" | "limit" | "busy", message }
export async function synthesizeSarvamSpeech({ text, lang = "tamil" }) {
  const apiKey = process.env.SARVAM_API_KEY;
  const s = settings(lang);
  const timeoutMs = Number(process.env.SARVAM_TTS_TIMEOUT_MS || 20000);
  const key = crypto.createHash("sha1").update(`sarvam|${s.model}|${s.speaker}|${s.temperature}|${s.languageCode}|${s.codec}|${text}`).digest("hex");
  const mime = CODECS[s.codec];

  if (memory.has(key)) return { ok: true, audio: memory.get(key), mime, cached: true };

  const saved = await readDisk(key, s.codec);
  if (saved) {
    remember(key, saved);
    return { ok: true, audio: saved, mime, cached: true };
  }

  if (!apiKey) return { ok: false, kind: "config", message: "SARVAM_API_KEY is missing in .env" };
  if (inflight.has(key)) return inflight.get(key);

  const job = (async () => {
    let lastError = null;
    let languageField = "language_code"; // older Sarvam docs call this target_language_code

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const audio = await callSarvam(text, s, apiKey, timeoutMs, languageField);
        await addUsage([...text].length);
        remember(key, audio);
        await writeDisk(key, s.codec, audio);
        return { ok: true, audio, mime, cached: false };
      } catch (error) {
        lastError = error;

        if (error.status === 422 && languageField === "language_code") {
          languageField = "target_language_code"; // the other spelling of the same field
          continue;
        }

        // free credit used up: trying again cannot help
        if (error.code === "insufficient_quota_error" || error.status === 402) {
          console.error("Sarvam voice: the free credit is used up.", error.message);
          return { ok: false, kind: "limit", message: "The free voice credit is used up." };
        }

        // wrong key, wrong speaker name, bad request: trying again cannot help
        if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) break;

        if (attempt < 2) await sleep(error.status === 429 ? 4000 * (attempt + 1) : 1500 * (attempt + 1));
      }
    }

    console.error("Sarvam TTS failed:", lastError && lastError.message);

    if (lastError && [400, 401, 403, 404, 422].includes(lastError.status)) {
      return { ok: false, kind: "config", message: "The voice service is not set up correctly on the server.", detail: lastError.message };
    }

    return { ok: false, kind: "busy", message: "The voice service is busy.", detail: lastError && lastError.message };
  })().finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}
