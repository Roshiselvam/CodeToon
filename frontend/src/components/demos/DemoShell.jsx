import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getNavIcon } from "../NavIcons.jsx";

import { createDemoClock } from "../../lib/useDemoClock.js";
import { SLIDE_SECONDS } from "../../data/dashboardSlides.js";
import {
  MIN_QUALITY_FRAMES,
  getCachedRendererName,
  readRememberedQuality,
  writeRememberedQuality,
} from "../../lib/demoQuality.js";

let meterEnabled = false;
const Runtime = createContext(null);
export const useRuntime = () => useContext(Runtime);
export function useDraw(draw) {
  const runtime = useRuntime();
  const latest = useRef(draw);
  useLayoutEffect(() => { latest.current = draw; });
  useEffect(() => {
    const callback = (dt, time) => latest.current(dt, time);
    runtime.frames.add(callback);
    callback(0, runtime.time);
    return () => runtime.frames.delete(callback);
  }, [runtime]);
}

export function useBeat(times) {
  const [beat, setBeat] = useState(0);
  const last = useRef(0);
  useDraw((_, time) => {
    const index = times.findLastIndex(start => start <= time);
    if (index !== last.current) { last.current = index; setBeat(index); }
  });
  return beat;
}
const captions = {
 editor: ["Type your code","Press Run","See the output"],
 explainer: ["Read the code","Get a simple explanation","Switch language"],
 learn: ["Read a simple lesson","Take the quick test","Go to the next lesson"],
 algo: ["Compare two numbers","Swap if needed","Everything is sorted"],
 movie: ["Read the code","Watch the characters","Follow the story"]
};
export function Caption({page, beat, children}) {
  return <footer className="ds-caption"><b>{beat+1}</b>{children || captions[page][beat]}</footer>;
}
export default function DemoShell({slide, paused, onRetry, children}) {
  const box = useRef(null), stage = useRef(null), meter = useRef(null), loggedReason = useRef(null);
  const [visible,setVisible] = useState(false), [ready,setReady] = useState(false);
  const [show,setShow] = useState(meterEnabled);
  const [quality,setQuality] = useState(() => readRememberedQuality(slide.id));
  const slideSeconds = slide.duration ?? SLIDE_SECONDS;
  const storyboardSeconds = slide.page === "movie" ? slideSeconds : 10;
  const speed = storyboardSeconds / slideSeconds;
  const runtime = useMemo(()=>({frames:new Set(), clock:createDemoClock(storyboardSeconds, { speed }), time:0, light:quality==="light" || quality==="testedLight"}),[quality,speed,storyboardSeconds]);
  const animationsOff = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rememberedSlow = quality === "poster";
  const poster = rememberedSlow || animationsOff;
  const posterReason = animationsOff ? "animations-off" : rememberedSlow ? "remembered-slow" : null;
  useEffect(()=>{
    if (!import.meta.env.DEV || !posterReason) return;
    const key = `${slide.id}:${posterReason}`;
    if (loggedReason.current === key) return;
    loggedReason.current = key;
    console.info(`[DashboardDemo] ${slide.id} fallback — reason: ${posterReason} | renderer: ${getCachedRendererName() || "unavailable"}`);
  },[posterReason,slide.id]);
  useLayoutEffect(()=>{
    const el=box.current;
    const resize=()=>stage.current.style.setProperty("--scale", Math.min(el.clientWidth/800,el.clientHeight/450));
    resize();
    const ro=new ResizeObserver(resize); ro.observe(el);
    const io=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting)); io.observe(el);
    return ()=>{ro.disconnect();io.disconnect();};
  },[]);
  useEffect(()=>{
    if (!visible || ready) return;
    const timer=setTimeout(()=>setReady(true),500);
    return ()=>clearTimeout(timer);
  },[visible,ready]);
  useEffect(()=>{
    if (!import.meta.env.DEV) return;
    const toggle=e=>{if(e.shiftKey && e.code==="KeyF" && !e.repeat){meterEnabled=!meterEnabled;setShow(meterEnabled);}};
    window.addEventListener("keydown",toggle);
    return ()=>window.removeEventListener("keydown",toggle);
  },[]);
  useEffect(()=>{
    if (!ready || !visible || paused || poster) return;
    let testQuality=quality==="auto" || quality==="light";
    let id, last, rendered, nextFrame, sum=0, samples=0, draws=0;
    const period=1000/(runtime.light?20:30);
    function frame(now) {
      if(document.hidden)return;
      if(last!==undefined){sum+=now-last;samples++;}
      last=now;
      if(rendered===undefined || now>=nextFrame-.5){
        const dt=rendered===undefined?0:Math.min((now-rendered)/1000,.12);
        runtime.time=runtime.clock.tick(dt);
        for(const draw of runtime.frames) draw(dt,runtime.time);
        nextFrame=rendered===undefined?now+period:Math.max(now,nextFrame+period);
        rendered=now;draws++;
      }
      if(sum>=2000){
        const ms=sum/samples;
        if(meter.current)meter.current.textContent=Math.round(draws*1000/sum)+" fps · "+ms.toFixed(1)+" ms/frame";
        if(testQuality && samples>=MIN_QUALITY_FRAMES){
          testQuality=false;
          const level=runtime.light?(ms>40?"poster":"testedLight"):(ms>28?"light":"normal");
          writeRememberedQuality(slide.id,level,{frames:samples,fromInitError:false});
          // A successful test leaves the running canvas and timeline intact.
          if(level==="light" || level==="poster"){setQuality(level);return;}
        }
        if(!testQuality) draws=sum=samples=0;
      }
      id=requestAnimationFrame(frame);
    }
    function restart(){cancelAnimationFrame(id);last=rendered=undefined;if(!document.hidden)id=requestAnimationFrame(frame);}
    restart();document.addEventListener("visibilitychange",restart);
    return ()=>{cancelAnimationFrame(id);document.removeEventListener("visibilitychange",restart);};
  },[ready,visible,paused,poster,runtime,slide,quality]);
  return <div ref={box} className="ds-box"><div className="ds-stage" ref={stage} data-page={slide.page} data-running={ready&&visible&&!paused&&!poster}>
    {poster?<div className="ds-poster">{getNavIcon(slide.page)}<h3>{slide.title}</h3><ol>{captions[slide.page].map(c=><li key={c}>{c}</li>)}</ol>{import.meta.env.DEV&&<small className="dashboard-demo-poster-reason">reason: {posterReason}</small>}{rememberedSlow&&onRetry&&<button type="button" className="dashboard-demo-retry" onClick={onRetry}>Try again</button>}</div>
    :!ready?<div className="ds-eyes" aria-label="Loading preview">◉ ◉</div>:<Runtime.Provider key={quality} value={runtime}>{children}</Runtime.Provider>}
    {show&&<output ref={meter} className="ds-meter">FPS · paused or sampling</output>}
  </div></div>;
}
