import React from "react";
import CharacterStage from "./CharacterStage.jsx";
import { Caption,useBeat } from "./DemoShell.jsx";

const lines=["apples = 5","apples = apples + 3","print(apples)"];
const words=["Put 5 apples in a box called apples.","Add 3 more. Now we have 8!","Show the answer: 8.","திரையில் 8 என்று காட்டு."];
export default function DemoExplainer(){
  const i=useBeat([0,2,4.5,7]);
  return <><section className="ds-card"><small>Python</small><pre>{lines.map((line,n)=><span className={n===Math.min(i,2)?"ds-lit":""} key={line}>{line}</span>)}</pre>
    <span className={i===3?"ds-chip ring":"ds-chip"}>EN | தமிழ்</span></section>
    <aside className="ds-bubble" lang={i===3?"ta":"en"}>{words[i]}</aside>
    <CharacterStage design={{body:"tall",color:"#9b72e8",accessory:"glasses",face:"cool"}} apples={i?8:5}/><Caption page="explainer" beat={i===0?0:i===3?2:1}/></>;
}
