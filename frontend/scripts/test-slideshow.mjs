import assert from "node:assert/strict";
import { createSlideshowClock } from "../src/lib/useSlideshow.js";

const clock = createSlideshowClock(3);
clock.tick(9999);
assert.equal(clock.index, 0);
clock.tick(1);
assert.equal(clock.index, 1, "advances after ten seconds");
clock.goTo(2);
clock.tick(10000);
assert.equal(clock.index, 0, "loops from last to first");
clock.prev();
assert.equal(clock.index, 2, "previous from first goes to last");
clock.goTo(0);
clock.tick(4000);
clock.pause();
clock.tick(9000);
assert.equal(clock.index, 0, "pause stops countdown");
clock.resume();
clock.tick(5999);
assert.equal(clock.index, 0, "resume keeps remaining time");
clock.tick(1);
assert.equal(clock.index, 1);
clock.next();
assert.equal(clock.elapsed, 0, "manual change restarts countdown");
clock.tick(10000);
assert.equal(clock.index, 0);

const reduced = createSlideshowClock(3, { reducedMotion: true });
reduced.tick(60000);
assert.equal(reduced.index, 0, "reduced motion disables auto advance");

console.log("Slideshow tests passed.");
