import assert from "node:assert/strict";
import { createDemoClock, phase, at } from "../src/lib/useDemoClock.js";

const clock = createDemoClock(9);
clock.tick(8.5);
assert.equal(clock.t, 8.5);
clock.tick(.5);
assert.equal(clock.t, 0, "clock loops at duration");
clock.tick(2);
clock.pause();
clock.tick(4);
assert.equal(clock.t, 2, "pause holds time");
clock.resume();
clock.tick(1);
assert.equal(clock.t, 3, "resume continues without jumping");
clock.activate();
assert.equal(clock.t, 0, "activation restarts at zero");

const reduced = createDemoClock(9, { reducedMotion: true });
reduced.tick(4);
assert.equal(reduced.t, 0, "reduced motion does not animate");
assert.equal(reduced.finalFrame(), 9);
assert.equal(phase(5, 2, 8), 0.5);
assert.equal(phase(1, 2, 8), 0);
assert.equal(phase(9, 2, 8), 1);
assert.equal(at(4, [0, 2, 5]), 1);
assert.equal(at(-1, [0, 2, 5]), -1);
console.log("Demo clock tests passed.");
