import MathText from "./MathText";
import Messages from "./Messages";
import { Results, date, score, statusOf } from "./Results";
import { SectionIcon } from "./StudentBanner";
import React, { useEffect, useState } from "react";
import { api } from "./Auth";
import { Modal } from "./components";
import { AccountTools } from "./Grades";
import { HelpRequestForm } from "./HelpRequests";
import WorkspaceHeader from "./WorkspaceHeader";
import "./parent.css";

const pages = [
  ["home", "Accueil"], ["notes","Notes et bulletin"], ["progress","Progrès"], ["requests","Aide"], ["messages","Messagerie"]
];
const currentPage = () => location.hash==="#report" ? "notes" : location.hash==="#life" ? "messages" : pages.find(([id])=>"#"+id===location.hash)?.[0] ?? "home";
const unitsOf = plan => plan.chapters.flatMap(chapter=>[...chapter.lessons,chapter]);
const unitLabel = unit => (unit.kind==="chapter" ? "Chapitre" : "Cours")+" · "+unit.title;
const sections = {
  notes:["Notes et bulletin","Consultez le bulletin, les notes des professeurs et le détail des quiz.","grades"],
  progress:["Progrès","Suivez les étapes validées et les objectifs de la semaine.","courses"],
  requests:["Demandes d’aide","Contactez le professeur et retrouvez ses réponses."],
  messages:["Messagerie","Échangez avec les professeurs et l’administration."]
};
function FamilyIcon({id}){
  const icon=sections[id][2];
  if(icon)return <SectionIcon section={icon}/>;
  return <svg aria-hidden="true" viewBox="0 0 72 68" width="64" height="62" fill="none" stroke="#292634" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
    {id==="requests"?<>
      <path fill="#a688ed" d="M22 23h42v31H54v9L42 54H22Z"/>
      <path fill="#fffcf1" d="M6 8h45v34H28L15 52V42H6Z"/>
      <path d="M22 20a7 7 0 1 1 10 6q-4 2-4 4m0 5v.5"/>
    </>:<>
      <rect x="6" y="16" width="57" height="40" rx="5" fill="#a0e1c7"/>
      <path d="m8 53 22-21h9l22 21M7 18l28 22 27-22" fill="#fffaf0"/>
    </>}
    <path fill="#ffdb66" d="m59 3 3 7 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
  </svg>;
}
function ParentHome({overview,child,navigate,help}) {
  const plans=overview.plans.filter(p=>p.published);
  const units=plans.flatMap(unitsOf);
  const completed=units.filter(u=>u.done).length;
  const retry=plans.flatMap(p=>unitsOf(p).filter(u=>!u.done&&u.result&&!u.result.passed).map(u=>({p,u})));
  const recent=overview.publishedGrades[0];
  return <>
    <section className="hero parent-hero">
      <div className="hero-copy"><p className="eyebrow">ESPACE PARENT</p>
        <h1>De petits pas.<br/><span className="underline">Ensemble.</span></h1>
        <p>Suivez les progrès de <b>{child.name}</b> et échangez avec ses professeurs.</p>
      </div>
      <img className="hero-art" src="/illustrations/hero.svg" alt=""/>
    </section>
    <div className="family-dashboard">
      <section>
        <h2>Mon espace parent</h2>
        <div className="parent-shortcuts">
          {["notes","progress","requests","messages"].map(id=>
            <button className="path" key={id} onClick={()=>navigate(id)}>
              <FamilyIcon id={id}/><strong>{sections[id][0]} ↗</strong>
            </button>)}
        </div>
        {retry.length>0 && <section className="aside-box retry-list">
          <h3>À reprendre · {retry.length}</h3>
          {retry.map(({p,u})=><div key={p.id+":"+u.id}>
            <span><b>{p.name}</b> · <MathText>{unitLabel(u)}</MathText></span>
            <button className="text-link" onClick={()=>help(p.id,u)}>Demander de l’aide ↗</button>
          </div>)}
        </section>}
        {recent&&<article className="aside-box family-recent">
          <p className="eyebrow">DERNIÈRE NOTE DU PROFESSEUR</p>
          <h3><MathText>{recent.title}</MathText> · {score(recent.score)} / 20</h3>
          <p>{overview.plans.find(p=>p.id===recent.subject)?.name} · {date(recent.created)}</p>
          {recent.feedback&&<p><MathText>{recent.feedback}</MathText></p>}
          <button className="text-link" onClick={()=>navigate("notes","grades")}>Toutes les notes ↗</button>
        </article>}
      </section>
      <aside className="aside-box family-overview">
        <h2>Parcours du niveau</h2>
        {units.length?<><strong>{completed} / {units.length} étapes validées</strong>
          <progress aria-label="Progression globale" value={completed} max={units.length||1}/>
          {["lesson","chapter"].map((kind,i)=>{
            const group=units.filter(u=>u.kind===kind);
            return <div key={kind}><span>{i?"Chapitres":"Cours"} validés</span><b>{group.filter(u=>u.done).length} / {group.length}</b></div>
          })}
          <div><span>Validations cette semaine</span><b>{units.filter(u=>u.doneThisWeek).length}</b></div>
          <button className="text-link" onClick={()=>navigate("progress")}>Détail par matière ↗</button>
        </>:<p>Les progrès apparaîtront dès la publication des premiers cours.</p>}
      </aside>
    </div>
  </>;
}

function ParentProgress({overview, view, setView}) {
  const weekly = view==="semaine";
  const [subject,setSubject] = useState("");
  const selected = overview.plans.find(plan=>String(plan.id)===subject);
  const plans = overview.plans.filter(plan=>plan.published && (!selected || plan.id===selected.id));
  return <section>

    <div className="parent-toolbar parent-progress-tabs">
      <div>{[["general","En général"],["semaine","Cette semaine"]].map(([id,label])=>
        <button key={id} className={"chip "+(id===view?"selected":"")} aria-pressed={id===view} onClick={()=>setView(id)}>{label}</button>)}</div>
      {overview.plans.length>0 && <label className="progress-subject">Matière
        <select value={selected?.id ?? ""} onChange={event=>setSubject(event.target.value)}>
          <option value="">Toutes les matières</option>
          {overview.plans.map(plan=><option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select>
      </label>}
      {weekly && <span>Du {date(overview.week.start)} au {date(overview.week.end)}</span>}
    </div>
    {weekly && plans.length>0 && <p>Les objectifs proposés suivent les cours et quiz actuellement accessibles.</p>}
    {plans.length===0 && <p role="status">{selected ? "Aucun parcours publié pour cette matière pour le moment." : "Aucun parcours du niveau publié pour le moment."}</p>}
    <div className="parent-stack">
      {plans.map(plan=>{
        const units=unitsOf(plan);
        const done=units.filter(unit=>unit.done);
        const objectives=units.filter(unit=>unit.state==="current"&&!unit.done);
        const completedThisWeek=units.filter(unit=>unit.doneThisWeek);
        return <article className="aside-box" key={plan.id}>
          <h2>{plan.name}</h2>
          {weekly ? <div className="parent-week">
            <div><h3>À travailler</h3>{objectives.length ? <ul>{objectives.map(unit=><li key={unit.id}>
              <MathText>{unitLabel(unit)}</MathText>{unit.result&&!unit.result.passed && <small> · À reprendre</small>}
            </li>)}</ul> : <p>Aucune étape à travailler.</p>}</div>
            <div><h3>Validés cette semaine</h3>{completedThisWeek.length ? <ul>{completedThisWeek.map(unit=>
              <li key={unit.id}><MathText>{unitLabel(unit)}</MathText></li>)}</ul> : <p>Aucune validation enregistrée cette semaine.</p>}</div>
          </div> : <>
            <div className="parent-progress-meter">
              <progress aria-label={"Progression en "+plan.name} value={done.length} max={units.length||1}/>
              <span>{done.length} / {units.length} étapes validées</span>
            </div>
            {plan.chapters.map(chapter=><section className="parent-path" key={chapter.id}>
              <h3><MathText>{chapter.title}</MathText> <small>· {statusOf(chapter)}</small></h3>
              <ul>{chapter.lessons.map(lesson=><li key={lesson.id}><MathText>{lesson.title}</MathText> <small>· {statusOf(lesson)}</small></li>)}</ul>
            </section>)}
          </>}
        </article>;
      })}
    </div>
  </section>;
}

export default function Parent({user,onLogout}) {
  const [draft,prefill]=useState(null);
  const [attempt,retry]=useState(0);
  const [page,setPage] = useState(currentPage);
  const [resultView,selectView]=useState("report");
  const [account,setAccount] = useState(false);
  const [chosen,setChosen] = useState(null);
  const [progressView,setProgressView] = useState("general");
  const [data,setData] = useState(null);
  const [error,setError] = useState("");
  useEffect(()=>{
    const sync=()=>{const next=currentPage();if(next!=="requests")prefill(null);setPage(next)};
    window.addEventListener("hashchange",sync);
    return()=>window.removeEventListener("hashchange",sync);
  },[]);
  useEffect(()=>{
    let active=true;
    api("parent-overview"+(chosen===null?"":"?childId="+chosen)).then(result=>{
      if(active){setData(result);setError("");}
    }).catch(e=>{if(active)setError(e.message)});
    return()=>{active=false};
  },[chosen,page,attempt]);
  function help(subject,unit){
    prefill({subject,lessonId:unit.kind==="lesson"?unit.id:"",description:unit.kind==="chapter"?unitLabel(unit)+"\n":""});
    navigate("requests");
  }
  function navigate(id,section="report") { if(id==="notes")selectView(section); if(id!=="requests")prefill(null);location.hash=id; setPage(id); window.scrollTo(0,0); }
  const childId=chosen ?? data?.childId;
  const child=data?.children.find(item=>item.id===childId);
  const [announcement,showAnnouncement]=useState(null);
  const [peer,pickPeer]=useState(null);
  const [alerts,setAlerts]=useState([]);
  useEffect(()=>{
    if(!childId||childId!==data?.childId){setAlerts([]);return;}
    let live=true;
    const load=()=>api("life",{child:childId}).then(d=>{
      if(!live)return;
      const items=[
       ...d.messages.filter(m=>m.recipient===user.id&&!m.seen).map(m=>({id:"m"+m.id,title:"Message de "+(d.contacts.find(c=>c.id===m.author)?.name||"votre contact"),peer:m.author,page:"messages"})),
       ...d.posts.filter(p=>p.kind==="news").map(p=>({id:"p"+p.id,title:"Annonce · "+p.subjectName,post:p})),
       ...(data?.overview?.publishedGrades??[]).map(g=>({id:"g"+g.id,title:"Note publiée · "+g.title,page:"notes"}))
      ];
      setAlerts(items.map(item=>({...item,seen:!!localStorage.getItem("read:"+user.id+":"+childId+":"+item.id)})));
    }).catch(()=>{});
    window.addEventListener("amaly-read",load);setAlerts([]);load();const timer=setInterval(load,30000);
    return ()=>{live=false;clearInterval(timer);window.removeEventListener("amaly-read",load)};
  },[childId,data,user.id]);
  const overview=data?.childId===childId ? data?.overview : null;
  return <div className="family-workspace">
    <WorkspaceHeader student {...{pages,page,navigate}} brandIcon="/illustrations/amaly-star.svg">
      <AccountTools name={user.name} role="Parent" onLogout={onLogout} profile={()=>setAccount(true)}
        notifications={{rows:alerts}} emptyMessage="Aucune notification pour le moment."
        notificationLabel={row=>row.title} onOpenNotification={row=>{localStorage.setItem("read:"+user.id+":"+childId+":"+row.id,"1");if(row.post)showAnnouncement(row.post);else {pickPeer(row.peer);navigate(row.page,row.page==="notes"?"grades":undefined);}setAlerts(items=>items.map(i=>i.id===row.id?{...i,seen:true}:i))}}/>
    </WorkspaceHeader>
    <main className="shell parent-space">
      {child && <div className="parent-student-picker">
        <span className="family-avatar" aria-hidden="true">{child.name[0]}</span>
        {data.children.length>1 ? <label>Enfant suivi <select value={childId} onChange={event=>{
          setError("");showAnnouncement(null);pickPeer(null);prefill(null);setAlerts([]);setProgressView("general");selectView("report");setChosen(Number(event.target.value));
        }}>{data.children.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        : <strong>{child.name}</strong>}
        <span>{child.classroom}</span>
      </div>}
      {error ? <div role="alert">{error} <button className="btn" onClick={()=>{setError("");retry(n=>n+1)}}>Réessayer</button></div>
        : !data || (child&&!overview) ? <p role="status">Chargement du suivi…</p>
        : !child ? <section className="aside-box"><h2>Aucun enfant associé</h2><p>Contactez l’administration pour relier votre compte à celui de votre enfant.</p></section>
        : <>
          {page!=="home" && page!=="notes" && <div className="book-banner">
            <FamilyIcon id={page}/><div><span className="eyebrow">ESPACE PARENT</span>
            <h1>{sections[page][0]}</h1><p>{sections[page][1]}</p></div>
          </div>}
          {page==="messages" && <Messages initialPeer={peer} key={childId} child={childId} embedded/>}
          {page==="home" && <ParentHome {...{overview,child,navigate,help}}/>}
          {page==="notes" && <Results view={resultView} selectView={selectView} key={childId} overview={overview} child={child}/>}
          {page==="progress" && <ParentProgress key={childId} overview={overview} view={progressView} setView={setProgressView}/>}
          {page==="requests" && <HelpRequestForm key={childId} childId={childId} draft={draft} plans={overview.plans}/>}
        </>}
    </main>
    <footer className="student-footer">
   <div className="shell">
     <a href="#home" className="brand" aria-label="AMALY · Accueil" onClick={event=>{event.preventDefault();navigate("home")}}>
       <img src="/illustrations/amaly-star.svg" width="36" height="36" alt=""/>
       <span className="footer-words" dir="ltr">
         <strong>AMALY <small lang="ar">أملي</small></strong>
       </span>
     </a>
   </div>
 </footer>
    {announcement&&<Modal id="family-news" onClose={()=>showAnnouncement(null)}>
      <h2 id="family-news-title">{announcement.subjectName || "Annonce"}</h2>
      <p>{announcement.name} · {date(announcement.created)}</p>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}><MathText>{announcement.content}</MathText></p>
    </Modal>}
    {account && <Modal id="parent-account" onClose={()=>setAccount(false)}>
      <h2 id="parent-account-title">{user.name}</h2><p>Parent · {user.email}</p>
    </Modal>}
  </div>;
}
