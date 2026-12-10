import React, { useEffect, useRef, useState } from "react";
import "../css/toon.css";

const SHOW_MS = 2000;
const SPARK_COLORS = ["#ffd23f", "#ff5d8f", "#3dd6a3", "#4cc9f0", "#c77dff"];
const SPARK_SHAPES = ["★", "✦", "●", "♥"];

// What Toony says for each kind of button (first match wins)
const RULES = [
  { test: /log\s?out/, text: "See you soon! 👋", mood: "happy" },
  { test: /log\s?in|sign\s?in/, text: "Welcome back! 🎉", mood: "cheer" },
  { test: /register|sign\s?up|create/, text: "Nice to meet you! 🎈", mood: "cheer" },
  { test: /stop/, text: "Stopped! ✋", mood: "think" },
  { test: /\brun\b/, text: "Let's run it! 🚀", mood: "cheer" },
  { test: /explain/, text: "Let me think... 🤔", mood: "think" },
  { test: /\bask\b/, text: "Good question! 💬", mood: "think" },
  { test: /end input/, text: "Input finished! ✅", mood: "happy" },
  { test: /send/, text: "Sent! ✉️", mood: "happy" },
  { test: /save/, text: "Saved! 💾", mood: "cheer" },
  { test: /copy/, text: "Copied! 📋", mood: "happy" },
  { test: /download/, text: "Downloading! ⬇️", mood: "cheer" },
  { test: /format/, text: "All tidy! ✨", mood: "happy" },
  { test: /reset/, text: "Fresh start! 🔄", mood: "happy" },
  { test: /clear/, text: "All clean! 🧹", mood: "happy" },
  { test: /cancel|close/, text: "No problem! 👍", mood: "happy" },
  { test: /code editor/, text: "Time to code! 💻", mood: "cheer" },
];

const NAV_RULES = [
  { test: /dashboard/, text: "Home sweet home! 🏠", mood: "happy" },
  { test: /editor/, text: "Time to code! 💻", mood: "cheer" },
  { test: /explainer/, text: "Let's learn! 🧠", mood: "cheer" },
  { test: /visuali[sz]e/, text: "Showtime! 🎬", mood: "cheer" },
];

const DEFAULT_MESSAGE = { text: "Yay! ✨", mood: "happy" };

function getMessage(element) {
  const label = (element.getAttribute("aria-label") || element.textContent || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

  const rules = element.classList.contains("nav-item") ? NAV_RULES : RULES;
  const match = rules.find((rule) => rule.test.test(label));

  return match || (element.classList.contains("nav-item")
    ? { text: "Off we go! 🚀", mood: "cheer" }
    : DEFAULT_MESSAGE);
}

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// A small burst of sparkles at the click position
function burst(x, y) {
  const holder = document.createElement("div");
  holder.className = "toon-burst";
  holder.style.left = `${x}px`;
  holder.style.top = `${y}px`;

  const count = 9;

  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement("span");
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = 32 + Math.random() * 34;

    spark.className = "toon-spark";
    spark.textContent = SPARK_SHAPES[i % SPARK_SHAPES.length];
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    spark.style.setProperty("--r", `${Math.round(Math.random() * 240 - 120)}deg`);
    spark.style.setProperty("--c", SPARK_COLORS[i % SPARK_COLORS.length]);
    spark.style.setProperty("--s", `${12 + Math.round(Math.random() * 10)}px`);
    holder.appendChild(spark);
  }

  document.body.appendChild(holder);
  setTimeout(() => holder.remove(), 900);
}

// Restart the squish animation on the clicked element
function pop(element) {
  element.classList.remove("toon-pop");
  void element.offsetWidth;
  element.classList.add("toon-pop");
  setTimeout(() => element.classList.remove("toon-pop"), 500);
}

function ToonySvg({ mood }) {
  const ink = "#0b0f1c";
  const looking = mood === "think";

  return (
    <svg viewBox="0 0 130 124" role="presentation" focusable="false">
      {/* antenna */}
      <line x1="65" y1="22" x2="65" y2="9" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <circle cx="65" cy="8" r="7" fill="#ffd23f" stroke={ink} strokeWidth="4" />

      {/* feet */}
      <ellipse cx="46" cy="112" rx="14" ry="8" fill="#ffd23f" stroke={ink} strokeWidth="4" />
      <ellipse cx="84" cy="112" rx="14" ry="8" fill="#ffd23f" stroke={ink} strokeWidth="4" />

      {/* arms */}
      <ellipse cx="17" cy="72" rx="9" ry="13" fill="#7c5cff" stroke={ink} strokeWidth="4" />
      <g className="toony-arm">
        <ellipse cx="113" cy="70" rx="9" ry="13" fill="#7c5cff" stroke={ink} strokeWidth="4" />
      </g>

      {/* body */}
      <rect x="22" y="22" width="86" height="84" rx="36" fill="#7c5cff" stroke={ink} strokeWidth="5" />
      <ellipse cx="65" cy="68" rx="34" ry="28" fill="#fff3c4" stroke={ink} strokeWidth="3" />

      {/* eyes */}
      <g className="toony-eye">
        <circle cx="52" cy="62" r="10" fill="#ffffff" stroke={ink} strokeWidth="3.5" />
        <circle cx={looking ? 54 : 52} cy={looking ? 59 : 63} r="4.5" fill={ink} />
      </g>
      <g className="toony-eye">
        <circle cx="78" cy="62" r="10" fill="#ffffff" stroke={ink} strokeWidth="3.5" />
        <circle cx={looking ? 80 : 78} cy={looking ? 59 : 63} r="4.5" fill={ink} />
      </g>

      {/* cheeks */}
      <circle cx="38" cy="77" r="5" fill="#ff8fb1" opacity="0.85" />
      <circle cx="92" cy="77" r="5" fill="#ff8fb1" opacity="0.85" />

      {/* mouth */}
      {mood === "cheer" && (
        <path d="M51 76 Q65 98 79 76 Z" fill="#ff5d8f" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      )}
      {mood === "think" && (
        <path d="M55 83 Q65 79 75 84" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
      )}
      {mood !== "cheer" && mood !== "think" && (
        <path d="M53 78 Q65 90 77 78" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

// Plays the click effects for every button in the app and shows the mascot
export default function Toony() {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    function handleClick(event) {
      const target = event.target instanceof Element ? event.target : null;
      const element = target
        ? target.closest("button, a.nav-item, [role='button']")
        : null;

      if (!element) return;
      if (element.disabled) return;
      if (element.getAttribute("aria-disabled") === "true") return;
      if (element.classList.contains("disabled")) return;
      if (element.closest(".monaco-editor")) return;
      if (element.closest("[data-toon='off']")) return;

      // Effects only: the click itself is never stopped or delayed
      pop(element);

      if (!prefersReducedMotion()) {
        const box = element.getBoundingClientRect();
        const fromKeyboard = event.detail === 0;

        burst(
          fromKeyboard ? box.left + box.width / 2 : event.clientX,
          fromKeyboard ? box.top + box.height / 2 : event.clientY
        );
      }

      const message = getMessage(element);

      clearTimeout(timerRef.current);
      setToast({ id: Date.now(), text: message.text, mood: message.mood });
      timerRef.current = setTimeout(() => setToast(null), SHOW_MS);
    }

    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
      clearTimeout(timerRef.current);
    };
  }, []);

  if (!toast) return null;

  return (
    <div className="toony" key={toast.id} aria-hidden="true">
      <div className="toony-bubble">{toast.text}</div>
      <ToonySvg mood={toast.mood} />
    </div>
  );
}