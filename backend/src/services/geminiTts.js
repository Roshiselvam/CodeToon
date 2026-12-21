// Natural speech from Gemini's text-to-speech models (supports Tamil).
// Returns a WAV file as a Buffer. Same GEMINI_API_KEY as the story maker.
//
// .env (all optional):
//   GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts   (or gemini-3.8-flash-tts for richer quality)
//   GEMINI_TTS_VOICE=Kore                        (try voices in Google AI Studio, pick the clearest for Tamil)
//   GEMINI_TTS_TIMEOUT_MS=30000

import crypto from "node:crypto";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const LANGUAGE_CODES = { tamil: "ta-IN", tanglish: "ta-IN", english: "en-IN" };

// Same sentence + voice = same audio, so keep the last answers in memory
const cache = new Map();
const MAX_CACHE = 300;

// Gemini returns raw 16-bit mono PCM; browsers need a WAV header to play it
export function pcmToWav(pcm, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export function normalizeGeminiError(status, detail = "") {
  const text = String(detail);
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit|exceeded/i.test(text)) {
    return { kind: "limit", message: "The Gemini voice limit has been reached.", detail: text };
  }
  if (status === 401 || status === 403 || /api.?key|unauthori[sz]|forbidden|invalid key/i.test(text)) {
    return { kind: "config", message: "The Gemini voice is not configured correctly.", detail: text };
  }
  if (status >= 400 && status < 500) return { kind: "blocked", message: "The voice service could not read this text.", detail: text };
  return { kind: "busy", message: "The voice service is busy.", detail: text };
}

// Returns { ok: true, wav, cached } or { ok: false, kind, message }
export async function synthesizeSpeech({ text, lang = "tamil" }) {
  const { GEMINI_API_KEY } = process.env;
  const model = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-lite-tts";
  const voiceName = process.env.GEMINI_TTS_VOICE || "Kore";
  const timeoutMs = Number(process.env.GEMINI_TTS_TIMEOUT_MS || 30000);
  const languageCode = LANGUAGE_CODES[lang] || "ta-IN";

  if (!GEMINI_API_KEY) {
    return { ok: false, kind: "config", message: "GEMINI_API_KEY is missing in .env" };
  }

  const key = crypto.createHash("sha1").update(`gemini|${model}|${voiceName}|${lang}|${languageCode}|${text}`).digest("hex");

  if (cache.has(key)) return { ok: true, wav: cache.get(key), cached: true };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            languageCode,
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
        },
      }),
      signal: controller.signal,
    });

    const raw = await response.text();

    if (!response.ok) {
      console.error(`Gemini TTS (${model}) error ${response.status}:`, raw.slice(0, 300));
      return { ok: false, ...normalizeGeminiError(response.status, raw) };
    }

    const data = JSON.parse(raw);

    if (data.promptFeedback?.blockReason) {
      return { ok: false, kind: "blocked", message: "The voice service could not read this text." };
    }

    const part = (data.candidates?.[0]?.content?.parts || []).find((item) => item.inlineData?.data);

    if (!part) {
      console.error(`Gemini TTS (${model}) returned no audio`);
      return { ok: false, kind: "busy", message: "The voice service returned no audio." };
    }

    const rate = Number(/rate=(\d+)/i.exec(part.inlineData.mimeType || "")?.[1]) || 24000;
    const wav = pcmToWav(Buffer.from(part.inlineData.data, "base64"), rate);

    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, wav);

    return { ok: true, wav, cached: false };
  } catch (error) {
    console.error("Gemini TTS failed:", error.name === "AbortError" ? "timed out" : error.message);
    return { ok: false, kind: "busy", message: "The voice service is busy." };
  } finally {
    clearTimeout(timer);
  }
}
