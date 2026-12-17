import MathText from "./MathText";
import React,{useState,useEffect} from "react";
import {api} from "./Auth";
const labels={work:"Devoirs",news:"Annonces"};
const date=t=>new Date(t).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"});
export default function Life({child,initialTab="work"}){
 const [data,set]=useState(null),[tab,select]=useState(initialTab),[busy,wait]=useState(false),[error,msg]=useState("");
 async function run(body={},form){
  wait(true);msg("");
  try{set(await api("life",{child,...body}));form?.reset()}
  catch(e){msg(e.message)}finally{wait(false)}
 }
 useEffect(()=>{run()},[child]);
 useEffect(()=>select(initialTab),[initialTab]);
 if(!data)return <p role="status">{error||"Chargement…"}</p>;
 const {role,id,scopes,contacts,messages,posts}=data;
 const staff=["admin","teacher"].includes(role);
 function form(action,button,params={},extra=null){
  return <form key={tab+action} className="accountform" onSubmit={e=>{
    e.preventDefault();const el=e.currentTarget,f=new FormData(el),scope=scopes[Number(f.get("scope"))];
    run({action,...params,content:f.get("content"),recipient:Number(f.get("recipient")),room:scope?.id,subject:scope?.subject,due:Date.parse(f.get("due"))},el);
   }}>{extra}<label>{action==="message"?"Votre message":button}<textarea required name="content" rows={3} maxLength={5000}/></label>
   <button className="btn primary" disabled={busy}>{button}</button></form>
 }
 return <section className="course-detail">
  {role!=="teacher"&&<h1>Vie scolaire</h1>}
  <div className="adminbar">{Object.entries(labels).map(([k,v])=>
   <button key={k} disabled={busy} className={"chip "+(tab===k?"selected":"")} onClick={()=>select(k)}>{v}</button>)}
   <button className="text-link" disabled={busy} onClick={()=>run()}>Actualiser</button></div>
  {error&&<p role="alert">{error}</p>}
  {["work","news"].includes(tab)&&<>
   {staff&&scopes.length>0&&<details className="aside-box"><summary>＋ {tab==="work"?"Donner un devoir":"Publier une annonce"}</summary>
    {form("post","Publier",{kind:tab},<><label>Niveau et matière<select required name="scope">{scopes.map((s,i)=><option key={i} value={i}>{s.name} · {s.subjectName}</option>)}</select></label>
    {tab==="work"&&<label>Date limite<input type="datetime-local" required name="due"/></label>}</>)}</details>}
   {!posts.some(p=>p.kind===tab)&&<p>Aucune publication.</p>}
   {posts.filter(p=>p.kind===tab).map(p=><article key={p.id} className="aside-box">
    <span className="eyebrow">{p.level} · {p.subjectName} · {p.name}</span>
    <p style={{whiteSpace:"pre-wrap"}}><MathText>{p.content}</MathText></p>
    {p.due&&<strong>À rendre avant le {date(p.due)}</strong>}
    {p.answers.map(a=><div key={a.student}><h3>{a.name}</h3><p><MathText>{a.answer}</MathText></p>
     {a.feedback&&<p><b>Correction · </b><MathText>{a.feedback}</MathText></p>}
     {staff&&form("correct","Envoyer la correction",{post:p.id,student:a.student})}</div>)}
    {role==="student"&&p.due>Date.now()&&!p.answers[0]?.feedback&&form("answer",p.answers.length?"Modifier ma réponse":"Rendre mon devoir",{post:p.id})}
   </article>)}
  </>}

 </section>
}
export function useLifeAlerts(){
 const [rows,set]=useState([]);
 useEffect(()=>{
  let live=true;
  function load(){api("life").then(d=>{
   if(!live)return;
   const alerts=[
    ...d.messages.filter(m=>m.recipient===d.id&&!m.seen).map(m=>({id:"msg"+m.id,title:"Message de "+(d.contacts.find(c=>c.id===m.author)?.name||"votre contact"),peer:m.author,tab:"message"})),
    ...d.posts.filter(p=>p.author!==d.id && (d.role!=="student" || p.kind==="news")).map(p=>({content:p.content,author:p.name,created:p.created,id:"post"+p.id+"-"+(p.answers[0]?.feedback?.length??0),title:(p.kind==="news"?"Annonce":p.answers[0]?.feedback?"Devoir corrigé":"Devoir")+" · "+p.subjectName,tab:p.kind}))
   ];
   set(alerts.map(a=>({...a,life:true,uid:d.id,seen:!!localStorage.getItem("school:"+d.id+":"+a.id)})));
  }).catch(()=>{})}
  load();const timer=setInterval(load,30000);window.addEventListener("focus",load);window.addEventListener("amaly-read",load);
  return ()=>{live=false;clearInterval(timer);window.removeEventListener("focus",load);window.removeEventListener("amaly-read",load)};
 },[]);
 return {rows,read(row){
   localStorage.setItem("school:"+row.uid+":"+row.id,"1");
   set(old=>old.map(item=>item.id===row.id?{...item,seen:true}:item));
 }};
}
