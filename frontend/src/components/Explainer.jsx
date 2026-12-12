import React, { useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import ExplanationView from "./ExplanationView.jsx";
import {
  monaco,
  examples,
  languageInfo,
  languageOrder,
} from "../lib/monacoSetup";
import { supabase } from "../lib/supabase";
import { API_BASE } from "../lib/apiConfig.js";
import "../css/workspace.css";
import "../css/explain.css";
import "../css/explainer.css";

// The backend may try up to three AI models, so give it enough time
const EXPLAIN_TIMEOUT_MS = 70000;
const ASK_TIMEOUT_MS = 70000;
const MAX_QUESTION_LENGTH = 500;
const MAX_THREAD = 10;
const ANSWER_LANGUAGE_KEY = "codetoon-answer-language";

const ANSWER_LANGUAGES = [
  { id: "english", label: "English" },
  { id: "tamil", label: "தமிழ்" },
  { id: "tanglish", label: "Tanglish" },
];

const QUESTION_PLACEHOLDERS = {
  english: "Example: Why do we use range(1, 6) in the loop?",
  tamil: "எ.கா: loop-ல் range(1, 6) ஏன் பயன்படுத்துகிறோம்?",
  tanglish: "Example: Loop la range(1, 6) edhukku use pannrom?",
};

const EXPLAIN_IDLE = { status: "idle", data: null, message: "", lang: "english" };

function loadSavedCode(userId, language) {
  try {
    return localStorage.getItem(`codetoon-code-${userId}-${language}`);
  } catch {
    return null;
  }
}

function loadAnswerLanguage() {
  try {
    const saved = localStorage.getItem(ANSWER_LANGUAGE_KEY);
    return ANSWER_LANGUAGES.some((item) => item.id === saved)
      ? saved
      : "english";
  } catch {
    return "english";
  }
}

// A request that cancels itself after a time limit
function createTimedController(ms) {
  const controller = new AbortController();
  const state = { timedOut: false };
  const timer = setTimeout(() => {
    state.timedOut = true;
    controller.abort();
  }, ms);

  return { controller, state, done: () => clearTimeout(timer) };
}

// Send a logged-in request to the backend and return its JSON
async function postToBackend(path, payload, signal) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;

  if (!token) {
    throw new Error("Please log in again to use the AI explainer.");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal,
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || !body?.success) {
    throw new Error(
      body?.message || "The AI explainer could not answer. Please try again."
    );
  }

  return body;
}

function friendlyError(error) {
  if (error instanceof TypeError) {
    return "Could not reach the server. Check that the backend is running.";
  }
  return error.message || "Something went wrong. Please try again.";
}

function AnswerLanguageSelect({ value, onChange }) {
  return (
    <label className="answer-language">
      <span>Answer in</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {ANSWER_LANGUAGES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Explainer({ user, draft, onNavigate, onLogout }) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const modelsRef = useRef({});
  const explainRef = useRef(null);
  const explainAbortRef = useRef(null);
  const askAbortRef = useRef(null);
  const threadEndRef = useRef(null);

  const [language, setLanguage] = useState(() =>
    draft && languageInfo[draft.language] ? draft.language : "python"
  );
  const languageRef = useRef(language);

  const [answerLanguage, setAnswerLanguage] = useState(loadAnswerLanguage);
  const [explain, setExplain] = useState(EXPLAIN_IDLE);
  const [hint, setHint] = useState(
    draft ? "Your code from the editor is loaded. Press Explain." : ""
  );
  const [questionText, setQuestionText] = useState("");
  const [askNotice, setAskNotice] = useState("");
  const [thread, setThread] = useState([]);

  // Cancel any AI request when leaving the page
  useEffect(() => {
    return () => {
      explainAbortRef.current?.abort();
      explainAbortRef.current = null;
      askAbortRef.current?.abort();
      askAbortRef.current = null;
    };
  }, []);

  // Scroll the chat to the newest question or answer
  useEffect(() => {
    if (thread.length > 0) {
      threadEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [thread]);

  // Create the Monaco editor with one model per language
  useEffect(() => {
    const models = {};

    for (const id of languageOrder) {
      let content;

      if (draft && draft.language === id && typeof draft.code === "string") {
        content = draft.code;
      } else {
        content = loadSavedCode(user.id, id) ?? examples[id];
      }

      models[id] = monaco.editor.createModel(content, id);
    }

    modelsRef.current = models;

    const editor = monaco.editor.create(containerRef.current, {
      model: models[languageRef.current],
      theme: "vs-dark",
      automaticLayout: true,
      fontSize: 14,
      fontFamily: "Consolas, monospace",
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      roundedSelection: true,
      padding: { top: 14 },
      lineNumbers: "on",
      tabSize: 4,
      wordWrap: "on",
    });

    // Ctrl+Enter / Cmd+Enter asks for the explanation
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (explainRef.current) explainRef.current();
    });

    editorRef.current = editor;

    return () => {
      editor.dispose();
      Object.values(models).forEach((model) => model.dispose());
      editorRef.current = null;
      modelsRef.current = {};
    };
  }, [user.id, draft]);

  // ---------- helpers ----------

  function getModel() {
    return modelsRef.current[languageRef.current] || null;
  }

  function getCode() {
    const model = getModel();
    return model ? model.getValue() : "";
  }

  function resetExplain() {
    explainAbortRef.current?.abort();
    explainAbortRef.current = null;
    setExplain(EXPLAIN_IDLE);
  }

  function clearThread() {
    askAbortRef.current?.abort();
    askAbortRef.current = null;
    setThread([]);
    setAskNotice("");
  }

  function updateThreadItem(id, patch) {
    setThread((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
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
    setHint("");
    resetExplain();
    clearThread();
    editor.focus();
  }

  function handleAnswerLanguageChange(next) {
    setAnswerLanguage(next);

    try {
      localStorage.setItem(ANSWER_LANGUAGE_KEY, next);
    } catch {
      // storage unavailable, ignore
    }
  }

  function handleClearCode() {
    if (!window.confirm("Clear all code in the box?")) return;
    const model = getModel();
    if (!model) return;

    model.setValue("");
    setHint("");
    resetExplain();
    clearThread();
    editorRef.current?.focus();
  }

  // Ask the backend (and Gemini) to explain the code in the box
  async function handleExplain() {
    if (explainAbortRef.current) return; // a request is already running

    const code = getCode();
    const lang = answerLanguage;

    if (!code.trim()) {
      setExplain({
        status: "error",
        data: null,
        message: "Please write some code first.",
        lang,
      });
      return;
    }

    const timed = createTimedController(EXPLAIN_TIMEOUT_MS);
    explainAbortRef.current = timed.controller;

    setHint("");
    setExplain({ status: "loading", data: null, message: "", lang });

    try {
      const body = await postToBackend(
        "/api/explain",
        { language: languageRef.current, code, answerLanguage: lang },
        timed.controller.signal
      );

      if (!body.explanation) {
        throw new Error("The AI explainer could not answer. Please try again.");
      }

      setExplain({ status: "success", data: body.explanation, message: "", lang });
    } catch (error) {
      if (error.name === "AbortError") {
        // Cancelled by the user: say nothing. Timed out: tell them.
        if (timed.state.timedOut) {
          setExplain({
            status: "error",
            data: null,
            message: "The AI took too long to answer. Please try again.",
            lang,
          });
        }
        return;
      }

      setExplain({
        status: "error",
        data: null,
        message: friendlyError(error),
        lang,
      });
    } finally {
      timed.done();
      if (explainAbortRef.current === timed.controller) {
        explainAbortRef.current = null;
      }
    }
  }
  explainRef.current = handleExplain;

  // Ask a question about the code in the box
  async function handleAsk() {
    if (askAbortRef.current) return; // a question is already running

    const question = questionText.trim();
    const code = getCode();
    const lang = answerLanguage;

    if (!code.trim()) {
      setAskNotice("Please write some code first.");
      return;
    }

    if (!question) {
      setAskNotice("Please type a question first.");
      return;
    }

    const id = Date.now();
    const timed = createTimedController(ASK_TIMEOUT_MS);
    askAbortRef.current = timed.controller;

    setAskNotice("");
    setQuestionText("");
    setThread((items) =>
      [
        ...items,
        { id, question, status: "loading", answer: "", message: "" },
      ].slice(-MAX_THREAD)
    );

    try {
      const body = await postToBackend(
        "/api/explain/ask",
        {
          language: languageRef.current,
          code,
          question,
          answerLanguage: lang,
        },
        timed.controller.signal
      );

      updateThreadItem(id, { status: "done", answer: body.answer || "" });
    } catch (error) {
      if (error.name === "AbortError") {
        // Cancelled by the user: the item was already removed
        if (timed.state.timedOut) {
          updateThreadItem(id, {
            status: "error",
            message: "The AI took too long to answer. Please try again.",
          });
        }
        return;
      }

      updateThreadItem(id, { status: "error", message: friendlyError(error) });
      // Give the question back so it can be sent again
      setQuestionText((current) => current || question);
    } finally {
      timed.done();
      if (askAbortRef.current === timed.controller) {
        askAbortRef.current = null;
      }
    }
  }

  function handleCancelAsk() {
    askAbortRef.current?.abort();
    askAbortRef.current = null;
    setThread((items) => items.filter((item) => item.status !== "loading"));
  }

  function handleQuestionKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      handleAsk();
    }
  }

  const explaining = explain.status === "loading";
  const asking = thread.some((item) => item.status === "loading");

  return (
    <div className="ct-workspace explainer-page">
      <Sidebar
        user={user}
        page="explainer"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>AI Explainer</h1>
            <p>Write or paste code, get a simple explanation, then ask your own questions.</p>
          </div>

          <div className="online-status">
            <span className="status-dot"></span>
            Signed in
          </div>
        </header>

        <div className="explainer-layout">
          {/* ---------- left: code and explanation ---------- */}
          <div className="explainer-left">
            <div className="editor-toolbar">
              <div className="file-info">
                <span className="file-icon">🧠</span>
                <span>Code to explain</span>
                {hint && <span className="explainer-hint">{hint}</span>}
              </div>

              <div className="toolbar-actions">
                <AnswerLanguageSelect
                  value={answerLanguage}
                  onChange={handleAnswerLanguageChange}
                />

                <select
                  value={language}
                  onChange={handleLanguageChange}
                  disabled={explaining || asking}
                >
                  {languageOrder.map((id) => (
                    <option key={id} value={id}>
                      {languageInfo[id].label}
                    </option>
                  ))}
                </select>

                <button
                  className="secondary-button"
                  onClick={handleClearCode}
                  disabled={explaining || asking}
                >
                  Clear Code
                </button>

                <button
                  className="explain-button"
                  onClick={handleExplain}
                  disabled={explaining}
                  title="Explain this code (Ctrl+Enter)"
                >
                  {explaining ? "Explaining..." : "💡 Explain"}
                </button>
              </div>
            </div>

            <div className="editor-panel">
              <div className="panel-heading">
                <span>CODE</span>
                <span id="language-status">{languageInfo[language].label}</span>
              </div>

              <div id="editor-container" ref={containerRef}></div>
            </div>

            <div className="explain-panel">
              <div className="explain-header">
                <div>
                  <span className="explain-icon">💡</span>
                  <strong>AI EXPLANATION</strong>
                  <span className="explain-language">
                    {languageInfo[language].label}
                  </span>
                </div>

                {explain.status !== "idle" && (
                  <button onClick={resetExplain}>
                    {explaining ? "Cancel" : "Close"}
                  </button>
                )}
              </div>

              <div className="explain-content">
                {explain.status === "idle" && (
                  <p className="explain-placeholder">
                    Your explanation will appear here. Press Explain or Ctrl+Enter.
                  </p>
                )}

                {explaining && (
                  <p className="explain-loading">
                    Asking the AI teacher... this can take a few seconds.
                  </p>
                )}

                {explain.status === "error" && (
                  <p className="explain-error">{explain.message}</p>
                )}

                {explain.status === "success" && explain.data && (
                  <ExplanationView data={explain.data} lang={explain.lang} />
                )}
              </div>
            </div>
          </div>

          {/* ---------- right: question chat ---------- */}
          <aside className="explainer-right">
            <div className="ask-panel">
              <div className="ask-header">
                <div>
                  <span>❓</span>
                  <strong>ASK A QUESTION</strong>
                </div>

                <div className="ask-header-tools">
                  <AnswerLanguageSelect
                    value={answerLanguage}
                    onChange={handleAnswerLanguageChange}
                  />
                  {thread.length > 0 && (
                    <button onClick={clearThread}>Clear chat</button>
                  )}
                </div>
              </div>

              <div className="ask-body">
                {thread.length === 0 && (
                  <p className="explain-placeholder">
                    Ask anything about the code on the left, for example why a
                    line is needed or what a word means. Choose English, தமிழ் or
                    Tanglish for the answer.
                  </p>
                )}

                {thread.map((item) => (
                  <div className="qa-item" key={item.id}>
                    <div className="qa-question">
                      <span className="qa-badge">You</span>
                      <p>{item.question}</p>
                    </div>

                    <div className="qa-answer">
                      <span className="qa-badge qa-badge-ai">AI</span>

                      {item.status === "loading" && (
                        <p className="explain-loading">
                          Thinking...
                          <button className="qa-cancel" onClick={handleCancelAsk}>
                            Cancel
                          </button>
                        </p>
                      )}

                      {item.status === "error" && (
                        <p className="explain-error">{item.message}</p>
                      )}

                      {item.status === "done" && (
                        <p className="qa-text">{item.answer}</p>
                      )}
                    </div>
                  </div>
                ))}

                <div ref={threadEndRef}></div>
              </div>

              <div className="ask-input">
                <textarea
                  className="ask-textarea"
                  value={questionText}
                  onChange={(event) => setQuestionText(event.target.value)}
                  onKeyDown={handleQuestionKeyDown}
                  maxLength={MAX_QUESTION_LENGTH}
                  placeholder={QUESTION_PLACEHOLDERS[answerLanguage]}
                  spellCheck={false}
                />

                {askNotice && <p className="ask-notice">{askNotice}</p>}

                <div className="ask-actions">
                  <small>
                    {questionText.length}/{MAX_QUESTION_LENGTH} · Ctrl+Enter to send
                  </small>

                  <button
                    className="ask-button"
                    onClick={handleAsk}
                    disabled={asking || !questionText.trim()}
                  >
                    {asking ? "Thinking..." : "Ask"}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <footer className="workspace-footer">
          <span>CodeToon AI Explainer</span>
          <span>Explain: Ctrl+Enter in the code box</span>
        </footer>
      </main>
    </div>
  );
}
