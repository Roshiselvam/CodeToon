export function clone(values) {
  return values.slice();
}

export function step(array, highlight, line, message, comparisons, swaps) {
  return {
    array: clone(array),
    highlight: highlight || {},
    line,
    message,
    stats: { comparisons, swaps },
  };
}

export function finish(array, line, message, comparisons, swaps, sorted = true) {
  return step(array, sorted ? { sorted: array.map((_, index) => index) } : {}, line, message, comparisons, swaps);
}
