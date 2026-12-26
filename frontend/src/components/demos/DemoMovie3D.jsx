import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { MovieEngine } from "../../lib/movieEngine.js";
import { MOVIE_SAMPLES } from "../../lib/movieSamples.js";
import { buildMoviePlan } from "../../lib/moviePlan.js";
import { traceSimple } from "../../lib/miniTracer.js";
import { THEME_IDS } from "../../lib/movieThemes.js";

import {Caption,useDraw,useRuntime} from "./DemoShell.jsx";
let visit = 0;
const SAMPLE_INDEXES = [0, 1, 2];

export default function DemoMovie3D({onNavigate}){
  const canvas=useRef(null),engine=useRef(null), busy=useRef(false), current=useRef(-1);
  const {light}=useRuntime();
  const [sampleId]=useState(()=>visit++);
  const sample=MOVIE_SAMPLES.python[SAMPLE_INDEXES[sampleId%3]];
  const script=useMemo(()=>{
    const trace=traceSimple("python",sample.code);
    return buildMoviePlan(trace.timeline,{language:"python",code:sample.code}).script;
  },[sample]);
  const [index,setIndex]=useState(0);
  useEffect(()=>{
    const renderer=new THREE.WebGLRenderer({canvas:canvas.current,alpha:true,antialias:!light,powerPreference:"low-power"});
    let movie;
    try{
      movie=new MovieEngine({renderer});
      movie.load(script,THEME_IDS[sampleId%THEME_IDS.length]);
      movie.resize(480,330);
      renderer.setPixelRatio(light?1:Math.min(devicePixelRatio,1.25));
      renderer.shadowMap.enabled=false;
      movie.scene.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
      engine.current=movie;current.current=-1;busy.current=false;
    }catch(error){movie?.dispose();renderer.dispose();renderer.forceContextLoss();throw error;}
    return ()=>{engine.current=null;movie.dispose();renderer.dispose();renderer.forceContextLoss();};
  },[light,sampleId,script]);
  useDraw((dt,t)=>{
    const movie=engine.current;if(!movie)return;
    const next=Math.min(Math.floor(t/3.5),script.scenes.length-1,3);
    if(!busy.current && next!==current.current){
      current.current=next;busy.current=true;setIndex(next);
      movie.setTalker(script.scenes[next].who);
      movie.go(next).finally(()=>{if(engine.current===movie)busy.current=false;});
    }
    movie.tick(dt);movie.render();
  });
  const scene=script.scenes[index];
  return <><section className="ds-script"><small>3D MOVIE · Muted</small><pre>{sample.code.split("\n").map((line,i)=><span key={i} className={scene.line===i+1?"ds-lit":""}>{line}</span>)}</pre></section>
    <canvas ref={canvas} className="ds-movie"/><button className="ds-watch" onClick={()=>onNavigate("movie")}>Watch the full movie</button>
    <Caption beat={index}>{scene.text?.en}</Caption></>;
}
