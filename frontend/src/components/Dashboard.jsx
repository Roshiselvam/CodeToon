import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import { courses, getCourseTopics } from "../data/learn/index.js";
import { loadLearnProgress } from "../lib/learnProgress.js";
import { getDisplayName, getInitials } from "../lib/userInfo";
import "../css/workspace.css";
import "../css/dashboard.css";
import "../css/dashboard-toon.css";

const TAGLINES = [
  "Learn programming visually.",
  "See your code come alive.",
  "Understand every line, step by step.",
  "Debug with an AI buddy.",
];

const SYMBOLS = [
  { c: "{ }", x: 8, t: 16, d: 0 },
  { c: "</>", x: 22, t: 20, d: 4 },
  { c: ";", x: 38, t: 14, d: 8 },
  { c: "=>", x: 55, t: 18, d: 2 },
  { c: "[ ]", x: 70, t: 22, d: 6 },
  { c: "()", x: 84, t: 15, d: 10 },
  { c: "#", x: 93, t: 19, d: 1 },
];

const FEATURES = [
  {
    icon: "💻",
    title: "Code Editor",
    text: "Write Python, JavaScript,Java,C and C++ in a powerful editor.",
    live: true,
    page: "editor",
  },
  {
    icon: "🧠",
    title: "AI Code Explainer",
    text: "Get every line explained in simple, friendly language.",
    live: true,    
    page: "explainer",
  },
  {
    icon: "🎬",
    title: "3D Movie",
    text: "Your code as a 3D movie with walking characters and a voice. Loops and if/else too.",
    live: true,
    page: "movie",
  },
  {
    icon: "📊",
    title: "Algorithm Visualizer",
    text: "See sorting and searching algorithms come alive.",
    live: true,
    page: "algo",
  },
  {
    icon: "🔀",
    title: "Flowchart Generator",
    text: "Turn any program into a clear flowchart.",
  },
  {
    icon: "🐞",
    title: "AI Debugging Assistant",
    text: "Find and fix bugs with guided hints.",
  },
];

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function useTypewriter(lines) {
  const [text, setText] = useState("");

  useEffect(() => {
    let line = 0;
    let char = 0;
    let deleting = false;
    let timer;

    function tick() {
      const current = lines[line];

      if (!deleting) {
        char += 1;
        setText(current.slice(0, char));
        if (char === current.length) {
          deleting = true;
          timer = setTimeout(tick, 1600);
          return;
        }
      } else {
        char -= 1;
        setText(current.slice(0, char));
        if (char === 0) {
          deleting = false;
          line = (line + 1) % lines.length;
        }
      }

      timer = setTimeout(tick, deleting ? 35 : 70);
    }

    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [lines]);

  return text;
}

function useCountUp(target, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame;
    const start = performance.now();

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    }

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function Dashboard({ user, onNavigate, onLogout, onResumeLearning }) {
  const name = getDisplayName(user);
  const typed = useTypewriter(TAGLINES);
  const [ringReady, setRingReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setRingReady(true), 150);
    return () => clearTimeout(timer);
  }, []);

  let visitedEditor = false;
  try {
    visitedEditor =
      localStorage.getItem(`codetoon-editor-visited-${user.id}`) === "1";
  } catch {
    visitedEditor = false;
  }
  let firstRun = false;
try {
  firstRun =
    localStorage.getItem(`codetoon-first-run-${user.id}`) === "1";
} catch {
  firstRun = false;
}
  const steps = [
    { label: "Create your account", done: true },
    { label: "Verify your email", done: Boolean(user.email_confirmed_at) },
    { label: "Open the Code Editor", done: visitedEditor },
    { label: "Run your first program", done: firstRun },
  ];

  const percent = Math.round(
    (steps.filter((step) => step.done).length / steps.length) * 100
  );
  const animatedPercent = useCountUp(percent);
  const ringOffset = ringReady
    ? RING_CIRCUMFERENCE * (1 - percent / 100)
    : RING_CIRCUMFERENCE;
  const { lastOpened } = loadLearnProgress(user.id);
  const lastCourse = courses.find(({ id }) => id === lastOpened?.courseId);
  const lastTopic = lastCourse && getCourseTopics(lastCourse.id).find(({ id }) => id === lastOpened.lessonId);

  return (
    <div className="ct-workspace ct-dashboard">
      <Sidebar
        user={user}
        page="dashboard"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="main-content dash-main">
        <div className="dash-bg" aria-hidden="true">
          <span className="blob b1"></span>
          <span className="blob b2"></span>
          <span className="blob b3"></span>
          {SYMBOLS.map((symbol, index) => (
            <span
              key={index}
              className="float-symbol"
              style={{
                left: `${symbol.x}%`,
                animationDuration: `${symbol.t}s`,
                animationDelay: `-${symbol.d}s`,
              }}
            >
              {symbol.c}
            </span>
          ))}
        </div>

        <section className="hero-card">
          <div>
            <h1>
              Welcome back, <span className="grad-text">{name}</span>{" "}
              <span className="wave">👋</span>
            </h1>

            <p className="typewriter">
              {typed}
              <i className="caret"></i>
            </p>

            <button className="cta-button" onClick={() => onNavigate("editor")}>
              ▶ Open Code Editor
            </button>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="code-window">
              <div className="window-dots">
                <i></i>
                <i></i>
                <i></i>
              </div>
              {[85, 60, 92, 45, 70].map((width, index) => (
                <div
                  key={index}
                  className="code-line"
                  style={{ width: `${width}%`, "--n": index }}
                ></div>
              ))}
            </div>
            <span className="rocket">🚀</span>
          </div>
        </section>

        <div className="dash-grid">
          <section>
            <h2 className="section-title">Explore CodeToon</h2>
            <p className="section-sub">
              Everything you need to understand code visually.
            </p>

            <div className="feature-grid">
              {FEATURES.map((feature, index) => (
                <div
                  key={feature.title}
                  className={`feature-card${feature.live ? " live" : ""}`}
                  style={{ "--d": index }}
                                    {...(feature.live
                    ? {
                        role: "button",
                        tabIndex: 0,
                        onClick: () => onNavigate(feature.page),
                        onKeyDown: (e) => {
                          if (e.key === "Enter") onNavigate(feature.page);
                        },
                      }
                    : {})}
                >
                  <span className={`badge ${feature.live ? "live" : "soon"}`}>
                    {feature.live ? "LIVE" : "SOON"}
                  </span>
                  <span className="feature-icon">{feature.icon}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="side-column">
            <div className="side-card profile-card">
              <div className="avatar-wrap">
                <div className="avatar-face">{getInitials(name)}</div>
              </div>
              <h3>{name}</h3>
              <p className="email">{user.email}</p>
              <div className="meta-row">
                <span>Member since</span>
                <strong>{formatDate(user.created_at)}</strong>
              </div>
            </div>

            <div className="side-card dash-learning-card">
              <h3>{lastTopic ? "Continue learning" : "Learning Center"}</h3>
              {lastTopic && <p>{lastCourse.title} · {lastTopic.title}</p>}
              <button
                type="button"
                className="secondary-button"
                onClick={() => lastTopic ? onResumeLearning(lastOpened) : onNavigate("learn")}
              >
                {lastTopic ? "Resume lesson" : "Browse courses"}
              </button>
            </div>

            <div className="side-card">
              <h3 className="card-title">Getting started</h3>

              <div className="ring-wrap">
                <svg width="120" height="120" viewBox="0 0 120 120">
                  <defs>
                    <linearGradient id="ct-ring-grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" />
                      <stop offset="100%" stopColor="#4cc9f0" />
                    </linearGradient>
                  </defs>
                  <circle className="ring-bg" cx="60" cy="60" r={RING_RADIUS} />
                  <circle
                    className="ring-fg"
                    cx="60"
                    cy="60"
                    r={RING_RADIUS}
                    stroke="url(#ct-ring-grad)"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="ring-text">
                  {animatedPercent}%<small>COMPLETE</small>
                </div>
              </div>

              <ul className="checklist">
                {steps.map((step) => (
                  <li key={step.label} className={step.done ? "done" : ""}>
                    <span className="check">{step.done ? "✓" : ""}</span>
                    {step.label}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
