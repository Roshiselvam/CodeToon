import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import DashboardSlider from "./DashboardSlider.jsx";
import { getDisplayName } from "../lib/userInfo";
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
  { c: "{ }", x: 8, t: 16, d: 0 }, { c: "</>", x: 22, t: 20, d: 4 },
  { c: ";", x: 38, t: 14, d: 8 }, { c: "=>", x: 55, t: 18, d: 2 },
  { c: "[ ]", x: 70, t: 22, d: 6 }, { c: "()", x: 84, t: 15, d: 10 },
  { c: "#", x: 93, t: 19, d: 1 },
];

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

export default function Dashboard({ user, onNavigate, onLogout }) {
  const name = getDisplayName(user);
  const typed = useTypewriter(TAGLINES);

  return (
    <div className="ct-workspace ct-dashboard">
      <Sidebar user={user} page="dashboard" onNavigate={onNavigate} onLogout={onLogout} />
      <main className="main-content dash-main">
        <div className="dash-bg" aria-hidden="true">
          <span className="blob b1"></span>
          <span className="blob b2"></span>
          <span className="blob b3"></span>
          {SYMBOLS.map((symbol, index) => (
            <span key={index} className="float-symbol" style={{ left: `${symbol.x}%`, animationDuration: `${symbol.t}s`, animationDelay: `-${symbol.d}s` }}>{symbol.c}</span>
          ))}
        </div>
        <section className="hero-card">
          <div>
            <h1>Welcome back, <span className="grad-text">{name}</span>{" "}<span className="wave" aria-hidden="true">👋</span></h1>
            <p className="typewriter">{typed}<i className="caret"></i></p>
            <button className="cta-button" type="button" onClick={() => onNavigate("editor")}>▶ Open Code Editor</button>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="code-window">
              <div className="window-dots"><i></i><i></i><i></i></div>
              {[85, 60, 92, 45, 70].map((width, index) => <div key={index} className="code-line" style={{ width: `${width}%`, "--n": index }}></div>)}
            </div>
            <span className="rocket">🚀</span>
          </div>
        </section>
        <DashboardSlider onNavigate={onNavigate} />
      </main>
    </div>
  );
}
