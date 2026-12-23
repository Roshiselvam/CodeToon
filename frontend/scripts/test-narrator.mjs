import assert from "node:assert/strict";
import { createGuidedNarrator } from "../src/lib/guidedNarrator.js";

const steps = [
  { speak: { en: "First", ta: "முதல்" } },
  { speak: { en: "Second", ta: "இரண்டாம்" } },
  { speak: { en: "Third", ta: "மூன்றாம்" } },
  { speak: { en: "Fourth", ta: "நான்காம்" } },
];

let activeResolve;
const spoken = [];
const fakeSpeak = (text) => {
  spoken.push(text);
  return new Promise((resolve) => { activeResolve = resolve; });
};

const narrator = createGuidedNarrator({ steps, speakFn: fakeSpeak, preloadFn: async () => ({ ok: true }) });
const first = narrator.speak(0);
assert.deepEqual(spoken, ["First"]);
activeResolve(true);
assert.equal(await first, true);

const second = narrator.speak(1);
assert.deepEqual(spoken, ["First", "Second"]);
narrator.cancel();
assert.equal(await second, false);

const seekingSpoken = [];
const seeking = createGuidedNarrator({ steps, speakFn: (text) => { seekingSpoken.push(text); return new Promise((resolve) => { activeResolve = resolve; }); }, preloadFn: async () => ({ ok: true }) });
const oldSentence = seeking.speak(0);
const newSentence = seeking.speak(1);
assert.equal(await oldSentence, false, "seeking should cancel the old sentence");
activeResolve(true);
assert.equal(await newSentence, true, "seeking should speak the new sentence");
assert.deepEqual(seekingSpoken, ["First", "Second"]);

let calls = 0;
const cached = createGuidedNarrator({ steps, speakFn: async () => { calls += 1; return true; }, preloadFn: async () => ({ ok: true }) });
await cached.speak(0);
await cached.speak(0);
assert.equal(calls, 1, "same text should be cached");

let parallel = 0;
let peak = 0;
const preloaded = createGuidedNarrator({ steps, speakFn: async () => true, preloadFn: async (texts) => { parallel += texts.length; peak = Math.max(peak, parallel); await new Promise((resolve) => setTimeout(resolve, 1)); parallel -= texts.length; return { ok: true }; } });
await preloaded.preloadNext(0);
assert.ok(peak <= 3, "preload must cap parallel requests at three");

const failed = createGuidedNarrator({ steps, voiceOn: true, speakFn: async () => false, preloadFn: async () => ({ ok: true }) });
assert.equal(await failed.speak(0), true, "failed voice should fall back to caption timing");

const stuck = createGuidedNarrator({ steps, voiceOn: true, speakFn: () => new Promise(() => {}), preloadFn: async () => ({ ok: true }) });
const started = Date.now();
assert.equal(await stuck.speak(0), true, "a voice that never ends must not freeze guided mode");
assert.ok(Date.now() - started >= 4000, "the safety timer should allow a short speaking window");
console.log("Narrator tests passed.");
