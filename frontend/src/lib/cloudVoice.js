// Natural speech made by the backend (POST /api/tts, Gemini text-to-speech).
// The browser's own Tamil voice is the fallback when this fails.
//
// Two ways to use it:
//   speakCloud(text, opts)      plays one sentence (uses the saved audio when it is already loaded)
//   preloadCloudVoice(texts)    loads the audio of many sentences ahead of time, so a movie
//                               never waits for the server in the middle of a scene

import { API_BASE } from "./apiConfig.js";
import { getAccessToken, refreshAccessToken } from "./authToken.js";
import { tamilizeEnglish } from "./speechText.js";

const urlCache = new Map(); // "lang|sentence" -> blob URL, so preload, Prev and replay are instant
const inflight = new Map(); // "lang|sentence" -> promise of the blob URL (the same sentence is never requested twice at once)

let audio = null;
let finishCurrent = null; // resolves the sentence that is playing, so a stopped sentence never hangs
let guardTimer = null; // gives up on a sentence that never ends (not while it is paused)
let rearmGuard = null;
let playId = 0;
let cloudVoiceDisabled = false;
let noticeHandler = null;
const reportedFailures = new Set();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function setCloudVoiceNoticeHandler(handler) {
  noticeHandler = typeof handler === "function" ? handler : null;
  return () => { if (noticeHandler === handler) noticeHandler = null; };
}

export function resetCloudVoiceSession() {
  cloudVoiceDisabled = false;
  reportedFailures.clear();
}

// Tamil voices say English letters wrongly, so English words go in as Tamil script
function spokenText(text, lang) {
  return (lang === "english" ? String(text || "") : tamilizeEnglish(text)).slice(0, 400);
}

// Pause keeps the place in the sentence; resume goes on from the same place
export function pauseCloudVoice() {
  if (!audio) return false;
  clearTimeout(guardTimer);
  audio.pause();
  return true;
}

export function resumeCloudVoice() {
  if (!audio) return false;
  if (rearmGuard) rearmGuard();
  const result = audio.play();
  if (result && result.catch) result.catch(() => {});
  return true;
}

export function stopCloudVoice() {
  playId += 1;

  if (audio) {
    audio.pause();
    audio.onended = null;
    audio.onerror = null;
    audio = null;
  }

  if (finishCurrent) {
    const finish = finishCurrent;
    finishCurrent = null;
    finish(false);
  }
}

// ---------- fetching one sentence ----------

function failure(message, { fatal = false, status = 0 } = {}) {
  const error = new Error(message);
  error.fatal = fatal; // true = trying again cannot help (not logged in, daily limit, server not running)
  error.status = status;
  return error;
}

async function fetchOnce(text, lang) {
  if (cloudVoiceDisabled) throw failure("cloud voice disabled for this session", { fatal: true });
  const token = await getAccessToken();
  if (!token) throw failure("not logged in", { fatal: true });

  let response;
  try {
    response = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text, lang }),
    });
  } catch {
    throw failure("voice server not reachable", { fatal: true });
  }

  if (!response.ok) {
    let message = "";
    try {
      message = String((await response.json()).message || "");
    } catch {
      // no readable message
    }

    const dailyLimit = response.status === 429 && /daily/i.test(message);
    throw failure(`voice service ${response.status} ${message}`.trim(), { fatal: dailyLimit || [400, 403, 500].includes(response.status), status: response.status });
  }

  return URL.createObjectURL(await response.blob());
}

// A busy voice service or the per-minute limit is temporary, so try a few times
async function fetchWithRetry(text, lang) {
  let lastError = null;
  let refreshed = false;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await fetchOnce(text, lang);
    } catch (error) {
      lastError = error;
      if (error.status === 401 && !refreshed) {
        refreshed = true;
        try {
          const token = await refreshAccessToken();
          if (token) continue;
        } catch {
          // The next branch disables cloud voice with a concise user notice.
        }
      } else if (error.status === 401) {
        cloudVoiceDisabled = true;
        noticeHandler?.("Voice login expired. Using the device voice. Log in again for the better voice.");
        error.fatal = true;
      }
      if (error.fatal || attempt === 3) break;
      await sleep(error.status === 429 ? 10000 : 1500 * (attempt + 1));
    }
  }

  throw lastError;
}

// Resolves to the blob URL of the sentence's audio (from the saved copy when there is one)
export function getAudioUrl(text, lang = "tamil") {
  const spoken = spokenText(text, lang);
  if (!spoken) return Promise.reject(failure("nothing to read", { fatal: true }));
  if (cloudVoiceDisabled) return Promise.reject(failure("cloud voice disabled for this session", { fatal: true }));

  const key = `${lang}|${spoken}`;
  if (urlCache.has(key)) return Promise.resolve(urlCache.get(key));
  if (inflight.has(key)) return inflight.get(key);

  const job = fetchWithRetry(spoken, lang)
    .then((url) => {
      urlCache.set(key, url);
      return url;
    })
    .finally(() => inflight.delete(key));

  job.catch(() => {}); // the caller handles the error; this only stops a console warning when nobody is waiting
  inflight.set(key, job);
  return job;
}

export function hasCloudAudio(text, lang = "tamil") {
  return urlCache.has(`${lang}|${spokenText(text, lang)}`);
}

// ---------- loading a whole movie's voice ahead of time ----------

// Loads every sentence, a few at a time (the server allows about 30 new sentences a minute).
// All or nothing: the first sentence that cannot be loaded stops the rest, because the movie
// must use ONE voice, never a mix of the natural voice and the browser voice.
//
//   options.lang         "tamil" | "tanglish" | "english"
//   options.concurrency  how many sentences are requested at once (default 3)
//   options.onProgress   (done, total) after each sentence
//   options.isCancelled  () => true to stop early
//
// Resolves { ok, done, total, cancelled }
export async function preloadCloudVoice(texts, { lang = "tamil", concurrency = 3, onProgress, isCancelled } = {}) {
  const unique = [];
  const seen = new Set();

  (texts || []).forEach((text) => {
    const spoken = spokenText(text, lang);
    if (!spoken || seen.has(spoken)) return;
    seen.add(spoken);
    unique.push(text);
  });

  const total = unique.length;
  let done = 0;
  let next = 0;
  let failed = false;
  const cancelled = () => Boolean(isCancelled && isCancelled());

  if (onProgress) onProgress(0, total);

  const worker = async () => {
    while (!failed && !cancelled() && next < total) {
      const text = unique[next];
      next += 1;

      try {
        await getAudioUrl(text, lang);
        done += 1;
        if (onProgress && !cancelled()) onProgress(done, total);
      } catch (error) {
        if (!reportedFailures.has(error.message)) { reportedFailures.add(error.message); console.warn("Cloud voice could not be loaded:", error.message); }
        failed = true;
      }
    }
  };

  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, total)) }, worker));

  return { ok: !failed && !cancelled() && done === total, done, total, cancelled: cancelled() };
}

// ---------- playing one sentence ----------

// Resolves true when the sentence was played to the end, false if it could not play or was stopped
export async function speakCloud(text, { lang = "tamil", rate = 1 } = {}) {
  stopCloudVoice();
  const mine = playId;

  let url;
  try {
    url = await getAudioUrl(text, lang);
  } catch (error) {
    if (error.message !== "nothing to read" && !reportedFailures.has(error.message)) { reportedFailures.add(error.message); console.warn("Cloud voice failed:", error.message); }
    return false;
  }

  if (mine !== playId) return false; // stopped while it was loading

  return new Promise((resolve) => {
    const player = new Audio(url);
    audio = player;
    player.playbackRate = rate;

    const arm = () => {
      clearTimeout(guardTimer);
      guardTimer = setTimeout(() => finish(false), 60000);
    };
    const finish = (played) => {
      clearTimeout(guardTimer);
      if (rearmGuard === arm) rearmGuard = null;
      if (finishCurrent === finish) finishCurrent = null;
      resolve(played);
    };

    finishCurrent = finish;
    rearmGuard = arm;
    arm();
    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    // A pause pressed in the very first moment cancels this start; Play then starts it again
    player.play().catch((error) => { if (!error || error.name !== "AbortError") finish(false); });
  });
}
