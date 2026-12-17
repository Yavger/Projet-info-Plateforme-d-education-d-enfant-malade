import React,{lazy,Suspense} from "react";
import {mathParts} from "./mathParts";
import "./math.css";

const Formula=lazy(()=>import("./Formula"));
export default function MathText({children,preview=false}){
 if(typeof children!=="string")return children;
 const parts=mathParts(children);
 if(preview&&!parts.some(p=>p.tex)&&parts.join("")===children)return null;
 const result=parts.map((p,i)=>typeof p==="string"?p:
  <Suspense key={i} fallback={p.tex}><Formula {...p}/></Suspense>);
 return preview?<span className="formula-preview"><b>Aperçu</b> {result}</span>:result;
}
