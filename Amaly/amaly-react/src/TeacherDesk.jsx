import React from "react";
import {SectionIcon} from "./StudentBanner";
import {BooksIcon} from "./Books";


const sections={
 courses:["Mes cours","Organisez les chapitres, les cours et les quiz de chaque matière.","#e9e0fb"],
 evaluations:["Évaluations","Créez un quiz de cours ou de chapitre et gérez les reprises.","#ffedb1"],
 classes:["Mes niveaux","Choisissez un niveau pour consulter la liste de ses élèves.","#cdeafa"],
 requests:["Demandes d’aide","Retrouvez les questions de vos élèves et répondez à chacun.","#ffdfce"],
 reports:["Bulletins","Réglez les coefficients des matières pour le bulletin de niveau.","#e9e0fb"],
 notes:["Saisir une note","Publiez un résultat et un conseil personnalisé pour un élève.","#ffedb1"]
};
export function Illustration({id}){
 if(id==="books")return <BooksIcon/>;
 if(["courses","evaluations","reports","notes"].includes(id))return <SectionIcon section={id==="reports"||id==="notes"?"grades":id}/>;
 return <svg viewBox="0 0 72 68" width="68" height="64" aria-hidden="true" stroke="#292634" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" fill="none">
 {id==="classes"?<g transform="rotate(-8 34 32)"><path fill="#ffeeae" d="M15 30v17q18 16 39 0V30"/><path fill="#af92f4" d="M3 26 34 11l32 15-32 15Z"/><path d="m34 26 26 9v16"/><circle cx="60" cy="53" r="4" fill="#ffda58"/></g>:
 <g><path d="M25 23h35q6 0 6 6v19q0 6-6 6h-4l2 9-14-9H25Z" fill="#aa91ef"/><path d="M12 10h33q7 0 7 7v21q0 6-7 6H26L12 54l2-10q-9 0-9-7V17q0-7 7-7Z" fill="#fff9e9"/><path d="M22 23a7 6 0 1 1 9 6q-3 1-3 4m0 4v.4"/></g>}
 <path fill="#ffdc63" d="m59 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/></svg>
}

export function TeacherBanner({page,navigate,ready,creating}){
 const [title,text,color]=sections[page];
 return <section className="desk-banner" style={{backgroundColor:color}}>
  <Illustration id={page}/><div><p className="eyebrow">ESPACE PROFESSEUR</p><h1>{title}</h1><p>{text}</p></div>
  {page==="evaluations"&&!creating&&<button className="btn primary" disabled={!ready} onClick={()=>navigate("evaluations",{createQuiz:true})}>＋ Créer un quiz</button>}
  {page==="reports"&&<button className="btn primary" onClick={()=>navigate("notes")}>＋ Saisir une note</button>}
  {page==="notes"&&<button className="btn" onClick={()=>navigate("reports")}>← Bulletins</button>}
 </section>
}
export function TeacherHome({user,directory,error,navigate,requests}){
 const rooms=directory?.classes??[],students=directory?.students??[],scopes=directory?.scopes??[];
 const subjectCount=new Set(scopes.map(r=>r.subject)).size;
 const unread=requests.rows?.filter(r=>!r.seen)??[];
 return <>
  <section className="hero desk-welcome">
   <div className="hero-copy"><p className="eyebrow">ESPACE PROFESSEUR</p>
    <h1>Bonjour, <span className="underline">{user.name}</span> !</h1>
    <p>{directory?rooms.length?rooms.length+" niveau"+(rooms.length>1?"x":"")+" · "+students.length+" élève"+(students.length>1?"s":"")+" · "+subjectCount+" matière"+(subjectCount>1?"s":""):"Vos niveaux apparaîtront après leur attribution.":"Chargement de votre espace…"}</p>
    <button className="btn primary" onClick={()=>navigate("courses")}>Mes cours <span aria-hidden="true">→</span></button>
   </div><img src="/illustrations/hero.svg" alt=""/>
  </section>
  {error&&<p role="alert">{error}</p>}
  <h2 className="desk-title">Accès rapides</h2>
  <div className="desk-links">{[["courses","Ajouter un cours","course"],["evaluations","Créer un quiz","quiz"],["notes","Saisir une note"],["books","Bibliothèque"]].map(([id,label,action])=>
    <button key={id} disabled={!!action&&!rooms.length} onClick={()=>navigate(id,action==="quiz"?{createQuiz:true}:{courseAction:action})}>
      <Illustration id={id}/><strong>{label}</strong><span aria-hidden="true">↗</span>
    </button>)}</div>
  <div className="desk-columns">
   <section className="desk-box"><div className="teacher-toolbar"><h2>Mes niveaux</h2><button className="text-link" onClick={()=>navigate("classes")}>Voir tout →</button></div>
    {rooms.slice(0,5).map(room=>{
      const n=students.filter(s=>s.classId===room.id).length;
      return <button className="desk-row" key={room.id} onClick={()=>navigate("classes",{classId:room.id})}>
       <Illustration id="classes"/><span><b>{room.name}</b><small>{room.subjectName}</small></span>
       <span>{n} élève{n>1?"s":""}</span>→</button>
    })}
    {directory&&!rooms.length&&<p>Aucun niveau attribué pour le moment.</p>}
    <button className="text-link" disabled={!rooms.length} onClick={()=>navigate("courses",{courseAction:"resource"})}>＋ Ajouter une ressource</button>
   </section>
   <section className="desk-box desk-inbox"><div className="teacher-toolbar"><h2>Demandes d’aide</h2><Illustration id="requests"/></div>
    {requests.error?<p role="alert">{requests.error}</p>:!requests.rows?<p>Chargement…</p>:unread.length?unread.slice(0,3).map(r=><button key={r.id} className="desk-row" onClick={()=>{requests.mark(r.id);navigate("requests",{id:r.id})}}><span><b>{r.studentName}</b><small>{r.subjectName}</small></span>↗</button>):<p>Aucune nouvelle demande pour le moment.</p>}
    <button className="text-link" onClick={()=>navigate("requests")}>Voir les demandes →</button>
   </section>
  </div>
 </>
}
export function LevelArt({room}){
 return <div className="level-art"><Illustration id="classes"/><span>{room.subjectName}</span></div>
}
