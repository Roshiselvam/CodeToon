// Load environment variables before building the configured voice chains.
import "dotenv/config";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireSupabaseUser } from "../middleware/requireSupabaseUser.js";
import { synthesizeSpeech } from "../services/geminiTts.js";
import { synthesizeElevenLabsSpeech } from "../services/elevenlabsTts.js";
import { synthesizeEdgeSpeech } from "../services/edgeTts.js";
import { synthesizeSarvamSpeech } from "../services/sarvamTts.js";
import { synthesizeGoogleSpeech } from "../services/googleTts.js";
import { createTtsChain } from "../services/ttsChain.js";

const router = Router();
const providers = {
  gemini: async (args) => {
    const result = await synthesizeSpeech(args);
    return result.ok ? { ok: true, audio: result.wav, mime: "audio/wav", cached: result.cached } : result;
  },
  elevenlabs: synthesizeElevenLabsSpeech,
  edge: synthesizeEdgeSpeech,
  sarvam: synthesizeSarvamSpeech,
  google: synthesizeGoogleSpeech,
};

const voiceChain = createTtsChain({ providers });
console.log(`Voice chain: Tamil/Tanglish = ${voiceChain.chains.tamil.join(" > ")}, English = ${voiceChain.chains.english.join(" > ")}`);

const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.TTS_PER_MINUTE || 120),
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many voice requests. Please wait a minute." },
});

function attemptSummary(attempts) {
  return attempts.map((item) => item.provider + "=" + (item.status === "ok" ? "ok" : item.reason || item.status)).join(" → ");
}

function publicAttempts(attempts = []) {
  return attempts.map(({ provider, status, reason }) => ({ provider, status, reason: reason || null }));
}

router.post("/", requireSupabaseUser, ttsLimiter, async (req, res) => {
  const { text, lang = "tamil" } = req.body || {};
  if (!["tamil", "tanglish", "english"].includes(lang)) {
    return res.status(400).json({ success: false, message: "This voice language is not supported." });
  }
  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ success: false, message: "There is nothing to read." });
  }
  if (text.length > 400) {
    return res.status(400).json({ success: false, message: "That sentence is too long for the voice." });
  }

  try {
    const result = await voiceChain.synthesize({ text: text.trim(), lang }, { userId: req.user.id });
    console.log(`TTS ${lang}: ${attemptSummary(result.attempts || [])}`);
    if (!result.ok) {
      const status = result.kind === "config" ? 500 : result.kind === "limit" ? 403 : 502;
      const reason = process.env.NODE_ENV === "production" || !result.detail ? "" : ` [${String(result.detail).slice(0, 300)}]`;
      return res.status(status).json({ success: false, message: `${result.message || "The voice service failed."}${reason}`, attempts: publicAttempts(result.attempts) });
    }
    res.set({ "Content-Type": result.mime, "Cache-Control": "private, max-age=86400", "X-TTS-Provider": result.provider });
    return res.send(result.audio);
  } catch (error) {
    console.error("TTS request failed:", error.message);
    return res.status(502).json({ success: false, message: "The voice service failed.", attempts: [] });
  }
});

export default router;
