import {Bell} from "./Notices";
import React,{useState,useEffect} from "react";
import {api} from "./Auth";
import {assignment,studentSubjects} from "./curriculum";
import {Modal} from "./components";
import "./grades.css";
const label=id=>studentSubjects.find(s=>s.id===id)?.name||id;
export function useGrades(){
 const [rows,set]=useState(null),[error,warn]=useState("");
 useEffect(()=>{let live=true;
 async function load(){try{const r=await api("grades");if(live){set(r.rows);warn("")}}catch{if(live)warn("Impossible de charger les notes.")}}
 load();const timer=setInterval(load,30000);window.addEventListener("focus",load);
 return()=>{live=false;clearInterval(timer);window.removeEventListener("focus",load)}
 },[]);
 async function mark(id){try{await api("grades/read",{id});set(items=>items.map(r=>r.id===id?{...r,seen:1}:r))}catch{warn("Lecture non enregistrée.")}}
 return {rows,error,mark};
}
export function AccountTools({admin=false,name,onLogout,profile,notifications,notificationLabel,onOpenNotification,emptyMessage,role="Élève"}){
 const [failed,fail]=useState(false);
 return <div className="student-tools">
 <Bell canContact={role!=="Élève"} {...{admin,notifications,notificationLabel,onOpenNotification,emptyMessage}}/>
 <button className="tool-icon" aria-label="Se déconnecter" title="Se déconnecter" onClick={()=>onLogout().catch(()=>fail(true))}><svg viewBox="0 0 24 24"><path d="M9 4H4v16h5M9 12h12m-5-5 5 5-5 5"/></svg></button>
 <button className="account" id="account" aria-label="Mon espace" onClick={profile}><span className="avatar">{name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()}</span><span className="identity">{name}<small>{role}</small></span>⌄</button>
 {failed&&<span role="alert">Déconnexion impossible</span>}

 </div>
}
export function GradeAccountTools({grades,navigate,life,openAnnouncement,...props}){
 return <AccountTools {...props} notifications={{...grades,rows:[...life.rows,...(grades.rows??[])]}} emptyMessage="Aucune notification pour le moment."
  notificationLabel={row=>row.life?row.title:label(row.subject)+" · "+row.title} onOpenNotification={row=>{
   if(row.life){life.read(row);openAnnouncement(row);return}
   grades.mark(row.id);
   navigate("grades",row.id);
  }}/>;
}
export function PublishGrade(){
 const [sid,pick]=useState("");const [students,set]=useState([]),[status,msg]=useState(""),[busy,wait]=useState(false);
 useEffect(()=>{api("grade-students").then(r=>set(r.students)).catch(e=>msg(e.message))},[]);
 return <form className="aside-box accountform" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;wait(true);try{await api("grades",Object.fromEntries(new FormData(form)));form.reset();pick("");msg("Note publiée. L’élève a reçu une notification.")}catch(e){msg(e.message)}finally{wait(false)}}}><h2>Publier une note</h2>
 <label>Élève<select required name="student" value={sid} onChange={e=>pick(e.target.value)}><option value="">Choisir un élève</option>{students.map(s=><option key={s.id} value={s.id}>{s.name} · nº {s.id}</option>)}</select></label>
 <label>Matière<select name="subject">{studentSubjects.filter(x=>students.find(s=>String(s.id)===sid)?.subjects.includes(x.id)).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label>Évaluation<input required name="title" maxLength={100}/></label><label>Note sur 20<input type="number" name="score" min="0" max="20" step="0.01" required/></label><label>Conseil à l’élève<textarea name="feedback" maxLength={600}/></label><button className="btn primary" disabled={busy||!students.length}>Publier la note</button><div role="status">{status}</div></form>
}
