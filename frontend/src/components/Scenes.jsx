import React from "react";
import Actor from "./Cast.jsx";

// Loopy runs one lap per loop round
export function LoopTrack({ lap, finished, stepKey }) {
  const position = finished ? 86 : Math.min(6 + Math.max(lap - 1, 0) * 8, 78);
  const from = finished ? Math.max(position - 8, 0) : Math.max(position - 8, 0);

  return (
    <div className="cs-track-scene" key={`track-${stepKey}`}>
      <div className="cs-track-label">
        {finished ? `🏁 Finished after ${lap} ${lap === 1 ? "lap" : "laps"}` : `🏃 Lap ${lap}`}
      </div>

      <div className="cs-track">
        <div className="cs-track-line"></div>
        <div className="cs-runner" style={{ left: `${position}%`, "--from": `${from}%` }}>
          <Actor who="loopy" mood={finished ? "cheer" : "happy"} className="cs-runner-art" />
        </div>
        <span className="cs-finish">🏁</span>
      </div>
    </div>
  );
}

// Signy shows the two roads of an if / else
export function SignPost({ cond, result, stepKey }) {
  return (
    <div className="cs-sign-scene" key={`sign-${stepKey}`}>
      <div className="cs-sign-cond">❓ {cond}</div>

      <div className="cs-sign-roads">
        <div className={`cs-road is-yes ${result === true ? "is-picked" : "is-dim"}`}>
          ✔ YES · True
        </div>
        <div className={`cs-road is-no ${result === false ? "is-picked" : "is-dim"}`}>
          ✖ NO · False
        </div>
      </div>
    </div>
  );
}