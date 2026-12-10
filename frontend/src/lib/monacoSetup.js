import * as monaco from "monaco-editor";

import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import JsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import CssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker";
import HtmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker";
import TsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";

globalThis.MonacoEnvironment = {
  getWorker(_, label) {
    switch (label) {
      case "json":
        return new JsonWorker();
      case "css":
      case "scss":
      case "less":
        return new CssWorker();
      case "html":
      case "handlebars":
      case "razor":
        return new HtmlWorker();
      case "javascript":
      case "typescript":
        return new TsWorker();
      default:
        return new EditorWorker();
    }
  },
};

export const examples = {
  python: `# Welcome to CodeToon!

name = "Student"
age = 20

print("Hello,", name)
print("Your age is:", age)

for i in range(1, 6):
    print("Number:", i)
`,

  javascript: `// Welcome to CodeToon!

const name = "Student";
const age = 20;

console.log("Hello,", name);
console.log("Your age is:", age);

for (let i = 1; i <= 5; i++) {
    console.log("Number:", i);
}
`,

  c: `// Welcome to CodeToon!

#include <stdio.h>

int main() {
    char name[] = "Student";
    int age = 20;

    printf("Hello, %s\\n", name);
    printf("Your age is: %d\\n", age);

    for (int i = 1; i <= 5; i++) {
        printf("Number: %d\\n", i);
    }

    return 0;
}
`,

  cpp: `// Welcome to CodeToon!

#include <iostream>
using namespace std;

int main() {
    string name = "Student";
    int age = 20;

    cout << "Hello, " << name << endl;
    cout << "Your age is: " << age << endl;

    for (int i = 1; i <= 5; i++) {
        cout << "Number: " << i << endl;
    }

    return 0;
}
`,

  java: `// Welcome to CodeToon!

public class Main {
    public static void main(String[] args) {
        String name = "Student";
        int age = 20;

        System.out.println("Hello, " + name);
        System.out.println("Your age is: " + age);

        for (int i = 1; i <= 5; i++) {
            System.out.println("Number: " + i);
        }
    }
}
`,
};

// Order used by the language dropdown
export const languageOrder = ["python", "javascript", "c", "cpp", "java"];

export const languageInfo = {
  python: { label: "Python", file: "main.py" },
  javascript: { label: "JavaScript", file: "main.js" },
  c: { label: "C", file: "main.c" },
  cpp: { label: "C++", file: "main.cpp" },
  java: { label: "Java", file: "Main.java" },
};

export { monaco };