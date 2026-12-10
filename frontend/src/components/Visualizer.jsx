import React, { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import CartoonStage from "./CartoonStage.jsx";
import StoryPlayer from "./StoryPlayer.jsx";
import { CastPanel } from "./Cast.jsx";
import { monaco, examples, languageInfo } from "../lib/monacoSetup";
import { traceProgram } from "../lib/traceRunner";
import { buildBeat, makeBeat, analyzeTrace } from "../lib/storyline";
import { line as storyLine } from "../lib/storyText";
import { traceToTimeline } from "../lib/traceToTimeline";
import { requestStory } from "../lib/storyApi";
import {
  speak,
  cancelSpeech,
  speechSupported,
  watchVoices,
  voicesFor,
} from "../lib/narrator";
import "../css/workspace.css";
import "../css/run-tools.css";
import "../css/visualizer.css";

const MAX_STEPS = 1000;
const TRACE_TIME_LIMIT_MS = 10000;

// ms/read = pause without voice; rate = voice speed; pause = gap after the voice
const SPEEDS = [
  { id: "slow", label: "Slow", ms: 1600, read: 30, rate: 0.8, pause: 900 },
  { id: "normal", label: "Normal", ms: 1000, read: 20, rate: 0.95, pause: 600 },
  { id: "fast", label: "Fast", ms: 600, read: 8, rate: 1.15, pause: 300 },
  { id: "turbo", label: "Turbo", ms: 250, read: 0, rate: 1.4, pause: 100 },
];

const STORY_LANGUAGES = [
  { id: "english", label: "English" },
  { id: "tamil", label: "தமிழ்" },
  { id: "tanglish", label: "Tanglish" },
];

// The same setting the AI Explainer uses
const STORY_LANGUAGE_KEY = "codetoon-answer-language";

function loadSavedCode(userId) {
  try {
    return localStorage.getItem(`codetoon-code-${userId}-python`);
  } catch {
    return null;
  }
}

function loadStoryLanguage() {
  try {
    const saved = localStorage.getItem(STORY_LANGUAGE_KEY);
    return STORY_LANGUAGES.some((item) => item.id === saved) ? saved : "english";
  } catch {
    return "english";
  }
}

export default function Visualizer({ user, onNavigate, onLogout }) {
  const containerRef = useRef(null);
  const editorRef = useRef(null);
  const modelRef = useRef(null);
  const decoRef = useRef(null);
  const decoIdsRef = useRef([]);
  const runnerRef = useRef(null);
  const phaseRef = useRef("idle");
  const visualizeRef = useRef(null);
  const invalidateRef = useRef(null);
  const inputRef = useRef("");
  const storyRequestRef = useRef(0);

  // idle | loading | ready | failed
  const [phase, setPhase] = useState("idle");
  const [statusText, setStatusText] = useState("");
  const [message, setMessage] = useState("");
  const [trace, setTrace] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedId, setSpeedId] = useState("normal");
  const [stdin, setStdin] = useState("");
  const [storyLang, setStoryLang] = useState(loadStoryLanguage);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voices, setVoices] = useState([]);
  const [voiceName, setVoiceName] = useState("");
    // idle | loading | ready | failed | unsupported
  const [storyState, setStoryState] = useState({
    status: "idle",
    story: null,
    message: "",
  });

  // story player: is it open, and which code line is it on
  const [storyMode, setStoryMode] = useState(false);
  const [storyLineNo, setStoryLineNo] = useState(null);

  phaseRef.current = phase;

  const loading = phase === "loading";
  const steps = trace ? trace.steps : [];
  const lastIndex = Math.max(steps.length - 1, 0);
  const safeIndex = Math.min(stepIndex, lastIndex);
  const speed = SPEEDS.find((item) => item.id === speedId) || SPEEDS[1];

  const structures = useMemo(
    () => (trace ? analyzeTrace(trace) : {}),
    [trace]
  );

  // Voices for the chosen story language
  const availableVoices = voicesFor(storyLang, voices);
  const chosenVoice =
    availableVoices.find((voice) => voice.name === voiceName) ||
    availableVoices[0] ||
    null;
  const canSpeak = speechSupported();
  const voiceReady = canSpeak && voiceOn && Boolean(chosenVoice);

  // What Toony says and does in this scene
  let beat;
  if (phase === "loading") {
    beat = makeBeat({ mood: "think", text: `⏳ ${statusText}` });
  } else if (phase === "failed") {
    beat = makeBeat({ mood: "oops", text: message });
  } else if (phase === "ready" && trace) {
    beat =
      steps.length > 0
        ? buildBeat(steps, safeIndex, trace, storyLang, structures)
        : makeBeat({
            mood: "oops",
            text:
              "Python could not start your program. Read the message below, fix the code and press Visualize again.",
          });
  } else {
    beat = makeBeat({
      mood: "happy",
      text: message || storyLine(storyLang, "idle").text,
    });
  }

  const delayMs = speed.ms + Math.min(beat.text.length, 160) * speed.read;
  const storyActive = storyMode && storyState.status === "ready" && Boolean(storyState.story);
  const highlightLine = storyActive ? storyLineNo : phase === "ready" ? beat.line : null;
  const highlightIsError = !storyActive && Boolean(beat.isError);

  // Create the Monaco editor (Python only for now)
  useEffect(() => {
    const saved = loadSavedCode(user.id);
    const model = monaco.editor.createModel(saved ?? examples.python, "python");
    modelRef.current = model;

    const editor = monaco.editor.create(containerRef.current, {
      model,
      theme: "vs-dark",
      automaticLayout: true,
      fontSize: 14,
      fontFamily: "Consolas, monospace",
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      glyphMargin: true,
      padding: { top: 14 },
      lineNumbers: "on",
      tabSize: 4,
      wordWrap: "on",
    });

    // Ctrl+Enter / Cmd+Enter starts the movie
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (visualizeRef.current) visualizeRef.current();
    });

    // Changing the code makes the recording out of date
    const subscription = editor.onDidChangeModelContent(() => {
      if (invalidateRef.current) invalidateRef.current();
    });

    editorRef.current = editor;

    return () => {
      subscription.dispose();
      decoRef.current = null;
      decoIdsRef.current = [];
      editor.dispose();
      model.dispose();
      editorRef.current = null;
      modelRef.current = null;
    };
  }, [user.id]);

  // The code cannot be edited while Python is recording it
  useEffect(() => {
    editorRef.current?.updateOptions({ readOnly: phase === "loading" });
  }, [phase]);

  // The browser loads its voices a moment after the page opens
  useEffect(() => watchVoices(setVoices), []);

  // Stop everything when leaving the page
  useEffect(() => {
    return () => {
      runnerRef.current?.cancel();
      runnerRef.current = null;
      cancelSpeech();
    };
  }, []);

  // Highlight the line that just ran
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const target = highlightLine;
    const decorations = target
      ? [
          {
            range: new monaco.Range(target, 1, target, 1),
            options: {
              isWholeLine: true,
              className: highlightIsError ? "viz-error-line" : "viz-current-line",
              glyphMarginClassName: highlightIsError
                ? "viz-error-glyph"
                : "viz-current-glyph",
            },
          },
        ]
      : [];

    if (editor.createDecorationsCollection) {
      if (!decoRef.current) decoRef.current = editor.createDecorationsCollection([]);
      decoRef.current.set(decorations);
    } else {
      decoIdsRef.current = editor.deltaDecorations(decoIdsRef.current, decorations);
    }

    if (target) editor.revealLineInCenterIfOutsideViewport(target);
  }, [highlightLine, highlightIsError]);

  // Automatic playback: speak the scene, then move on when the voice has finished
  useEffect(() => {
    if (!playing || phase !== "ready" || !trace) return undefined;

    let cancelled = false;
    let timer = null;

    const advance = () => {
      if (cancelled) return;

      if (stepIndex >= steps.length - 1) {
        setPlaying(false);
        return;
      }

      setStepIndex((index) => Math.min(index + 1, steps.length - 1));
    };

    if (voiceReady && beat.say) {
      speak(beat.say, { voice: chosenVoice, rate: speed.rate }).then((spoken) => {
        if (cancelled) return;
        timer = setTimeout(advance, spoken ? speed.pause : delayMs);
      });
    } else {
      timer = setTimeout(advance, delayMs);
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelSpeech();
    };
  }, [playing, phase, trace, stepIndex, storyLang, voiceReady, chosenVoice, speed, delayMs]);

  // ---------- helpers ----------

  function getCode() {
    return modelRef.current ? modelRef.current.getValue() : "";
  }

  function clearInput() {
    inputRef.current = "";
    setStdin("");
  }

  function invalidate() {
    resetStory();
    if (phaseRef.current === "ready") {
      cancelSpeech();
      setTrace(null);
      setPlaying(false);
      setStepIndex(0);
      setPhase("idle");
      setMessage("The code changed. Press Visualize to run it again.");
    } else if (phaseRef.current === "failed") {
      setPhase("idle");
      setMessage("");
    }
  }
  invalidateRef.current = invalidate;
    function resetStory() {
    storyRequestRef.current += 1;
    setStoryState({ status: "idle", story: null, message: "" });
    setStoryMode(false);
    setStoryLineNo(null);
  }

  async function handleMakeStory() {
    if (!trace || storyState.status === "loading") return;

    const converted = traceToTimeline({ trace, code: trace.source });

    if (!converted.ok) {
      setStoryState({ status: "unsupported", story: null, message: converted.reason });
      return;
    }

    const requestId = storyRequestRef.current + 1;
    storyRequestRef.current = requestId;
    cancelSpeech();
    setStoryMode(false);
    setStoryLineNo(null);
    setStoryState({ status: "loading", story: null, message: "" });

    try {
      const result = await requestStory({
      language: "python",
      storyLanguage: storyLang,
      code: trace.source,
      output: trace.output || "",
      timeline: converted.timeline,
    });

      // The code changed or a new run started while we waited
      if (storyRequestRef.current !== requestId) return;

      setStoryState({ status: "ready", story: result, message: result.notice || "" });
    } catch (error) {
      if (storyRequestRef.current !== requestId) return;
      setStoryState({ status: "failed", story: null, message: error.message });
    }
  }

  // Open the animated story in place of the cartoon stage
  function handlePlayStory() {
    if (storyState.status !== "ready" || !storyState.story) return;

    cancelSpeech();
    setPlaying(false);
    setStoryMode(true);
  }

  function handleCloseStory() {
    cancelSpeech();
    setStoryMode(false);
    setStoryLineNo(null);
  }

  // ---------- handlers ----------

  function handleVisualize() {
    if (phaseRef.current === "loading") return;

    const code = getCode();

    if (!code.trim()) {
      setTrace(null);
      setPlaying(false);
      setPhase("failed");
      setMessage("Please write some code first.");
      return;
    }

    cancelSpeech();
    resetStory();
    setTrace(null);
    setPlaying(false);
    setStepIndex(0);
    setMessage("");
    setStatusText("Starting Python...");
    setPhase("loading");

    runnerRef.current = traceProgram(code, {
      input: inputRef.current,
      maxSteps: MAX_STEPS,
      timeoutMs: TRACE_TIME_LIMIT_MS,
      onStatus: (text) => setStatusText(text),
      onFinish: (result) => {
        runnerRef.current = null;

        if (!result.ok) {
          setPhase("failed");
          setMessage(result.message);
          return;
        }

        const data = result.trace;


        if (!data.steps.length && !data.error) {
          setPhase("failed");
          setMessage("There is no code to run. Write some statements and try again.");
          return;
        }

        setTrace({ ...data, source: code });
        setStepIndex(0);
        setPhase("ready");
      },
    });
  }
  visualizeRef.current = handleVisualize;

  function handleCancel() {
    runnerRef.current?.cancel();
    runnerRef.current = null;
    setPhase("idle");
    setMessage("Cancelled.");
  }

  function handleReset() {
    if (!window.confirm("Reset your code to the default example?")) return;
    const model = modelRef.current;
    if (!model) return;

    model.setValue(examples.python);
    clearInput();
  }

  function handleClearCode() {
    if (!window.confirm("Clear all code in the editor?")) return;
    const model = modelRef.current;
    if (!model) return;

    model.setValue("");
    clearInput();
    editorRef.current?.focus();
  }

  function handleInputChange(event) {
    inputRef.current = event.target.value;
    setStdin(event.target.value);
  }

  function handleStoryLanguage(next) {
    cancelSpeech();
    setStoryLang(next);
    setVoiceName("");

    try {
      localStorage.setItem(STORY_LANGUAGE_KEY, next);
    } catch {
      // storage unavailable, ignore
    }
  }

  function handleSay() {
    if (!voiceReady || !beat.say) return;
    speak(beat.say, { voice: chosenVoice, rate: speed.rate });
  }

  function goTo(index) {
    setPlaying(false);
    setStepIndex(Math.max(0, Math.min(index, lastIndex)));
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }

    if (safeIndex >= lastIndex) setStepIndex(0);
    setPlaying(true);
  }

  // ---------- what to show ----------

  const model = modelRef.current;
  const lineText =
    phase === "ready" && beat.line && model && beat.line <= model.getLineCount()
      ? model.getLineContent(beat.line).trim()
      : "";

  const showErrorPanel =
    phase === "ready" &&
    trace?.error &&
    (steps.length === 0 || safeIndex >= lastIndex);

  let voiceNote = "";
  if (voiceOn && !canSpeak) {
    voiceNote =
      "This browser cannot speak. Open CodeToon in Microsoft Edge or Chrome to hear the voice.";
  } else if (voiceOn && !chosenVoice) {
    voiceNote =
      storyLang === "english"
        ? "No English voice was found in this browser, so the movie plays with captions only."
        : "No Tamil voice was found in this browser, so the movie plays with captions only. Try Microsoft Edge, or on Windows add a Tamil voice: Settings, Time & language, Speech, Add voices, Tamil.";
  }

  return (
    <div className="ct-workspace viz-page">
      <Sidebar
        user={user}
        page="visualizer"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Visualizer</h1>
            <p>Watch your Python code come alive as a little cartoon movie.</p>
          </div>

          <div className="online-status">
            <span className="status-dot"></span>
            Signed in
          </div>
        </header>

        <div className="viz-layout">
          {/* ---------- left: code and player ---------- */}
          <div className="viz-left">
            <div className="editor-toolbar">
              <div className="file-info">
                <span className="file-icon">🎬</span>
                <span>Code to visualize</span>
                <span className="viz-hint">Python only for now</span>
              </div>

              <div className="toolbar-actions">
                <button
                  className="secondary-button"
                  onClick={handleReset}
                  disabled={loading}
                >
                  Reset
                </button>
                <button
                  className="secondary-button"
                  onClick={handleClearCode}
                  disabled={loading}
                >
                  Clear Code
                </button>

                {loading && (
                  <button className="stop-button" onClick={handleCancel}>
                    ■ Cancel
                  </button>
                )}

                <button
                  className="run-button"
                  onClick={handleVisualize}
                  disabled={loading}
                  title="Visualize this code (Ctrl+Enter)"
                >
                  {loading ? "Working..." : "🎬 Visualize"}
                </button>
              </div>
            </div>

            <div className="editor-panel">
              <div className="panel-heading">
                <span>CODE</span>
                <span id="language-status">{languageInfo.python.label}</span>
              </div>

              <div id="editor-container" ref={containerRef}></div>
            </div>

            {/* story language and voice */}
            <div className="viz-voicebar" data-toon="off">
              <label className="viz-lang">
                <span>Story in</span>
                <select
                  value={storyLang}
                  onChange={(event) => handleStoryLanguage(event.target.value)}
                >
                  {STORY_LANGUAGES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="viz-check">
                <input
                  type="checkbox"
                  checked={voiceOn}
                  onChange={(event) => {
                    cancelSpeech();
                    setVoiceOn(event.target.checked);
                  }}
                />
                🔊 Voice
              </label>

              {voiceOn && availableVoices.length > 1 && (
                <select
                  value={chosenVoice ? chosenVoice.name : ""}
                  onChange={(event) => setVoiceName(event.target.value)}
                  aria-label="Voice"
                >
                  {availableVoices.map((voice) => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                className="secondary-button"
                onClick={handleSay}
                disabled={!voiceReady || phase !== "ready" || storyActive}
                title="Hear this scene"
              >
                🔊 Say this scene
              </button>

              {voiceNote && <p className="viz-voice-note">{voiceNote}</p>}
            </div>

            {phase === "ready" && steps.length > 0 && !storyActive && (
              <div className="viz-controls" data-toon="off">
                <button
                  className="secondary-button"
                  onClick={() => goTo(0)}
                  disabled={safeIndex === 0}
                  title="First scene"
                >
                  ⏮
                </button>
                <button
                  className="secondary-button"
                  onClick={() => goTo(safeIndex - 1)}
                  disabled={safeIndex === 0}
                >
                  ◀ Prev
                </button>
                <button className="run-button" onClick={togglePlay}>
                  {playing ? "⏸ Pause" : "▶ Play"}
                </button>
                <button
                  className="secondary-button"
                  onClick={() => goTo(safeIndex + 1)}
                  disabled={safeIndex >= lastIndex}
                >
                  Next ▶
                </button>
                <button
                  className="secondary-button"
                  onClick={() => goTo(lastIndex)}
                  disabled={safeIndex >= lastIndex}
                  title="Last scene"
                >
                  ⏭
                </button>

                <input
                  className="viz-slider"
                  type="range"
                  min={0}
                  max={lastIndex}
                  value={safeIndex}
                  onChange={(event) => goTo(Number(event.target.value))}
                  aria-label="Scene"
                />

                <span className="viz-counter">
                  Scene {safeIndex + 1} / {steps.length}
                </span>

                <select
                  value={speedId}
                  onChange={(event) => setSpeedId(event.target.value)}
                  aria-label="Speed"
                >
                  {SPEEDS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="input-panel">
              <div className="input-header">
                <strong>INPUT</strong>
                <small>For input(): one value per line</small>
                <button onClick={clearInput} disabled={loading}>
                  Clear
                </button>
              </div>
              <textarea
                className="input-box"
                value={stdin}
                onChange={handleInputChange}
                disabled={loading}
                placeholder={"Example:\n5\n10"}
                spellCheck={false}
              />
            </div>
          </div>

          {/* ---------- right: the cartoon movie ---------- */}
          <aside className="viz-right">
            {storyActive ? (
              <StoryPlayer
                story={storyState.story}
                lang={storyLang}
                code={trace ? trace.source : ""}
                speeds={SPEEDS}
                speedId={speedId}
                onSpeedChange={setSpeedId}
                voice={chosenVoice}
                voiceReady={voiceReady}
                onLine={setStoryLineNo}
                onClose={handleCloseStory}
              />
            ) : (
              <CartoonStage
                steps={steps}
                p={safeIndex}
                beat={beat}
                trace={trace}
                lineText={lineText}
                structures={structures}
              />
            )}

            {phase === "ready" && trace?.truncated && (
              <div className="viz-banner">
                The movie stops after {MAX_STEPS} steps. Your program may have a very
                long loop, so only the first {MAX_STEPS} steps are shown.
              </div>
            )}

            {phase === "ready" && trace?.outCut && (
              <div className="viz-banner">The output was cut after 20,000 characters.</div>
            )}

            {showErrorPanel && (
              <div className="viz-panel viz-error-panel">
                <div className="viz-panel-header">
                  <strong>ERROR DETAILS</strong>
                </div>
                <div className="viz-panel-body">
                  <pre className="viz-output">{trace.error}</pre>
                </div>
              </div>
            )}
                        {phase === "ready" && steps.length > 0 && (
              <div className="viz-panel viz-story-panel" data-toon="off">
                <div className="viz-panel-header">
                  <strong>AI STORY</strong>
                </div>
                <div className="viz-panel-body">
                  <button
                    className="run-button"
                    onClick={handleMakeStory}
                    disabled={storyState.status === "loading"}
                  >
                    {storyState.status === "loading"
                      ? "Writing story..."
                      : storyState.status === "ready"
                        ? "✨ Make story again"
                        : "✨ Make Story"}
                  </button>

                  {storyState.status === "ready" && storyState.story && (
                    <button
                      className="run-button"
                      onClick={storyActive ? handleCloseStory : handlePlayStory}
                      style={{ marginLeft: 8 }}
                    >
                      {storyActive ? "◀ Back to cartoon stage" : "▶ Play story"}
                    </button>
                  )}

                  {storyState.status === "loading" && (
                    <p className="viz-story-note">
                      The AI is writing your story. This can take up to 40 seconds.
                    </p>
                  )}

                  {storyState.status === "unsupported" && (
                    <p className="viz-story-note is-warn">{storyState.message}</p>
                  )}

                  {storyState.status === "failed" && (
                    <p className="viz-story-note is-error">{storyState.message}</p>
                  )}

                  {storyState.status === "ready" && storyState.story && (
                    <p className="viz-story-note">
                      Story ready:{" "}
                      <strong>
                        {storyState.story.screenplay?.title?.[
                          { english: "en", tamil: "ta", tanglish: "tg" }[storyLang]
                        ] || "Untitled"}
                      </strong>{" "}
                      · {storyState.story.screenplay?.scenes?.length || 0} scenes ·{" "}
                      {storyState.story.source === "ai"
                        ? "written by AI"
                        : "simple story (AI was not used)"}
                      {storyState.message ? ` · ${storyState.message}` : ""}
                    </p>
                  )}
                </div>
              </div>
            )}
                     <CastPanel lang={storyLang} />
          </aside>
        </div>

        <footer className="workspace-footer">
          <span>CodeToon Visualizer</span>
          <span>Visualize: Ctrl+Enter in the code box</span>
        </footer>
      </main>
    </div>
  );
}