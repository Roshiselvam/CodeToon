import { step, finish } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function insertionSort(input) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start with the numbers as they are.", 0, 0)];
  let comparisons = 0;
  let swaps = 0;
  for (let i = 1; i < array.length; i += 1) {
    let j = i - 1;
    while (j >= 0) {
      comparisons += 1;
      steps.push(step(array, { compare: [j, j + 1], sorted: Array.from({ length: i }, (_, n) => n) }, 2, "Compare the new number with the number before it.", comparisons, swaps));
      if (array[j] <= array[j + 1]) break;
      [array[j], array[j + 1]] = [array[j + 1], array[j]];
      swaps += 1;
      steps.push(step(array, { swap: [j, j + 1], sorted: Array.from({ length: i }, (_, n) => n) }, 3, "Move the bigger number one place right.", comparisons, swaps));
      j -= 1;
    }
  }
  steps.push(finish(array, 4, "Insertion Sort is finished.", comparisons, swaps));
  return finalizeSteps(steps, "insertion");
}
