import React, { Suspense, useEffect, useMemo, useRef } from "react";
import { dashboardSlides } from "../data/dashboardSlides.js";
import useSlideshow from "../lib/useSlideshow.js";
import { getNavIcon } from "./NavIcons.jsx";
import DemoShell from "./demos/DemoShell.jsx";
import "../css/demos.css";

function DashboardDemoPoster({ slide }) {
  return <div className="dashboard-demo-poster" style={{ "--poster-color": slide.color }}>
    <div className="dashboard-demo-poster-icon">{getNavIcon(slide.page)}</div>
    <strong>{slide.title}</strong>
    <span>Demo unavailable right now</span>
  </div>;
}

function MissingDemo({ slide }) {
  useEffect(() => {
    console.error(`Dashboard demo missing: ${slide.id}`);
  }, [slide.id]);
  return <DashboardDemoPoster slide={slide} />;
}

class DemoErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
    this.logged = false;
  }

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error) {
    if (!this.logged) {
      this.logged = true;
      console.error(`Dashboard demo failed: ${this.props.slide.id}`, error);
    }
  }

  render() {
    return this.state.failed ? <DashboardDemoPoster slide={this.props.slide} /> : this.props.children;
  }
}

export default function DashboardSlider({ onNavigate }) {
  const durations = useMemo(() => dashboardSlides.map((item) => (item.duration || 10) * 1000), []);
  const { index, progress, paused, next, prev, goTo, pause, resume } = useSlideshow(dashboardSlides.length, { durations });
  useEffect(() => { resume("focus"); }, [index, resume]);
  const pointerStart = useRef(null);
  const slide = dashboardSlides[index];
  const Demo = slide.Demo;

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "ArrowLeft") { event.preventDefault(); prev(); }
      if (event.key === "ArrowRight") { event.preventDefault(); next(); }
    }
    const node = document.querySelector(".dashboard-slider");
    node?.addEventListener("keydown", onKeyDown);
    return () => node?.removeEventListener("keydown", onKeyDown);
  }, [next, prev]);

  return (
    <section className="dashboard-slider" tabIndex="0" role="region" aria-roledescription="carousel" aria-label="CodeToon features" onMouseEnter={() => pause("hover")} onMouseLeave={() => resume("hover")} onFocus={() => pause("focus")} onBlur={() => resume("focus")} onPointerCancel={() => { pointerStart.current=null; resume("touch"); }} onPointerDown={(event) => { pointerStart.current = event.clientX; pause("touch"); }} onPointerUp={(event) => { const start = pointerStart.current; pointerStart.current = null; resume("touch"); if (start === null) return; const delta = event.clientX - start; if (Math.abs(delta) > 50) (delta < 0 ? next : prev)(); }}>
      <div className="dashboard-slide" style={{ "--slide-color": slide.color }} key={slide.id}>
        <div className="dashboard-slide-copy">
          <span className="dashboard-slide-kicker">CodeToon feature</span>
          <h2 aria-live="polite">{slide.title}</h2>
          <p>{slide.tagline}</p>
          <ul>{slide.points.map((point) => <li key={point}>{point}</li>)}</ul>
          <button type="button" className="dashboard-open-button" onClick={() => onNavigate(slide.page)}>Open {slide.title}</button>
        </div>
        <div className="ds-frame-row"><button className="dashboard-arrow dashboard-prev" aria-label="Previous feature" onClick={prev}>←</button><div className="dashboard-demo-frame">
          {Demo ? (
            <DemoErrorBoundary key={slide.id} slide={slide}>
              <DemoShell slide={slide} paused={paused}><Suspense fallback={<div className="dashboard-demo-skeleton" aria-label="Loading demo"><i></i><i></i><span>Loading demo...</span></div>}>
                <Demo slide={slide} paused={paused} onNavigate={onNavigate} />
              </Suspense></DemoShell>
            </DemoErrorBoundary>
          ) : <MissingDemo slide={slide} />}
        </div><button className="dashboard-arrow dashboard-next" aria-label="Next feature" onClick={next}>→</button></div>
      </div>

      <div className="dashboard-slider-footer"><div className="dashboard-dots" role="tablist" aria-label="Choose feature">{dashboardSlides.map((item, itemIndex) => <button key={item.id} type="button" role="tab" aria-selected={itemIndex === index} aria-label={`Show ${item.title}`} className={itemIndex === index ? "active" : ""} onClick={() => goTo(itemIndex)}><span style={{ width: itemIndex === index ? `${progress * 100}%` : 0 }} /></button>)}</div><span>{index + 1} / {dashboardSlides.length}</span></div>
    </section>
  );
}
