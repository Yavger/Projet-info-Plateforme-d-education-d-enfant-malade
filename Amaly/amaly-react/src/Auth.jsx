import MathText from "./MathText";
import "./login.css";
import Admin from './Admin';
import {setSchool} from './curriculum';
import React,{useEffect,useState} from 'react';
import App from './App';
import Teacher from './Teacher';
import Parent from './Parent';
import { LogoutButton } from './components';
export async function api(path,body){const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Error(data.error);return data;}
export default function Auth(){const [session,setSession]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[profile,setProfile]=useState(null);
async function refresh(){
 try{
  const s=await api('me');
  // Retirer la rubrique précédente avant que l’espace lise l’adresse initiale.
  if(window.location.hash){
   const {pathname,search}=window.location;
   window.history.replaceState(window.history.state,'',pathname+search);
  }
  window.scrollTo(0,0);
  setSchool(s.user?.school);
  setSession(s);
  if(s.user)setProfile((await api('profile')).profile);
 }catch{setError('Le serveur local est indisponible. Relance Lancer-AMALY.cmd.');}
}
useEffect(()=>{refresh();},[]);
async function submit(e){e.preventDefault();setBusy(true);setError('');try{const b=Object.fromEntries(new FormData(e.currentTarget));const result=await api(session.setup?'setup':'login',b);if(session.setup)window.alert('Identifiant : '+result.email+(result.initial?' · Mot de passe : '+result.initial:''));await refresh();}catch(e){setError(e.message);}finally{setBusy(false);}}
if(!session)return <main className="shell auth-page"><h1>AMALY</h1><p>{error||'Ouverture de ton espace…'}</p></main>;
if(!session.user)return <SignIn setup={session.setup} onSubmit={submit} error={error} busy={busy}/>;
const logout=async()=>{await api('logout',{});setProfile(null);await refresh();};
if(session.user.role==='parent')return <Parent key={session.user.id} user={session.user} onLogout={logout}/>;
if(session.user.role==='teacher')return <Teacher key={session.user.id} user={session.user} onLogout={logout}/>;
return session.user.role==='student' ? profile?<App key={session.user.id} onLogout={logout} initialProfile={{...profile,name:profile.name||session.user.name}}/>:<main className="shell auth-page">{error||"Ouverture de ton espace…"} <LogoutButton onLogout={logout}/></main>:<Management user={session.user} onLogout={logout}/>;
}
export function SignIn({setup,onSubmit,error,busy}){
 const [visible,toggle]=useState(false);
 return <main className="amaly-login">
  <section className="login-panel" aria-labelledby="login-heading">
   <div className="login-art">
    <div className="login-wordmark" dir="ltr"><img src="/illustrations/amaly-star.svg" alt="" width="38" height="38"/>AMALY <sup lang="ar">أملي</sup></div>
    <p>Apprendre et grandir<br/><span>ensemble.</span></p>
    <img className="login-book" src="/illustrations/hero.svg" alt=""/>
   </div>
   <form className="login-fields" onSubmit={onSubmit} aria-busy={busy}>
    <div className="login-intro">
     <span className="eyebrow">{setup?"PREMIER DÉMARRAGE":"AMALY · DÉMONSTRATION"}</span>
     <h1 id="login-heading">{setup?"Créer le compte administrateur":"Se connecter"}</h1>
     <p>{setup?"Indiquez votre nom. Laissez les autres champs vides pour générer vos accès.":"Choisissez un rôle dans IDENTIFIANTS.txt, à côté du lanceur."}</p>
    </div>
    {setup&&<label>Nom<input name="name" autoComplete="name" required maxLength={60}/></label>}
    <label>Identifiant ou e-mail
     <input name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
      placeholder={setup?"Généré automatiquement":"Votre identifiant scolaire"} required={!setup}/>
    </label>
    <div>
     <label htmlFor="login-password">Mot de passe</label>
     <div className="login-password">
      <input id="login-password" name="password" type={visible?"text":"password"} autoComplete={setup?"new-password":"current-password"}
       placeholder={setup?"4 lettres et 4 chiffres":"Votre mot de passe"} required={!setup}/>
      <button type="button" onClick={()=>toggle(v=>!v)} aria-label={visible?"Masquer le mot de passe":"Afficher le mot de passe"}>
       <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible&&<path d="M3 3l18 18"/>}
       </svg>
      </button>
     </div>
    </div>
    {error&&<p role="alert">{error}</p>}
    <button className="btn primary login-submit" disabled={busy}>{busy?"Un instant…":setup?"Créer le compte":"Entrer dans mon espace"} <span aria-hidden="true">→</span></button>
    {!setup&&<details><summary>Besoin d’aide pour vous connecter ?</summary>
      <p>Ouvrez IDENTIFIANTS.txt dans le dossier Amaly. Pour changer de rôle, déconnectez-vous puis utilisez un autre compte.</p>
    </details>}
   </form>
  </section>
 </main>;
}

function Management({user,onLogout}){
return user.role==="admin"?<Admin user={user} onLogout={onLogout}/>:null;}
export function QuizPanel(){const [courses,setCourses]=useState([]),[answer,setAnswer]=useState(''),[busy,setBusy]=useState(false);useEffect(()=>{api('courses').then(d=>setCourses(d.courses)).catch(e=>setAnswer(e.message));},[]);return <section className="aside-box quiz-panel"><p className="eyebrow">À TOI D’ESSAYER</p><h2>Un petit quiz avec Amal</h2><p>Choisis un support publié par ton professeur.</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setAnswer('');try{setAnswer((await api('quiz',{courseId:new FormData(e.currentTarget).get('courseId')})).answer);}catch(e){setAnswer(e.message);}finally{setBusy(false);}}}>{courses.length>0&&<select disabled={busy} onChange={()=>setAnswer("")} name="courseId" aria-label="Cours du quiz" required>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>}<button className="btn primary" disabled={busy||!courses.length}>{busy?'Amal prépare le quiz…':'Générer mon quiz'}</button></form>{!courses.length&&<p>Aucun support publié pour le moment.</p>}<p className="ai-answer" role="status"><MathText>{answer}</MathText></p><small>Contenu généré par IA, à vérifier avec ton professeur. La correction est fournie avec le quiz.</small></section>;}
