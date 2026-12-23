import { step } from "./utils.js";
import { finalizeSteps } from "./messages.js";

export default function linearSearch(input, target) {
  const array = input.slice(0, 20);
  const steps = [step(array, {}, 1, "Start at the first box.", 0, 0)];
  let comparisons = 0;
  for (let i = 0; i < array.length; i += 1) {
    comparisons += 1;
    if (array[i] === target) {
      steps.push(step(array, { found: i }, 2, `The target ${target} was found.`, comparisons, 0));
      return finalizeSteps(steps, "linear");
    }
    steps.push(step(array, { compare: [i, i], range: [i + 1, array.length - 1] }, 2, "This box is not the target, so move right.", comparisons, 0));
  }
  steps.push(step(array, {}, 3, `The target ${target} is not in the array.`, comparisons, 0));
  return finalizeSteps(steps, "linear");
}
