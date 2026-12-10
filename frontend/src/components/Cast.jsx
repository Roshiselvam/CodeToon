import React from "react";
import { NAMES } from "../lib/storyText";

const INK = "#0b0f1c";

const DESIGN = {
  toony: { body: "#7c5cff", rx: 36, feet: "#ffd23f" },
  loopy: { body: "#ff9f43", rx: 42, feet: "#ff5d8f" },
  signy: { body: "#3dd6a3", rx: 20, feet: "#2b3350" },
  funky: { body: "#ffd23f", rx: 30, feet: "#ff9f43" },
  shelfy: { body: "#ff8fb1", rx: 40, feet: "#7c5cff" },
  lockey: { body: "#4cc9f0", rx: 24, feet: "#2b88d8" },
  oopsy: { body: "#ff6b7a", rx: 44, feet: "#0b0f1c" },
  mailo: { body: "#6aa7ff", rx: 30, feet: "#ffd23f" },
};

export const CAST = [
  {
    id: "toony",
    role: {
      en: "Host. Makes a box for every variable.",
      ta: "தொகுப்பாளர். ஒவ்வொரு மாறிக்கும் பெட்டி செய்கிறார்.",
      tg: "Host. Ovvoru variable-kum box create pannuvaar.",
    },
  },
  {
    id: "loopy",
    role: {
      en: "Runner. Runs every lap of a loop.",
      ta: "ஓட்டக்காரர். லூப்பின் ஒவ்வொரு சுற்றையும் ஓடுகிறார்.",
      tg: "Runner. Loop-oda ovvoru lap-aiyum odiduvaar.",
    },
  },
  {
    id: "signy",
    role: {
      en: "Signpost guide. Picks the if / else road.",
      ta: "பலகை வழிகாட்டி. if / else பாதையைத் தேர்ந்தெடுக்கிறார்.",
      tg: "Signpost guide. if / else road-a select pannuvaar.",
    },
  },
  {
    id: "funky",
    role: {
      en: "Chef. Builds and runs functions.",
      ta: "சமையல்காரர். functions-ஐ உருவாக்கி இயக்குகிறார்.",
      tg: "Chef. Functions-a build panni run pannuvaar.",
    },
  },
  {
    id: "shelfy",
    role: {
      en: "Keeper. Looks after lists, stacks and queues.",
      ta: "காப்பாளர். list, stack, queue-களைப் பார்த்துக்கொள்கிறார்.",
      tg: "Keeper. List, stack, queue-a paathukkuvaar.",
    },
  },
  {
    id: "lockey",
    role: {
      en: "Locker keeper. Looks after dictionaries.",
      ta: "லாக்கர் காப்பாளர். dictionary-களைப் பார்த்துக்கொள்கிறார்.",
      tg: "Locker keeper. Dictionary-a paathukkuvaar.",
    },
  },
  {
    id: "oopsy",
    role: {
      en: "Bug. Shows up when something goes wrong.",
      ta: "பூச்சி. ஏதாவது தவறானால் வருவார்.",
      tg: "Bug. Edhavadhu thappaana vandhaa varuvaar.",
    },
  },
  {
    id: "mailo",
    role: {
      en: "Mail carrier. Brings input, sends output to the screen.",
      ta: "தபால்காரர். உள்ளீட்டைக் கொண்டுவந்து, வெளியீட்டைத் திரைக்கு அனுப்புகிறார்.",
      tg: "Mail carrier. Input-a kondu vandhu, output-a screen-ku anuppuvaar.",
    },
  },
];

function Accessory({ who }) {
  switch (who) {
    case "toony":
      return (
        <>
          <line x1="65" y1="22" x2="65" y2="9" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <circle cx="65" cy="8" r="7" fill="#ffd23f" stroke={INK} strokeWidth="4" />
        </>
      );

    case "loopy":
      return (
        <>
          <rect x="26" y="32" width="78" height="9" rx="4" fill="#ff5d8f" stroke={INK} strokeWidth="3" />
          <path d="M104 36 l16 -7 l-4 14 z" fill="#ff5d8f" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 38 q-7 11 0 15 q7 -4 0 -15z" fill="#9fdcf5" stroke={INK} strokeWidth="2.5" />
        </>
      );

    case "signy":
      return (
        <>
          <rect x="116" y="30" width="6" height="74" fill="#8a5a2b" stroke={INK} strokeWidth="3" />
          <path d="M96 36 h20 l8 7 l-8 7 h-20z" fill="#ffd23f" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M122 58 h-20 l-8 7 l8 7 h20z" fill="#ff8fb1" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </>
      );

    case "funky":
      return (
        <>
          <ellipse cx="50" cy="14" rx="14" ry="11" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="65" cy="9" rx="16" ry="12" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="80" cy="14" rx="14" ry="11" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
          <rect x="44" y="18" width="42" height="12" rx="3" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
          <rect x="4" y="54" width="5" height="26" rx="2" fill="#8a5a2b" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="6.5" cy="48" rx="9" ry="7" fill="#c0c7d8" stroke={INK} strokeWidth="2.5" />
        </>
      );

    case "shelfy":
      return (
        <>
          <path d="M55 22 l-12 -9 v18 z M75 22 l12 -9 v18 z" fill="#ff5d8f" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="52" cy="62" r="13" fill="none" stroke={INK} strokeWidth="3" />
          <circle cx="78" cy="62" r="13" fill="none" stroke={INK} strokeWidth="3" />
          <line x1="64" y1="60" x2="66" y2="60" stroke={INK} strokeWidth="3" />
          <rect x="0" y="66" width="22" height="28" rx="3" fill="#4cc9f0" stroke={INK} strokeWidth="3" />
          <line x1="7" y1="66" x2="7" y2="94" stroke={INK} strokeWidth="2.5" />
        </>
      );

    case "lockey":
      return (
        <>
          <path d="M58 22 q7 -16 14 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="118" cy="60" r="8" fill="none" stroke="#ffd23f" strokeWidth="5" />
          <rect x="115" y="67" width="6" height="28" fill="#ffd23f" stroke={INK} strokeWidth="2.5" />
        </>
      );

    case "oopsy":
      return (
        <>
          <line x1="52" y1="24" x2="42" y2="8" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="41" cy="7" r="5" fill={INK} />
          <line x1="78" y1="24" x2="88" y2="8" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="89" cy="7" r="5" fill={INK} />
          <circle cx="36" cy="42" r="5" fill={INK} />
          <circle cx="95" cy="46" r="4" fill={INK} />
          <circle cx="42" cy="97" r="4" fill={INK} />
          <circle cx="90" cy="95" r="5" fill={INK} />
        </>
      );

    case "mailo":
      return (
        <>
          <path d="M30 26 q35 -28 70 0z" fill="#4cc9f0" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <rect x="26" y="24" width="78" height="7" rx="3" fill="#2b88d8" stroke={INK} strokeWidth="3" />
          <rect x="100" y="74" width="26" height="18" rx="2" fill="#ffffff" stroke={INK} strokeWidth="3" />
          <path d="M100 75 l13 9 l13 -9" fill="none" stroke={INK} strokeWidth="2.5" />
        </>
      );

    default:
      return null;
  }
}

// One cartoon character. who = toony | loopy | signy | funky | shelfy | lockey | oopsy | mailo
export default function Actor({ who = "toony", mood = "happy", className = "" }) {
  const design = DESIGN[who] || DESIGN.toony;
  const looking = mood === "think";
  const oops = mood === "oops";

  return (
    <svg className={className} viewBox="0 0 130 124" role="presentation" focusable="false">
      {/* feet */}
      <ellipse cx="46" cy="112" rx="14" ry="8" fill={design.feet} stroke={INK} strokeWidth="4" />
      <ellipse cx="84" cy="112" rx="14" ry="8" fill={design.feet} stroke={INK} strokeWidth="4" />

      {/* arms */}
      <ellipse cx="17" cy="72" rx="9" ry="13" fill={design.body} stroke={INK} strokeWidth="4" />
      <g className="toony-arm">
        <ellipse cx="113" cy="70" rx="9" ry="13" fill={design.body} stroke={INK} strokeWidth="4" />
      </g>

      {/* body and belly */}
      <rect x="22" y="22" width="86" height="84" rx={design.rx} fill={design.body} stroke={INK} strokeWidth="5" />
      <ellipse cx="65" cy="68" rx="34" ry="28" fill="#fff3c4" stroke={INK} strokeWidth="3" />

      {/* eyes */}
      <g className="toony-eye">
        <circle cx="52" cy="62" r="10" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
        <circle cx={looking ? 54 : 52} cy={looking ? 59 : 63} r={oops ? 3 : 4.5} fill={INK} />
      </g>
      <g className="toony-eye">
        <circle cx="78" cy="62" r="10" fill="#ffffff" stroke={INK} strokeWidth="3.5" />
        <circle cx={looking ? 80 : 78} cy={looking ? 59 : 63} r={oops ? 3 : 4.5} fill={INK} />
      </g>

      {/* cheeks */}
      <circle cx="38" cy="77" r="5" fill="#ff8fb1" opacity="0.85" />
      <circle cx="92" cy="77" r="5" fill="#ff8fb1" opacity="0.85" />

      {/* mouth */}
      {mood === "cheer" && (
        <path d="M51 76 Q65 98 79 76 Z" fill="#ff5d8f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      )}
      {mood === "think" && (
        <path d="M55 83 Q65 79 75 84" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      )}
      {oops && <ellipse cx="65" cy="84" rx="7" ry="9" fill="#ff5d8f" stroke={INK} strokeWidth="4" />}
      {mood !== "cheer" && mood !== "think" && !oops && (
        <path d="M53 78 Q65 90 77 78" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
      )}

      <Accessory who={who} />
    </svg>
  );
}

// "Meet the cast" panel
export function CastPanel({ lang }) {
  const key = lang === "tamil" ? "ta" : lang === "tanglish" ? "tg" : "en";

  return (
    <details className="viz-cast">
      <summary>🎭 Meet the cast</summary>

      <div className="viz-cast-grid">
        {CAST.map((member) => (
          <div className="viz-cast-card" key={member.id}>
            <Actor who={member.id} className="viz-cast-art" />
            <strong>{lang === "tamil" ? NAMES[member.id].ta : NAMES[member.id].en}</strong>
            <span>{member.role[key]}</span>
          </div>
        ))}
      </div>
    </details>
  );
}