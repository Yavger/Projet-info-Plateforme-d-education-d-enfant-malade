import MathText from "./MathText";
import React, { useEffect, useRef, useState } from "react";


import { lessons, answerQuestion } from "./data";
export function Modal({ id, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    return () => {
      ref.current?.close();
      previous?.focus();
    };
  }, []);
  return <dialog ref={ref} id={id} className="dialog" aria-labelledby={id + "-title"} onCancel={(e) => {
    e.preventDefault();
    onClose();
  }}>
    <button className="close" aria-label="Fermer" onClick={onClose}>×</button>{children}
  </dialog>;
}
export function Catalog({ id, filter, kind, energy, onFilter, onOpen }) {
  const items = lessons.filter((l) => (filter === "Tout" || l.subject === filter) && (kind === "all" || l.kind === kind) && (energy !== "soft" || l.time <= 5));
  return <><div className="filters" id={id + "-filters"}>{["Tout", "Français", "Maths", "Sciences"].map((subject) => <button key={subject} className={"chip " + (filter === subject ? "selected" : "")} aria-pressed={filter === subject} data-filter={subject} onClick={() => onFilter(subject)}>{subject === "Tout" ? "Tout explorer" : subject}</button>)}</div>
 <div className="cards" id={id + "-cards"}>{items.length ? items.map((l) => <article className="card" key={l.id}><div className="thumb"><img src={"/illustrations/" + l.id + ".svg"} alt="" /><span className="duration">◷ {l.time} min</span></div><div className="card-body"><span className="tag">{l.subject}</span><h3>{l.title}</h3><p>{l.desc}</p><button data-lesson={l.id} onClick={() => onOpen(l.id)}>J’essaie cette activité <span>↗</span></button></div></article>) : <div className="empty"><p>Aucune activité avec ces filtres ou cette durée.</p><button className="btn" onClick={() => onFilter("Tout")}>Voir toutes les matières</button></div>}</div></>;
}
export function LessonDialog({ id, profile, onProgress, onComplete, onClose }) {
  const lesson = lessons.find((l) => l.id === id);
  const [quiz, setQuiz] = useState(profile.progress >= 2);
  const [feedback, setFeedback] = useState("");
  function answer(correct) {
    setFeedback(correct ? "Bien joué ! " + (id === "pizza" ? "2/4 = 1/2 : deux parts sur quatre, c’est la moitié." : "Le phare aide les marins à se repérer.") : "Essaie encore, prends ton temps. " + (id === "pizza" ? "Deux parts représentent la moitié des quatre parts." : "Relis la dernière phrase."));
    if (correct) {
      if (id === "pizza") onProgress(3);
      onComplete(id);
    }
  }
  return <Modal id="lesson" onClose={onClose}><p className="eyebrow">{lesson.subject} · {lesson.time} MINUTES</p><h2 id="lesson-title"><MathText>{lesson.title}</MathText></h2>
 {id === "pizza" ? <><p>Une pizza est partagée en <b>4 parts égales</b>. Tu en prends une : tu as <b>1/4</b> de la pizza. Le nombre du bas indique le nombre total de parts égales.</p>{!quiz ? <button className="btn primary" id="next-step" onClick={() => {
    setQuiz(true);
    onProgress(2);
  }}>J’ai compris, on essaie ! →</button> : <><p>Si tu prends 2 parts sur 4, quelle fraction de la pizza as-tu ?</p><div className="answers">{["Un quart", "Un demi", "La pizza entière"].map((label, i) => <button key={label} className="btn" data-answer={i === 1} onClick={() => answer(i === 1)}>{label}</button>)}</div></>}</> : id === "moon" ? <><div className="thumb lesson-art"><img src="/illustrations/moon.svg" alt="La Lune et une fusée" /></div><p>La Lune ne produit pas sa propre lumière : le Soleil l’éclaire. En tournant autour de la Terre, elle nous montre différentes portions de sa partie éclairée. Ce sont les phases de la Lune.</p><p className="tiny">Aperçu illustré : la vidéo pédagogique sera ajoutée après validation.</p><button className="btn primary" id="done" onClick={() => {
    onComplete(id);
    onClose();
  }}>J’ai découvert ! ✓</button></> : <><p>« Le soir tombait sur le petit port. Lina aperçut une lumière au sommet du phare. Au loin, un bateau approchait. Grâce au faisceau lumineux, il pouvait retrouver son chemin. »</p><p>Dans cette histoire, à quoi sert la lumière du phare ?</p><div className="answers"><button className="btn" data-answer="true" onClick={() => answer(true)}>À guider le bateau</button><button className="btn" data-answer="false" onClick={() => answer(false)}>À éclairer la chambre de Lina</button></div></>}
 <p className="feedback" aria-live="polite"><MathText>{feedback}</MathText></p></Modal>;
}

export function ChatDialog({onClose}) {
 const [messages,setMessages]=useState([{role:"assistant",text:"Bonjour ! Qu’aimerais-tu comprendre aujourd’hui ?"}]);
 const [question,setQuestion]=useState("");
 const log=useRef(null),input=useRef(null),request=useRef(null);
 const busy=messages.at(-1)?.pending;
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{log.current.scrollTop=log.current.scrollHeight},[messages]);
 async function submit(e){
  e.preventDefault();
  const q=question.trim();
  if(!q||request.current)return;
  const controller=new AbortController();
  request.current=controller;
  const previous=messages.filter(m=>!m.failedTurn);
  const history=previous.slice(1).slice(-8).map(m=>m.text);
  const base=[...previous,{role:"user",text:q}];
  const show=text=>setMessages([...base,{role:"assistant",pending:true,text}]);
  setQuestion("");
  show("Amal réfléchit…");
  try{
   const res=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},
    signal:controller.signal,body:JSON.stringify({question:q,history,stream:true})});
   if(!res.ok)throw Error((await res.json()).error);
   const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
   let buffer="",answer="",complete=false;
   while(true){
    const {value,done}=await reader.read();
    if(done)break;
    const lines=(buffer+value).split("\n");
    buffer=lines.pop();
    for(const line of lines){
     const event=JSON.parse(line);
     if(event.error)throw Error(event.error);
     if(event.delta)answer+=event.delta;
     if(event.done)complete=true;
    }
    if(answer&&!complete)show(answer);
   }
   if(!complete||!answer)throw Error("La réponse a été interrompue. Réessaie.");
   setMessages([...base,{role:"assistant",text:answer}]);
  }catch(error){
   if(!controller.signal.aborted)setMessages([...previous,{role:"user",text:q,failedTurn:true},
    {role:"assistant",failedTurn:true,error:true,text:error.message,retry:q}]);
  }finally{request.current=null}
 }
 function fill(text){setQuestion(text);input.current.focus()}
 return <Modal id="chat" onClose={onClose}>
  <div className="amal-heading"><span className="spark" aria-hidden="true">✦</span><div><span className="eyebrow">MON ASSISTANT IA</span><h2 id="chat-title">Dis-moi, Amal…</h2></div></div>
  <div ref={log} className="chatlog" id="chatlog" role="log" aria-label="Conversation avec Amal">{messages.map((m,i)=><div key={i} className={"bubble "+m.role+(m.error?" failed":"")}><b>{m.role==="user"?"Moi":"Amal"}</b><span dir="auto"><MathText>{m.text}</MathText></span>{m.error&&<button className="text-link" onClick={()=>fill(m.retry)}>Reprendre ma question ↗</button>}</div>)}</div>
  {messages.length===1&&<div className="ideas">{["C’est quoi une fraction ?","Où en suis-je ?","Aide-moi à réviser"].map(t=><button key={t} className="chip" onClick={()=>fill(t)}>{t}</button>)}</div>}
  <form className="chat-form" id="chat-form" onSubmit={submit}><textarea ref={input} rows={2} id="question" aria-label="Ta question" placeholder="Écris ta question ici…" maxLength={1500} value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form.requestSubmit()}}}/><button className="btn primary" disabled={busy||!question.trim()} aria-label="Envoyer la question">↗</button></form>
  <small>Fermer cette fenêtre efface le fil local. Amal reçoit tes échanges récents et ta progression. Garde tes infos personnelles et médicales pour toi. Amal peut se tromper.</small>
 </Modal>;
}
export function ProfileDialog({ name, onSave, onClose, onLogout }) {
  const [value, setValue] = useState(name);
  return <Modal id="profile" onClose={onClose}><h2 id="profile-title">Mon petit espace ☺</h2><form id="profile-form" className="accountform" onSubmit={(e) => {
    e.preventDefault();
    if (value.trim()) onSave(value.trim());
  }}><label>Ton prénom ou ton pseudo<input id="student-name" maxLength={25} required autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} /></label><p className="tiny">Profil enregistré dans la base locale de ton compte.</p><button className="btn primary" disabled={!value.trim()}>Enregistrer</button></form><div className="profile-logout"><LogoutButton onLogout={onLogout}/></div></Modal>;
}

export function LogoutButton({onLogout}) {
 const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 return <><button type="button" className="btn logout-button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await onLogout();}catch{setError('Déconnexion impossible. Réessaie.');setBusy(false);}}}>{busy?'Déconnexion…':'Se déconnecter'} <span aria-hidden="true">↗</span></button>{error&&<p role="alert">{error}</p>}</>;
}
