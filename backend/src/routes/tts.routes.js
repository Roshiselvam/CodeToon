// IMPORTANT: this must be the first import. server.js imports the routes BEFORE it calls
// dotenv.config(), so without this line TTS_PROVIDER would still be empty when it is read below
// and the server would silently use the default provider instead of the one in .env.
import "dotenv/config";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireSupabaseUser } from "../middleware/requireSupabaseUser.js";
import { synthesizeSpeech } from "../services/geminiTts.js";

const router = Router();

const KNOWN = ["elevenlabs", "sarvam", "google", "gemini", "edge"];

// Tamil / Tanglish provider (first choice)
const requested = String(process.env.TTS_PROVIDER || "edge").toLowerCase();
const provider = KNOWN.includes(requested) ? requested : "edge";

// English never uses the credit-limited voice: ElevenLabs credits are spent ONLY on Tamil.
const requestedEnglish = String(process.env.TTS_PROVIDER_ENGLISH || "edge").toLowerCase();
const englishProvider = KNOWN.includes(requestedEnglish) ? requestedEnglish : "edge";

const providerFor = (lang) => (lang === "english" ? englishProvider : provider);

// Automatic fallback order. When the first provider cannot work (free credit used up, or key
// missing/wrong), the next one in this list makes the voice instead.
//   TTS_FALLBACK=gemini,edge     (default)
//   TTS_FALLBACK=edge
//   TTS_FALLBACK=sarvam,gemini,edge
const fallbacks = String(process.env.TTS_FALLBACK || "gemini,edge")
  .toLowerCase()
  .split(",")
  .map((name) => name.trim())
  .filter((name) => KNOWN.includes(name));

const chainFor = (lang) => [...new Set([providerFor(lang), ...fallbacks])];

console.log(`Voice provider: Tamil = ${provider}, English = ${englishProvider}, fallback = ${fallbacks.join(" > ")}`);

// A movie loads all its sentences at once, so allow a few movies' worth per minute
const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.TTS_PER_MINUTE || (provider === "gemini" ? 30 : 120)),
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many voice requests. Please wait a minute." },
});

// Daily cap of NEW sentences per user (repeats come from the cache and are free)
const dailyUsage = new Map();

function useDailyAllowance(userId, limit) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = dailyUsage.get(userId);

  if (!entry || entry.day !== today) {
    dailyUsage.set(userId, { day: today, count: 1 });
    return true;
  }

  if (entry.count >= limit) return false;

  entry.count += 1;
  return true;
}

function refundDailyAllowance(userId) {
  const entry = dailyUsage.get(userId);
  if (entry && entry.count > 0) entry.count -= 1;
}

// Makes the voice with ONE named provider
async function synthesizeWith(name, args) {
  if (name === "gemini") {
    const result = await synthesizeSpeech(args);
    return result.ok ? { ok: true, audio: result.wav, mime: "audio/wav", cached: result.cached } : result;
  }

  try {
    if (name === "elevenlabs") {
      const { synthesizeElevenLabsSpeech } = await import("../services/elevenlabsTts.js");
      return await synthesizeElevenLabsSpeech(args);
    }

    if (name === "sarvam") {
      const { synthesizeSarvamSpeech } = await import("../services/sarvamTts.js");
      return await synthesizeSarvamSpeech(args);
    }

    if (name === "google") {
      const { synthesizeGoogleSpeech } = await import("../services/googleTts.js");
      return await synthesizeGoogleSpeech(args);
    }

    const { synthesizeEdgeSpeech } = await import("../services/edgeTts.js");
    return await synthesizeEdgeSpeech(args);
  } catch (error) {
    console.error(`The ${name} voice could not start (for "edge" did you run \`npm install msedge-tts\`?):`, error.message);
    return { ok: false, kind: "config", message: "The voice is not set up on the server." };
  }
}

// AUTOMATIC FALLBACK
// Tries the providers in order. Only a lasting problem moves on to the next provider:
//   "limit"  = the free credit/quota is used up
//   "config" = the key is missing or wrong
// A short "busy" error is returned as it is, so the app retries the SAME voice
// instead of switching voices in the middle of a movie.
async function synthesize(args) {
  const chain = chainFor(args.lang);
  let last = null;

  for (let i = 0; i < chain.length; i += 1) {
    const name = chain[i];
    const result = await synthesizeWith(name, args);

    if (result.ok) return { ...result, provider: name };

    last = result;
    const lasting = result.kind === "limit" || result.kind === "config";
    if (!lasting || i === chain.length - 1) return { ...result, provider: name };

    console.warn(`Voice "${name}" cannot be used (${result.kind}), trying "${chain[i + 1]}" instead.`);
  }

  return last;
}

// POST /api/tts   body: { text, lang }   -> audio (mp3 from ElevenLabs/Edge, wav from Gemini)
router.post("/", requireSupabaseUser, ttsLimiter, async (req, res) => {
  const { text, lang = "tamil" } = req.body || {};
  const dailyLimit = Number(process.env.DAILY_TTS_LIMIT || (providerFor(lang) === "gemini" ? 300 : 5000));

  if (!["tamil", "tanglish", "english"].includes(lang)) {
    return res.status(400).json({ success: false, message: "This voice language is not supported." });
  }

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ success: false, message: "There is nothing to read." });
  }

  if (text.length > 400) {
    return res.status(400).json({ success: false, message: "That sentence is too long for the voice." });
  }

  if (!useDailyAllowance(req.user.id, dailyLimit)) {
    return res.status(429).json({ success: false, message: "Daily voice limit reached. Please try tomorrow." });
  }

  const result = await synthesize({ text: text.trim(), lang });

  // Cached answers and failures do not use the allowance
  if (!result.ok || result.cached) refundDailyAllowance(req.user.id);

  if (!result.ok) {
    const status = result.kind === "config" ? 500 : result.kind === "limit" ? 403 : 502;
    const reason = process.env.NODE_ENV === "production" || !result.detail ? "" : ` [${String(result.detail).slice(0, 300)}]`;
    return res.status(status).json({ success: false, message: `${result.message}${reason}` });
  }

  res.set({ "Content-Type": result.mime, "Cache-Control": "private, max-age=86400", "X-TTS-Provider": result.provider || providerFor(lang) });
  return res.send(result.audio);
});

export default router;