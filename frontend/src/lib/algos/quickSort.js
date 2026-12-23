import { step, finish } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function quickSort(input) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start with the numbers as they are.", 0, 0)];
  let comparisons = 0;
  let swaps = 0;
  function partition(lo, hi) {
    const pivot = array[hi];
    let place = lo;
    for (let i = lo; i < hi; i += 1) {
      comparisons += 1;
      steps.push(step(array, { compare: [i, hi], pivot: hi, range: [lo, hi] }, 2, "Compare this number with the pivot.", comparisons, swaps));
      if (array[i] <= pivot) {
        if (i !== place) {
          [array[i], array[place]] = [array[place], array[i]];
          swaps += 1;
          steps.push(step(array, { swap: [i, place], pivot: hi, range: [lo, hi] }, 3, "Move the smaller number before the pivot.", comparisons, swaps));
        }
        place += 1;
      }
    }
    if (place !== hi) {
      [array[place], array[hi]] = [array[hi], array[place]];
      swaps += 1;
      steps.push(step(array, { swap: [place, hi], pivot: place, range: [lo, hi] }, 4, "Put the pivot between the smaller and bigger numbers.", comparisons, swaps));
    }
    return place;
  }
  function sort(lo, hi) {
    if (lo >= hi) return;
    const pivot = partition(lo, hi);
    sort(lo, pivot - 1);
    sort(pivot + 1, hi);
  }
  sort(0, array.length - 1);
  steps.push(finish(array, 5, "Quick Sort is finished.", comparisons, swaps));
  return finalizeSteps(steps, "quick");
}
