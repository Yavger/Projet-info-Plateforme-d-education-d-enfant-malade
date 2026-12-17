import React,{useState,useEffect} from "react";
import {api} from "./Auth";
import "./reports.css";

import Summary from "./Bulletin";
export {Summary};

export default function Reports({admin}){
 const [data,set]=useState(null),[message,msg]=useState(""),[busy,wait]=useState(false);
 async function load(level,student=0,rules){
  wait(true);msg("");
  try{set(await api("reports",{level,student,rules}));if(rules)msg("Grille enregistrée.")}
  catch(e){msg(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[]);
 if(!data?.levels.length)return <p>{message||(busy?"Chargement…":"Aucune matière attribuée.")}</p>;
 const {level,levels,student,rows,report}=data;
 const current=levels.find(l=>l.level===level);
 function save(e){
  e.preventDefault();const form=new FormData(e.currentTarget);
  const number=k=>form.get(k)===""?null:Number(form.get(k));
  load(level,student,rows.map(({id})=>({id,weight:number("w"+id),minimum:number("m"+id)})));
 }
 if(admin)return <section className="assessment">
  <div className="assess-head"><div><p className="eyebrow">SUIVI SCOLAIRE</p><h2>Bulletin individuel</h2></div>
   <label>Niveau<select disabled={busy} value={level} onChange={e=>load(+e.target.value)}>{levels.map(l=><option key={l.id} value={l.level}>{l.name}</option>)}</select></label>
   <label>Élève<select disabled={busy} value={student} onChange={e=>load(level,+e.target.value)}><option value={0}>Choisir un élève</option>{current.students.map(s=><option value={s.id} key={s.id}>{s.name} · #{s.id}</option>)}</select></label>
  </div>
  {report?<Summary report={report} studentName={current.students.find(s=>s.id===student)?.name}/>:current.students.length?<div className="class-grid">{current.students.map(s=><button key={s.id} className="btn" disabled={busy} onClick={()=>load(level,s.id)}>{s.name} · Voir le bulletin ↗</button>)}</div>:<p>Aucun élève inscrit dans ce niveau.</p>}
  <details key={level+"-"+student}><summary>{student?"Barème individuel":"Barème du niveau"}</summary>
   <p>Seuls les quiz de chapitre validés comptent dans la moyenne. Une moyenne finale de matière sous le seuil avertit le professeur. Un coefficient de zéro exclut la matière de la moyenne. Un champ vide reprend {student?"le barème du niveau":"les valeurs par défaut"}.</p>
   <form onSubmit={save}>{rows.map(r=><div className="rule-row" key={r.id}><strong>{r.name}</strong>
    <label>Coefficient<input type="number" min="0" max="1000" step="any" name={"w"+r.id} defaultValue={r.own.weight??""} placeholder={String(student?r.base.weight:1)}/></label>
    <label>Seuil de matière / 20<input type="number" min="0" max="20" step="any" name={"m"+r.id} defaultValue={r.own.minimum??""} placeholder={String(student?r.base.minimum:10)}/></label>
   </div>)}<button className="btn primary" disabled={busy}>Enregistrer le barème</button></form>
  </details><p role="status">{message}</p>
 </section>
 return <section className="aside-box report-editor">
  <h2>Barème des matières</h2>
  <p>Le bulletin utilise la moyenne des quiz de chapitre validés. Les quiz de cours servent à débloquer la suite du parcours.</p>
  <div className="teacher-toolbar">
   <label>Niveau <select disabled={busy} value={level} onChange={e=>load(+e.target.value)}>{levels.map(l=><option key={l.level} value={l.level}>{l.name}</option>)}</select></label>
   <label>Appliquer à <select disabled={busy} value={student} onChange={e=>load(level,+e.target.value)}><option value={0}>Tout le niveau</option>
    {current.students.map(s=><option key={s.id} value={s.id}>{s.name} · #{s.id}</option>)}</select></label>
  </div>
  <p>{student?"Dérogation individuelle · Effacez une valeur pour reprendre celle du niveau.":"Valeurs par défaut · Coefficient 1 et seuil 10/20."} Un coefficient nul exclut la matière. Une moyenne finale de matière sous le seuil avertit le professeur.</p>
  <form key={level+"-"+student} onSubmit={save}>
   {rows.map(r=><div className="rule-row" key={r.id}><strong>{r.name}</strong>
    <label>Coefficient<input type="number" min="0" max="1000" step="any" name={"w"+r.id} defaultValue={r.own.weight??""} placeholder={String(student?r.base.weight:1)}/></label>
    <label>Seuil de matière / 20<input type="number" min="0" max="20" step="any" name={"m"+r.id} defaultValue={r.own.minimum??""} placeholder={String(student?r.base.minimum:10)}/></label>
   </div>)}
   <button className="btn primary" disabled={busy}>Enregistrer {student?"la dérogation":"le barème"}</button>
  </form>
  <p role="status">{message}</p>
  {!admin&&student===0&&<Batch key={level} level={level} current={current}/>}
 </section>
}
function Batch({level,current}){
 const [subject,choose]=useState(current.subjects[0].id);
 const [draft,set]=useState(null),[message,msg]=useState(""),[busy,wait]=useState(false);
 useEffect(()=>{
  let live=true;
  set(null);msg("");
  api("grade-batch",{level,subject,action:"load"}).then(d=>{if(live)set(d)}).catch(e=>{if(live)msg(e.message)});
  return ()=>{live=false};
 },[level,subject]);
 async function submit(e){
  e.preventDefault();
  const fields=new FormData(e.currentTarget),action=e.nativeEvent.submitter?.value||"save";
  const entries=current.students.filter(s=>fields.get("s"+s.id)!=="").map(s=>({
    student:s.id,score:Number(fields.get("s"+s.id)),feedback:fields.get("f"+s.id)
  }));
  if(!entries.length)return msg("Saisissez au moins une note.");
  if(action==="publish"&&!window.confirm("Publier "+entries.length+" note(s) dans la rubrique Notes, hors bulletin ?"))return;
  wait(true);
  try{
   await api("grade-batch",{level,subject,action,title:fields.get("title"),entries});
   if(action==="publish")set({published:Date.now()});
   msg(action==="publish"?"Notes publiées.":"Brouillon enregistré.");
  }catch(e){msg(e.message)}finally{wait(false)}
 }
 return <details><summary><b>Notes hors bulletin · {current.name}</b></summary>
  <label>Matière<select disabled={busy} value={subject} onChange={e=>choose(e.target.value)}>{current.subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
  {!current.students.length?<p>Aucun élève inscrit.</p>:draft&&<form className="accountform" key={subject+draft.published} onSubmit={submit}>
   <label>Évaluation<input name="title" required maxLength={100} defaultValue={draft.title}/></label>
   <p>Les notes laissées vides ne seront pas publiées.</p>
   {current.students.map(s=>{
    const row=draft.entries?.find(e=>e.student===s.id);
    return <div className="rule-row" key={s.id}><b>{s.name}</b>
     <label>Note / 20<input name={"s"+s.id} type="number" min="0" max="20" step=".01" defaultValue={row?.score}/></label>
     <label>Conseil<input name={"f"+s.id} maxLength={600} defaultValue={row?.feedback}/></label>
    </div>
   })}
   <button className="btn" value="save" disabled={busy}>Enregistrer le brouillon</button>
   <button className="btn primary" value="publish" disabled={busy}>Publier les notes</button>
  </form>}
  <p role="status">{message}</p>
 </details>
}
