// Expressive natural speech from Google Cloud "Chirp 3: HD" voices (supports Tamil).
// Same job as edgeTts.js / geminiTts.js, so routes/tts.routes.js can use any of them.
//
// Free allowance: the first 1 million characters each month are free; after that Google
// charges. This file keeps its own monthly counter and STOPS at TTS_MONTHLY_CHAR_LIMIT
// (default 900000) so the free allowance is never crossed by accident.
//
// .env:
//   TTS_PROVIDER=google
//   GOOGLE_TTS_API_KEY=your-key            (Google Cloud Console > APIs & Services > Credentials)
//   GOOGLE_TTS_VOICE=Kore                  (optional; Aoede, Achernar, Leda, Zephyr = female; Puck, Charon, Fenrir = male)
//   TTS_MONTHLY_CHAR_LIMIT=900000          (optional)
//
// Every sentence is saved in backend/.tts-cache/, so a sentence that was spoken once is
// never sent to Google again (it also survives a server restart) and costs no characters.

import crypto from "node:crypto";
import fs from "node:fs/promises";

const ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";
const CACHE_DIR = new URL("../../.tts-cache/", import.meta.url);
const USAGE_FILE = new URL("google-usage.json", CACHE_DIR);

const memory = new Map(); // key -> Buffer
const MAX_MEMORY = 200;
const inflight = new Map(); // key -> Promise

function voiceFor(lang) {
  const star = process.env.GOOGLE_TTS_VOICE || "Kore";
  const languageCode = lang === "english" ? "en-IN" : "ta-IN"; // tamil + tanglish use the Tamil voice
  return { languageCode, name: `${languageCode}-Chirp3-HD-${star}` };
}

const monthNow = () => new Date().toISOString().slice(0, 7);

// ---------- monthly character counter (saved in a small file) ----------

let usage = null; // { month, chars }

async function loadUsage() {
  if (usage && usage.month === monthNow()) return usage;

  try {
    const saved = JSON.parse(await fs.readFile(USAGE_FILE, "utf8"));
    usage = saved && saved.month === monthNow() ? saved : { month: monthNow(), chars: 0 };
  } catch {
    usage = { month: monthNow(), chars: 0 };
  }

  return usage;
}

async function addUsage(chars) {
  const current = await loadUsage();
  current.chars += chars;

  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(USAGE_FILE, JSON.stringify(current));
  } catch (error) {
    console.warn("Could not save the voice usage counter:", error.message);
  }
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

// ---------- one request to Google ----------

async function callGoogle(text, voice, apiKey, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        input: { text },
        voice,
        audioConfig: { audioEncoding: "MP3" },
      }),
      signal: controller.signal,
    });

    const raw = await response.text();

    if (!response.ok) {
      const error = new Error(`Google TTS error ${response.status}: ${raw.slice(0, 300)}`);
      error.status = response.status;
      throw error;
    }

    const audioContent = JSON.parse(raw).audioContent;
    if (!audioContent) throw new Error("Google TTS returned no audio");

    return Buffer.from(audioContent, "base64");
  } finally {
    clearTimeout(timer);
  }
}

// Returns { ok: true, audio, mime, cached }
// or { ok: false, kind: "config" | "limit" | "busy", message }
export async function synthesizeGoogleSpeech({ text, lang = "tamil" }) {
  const apiKey = process.env.GOOGLE_TTS_API_KEY;
  const voice = voiceFor(lang);
  const timeoutMs = Number(process.env.GOOGLE_TTS_TIMEOUT_MS || 20000);
  const monthlyLimit = Number(process.env.TTS_MONTHLY_CHAR_LIMIT || 900000);
  const key = crypto.createHash("sha1").update(`google|${voice.name}|${lang}|${text}`).digest("hex");
  const mime = "audio/mpeg";

  // Saved sentences cost nothing and need no key
  if (memory.has(key)) return { ok: true, audio: memory.get(key), mime, cached: true };

  const saved = await readDisk(key);
  if (saved) {
    remember(key, saved);
    return { ok: true, audio: saved, mime, cached: true };
  }

  if (!apiKey) {
    return { ok: false, kind: "config", message: "GOOGLE_TTS_API_KEY is missing in .env" };
  }

  if (inflight.has(key)) return inflight.get(key);

  const job = (async () => {
    const chars = [...text].length;
    const current = await loadUsage();

    if (current.chars + chars > monthlyLimit) {
      console.warn(`Google voice: monthly limit of ${monthlyLimit} characters reached (${current.chars} used).`);
      return { ok: false, kind: "limit", message: "The monthly free voice allowance is used up." };
    }

    let lastError = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const audio = await callGoogle(text, voice, apiKey, timeoutMs);
        await addUsage(chars);
        remember(key, audio);
        await writeDisk(key, audio);
        return { ok: true, audio, mime, cached: false };
      } catch (error) {
        lastError = error;
        // wrong key, API not enabled, billing off: trying again cannot help
        if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) break;
      }
    }

    console.error("Google TTS failed:", lastError && lastError.message);

    if (lastError && [400, 401, 403].includes(lastError.status)) {
      return { ok: false, kind: "config", message: "The voice service is not set up correctly on the server.", detail: lastError.message };
    }

    return { ok: false, kind: "busy", message: "The voice service is busy.", detail: lastError && lastError.message };
  })().finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}
