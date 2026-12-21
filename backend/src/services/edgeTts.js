// Free natural speech from the Microsoft Edge "Read Aloud" voices (no API key, no quota).
// Same job as geminiTts.js, so routes/tts.routes.js can use either one.
//
//   npm install msedge-tts      (run inside the backend folder)
//
// .env (all optional):
//   EDGE_TTS_VOICE_TAMIL=ta-IN-PallaviNeural      (female; ta-IN-ValluvarNeural is the male Tamil voice)
//   EDGE_TTS_VOICE_ENGLISH=en-IN-NeerjaNeural
//   EDGE_TTS_TIMEOUT_MS=20000
//
// Every sentence is saved in backend/.tts-cache/, so a sentence that was spoken once
// is never requested again (it also survives a server restart).
//
// Note: this uses the service that the Edge browser's "Read Aloud" feature uses. It is free
// and needs no account, but it is not an official public API: it is fine for a learning
// project, and Microsoft may change or limit it one day.

import crypto from "node:crypto";
import fs from "node:fs/promises";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const CACHE_DIR = new URL("../../.tts-cache/", import.meta.url);
const FORMAT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;

const memory = new Map(); // key -> Buffer (the last answers, so repeats do not even touch the disk)
const MAX_MEMORY = 200;
const inflight = new Map(); // key -> Promise (the same sentence is never made twice at the same time)

function voiceFor(lang) {
  if (lang === "english") return process.env.EDGE_TTS_VOICE_ENGLISH || "en-IN-NeerjaNeural";
  return process.env.EDGE_TTS_VOICE_TAMIL || "ta-IN-PallaviNeural"; // tamil + tanglish
}

// The text is placed inside SSML, so < > & must be escaped
function escapeXml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function synthesizeOnce(text, voice, timeoutMs) {
  const tts = new MsEdgeTTS();

  try {
    await tts.setMetadata(voice, FORMAT);
    const { audioStream } = await tts.toStream(escapeXml(text));

    return await new Promise((resolve, reject) => {
      const chunks = [];
      let settled = false;

      const finish = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) return reject(error);

        const audio = Buffer.concat(chunks);
        return audio.length > 0 ? resolve(audio) : reject(new Error("no audio came back"));
      };

      const timer = setTimeout(() => finish(new Error("timed out")), timeoutMs);

      audioStream.on("data", (chunk) => chunks.push(chunk));
      audioStream.on("end", () => finish());
      audioStream.on("close", () => finish());
      audioStream.on("error", (error) => finish(error));
    });
  } finally {
    try {
      tts.close();
    } catch {
      // already closed
    }
  }
}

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

// Returns { ok: true, audio, mime, cached } or { ok: false, kind: "busy", message }
export async function synthesizeEdgeSpeech({ text, lang = "tamil" }) {
  const voice = voiceFor(lang);
  const timeoutMs = Number(process.env.EDGE_TTS_TIMEOUT_MS || 20000);
  const key = crypto.createHash("sha1").update(`edge|${voice}|${lang}|${text}`).digest("hex");
  const mime = "audio/mpeg";

  if (memory.has(key)) return { ok: true, audio: memory.get(key), mime, cached: true };

  const saved = await readDisk(key);
  if (saved) {
    remember(key, saved);
    return { ok: true, audio: saved, mime, cached: true };
  }

  if (inflight.has(key)) return inflight.get(key);

  const job = (async () => {
    let lastError = null;

    // The free service sometimes drops a connection, so try twice
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const audio = await synthesizeOnce(text, voice, timeoutMs);
        remember(key, audio);
        await writeDisk(key, audio);
        return { ok: true, audio, mime, cached: false };
      } catch (error) {
        lastError = error;
      }
    }

    console.error("Edge TTS failed:", lastError && lastError.message);
    return { ok: false, kind: "busy", message: "The voice service is busy.", detail: lastError && lastError.message };
  })().finally(() => inflight.delete(key));

  inflight.set(key, job);
  return job;
}
