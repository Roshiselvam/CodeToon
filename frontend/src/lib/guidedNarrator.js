export function createGuidedNarrator({ steps = [], language = "en", speed = 1, voiceOn = true, voice = null, speakFn = async () => false, preloadFn = async () => ({ ok: true }), cancelFn = () => {} } = {}) {
  const cache = new Map();
  let generation = 0;
  let activeCancel = null;
  const cloudLanguage = language === "en" ? "english" : "tamil";
  const textFor = (index) => steps[index]?.speak?.[language] || steps[index]?.speak?.en || "";
  const readingTime = (text) => Math.max(1800, String(text).length * 60) / Math.max(0.5, Number(speed) || 1);
  function cancel() { generation += 1; if (activeCancel) activeCancel(); activeCancel = null; cancelFn(); }
  async function speakStep(index) {
    cancel();
    const mine = generation;
    const text = textFor(index);
    if (!text) return true;
    const key = `${language}|${text}`;
    if (cache.has(key)) return cache.get(key);
    const promise = new Promise((resolve) => {
      let settled = false;
      let safetyTimer = null;
      const finish = (value) => { if (!settled) { settled = true; activeCancel = null; resolve(value); } };
      activeCancel = () => finish(false);
      (async () => {
        if (voiceOn) {
          safetyTimer = setTimeout(() => finish(true), Math.max(4000, readingTime(text) * 2 + 3000));
          const spoken = await speakFn(text, { cloud: cloudLanguage, voice, rate: speed });
          if (mine !== generation) return finish(false);
          if (spoken) { clearTimeout(safetyTimer); return finish(true); }
          clearTimeout(safetyTimer);
        }
        const timer = setTimeout(() => finish(true), readingTime(text));
        activeCancel = () => { clearTimeout(timer); clearTimeout(safetyTimer); finish(false); };
      })().catch(() => {
        clearTimeout(safetyTimer);
        const timer = setTimeout(() => finish(true), readingTime(text));
        activeCancel = () => { clearTimeout(timer); finish(false); };
      });
    });
    cache.set(key, promise);
    const result = await promise;
    if (!result) cache.delete(key);
    return result;
  }
  function preloadNext(index) {
    const texts = steps.slice(index + 1, index + 4).map((item) => item?.speak?.[language]).filter(Boolean);
    if (!texts.length || !voiceOn) return Promise.resolve({ ok: true, done: 0, total: 0 });
    return preloadFn(texts, { lang: cloudLanguage, concurrency: 3 });
  }
  return { speak: speakStep, cancel, preloadNext, cacheSize: () => cache.size };
}
