import React, { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import { ALGORITHMS, ALGORITHM_MAP, EXTRA_ALGORITHMS, EXTRA_MAP } from "../lib/algos/index.js";
import { createGuidedNarrator, speak, watchVoices, voicesFor, setBrowserVoiceNoticeHandler } from "../lib/narrator.js";
import { setCloudVoiceNoticeHandler } from "../lib/cloudVoice.js";
import "../css/workspace.css";
import "../css/algo.css";

const DEFAULT_NUMBERS = [5, 3, 8, 1, 6, 2];

function randomNumbers(size) {
  return Array.from({ length: size }, () => Math.floor(Math.random() * 30) + 1);
}

function parseNumbers(value) {
  const parts = value.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 20) return "Use 2 to 20 numbers, separated by commas.";
  if (parts.some((part) => !/^-?\d+$/.test(part))) return "Each item must be a whole number.";
  const numbers = parts.map(Number);
  if (numbers.some((number) => number < -999 || number > 999)) return "Use numbers from -999 to 999.";
  return numbers;
}

function highlightFor(stepData, index) {
  const highlight = stepData.highlight || {};
  if (highlight.found === index || highlight.sorted?.includes(index)) return "sorted";
  if (highlight.swap?.includes(index)) return "swap";
  if (highlight.compare?.includes(index)) return "compare";
  if (highlight.pivot === index) return "pivot";
  if (highlight.mid === index) return "mid";
  if (highlight.range && (index < highlight.range[0] || index > highlight.range[1])) return "muted";
  if (highlight.range) return "range";
  return "";
}

function captionFor(stepData, language, detail = "detailed") {
  if (typeof stepData.message === "string") return stepData.message;
  const full = stepData.message?.[language] || stepData.message?.en || "Follow this step.";
  if (detail === "short" && ["compare", "noswap"].includes(stepData.kind)) return language === "ta" ? "இந்த pair-ஐ compare செய்கிறோம்." : "Compare this pair.";
  return full;
}

function compareStrip(stepData) {
  const indexes = stepData.highlight?.compare || stepData.highlight?.swap;
  if (!indexes?.length) return null;
  const previous = stepData.previousArray || stepData.array;
  const a = previous[indexes[0]];
  const b = previous[indexes[1] ?? indexes[0]];
  const yes = stepData.kind === "swap" || stepData.kind === "partition";
  return <div className={`algo-comparison-strip ${yes ? "yes" : "no"}`}>{a} {yes ? ">" : "≤"} {b} ? {yes ? "Yes → swap" : "No → keep"}</div>;
}

function AlgorithmChart({ algorithm, stepData }) {
  if (stepData.visual?.type === "graph") {
    const { graph, positions, seen, pending, current } = stepData.visual;
    return <div className="algo-graph-wrap"><svg className="algo-graph" viewBox="0 0 100 190" role="img" aria-label="Graph search diagram">{Object.entries(graph).flatMap(([from, next]) => next.map((to) => <line key={`${from}-${to}`} x1={positions[from][0]} y1={positions[from][1]} x2={positions[to][0]} y2={positions[to][1]} stroke="#3a4560" strokeWidth="1.5" />))}{Object.entries(positions).map(([node, [x, y]]) => <g key={node}><circle cx={x} cy={y} r="10" className={node === current ? "graph-current" : seen.includes(node) ? "graph-seen" : "graph-node"} /><text x={x} y={y + 1} textAnchor="middle">{node}</text></g>)}</svg><div className="algo-pending">{algorithm.id === "bfs" ? "Queue" : "Stack"}: {pending.join(" → ") || "empty"}</div></div>;
  }
  if (stepData.visual?.type === "recursion") return <div className="algo-recursion"><h3>{stepData.visual.title}</h3>{stepData.visual.items.map((item, index) => <div className="algo-call" style={{ marginLeft: `${index * 18}px` }} key={`${item}-${index}`}>{item}</div>)}</div>;
  if (stepData.visual?.type === "stack" || stepData.visual?.type === "queue") return <div className={`algo-structure ${stepData.visual.type}`}>{stepData.visual.items.map((item, index) => <div className="algo-structure-item" key={`${item}-${index}`}>{item}</div>)}{!stepData.visual.items.length && <span className="algo-empty">Empty</span>}</div>;
  const searching = algorithm.group === "Searching";
  const max = Math.max(...stepData.array.map((value) => Math.abs(value)), 1);
  if (searching) {
    return <>{compareStrip(stepData)}<div className="algo-search-boxes">{stepData.array.map((value, index) => <div className={`algo-value-box ${highlightFor(stepData, index)}`} key={`${index}-${value}`}><strong>{value}</strong><small>{index}</small></div>)}</div></>;
  }
  return <>{compareStrip(stepData)}<div className="algo-bars" aria-label="Animated array bars">{stepData.array.map((value, index) => <div className={`algo-bar-wrap ${highlightFor(stepData, index)}`} key={`${index}-${value}`}><div className="algo-pointer">{stepData.highlight?.pivot === index ? "pivot" : stepData.highlight?.mid === index ? "mid" : stepData.highlight?.compare?.[0] === index ? "i" : stepData.highlight?.compare?.[1] === index ? "j" : ""}</div><div className="algo-bar" style={{ height: `${Math.max(10, (Math.abs(value) / max) * 100)}%` }}><span>{value}</span></div><small>{index}</small></div>)}</div></>;
}

export default function AlgoVisualizer({ user, onNavigate, onLogout }) {
  const [algorithmId, setAlgorithmId] = useState("bubble");
  const [numbers, setNumbers] = useState(DEFAULT_NUMBERS);
  const [inputText, setInputText] = useState(DEFAULT_NUMBERS.join(", "));
  const [target, setTarget] = useState(DEFAULT_NUMBERS[0]);
  const [steps, setSteps] = useState([]);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState("guided");
  const [detail, setDetail] = useState(() => DEFAULT_NUMBERS.length > 8 ? "short" : "detailed");
  const [speed, setSpeed] = useState(550);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem("codetoon-algo-language") || "en"; } catch { return "en"; }
  });
  const [extraInput, setExtraInput] = useState("7");
  const [extraItems, setExtraItems] = useState([]);
  const [graphStart, setGraphStart] = useState("A");
  const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem("codetoon-algo-voice") !== "off"; } catch { return true; } });
  const [voiceSpeed, setVoiceSpeed] = useState(() => { try { return Number(localStorage.getItem("codetoon-algo-voice-speed")) || 1; } catch { return 1; } });
  const [voices, setVoices] = useState([]);
  const [voiceNotice, setVoiceNotice] = useState("");
  const narratorRef = useRef(null);
  const algorithm = ALGORITHM_MAP[algorithmId];
  const extraAlgorithm = EXTRA_MAP[algorithmId];
  const selected = algorithm || extraAlgorithm;
  const stepData = steps[current] || { array: numbers, highlight: {}, line: 1, message: "Press Play or Step forward to begin.", stats: { comparisons: 0, swaps: 0 } };
  const done = steps.length > 0 && current === steps.length - 1;
  const groups = useMemo(() => ["Sorting", "Searching", "Data Structures & More"].map((group) => ({ group, items: [...ALGORITHMS, ...EXTRA_ALGORITHMS].filter((item) => item.group === group) })), []);
  const selectedVoice = voicesFor(language === "en" ? "english" : "tamil", voices)[0] || null;

  function run(nextNumbers = numbers, nextTarget = target) {
    setSteps(selected.run(nextNumbers, nextTarget, language));
    setCurrent(0);
    setPlaying(false);
  }

  useEffect(() => { run(numbers, target); }, [algorithmId, language]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try { localStorage.setItem("codetoon-algo-language", language); } catch { /* storage is optional */ }
  }, [language]);

  useEffect(() => watchVoices(setVoices), []);
  useEffect(() => setCloudVoiceNoticeHandler(setVoiceNotice), []);
  useEffect(() => setBrowserVoiceNoticeHandler(setVoiceNotice), []);
  useEffect(() => {
    try { localStorage.setItem("codetoon-algo-voice", voiceOn ? "on" : "off"); localStorage.setItem("codetoon-algo-voice-speed", String(voiceSpeed)); } catch { /* storage is optional */ }
  }, [voiceOn, voiceSpeed]);
  useEffect(() => {
    narratorRef.current?.cancel();
    narratorRef.current = createGuidedNarrator({ steps, language, speed: voiceSpeed, voiceOn, voice: selectedVoice, speakFn: speak });
    return () => narratorRef.current?.cancel();
  }, [steps, language, voiceSpeed, voiceOn, selectedVoice]);

  useEffect(() => {
    if (!playing || !steps.length) return undefined;
    const baseText = captionFor(stepData, language, detail);
    if (mode === "guided") {
      let cancelled = false;
      narratorRef.current?.preloadNext(current);
      narratorRef.current?.speak(current).then(() => {
        if (cancelled) return;
        const pause = setTimeout(() => {
          if (cancelled) return;
          setCurrent((value) => {
            if (value >= steps.length - 1) { setPlaying(false); return value; }
            return value + 1;
          });
        }, 400 / Math.max(0.5, voiceSpeed));
        return () => clearTimeout(pause);
      });
      return () => { cancelled = true; narratorRef.current?.cancel(); };
    }
    const wait = speed;
    const timer = setTimeout(() => setCurrent((value) => {
      if (value >= steps.length - 1) { setPlaying(false); return value; }
      return value + 1;
    }), wait);
    return () => clearTimeout(timer);
  }, [playing, speed, steps.length, current, mode, language, detail, stepData, voiceSpeed]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.target instanceof HTMLInputElement) return;
      if (event.code === "Space") { event.preventDefault(); setPlaying((value) => !value); }
      if (event.key === "ArrowRight") setCurrent((value) => Math.min(value + 1, steps.length - 1));
      if (event.key === "ArrowLeft") setCurrent((value) => Math.max(value - 1, 0));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [steps.length]);

  function changeNumbers(value) {
    setInputText(value);
    const parsed = parseNumbers(value);
    if (typeof parsed === "string") { setError(parsed); return; }
    setError("");
    setNumbers(parsed);
    setTarget(parsed[0]);
    setDetail(parsed.length > 8 ? "short" : "detailed");
    run(parsed, parsed[0]);
  }

  function randomize() {
    const next = randomNumbers(6 + Math.floor(Math.random() * 8));
    setInputText(next.join(", "));
    setNumbers(next);
    setTarget(next[0]);
    setError("");
    setDetail(next.length > 8 ? "short" : "detailed");
    run(next, next[0]);
  }

  function stepForward() { narratorRef.current?.cancel(); setCurrent((value) => Math.min(value + 1, steps.length - 1)); }
  function stepBack() { narratorRef.current?.cancel(); setCurrent((value) => Math.max(value - 1, 0)); }
  function togglePlaying() {
    if (playing) narratorRef.current?.cancel();
    else if (mode === "guided" && voiceOn) narratorRef.current?.preloadNext(current - 1);
    setPlaying((value) => !value);
  }
  function reset() { narratorRef.current?.cancel(); run(numbers, target); }

  function runExtraOperation(operation) {
    const value = Number(extraInput) || 0;
    if (selected.id === "stack") {
      const next = extraItems.slice();
      if (operation === "push") next.push(value);
      if (operation === "pop") next.pop();
      setExtraItems(next);
      setSteps([{ array: next, visual: { type: "stack", items: next, peek: operation === "peek" ? next.at(-1) : undefined }, highlight: {}, line: operation === "push" ? 2 : operation === "pop" ? 4 : 3, message: operation === "push" ? `Push ${value} onto the top.` : operation === "pop" ? "Pop the top value." : `The top value is ${next.at(-1) ?? "empty"}.`, stats: { comparisons: 0, swaps: 0 } }]);
    } else if (selected.id === "queue") {
      const next = extraItems.slice();
      if (operation === "enqueue") next.push(value);
      if (operation === "dequeue") next.shift();
      setExtraItems(next);
      setSteps([{ array: next, visual: { type: "queue", items: next }, highlight: {}, line: operation === "enqueue" ? 2 : 3, message: operation === "enqueue" ? `Enqueue ${value} at the back.` : "Dequeue the front value.", stats: { comparisons: 0, swaps: 0 } }]);
    }
    setCurrent(0);
  }

  const isExtra = Boolean(extraAlgorithm);

  return (
    <div className="ct-workspace algo-page">
      <Sidebar user={user} page="algo" onNavigate={onNavigate} onLogout={onLogout} />
      <main className="main-content algo-main">
        <div className="topbar"><div><h1>Algorithm Visualizer</h1><p>Watch each small step. Learn what the algorithm is doing.</p></div><span className="online-status"><i className="status-dot"></i>Local and free</span></div>
        {voiceNotice && <div className="algo-voice-notice" role="status">{voiceNotice}<button type="button" onClick={onLogout}>Log in again</button></div>}
        <div className="algo-top-actions"><div className="algo-picker">{groups.map(({ group, items }) => <section key={group}><h2>{group}</h2><div className="algo-picker-list">{items.map((item) => <button type="button" className={item.id === algorithmId ? "active" : ""} key={item.id} onClick={() => { setAlgorithmId(item.id); setExtraItems([]); }}><strong>{item.name}</strong><small>{item.description}</small></button>)}</div></section>)}</div><div className="algo-language"><button type="button" className={language === "en" ? "active" : ""} onClick={() => { narratorRef.current?.cancel(); setLanguage("en"); }}>English</button><button type="button" className={language === "ta" ? "active" : ""} onClick={() => { narratorRef.current?.cancel(); setLanguage("ta"); }}>தமிழ்</button><button type="button" className={voiceOn ? "active" : ""} onClick={() => { narratorRef.current?.cancel(); setVoiceOn((value) => !value); }}>{voiceOn ? "Voice on" : "Voice off"}</button><select value={voiceSpeed} onChange={(event) => setVoiceSpeed(Number(event.target.value))} aria-label="Voice speed"><option value="0.8">0.8x</option><option value="1">1x</option><option value="1.2">1.2x</option></select><button type="button" onClick={() => { narratorRef.current?.cancel(); narratorRef.current?.speak(current); }} aria-label="Replay explanation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v16l14-8z" fill="currentColor" /></svg></button></div></div>
        <section className="algo-layout">
          <div className="algo-visual-column">
            <div className="algo-card algo-chart-card"><div className="algo-card-heading"><strong>{selected.name}</strong><span>Step {steps.length ? current + 1 : 0} of {steps.length}</span></div><div className="algo-chapter"><strong>{stepData.chapter?.label || "Step by step"}</strong><span style={{ width: `${((stepData.chapter?.index || 1) / (stepData.chapter?.total || 1)) * 100}%` }}></span></div><AlgorithmChart algorithm={selected} stepData={stepData} /><div className="algo-legend"><span><i className="legend-sorted"></i>Sorted part</span><span><i className="legend-live"></i>Not sorted yet</span><small>Yellow compares · red swaps · green is finished · purple is pivot · blue is range</small></div></div>
            <div className="algo-controls algo-card">
              <div className="algo-mode-row"><span>Mode</span><button type="button" className={mode === "guided" ? "active" : ""} onClick={() => { narratorRef.current?.cancel(); setMode("guided"); setPlaying(false); }}>Guided</button><button type="button" className={mode === "quick" ? "active" : ""} onClick={() => { narratorRef.current?.cancel(); setMode("quick"); }}>Quick</button><span>Detail</span><button type="button" className={detail === "short" ? "active" : ""} onClick={() => setDetail("short")}>Short</button><button type="button" className={detail === "detailed" ? "active" : ""} onClick={() => setDetail("detailed")}>Detailed</button></div><div className="algo-control-row"><button type="button" onClick={togglePlaying}>{playing ? "Pause" : "Play"}</button><button type="button" onClick={stepForward}>Next</button><button type="button" onClick={stepBack}>Step back</button><button type="button" onClick={reset}>Reset</button></div>
              <label>Speed <input type="range" min="120" max="1000" step="40" value={1120 - speed} onChange={(event) => setSpeed(1120 - Number(event.target.value))} /></label>
              <label className="algo-scrub">Step {steps.length ? current + 1 : 0} of {steps.length}<input type="range" min="0" max={Math.max(steps.length - 1, 0)} value={current} onChange={(event) => { narratorRef.current?.cancel(); setCurrent(Number(event.target.value)); }} /></label>
            </div>
            {!isExtra ? <div className="algo-card algo-input-card"><h2>Numbers</h2><button type="button" className="secondary-button" onClick={randomize}>Random array</button><label>Array <input value={inputText} onChange={(event) => changeNumbers(event.target.value)} aria-label="Comma separated numbers" /></label><label>Size <input type="range" min="5" max="20" value={Math.min(20, Math.max(5, numbers.length))} onChange={(event) => { const next = randomNumbers(Number(event.target.value)); setInputText(next.join(", ")); setNumbers(next); setDetail(next.length > 8 ? "short" : "detailed"); run(next, target); }} /></label>{algorithm.group === "Searching" && <><label>Target <input type="number" value={target} onChange={(event) => { const next = Number(event.target.value); setTarget(next); run(numbers, next); }} /></label><button type="button" className="secondary-button" onClick={() => { const next = numbers[Math.floor(Math.random() * numbers.length)]; setTarget(next); run(numbers, next); }}>Pick a random target from the array</button></>}{error && <p className="algo-error">{error}</p>}</div> : <div className="algo-card algo-input-card"><h2>{selected.id === "stack" || selected.id === "queue" ? "Try an operation" : "Small demo"}</h2>{(selected.id === "stack" || selected.id === "queue") && <><label>Value <input type="number" value={extraInput} onChange={(event) => setExtraInput(event.target.value)} /></label><div className="algo-extra-actions">{selected.id === "stack" ? <><button type="button" onClick={() => runExtraOperation("push")}>Push</button><button type="button" onClick={() => runExtraOperation("pop")}>Pop</button><button type="button" onClick={() => runExtraOperation("peek")}>Peek</button></> : <><button type="button" onClick={() => runExtraOperation("enqueue")}>Enqueue</button><button type="button" onClick={() => runExtraOperation("dequeue")}>Dequeue</button></>}</div><button type="button" className="secondary-button" onClick={() => { setSteps(selected.run(numbers, target, language)); setCurrent(0); }}>Show a demo</button></>}{(selected.id === "factorial" || selected.id === "fibonacci") && <><label>n (small number) <input type="number" min="0" max={selected.id === "fibonacci" ? 6 : 8} value={extraInput} onChange={(event) => setExtraInput(event.target.value)} /></label><button type="button" className="secondary-button" onClick={() => { setSteps(selected.run(Number(extraInput), target, language)); setCurrent(0); }}>Show a demo</button></>}{(selected.id === "bfs" || selected.id === "dfs") && <><label>Start node <select value={graphStart} onChange={(event) => setGraphStart(event.target.value)}>{["A", "B", "C", "D", "E", "F"].map((node) => <option key={node}>{node}</option>)}</select></label><p>The graph has six connected nodes.</p><button type="button" className="secondary-button" onClick={() => { setSteps(selected.run(numbers, graphStart, language)); setCurrent(0); }}>Show a demo</button></>}</div>}
            {done && <div className="algo-done"><strong>Done!</strong><span>{stepData.stats.comparisons} comparisons · {stepData.stats.swaps} swaps</span><button type="button" onClick={randomize}>Run again with new numbers</button></div>}
            <div className="algo-message"><small>{stepData.kind || "step"}</small>{captionFor(stepData, language, detail)}</div>
          </div>
          <aside className="algo-info-column">
            <section className="algo-card"><h2>{language === "ta" ? "Pseudocode" : "Pseudocode"}</h2><ol className="algo-pseudocode">{selected.pseudocode.map((line, index) => <li className={stepData.line === index + 1 ? "current" : ""} key={line}>{line}</li>)}</ol></section>
            <section className="algo-card"><h2>Live counters</h2><div className="algo-counters"><span><strong>{stepData.stats.comparisons}</strong>Comparisons</span><span><strong>{stepData.stats.swaps}</strong>Swaps</span><span><strong>{current + 1}</strong>Current step</span></div></section>
            <section className="algo-card"><h2>How it works</h2><p>{language === "ta" && selected.howItWorksTa ? selected.howItWorksTa : selected.howItWorks}</p><p className="algo-comparison">{language === "ta" && selected.comparisonTa ? selected.comparisonTa : selected.comparison}</p></section>
            <section className="algo-card"><h2>Complexity</h2><table><tbody>{Object.entries(selected.complexity).map(([key, value]) => <tr key={key}><th>{key}</th><td>{value}</td></tr>)}</tbody></table></section>
          </aside>
        </section>
      </main>
    </div>
  );
}
