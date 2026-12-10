import assert from "node:assert/strict";
import { traceToTimeline } from "../src/lib/traceToTimeline.js";

// Each row is [line, variables, outputSize]. A row with line null is the "end" step.
// These rows were recorded from real Python runs (same step shape as traceWorker.js).
function build(program) {
  const steps = program.rows.map(([line, vars, o]) => {
    const converted = {};
    for (const [name, [t, r]] of Object.entries(vars)) converted[name] = { t, r };
    return {
      line,
      ev: line === null ? "end" : "line",
      o,
      stack: [{ name: "main", line, vars: converted }],
    };
  });
  return {
    code: program.code,
    trace: { steps, output: program.output, outCut: false, error: null, truncated: false, kinds: program.kinds },
  };
}

let failed = 0;
function check(name, fn) {
  try {
    fn();
    console.log("PASS  " + name);
  } catch (error) {
    failed += 1;
    console.log("FAIL  " + name);
    console.log("      " + String(error.message).split("\n").join("\n      "));
  }
}

const types = (timeline) => timeline.map((e) => e.type).join(",");

const forProgram = {
  code: "total = 0\nfor i in range(3):\n    total += i\nprint(total)\n",
  output: "3\n",
  kinds: {"1":{"k":"assign"},"2":{"k":"for","body":3,"target":"i"},"3":{"k":"augassign"},"4":{"k":"expr","print":true}},
  rows: [
    [1, {}, 0],
    [2, {"total":["int","0"]}, 0],
    [3, {"total":["int","0"],"i":["int","0"]}, 0],
    [2, {"total":["int","0"],"i":["int","0"]}, 0],
    [3, {"total":["int","0"],"i":["int","1"]}, 0],
    [2, {"total":["int","1"],"i":["int","1"]}, 0],
    [3, {"total":["int","1"],"i":["int","2"]}, 0],
    [2, {"total":["int","3"],"i":["int","2"]}, 0],
    [4, {"total":["int","3"],"i":["int","2"]}, 0],
    [null, {"total":["int","3"],"i":["int","2"]}, 2],
  ],
};

const ifelseProgram = {
  code: "age = 15\nif age >= 18:\n    print(\"adult\")\nelif age >= 13:\n    print(\"teen\")\nelse:\n    print(\"child\")\n",
  output: "teen\n",
  kinds: {"1":{"k":"assign"},"2":{"k":"if","body":3},"3":{"k":"expr","print":true},"4":{"k":"if","body":5},"5":{"k":"expr","print":true},"7":{"k":"expr","print":true}},
  rows: [
    [1, {}, 0],
    [2, {"age":["int","15"]}, 0],
    [4, {"age":["int","15"]}, 0],
    [5, {"age":["int","15"]}, 0],
    [null, {"age":["int","15"]}, 5],
  ],
};

const whileProgram = {
  code: "n = 3\nwhile n > 0:\n    print(n)\n    n -= 1\n",
  output: "3\n2\n1\n",
  kinds: {"1":{"k":"assign"},"2":{"k":"while","body":3},"3":{"k":"expr","print":true},"4":{"k":"augassign"}},
  rows: [
    [1, {}, 0],
    [2, {"n":["int","3"]}, 0],
    [3, {"n":["int","3"]}, 0],
    [4, {"n":["int","3"]}, 2],
    [2, {"n":["int","2"]}, 2],
    [3, {"n":["int","2"]}, 2],
    [4, {"n":["int","2"]}, 4],
    [2, {"n":["int","1"]}, 4],
    [3, {"n":["int","1"]}, 4],
    [4, {"n":["int","1"]}, 6],
    [2, {"n":["int","0"]}, 6],
    [null, {"n":["int","0"]}, 6],
  ],
};

const nestedProgram = {
  code: "for a in range(2):\n    for b in range(2):\n        if b == 1:\n            break\n        print(a)\n",
  output: "0\n1\n",
  kinds: {"1":{"k":"for","body":2,"target":"a"},"2":{"k":"for","body":3,"target":"b"},"3":{"k":"if","body":4},"4":{"k":"break"},"5":{"k":"expr","print":true}},
  rows: [
    [1, {}, 0],
    [2, {"a":["int","0"]}, 0],
    [3, {"a":["int","0"],"b":["int","0"]}, 0],
    [5, {"a":["int","0"],"b":["int","0"]}, 0],
    [2, {"a":["int","0"],"b":["int","0"]}, 2],
    [3, {"a":["int","0"],"b":["int","1"]}, 2],
    [4, {"a":["int","0"],"b":["int","1"]}, 2],
    [1, {"a":["int","0"],"b":["int","1"]}, 2],
    [2, {"a":["int","1"],"b":["int","1"]}, 2],
    [3, {"a":["int","1"],"b":["int","0"]}, 2],
    [5, {"a":["int","1"],"b":["int","0"]}, 2],
    [2, {"a":["int","1"],"b":["int","0"]}, 4],
    [3, {"a":["int","1"],"b":["int","1"]}, 4],
    [4, {"a":["int","1"],"b":["int","1"]}, 4],
    [1, {"a":["int","1"],"b":["int","1"]}, 4],
    [null, {"a":["int","1"],"b":["int","1"]}, 4],
  ],
};


check("plain assignments and print still work", () => {
  const code = "a = 10\nb = 5\nc = a + b\nprint(c)";
  const vars = (o) => ({ ...o });
  const program = {
    code,
    output: "15\n",
    kinds: { 1: { k: "assign" }, 2: { k: "assign" }, 3: { k: "assign" }, 4: { k: "expr", print: true } },
    rows: [
      [1, {}, 0],
      [2, { a: ["int", "10"] }, 0],
      [3, { a: ["int", "10"], b: ["int", "5"] }, 0],
      [4, { a: ["int", "10"], b: ["int", "5"], c: ["int", "15"] }, 0],
      [null, { a: ["int", "10"], b: ["int", "5"], c: ["int", "15"] }, 3],
    ],
  };
  const result = traceToTimeline(build(program));
  assert.equal(result.ok, true);
  assert.deepEqual(result.timeline, [
    { type: "assign", line: 1, name: "a", value: "10", vtype: "int" },
    { type: "assign", line: 2, name: "b", value: "5", vtype: "int" },
    { type: "assign", line: 3, name: "c", value: "15", vtype: "int", expr: "a + b" },
    { type: "print", line: 4, text: "15" },
  ]);
});

check("if / elif / else: one branch event per test, with the real result", () => {
  const result = traceToTimeline(build(ifelseProgram));
  assert.equal(result.ok, true, result.reason);
  const branches = result.timeline.filter((e) => e.type === "branch");
  assert.deepEqual(
    branches.map((e) => [e.line, e.cond, e.result]),
    [[2, "age >= 18", false], [4, "age >= 13", true]]
  );
  const last = result.timeline[result.timeline.length - 1];
  assert.deepEqual(last, { type: "print", line: 5, text: "teen" });
});

check("for loop: 3 rounds, loop variable and += updates", () => {
  const result = traceToTimeline(build(forProgram));
  assert.equal(result.ok, true, result.reason);
  const loops = result.timeline.filter((e) => e.type === "loop");
  assert.deepEqual(loops.map((e) => e.value), ["1", "2", "3"]);
  assert.equal(loops[0].cond, "for i in range(3)");
  assert.equal(loops[0].name, "i");
  const totals = result.timeline.filter((e) => e.name === "total" && e.type === "update");
  assert.deepEqual(totals.map((e) => e.value), ["0", "1", "3"]);
  assert.deepEqual(result.timeline[result.timeline.length - 1], { type: "print", line: 4, text: "3" });
});

check("while loop: rounds counted, the final false test makes no event", () => {
  const result = traceToTimeline(build(whileProgram));
  assert.equal(result.ok, true, result.reason);
  const loops = result.timeline.filter((e) => e.type === "loop");
  assert.deepEqual(loops.map((e) => e.value), ["1", "2", "3"]);
  assert.equal(loops[0].cond, "while n > 0");
  assert.deepEqual(
    result.timeline.filter((e) => e.type === "print").map((e) => e.text),
    ["3", "2", "1"]
  );
});

check("nested loops: inner loop starts again at round 1, break is accepted", () => {
  const result = traceToTimeline(build(nestedProgram));
  assert.equal(result.ok, true, result.reason);
  const inner = result.timeline.filter((e) => e.type === "loop" && e.line === 2);
  assert.deepEqual(inner.map((e) => e.value), ["1", "2", "1", "2"]);
  const outer = result.timeline.filter((e) => e.type === "loop" && e.line === 1);
  assert.deepEqual(outer.map((e) => e.value), ["1", "2"]);
});

check("an unsupported statement is refused, not guessed", () => {
  const broken = build(forProgram);
  broken.trace.kinds[3] = { k: "import" };
  const result = traceToTimeline(broken);
  assert.equal(result.ok, false);
  assert.match(result.reason, /import/);
});

check("a trace that is too long is refused with a clear reason", () => {
  const big = build(whileProgram);
  const result = traceToTimeline(big);
  assert.equal(result.ok, true);
  // pretend the limit is exceeded by repeating the timeline's work
  const many = { ...big.trace, steps: [] };
  const row = big.trace.steps.slice(0, -1);
  for (let i = 0; i < 12; i += 1) many.steps.push(...row);
  many.steps.push(big.trace.steps[big.trace.steps.length - 1]);
  const refused = traceToTimeline({ trace: many, code: big.code });
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /at most 60/);
});

console.log(failed === 0 ? "\nAll tests passed." : "\n" + failed + " test(s) failed.");
process.exit(failed === 0 ? 0 : 1);
