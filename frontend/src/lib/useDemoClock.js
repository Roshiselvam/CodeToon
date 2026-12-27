import { useEffect, useRef, useState } from "react";

export function phase(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  return Math.max(0, Math.min(1, (t - start) / (end - start)));
}

export function at(t, times) {
  const list = Array.isArray(times) ? times : [];
  for (let i = list.length - 1; i >= 0; i -= 1) if (t >= list[i]) return i;
  return -1;
}

export function createDemoClock(duration = 9, { reducedMotion = false, speed = 1 } = {}) {
  const rate = Number.isFinite(speed) && speed > 0 ? speed : 1;
  let t = 0;
  let paused = false;
  return {
    get t() { return t; },
    get speed() { return rate; },
    get paused() { return paused; },
    tick(dt) { if (!paused && !reducedMotion) t = (t + Math.max(0, dt) * rate) % duration; return t; },
    pause() { paused = true; },
    resume() { if (!reducedMotion) paused = false; },
    activate() { t = 0; },
    finalFrame() { return duration; },
  };
}

export default function useDemoClock({ duration = 9, paused = false, activeKey = "default", speed = 1 } = {}) {
  const reducedMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const clockRef = useRef(null);
  if (!clockRef.current || clockRef.current.duration !== duration || clockRef.current.speed !== speed) {
    clockRef.current = createDemoClock(duration, { reducedMotion, speed });
    clockRef.current.duration = duration;
  }
  const clock = clockRef.current;
  const [t, setT] = useState(reducedMotion ? clock.finalFrame() : clock.t);
  const lastKey = useRef(activeKey);

  useEffect(() => {
    if (lastKey.current !== activeKey) { lastKey.current = activeKey; clock.activate(); setT(reducedMotion ? clock.finalFrame() : 0); }
  }, [activeKey, clock, reducedMotion]);
  useEffect(() => { if (paused) clock.pause(); else clock.resume(); }, [clock, paused]);
  useEffect(() => {
    if (reducedMotion) return undefined;
    let frame;
    let last = performance.now();
    const loop = (now) => { frame = requestAnimationFrame(loop); clock.tick((now - last) / 1000); last = now; setT(clock.t); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [clock, reducedMotion]);
  useEffect(() => {
    const onVisibility = () => (document.hidden ? clock.pause() : (paused ? clock.pause() : clock.resume()));
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [clock, paused]);
  return { t, progress: t / duration, reducedMotion, phase, at };
}
