import React from "react";
import { Canvas, useThree } from "@react-three/fiber";
import ClayCharacter from "../../three/ClayCharacter.jsx";
import ApplePile from "../../three/ApplePile.jsx";
import { useDraw, useRuntime } from "./DemoShell.jsx";

function Driver(){
  const advance=useThree(s=>s.advance);
  const scene=useThree(s=>s.scene);
  React.useLayoutEffect(()=>{scene.traverse(object=>{object.castShadow=false;object.receiveShadow=false;});});
  const clock=React.useRef(0);
  useDraw(dt=>{clock.current+=dt;advance(clock.current,false);});
  return null;
}
export default function CharacterStage({mood="think", apples, children, design}){
  const {light}=useRuntime();
  const wide=Boolean(children);
  return <div className={wide?"ds-wide":"ds-character"}><Canvas resize={{offsetSize:true}} orthographic frameloop="never" shadows={false}
    dpr={light?1:Math.min(devicePixelRatio,1.25)} gl={{alpha:true,antialias:!light,powerPreference:"low-power"}}
    camera={{position:[0,1.8,8],zoom:wide?76:90,near:.1,far:40}}
    onCreated={({camera,gl})=>{camera.lookAt(0,1,0);gl.setClearColor(0,0);}}>
    <hemisphereLight args={["#fff6ef","#baa2db",1.8]}/><directionalLight position={[3,6,5]} intensity={2}/>
    {children}
    <ClayCharacter position={[wide?3.6:0,0,0]} design={design || {body:"bean",color:"#3dd6a3",face:"happy",accessory:"cap"}} mood={mood}/>
    {apples!==undefined&&<ApplePile count={apples} position={[-.62,0,1]}/>}
    <Driver/>
  </Canvas></div>;
}
