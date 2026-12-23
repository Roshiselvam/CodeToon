import { step, finish } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function selectionSort(input) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start with the numbers as they are.", 0, 0)];
  let comparisons = 0;
  let swaps = 0;
  for (let start = 0; start < array.length - 1; start += 1) {
    let smallest = start;
    for (let i = start + 1; i < array.length; i += 1) {
      comparisons += 1;
      steps.push(step(array, { compare: [smallest, i], sorted: Array.from({ length: start }, (_, n) => n) }, 2, "Compare this number with the smallest seen so far.", comparisons, swaps));
      if (array[i] < array[smallest]) smallest = i;
    }
    if (smallest !== start) {
      [array[start], array[smallest]] = [array[smallest], array[start]];
      swaps += 1;
      steps.push(step(array, { swap: [start, smallest], sorted: Array.from({ length: start + 1 }, (_, n) => n) }, 3, "Put the smallest number in its place.", comparisons, swaps));
    }
  }
  steps.push(finish(array, 4, "Selection Sort is finished.", comparisons, swaps));
  return finalizeSteps(steps, "selection");
}
