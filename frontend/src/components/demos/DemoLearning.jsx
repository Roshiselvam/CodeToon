import React from "react";
import CharacterStage from "./CharacterStage.jsx";
import { Caption,useBeat } from "./DemoShell.jsx";

export default function DemoLearning(){
  const i=useBeat([0,2.5,3.4,3.85,4.35,5,6.5,7,7.45]);
  return <><section className="ds-card" key={i===0?"lesson":i===8?"next":"quiz"}>
    <small>Python · {i===0||i===8?"Lesson":"Quick test"}</small>
    {i===0?<><h3>Variables</h3><p>A variable is a labelled box that holds a value.</p><pre>score = 5</pre></>
    :i===8?<><h3>Data Types</h3><p>A value can be a number or text.</p></>
    :<><h3>What value does score hold?</h3><div className="ds-options">{["0","5","score","None"].map(v=><span key={v} className={v==="5"&&i>=2?(i===2?"ring":"correct"):""}>{v}{v==="5"&&i>=3?" ✓":""}</span>)}</div>
    {i>=5&&<><div className="ds-progress"><i/></div><span className={"ds-action "+(i===6?"ring":i===7?"press":"")}>Next lesson →</span></>}</>}</section>
    <CharacterStage mood={i===3?"cheer":i>3?"happy":"think"}/><Caption page="learn" beat={i===0?0:i<6?1:2}/></>;
}
