import React,{useState} from "react";
import CourseArt from "./CourseArt";
import {api} from "./Auth";
import "./assessment.css";

const steps=[
 ["lesson","Quiz de passage","Débloque le cours suivant.",6],
 ["chapter","Évaluation de chapitre","Valide le chapitre après les cours.",9],
 ["annual","Moyenne finale","Valide l’année une fois le parcours terminé.",10]
];

export function Rules({levels,room,selectLevel,subjects,set,tab,view}){
 const [busy,wait]=useState(false),[status,msg]=useState("");
 const custom=tab==="Matières";
 async function save(e,subject){
  e.preventDefault();
  const fields=new FormData(e.currentTarget);
  const rules=Object.fromEntries(steps.slice(0,subject?2:3).map(([k])=>[k,fields.get(k)===""?null:Number(fields.get(k))]));
  wait(true);msg("");
  try{
   set(await api("admin",{action:subject?"subjectThresholds":"thresholds",id:room.id,subject:subject?.id,rules}));
   msg("Seuils enregistrés · "+room.name+(subject?" · "+subject.name:""));
  }catch(e){msg(e.message)}finally{wait(false)}
 }
 return <section className="assessment">
  <div className="assess-head"><div><p className="eyebrow">{custom?"RÉGLAGES PAR MATIÈRE":"PARCOURS DE L’ÉLÈVE"}</p>
   <h2>{custom?"Quiz et évaluations":"Les trois étapes de validation"}</h2></div>
   <label>Niveau<select value={room.id} disabled={busy} onChange={e=>{selectLevel(Number(e.target.value));msg("")}}>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label></div>
  {status&&<p role="status" className="assess-status">{status}</p>}
  {!custom?<form key={room.id} onSubmit={e=>save(e)}>
   <div className="step-grid">{steps.map(([k,title,detail,base],i)=><article key={k}>
    <span className="eyebrow">ÉTAPE 0{i+1}</span><h3>{title}</h3><p>{detail}</p>
    <label><input aria-label={title} name={k} type="number" min="0" max="20" step="any" required defaultValue={room.thresholds[k]}/> / 20</label>
    <small>Par défaut · {base}/20</small>
   </article>)}</div>
   <p>Une note égale au seuil suffit. Les nouveaux seuils de quiz s’appliquent aux prochaines tentatives. Les réglages personnalisés par matière restent prioritaires.</p>
   <div className="adminbar"><button type="button" className="text-link" onClick={()=>view("Matières")}>Personnaliser par matière →</button><button className="btn primary" disabled={busy}>Enregistrer les seuils</button></div>
  </form>:<>
   <p>Laissez un champ vide pour suivre le niveau. Les valeurs grisées indiquent les seuils de {room.name}.</p>
   <div className="subject-rules">{subjects.filter(s=>room.items.includes(s.id)).map(s=>{
    const own=room.overrides[s.id];
    return <form key={room.id+"-"+s.id+JSON.stringify(own)} onSubmit={e=>save(e,s)}>
     <div><CourseArt subject={s}/><h3>{s.name}</h3><small>{own?"Personnalisé":"Seuils du niveau"}</small></div>
     {steps.slice(0,2).map(([k,title])=><label key={k}>{title} / 20<input type="number" min="0" max="20" step="any" name={k} placeholder={String(room.thresholds[k])} defaultValue={own?.[k]??""}/></label>)}
     <button className="btn primary" disabled={busy}>Enregistrer</button>
    </form>
   })}</div>
  </>}
 </section>
}
