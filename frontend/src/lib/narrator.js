// Browser text-to-speech for the cartoon narrator

import { tamilizeEnglish, isTamilVoice } from "./speechText.js";
import { speakCloud, stopCloudVoice, pauseCloudVoice, resumeCloudVoice } from "./cloudVoice.js";

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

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

  return () => synth.removeEventListener("voiceschanged", handler);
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
    if (options.noFallback || mine !== generation || !options.voice) return false;
  }

  return speakBrowser(text, options);
}

function speakBrowser(text, { voice, rate = 0.95, pitch = 1.05 } = {}) {
  return new Promise((resolve) => {
    const clean = String(text || "")
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!speechSupported() || !clean) {
      resolve(false);
      return;
    }

    synth.cancel();

    // A Tamil voice mispronounces English letters ("age" -> "Aagey"),
    // so English words are handed to it written in Tamil script.
    const spoken = isTamilVoice(voice) ? tamilizeEnglish(clean) : clean;

    const utterance = new SpeechSynthesisUtterance(spoken);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    let finished = false;

    const arm = () => {
      clearTimeout(browserGuard);
      browserGuard = setTimeout(() => done(false), 25000);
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
    setTimeout(() => synth.speak(utterance), 60);
  });
}