import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { MovieEngine } from "../lib/movieEngine.js";
import { speak, cancelSpeech, pauseSpeech, resumeSpeech, watchVoices, voicesFor } from "../lib/narrator.js";
import { preloadCloudVoice } from "../lib/cloudVoice.js";
import { THEME_LIST, THEME_IDS } from "../lib/movieThemes.js";
import "../css/movie-player.css";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const speedLabel = (value) => (value === 1 ? "Normal" : `${value}×`);

// "auto" = a different theme every time a movie is made (never the same twice in a row)
function pickTheme(choice, avoid) {
  if (choice !== "auto") return choice;
  const others = THEME_IDS.filter((id) => id !== avoid);
  return others[Math.floor(Math.random() * others.length)];
}

// Icon paths (24x24, Material style)
const ICONS = {
  play: "M8 5v14l11-7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  replay: "M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z",
  prev: "M6 6h2v12H6zm3.5 6l8.5 6V6z",
  next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
  volume: "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z",
  mute: "M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z",
  cc: "M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z",
  gear: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
  fullscreen: "M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z",
  exitFullscreen: "M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={ICONS[name]} />
    </svg>
  );
}

const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

// script: from buildMoviePlan().script
// onLine(lineNumber | null): called when a scene starts, so the code panel can highlight the line
export default function MoviePlayer({ script, onLine }) {
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const playerRef = useRef(null);
  const seekRef = useRef(null);
  const menuWrapRef = useRef(null);
  const menuPanelRef = useRef(null);
  const engineRef = useRef(null);

  const token = useRef(0); // changes whenever the movie is paused or jumps, to cancel old work
  const playingRef = useRef(false);
  const heldRef = useRef(false); // paused in the middle of a scene: Play goes on from the same place
  const nextRef = useRef(null); // paused between two scenes: the scene that Play starts
  const endedRef = useRef(false);
  const indexRef = useRef(0);
  const scriptRef = useRef(script);
  const langRef = useRef("tanglish");
  const voiceRef = useRef(null);
  const voiceOnRef = useRef(true);
  const speedRef = useRef(1);
  const onLineRef = useRef(onLine);
  const menuRef = useRef(false);
  const voiceModeRef = useRef("off"); // "cloud" | "browser" | "off": ONE voice for the whole movie
  const voiceLoadingRef = useRef(false);
  const themeChoiceRef = useRef("auto");
  const lastThemeRef = useRef(null);
  const idleTimer = useRef(null);
  const clickTimer = useRef(null);
  const scrubbing = useRef(false);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [lang, setLang] = useState("tanglish");
  const [voiceOn, setVoiceOn] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [ccOn, setCcOn] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [idle, setIdle] = useState(false);
  const [run, setRun] = useState(null); // { i, id, ms }: the scene that is playing with voice (for the progress fill)
  const [hover, setHover] = useState(null); // scene under the mouse on the progress bar
  const [voices, setVoices] = useState([]);
  const [voiceInfo, setVoiceInfo] = useState({ owner: null, lang: null, status: "idle", done: 0, total: 0 });
  const [retryKey, setRetryKey] = useState(0);
  const [themeChoice, setThemeChoice] = useState("auto"); // "auto" or a theme id
  const [error, setError] = useState("");

  scriptRef.current = script;
  onLineRef.current = onLine;
  langRef.current = lang;
  voiceOnRef.current = voiceOn;
  speedRef.current = speed;
  endedRef.current = ended;
  menuRef.current = menuOpen;
  themeChoiceRef.current = themeChoice;
  voiceRef.current = voicesFor(lang === "english" ? "english" : "tanglish", voices)[0] || null;

  // One voice for the whole movie, in the chosen language (Tamil or English):
  //  - the natural cloud voice, loaded for EVERY scene before play is allowed.
  //  - If it cannot be loaded, the whole movie uses the device's voice for that language (never a mix).
  const voiceLang = lang === "english" ? "english" : "tanglish";
  const hasDeviceVoice = voicesFor(voiceLang, voices).length > 0;
  const needsCloud = Boolean(script) && voiceOn;
  const info = voiceInfo.owner === script && voiceInfo.lang === voiceLang ? voiceInfo : { status: "idle", done: 0, total: 0 };
  const voiceStatus = needsCloud ? (info.status === "idle" ? "loading" : info.status) : "idle";
  const voiceLoading = voiceStatus === "loading";

  let voiceMode = "off";
  if (voiceOn) {
    if (voiceStatus === "ready") voiceMode = "cloud";
    else if (voiceStatus === "fallback") voiceMode = hasDeviceVoice ? "browser" : "off";
  }

  voiceModeRef.current = voiceMode;
  voiceLoadingRef.current = voiceLoading;

  const canFullscreen = typeof document !== "undefined" && Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);

  // ---------- 3D set-up (once) ----------
  useEffect(() => {
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true });
    } catch {
      setError("3D could not start on this device. Please try Chrome or Edge with hardware acceleration on.");
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.matchMedia("(max-width: 900px)").matches ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    const engine = new MovieEngine({ renderer });
    engineRef.current = engine;

    const box = boxRef.current;
    const resize = () => engine.resize(box.clientWidth, box.clientHeight);
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    resize();

    let frame = 0;
    let last = performance.now();
    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      engine.tick(dt * speedRef.current);
      engine.render();
    };
    frame = requestAnimationFrame(loop);

    const stopWatching = watchVoices(setVoices);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stopWatching();
      clearTimeout(idleTimer.current);
      clearTimeout(clickTimer.current);
      token.current += 1;
      playingRef.current = false;
      cancelSpeech();
      engine.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  // ---------- fullscreen state (also changes when the person presses Esc) ----------
  useEffect(() => {
    const onChange = () => setFullscreen(fullscreenElement() === playerRef.current);
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  // ---------- close the settings menu when clicking elsewhere ----------
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (event) => {
      const inside = (ref) => ref.current && ref.current.contains(event.target);
      if (!inside(menuWrapRef) && !inside(menuPanelRef)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menuOpen]);

  // ---------- hide the control bar while the movie plays and the mouse is still ----------
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      if (playingRef.current && !menuRef.current) setIdle(true);
    }, 2500);
  }, []);

  useEffect(() => {
    if (playing) {
      wake();
    } else {
      clearTimeout(idleTimer.current);
      setIdle(false);
    }
  }, [playing, menuOpen, wake]);

  // ---------- load the voice of every scene ahead of time ----------
  useEffect(() => {
    if (!script || !voiceOn) {
      setVoiceInfo({ owner: script, lang: null, status: "idle", done: 0, total: 0 });
      return undefined;
    }

    let cancelled = false;
    const wanted = lang === "english" ? "english" : "tanglish";
    const texts = script.scenes.map((s) => (wanted === "english" ? s.text.en : s.text.tv));

    setVoiceInfo({ owner: script, lang: wanted, status: "loading", done: 0, total: texts.length });

    preloadCloudVoice(texts, {
      lang: wanted,
      isCancelled: () => cancelled,
      onProgress: (done, total) => {
        if (!cancelled) setVoiceInfo({ owner: script, lang: wanted, status: "loading", done, total });
      },
    }).then((result) => {
      if (cancelled) return;
      setVoiceInfo({ owner: script, lang: wanted, status: result.ok ? "ready" : "fallback", done: result.done, total: result.total });
    });

    return () => { cancelled = true; };
  }, [script, voiceOn, lang, retryKey]);

  // ---------- one scene ----------
  // A wait that stops while the movie is held (paused) and ends early when the scene is cancelled
  const holdSleep = (ms, mine) => new Promise((resolve) => {
    let left = ms;
    let last = performance.now();

    const timer = setInterval(() => {
      const now = performance.now();
      if (!heldRef.current) left -= now - last;
      last = now;

      if (left <= 0 || mine !== token.current) {
        clearInterval(timer);
        resolve();
      }
    }, 100);
  });

  const readingMs = (scene) => Math.max(2500, (langRef.current === "english" ? scene.text.en : scene.text.tg).length * 55) / speedRef.current;

  const runScene = useCallback(async (i, withVoice) => {
    const engine = engineRef.current;
    const scene = scriptRef.current && scriptRef.current.scenes[i];
    if (!engine || !scene) return false;

    const mine = ++token.current;
    cancelSpeech();
    indexRef.current = i;
    setIndex(i);
    setEnded(false);
    setRun(withVoice ? { i, id: mine, ms: readingMs(scene) } : null);
    if (onLineRef.current) onLineRef.current(scene.line ?? null);

    const jobs = [engine.go(i)];

    if (withVoice) {
      engine.setTalker(scene.who);
      jobs.push(
        (async () => {
          const mode = voiceModeRef.current;
          if (mode === "off") { await holdSleep(readingMs(scene), mine); return; }

          const english = langRef.current === "english";
          const text = english ? scene.text.en : scene.text.tv;
          // The natural voice is already paced well, so Normal speed plays it untouched (stretching
          // the sound is what makes it crackle). Only the device voice needs the small slow-down.
          const rate = mode === "cloud" ? speedRef.current : Math.min(1.3, 0.92 * speedRef.current);

          // "cloud": the saved natural voice only, never the browser voice in between scenes
          const spoken = await speak(
            text,
            mode === "cloud" ? { cloud: english ? "english" : "tanglish", rate, noFallback: true } : { voice: voiceRef.current, rate }
          );

          if (mine !== token.current) return;
          if (!spoken) await holdSleep(readingMs(scene), mine); // could not speak: keep the subtitles on screen
        })()
      );
    }

    await Promise.all(jobs);
    if (mine !== token.current) return false;

    engine.setTalker(null);
    return true;
  }, []);

  // Hard stop: forgets the scene that was playing (used before a jump, a new language, a new theme...)
  const pause = useCallback(() => {
    playingRef.current = false;
    heldRef.current = false;
    nextRef.current = null;
    setPlaying(false);
    token.current += 1;
    cancelSpeech();

    if (engineRef.current) {
      engineRef.current.setFrozen(false);
      engineRef.current.setTalker(null);
    }
  }, []);

  // Pause button: freezes the characters and the voice exactly where they are
  const holdPlayback = useCallback(() => {
    heldRef.current = true;
    playingRef.current = false;
    setPlaying(false);
    pauseSpeech();
    if (engineRef.current) engineRef.current.setFrozen(true);
  }, []);


  // ---------- a new script ----------
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !script) return;
    pause();
    const theme = pickTheme(themeChoiceRef.current, lastThemeRef.current);
    lastThemeRef.current = theme;
    engine.load(script, theme);
    indexRef.current = 0;
    setIndex(0);
    if (onLineRef.current) onLineRef.current(script.scenes[0].line ?? null);
    runScene(0, false);
  }, [script, pause, runScene]);

  // ---------- play / seek ----------
  // Plays scene "start", then the next scenes, until the end or until paused
  const startFrom = useCallback(async (start) => {
    const s = scriptRef.current;
    if (!s) return;

    const last = s.scenes.length - 1;
    let i = Math.max(0, Math.min(last, start));
    playingRef.current = true;
    heldRef.current = false;
    nextRef.current = null;
    setPlaying(true);

    while (playingRef.current) {
      const finished = await runScene(i, true);
      if (!finished) return;
      if (i >= last) {
        playingRef.current = false;
        setPlaying(false);
        setEnded(true);
        return;
      }
      i += 1;
    }

    // Paused exactly between two scenes: Play starts the next one
    if (heldRef.current) nextRef.current = i;
  }, [runScene]);

  // Play button after a pause: goes on from the same place
  const resumePlayback = useCallback(() => {
    if (nextRef.current !== null) {
      const next = nextRef.current;
      nextRef.current = null;
      heldRef.current = false;
      if (engineRef.current) engineRef.current.setFrozen(false);
      startFrom(next);
      return;
    }

    heldRef.current = false;
    playingRef.current = true;
    setPlaying(true);
    if (engineRef.current) engineRef.current.setFrozen(false);
    resumeSpeech();
  }, [startFrom]);

  const togglePlay = useCallback(() => {
    if (!scriptRef.current) return;
    if (playingRef.current) { holdPlayback(); return; }
    if (heldRef.current) { resumePlayback(); return; }
    if (voiceLoadingRef.current) return; // the voice of every scene is still loading
    startFrom(endedRef.current ? 0 : indexRef.current);
  }, [holdPlayback, resumePlayback, startFrom]);

  // Go to a scene. If the movie was playing, it keeps playing from there (like YouTube)
  const seekTo = useCallback((target) => {
    const s = scriptRef.current;
    if (!s) return;

    const i = Math.max(0, Math.min(s.scenes.length - 1, target));
    const wasPlaying = playingRef.current;
    pause();

    if (wasPlaying) {
      indexRef.current = i;
      startFrom(i);
    } else {
      runScene(i, false);
    }
  }, [pause, runScene, startFrom]);

  const toggleVoice = useCallback(() => {
    pause();
    setVoiceOn((v) => !v);
  }, [pause]);

  const toggleFullscreen = useCallback(() => {
    const el = playerRef.current;
    if (!el) return;

    try {
      if (fullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      } else {
        const request = el.requestFullscreen || el.webkitRequestFullscreen;
        const result = request ? request.call(el) : null;
        if (result && result.catch) result.catch(() => {});
      }
    } catch {
      // fullscreen not allowed here: nothing to do
    }
  }, []);

  // Change the theme of the movie that is already made (the same program, a new look)
  const chooseTheme = (choice) => {
    setThemeChoice(choice);
    const engine = engineRef.current;
    const current = scriptRef.current;
    if (!engine || !current) return;

    pause();
    const theme = pickTheme(choice, lastThemeRef.current);
    lastThemeRef.current = theme;
    engine.load(current, theme);
    runScene(Math.min(indexRef.current, current.scenes.length - 1), false);
  };

  const chooseLanguage = (next) => {
    pause();
    setLang(next);
  };

  // ---------- mouse on the stage: click = play / pause, double click = fullscreen ----------
  const onStageClick = () => {
    if (playerRef.current) playerRef.current.focus({ preventScroll: true });
    if (!script) return;

    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
      toggleFullscreen();
      return;
    }

    clickTimer.current = setTimeout(() => {
      clickTimer.current = null;
      togglePlay();
    }, 230);
  };

  // ---------- keyboard: space/k play, f fullscreen, c subtitles, arrows scene, m voice, t language ----------
  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const key = event.key.toLowerCase();

    if (key === "escape") {
      if (menuOpen) setMenuOpen(false);
      return;
    }

    // Space / Enter on a focused button must press that button, not toggle the movie
    const onButton = event.target.closest && event.target.closest("button");
    if (onButton && (key === " " || key === "enter")) return;

    const actions = {
      " ": togglePlay,
      k: togglePlay,
      f: toggleFullscreen,
      c: () => setCcOn((v) => !v),
      m: toggleVoice,
      t: () => chooseLanguage(langRef.current === "english" ? "tanglish" : "english"),
      arrowleft: () => seekTo(indexRef.current - 1),
      j: () => seekTo(indexRef.current - 1),
      arrowright: () => seekTo(indexRef.current + 1),
      l: () => seekTo(indexRef.current + 1),
    };

    const action = actions[key];
    if (!action) return;

    event.preventDefault();
    action();
    wake();
  };

  // ---------- progress bar: one piece per scene ----------
  const scenes = script ? script.scenes : [];
  const count = scenes.length;

  const sceneAt = (clientX) => {
    const rect = seekRef.current.getBoundingClientRect();
    const fraction = Math.min(0.9999, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.floor(fraction * count);
  };

  const onSeekDown = (event) => {
    if (!count) return;
    scrubbing.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHover(sceneAt(event.clientX));
  };

  const onSeekMove = (event) => {
    if (!count) return;
    setHover(sceneAt(event.clientX));
  };

  const onSeekUp = (event) => {
    if (!scrubbing.current) return;
    scrubbing.current = false;
    seekTo(sceneAt(event.clientX));
    if (event.pointerType !== "mouse") setHover(null);
  };

  const scene = scenes[index];
  const subtitle = scene ? (lang === "english" ? scene.text.en : scene.text.tg) : "";
  const tipPercent = hover === null || !count ? 0 : Math.min(94, Math.max(6, ((hover + 0.5) / count) * 100));

  const playTitle = playing ? "Pause (k)" : voiceLoading ? "Loading the voice…" : ended ? "Replay (k)" : "Play (k)";
  const barHidden = idle && playing;

  return (
    <div
      ref={playerRef}
      className={`mv-player mvp${fullscreen ? " is-fs" : ""}${barHidden ? " is-idle" : ""}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseMove={wake}
      onTouchStart={wake}
    >
      <div className="mv-stage" ref={boxRef}>
        <canvas ref={canvasRef} />
        {error && <div className="mv-error">{error}</div>}
        {!error && !script && <div className="mv-empty">Write a program, then press “Make movie”.</div>}

        {script && !error && <div className="mvp-click" onClick={onStageClick} />}

        {script && ccOn && subtitle && <div className="mv-sub">{subtitle}</div>}

        {script && !error && voiceLoading && (
          <div className="mvp-loading">
            <span className="mvp-spin" aria-hidden="true" />
            Loading voice {info.done}/{info.total || scenes.length}
          </div>
        )}

        {script && !error && !playing && !voiceLoading && (
          <div className="mvp-bigplay"><Icon name={ended ? "replay" : "play"} /></div>
        )}

        {script && !error && (
          <div className="mvp-bar">
            <div
              className="mvp-seek"
              ref={seekRef}
              role="slider"
              aria-label="Movie progress"
              aria-valuemin={1}
              aria-valuemax={count}
              aria-valuenow={index + 1}
              onPointerDown={onSeekDown}
              onPointerMove={onSeekMove}
              onPointerUp={onSeekUp}
              onPointerCancel={() => { scrubbing.current = false; setHover(null); }}
              onPointerLeave={() => { if (!scrubbing.current) setHover(null); }}
            >
              {scenes.map((_, k) => {
                const live = k === index && !ended && run && run.i === k;
                const full = k < index || (k === index && ended);

                return (
                  <div key={k} className={`mvp-seg${hover === k ? " hov" : ""}`}>
                    <span
                      key={live ? run.id : "idle"}
                      className={`mvp-fill${full ? " full" : ""}${live ? " live" : ""}`}
                      style={live ? { animationDuration: `${run.ms}ms`, animationPlayState: playing ? "running" : "paused" } : undefined}
                    />
                  </div>
                );
              })}
              {hover !== null && <div className="mvp-tip" style={{ left: `${tipPercent}%` }}>Scene {hover + 1}</div>}
            </div>

            <div className="mvp-row">
              <button type="button" className="mvp-ic" onClick={() => seekTo(index - 1)} disabled={index === 0} title="Previous scene (←)" aria-label="Previous scene">
                <Icon name="prev" />
              </button>
              <button type="button" className="mvp-ic" onClick={togglePlay} disabled={voiceLoading && !playing} title={playTitle} aria-label={playTitle}>
                <Icon name={playing ? "pause" : ended ? "replay" : "play"} />
              </button>
              <button type="button" className="mvp-ic" onClick={() => seekTo(index + 1)} disabled={index >= count - 1} title="Next scene (→)" aria-label="Next scene">
                <Icon name="next" />
              </button>
              <button type="button" className="mvp-ic" onClick={toggleVoice} title={voiceOn ? "Voice on (m)" : "Voice off (m)"} aria-label="Voice" aria-pressed={voiceOn}>
                <Icon name={voiceOn ? "volume" : "mute"} />
              </button>

              <span className="mvp-time">Scene {index + 1} / {count}</span>

              <span className="mvp-spacer" />

              <button
                type="button"
                className="mvp-lang"
                onClick={() => chooseLanguage(lang === "english" ? "tanglish" : "english")}
                title={lang === "english" ? "Language: English. Click for Tamil (t)" : "மொழி: தமிழ். Click for English (t)"}
                aria-label={lang === "english" ? "Language: English. Switch to Tamil" : "Language: Tamil. Switch to English"}
              >
                <span className={lang === "tanglish" ? "on" : ""}>தமிழ்</span>
                <span className={lang === "english" ? "on" : ""}>EN</span>
              </button>

              <button type="button" className={`mvp-ic${ccOn ? " on" : ""}`} onClick={() => setCcOn((v) => !v)} title={ccOn ? "Subtitles on (c)" : "Subtitles off (c)"} aria-label="Subtitles" aria-pressed={ccOn}>
                <Icon name="cc" />
              </button>

              <div className="mvp-menuwrap" ref={menuWrapRef}>
                <button type="button" className="mvp-ic" onClick={() => setMenuOpen((v) => !v)} title="Settings" aria-label="Settings" aria-haspopup="true" aria-expanded={menuOpen}>
                  <Icon name="gear" />
                </button>

              </div>

              {canFullscreen && (
                <button type="button" className="mvp-ic" onClick={toggleFullscreen} title={fullscreen ? "Exit full screen (f)" : "Full screen (f)"} aria-label="Full screen">
                  <Icon name={fullscreen ? "exitFullscreen" : "fullscreen"} />
                </button>
              )}
            </div>
          </div>
        )}

        {menuOpen && (
          <div className="mvp-menu" ref={menuPanelRef}>
            <h4>Speed</h4>
            <div className="mvp-chips">
              {SPEEDS.map((value) => (
                <button key={value} type="button" className={`mvp-chip${speed === value ? " on" : ""}`} onClick={() => setSpeed(value)}>
                  {speedLabel(value)}
                </button>
              ))}
            </div>

            <h4>Theme</h4>
            <div className="mvp-chips">
              <button type="button" className={`mvp-chip${themeChoice === "auto" ? " on" : ""}`} onClick={() => chooseTheme("auto")}>🎲 Surprise me</button>
              {THEME_LIST.map((t) => (
                <button key={t.id} type="button" className={`mvp-chip${themeChoice === t.id ? " on" : ""}`} onClick={() => chooseTheme(t.id)}>
                  {t.emoji} {t.label}
                </button>
              ))}
            </div>

            <h4>Language</h4>
            <div className="mvp-chips">
              <button type="button" className={`mvp-chip${lang === "tanglish" ? " on" : ""}`} onClick={() => chooseLanguage("tanglish")}>தமிழ் (Tanglish)</button>
              <button type="button" className={`mvp-chip${lang === "english" ? " on" : ""}`} onClick={() => chooseLanguage("english")}>English</button>
            </div>
          </div>
        )}
      </div>

      {voiceStatus === "fallback" && (
        <div className="mv-hint">
          {hasDeviceVoice
            ? `The natural voice could not be loaded, so your device’s ${lang === "english" ? "English" : "Tamil"} voice is used for the whole movie.`
            : lang === "english"
              ? "The natural voice could not be loaded and this device has no English voice, so the movie shows subtitles only."
              : "The natural voice could not be loaded and this device has no Tamil voice, so the movie shows subtitles only. Installing a Tamil voice (Microsoft Edge “Natural” voices are the clearest) fixes this."}{" "}
          <button type="button" className="mvp-link" onClick={() => setRetryKey((k) => k + 1)}>Try the natural voice again</button>
        </div>
      )}
    </div>
  );
}
