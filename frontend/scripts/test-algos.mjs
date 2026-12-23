import assert from "node:assert/strict";
import { ALGORITHMS, EXTRA_ALGORITHMS } from "../src/lib/algos/index.js";
import { ALLOWED_KINDS } from "../src/lib/algos/messages.js";

function multiset(values) {
  return values.slice().sort((a, b) => a - b).join(",");
}

function randomArray(length) {
  return Array.from({ length }, () => Math.floor(Math.random() * 31) - 15);
}

function validateSteps(algorithm, input, steps) {
  assert.ok(steps.length >= 2, `${algorithm.id}: needs a start and finish step`);
  const originalSet = multiset(input);
  for (const item of steps) {
    assert.equal(multiset(item.array), originalSet, `${algorithm.id}: values changed`);
    assert.ok(item.message?.en?.trim() && item.message?.ta?.trim(), `${algorithm.id}: empty bilingual message`);
    assert.ok(item.speak?.en?.trim() && item.speak?.ta?.trim(), `${algorithm.id}: empty bilingual voice text`);
    assert.ok(item.speak.en.length <= 200 && item.speak.ta.length <= 200, `${algorithm.id}: voice text too long`);
    assert.ok(!/[{][^}]+[}]/.test(item.message.en) && !/[{][^}]+[}]/.test(item.message.ta), `${algorithm.id}: placeholder in message`);
    assert.ok(/[\u0B80-\u0BFF]/u.test(item.message.ta), `${algorithm.id}: Tamil text missing`);
    assert.ok(ALLOWED_KINDS.includes(item.kind), `${algorithm.id}: invalid kind`);
    assert.ok(item.chapter.index >= 1 && item.chapter.index <= item.chapter.total, `${algorithm.id}: invalid chapter`);
    assert.ok(Number.isInteger(item.line) && item.line >= 1 && item.line <= algorithm.pseudocode.length, `${algorithm.id}: invalid line`);
    for (const index of item.highlight.sorted || []) assert.ok(index >= 0 && index < item.array.length, `${algorithm.id}: invalid sorted highlight`);
  }
}

for (const algorithm of ALGORITHMS) {
  for (let run = 0; run < 50; run += 1) {
    const length = [1, 2, 5, 8, 12][run % 5];
    const input = randomArray(length);
    if (algorithm.group === "Sorting") {
      const steps = algorithm.run(input);
      validateSteps(algorithm, input, steps);
      assert.equal(steps[0].kind, "intro", `${algorithm.id}: first step is not intro`);
      assert.equal(steps.at(-1).kind, "done", `${algorithm.id}: last step is not done`);
      assert.deepEqual(steps.at(-1).array, input.slice().sort((a, b) => a - b), `${algorithm.id}: not sorted`);
    } else {
      const target = run % 2 === 0 ? input[run % input.length] : 999;
      const steps = algorithm.run(input, target);
      validateSteps(algorithm, input, steps);
      const found = steps.at(-1).highlight.found;
      if (algorithm.id === "binary" && found !== undefined) assert.equal(steps.at(-1).array[found], target, "binary: wrong found value");
      else if (found !== undefined) assert.equal(input[found], target, `${algorithm.id}: wrong found index`);
      else assert.equal(input.includes(target), false, `${algorithm.id}: missed target`);
    }
  }
  console.log(`${algorithm.name}: 50 runs passed`);
}

console.log("Algorithm tests passed.");

for (const algorithm of EXTRA_ALGORITHMS) {
  const steps = algorithm.run([5, 3, 8], 5, "en");
  assert.ok(steps.length >= 2, `${algorithm.id}: needs demo steps`);
  for (const item of steps) {
    assert.ok(item.message.trim(), `${algorithm.id}: empty message`);
    assert.ok(Number.isInteger(item.line) && item.line >= 1 && item.line <= algorithm.pseudocode.length, `${algorithm.id}: invalid line`);
    assert.ok(item.visual, `${algorithm.id}: missing visual state`);
  }
  console.log(`${algorithm.name}: demo passed`);
}

console.log("Extra algorithm tests passed.");
