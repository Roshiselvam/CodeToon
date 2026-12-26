import React from "react";
import CharacterStage from "./CharacterStage.jsx";
import { Caption,useBeat,useDraw } from "./DemoShell.jsx";

const times=[0,.65,1.3,2,3,3.6,4,5];
const lines=['name = "Aakash"','greeting = "Hello, "','message = greeting + name','print(message)'];
export default function DemoCodeEditor(){
  const i=useBeat(times);
  const code=React.useRef(null);
  const source=lines.join("\n");
  useDraw((_,time)=>{
    const text=source.slice(0,Math.ceil(source.length*Math.min(time/2.8,1)));
    if(code.current && code.current.textContent!==text) code.current.textContent=text;
  });
  return <><section className="ds-card"><small>Python</small><pre ref={code}/>
    <span className={"ds-action "+(i===4?"ring":i===5?"press":"")}>▶ Run</span>
    {i>=6&&<samp>Hello, Aakash</samp>}</section>
    <CharacterStage design={{body:"round",color:"#ffb02e",accessory:"cap",face:"happy"}} mood={i===6?"cheer":i>=7?"happy":"think"}/><Caption page="editor" beat={i<4?0:i<6?1:2}/></>;
}
