// Plays every scene of several programs in the 3D engine without a browser (no WebGL needed).
import { traceSimple } from "../src/lib/miniTracer.js";
import { buildMoviePlan } from "../src/lib/moviePlan.js";
import { MovieEngine } from "../src/lib/movieEngine.js";

let failed = 0;
const ok = (name, cond, extra = "") => { if (!cond) failed += 1; console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : " " + extra}`); };

// a fake canvas: enough for the drawing calls the engine makes
const noop = () => {};
const fakeCtx = new Proxy({}, { get: (t, k) => (k === "measureText" ? (s) => ({ width: String(s).length * 12 }) : k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
const createCanvas = () => ({ width: 0, height: 0, getContext: () => fakeCtx });

async function playAll(code, lang) {
  const trace = traceSimple(lang, code);
  if (!trace.ok) return { error: trace.reason };
  const plan = buildMoviePlan(trace.timeline, { language: lang });
  const engine = new MovieEngine({ renderer: null, createCanvas });
  engine.load(plan.script);

  let frames = 0;
  const scenes = plan.script.scenes;
  for (let i = 0; i < scenes.length; i += 1) {
    let done = false;
    engine.go(i).then(() => { done = true; });
    let guard = 0;
    while (!done && guard < 4000) { engine.tick(1 / 30); frames += 1; guard += 1; await Promise.resolve(); await Promise.resolve(); }
    if (!done) return { error: `scene ${i} (${scenes[i].acts[0].t}) never finished`, plan };
  }
  return { engine, plan, trace, frames };
}

const PY = `name = "Student"
age = 26
print("Hello,", name)
print("Your age is:", age)
if age >= 18:
    print("Adult")
else:
    print("Minor")
total = 0
for i in range(8):
    total = total + i
print("Total", total)
`;

console.log("Python movie: every scene plays to the end");
let r = await playAll(PY, "python");
ok("all scenes finished", !r.error, r.error);
if (!r.error) {
  const m = r.engine.model;
  ok("screen matches program output", m.screen.join("\n") + "\n" === r.trace.output || m.screen.join("\n") === r.trace.output.trimEnd(), JSON.stringify(m.screen));
  ok("jar values are the final values", m.jars.get("name").value === '"Student"' && m.jars.get("age").value === "26" && m.jars.get("total").value === "28", JSON.stringify([...m.jars]));
  ok("characters are visible", ["name", "age", "total", "i"].every((n) => r.engine.chars.get(n).g.visible));
  ok("characters walked back home", [...r.engine.chars.values()].every((c) => Math.hypot(c.g.position.x - c.home.x, c.g.position.z - c.home.z) < 0.2));
  ok("teacher back home", Math.hypot(r.engine.teacher.g.position.x - r.engine.teacher.home.x, r.engine.teacher.g.position.z - r.engine.teacher.home.z) < 0.2);
  console.log(`   ${r.plan.script.scenes.length} scenes, ${r.frames} frames (~${Math.round(r.frames / 30)} s of animation)`);
}

console.log("Jumping to any scene (Prev / Next) rebuilds the right state");
if (!r.error) {
  const e = r.engine;
  e.reset(6);
  ok("state after 6 scenes has name, age jars", e.model.jars.has("name") && e.model.jars.has("age") && e.model.screen.length === 2, JSON.stringify(e.model.screen));
  e.reset(0);
  ok("state at scene 0 is empty", e.model.jars.size === 0 && e.model.screen.length === 0 && [...e.chars.values()].every((c) => !c.g.visible));
}

console.log("C program with loops (no print inside the loop)");
r = await playAll(`#include <stdio.h>
int main() {
  int sum = 0;
  for (int i = 1; i <= 3; i++) { sum = sum + i; }
  printf("Sum = %d\\n", sum);
  return 0;
}`, "c");
ok("all scenes finished", !r.error, r.error);
if (!r.error) ok("screen shows Sum = 6", r.engine.model.screen.join("|") === "Sum = 6", JSON.stringify(r.engine.model.screen));

console.log("Java, JavaScript, C++");
for (const [lang, code] of [
  ["java", 'public class M { public static void main(String[] a) { int x = 5; while (x > 3) { System.out.println(x); x--; } } }'],
  ["javascript", 'let n = 2;\nwhile (n > 0) { console.log("n", n); n--; }'],
  ["cpp", '#include <iostream>\nusing namespace std;\nint main(){ int a = 4; if (a > 2) { cout << "big" << endl; } return 0; }'],
]) {
  const res = await playAll(code, lang);
  ok(`${lang} plays`, !res.error, res.error);
}

console.log("Many variables");
r = await playAll("a = 1\nb = 2\nc = 3\nd = 4\ne = 5\nf = 6\nprint(a + b + c + d + e + f)\n", "python");
ok("six variables play", !r.error, r.error);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
