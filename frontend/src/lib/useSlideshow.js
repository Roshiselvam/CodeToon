import { useCallback, useEffect, useRef, useState } from "react";
import { SLIDE_SECONDS } from "../data/dashboardSlides.js";

const DEFAULT_DURATION_MS = SLIDE_SECONDS * 1000;

export function createSlideshowClock(length, { duration = DEFAULT_DURATION_MS, durations = null, reducedMotion = false } = {}) {
  let index = 0;
  let elapsed = 0;
  const holds = new Set(reducedMotion ? ["motion"] : []);
  return {
    length,
    get index() { return index; },
    get elapsed() { return elapsed; },
    get paused() { return holds.size > 0; },
    get demoPaused() { return ["manual", "hidden", "offscreen", "motion"].some(reason => holds.has(reason)); },
    get manualPaused() { return holds.has("manual"); },
    tick(ms) {
      if (holds.size || length < 2) return index;
      elapsed += Math.max(0, ms);
      while (elapsed >= (durations?.[index] || duration)) { elapsed -= (durations?.[index] || duration); index = (index + 1) % length; }
      return index;
    },
    pause(reason = "manual") { holds.add(reason); },
    resume(reason = "manual") { holds.delete(reason); },
    next() { index = (index + 1) % length; elapsed = 0; return index; },
    prev() { index = (index - 1 + length) % length; elapsed = 0; return index; },
    goTo(next) { index = ((next % length) + length) % length; elapsed = 0; return index; },
  };
}

export default function useSlideshow(length, { duration = DEFAULT_DURATION_MS, durations = null } = {}) {
  const reducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const clockRef = useRef(null);
  if (!clockRef.current || clockRef.current.length !== length) clockRef.current = createSlideshowClock(length, { duration, durations, reducedMotion });
  const clock = clockRef.current;
  const [index, setIndex] = useState(clock.index);
  const [progress, setProgress] = useState(0);
  const [demoPaused, setDemoPaused] = useState(clock.demoPaused);
  const [manualPaused, setManualPaused] = useState(clock.manualPaused);

  const sync = useCallback(() => {
    setIndex(clock.index);
    setProgress(clock.elapsed / (durations?.[clock.index] || duration));
    setDemoPaused(clock.demoPaused);
    setManualPaused(clock.manualPaused);
  }, [clock, duration, durations]);
  const go = useCallback((action) => { action(); sync(); }, [sync]);
  const next = useCallback(() => go(() => clock.next()), [clock, go]);
  const prev = useCallback(() => go(() => clock.prev()), [clock, go]);
  const goTo = useCallback((value) => go(() => clock.goTo(value)), [clock, go]);
  const pause = useCallback(reason => go(() => clock.pause(reason)), [clock, go]);
  const resume = useCallback(reason => go(() => clock.resume(reason)), [clock, go]);
  const toggleManual = useCallback(() => {
    if (clock.manualPaused) resume("manual");
    else pause("manual");
  }, [clock, pause, resume]);

  useEffect(() => {
    const timer = setInterval(() => { clock.tick(100); sync(); }, 100);
    return () => clearInterval(timer);
  }, [clock, sync]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? pause("hidden") : resume("hidden"));
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [pause, resume]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => media.matches ? pause("motion") : resume("motion");
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [pause, resume]);

  return { index, progress, demoPaused, manualPaused, toggleManual, next, prev, goTo, pause, resume };
}
