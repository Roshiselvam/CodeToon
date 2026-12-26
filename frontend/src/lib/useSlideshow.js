import { useCallback, useEffect, useRef, useState } from "react";

export function createSlideshowClock(length, { duration = 10000, durations = null, reducedMotion = false } = {}) {
  let index = 0;
  let elapsed = 0;
  let paused = Boolean(reducedMotion);
  return {
    length,
    get index() { return index; },
    get elapsed() { return elapsed; },
    get paused() { return paused; },
    tick(ms) {
      if (paused || reducedMotion || length < 2) return index;
      elapsed += Math.max(0, ms);
      while (elapsed >= (durations?.[index] || duration)) { elapsed -= (durations?.[index] || duration); index = (index + 1) % length; }
      return index;
    },
    pause() { paused = true; },
    resume() { if (!reducedMotion) paused = false; },
    next() { index = (index + 1) % length; elapsed = 0; return index; },
    prev() { index = (index - 1 + length) % length; elapsed = 0; return index; },
    goTo(next) { index = ((next % length) + length) % length; elapsed = 0; return index; },
  };
}

export default function useSlideshow(length, { duration = 10000, durations = null } = {}) {
  const reducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const clockRef = useRef(null);
  if (!clockRef.current || clockRef.current.length !== length) clockRef.current = createSlideshowClock(length, { duration, durations, reducedMotion });
  const clock = clockRef.current;
  const [index, setIndex] = useState(clock.index);
  const [progress, setProgress] = useState(0);
  const [paused, setPausedState] = useState(clock.paused);

  const sync = useCallback(() => { setIndex(clock.index); setProgress(clock.elapsed / (durations?.[clock.index] || duration)); setPausedState(clock.paused); }, [clock, duration, durations]);
  const go = useCallback((action) => { action(); sync(); }, [sync]);
  const next = useCallback(() => go(() => clock.next()), [clock, go]);
  const prev = useCallback(() => go(() => clock.prev()), [clock, go]);
  const goTo = useCallback((value) => go(() => clock.goTo(value)), [clock, go]);
  const holds = useRef(new Set());
  const pause = useCallback(reason => { holds.current.add(reason); go(() => clock.pause()); }, [clock, go]);
  const resume = useCallback(reason => {
    holds.current.delete(reason);
    if (!holds.current.size) go(() => clock.resume());
  }, [clock, go]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = setInterval(() => { clock.tick(100); sync(); }, 100);
    return () => clearInterval(timer);
  }, [clock, reducedMotion, sync]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? pause("hidden") : resume("hidden"));
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [pause, resume]);

  return { index, progress, paused, next, prev, goTo, pause, resume };
}
