import {useLifeAlerts} from "./Life";
import Messages from "./Messages";
import {Access,Icon} from "./Access";
import {AccountTools} from "./Grades";
import {Announcements} from "./Notices";
import AdminLevels,{LevelFields} from "./AdminLevels";
import {Rules} from "./Assessment";
import React,{useEffect,useState} from "react";
import {api} from "./Auth";
import WorkspaceHeader from "./WorkspaceHeader";
import {LogoutButton,Modal} from "./components";
import "./admin.css";
const accountTypes={student:"Élève",parent:"Parent",teacher:"Professeur"};
const roles={...accountTypes,admin:"Administrateur"};
import Reports from "./Reports";
export default function Admin({user,onLogout}){
 const [data,set]=useState({levels:[],subjects:[],users:[]}),[tab,view]=useState("Accueil"),[form,show]=useState(null),[role,choose]=useState("student"),[assignments,teach]=useState({}),[q,search]=useState(""),[type,filter]=useState(""),[status,msg]=useState(""),[busy,wait]=useState(false);
 const [profile,setProfile]=useState(false);
 const [access,openAccess]=useState(null);
 const {levels,users,subjects}=data;
 const [levelId,selectLevel]=useState(null);
 const selectedLevel=levels.find(l=>l.id===levelId)||levels[0];
 const students=users.filter(u=>u.role==="student");
 const title=id=>subjects.find(x=>x.id===id)?.name;
 const group=id=>levels.find(c=>c.level===id)?.name||"Sans niveau";
 async function load(){set(await api("admin"))}
 useEffect(()=>{load().catch(e=>msg(e.message))},[]);
 function start(action,item={}){msg("");if(action==="new")api("access",{action:"prepare"}).catch(()=>{});choose(item.role||"student");teach(Object.fromEntries((item.teachingAssignments||[]).map(entry=>[entry.subject,entry.levels])));show({...item,action})}
 async function addSubject(input){
  wait(true);msg("");
  try{
   const {subjects,subjectId}=await api("admin",{action:"subject",name:input.value});
   set(old=>({...old,subjects}));
   show(old=>old&&({...old,items:[...(old.items||[]),subjectId]}));
   input.value="";
  }catch(e){msg(e.message)}finally{wait(false)}
 }
 async function submit(e){
  e.preventDefault();const fields=new FormData(e.currentTarget);
  const body={...Object.fromEntries(fields),action:form.action,id:form.id,role,items:fields.getAll("items"),teachingAssignments:Object.entries(assignments).map(([subject,levels])=>({subject,levels})),children:fields.getAll("children")};
  wait(true);msg("");
  try{const result=await api(form.action==="new"?"users":"admin",body);show(null);if(result.email)openAccess({name:body.name,email:result.email,code:result.initial||body.password});else msg("Enregistré avec succès.");await load();search("");filter("")}catch(e){msg(e.message)}finally{wait(false)}
 }
 async function accountAction(action,u){
  const confirmation=action==="delete"?"Supprimer définitivement le compte de "+u.name+" ("+u.email+") ?":"Générer un nouveau mot de passe pour "+u.name+" ?";
  if(!window.confirm(confirmation))return;
  wait(true);msg("");
  try{
   const r=await api("admin",{action,id:u.id});
   if(action==="reset")openAccess({name:u.name,email:r.email,code:r.initial});
   else msg("Compte supprimé.");
   await load();
  }catch(e){msg(e.message)}finally{wait(false)}
 }
 const results=users.filter(u=>(!type||u.role===type)&&(u.name+" "+u.email).toLowerCase().includes(q.trim().toLowerCase()));

 const titles={new:"Créer un compte",edit:"Modifier l’affectation",room:"Créer un niveau"};
 const mail=useLifeAlerts();
 const [peer,pickPeer]=useState(null);
 const tabs=["Accueil","Comptes","Niveaux","Matières","Bulletins","Messagerie"];
 return <div className="admin-workspace"><WorkspaceHeader brandIcon="/illustrations/amaly-star.svg"
   pages={tabs.map(t=>[t,t])} page={tab} navigate={id=>{pickPeer(null);view(id==="home"?"Accueil":id);search("");filter("");msg("")}}>
   <AccountTools name={user.name} role="Administration" admin onLogout={onLogout} profile={()=>setProfile(true)} notifications={{rows:mail.rows.filter(r=>r.tab==="message")}} notificationLabel={r=>r.title} onOpenNotification={r=>{mail.read(r);pickPeer(r.peer);view("Messagerie")}} emptyMessage="Aucun message reçu pour le moment."/>
 </WorkspaceHeader>
 {profile&&<Modal id="admin-profile" onClose={()=>setProfile(false)}><p className="eyebrow">ADMINISTRATION</p><h2 id="admin-profile-title">{user.name}</h2><p>{user.email}</p><LogoutButton onLogout={onLogout}/></Modal>}
 <main className="shell school-admin">
 {tab==="Accueil"&&<>
  <section className="hero admin-welcome">
   <div className="hero-copy">
    <p className="eyebrow">ESPACE ADMINISTRATEUR</p>
    <h1>Bienvenue, <span className="underline">{user.name}</span> !</h1>
    <p>Gérez les comptes, les niveaux et le suivi des élèves.</p>
   </div>
   <img src="/illustrations/hero.svg" alt=""/>
  </section>
  <div className="admin-stats">
   {[
    ["student",students.length,"Élèves","M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7"],
    ["teacher",users.filter(u=>u.role==="teacher").length,"Professeurs","M3 4h18v13h-8 M8 8a3 3 0 1 0 .01 0 M2 21v-1a6 5 0 0 1 12 0v1 M14 9h4"],
    ["levels",levels.length,"Niveaux","M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5"],
   ].map(([key,count,label,icon])=><button key={key} type="button"
    onClick={()=>{search("");filter(key==="levels"?"":key);view(key==="levels"?"Niveaux":"Comptes");msg("");window.scrollTo(0,0)}}>
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg>
    <span><strong>{count}</strong>{label}</span><span aria-hidden="true">↗</span>
   </button>)}
  </div>
  <Announcements users={users} levels={levels}/>
 </>}

 {tab==="Comptes"&&<section className="directory-hero">
  <div>
   <p className="eyebrow">ESPACE ADMINISTRATEUR</p>
   <h1>Gestion des <span className="underline">comptes</span></h1>
   <button className="btn primary" onClick={()=>start("new")}>＋ Créer un compte</button>
  </div>
  <svg viewBox="0 0 290 170" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
   <ellipse cx="149" cy="149" rx="91" ry="9" fill="#29223f" opacity=".12" stroke="none"/>
   <g transform="rotate(9 161 82)"><rect x="88" y="24" width="145" height="105" rx="13" fill="#ad91ef"/><path d="M105 40h110" stroke="white"/></g>
   <g transform="rotate(-8 133 94)">
    <rect x="55" y="44" width="161" height="100" rx="13" fill="currentColor"/>
    <rect x="51" y="39" width="161" height="100" rx="13" fill="#fffcf4"/>
    <rect x="110" y="49" width="42" height="6" rx="3" fill="#b79ce6"/>
    <circle cx="94" cy="95" r="28" fill="#ffdf75"/>
    <path d="M78 116q16-26 32 0" fill="#aa8bea"/><circle cx="94" cy="90" r="10" fill="#fff8e8"/>
    <path d="M137 79h55M137 93h37M137 107h44"/>
   </g>
   <circle cx="211" cy="119" r="23" fill="#7046c9"/><path d="m201 119 7 7 14-15" stroke="white" strokeWidth="5"/>
   <path d="m42 17 5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="#ffdb64"/>
   <path d="M258 61v20m-10-10h20M22 103v14m-7-7h14"/>
  </svg>
 </section>}
 {tab==="Messagerie"&&<Messages initialPeer={peer}/>}
 {["Matières","Bulletins"].includes(tab)&&<div className="adminbar" id="account-list"><h1>{tab}</h1></div>}
 {!form&&status&&<div role="status" className="aside-box">{status} <button className="text-link" onClick={()=>msg("")}>Masquer</button></div>}
 {tab==="Comptes"&&<><div className="directory-title"><h2>Annuaire</h2><span aria-live="polite">{results.length} compte{results.length>1?"s":""}</span><button className="btn excel-open" onClick={()=>openAccess({})}><Icon kind="excel"/>Registre Excel</button></div><div className="adminbar admin-search"><input type="search" placeholder="Nom ou identifiant…" aria-label="Rechercher un compte" value={q} onChange={e=>search(e.target.value)}/><div className="role-pills" role="group" aria-label="Filtrer les comptes">{Object.entries(roles).map(([k,v])=><button key={k} aria-pressed={type===k} onClick={()=>filter(type===k?"":k)}>{v}</button>)}</div></div>

 {!results.length&&<div className="directory-empty"><p>Aucun compte trouvé.</p><button className="text-link" onClick={()=>{filter("");search("")}}>Voir tous les comptes</button></div>}
 {results.map(u=><div className="roster" data-role={u.role} key={u.id}><span className="avatar">{u.name[0]}</span><div><b>{u.name}</b><small>{u.email}</small></div><div>{roles[u.role]}<small>{u.role==="student"?group(u.level):u.role==="teacher"?u.teachingAssignments?.map(entry=>title(entry.subject)+" · "+entry.levels.map(group).join(", ")).join(" / ")||"À affecter":students.filter(x=>(u.children||[u.child]).includes(x.id)).map(x=>x.name).join(" · ")}</small></div><div className="roster-actions">{u.role!=="admin"&&<button disabled={busy} onClick={()=>start("edit",u)}><Icon kind="edit"/>{u.role==="teacher"?"Modifier les matières":u.role==="student"?"Changer de niveau":"Modifier les enfants"}</button>}<button className="reset-access" disabled={busy} onClick={()=>accountAction("reset",u)}><Icon kind="reset"/>Réinitialiser le mot de passe</button><button className="delete-access" disabled={busy || u.id===data.currentUserId} onClick={()=>accountAction("delete",u)}><Icon kind="delete"/>Supprimer</button></div></div>)}</>}
 {["Matières","Bulletins"].includes(tab)&&!levels.length&&<section className="aside-box class-intro">
  <p className="eyebrow">ORGANISATION SCOLAIRE</p><h2>Votre premier niveau</h2>
  <p>Donnez-lui un nom, choisissez les matières puis ajoutez les élèves et leurs professeurs.</p>
  {tab!=="Niveaux"&&<button className="btn primary" onClick={()=>view("Niveaux")}>Voir les niveaux →</button>}
 </section>}
 {tab==="Niveaux"&&<AdminLevels {...{levels,subjects,users,start}} openRules={id=>{selectLevel(id);view("Matières");window.scrollTo(0,0)}}/>}
 {selectedLevel&&tab==="Matières"&&<Rules key={tab} room={selectedLevel} {...{levels,selectLevel,subjects,set,tab,view}}/>}
 {tab==="Bulletins"&&levels.length>0&&<Reports admin/>}
 {form&&<Modal id="manage" onClose={()=>{show(null);msg("")}}><h2 id="manage-title">{form.id&&form.action==="room"?"Modifier le niveau":titles[form.action]}</h2>
 <form className="accountform" onSubmit={submit}>
 {form.action==="room"?<LevelFields {...{form,show,subjects,busy,addSubject}}/>:<>
 {form.id?<strong>{form.name} · {roles[role]}</strong>:<><label>Nom complet<input name="name" placeholder="Prénom et nom" required maxLength={60}/></label><label>Rôle<select value={role} onChange={e=>choose(e.target.value)}>{Object.entries(roles).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Identifiant / e-mail<input type="text" name="email" placeholder="Généré si vide" autoComplete="off"/></label><label>Mot de passe initial · 4 lettres et 4 chiffres<input name="password" placeholder="Généré si vide" type="password" minLength={8} maxLength={8} autoComplete="new-password"/></label></>}
 {!levels.length&&["student","teacher"].includes(role)&&<button type="button" className="btn" onClick={()=>{view("Niveaux");start("room")}}>Créer un niveau d’abord →</button>}
 {role==="student"&&<label>Niveau<select name="level" required defaultValue={form.level||""}><option value="">Choisir un niveau</option>{levels.map(c=><option key={c.id} value={c.level}>{c.name}</option>)}</select></label>}
 {role==="parent"&&<fieldset><legend>Élèves suivis</legend>{students.map(u=><label key={u.id}>
   <input type="checkbox" name="children" value={u.id} defaultChecked={(form.children||[form.child]).includes(u.id)}/>{u.name} · {group(u.level)}
  </label>)}{!students.length&&<p>Crée d’abord un compte élève.</p>}</fieldset>}
 {role==="teacher"&&<>
  <fieldset><legend>Matières enseignées</legend>{subjects.map(s=><label key={s.id}>
   <input type="checkbox" checked={Object.hasOwn(assignments,s.id)} onChange={event=>{
    const checked=event.target.checked;
    teach(current=>{
     const next={...current};
     if(checked)next[s.id]=[];
     else delete next[s.id];
     return next;
    });
   }}/>{s.name}
  </label>)}</fieldset>
  {subjects.filter(s=>Object.hasOwn(assignments,s.id)).map(s=><fieldset key={s.id}>
   <legend>Niveaux concernés en {s.name}</legend>
   {levels.filter(c=>c.items.includes(s.id)).map(c=><label key={c.id}>
    <input type="checkbox" checked={assignments[s.id].includes(c.level)} onChange={event=>{
     const checked=event.target.checked;
     teach(current=>({...current,[s.id]:checked?[...current[s.id],c.level]:current[s.id].filter(id=>id!==c.level)}));
    }}/>{c.name}
   </label>)}
   {!levels.some(c=>c.items.includes(s.id))&&<p>Aucun niveau ne propose cette matière.</p>}
  </fieldset>)}
 </>}
 </>}
 {status&&<p role="alert">{status}</p>}<div className="adminbar"><button type="button" className="btn" onClick={()=>{show(null);msg("")}}>Annuler</button><button className="btn primary" disabled={busy}>{busy?"Enregistrement…":form.id?"Enregistrer":titles[form.action]}</button></div>
 </form></Modal>}
 {access&&<Access entry={access.email?access:null} close={()=>openAccess(null)}/>}
 </main></div>
}
