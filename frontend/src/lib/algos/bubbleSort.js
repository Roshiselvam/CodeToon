import { step, finish } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function bubbleSort(input) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start with the numbers as they are.", 0, 0)];
  let comparisons = 0;
  let swaps = 0;
  for (let end = array.length - 1; end > 0; end -= 1) {
    let moved = false;
    for (let i = 0; i < end; i += 1) {
      comparisons += 1;
      steps.push(step(array, { compare: [i, i + 1], sorted: Array.from({ length: array.length - end }, (_, n) => end + n) }, 2, "Compare two neighbours.", comparisons, swaps));
      if (array[i] > array[i + 1]) {
        [array[i], array[i + 1]] = [array[i + 1], array[i]];
        swaps += 1;
        moved = true;
        steps.push(step(array, { swap: [i, i + 1], sorted: Array.from({ length: array.length - end }, (_, n) => end + n) }, 3, "Swap them because the left number is bigger.", comparisons, swaps));
      }
    }
    if (!moved) break;
  }
  steps.push(finish(array, 4, "Bubble Sort is finished.", comparisons, swaps));
  return finalizeSteps(steps, "bubble");
}
