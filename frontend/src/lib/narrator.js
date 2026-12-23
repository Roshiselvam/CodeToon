// Browser text-to-speech for the cartoon narrator

import { tamilizeEnglish, isTamilVoice } from "./speechText.js";
import { speakCloud, stopCloudVoice, pauseCloudVoice, resumeCloudVoice } from "./cloudVoice.js";
import { preloadCloudVoice } from "./cloudVoice.js";
import { createGuidedNarrator as createGuidedNarratorController } from "./guidedNarrator.js";
export const createGuidedNarrator = (options = {}) => createGuidedNarratorController({ ...options, speakFn: options.speakFn || speak, preloadFn: options.preloadFn || preloadCloudVoice, cancelFn: cancelSpeech });

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
let browserNoticeHandler = null;

export function setBrowserVoiceNoticeHandler(handler) {
  browserNoticeHandler = typeof handler === "function" ? handler : null;
  return () => { if (browserNoticeHandler === handler) browserNoticeHandler = null; };
}

export function speechSupported() {
  return Boolean(synth) && typeof window.SpeechSynthesisUtterance === "function";
}

// Calls back now, and again whenever the browser finishes loading more voices
export function watchVoices(callback) {
  if (!speechSupported()) {
    callback([]);
    return () => {};
  }

  const handler = () => callback(synth.getVoices());
  synth.addEventListener("voiceschanged", handler);
  callback(synth.getVoices());
  const timer = setTimeout(() => callback(synth.getVoices()), 2000);

  return () => { clearTimeout(timer); synth.removeEventListener("voiceschanged", handler); };
}

// Which spoken language each story language needs (Tanglish uses a Tamil voice)
const WANTED = {
  tamil: ["ta"],
  tanglish: ["ta"],
  english: ["en-in", "en-gb", "en-us", "en"],
};

function quality(voice) {
  const name = String(voice.name || "").toLowerCase();
  return (name.includes("natural") ? 2 : 0) + (name.includes("online") ? 1 : 0);
}

export function voicesFor(storyLanguage, voices) {
  const wanted = WANTED[storyLanguage] || WANTED.english;
  const scored = [];

  voices.forEach((voice) => {
    const lang = String(voice.lang || "").replace("_", "-").toLowerCase();
    const rank = wanted.findIndex((prefix) =>
      prefix.includes("-") ? lang === prefix : lang === prefix || lang.startsWith(`${prefix}-`)
    );

    if (rank >= 0) scored.push({ voice, rank, quality: quality(voice) });
  });

  scored.sort((a, b) => a.rank - b.rank || b.quality - a.quality);
  return scored.map((item) => item.voice);
}

// Counts cancellations, so a slow cloud voice never starts talking after a cancel
let generation = 0;

export function cancelSpeech() {
  generation += 1;
  stopCloudVoice();

  if (speechSupported()) {
    if (synth.paused) synth.resume(); // some browsers stay stuck in "paused" after a cancel
    synth.cancel();
  }
}

// Pause / Play: the sentence stops and later goes on from the same place (it does not start again)
let browserGuard = null;
let browserRearm = null;

export function pauseSpeech() {
  pauseCloudVoice();

  if (speechSupported() && synth.speaking) {
    clearTimeout(browserGuard);
    synth.pause();
  }
}

export function resumeSpeech() {
  resumeCloudVoice();

  if (speechSupported() && synth.paused) {
    if (browserRearm) browserRearm();
    synth.resume();
  }
}

// Speaks one sentence. Resolves true when it finished, false if it could not speak.
// options.cloud = "tamil" | "tanglish" | "english": try the natural cloud voice first,
// then fall back to the browser voice (if one was given).
// options.noFallback = true: use ONLY the cloud voice. If it cannot play, resolve false
// instead of switching to the browser voice (a movie must keep one voice from start to end).
export async function speak(text, options = {}) {
  if (options.cloud) {
    const mine = generation;
    const played = await speakCloud(text, { lang: options.cloud, rate: options.rate });

    if (played) return true;
    if (options.noFallback || mine !== generation) return false;
  }

  return speakBrowser(text, options);
}

async function speakBrowser(text, { voice, cloud, rate = 0.95, pitch = 1.05 } = {}) {
  if (!speechSupported()) return false;
  let available = synth.getVoices();
  if (!available.length) {
    await new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; synth.removeEventListener("voiceschanged", finish); resolve(); };
      synth.addEventListener("voiceschanged", finish);
      setTimeout(finish, 2000);
    });
    available = synth.getVoices();
  }

  return new Promise((resolve) => {
    const clean = String(text || "")
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!clean) {
      resolve(false);
      return;
    }

    synth.cancel();

    const preferred = voice || voicesFor(cloud === "english" ? "english" : "tamil", available)[0];
    if (!preferred) {
      if (cloud !== "english") browserNoticeHandler?.("Tamil voice is not available on this device. Showing captions only.");
      resolve(false);
      return;
    }

    // A Tamil voice mispronounces English letters ("age" -> "Aagey"),
    // so English words are handed to it written in Tamil script.
    const spoken = isTamilVoice(preferred) ? tamilizeEnglish(clean) : clean;

    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.voice = preferred;
    utterance.lang = preferred.lang || (cloud === "english" ? "en-IN" : "ta-IN");
    utterance.rate = rate;
    utterance.pitch = pitch;

    let finished = false;

    const startedAt = Date.now();
    const estimated = Math.max(1800, clean.length * 60 / Math.max(rate, 0.5));
    const arm = () => {
      clearTimeout(browserGuard);
      browserGuard = setTimeout(() => done(false), Math.max(4000, estimated * 2 + 3000));
    };

    const done = (spoken) => {
      if (finished) return;
      finished = true;
      clearTimeout(browserGuard);
      if (browserRearm === arm) browserRearm = null;
      resolve(spoken);
    };

    browserRearm = arm;
    arm();
    utterance.onend = () => done(true);
    utterance.onerror = () => done(false);

    // A short pause after cancel() makes some browsers more reliable
    setTimeout(() => {
      if (finished) return;
      if (Date.now() - startedAt > 4000) { done(false); return; }
      synth.speak(utterance);
    }, 60);
  });
}
