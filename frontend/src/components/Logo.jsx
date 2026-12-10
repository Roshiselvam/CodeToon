import React from "react";
import "../css/logo.css";

const COLORS = ["#ff5d8f", "#ffb02e", "#3dd6a3", "#4cc9f0", "#c77dff", "#ffd23f"];

function Letter({ char, index, color }) {
  return (
    <span className="ct-letter" style={{ "--i": index, "--c": color }}>
      {char}
    </span>
  );
}

function Eye({ index }) {
  return (
    <span className="ct-eye" style={{ "--i": index }}>
      <span className="ct-pupil"></span>
    </span>
  );
}

export default function Logo({ size = "md" }) {
  return (
    <span className={`ct-logo ct-logo-${size}`} role="img" aria-label="CodeToon">
      <Letter char="C" index={0} color={COLORS[0]} />
      <Letter char="o" index={1} color={COLORS[1]} />
      <Letter char="d" index={2} color={COLORS[2]} />
      <Letter char="e" index={3} color={COLORS[3]} />
      <Letter char="T" index={4} color={COLORS[4]} />
      <Eye index={5} />
      <Eye index={6} />
      <Letter char="n" index={7} color={COLORS[5]} />
    </span>
  );
}