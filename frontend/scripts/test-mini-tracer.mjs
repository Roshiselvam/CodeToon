import { traceSimple } from "../src/lib/miniTracer.js";

let failed = 0;
const ok = (name, cond, extra = "") => { if (!cond) failed += 1; console.log(`  ${cond ? "ok  " : "FAIL"} ${name}${cond ? "" : " " + extra}`); };
const types = (r) => r.timeline.map((e) => e.type).join(",");

const PY = `name = "Student"
age = 26
print("Hello,", name)
print("Your age is:", age)
if age >= 18:
    print("Adult")
else:
    print("Minor")
total = 0
for i in range(3):
    total = total + i
print(f"Total is {total}")
count = 0
while count < 2:
    count += 1
`;
const C = `#include <stdio.h>
int main() {
    int age = 26;
    double price = 9.5;
    if (age >= 18) {
        printf("Adult %d\\n", age);
    } else if (age > 10) {
        printf("Teen\\n");
    } else {
        printf("Child\\n");
    }
    int sum = 0;
    for (int i = 1; i <= 3; i++) {
        sum = sum + i;
    }
    printf("Sum = %d, price = %.2f\\n", sum, price);
    return 0;
}`;
const CPP = `#include <iostream>
using namespace std;
int main() {
    int a = 7, b = 2;
    int q = a / b;
    double d = (double)a / b;
    cout << "q = " << q << ", d = " << d << endl;
    int n = 3;
    while (n > 0) {
        cout << n << " ";
        n--;
    }
    cout << endl;
    return 0;
}`;
const JAVA = `public class Main {
    public static void main(String[] args) {
        String name = "Student";
        int age = 26;
        System.out.println("Hello, " + name);
        for (int i = 0; i < 3; i++) {
            if (i % 2 == 0) {
                System.out.println("even " + i);
            } else {
                System.out.println("odd " + i);
            }
        }
        double avg = (age + 4) / 2.0;
        System.out.println("avg " + avg);
    }
}`;
const JS = `let name = "Student";
const age = 26;
console.log("Hello,", name);
let n = 0;
while (n < 3) {
  n++;
  if (n === 2) { continue; }
  console.log(\`n is \${n}\`);
}
console.log(age > 18 ? "adult" : "minor");
`;

console.log("Python");
let r = traceSimple("python", PY);
ok("runs", r.ok, r.reason);
ok("output", r.output === "Hello, Student\nYour age is: 26\nAdult\nTotal is 3\n", JSON.stringify(r.output));
ok("event kinds", /^assign,assign,print,print,branch,print/.test(types(r)), types(r));
const loopEv = r.timeline.filter((e) => e.type === "loop");
ok("for-range rounds + end", loopEv.length >= 4 && loopEv.filter((e) => e.op === "for" && e.result).length === 3 && loopEv.some((e) => e.op === "for" && !e.result), JSON.stringify(loopEv.slice(0, 5)));
const upd = r.timeline.find((e) => e.type === "update" && e.name === "total");
ok("update event has old/exprVals", upd && upd.old === "0" && upd.expr === "total + i" && upd.exprVals === "0 + 0", JSON.stringify(upd));
ok("while loop", r.timeline.filter((e) => e.op === "while").length === 3);

console.log("C");
r = traceSimple("c", C);
ok("runs", r.ok, r.reason);
ok("output", r.output === "Adult 26\nSum = 6, price = 9.50\n", JSON.stringify(r.output));
const br = r.timeline.filter((e) => e.type === "branch");
ok("branch true on first", br.length === 1 && br[0].result === true && br[0].condVals === "26 >= 18", JSON.stringify(br));

console.log("C++");
r = traceSimple("cpp", CPP);
ok("runs", r.ok, r.reason);
ok("int vs double division", r.output.startsWith("q = 3, d = 3.5\n"), JSON.stringify(r.output));
ok("cout loop", r.output === "q = 3, d = 3.5\n3 2 1 \n", JSON.stringify(r.output));

console.log("Java");
r = traceSimple("java", JAVA);
ok("runs", r.ok, r.reason);
ok("output", r.output === "Hello, Student\neven 0\nodd 1\neven 2\navg 15.0\n", JSON.stringify(r.output));

console.log("JavaScript");
r = traceSimple("javascript", JS);
ok("runs", r.ok, r.reason);
ok("output", r.output === "Hello, Student\nn is 1\nn is 3\nadult\n", JSON.stringify(r.output));

console.log("Clear messages for unsupported things");
const bad = [
  ["python", "def f():\n    pass\n", /Functions/],
  ["python", "x = input()\n", /input/],
  ["python", "nums = [1,2]\n", /Lists/],
  ["c", "int main(){ int a[3]; return 0; }", /Arrays/],
  ["c", "int main(){ int x; scanf(\"%d\", &x); }", /input/],
  ["java", "public class A { static int f(){return 1;} public static void main(String[] a){ } }", /Functions/],
  ["python", "while True:\n    x = 1\n", /too many|too long/],
  ["python", "x = 5 / 0\n", /zero/],
];
for (const [lang, code, re] of bad) {
  const res = traceSimple(lang, code);
  ok(`${lang}: ${code.split("\n")[0].slice(0, 30)}`, !res.ok && re.test(res.reason), res.reason);
}

console.log("Python input()");
const PYIN = `name = input("Your name: ")
age = int(input("Your age: "))
print("Hello", name)
if age >= 18:
    print("Adult")
else:
    print("Minor")
`;
r = traceSimple("python", PYIN);
ok("no input -> needInput", !r.ok && r.needInput === true && /Program input/.test(r.reason), r.reason);
ok("prompt reported", r.prompt === "Your name: ", JSON.stringify(r.prompt));
r = traceSimple("python", PYIN, "Anu");
ok("one value -> asks for the second", !r.ok && r.needInput === true && r.prompt === "Your age: ", r.reason);
r = traceSimple("python", PYIN, "Anu\n26\n");
ok("two values -> runs", r.ok, r.reason);
ok("input output", r.ok && r.output === "Your name: Anu\nYour age: 26\nHello Anu\nAdult\n", JSON.stringify(r.output));
ok("age is a whole number", r.ok && r.timeline.some((e) => e.name === "age" && e.value === "26" && e.vtype === "int"), JSON.stringify(r.timeline));
r = traceSimple("python", PYIN, "Anu\nabc");
ok("bad number -> clear message", !r.ok && !r.needInput && /whole number/.test(r.reason), r.reason);
r = traceSimple("python", "x = float(input())\nprint(x * 2)\n", "2.5");
ok("float(input())", r.ok && r.output === "2.5\n5.0\n", JSON.stringify(r.output));
r = traceSimple("python", "x = input()\nprint(x)\ny = input()\nprint(y)\n", "a\n\n");
ok("blank line is a value", r.ok && r.output === "a\na\n\n\n", JSON.stringify(r.output));
r = traceSimple("c", "int main(){ int x; scanf(\"%d\", &x); }", "5");
ok(
  "C scanf stores the input in x",
  r.ok === true && r.timeline.some((event) => event.name === "x" && event.value === "5"),
  r.reason || JSON.stringify(r.timeline)
);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
