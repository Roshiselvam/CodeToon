import { step } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function binarySearch(input, target) {
  const original = input.slice(0, 20);
  const array = original.slice().sort((a, b) => a - b);
  const steps = [step(original, {}, 1, "Binary Search sorts the numbers first.", 0, 0)];
  let comparisons = 0;
  let lo = 0;
  let hi = array.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    comparisons += 1;
    steps.push(step(array, { range: [lo, hi], mid }, 2, "Check the middle number in the blue range.", comparisons, 0));
    if (array[mid] === target) {
      steps.push(step(array, { found: mid, range: [lo, hi], mid }, 3, `The target ${target} was found.`, comparisons, 0));
      return finalizeSteps(steps, "binary");
    }
    if (array[mid] < target) {
      lo = mid + 1;
      steps.push(step(array, { range: [lo, hi] }, 4, "The target is bigger, so keep the right half.", comparisons, 0));
    } else {
      hi = mid - 1;
      steps.push(step(array, { range: [lo, hi] }, 5, "The target is smaller, so keep the left half.", comparisons, 0));
    }
  }
  steps.push(step(array, {}, 6, `The target ${target} is not in the array.`, comparisons, 0));
  return finalizeSteps(steps, "binary");
}
