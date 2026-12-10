import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import OrchardScene from "./three/OrchardScene.jsx";

// A small page to look at the 3D orchard on its own:  http://localhost:5173/preview3d.html
const BODIES = ["round", "tall", "square", "bean", "tiny"];
const ACCESSORIES = ["none", "cap", "glasses", "bow", "crown", "scarf", "headband", "antenna"];
const FACES = ["happy", "cool", "shy", "excited", "sleepy"];
const MOODS = [null, "cheer", "think", "surprised", "oops"];

const panel = {
  position: "absolute", top: 12, left: 12, zIndex: 2, display: "grid", gap: 8, padding: 12,
  borderRadius: 14, background: "rgba(15,20,36,0.88)", color: "#e8ecf8", font: "13px 'Segoe UI', sans-serif", width: 230,
};

function Pick({ label, value, options, onChange }) {
  return (
    <label style={{ display: "grid", gap: 2 }}>
      {label}
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}>
        {options.map((o) => (
          <option key={String(o)} value={o ?? ""}>{o ?? "none"}</option>
        ))}
      </select>
    </label>
  );
}

function Preview() {
  const [apples, setApples] = useState(24);
  const [talking, setTalking] = useState(false);
  const [mood, setMood] = useState(null);
  const [design, setDesign] = useState({ body: "round", color: "#ff7a45", accessory: "cap", face: "happy" });
  const set = (key) => (value) => setDesign((d) => ({ ...d, [key]: value }));

  const characters = [
    { id: "hero", design, mood, talking, position: [-1.7, 0, -0.5], rotationY: 0.3, scale: 1.3 },
    { id: "buddy", design: { body: "tiny", color: "#ffb347", accessory: "antenna", face: "excited" }, mood: null, talking: false, position: [1.8, 0, -0.2], rotationY: -0.35, scale: 1.15 },
  ];

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <div style={panel}>
        <strong>3D preview</strong>
        <label style={{ display: "grid", gap: 2 }}>
          Apples: {apples}
          <input type="range" min={0} max={300} value={apples} onChange={(e) => setApples(Number(e.target.value))} />
        </label>
        <Pick label="Body" value={design.body} options={BODIES} onChange={set("body")} />
        <Pick label="Accessory" value={design.accessory} options={ACCESSORIES} onChange={set("accessory")} />
        <Pick label="Face" value={design.face} options={FACES} onChange={set("face")} />
        <Pick label="Mood" value={mood} options={MOODS} onChange={setMood} />
        <label style={{ display: "grid", gap: 2 }}>
          Colour
          <input type="color" value={design.color} onChange={(e) => set("color")(e.target.value)} />
        </label>
        <label><input type="checkbox" checked={talking} onChange={(e) => setTalking(e.target.checked)} /> Talking</label>
      </div>
      <div style={{ position: "absolute", right: 18, bottom: 16, zIndex: 2, padding: "6px 14px", borderRadius: 999, background: "#fff3c4", border: "3px solid #0b0f1c", font: "700 20px 'Segoe UI', sans-serif" }}>
        🍎 × {apples}
      </div>
      <OrchardScene characters={characters} apples={apples} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Preview />);
