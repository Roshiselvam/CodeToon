import { step } from "./utils.js";

const ta = {
  start: "Demo தொடங்குகிறது.",
  push: "ஒரு value stack-ல் மேலே சேர்க்கப்பட்டது.",
  pop: "மேலே உள்ள value வெளியே எடுக்கப்பட்டது.",
  peek: "மேலே உள்ள value மட்டும் பார்க்கப்பட்டது.",
  enqueue: "ஒரு value queue-ன் முடிவில் சேர்க்கப்பட்டது.",
  dequeue: "முன் value queue-ல் இருந்து வெளியே எடுக்கப்பட்டது.",
  call: "இந்த function அழைக்கப்படுகிறது.",
  return: "இந்த value திரும்புகிறது.",
  visit: "இந்த node பார்க்கப்படுகிறது.",
};

function message(en, lang, key) { return lang === "ta" ? (ta[key] || en) : en; }
function extraStep(array, visual, line, en, lang, key) { return { array: array.slice(), visual, highlight: {}, line, message: message(en, lang, key), stats: { comparisons: 0, swaps: 0 } }; }

export function stackSteps(_numbers, _target, lang = "en") {
  const values = [];
  const steps = [extraStep(values, { type: "stack", items: values }, 1, "The stack is empty.", lang, "start")];
  values.push(4); steps.push(extraStep(values, { type: "stack", items: values }, 2, "Push 4 onto the top.", lang, "push"));
  values.push(9); steps.push(extraStep(values, { type: "stack", items: values }, 2, "Push 9 onto the top.", lang, "push"));
  steps.push(extraStep(values, { type: "stack", items: values, peek: values.at(-1) }, 3, "Peek at the top without removing it.", lang, "peek"));
  values.pop(); steps.push(extraStep(values, { type: "stack", items: values }, 4, "Pop the top value.", lang, "pop"));
  return steps;
}

export function queueSteps(_numbers, _target, lang = "en") {
  const values = [];
  const steps = [extraStep(values, { type: "queue", items: values }, 1, "The queue is empty.", lang, "start")];
  values.push(4); steps.push(extraStep(values, { type: "queue", items: values }, 2, "Enqueue 4 at the back.", lang, "enqueue"));
  values.push(9); steps.push(extraStep(values, { type: "queue", items: values }, 2, "Enqueue 9 at the back.", lang, "enqueue"));
  values.shift(); steps.push(extraStep(values, { type: "queue", items: values }, 3, "Dequeue the value at the front.", lang, "dequeue"));
  return steps;
}

export function makeStackOperation(items, value, operation, lang = "en") {
  const next = items.slice();
  if (operation === "push") next.push(value);
  if (operation === "pop") next.pop();
  const key = operation;
  const words = { push: `Push ${value} onto the top.`, pop: "Pop the top value.", peek: `The top value is ${next.at(-1) ?? "empty"}.` };
  return { items: next, steps: [extraStep(next, { type: "stack", items: next, peek: operation === "peek" ? next.at(-1) : undefined }, operation === "push" ? 2 : operation === "pop" ? 4 : 3, words[operation], lang, key)] };
}

export function makeQueueOperation(items, value, operation, lang = "en") {
  const next = items.slice();
  if (operation === "enqueue") next.push(value);
  if (operation === "dequeue") next.shift();
  const words = { enqueue: `Enqueue ${value} at the back.`, dequeue: "Dequeue the front value." };
  return { items: next, steps: [extraStep(next, { type: "queue", items: next }, operation === "enqueue" ? 2 : 3, words[operation], lang, operation)] };
}

export function factorialSteps(n = 5, lang = "en") {
  const steps = [];
  const stack = [];
  function call(value) {
    stack.push(`factorial(${value})`);
    steps.push(extraStep(stack, { type: "recursion", items: stack.slice(), title: "Factorial call stack" }, 1, `Call factorial(${value}).`, lang, "call"));
    if (value > 1) call(value - 1);
    stack.pop();
    steps.push(extraStep(stack, { type: "recursion", items: stack.slice(), title: "Factorial returns" }, 2, `Return from factorial(${value}).`, lang, "return"));
  }
  call(Math.min(8, Math.max(1, n)));
  return steps;
}

export function fibonacciSteps(n = 5, lang = "en") {
  const steps = [];
  const stack = [];
  function call(value) {
    stack.push(`fib(${value})`);
    steps.push(extraStep(stack, { type: "recursion", items: stack.slice(), title: "Fibonacci call tree" }, 1, `Call fib(${value}).`, lang, "call"));
    if (value > 1) { call(value - 1); call(value - 2); }
    stack.pop();
    steps.push(extraStep(stack, { type: "recursion", items: stack.slice(), title: "Fibonacci returns" }, 2, `Return from fib(${value}).`, lang, "return"));
  }
  call(Math.min(6, Math.max(0, n)));
  return steps;
}

export const GRAPH = { A: ["B", "C"], B: ["D", "E"], C: ["F"], D: [], E: ["F"], F: [] };
const GRAPH_POS = { A: [50, 28], B: [20, 90], C: [80, 90], D: [10, 165], E: [50, 165], F: [90, 165] };

export function graphSteps(type = "bfs", start = "A", lang = "en") {
  const actualStart = GRAPH[start] ? start : "A";
  const steps = [];
  const seen = [];
  const pending = [actualStart];
  const queued = new Set([actualStart]);
  steps.push(extraStep(seen, { type: "graph", graph: GRAPH, positions: GRAPH_POS, seen, pending, current: null }, 1, `Start at node ${actualStart}.`, lang, "start"));
  while (pending.length) {
    const current = type === "bfs" ? pending.shift() : pending.pop();
    if (seen.includes(current)) continue;
    seen.push(current);
    for (const next of GRAPH[current]) if (!queued.has(next)) { pending.push(next); queued.add(next); }
    steps.push(extraStep(seen, { type: "graph", graph: GRAPH, positions: GRAPH_POS, seen: seen.slice(), pending: pending.slice(), current }, 2, `Visit node ${current}.`, lang, "visit"));
  }
  return steps;
}

export const EXTRA_ALGORITHMS = [
  { id: "stack", name: "Stack", group: "Data Structures & More", run: stackSteps, description: "Last in, first out: the top item leaves first.", howItWorks: "Push adds to the top. Pop removes the top. Peek looks at the top without removing it.", howItWorksTa: "Push top-ல் சேர்க்கும். Pop top-ல் இருந்து எடுக்கும். Peek top-ஐ மட்டும் பார்க்கும்.", pseudocode: ["Start empty", "Push a value", "Peek at top", "Pop the top", "Done"], complexity: { best: "O(1) — the top is easy to reach.", average: "O(1) — each top action is quick.", worst: "O(1) — no full scan is needed.", space: "O(n) — items stay in the stack." }, comparison: "Like a pile of plates: take the top plate first.", comparisonTa: "Plate pile போல: மேலே உள்ள plate முதலில் வரும்." },
  { id: "queue", name: "Queue", group: "Data Structures & More", run: queueSteps, description: "First in, first out: the front item leaves first.", howItWorks: "Enqueue adds to the back. Dequeue removes the front. Items keep their arrival order.", howItWorksTa: "Enqueue back-ல் சேர்க்கும். Dequeue front-ல் இருந்து எடுக்கும். வந்த order மாறாது.", pseudocode: ["Start empty", "Enqueue at back", "Look at front", "Dequeue front", "Done"], complexity: { best: "O(1) — the front and back are ready.", average: "O(1) — each queue action is quick.", worst: "O(1) — no full scan is needed.", space: "O(n) — items wait in the queue." }, comparison: "Like a line at a shop: the first person is served first.", comparisonTa: "Shop line போல: முதலில் வந்தவர் முதலில் சேவை பெறுவார்." },
  { id: "factorial", name: "Recursion: Factorial", group: "Data Structures & More", run: factorialSteps, description: "See calls grow and return for n × (n - 1)!.", howItWorks: "A function calls a smaller version of itself. Calls grow down to one. Results return back up.", pseudocode: ["Call factorial(n)", "Call factorial(n - 1)", "Return the value"], complexity: { best: "O(n) — one call is made per number.", average: "O(n) — calls follow the same chain.", worst: "O(n) — the chain has n calls.", space: "O(n) — calls wait on the stack." }, comparison: "Like opening nested boxes, then closing them from the smallest box out." },
  { id: "fibonacci", name: "Recursion: Fibonacci", group: "Data Structures & More", run: fibonacciSteps, description: "Watch each number split into two smaller calls.", howItWorks: "A call makes two smaller calls. The tree grows until zero or one. The smaller results join together.", pseudocode: ["Call fib(n)", "Call fib(n - 1)", "Call fib(n - 2)", "Return the value"], complexity: { best: "O(1) — zero and one stop immediately.", average: "O(2ⁿ) — many calls branch out.", worst: "O(2ⁿ) — the tree grows quickly.", space: "O(n) — the deepest branch waits." }, comparison: "Like a family tree where each person introduces two parents." },
  { id: "bfs", name: "Graph Search: BFS", group: "Data Structures & More", run: (_n, target, lang) => graphSteps("bfs", target || "A", lang), description: "Visit nearby graph nodes first with a queue.", howItWorks: "Start at one node. Put neighbours in a queue. Visit the oldest waiting node first.", pseudocode: ["Start at a node", "Add neighbours to queue", "Visit front node", "Repeat until empty"], complexity: { best: "O(V + E) — visit nodes and connections.", average: "O(V + E) — each part is checked once.", worst: "O(V + E) — the whole graph may be visited.", space: "O(V) — the queue can hold nodes." }, comparison: "Like spreading a friendly message to nearby friends, then their friends." },
  { id: "dfs", name: "Graph Search: DFS", group: "Data Structures & More", run: (_n, target, lang) => graphSteps("dfs", target || "A", lang), description: "Follow one graph path deeply before going back.", howItWorks: "Start at one node. Follow a neighbour as far as possible. Back up when a path ends.", pseudocode: ["Start at a node", "Visit a neighbour", "Go deeper", "Back up when needed"], complexity: { best: "O(V + E) — visit nodes and connections.", average: "O(V + E) — each part is checked once.", worst: "O(V + E) — the whole graph may be visited.", space: "O(V) — the path can hold nodes." }, comparison: "Like exploring a maze by walking down one hallway until you must turn back." },
];

export const EXTRA_MAP = Object.fromEntries(EXTRA_ALGORITHMS.map((algorithm) => [algorithm.id, algorithm]));
