import React,{useState,useEffect} from "react";
import {Modal} from "./components";
import {api} from "./Auth";
import "./access.css";

export function Icon({kind}){
 const paths={edit:"M4 16 16 4l4 4L8 20H4z M13 7l4 4",reset:"M14 10a5 5 0 1 0-4 4l3 3h3v3h4v-4z M7 7h.1",delete:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",excel:"M4 3h16v18H4z M4 9h16M4 15h16M12 9v12"};
 return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>
}
export function Access({entry,close}){
 const [info,set]=useState(null),[error,warn]=useState(""),[pass,reveal]=useState("");
 function refresh(){warn("");api("access",{action:"info"}).then(set).catch(e=>warn(e.message))}
 useEffect(()=>{refresh()},[]);
 async function download(){
  try{
   const r=await fetch("/api/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"download"})});
   if(!r.ok)throw Error((await r.json()).error);
   const link=document.createElement("a");link.href=URL.createObjectURL(await r.blob());link.download=info.filename;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch(e){warn(e.message)}
 }
 return <Modal id="school-access" onClose={close}>
  <div className="access-top"><h2 id="school-access-title">{entry?"Accès scolaires":"Registre Excel"}</h2><button className="btn" onClick={close}>Fermer</button></div>
  <div className="access-body">
   {entry&&<><p>Remettez ces accès en privé à la personne concernée.</p>
    <div className="access-grid"><div>Nom<b>{entry.name}</b></div><div>Identifiant scolaire<code>{entry.email}</code></div><div>Code personnel<code>{entry.code}</code></div></div></>}
   {entry&&!info&&!error&&<p role="status">Mise à jour du registre Excel en cours…</p>}
   {info&&<>{info.pending?<p role="alert">Mise à jour Excel en attente. Fermez le fichier s’il est ouvert. <button className="text-link" onClick={refresh}>Réessayer</button></p>:
   entry?<p role="status">✓ Accès enregistrés automatiquement dans votre registre Excel.</p>:<p>Les nouveaux comptes et les codes réinitialisés sont enregistrés automatiquement.</p>}
   {info.count>0&&<>
    <h3><Icon kind="excel"/>{info.filename} · {info.count} accès</h3>
    <p>Le fichier du dossier amaly-local-data est mis à jour automatiquement. Les copies téléchargées restent inchangées.</p>
    <div className="adminbar"><button className="btn" onClick={()=>pass?reveal(""):api("access",{action:"key"}).then(r=>reveal(r.pass)).catch(e=>warn(e.message))}>{pass?"Masquer":"Afficher le mot de passe Excel"}</button>
    <button className="btn primary" disabled={info.pending} onClick={download}>Télécharger une copie</button></div>
    {pass&&<code style={{userSelect:"all",overflowWrap:"anywhere"}}>{pass}</code>}
   </>}</>}
   {error&&<p role="alert">{error}</p>}
  </div>
 </Modal>
}
