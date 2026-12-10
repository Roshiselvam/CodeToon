// Lists the ElevenLabs voices your API key can see, so you can copy a Voice ID into .env.
//
//   cd backend
//   node list-voices.mjs
//
// The FREE plan cannot use Voice Library voices through the API (it answers "402 paid_plan_required").
// The default (premade) voices are the ones that work on the free plan.

import "dotenv/config";

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.log("ELEVENLABS_API_KEY is missing in .env");
  process.exit(1);
}

async function load(url) {
  const response = await fetch(url, { headers: { "xi-api-key": key } });
  const raw = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${raw.slice(0, 300)}`);
  return JSON.parse(raw);
}

let voices = null;

try {
  voices = (await load("https://api.elevenlabs.io/v2/voices?page_size=100")).voices;
} catch (first) {
  try {
    voices = (await load("https://api.elevenlabs.io/v1/voices")).voices;
  } catch (second) {
    console.log("Could not list the voices:", second.message);
    if (/missing_permissions|voices_read/.test(second.message)) {
      console.log("\nYour API key is restricted. In ElevenLabs open the API keys page, edit this key and turn ON");
      console.log('"Text to Speech" and "Voices: Read" (or create a new key with no restrictions), then run this again.');
      console.log("No need to list the voices? Remove ELEVENLABS_VOICE_ID from .env to use the default voice, then run: node test-voice.mjs");
    }
    process.exit(1);
  }
}

console.log(`\nYour key can see ${voices.length} voices. Current ELEVENLABS_VOICE_ID in .env: ${process.env.ELEVENLABS_VOICE_ID || "(not set: the default voice is used)"}\n`);

voices.forEach((v) => {
  const labels = v.labels ? Object.values(v.labels).filter(Boolean).join(", ") : "";
  const mark = v.voice_id === process.env.ELEVENLABS_VOICE_ID ? "  <-- in your .env" : "";
  console.log(`${String(v.category || "?").padEnd(13)} ${String(v.name).padEnd(24)} ${v.voice_id}  ${labels}${mark}`);
});

console.log('\n"premade" = default voices (work on the free plan). Copy one voice_id into ELEVENLABS_VOICE_ID, then run: node test-voice.mjs');
