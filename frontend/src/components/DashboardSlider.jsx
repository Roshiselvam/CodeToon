import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dashboardSlides, SLIDE_SECONDS } from "../data/dashboardSlides.js";
import useSlideshow from "../lib/useSlideshow.js";
import {
  clearRememberedQuality,
  getCachedRendererName,
  retryWebGL,
} from "../lib/demoQuality.js";
import { getNavIcon } from "./NavIcons.jsx";
import DemoShell from "./demos/DemoShell.jsx";
import "../css/demos.css";

function formatFallbackReason(failure) {
  if (!failure) return "error: unknown";
  if (failure.reason === "software") return "software";
  if (failure.reason === "no-webgl") return "no-webgl";
  if (failure.reason === "remembered-slow") return "remembered-slow";
  if (failure.reason === "animations-off") return "animations-off";
  if (failure.message) return `error: ${failure.message}`;
  return "error: unknown";
}

function DashboardDemoPoster({ slide, failure, onRetry }) {
  const reasonText = formatFallbackReason(failure);
  const loggedKey = useRef(null);
  const rendererName = failure?.rendererName || getCachedRendererName();

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const key = `${slide.id}:${reasonText}`;
    if (loggedKey.current === key) return;
    loggedKey.current = key;
    console.info(
      `[DashboardDemo] ${slide.id} fallback — reason: ${reasonText} | renderer: ${rendererName || "unavailable"}`
    );
  }, [slide.id, reasonText, rendererName]);

  const showRetry = Boolean(onRetry) && failure?.reason !== "animations-off" && failure?.reason !== "missing";

  return <div className="dashboard-demo-poster" style={{ "--poster-color": slide.color }}>
    <div className="dashboard-demo-poster-icon">{getNavIcon(slide.page)}</div>
    <strong>{slide.title}</strong>
    <span>Demo unavailable right now</span>
    {import.meta.env.DEV && <small className="dashboard-demo-poster-reason">reason: {reasonText}</small>}
    {showRetry && <button type="button" className="dashboard-demo-retry" onClick={onRetry}>Try again</button>}
  </div>;
}

function MissingDemo({ slide }) {
  return <DashboardDemoPoster slide={slide} failure={{ reason: "missing", message: "demo missing" }} />;
}

class DemoErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failure: null };
  }

  static getDerivedStateFromError(error) {
    return { failure: { reason: "error", message: error?.message || String(error) } };
  }

  componentDidCatch(error) {
    this.props.onFailure?.({ reason: "error", message: error?.message || String(error) });
  }

  render() {
    if (this.state.failure) {
      return <DashboardDemoPoster slide={this.props.slide} failure={this.state.failure} onRetry={this.props.onRetry} />;
    }
    return this.props.children;
  }
}

export default function DashboardSlider({ onNavigate }) {
  const durations = useMemo(() => dashboardSlides.map((item) => (item.duration ?? SLIDE_SECONDS) * 1000), []);
  const { index, progress, demoPaused, manualPaused, toggleManual, next, prev, goTo, pause, resume } = useSlideshow(dashboardSlides.length, { duration: SLIDE_SECONDS * 1000, durations });
  const sliderRef = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) resume("offscreen");
      else pause("offscreen");
    });
    observer.observe(sliderRef.current);
    return () => observer.disconnect();
  }, [pause, resume]);

  // Navigating can unmount the focused arrow without dispatching blur.
  useEffect(() => {
    if (!sliderRef.current.contains(document.activeElement)) resume("focus");
  }, [index, resume]);
  const pointerStart = useRef(null);
  const [failures, setFailures] = useState({});
  const [retryTokens, setRetryTokens] = useState({});
  const prevSlideId = useRef(dashboardSlides[index].id);
  const slide = dashboardSlides[index];
  const Demo = slide.Demo;
  const activeFailure = failures[slide.id] || null;
  const retryToken = retryTokens[slide.id] || 0;

  // Leaving a failed slide clears transient failures so coming back retries acquire().
  // "software", "no-webgl", and "animations-off" stay until the user clicks "Try again".
  useEffect(() => {
    const leavingId = prevSlideId.current;
    if (leavingId !== slide.id) {
      setFailures((prevMap) => {
        const entry = prevMap[leavingId];
        if (!entry || entry.reason === "software" || entry.reason === "no-webgl" || entry.reason === "animations-off") {
          return prevMap;
        }
        const nextMap = { ...prevMap };
        delete nextMap[leavingId];
        return nextMap;
      });
      prevSlideId.current = slide.id;
    }
  }, [slide.id]);

  const handleFailure = useCallback((slideId, info) => {
    setFailures((prevMap) => {
      const current = prevMap[slideId];
      if (current && current.reason === info.reason && current.message === info.message) return prevMap;
      return { ...prevMap, [slideId]: info };
    });
  }, []);

  const handleRetry = useCallback((slideId) => {
    clearRememberedQuality(slideId);
    retryWebGL();
    setFailures((prevMap) => {
      if (!(slideId in prevMap)) return prevMap;
      const nextMap = { ...prevMap };
      delete nextMap[slideId];
      return nextMap;
    });
    setRetryTokens((prevMap) => ({ ...prevMap, [slideId]: (prevMap[slideId] || 0) + 1 }));
  }, []);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "ArrowLeft") { event.preventDefault(); prev(); }
      if (event.key === "ArrowRight") { event.preventDefault(); next(); }
    }
    const node = sliderRef.current;
    node?.addEventListener("keydown", onKeyDown);
    return () => node?.removeEventListener("keydown", onKeyDown);
  }, [next, prev]);

  function endPointerHold() {
    pointerStart.current = null;
    resume("touch");
  }

  function handlePointerDown(event) {
    if (!event.isPrimary) return;
    pointerStart.current = event.clientX;
    if (event.pointerType !== "mouse") {
      event.target.setPointerCapture(event.pointerId);
      pause("touch");
    }
  }

  function handlePointerUp(event) {
    if (!event.isPrimary) return;
    const start = pointerStart.current;
    endPointerHold();
    if (start === null) return;
    const delta = event.clientX - start;
    if (Math.abs(delta) > 50) (delta < 0 ? next : prev)();
  }

  return (
    <section
      ref={sliderRef}
      className="dashboard-slider"
      tabIndex="0"
      role="region"
      aria-roledescription="carousel"
      aria-label="CodeToon features"
      onPointerEnter={event => { if (event.pointerType === "mouse") pause("hover"); }}
      onPointerLeave={() => resume("hover")}
      onFocus={() => pause("focus")}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) resume("focus"); }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={endPointerHold}
      onLostPointerCapture={endPointerHold}
    >
      <div className="dashboard-slide" style={{ "--slide-color": slide.color }} key={slide.id}>
        <div className="dashboard-slide-copy">
          <span className="dashboard-slide-kicker">CodeToon feature</span>
          <h2 aria-live="polite">{slide.title}</h2>
          <p>{slide.tagline}</p>
          <ul>{slide.points.map((point) => <li key={point}>{point}</li>)}</ul>
          <button type="button" className="dashboard-open-button" onClick={() => onNavigate(slide.page)}>Open {slide.title}</button>
        </div>
        <div className="ds-frame-row"><button className="dashboard-arrow dashboard-prev" aria-label="Previous feature" onClick={prev}>←</button><div className="dashboard-demo-frame">
          {!Demo ? (
            <MissingDemo slide={slide} />
          ) : activeFailure ? (
            <DashboardDemoPoster slide={slide} failure={activeFailure} onRetry={() => handleRetry(slide.id)} />
          ) : (
            <DemoErrorBoundary
              key={`${slide.id}:${retryToken}`}
              slide={slide}
              onFailure={(info) => handleFailure(slide.id, info)}
              onRetry={() => handleRetry(slide.id)}
            >
              <DemoShell slide={slide} paused={demoPaused} onRetry={() => handleRetry(slide.id)}><Suspense fallback={<div className="dashboard-demo-skeleton" aria-label="Loading demo"><i></i><i></i><span>Loading demo...</span></div>}>
                <Demo
                  slide={slide}
                  paused={demoPaused}
                  onNavigate={onNavigate}
                  onUnavailable={(info) => handleFailure(slide.id, info)}
                />
              </Suspense></DemoShell>
            </DemoErrorBoundary>
          )}
        </div><button className="dashboard-arrow dashboard-next" aria-label="Next feature" onClick={next}>→</button></div>
      </div>

      <button type="button" className="dashboard-demo-toggle" onClick={toggleManual}
        aria-label={manualPaused ? "Play demo animations" : "Pause demo animations"}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={manualPaused ? "M4 2v12l10-6z" : "M3 2h4v12H3zM9 2h4v12H9z"} />
        </svg>
      </button>
      <div className="dashboard-slider-footer"><div className="dashboard-dots" role="tablist" aria-label="Choose feature">{dashboardSlides.map((item, itemIndex) => <button key={item.id} type="button" role="tab" aria-selected={itemIndex === index} aria-label={`Show ${item.title}`} className={itemIndex === index ? "active" : ""} onClick={() => goTo(itemIndex)}><span style={{ width: itemIndex === index ? `${progress * 100}%` : 0 }} /></button>)}</div><span>{index + 1} / {dashboardSlides.length}</span></div>
    </section>
  );
}
