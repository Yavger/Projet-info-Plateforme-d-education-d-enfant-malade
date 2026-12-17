import MathText from "./MathText";
import React,{useState} from "react";
import {api} from "./Auth";
export default function Practice({subjectId,stepId}){
 const [count,setCount]=useState(5);
 const [data,set]=useState(null),[answers,answer]=useState({}),[done,finish]=useState(false);
 const [busy,wait]=useState(false),[message,msg]=useState(""),[shared,share]=useState(false);
 async function request(id){
  wait(true);msg("");
  try{
   const result=await api("practice",{subjectId,stepId,count,share:id});
   if(id){share(true);msg("Proposition transmise au professeur.")}
   else{set(result);answer({});finish(false);share(false)}
  }catch(e){msg(e.message)}finally{wait(false)}
 }
 return <details className="aside-box">
  <summary><strong>Entraînement IA · sans note au bulletin</strong></summary>
  <p>Révise le texte de ce cours. Seul le quiz publié par ton professeur valide l’étape.</p>
  <label>Nombre de questions <select value={count} disabled={busy} onChange={e=>setCount(Number(e.target.value))}>{Array.from({length:8},(_,i)=><option key={i} value={i+3}>{i+3}</option>)}</select></label>
  <button className="btn" disabled={busy} onClick={()=>request()}>{busy?"Un instant…":"Générer un entraînement"}</button>
  {data&&<form onSubmit={e=>{e.preventDefault();finish(true)}}>
   {data.quiz.map((q,i)=><fieldset key={data.id+i} disabled={done}><legend>{i+1}. <MathText>{q.question}</MathText></legend>
    {q.options.map((v,j)=><label key={j} style={{display:"block"}}><input type="radio" required name={"q"+i} onChange={()=>answer({...answers,[i]:j})}/><MathText>{v}</MathText></label>)}
    {done&&<b><MathText>{answers[i]===q.answer?"Bravo !":"Réponse : "+q.options[q.answer]}</MathText></b>}
   </fieldset>)}
   {done?<p>{data.quiz.filter((q,i)=>answers[i]===q.answer).length} / {data.quiz.length} bonnes réponses</p>:<button className="btn primary">Vérifier</button>}
   <button type="button" className="btn" disabled={busy||shared} onClick={()=>request(data.id)}>Proposer au professeur</button>
  </form>}
  <p role="status">{message}</p>
 </details>
}
