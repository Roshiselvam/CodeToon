import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Actor from "./Cast.jsx";
import StoryActor from "./StoryActor.jsx";
import { speak, cancelSpeech } from "../lib/narrator";
import { buildFrames, silentDelay, ui, TEXT_KEY } from "../lib/storyPlayer";
import "../css/story-player.css";

const DECOR = {
  classroom: ["📚", "🕒"],
  orchard: ["🌳", "🍎", "🌳"],
  kitchen: ["🍳", "🥣"],
  market: ["🏪", "🧺"],
  playground: ["🛝", "⚽"],
  forest: ["🌲", "🍄", "🌲"],
  beach: ["🏖️", "🌊"],
  space: ["🪐", "⭐", "🚀"],
  castle: ["🏰", "🚩"],
  city: ["🏙️", "🚕"],
};

const MAX_ICONS = 8;
const FLIGHT_MS = 1500;

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function nameOf(obj, lang, fallback) {
  if (!obj || typeof obj !== "object") return fallback;
  return obj[TEXT_KEY[lang] || "en"] || obj.en || fallback;
}

function clip(text, max) {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function Banner({ banner, lang }) {
  if (!banner) return null;

  switch (banner.kind) {
    case "decide":
      return (
        <div className="sp-banner sp-sign">
          <span>❓ {clip(banner.cond, 60)}</span>
          <b className={banner.result ? "is-yes" : "is-no"}>
            {banner.result ? `✅ ${ui("yes", lang)}` : `❌ ${ui("no", lang)}`}
          </b>
        </div>
      );

    case "repeat":
      return (
        <div className="sp-banner">
          🔁 {ui("round", lang)}
          {banner.label ? `: ${clip(banner.label, 50)}` : ""}
        </div>
      );

    case "call":
      return (
        <div className="sp-banner">
          📞 {ui("calling", lang)} <code>{clip(`${banner.name}(${banner.args})`, 60)}</code>
        </div>
      );

    case "return":
      return (
        <div className="sp-banner">
          ↩️ <code>{clip(`${banner.name}()`, 40)}</code> {ui("returns", lang)} <b>{clip(banner.value, 40)}</b>
        </div>
      );

    case "show":
      return (
        <div className="sp-banner sp-show">
          {banner.isPrint ? "📺" : "👀"} {banner.name ? `${banner.name} = ` : ""}
          <b>{clip(banner.value, 80)}</b>
        </div>
      );

    case "error":
      return <div className="sp-banner sp-error">🐞 {clip(banner.message, 100)}</div>;

    default:
      return null;
  }
}

export default function StoryPlayer({
  story,
  lang,
  code,
  speeds,
  speedId,
  onSpeedChange,
  voice,
  voiceReady,
  onLine,
  onClose,
}) {
  const built = useMemo(() => {
    try {
      return buildFrames(story, lang);
    } catch (error) {
      console.error("Could not build the story frames:", error);
      return { frames: [], actors: [], props: [], title: "" };
    }
  }, [story, lang]);

  const { frames, actors, props } = built;
  const last = Math.max(frames.length - 1, 0);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [flights, setFlights] = useState([]);

  const stageRef = useRef(null);
  const nodes = useRef({});
  const onLineRef = useRef(onLine);
  onLineRef.current = onLine;

  const safe = Math.min(index, last);
  const frame = frames[safe] || null;
  const speed = speeds.find((item) => item.id === speedId) || speeds[1] || speeds[0];

  const actorById = useMemo(() => new Map(actors.map((actor) => [actor.id, actor])), [actors]);
  const propById = useMemo(() => new Map(props.map((prop) => [prop.id, prop])), [props]);
  const codeLines = useMemo(() => String(code || "").split(/\r?\n/), [code]);

  // a new story starts from the beginning
  useEffect(() => {
    setIndex(0);
    setPlaying(true);
  }, [story]);

  // tell the editor which line to highlight
  const lineNo = frame ? frame.line : null;
  useEffect(() => {
    if (onLineRef.current) onLineRef.current(lineNo || null);
  }, [lineNo]);

  useEffect(
    () => () => {
      cancelSpeech();
      if (onLineRef.current) onLineRef.current(null);
    },
    []
  );

  // automatic playback: speak the beat, then move on
  useEffect(() => {
    if (!playing || !frame) return undefined;

    let cancelled = false;
    let timer = null;

    const advance = () => {
      if (cancelled) return;

      if (safe >= last) {
        setPlaying(false);
        return;
      }

      setIndex((current) => Math.min(current + 1, last));
    };

    // Tamil and Tanglish use the natural cloud voice (browser voice is the fallback)
    const cloud = lang === "english" ? null : lang;

    if (frame.speech && (cloud || (voiceReady && voice))) {
      speak(frame.speech, { voice, rate: speed.rate, cloud }).then((spoken) => {
        if (cancelled) return;
        timer = setTimeout(advance, spoken ? speed.pause : silentDelay(frame, speed));
      });
    } else {
      timer = setTimeout(advance, silentDelay(frame, speed));
    }

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelSpeech();
    };
  }, [playing, safe, frames, voiceReady, voice, speed, lang]);

  // objects flying between characters
  useLayoutEffect(() => {
    if (!frame || !stageRef.current || frame.fly.length === 0 || reducedMotion()) {
      setFlights((current) => (current.length ? [] : current));
      return undefined;
    }

    const stage = stageRef.current.getBoundingClientRect();

    const centre = (id) => {
      if (id === "world") return { x: stage.width / 2, y: 18 };

      const node = nodes.current[id];
      if (!node) return { x: stage.width / 2, y: stage.height / 2 };

      const box = node.getBoundingClientRect();
      return { x: box.left - stage.left + box.width / 2, y: box.top - stage.top + box.height / 3 };
    };

    const items = [];

    frame.fly.forEach((entry, entryIndex) => {
      const from = centre(entry.from);
      const to = centre(entry.to);
      const pieces = Math.max(1, Math.min(entry.count, 5));

      for (let piece = 0; piece < pieces; piece += 1) {
        items.push({
          id: `${frame.index}-${entryIndex}-${piece}`,
          emoji: entry.emoji,
          x: from.x,
          y: from.y,
          dx: to.x - from.x,
          dy: to.y - from.y,
          delay: piece * 140,
        });
      }
    });

    setFlights(items);
    const timer = setTimeout(() => setFlights([]), FLIGHT_MS + 800);

    return () => clearTimeout(timer);
  }, [frame]);

  function goTo(next) {
    setPlaying(false);
    cancelSpeech();
    setIndex(Math.max(0, Math.min(next, last)));
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }

    if (safe >= last) setIndex(0);
    setPlaying(true);
  }

  function handleClose() {
    cancelSpeech();
    if (onClose) onClose();
  }

  // ---------- nothing to play ----------
  if (!frame) {
    return (
      <div className="sp-player sp-set-classroom">
        <div className="sp-empty">{ui("empty", lang)}</div>
        <div className="sp-controls" data-toon="off">
          <button className="secondary-button" onClick={handleClose}>
            ◀ {ui("back", lang)}
          </button>
        </div>
      </div>
    );
  }

  const setting = DECOR[frame.setting] ? frame.setting : "classroom";
  const decor = DECOR[setting];
  const lineText = frame.line && codeLines[frame.line - 1] ? codeLines[frame.line - 1].trim() : "";
  const teacherSpeaking = frame.speaker === "teacher";
  const teacherMood = frame.teacherMood === "surprised" ? "oops" : frame.teacherMood || "happy";
  const count = frame.stage.length;
  const size = count <= 3 ? "big" : count <= 5 ? "mid" : "small";
  const atEnd = safe >= last;

  const zones = { left: [], center: [], right: [] };
  frame.stage.forEach((entry) => {
    (zones[entry.pos] || zones.center).push(entry);
  });

  const renderActor = (entry) => {
    const actor = actorById.get(entry.id);
    if (!actor) return null;

    const held = Object.entries(frame.holdings[entry.id] || {});
    const classes = [
      "sp-actor",
      frame.speaker === entry.id ? "is-speaking" : "",
      frame.active.includes(entry.id) ? "is-active" : "",
      frame.action === "enter" && frame.active.includes(entry.id) ? "is-entering" : "",
      entry.mood ? `sp-mood-${entry.mood}` : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        className={classes}
        key={entry.id}
        ref={(element) => {
          if (element) nodes.current[entry.id] = element;
          else delete nodes.current[entry.id];
        }}
      >
        <div className="sp-held">
          {held.map(([propId, amount]) => {
            const prop = propById.get(propId);
            if (!prop || amount <= 0) return null;

            return (
              <span className="sp-held-row" key={propId} title={nameOf(prop.name, lang, propId)}>
                {prop.emoji.repeat(Math.min(amount, MAX_ICONS))}
                {amount > MAX_ICONS || amount > 1 ? <b> ×{amount}</b> : null}
              </span>
            );
          })}
        </div>

        <StoryActor design={actor.design} mood={entry.mood} className="sp-actor-art" />

        <div className="sp-nameplate">
          <span>{nameOf(actor.name, lang, actor.id)}</span>
          {actor.binds ? <code>{actor.binds}</code> : null}
        </div>
      </div>
    );
  };

  return (
    <div className="sp-player" data-setting={setting}>
      <div className={`sp-stage sp-set-${setting}`} ref={stageRef}>
        <div className="sp-decor" aria-hidden="true">
          {decor.map((emoji, i) => (
            <i key={i}>{emoji}</i>
          ))}
        </div>

        {/* scene ribbon */}
        <div className="sp-ribbon">
          <span>
            {ui("scene", lang)} {frame.sceneIndex + 1}/{frame.sceneTotal}
            {frame.sceneTitle ? ` · ${clip(frame.sceneTitle, 60)}` : ""}
          </span>
          {atEnd && !playing && <b>🎬 {ui("ended", lang)}</b>}
        </div>

        {frame.sceneStart && frame.sceneTitle && (
          <div className="sp-titlecard" key={`title-${frame.index}`} aria-hidden="true">
            <small>
              {ui("scene", lang)} {frame.sceneIndex + 1}
            </small>
            {clip(frame.sceneTitle, 70)}
          </div>
        )}

        {/* teacher and the big board */}
        <div className="sp-top">
          <div
            className={`sp-teacher${teacherSpeaking ? " is-speaking" : ""}${
              frame.active.includes("teacher") ? " is-active" : ""
            }`}
            ref={(element) => {
              if (element) nodes.current.teacher = element;
              else delete nodes.current.teacher;
            }}
          >
            <Actor who="toony" mood={teacherMood} className="sp-teacher-art" />
            <span className="sp-nameplate">{lang === "tamil" ? "ஆசிரியர்" : "Teacher"}</span>
          </div>

          <div className="sp-board" key={`board-${frame.index}`}>
            <Banner banner={frame.banner} lang={lang} />
          </div>
        </div>

        {/* the characters */}
        <div className={`sp-floor sp-size-${size}`}>
          <div className="sp-zone sp-zone-left">{zones.left.map(renderActor)}</div>
          <div className="sp-zone sp-zone-center">{zones.center.map(renderActor)}</div>
          <div className="sp-zone sp-zone-right">{zones.right.map(renderActor)}</div>
        </div>

        {/* objects in flight */}
        {flights.map((flight) => (
          <span
            className="sp-flight"
            key={flight.id}
            style={{
              left: flight.x,
              top: flight.y,
              "--dx": `${flight.dx}px`,
              "--dy": `${flight.dy}px`,
              animationDelay: `${flight.delay}ms`,
            }}
            aria-hidden="true"
          >
            {flight.emoji}
          </span>
        ))}

        {/* subtitles */}
        <div className="sp-subtitle" aria-live="polite">
          {frame.speakerName && frame.speaker ? <b>🎙 {frame.speakerName}:</b> : null}{" "}
          <span className={frame.captionIsGenerated ? "is-auto" : ""} key={`cap-${frame.index}`}>
            {frame.caption}
          </span>
        </div>
      </div>

      {/* the line of code that is running */}
      {lineText && (
        <div className="sp-codechip" key={`chip-${frame.index}`}>
          <span>
            {ui("line", lang)} {frame.line}
          </span>
          <code>{clip(lineText, 120)}</code>
        </div>
      )}

      {/* variables and the screen */}
      <div className="sp-boards">
        <div className="sp-vars">
          <div className="sp-boards-title">🧺 {ui("variables", lang)}</div>
          {frame.vars.length === 0 ? (
            <p className="sp-muted">{ui("noVars", lang)}</p>
          ) : (
            <div className="sp-var-list">
              {frame.vars.map((variable) => {
                const changed = frame.changed.includes(variable.name);
                return (
                  <div
                    className={`sp-var${changed ? " is-changed" : ""}`}
                    key={changed ? `${variable.name}-${frame.index}` : variable.name}
                  >
                    <span>{variable.name}</span>
                    <b>{clip(variable.value, 40)}</b>
                    {variable.vtype ? <small>{variable.vtype}</small> : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="sp-tv">
          <div className="sp-boards-title">📺 {ui("screen", lang)}</div>
          <pre>
            {frame.output.length === 0 ? (
              <span className="sp-muted">{ui("noOutput", lang)}</span>
            ) : (
              frame.output.join("\n")
            )}
          </pre>
        </div>
      </div>

      {/* controls */}
      <div className="sp-controls" data-toon="off">
        <button className="secondary-button" onClick={() => goTo(0)} disabled={safe === 0} title="First">
          ⏮
        </button>
        <button className="secondary-button" onClick={() => goTo(safe - 1)} disabled={safe === 0}>
          ◀
        </button>
        <button className="run-button" onClick={togglePlay}>
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button className="secondary-button" onClick={() => goTo(safe + 1)} disabled={safe >= last}>
          ▶
        </button>
        <button className="secondary-button" onClick={() => goTo(last)} disabled={safe >= last} title="Last">
          ⏭
        </button>

        <input
          className="viz-slider"
          type="range"
          min={0}
          max={last}
          value={safe}
          onChange={(event) => goTo(Number(event.target.value))}
          aria-label="Story position"
        />

        <span className="viz-counter">
          {safe + 1} / {frames.length}
        </span>

        <select value={speedId} onChange={(event) => onSpeedChange(event.target.value)} aria-label="Speed">
          {speeds.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>

        <button className="secondary-button" onClick={handleClose}>
          ◀ {ui("back", lang)}
        </button>
      </div>
    </div>
  );
}
