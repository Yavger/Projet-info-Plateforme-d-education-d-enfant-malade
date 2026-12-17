import MathText from "./MathText";
import React,{useState,useEffect} from "react";
import {api} from "./Auth";
import {Modal} from "./components";
import "./notices.css";
const roles={teacher:"Professeur",student:"Élève",parent:"Parent",admin:"Administration"};
const date=t=>new Date(t).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"});
export function Announcements({users,levels}){
 const [open,toggle]=useState(false),[history,set]=useState([]),[status,msg]=useState("");
 useEffect(()=>{api("notices",{action:"history"}).then(r=>set(r.rows)).catch(e=>msg(e.message))},[]);
 return <section className="notice-board">
  <div className="board-top">
   <svg viewBox="0 0 100 92" width="94" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <g transform="rotate(-15 50 46)"><path fill="#99dfc6" d="M21 53h15l5 28H27Z"/><path fill="#fffaf0" d="M30 32 74 13v61L30 55Z"/><rect x="10" y="31" width="24" height="25" rx="6" fill="#ac8bef"/><rect x="69" y="10" width="8" height="68" rx="4" fill="#ac8bef"/><path d="M85 44h10m-12-12 8-5m-8 28 8 6"/></g>
    <path fill="#fff" d="m19 6 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>
   </svg>
   <div><h2>Annonces</h2><p>Écrivez à une famille, à un niveau ou à toute l’école.</p></div>
   <button className="btn primary" onClick={()=>{msg("");toggle(true)}}>＋ Nouvelle annonce</button>
  </div>
  {status&&<p role="status">{status}</p>}
  {history.length>0&&<div className="past"><h3>Derniers envois</h3>{history.map(n=><details key={n.id}><summary><MathText>{n.title}</MathText> <small>{date(n.created)} · {n.opened}/{n.total} lectures</small></summary><p><MathText>{n.content}</MathText></p></details>)}</div>}
  {open&&<Compose {...{users,levels}} close={()=>toggle(false)} sent={(rows,n)=>{set(rows);toggle(false);msg("Annonce envoyée à "+n+" destinataire"+(n>1?"s":"")+".")}}/>}
 </section>
}
function Compose({users,levels,close,sent}){
 const [room,choose]=useState(""),[role,filter]=useState(""),[q,search]=useState(""),[ids,select]=useState([]),[busy,wait]=useState(false),[error,warn]=useState("");
 const people=users.filter(u=>["student","teacher","parent"].includes(u.role));
 const children=new Set(people.filter(u=>u.role==="student"&&u.classId===Number(room)).map(u=>u.id));
 const visible=people.filter(u=>(!role||role===u.role)&&(!room||children.has(u.id)||(u.children||[u.child]).some(id=>children.has(id))||u.teachingAssignments?.some(a=>a.classes.includes(Number(room))))&&
 (u.name+" "+u.email).toLowerCase().includes(q.trim().toLowerCase()));
 function change(key,value){key(value);select([])}
 async function publish(e){
  e.preventDefault();wait(true);warn("");
  try{const r=await api("notices",{action:"publish",ids,...Object.fromEntries(new FormData(e.currentTarget))});sent(r.rows,ids.length)}
  catch(e){warn(e.message);wait(false)}
 }
 return <Modal id="compose" onClose={()=>!busy&&close()}><h2 id="compose-title">Nouvelle annonce</h2>
  <form className="notice-form" onSubmit={publish}>
   <label>Titre<input name="title" required maxLength={100} placeholder="Ex. Rencontre avec les familles"/></label>
   <label>Message<textarea name="content" required maxLength={3000} rows="4" placeholder="Écrivez votre annonce…"/></label>
   <fieldset disabled={busy}><legend>Destinataires · {ids.length} sélectionné(s)</legend>
    <div className="audience"><select aria-label="Niveau" value={room} onChange={e=>change(choose,e.target.value)}><option value="">Tous les niveaux</option>{levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
    <select aria-label="Rôle" value={role} onChange={e=>change(filter,e.target.value)}><option value="">Tous les rôles</option><option value="student">Élèves</option><option value="parent">Parents</option><option value="teacher">Professeurs</option></select></div>
    <input type="search" aria-label="Rechercher un destinataire" placeholder="Nom ou identifiant…" value={q} onChange={e=>search(e.target.value)}/>
    <div className="pick-actions"><button type="button" className="text-link" onClick={()=>select([...new Set([...ids,...visible.map(u=>u.id)])])}>Tout sélectionner ({visible.length})</button><button type="button" className="text-link" onClick={()=>select([])}>Effacer</button></div>
    <div className="pick-list">{visible.map(u=><label key={u.id}><input type="checkbox" checked={ids.includes(u.id)} onChange={e=>select(e.target.checked?[...ids,u.id]:ids.filter(id=>id!==u.id))}/><span>{u.name} · {roles[u.role]} <small>{u.email}</small></span></label>)}
    {!visible.length&&<p>Aucun compte pour ces critères.</p>}</div>
    <small>Changer de niveau ou de rôle efface la sélection.</small>
    {ids.length>0&&<details><summary>Vérifier les destinataires ({ids.length})</summary>{people.filter(u=>ids.includes(u.id)).map(u=><p key={u.id}>{u.name} · {u.email}</p>)}</details>}
   </fieldset>
   {error&&<p role="alert">{error}</p>}
   <button className="btn primary" disabled={busy||!ids.length}>Envoyer à {ids.length} personne{ids.length>1?"s":""} →</button>
  </form></Modal>
}
export function Bell({canContact,admin,notifications,notificationLabel,onOpenNotification,emptyMessage}){
 const [open,toggle]=useState(false),[rows,set]=useState([]),[current,show]=useState(null),[error,warn]=useState(""),[busy,wait]=useState(false),[status,msg]=useState("");
 useEffect(()=>{
  let live=true;
  async function load(){try{const r=await api("notices");if(live)set(r.rows)}catch(e){if(live)warn(e.message)}}
  load();const timer=setInterval(load,20000);window.addEventListener("focus",load);
  return()=>{live=false;clearInterval(timer);window.removeEventListener("focus",load)}
 },[open]);
 const others=notifications.rows||[],count=[...rows,...others].filter(n=>!n.seen).length;
 async function read(n){show(n);if(!n.seen)try{set((await api("notices",{action:"read",id:n.id})).rows)}catch(e){warn(e.message)}}
 async function contact(e){e.preventDefault();wait(true);warn("");try{await api("notices",{action:"contact",content:e.currentTarget.elements.content.value});show(null);msg("Message envoyé à l’administration.")}catch(e){warn(e.message)}finally{wait(false)}}
 return <>
 <button className="tool-icon" aria-label={"Notifications, "+count+" non lues"} onClick={()=>{show(null);msg("");warn("");toggle(true)}}><svg viewBox="0 0 24 24"><path d="M4 17h16l-2-3v-4a6 6 0 0 0-12 0v4zM10 20q2 2 4 0M12 2v2"/></svg>{count>0&&<b>{count}</b>}</button>
 {open&&<Modal id="notifications" onClose={()=>toggle(false)}>
 <p className="eyebrow">{admin?"BOÎTE DE RÉCEPTION":"MON ESPACE"}</p>
 <h2 id="notifications-title">{admin?"Messages reçus":"Notifications"}</h2>
 {(error||notifications.error)&&<p role="alert">{error||notifications.error}</p>}
 {status&&<p role="status">{status}</p>}
 {current?<><button className="text-link" onClick={()=>show(null)}>← Retour</button>
 {current==="write"?<form className="notice-form" onSubmit={contact}><label>Message à l’administration<textarea name="content" required maxLength={3000} rows="5"/></label><button className="btn primary" disabled={busy}>Envoyer →</button></form>:
 <article className="notice-detail"><h3><MathText>{admin?current.name+" · "+roles[current.role]:current.title}</MathText></h3><small>{date(current.created)}</small><p><MathText>{current.content}</MathText></p></article>}</>:<>
 {!admin&&canContact&&<button className="btn primary" onClick={()=>{msg("");show("write")}}>Écrire à l’administration</button>}
 {!rows.length&&!others.length&&<p>{admin?emptyMessage:"Aucune notification pour le moment."}</p>}
 {rows.map(n=><button key={"notice"+n.id} className="grade-alert" onClick={()=>read(n)}>{!n.seen&&<strong>● Nouveau · </strong>}<MathText>{admin?n.name+" · "+roles[n.role]:"Annonce · "+n.title}</MathText><small>{date(n.created)}</small></button>)}
 {others.map(n=><button className="grade-alert" key={n.id} onClick={()=>{toggle(false);onOpenNotification(n)}}>{!n.seen&&<strong>● Nouveau · </strong>}<MathText>{notificationLabel(n)}</MathText> ↗</button>)}
 </>}
 </Modal>}
 </>
}
