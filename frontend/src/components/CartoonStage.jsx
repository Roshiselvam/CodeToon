import React from "react";
import Actor from "./Cast.jsx";
import ValueView from "./ValueView.jsx";
import StackBottle from "./StackBottle.jsx";
import { LoopTrack, SignPost } from "./Scenes.jsx";
import { clip, plainText, isStack } from "../lib/storyline";
import "../css/cartoon-stage.css";

export default function CartoonStage({ steps, p, beat, trace, lineText, structures }) {
  const cur = steps[p] || null;
  const prev = p > 0 ? steps[p - 1] : null;

  const output = trace ? trace.output : "";
  const curOut = cur ? cur.o : 0;
  const prevOut = prev ? Math.min(prev.o, curOut) : curOut;

  return (
    <div className="cs-stage">
      <div className="cs-clouds" aria-hidden="true">
        <i></i>
        <i></i>
        <i></i>
      </div>

      {/* The character for this scene and the speech bubble */}
      <div className="cs-scene-top">
        <div
          className={`cs-actor-wrap cs-mood-${beat.mood}`}
          key={`actor-${p}-${beat.actor}-${beat.mood}`}
        >
          <Actor who={beat.actor} mood={beat.mood} className="cs-actor" />
        </div>

        <div className="cs-bubble" key={`bubble-${p}`}>
          {beat.text}
        </div>
      </div>

      {/* The line of code that just ran */}
      {lineText && (
        <div className="cs-codechip" key={`chip-${p}`}>
          <span>line {beat.line}</span>
          <code>{lineText}</code>
        </div>
      )}

      {/* Loopy's track and Signy's signpost */}
      {beat.scene && beat.scene.type === "loop" && (
        <LoopTrack lap={beat.scene.lap} finished={beat.scene.finished} stepKey={p} />
      )}

      {beat.scene && beat.scene.type === "decision" && (
        <SignPost cond={beat.scene.cond} result={beat.scene.result} stepKey={p} />
      )}

      {/* Rooms, crates and stack bottles */}
      <div className="cs-rooms">
        {!cur && (
          <p className="cs-empty">
            The stage is empty. Crates appear here when your program makes variables.
          </p>
        )}

        {cur &&
          cur.stack
            .map((frame, index) => ({ frame, index }))
            .reverse()
            .map(({ frame, index }) => {
              const isInner = index === cur.stack.length - 1;
              const affected = beat.frameIdx === index;
              const entries = Object.entries(frame.vars);

              return (
                <section
                  className={`cs-room${isInner ? " is-inner" : ""}${
                    beat.pushed && isInner ? " is-entering" : ""
                  }`}
                  key={index}
                >
                  <header className="cs-room-title">
                    {frame.name === "main" ? "🌍 Main room" : `🚪 ${frame.name}() room`}
                  </header>

                  {entries.length === 0 ? (
                    <p className="cs-empty">No crates yet</p>
                  ) : (
                    <div className="cs-crates">
                      {entries.map(([name, node]) => {
                        if (isStack(structures, frame.name, name, node)) {
                          const struct =
                            beat.struct && beat.struct.key === `${frame.name}|${name}`
                              ? beat.struct
                              : null;

                          return (
                            <StackBottle
                              key={name}
                              name={name}
                              node={node}
                              op={struct ? struct.op : null}
                              popped={struct ? struct.value : null}
                              stepKey={p}
                            />
                          );
                        }

                        const isNew = affected && beat.newVars.includes(name);
                        const isChanged = affected && beat.changedVars.includes(name);
                        const was = isChanged ? prev?.stack[index]?.vars[name] : null;

                        return (
                          <div
                            className={`cs-crate t-${node.t}${isNew ? " is-new" : ""}${
                              isChanged ? " is-changed" : ""
                            }`}
                            key={isNew || isChanged ? `${name}-${p}` : name}
                          >
                            {was && <span className="cs-was">was {clip(plainText(was), 18)}</span>}
                            <div className="cs-crate-plate">{name}</div>
                            <div className="cs-crate-body">
                              <ValueView node={node} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
      </div>

      {/* The TV screen */}
      <div className="cs-tv">
        <div className="cs-tv-label">📺 SCREEN</div>
        <pre className="cs-tv-screen">
          {curOut === 0 ? (
            <span className="cs-tv-idle">Nothing on the screen yet...</span>
          ) : (
            <>
              {output.slice(0, prevOut)}
              <span className="cs-tv-new" key={`out-${p}`}>
                {output.slice(prevOut, curOut)}
              </span>
            </>
          )}
        </pre>
      </div>
    </div>
  );
}