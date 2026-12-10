import * as monaco from "monaco-editor";

import EditorWorker from
"monaco-editor/esm/vs/editor/editor.worker?worker";

import JsonWorker from
"monaco-editor/esm/vs/language/json/json.worker?worker";

import CssWorker from
"monaco-editor/esm/vs/language/css/css.worker?worker";

import HtmlWorker from
"monaco-editor/esm/vs/language/html/html.worker?worker";

import TsWorker from
"monaco-editor/esm/vs/language/typescript/ts.worker?worker";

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
    }
};

const examples = {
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
`
};

const languageNames = {
    python: "Python",
    javascript: "JavaScript",
    cpp: "C++"
};

let editor;

export function initializeEditor() {
    const container = document.getElementById("editor-container");

    editor = monaco.editor.create(container, {
        value: examples.python,
        language: "python",
        theme: "vs-dark",
        automaticLayout: true,
        fontSize: 14,
        fontFamily: "Consolas, monospace",
        minimap: {
            enabled: true
        },
        scrollBeyondLastLine: false,
        roundedSelection: true,
        padding: {
            top: 18
        },
        lineNumbers: "on",
        tabSize: 4,
        wordWrap: "on"
    });

    return editor;
}

export function changeLanguage(language) {
    if (!editor || !examples[language]) return;

    monaco.editor.setModelLanguage(
        editor.getModel(),
        language
    );

    editor.setValue(examples[language]);

    document.getElementById("filename").textContent =
        language === "javascript" ? "main.js" :
        language === "cpp" ? "main.cpp" : "main.py";

    document.getElementById("language-status").textContent =
        languageNames[language];
}

export function resetEditor() {
    const language =
        document.getElementById("language-select").value;

    if (editor) {
        editor.setValue(examples[language]);
    }
}

export function getEditor() {
    return editor;
}