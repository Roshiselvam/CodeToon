// Tries the voice provider from .env without opening the app, and saves what it says.
//
//   cd backend
//   node test-voice.mjs
//
// It writes voice-test.mp3 (or .wav) next to this file. Open that file to hear the voice.
// If something is wrong, the reason is printed here.

import "dotenv/config";
import fs from "node:fs";

const provider = String(process.env.TTS_PROVIDER || "edge").toLowerCase();
const text = process.argv[2] || "வணக்கம்! இன்று நாம் ஒரு புதிய ப்ரோகிராம் கற்றுக்கொள்ளப் போகிறோம். தயாரா?";

console.log(`Provider from .env: ${provider}`);

const loaders = {
  elevenlabs: async () => (await import("./src/services/elevenlabsTts.js")).synthesizeElevenLabsSpeech,
  sarvam: async () => (await import("./src/services/sarvamTts.js")).synthesizeSarvamSpeech,
  google: async () => (await import("./src/services/googleTts.js")).synthesizeGoogleSpeech,
  edge: async () => (await import("./src/services/edgeTts.js")).synthesizeEdgeSpeech,
};

if (!loaders[provider]) {
  console.log('This test knows: elevenlabs, sarvam, google, edge. (For "gemini" use the app.)');
  process.exit(1);
}

const synthesize = await loaders[provider]();
const started = Date.now();
const result = await synthesize({ text, lang: "tanglish" });

if (!result.ok) {
  console.log("FAILED:", result.message);
  if (result.detail) console.log("Reason:", result.detail);
  process.exit(1);
}

const file = new URL(`./voice-test.${result.mime === "audio/wav" ? "wav" : "mp3"}`, import.meta.url);
fs.writeFileSync(file, result.audio);
console.log(`OK in ${((Date.now() - started) / 1000).toFixed(1)}s${result.cached ? " (from the saved copy)" : ""}. Saved ${result.audio.length} bytes to ${file.pathname.replace(/^\/([A-Za-z]:)/, "$1")}`);
