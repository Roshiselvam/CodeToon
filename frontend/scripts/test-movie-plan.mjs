import { traceSimple } from "../src/lib/miniTracer.js";
import { buildMoviePlan } from "../src/lib/moviePlan.js";

let failed = 0;
const ok = (name, cond, extra = "") => { if (!cond) failed += 1; console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : " " + extra}`); };

function plan(lang, code) {
  const t = traceSimple(lang, code);
  if (!t.ok) return { error: t.reason };
  return buildMoviePlan(t.timeline, { language: lang });
}
function clean(p) {
  return p.script.scenes.every((s) => ["en", "tg", "tv"].every((k) => typeof s.text[k] === "string" && s.text[k].length > 10 && !/undefined|NaN|\[object/.test(s.text[k])) && Array.isArray(s.acts) && s.acts.length > 0);
}

console.log("Simple python: assign, print, if/else");
let p = plan("python", 'name = "Student"\nage = 26\nprint("Hello,", name)\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")\n');
ok("planned", p.ok, p.error);
ok("all texts filled", clean(p));
ok("vars in order", p.script.vars.join() === "name,age");
const kinds = p.script.scenes.map((s) => s.acts[0].t).join();
ok("scene kinds", kinds === "wave,give,give,print,decide,print,cheer", kinds);
console.log("   sample EN:", p.script.scenes[1].text.en);
console.log("   sample TG:", p.script.scenes[4].text.tg);
console.log("   sample TV:", p.script.scenes[4].text.tv);

console.log("Long loop is shortened");
p = plan("python", "total = 0\nfor i in range(20):\n    total = total + i\nprint(total)\n");
ok("planned", p.ok, p.error);
ok("all texts filled", clean(p));
const n = p.script.scenes.length;
ok("far fewer scenes than 20 rounds x 2", n < 20, String(n));
const fast = p.script.scenes.find((s) => s.acts[0].t === "fast");
ok("has a fast-forward scene", Boolean(fast));
ok("fast scene updates total and i", fast.acts[0].acts.some((a) => a.name === "total") && fast.acts[0].acts.some((a) => a.name === "i"));
ok("last scene lists final total", /total holds 190/.test(p.script.scenes[n - 1].text.en), p.script.scenes[n - 1].text.en);
console.log("   rounds shown:", p.script.scenes.filter((s) => s.acts[0].t === "round").map((s) => s.acts[0].round).join(","));

console.log("Nested loops in C");
p = plan("c", "#include <stdio.h>\nint main(){\n int s = 0;\n for (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 8; j++) {\n   s = s + 1;\n  }\n }\n printf(\"%d\\n\", s);\n return 0;\n}");
ok("planned", p.ok, p.error);
ok("all texts filled", clean(p));
ok("reasonable length", p.script.scenes.length < 60, String(p.script.scenes.length));
ok("final s is 24", /s holds 24/.test(p.script.scenes.at(-1).text.en), p.script.scenes.at(-1).text.en);

console.log("While loop, JavaScript, Java");
p = plan("javascript", "let n = 3;\nwhile (n > 0) {\n  console.log(n);\n  n--;\n}\n");
ok("js planned", p.ok && clean(p), p.error);
p = plan("java", 'public class M { public static void main(String[] a) { int x = 5; if (x > 10) { System.out.println("big"); } else { System.out.println("small"); } } }');
ok("java planned", p.ok && clean(p), p.error);
console.log("   sample EN loop:", plan("javascript", "let n = 3;\nwhile (n > 0) {\n  n--;\n}\n").script.scenes[2].text.en);
console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
