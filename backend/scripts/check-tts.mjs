import "dotenv/config";
import { configuredChains } from "../src/services/ttsChain.js";
import { synthesizeSpeech } from "../src/services/geminiTts.js";
import { synthesizeElevenLabsSpeech } from "../src/services/elevenlabsTts.js";
import { synthesizeEdgeSpeech } from "../src/services/edgeTts.js";
import { synthesizeSarvamSpeech } from "../src/services/sarvamTts.js";
import { synthesizeGoogleSpeech } from "../src/services/googleTts.js";

const adapters = {
  gemini: async (args) => {
    const result = await synthesizeSpeech(args);
    return result.ok ? { ...result, audio: result.wav, mime: "audio/wav" } : result;
  },
  elevenlabs: synthesizeElevenLabsSpeech,
  edge: synthesizeEdgeSpeech,
  sarvam: synthesizeSarvamSpeech,
  google: synthesizeGoogleSpeech,
};

const chains = configuredChains(process.env, () => {});
const providers = [...new Set([...chains.tamil, ...chains.english])];
const samples = { english: "Hello, this is a short voice test.", tamil: "வணக்கம், இது ஒரு சிறிய குரல் சோதனை." };

console.log("provider | language | result | kind | reason | audio bytes");
for (const provider of providers) {
  for (const lang of ["english", "tamil"]) {
    let result;
    try {
      result = await adapters[provider]({ text: samples[lang], lang });
    } catch (error) {
      result = { ok: false, kind: "busy", message: "request failed" };
    }
    const bytes = result?.audio?.length || result?.wav?.length || 0;
    const reason = String(result?.ok ? "-" : result?.message || "failed").replace(/[|\r\n]/g, " ").slice(0, 80);
    console.log(`${provider} | ${lang} | ${result?.ok ? "ok" : "failed"} | ${result?.ok ? "-" : result?.kind || "busy"} | ${reason} | ${bytes}`);
  }
}
