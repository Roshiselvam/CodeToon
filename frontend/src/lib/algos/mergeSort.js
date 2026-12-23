import { step, finish } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function mergeSort(input) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start with the numbers as they are.", 0, 0)];
  let comparisons = 0;
  let swaps = 0;
  function merge(lo, mid, hi) {
    const left = array.slice(lo, mid + 1);
    const right = array.slice(mid + 1, hi + 1);
    let l = 0;
    let r = 0;
    let write = lo;
    while (l < left.length || r < right.length) {
      comparisons += 1;
      const value = r >= right.length || (l < left.length && left[l] <= right[r]) ? left[l++] : right[r++];
      const source = array.findIndex((item, index) => index >= write && item === value);
      if (source !== write) {
        [array[write], array[source]] = [array[source], array[write]];
        swaps += 1;
      }
      steps.push(step(array, { swap: [write, source], range: [lo, hi] }, 4, "Write the next smallest value into the array.", comparisons, swaps));
      write += 1;
    }
  }
  function divide(lo, hi) {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    steps.push(step(array, { range: [lo, hi], mid }, 2, "Split this range into two smaller ranges.", comparisons, swaps));
    divide(lo, mid);
    divide(mid + 1, hi);
    merge(lo, mid, hi);
  }
  divide(0, array.length - 1);
  steps.push(finish(array, 5, "Merge Sort is finished.", comparisons, swaps));
  return finalizeSteps(steps, "merge");
}
