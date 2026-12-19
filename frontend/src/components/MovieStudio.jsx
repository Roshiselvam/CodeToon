import React, { useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import MoviePlayer from "./MoviePlayer.jsx";
import { traceSimple } from "../lib/miniTracer.js";
import { buildMoviePlan } from "../lib/moviePlan.js";
import { MAX_VARIABLES } from "../lib/movieEngine.js";
import { MOVIE_LANGUAGES, MOVIE_SAMPLES, defaultCode } from "../lib/movieSamples.js";
import "../css/workspace.css";
import "../css/movie.css";

export default function MovieStudio({ user, onNavigate, onLogout }) {
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(defaultCode("python"));
  const [script, setScript] = useState(null);
  const [madeFor, setMadeFor] = useState("");
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState("");
  const [lineNo, setLineNo] = useState(null);
  const [editing, setEditing] = useState(true); // true = textarea, false = highlighted code
  const [inputText, setInputText] = useState(""); // values the program reads (one per line)
  const [needsInput, setNeedsInput] = useState(false);
  const [mobileMovieOpen, setMobileMovieOpen] = useState(true);
  const inputRef = useRef(null);

  function handleLanguage(next) {
    setLanguage(next);
    setCode(defaultCode(next));
    setInputText("");
    setNeedsInput(false);
    setScript(null);
    setMessage("");
    setOutput("");
    setLineNo(null);
    setEditing(true);
  }

  function handleSample(event) {
    const sample = MOVIE_SAMPLES[language][Number(event.target.value)];
    if (!sample) return;
    setCode(sample.code);
    setInputText("");
    setNeedsInput(false);
    setScript(null);
    setMessage("");
    setOutput("");
    setLineNo(null);
    setEditing(true);
  }

  function handleMake() {
    setMessage("");
    setNeedsInput(false);

    const traced = traceSimple(language, code, inputText);

    if (!traced.ok) {
      setScript(null);
      setMessage(traced.reason);
      setEditing(true);
      if (traced.needInput) {
        // The program wants a value: put the cursor at the end of the input box
        setNeedsInput(true);
        requestAnimationFrame(() => {
          const el = inputRef.current;
          if (!el) return;
          el.focus();
          el.scrollIntoView({ block: "center", behavior: "smooth" });
          const end = el.value.length;
          el.setSelectionRange(end, end);
        });
      }
      return;
    }

    const plan = buildMoviePlan(traced.timeline, { language, code });

    if (!plan.ok) {
      setScript(null);
      setMessage(plan.reason);
      setEditing(true);
      return;
    }

    if (plan.script.vars.length > MAX_VARIABLES) {
      setScript(null);
      setMessage(`This program uses ${plan.script.vars.length} variables. A movie can show up to ${MAX_VARIABLES}.`);
      setEditing(true);
      return;
    }

    setOutput(traced.output);
    setMadeFor(code);
    setLineNo(null);
    setScript(plan.script);
    setEditing(false);
  }

  // Tab key inserts spaces (important for Python)
  function handleKeyDown(event) {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const el = event.target;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = `${code.slice(0, start)}    ${code.slice(end)}`;
    setCode(next);
    requestAnimationFrame(() => { el.selectionStart = start + 4; el.selectionEnd = start + 4; });
  }

  const lines = code.split("\n");
  const changed = script && madeFor !== code;
  const showHighlighted = script && !editing;

  return (
    <div className="ct-workspace movie-page">
      <Sidebar user={user} page="movie" onNavigate={onNavigate} onLogout={onLogout} />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>3D Movie</h1>
            <p>Your program becomes a little 3D movie with walking characters and a voice. Python, C, C++, Java and JavaScript.</p>
          </div>

          <div className="online-status">
            <span className="status-dot"></span>
            Signed in
          </div>
        </header>

        <div className="mv-layout">
          <div className={mobileMovieOpen ? "mobile-movie-code-open" : "mobile-movie-code-collapsed"}>
            <button type="button" className="mobile-movie-code-toggle" onClick={() => setMobileMovieOpen((open) => !open)} aria-expanded={mobileMovieOpen}>
              {mobileMovieOpen ? "Hide code panel" : "Show code panel"}
            </button>
            <div className="mv-card">
              <div className="mv-head">
                <strong>Your code</strong>
                <select value={language} onChange={(e) => handleLanguage(e.target.value)} aria-label="Language">
                  {MOVIE_LANGUAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                <select value="" onChange={handleSample} aria-label="Examples">
                  <option value="">Examples…</option>
                  {MOVIE_SAMPLES[language].map((sample, k) => <option key={sample.title} value={k}>{sample.title}</option>)}
                </select>
              </div>

              {showHighlighted ? (
                <pre className="mv-follow" aria-label="Code in the movie">
                  {lines.map((text, k) => (
                    <span key={k} className={lineNo === k + 1 ? "on" : ""}><i>{k + 1}</i>{text || " "}</span>
                  ))}
                </pre>
              ) : (
                <textarea
                  className="mv-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  aria-label="Code"
                />
              )}

              <div className="mv-head" style={{ marginTop: 10 }}>
                <button className="mv-btn primary" onClick={handleMake}>🎬 Make movie</button>
                {showHighlighted && (
                  <button className="mv-btn" onClick={() => setEditing(true)}>✏️ Edit code</button>
                )}
                {changed && <span className="mv-hint">The code changed. Press “Make movie” again.</span>}
              </div>

              <div className="mv-head" style={{ marginTop: 14 }}>
                <strong>Program input</strong>
                <span className="mv-hint" style={{ margin: 0 }}>One value per line, in the order the program asks.</span>
              </div>
              <textarea
                ref={inputRef}
                className={`mv-input${needsInput ? " need" : ""}`}
                value={inputText}
                onChange={(e) => { setInputText(e.target.value); setNeedsInput(false); }}
                placeholder={"Type the values your program asks for.\nExample:\n26"}
                spellCheck={false}
                aria-label="Program input"
              />

              {message && <div className={`mv-msg ${needsInput ? "info" : "error"}`}>{message}</div>}

              <div className="mv-hint">
                Movies work for beginner programs: variables, print, if / else, and loops. Functions and lists are coming next. For input(), type the values in the Program input box.
              </div>
            </div>

            <div className="mv-card">
              <div className="mv-head"><strong>Output</strong></div>
              <div className="mv-output">
                {script
                  ? (output || "The program prints nothing.")
                  : "The output appears here after you press “Make movie”."}
              </div>
            </div>
          </div>

          <div>
            <div className="mv-card">
              <MoviePlayer script={script} onLine={setLineNo} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
