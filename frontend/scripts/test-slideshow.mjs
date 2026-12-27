import assert from "node:assert/strict";
import { SLIDE_SECONDS } from "../src/data/dashboardSlides.js";
import { createSlideshowClock } from "../src/lib/useSlideshow.js";

const ms = SLIDE_SECONDS * 1000;
assert.equal(SLIDE_SECONDS, 7, "default slide duration is 7 seconds");

const clock = createSlideshowClock(3);
clock.tick(ms - 1);
assert.equal(clock.index, 0);
clock.tick(1);
assert.equal(clock.index, 1, "advances after SLIDE_SECONDS");
clock.goTo(2);
clock.tick(ms);
assert.equal(clock.index, 0, "loops from last to first");
clock.prev();
assert.equal(clock.index, 2, "previous from first goes to last");
clock.goTo(0);
clock.tick(3000);
clock.pause();
clock.tick(9000);
assert.equal(clock.index, 0, "pause stops countdown");
clock.resume();
clock.tick(ms - 3001);
assert.equal(clock.index, 0, "resume keeps remaining time");
clock.tick(1);
assert.equal(clock.index, 1);
clock.next();
assert.equal(clock.elapsed, 0, "manual change restarts countdown");
clock.tick(ms);
assert.equal(clock.index, 0);

// Per-slide override (e.g. 7 s default, 15 s movie)
const mixed = createSlideshowClock(3, { durations: [ms, 15000, ms] });
mixed.tick(ms);
assert.equal(mixed.index, 1, "first slide uses 7 s");
mixed.tick(ms);
assert.equal(mixed.index, 1, "movie slide stays past 7 s");
mixed.tick(15000 - ms);
assert.equal(mixed.index, 2, "movie slide advances at 15 s");

const reduced = createSlideshowClock(3, { reducedMotion: true });
reduced.tick(60000);
assert.equal(reduced.index, 0, "reduced motion disables auto advance");

assert.equal(reduced.demoPaused, true);
for (const reason of ["hover", "focus", "touch"]) {
  const clock = createSlideshowClock(2);
  clock.tick(500);
  clock.pause(reason);
  clock.tick(ms);
  assert.equal(clock.elapsed, 500);
  assert.equal(clock.demoPaused, false, reason);
  for (const stop of ["manual", "hidden", "offscreen", "motion"]) {
    clock.pause(stop);
    clock.resume(reason);
    assert.equal(clock.demoPaused, true, stop);
    assert.equal(clock.manualPaused, stop === "manual");
    clock.pause(reason);
    clock.resume(stop);
    assert.equal(clock.demoPaused, false);
    assert.equal(clock.paused, true);
  }
  clock.resume(reason);
  clock.tick(ms - 500);
  assert.equal(clock.index, 1);
}

console.log(`Slideshow tests passed (SLIDE_SECONDS=${SLIDE_SECONDS}).`);
