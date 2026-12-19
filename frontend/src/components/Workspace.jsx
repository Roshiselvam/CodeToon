import React, { useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import {
  monaco,
  examples,
  languageInfo,
  languageOrder,
} from "../lib/monacoSetup";
import { runJavaScript } from "../lib/jsRunner";
import { runC } from "../lib/cRunner";
import { runPython } from "../lib/pyRunner";
import { runCpp } from "../lib/cppRunner";
import { runJava } from "../lib/javaRunner";
import "../css/workspace.css";
import "../css/run-tools.css";
import "../css/console-input.css";
import "../css/explain.css";

const STATUS_LABELS = {
  idle: "Idle",
  info: "Info",
  running: "Running...",
  success: "Success",
  error: "Error",
};

const RUN_TIME_LIMIT_MS = 5000;

// Languages that can run in the browser right now
const RUNNERS = {
  javascript: runJavaScript,
  python: runPython,
  cpp: runCpp,
  c: runC,
  java: runJava,
};

function storageKey(userId, language) {
  return `codetoon-code-${userId}-${language}`;
}

function loadSavedCode(userId, language) {
  try {
    return localStorage.getItem(storageKey(userId, language));
  } catch {
    return null;
  }
}

export default function Workspace({
  user,
  draft,
  onNavigate,
  onExplainCode,
  onLogout,
}) {
  const [initialDraft] = useState(() =>
    languageOrder.includes(draft?.language) && typeof draft.code === "string" ? draft : null
  );
  const [language, setLanguage] = useState(initialDraft?.language ?? "python");

  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const modelsRef = useRef({});
  const languageRef = useRef(language);
  const saveRef = useRef(null);
  const runRef = useRef(null);
  const runnerRef = useRef(null);
  const runningRef = useRef(false);
  const inputRef = useRef("");
  const noticeTimerRef = useRef(null);
  const consoleInputRef = useRef(null);

  const [output, setOutput] = useState({ status: "idle", text: "" });
  const [notice, setNotice] = useState("");
  const [running, setRunning] = useState(false);
  const [stdin, setStdin] = useState("");
  const [waitingInput, setWaitingInput] = useState(false);
  const [consoleInput, setConsoleInput] = useState("");
  const [mobilePanel, setMobilePanel] = useState("code");
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  // Remember that this user has opened the editor (used by the dashboard checklist)
  useEffect(() => {
    try {
      localStorage.setItem(`codetoon-editor-visited-${user.id}`, "1");
    } catch {
      // storage unavailable, ignore
    }
  }, [user.id]);

  // Stop any running program when leaving the page
  useEffect(() => {
    return () => {
      runnerRef.current?.cancel();
      runnerRef.current = null;
    };
  }, []);

  // Move the cursor to the input line when the program asks for input
  useEffect(() => {
    if (waitingInput && consoleInputRef.current) {
      consoleInputRef.current.focus();
      consoleInputRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [waitingInput]);

  // Create the Monaco editor with one model per language
  useEffect(() => {
    const models = {};

    for (const id of languageOrder) {
      const code = initialDraft?.language === id
        ? initialDraft.code
        : loadSavedCode(user.id, id) ?? examples[id];
      models[id] = monaco.editor.createModel(code, id);
    }

    modelsRef.current = models;

    const editor = monaco.editor.create(containerRef.current, {
      model: models[languageRef.current],
      theme: "vs-dark",
      automaticLayout: true,
      fontSize: 14,
      fontFamily: "Consolas, monospace",
      minimap: { enabled: !window.matchMedia("(max-width: 900px)").matches },
      scrollBeyondLastLine: false,
      roundedSelection: true,
      padding: { top: 18 },
      lineNumbers: "on",
      tabSize: 4,
      wordWrap: "on",
    });

    // Ctrl+S / Cmd+S saves instead of opening the browser "Save page" dialog
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (saveRef.current) saveRef.current();
    });

    // Ctrl+Enter / Cmd+Enter runs the code
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (runRef.current) runRef.current();
    });

    editorRef.current = editor;

    const viewport = window.visualViewport;
    const relayout = () => editor.layout();
    viewport?.addEventListener("resize", relayout);
    viewport?.addEventListener("scroll", relayout);

    return () => {
      viewport?.removeEventListener("resize", relayout);
      viewport?.removeEventListener("scroll", relayout);
      editor.dispose();
      Object.values(models).forEach((model) => model.dispose());
      editorRef.current = null;
      modelsRef.current = {};
      clearTimeout(noticeTimerRef.current);
    };
  }, [user.id, initialDraft]);

  // ---------- helpers ----------

  function showNotice(message) {
    setNotice(message);
    clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(""), 2500);
  }

  function clearInput() {
    inputRef.current = "";
    setStdin("");
  }

  function getModel() {
    return modelsRef.current[languageRef.current] || null;
  }

  function getCode() {
    const model = getModel();
    return model ? model.getValue() : "";
  }

  // ---------- handlers ----------

  function handleLanguageChange(event) {
    const next = event.target.value;
    const editor = editorRef.current;
    const model = modelsRef.current[next];
    if (!editor || !model) return;

    editor.setModel(model);
    languageRef.current = next;
    setLanguage(next);
    clearInput();
    setOutput({
      status: "info",
      text: `${languageInfo[next].label} editor ready.`,
    });
    editor.focus();
  }

  function handleReset() {
    if (!window.confirm("Reset your code to the default example?")) return;
    const model = getModel();
    if (!model) return;

    model.setValue(examples[languageRef.current]);
    clearInput();
    setOutput({ status: "info", text: "Code has been reset." });
  }

  function handleClearCode() {
    if (!window.confirm("Clear all code in the editor?")) return;
    const model = getModel();
    if (!model) return;

    model.setValue("");
    clearInput();
    editorRef.current?.focus();
  }

  async function handleCopy() {
    const code = getCode();
    if (!code) {
      showNotice("Nothing to copy");
      return;
    }

    try {
      await navigator.clipboard.writeText(code);
      showNotice("Code copied");
    } catch {
      showNotice("Copy failed. Select the code and press Ctrl+C.");
    }
  }

  function handleSave() {
    try {
      localStorage.setItem(
        storageKey(user.id, languageRef.current),
        getCode()
      );
      showNotice(
        `Saved ${languageInfo[languageRef.current].file} in this browser`
      );
    } catch {
      showNotice("Could not save: browser storage is unavailable");
    }
  }
  saveRef.current = handleSave;

  function handleDownload() {
    const code = getCode();
    if (!code) {
      showNotice("Nothing to download");
      return;
    }

    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = languageInfo[languageRef.current].file;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showNotice(`Downloaded ${languageInfo[languageRef.current].file}`);
  }

  async function handleFormat() {
    const editor = editorRef.current;
    if (!editor) return;

    if (languageRef.current !== "javascript") {
      showNotice(
        `Formatting is not available for ${
          languageInfo[languageRef.current].label
        } yet`
      );
      return;
    }

    const action = editor.getAction("editor.action.formatDocument");
    if (!action) {
      showNotice("Formatter is not available");
      return;
    }

    try {
      await action.run();
      showNotice("Code formatted");
    } catch {
      showNotice("Formatting failed");
    }
  }

  function handleRun() {
    if (runningRef.current) return;

    const lang = languageRef.current;
    const code = getCode();

    if (!code.trim()) {
      setOutput({ status: "error", text: "Please write some code first." });
      return;
    }

    const runner = RUNNERS[lang];

    if (!runner) {
      setOutput({
        status: "info",
        text:
          `${languageInfo[lang].label} support is coming soon.\n\n` +
          "JavaScript, Python and C++ run in your browser today.",
      });
      return;
    }

    runningRef.current = true;
    setRunning(true);
    setWaitingInput(false);
    setConsoleInput("");
    setOutput({ status: "running", text: "" });

    runnerRef.current = runner(code, {
      input: inputRef.current,
      timeoutMs: RUN_TIME_LIMIT_MS,
      onUpdate: (text) => setOutput({ status: "running", text }),
      onNeedInput: () => setWaitingInput(true),
      onFinish: ({ status, text }) => {
        runningRef.current = false;
        runnerRef.current = null;
        setRunning(false);
        setWaitingInput(false);
        setConsoleInput("");
        setOutput({ status, text });
        if (window.matchMedia("(max-width: 900px)").matches) setMobilePanel("output");

        if (status === "success") {
          try {
            localStorage.setItem(`codetoon-first-run-${user.id}`, "1");
          } catch {
            // storage unavailable, ignore
          }
        }
      },
    });
  }
  runRef.current = handleRun;

  function handleStop() {
    runnerRef.current?.stop();
  }

  // Open the AI Explainer page with the code from this editor
  function handleExplain() {
    const code = getCode();

    if (!code.trim()) {
      showNotice("Write some code first");
      return;
    }

    if (onExplainCode) onExplainCode(languageRef.current, code);
  }

  function handleInputChange(event) {
    inputRef.current = event.target.value;
    setStdin(event.target.value);
  }

  // Send the line typed in the Output panel to the waiting program
  function handleSendInput() {
    const runner = runnerRef.current;
    if (!runner || !runner.sendInput) return;

    runner.sendInput(consoleInput);
    setConsoleInput("");
    setWaitingInput(false);
  }

  // Tell the waiting program there is no more input (Ctrl+D)
  function handleEndInput() {
    const runner = runnerRef.current;
    if (!runner || !runner.sendEof) return;

    runner.sendEof();
    setConsoleInput("");
    setWaitingInput(false);
  }

  function handleConsoleKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSendInput();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
      event.preventDefault();
      handleEndInput();
    }
  }

  return (
    <div className="ct-workspace">
      <Sidebar
        user={user}
        page="editor"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Code Editor</h1>
            <p>Write code and see how it works.</p>
          </div>

          <div className="online-status">
            <span className="status-dot"></span>
            Signed in
          </div>
        </header>

        <div className="mobile-editor-tabs" role="tablist" aria-label="Editor panels">
          {[
            ["code", "Code"],
            ["input", "Input"],
            ["output", "Output"],
          ].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mobilePanel === id} className={mobilePanel === id ? "active" : ""} onClick={() => setMobilePanel(id)}>
              {label}
            </button>
          ))}
        </div>

        <div className="editor-toolbar">
          <div className="file-info">
            <span className="file-icon">📄</span>
            <span>{languageInfo[language].file}</span>
            {notice && <span className="toolbar-notice">{notice}</span>}
          </div>

          <div className={"toolbar-actions" + (mobileToolsOpen ? " mobile-tools-open" : "")}>
            <select
              value={language}
              onChange={handleLanguageChange}
              disabled={running}
            >
              {languageOrder.map((id) => (
                <option key={id} value={id}>
                  {languageInfo[id].label}
                </option>
              ))}
            </select>
            <button type="button" className="mobile-tools-toggle" aria-expanded={mobileToolsOpen} onClick={() => setMobileToolsOpen((open) => !open)}>
              {mobileToolsOpen ? "Close" : "•••"}
            </button>

            <button className="secondary-button" onClick={handleFormat}>
              Format
            </button>
            <button className="secondary-button" onClick={handleCopy}>
              Copy
            </button>
            <button className="secondary-button" onClick={handleDownload}>
              Download
            </button>
            <button className="secondary-button" onClick={handleSave}>
              Save
            </button>
            <button className="secondary-button" onClick={handleClearCode}>
              Clear Code
            </button>
            <button className="secondary-button" onClick={handleReset}>
              Reset
            </button>

            <button
              className="explain-button"
              onClick={handleExplain}
              disabled={running}
              title="Open this code in the AI Explainer"
            >
              💡 Explain
            </button>

            {running && (
              <button className="stop-button" onClick={handleStop}>
                ■ Stop
              </button>
            )}

            <button
              className="run-button"
              onClick={handleRun}
              disabled={running}
            >
              {running ? "Running..." : "▶ Run"}
            </button>
          </div>
        </div>

        <div className={"editor-panel mobile-editor-panel mobile-panel-" + mobilePanel}>
          <div className="panel-heading">
            <span>EDITOR</span>
            <span id="language-status">{languageInfo[language].label}</span>
          </div>

          <div id="editor-container" ref={containerRef}></div>
        </div>

        <div className={"input-panel mobile-editor-panel mobile-panel-" + mobilePanel}>
          <div className="input-header">
            <strong>INPUT</strong>
            <small>
              Optional prefilled input, one value per line. C++ also asks for
              input while it runs.
            </small>
            <button onClick={clearInput} disabled={running}>
              Clear
            </button>
          </div>
          <textarea
            className="input-box"
            value={stdin}
            onChange={handleInputChange}
            disabled={running}
            placeholder={"Example:\n5\n10"}
            spellCheck={false}
          />
        </div>

        <div className={"output-panel mobile-editor-panel mobile-panel-" + mobilePanel}>
          <div className="output-header">
            <div>
              <span className="output-icon">▸</span>
              <strong>OUTPUT</strong>
              <span className={`output-status status-${output.status}`}>
                {STATUS_LABELS[output.status]}
              </span>
            </div>

            <button
              onClick={() => setOutput({ status: "idle", text: "" })}
              disabled={running}
            >
              Clear
            </button>
          </div>

          <div className={`output-content is-${output.status}`}>
            {output.text || (
              <span className="output-placeholder">
                Output will appear here.
              </span>
            )}
          </div>

          {waitingInput && (
            <div className="console-input">
              <span className="console-prompt">›</span>
              <input
                ref={consoleInputRef}
                value={consoleInput}
                onChange={(event) => setConsoleInput(event.target.value)}
                onKeyDown={handleConsoleKeyDown}
                placeholder="The program is waiting for input. Type here and press Enter"
                spellCheck={false}
                autoComplete="off"
              />
              <button onClick={handleSendInput}>Send</button>
              <button onClick={handleEndInput} title="No more input (Ctrl+D)">
                End input
              </button>
            </div>
          )}
        </div>

        <footer className="workspace-footer">
          <span>CodeToon Workspace</span>
          <span>Run: Ctrl+Enter · Save: Ctrl+S</span>
        </footer>
      </main>
    </div>
  );
}
