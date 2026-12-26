import React,{useRef} from "react";
import {extend,useFrame} from "@react-three/fiber";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import CharacterStage from "./CharacterStage.jsx";
import {Caption,useBeat} from "./DemoShell.jsx";

extend({RoundedBoxGeometry});
const values=[5,3,8,1,6];
function buildSteps(){
  const a=[...values],steps=[];
  for(let end=a.length-1;end>0;end--){
    for(let i=0;i<end;i++){
      const pair=a.slice(i,i+2),swap=pair[0]>pair[1];
      steps.push({order:[...a],pair,end,line:"Compare neighbours",swap});
      if(swap){
        [a[i],a[i+1]]=[a[i+1],a[i]];
        steps.push({order:[...a],pair,end,line:"Swap the pair",swap,moving:true});
      }
    }
    steps.push({order:[...a],end:end-1,line:"Mark the last bar sorted"});
  }
  steps.push({order:a,end:-1,line:"Done"});
  return steps;
}
const steps=buildSteps(),times=steps.map((_,i)=>6*i/(steps.length-1)).concat(6.5);
function Bar({value,step}){
  const ref=useRef(null), index=step.order.indexOf(value);
  const x=(index-2)*1.05-.7,h=value*.32;
  useFrame((_,dt)=>{ref.current.position.x+=(x-ref.current.position.x)*(1-Math.exp(-20*dt));});
  const color=index>step.end?"#3dd6a3":step.pair?.includes(value)?step.moving?"#ff5d72":"#ffd23f":"#55baff";
  return <mesh ref={ref} position-y={h/2} position-x={(values.indexOf(value)-2)*1.05-.7}>
    <roundedBoxGeometry args={[.74,h,.58,1,.07]}/><meshStandardMaterial color={color}/>
  </mesh>;
}
export default function DemoAlgo(){
  const beat=useBeat(times),step=steps[Math.min(beat,steps.length-1)];
  const done=step.end===-1;
  return <><div className="ds-strip">{step.pair?step.pair.join(" > ")+" ?  "+(step.swap?"Yes → swap":"No → keep order"):step.order.join("   ")}</div>
    <CharacterStage mood={beat===steps.length-1?"cheer":done?"happy":"think"}>
      <mesh position={[0,-.12,0]}><boxGeometry args={[9,.22,1.8]}/><meshStandardMaterial color="#1c6176"/></mesh>
      {values.map(v=><Bar key={v} value={v} step={step}/>)}
    </CharacterStage>
    <code className="ds-pseudo">{step.line}</code><Caption page="algo" beat={done?2:step.moving?1:0}/></>;
}
