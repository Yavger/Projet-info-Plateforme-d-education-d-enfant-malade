import MathText from "./MathText";
import React,{useEffect,useRef,useState} from "react";
import {api} from "./Auth";
import "./messages.css";

const roles={admin:"Administration",teacher:"Professeur",parent:"Parent",student:"Élève"};
const stamp=t=>new Date(t).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Africa/Casablanca"});

export function conversations({contacts,messages,id}){
 const byId=new Map(contacts.map(c=>[c.id,{...c,items:[],unread:0}]));
 for(const m of messages){
  const t=byId.get(m.author===id?m.recipient:m.author);
  if(!t)continue;
  t.items.push(m);
  if(m.recipient===id&&!m.seen)t.unread++;
 }
 return [...byId.values()].sort((a,b)=>(b.items[0]?.id||0)-(a.items[0]?.id||0));
}

export default function Messages({child,initialPeer,embedded=false}){
 const [data,set]=useState(null),[peer,pick]=useState(initialPeer),[busy,wait]=useState(false);
 const [error,warn]=useState(""),[drafts,write]=useState({}),[query,search]=useState("");
 const log=useRef(null),revision=useRef(0),sending=useRef(false);
 useEffect(()=>{if(initialPeer)pick(initialPeer)},[initialPeer]);
 async function load(body={},silent=false){
  if(sending.current)return;
  const seq=++revision.current;
  if(!silent){sending.current=true;wait(true);warn("")}
  try{
   const result=await api("life",{child,...body});
   if(seq!==revision.current)return;
   set(result);
   pick(old=>result.contacts.some(c=>c.id===old)?old:conversations(result).find(t=>t.items.length)?.id);
   if(body.action==="message")write(d=>({...d,[body.recipient]:""}));
   if(body.action==="read")window.dispatchEvent(new Event("amaly-read"));
  }catch(e){if(seq===revision.current&&(!silent||body.initial))warn(e.message)}
  finally{if(!silent){sending.current=false;wait(false)}}
 }
 useEffect(()=>{
  load({initial:true},true);
  const refresh=()=>{if(!document.hidden)load({},true)};
  const timer=setInterval(refresh,15000);
  return()=>{clearInterval(timer);revision.current++};
 },[child]);
 const threads=data?conversations(data):[];
 const current=threads.find(t=>t.id===peer);
 const latest=current?.items[0]?.id;
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[peer,latest]);
 const visible=threads.filter(t=>t.items.length&&t.name.toLowerCase().includes(query.trim().toLowerCase()));
 return <section className="mailbox">
  {!embedded&&<div className="book-banner">
   <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
    <rect x="4" y="13" width="55" height="40" rx="6" fill="#9de1c8"/><path d="M6 51 31 28 57 51M5 15l26 22 27-22" fill="#fffaf0"/><path fill="#ffdb66" d="m51 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
   </svg><div><span className="eyebrow">AMALY</span><h1>Messagerie</h1></div></div>}
  {error&&<p role="alert">{error} <button className="text-link" onClick={()=>load()}>Réessayer</button></p>}
  {!data&&!error&&<p role="status">Chargement des conversations…</p>}
  {data&&<div className="mail-grid">
   <aside className="aside-box">
    <label>Destinataire<select value={peer??""} disabled={busy} onChange={e=>{pick(+e.target.value);warn("");search("")}}>
     <option value="" disabled>Choisir un contact</option>
     {data.contacts.map(c=><option key={c.id} value={c.id}>{c.name} · {roles[c.role]}</option>)}
    </select></label>
    <h2>Conversations</h2>
    {threads.filter(t=>t.items.length).length>3&&<input type="search" aria-label="Rechercher une conversation" placeholder="Rechercher un nom…" value={query} onChange={e=>search(e.target.value)}/>}
    <div className="mail-threads">{visible.map(t=><button key={t.id} disabled={busy} aria-pressed={peer===t.id} onClick={()=>{pick(t.id);warn("")}}>
     <span><b>{t.name}</b><small>{roles[t.role]}</small></span>
     {!!t.unread&&<strong aria-label={t.unread+" non lus"}>{t.unread}</strong>}
    </button>)}</div>
    {!visible.length&&<p>{query?"Aucun résultat.":"Aucune conversation."}</p>}
   </aside>
   <section className="aside-box mail-dialog">
    {!current?<p>{data.contacts.length?"Choisissez un destinataire pour commencer une conversation.":"Aucun contact disponible."}</p>:<>
     <div className="mail-top"><div><h2>{current.name}</h2><small>{roles[current.role]}</small></div>
      {!!current.unread&&<button className="btn" disabled={busy} onClick={()=>load({action:"read",peer,message:latest})}>Marquer comme lu</button>}
     </div>
     <ol ref={log} role="log" aria-label={"Conversation avec "+current.name}>
      {!latest&&<li>Écrivez le premier message.</li>}
      {current.items.slice().reverse().map(m=><li key={m.id} className={m.author===data.id?"sent":"received"}>
       <p dir="auto"><MathText>{m.content}</MathText></p><small>{stamp(m.created)}{m.author===data.id?(m.seen?" · Lu":" · Envoyé"):""}</small>
      </li>)}
     </ol>
     <form onSubmit={e=>{e.preventDefault();if(drafts[peer]?.trim())load({action:"message",recipient:peer,content:drafts[peer].trim()})}}>
      <textarea aria-label="Message" dir="auto" placeholder="Écrire un message…" required disabled={busy} maxLength={5000} rows={3} value={drafts[peer]||""} onChange={e=>write({...drafts,[peer]:e.target.value})}/>
      <button className="btn primary" disabled={busy||!drafts[peer]?.trim()}>Envoyer ↗</button>
     </form>
    </>}
   </section>
  </div>}
 </section>
}
