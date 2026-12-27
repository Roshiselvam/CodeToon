import React, { useRef } from "react";
import ExplanationView from "../ExplanationView.jsx";
import { Caption, useBeat, useDraw } from "./DemoShell.jsx";
import "../../css/explain.css";
import "../../css/explainer.css";

// Beats: 0=rest, 1=press Explain, 2=loading, 3-5=steps 1-3,
//        6=typing Q, 7=Ask press + You bubble, 8=AI thinking, 9=typing A,
//        10=flip to Tamil, 11=fade out before loop restart
const BEAT_TIMES = [0, 1.0, 1.4, 2.4, 3.25, 4.1, 5.0, 6.2, 6.7, 7.4, 8.8, 9.75];

const CODE_LINES = [
  <><span className="de-var">apples</span> = <span className="de-num">5</span></>,
  <><span className="de-var">apples</span> = <span className="de-var">apples</span> + <span className="de-num">3</span></>,
  <><span className="de-fn">print</span>(<span className="de-var">apples</span>)</>,
];

const EXPLAIN_DATA = {
  english: {
    summary: "This program starts with 5 apples, adds 3 more, and shows the total.",
    steps: [
      { lines: "1", code: "apples = 5", explanation: "Make a box called apples and put 5 inside it." },
      { lines: "2", code: "apples = apples + 3", explanation: "Take the number in the box, add 3, and put the new number (8) back in the box." },
      { lines: "3", code: "print(apples)", explanation: "Show the number in the box on the screen. It shows 8." },
    ],
  },
  tamil: {
    summary: "இந்த நிரல் 5 ஆப்பிள்களுடன் தொடங்கி, 3 சேர்த்து, மொத்தத்தைக் காட்டுகிறது.",
    steps: [
      { lines: "1", code: "apples = 5", explanation: "apples என்ற பெட்டியை உருவாக்கி அதில் 5 ஐ வைக்கிறோம்." },
      { lines: "2", code: "apples = apples + 3", explanation: "பெட்டியில் உள்ள எண்ணுடன் 3 ஐ கூட்டி, புதிய எண் 8 ஐ மீண்டும் அதே பெட்டியில் வைக்கிறோம்." },
      { lines: "3", code: "print(apples)", explanation: "பெட்டியில் உள்ள எண்ணை திரையில் காட்டுகிறோம். இது 8 ஐ காட்டும்." },
    ],
  },
};

const QUESTION = "Why do we write apples = apples + 3?";
const ANSWER =
  "Because we want to add 3 to the old number. The computer first reads 5, adds 3, and then saves 8 in the same box.";
const QUESTION_PLACEHOLDER = "Example: Why do we use range(1, 6) in the loop?";
const MAX_Q = 500;

const CAPTIONS = [
  "Paste your code and press Explain",
  "Read the step-by-step explanation",
  "Ask your own question",
  "Get answers in English or தமிழ்",
];

function BouncingDots() {
  return (
    <span className="de-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function LanguageChip({ active, tamil }) {
  return (
    <span className={`answer-language de-lang-chip${active ? " de-ring" : ""}`}>
      <span className="de-select-face">{tamil ? "தமிழ்" : "English"} ▾</span>
    </span>
  );
}

export default function DemoExplainer() {
  const beat = useBeat(BEAT_TIMES);
  const reduced =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const activeBeat = reduced ? 9 : beat;

  const qInputRef = useRef(null);
  const counterRef = useRef(null);
  const answerRef = useRef(null);

  // Update typed question, counter, and AI answer directly on DOM refs (zero per-frame React state).
  useDraw((_, time) => {
    if (reduced) {
      if (qInputRef.current) qInputRef.current.textContent = QUESTION_PLACEHOLDER;
      if (counterRef.current) counterRef.current.textContent = `0/${MAX_Q} · Ctrl+Enter to send`;
      if (answerRef.current) answerRef.current.textContent = ANSWER;
      return;
    }

    if (qInputRef.current && counterRef.current) {
      if (time >= 5.0 && time < 6.2) {
        const count = Math.ceil(QUESTION.length * Math.min((time - 5.0) / 1.05, 1));
        const text = QUESTION.slice(0, count);
        if (qInputRef.current.textContent !== text) qInputRef.current.textContent = text;
        const label = `${count}/${MAX_Q} · Ctrl+Enter to send`;
        if (counterRef.current.textContent !== label) counterRef.current.textContent = label;
      } else if (qInputRef.current.textContent !== QUESTION_PLACEHOLDER) {
        qInputRef.current.textContent = QUESTION_PLACEHOLDER;
        counterRef.current.textContent = `0/${MAX_Q} · Ctrl+Enter to send`;
      }
    }

    if (answerRef.current) {
      if (time >= 7.4) {
        const count = Math.ceil(ANSWER.length * Math.min((time - 7.4) / 1.3, 1));
        const text = ANSWER.slice(0, count);
        if (answerRef.current.textContent !== text) answerRef.current.textContent = text;
      } else if (answerRef.current.textContent !== "") {
        answerRef.current.textContent = "";
      }
    }
  });

  const isTamil = activeBeat >= 10;
  const explaining = activeBeat === 1 || activeBeat === 2;
  const showExplain = activeBeat >= 3;
  const visibleSteps = activeBeat === 3 ? 1 : activeBeat === 4 ? 2 : activeBeat >= 5 ? 3 : 0;
  const litLine = activeBeat === 3 ? 0 : activeBeat === 4 ? 1 : activeBeat === 5 ? 2 : -1;
  const showQuestion = activeBeat >= 7;
  const showThinking = activeBeat === 8;
  const showAnswer = activeBeat >= 9;
  const langKey = isTamil ? "tamil" : "english";
  const explainData = {
    summary: EXPLAIN_DATA[langKey].summary,
    steps: EXPLAIN_DATA[langKey].steps.slice(0, visibleSteps),
  };

  const captionIndex = activeBeat <= 2 ? 0 : activeBeat <= 5 ? 1 : activeBeat <= 9 ? 2 : 3;

  return (
    <>
      <div className={`demo-explainer${activeBeat === 11 ? " de-fade-out" : ""}`}>
        {/* ---------- left column: toolbar, code, AI explanation ---------- */}
        <div className="de-left">
          <div className="editor-toolbar de-toolbar">
            <div className="file-info de-file-info">
              <span aria-hidden="true">🧠</span>
              <span>Code to explain</span>
            </div>
            <div className="toolbar-actions de-toolbar-actions">
              <LanguageChip active={activeBeat === 10} tamil={isTamil} />
              <span className="de-code-lang-chip">Python</span>
              <span className="secondary-button de-btn-clear">Clear Code</span>
              <span
                className={`explain-button de-btn-explain${activeBeat === 0 ? " de-ring" : ""}${activeBeat === 1 ? " de-press" : ""}`}
              >
                {explaining ? "Explaining..." : "💡 Explain"}
              </span>
            </div>
          </div>

          <div className="editor-panel de-code-panel">
            <div className="panel-heading de-code-head">
              <span>CODE</span>
              <span>Python</span>
            </div>
            <div className="de-code-body">
              {CODE_LINES.map((tokens, i) => (
                <div key={i} className={`de-code-line${litLine === i ? " de-line-lit" : ""}`}>
                  <span className="de-line-num">{i + 1}</span>
                  <code>{tokens}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="explain-panel de-explain-panel">
            <div className="explain-header de-explain-head">
              <div>
                <span aria-hidden="true">💡</span>
                <strong>AI EXPLANATION</strong>
                <span className="explain-language de-pill">Python</span>
              </div>
            </div>
            <div className="explain-content de-explain-body" lang={isTamil ? "ta" : "en"}>
              {activeBeat <= 1 && (
                <p className="explain-placeholder de-placeholder">
                  Your explanation will appear here. Press Explain or Ctrl+Enter.
                </p>
              )}
              {activeBeat === 2 && (
                <p className="explain-loading de-loading">
                  Asking the AI teacher... this can take a few seconds. <BouncingDots />
                </p>
              )}
              {showExplain && <ExplanationView data={explainData} lang={langKey} />}
            </div>
          </div>
        </div>

        {/* ---------- right column: ask a question chat ---------- */}
        <aside className="ask-panel de-ask-panel">
          <div className="ask-header de-ask-head">
            <div>
              <span aria-hidden="true">❓</span>
              <strong>ASK A QUESTION</strong>
            </div>
            <div className="ask-header-tools">
              <LanguageChip active={activeBeat === 10} tamil={isTamil} />
            </div>
          </div>

          <div className="ask-body de-ask-body">
            {!showQuestion && (
              <p className="explain-placeholder de-placeholder">
                Ask anything about the code on the left, for example why a line is needed or what a word means.
              </p>
            )}

            {showQuestion && (
              <div className="qa-item de-qa-item">
                <div className="qa-question de-qa-row">
                  <span className="qa-badge de-badge">You</span>
                  <p>{QUESTION}</p>
                </div>

                {(showThinking || showAnswer) && (
                  <div className="qa-answer de-qa-row">
                    <span className="qa-badge qa-badge-ai de-badge">AI</span>
                    {showThinking ? (
                      <p className="explain-loading de-loading">
                        Thinking... <BouncingDots />
                      </p>
                    ) : (
                      <p className="qa-text" ref={answerRef} />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={`ask-input de-ask-input${activeBeat === 6 ? " de-ring-inset" : ""}`}>
            <div
              ref={qInputRef}
              className={`ask-textarea de-textarea${activeBeat === 6 ? " de-typing" : ""}`}
            >
              {QUESTION_PLACEHOLDER}
            </div>
            <div className="ask-actions de-ask-actions">
              <small ref={counterRef}>{`0/${MAX_Q} · Ctrl+Enter to send`}</small>
              <span
                className={`ask-button de-btn-ask${activeBeat === 7 ? " de-ring de-press" : ""}`}
              >
                Ask
              </span>
            </div>
          </div>
        </aside>
      </div>

      <Caption beat={captionIndex}>{CAPTIONS[captionIndex]}</Caption>
    </>
  );
}
