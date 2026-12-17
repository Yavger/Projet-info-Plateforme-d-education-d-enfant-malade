import MathText from "./MathText";
import React,{useEffect,useState} from "react";
import {api} from "./Auth";
import Summary from "./Bulletin";
import {SectionIcon} from "./StudentBanner";
import "./parent.css";

const score = value => value == null ? "—" : new Intl.NumberFormat("fr-FR",{ maximumFractionDigits:2 }).format(value);
const date = value => new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Africa/Casablanca"})
  .format(new Date(typeof value==="string" ? value+"T12:00:00Z" : value));
const statusOf = unit => unit.done ? "Validé" : unit.result && !unit.result.passed ? "À reprendre"
  : unit.state==="current" ? "Disponible" : "À venir";


export {score,date,statusOf};

export function StudentResults({grades,target}){
  const [data,setData]=useState(null);
  const [view,selectView]=useState(target?"grades":"report");
  useEffect(()=>{
    let active=true;
    api("my-report").then(r=>{if(active)setData(r)}).catch(e=>{if(active)setData({error:e.message})});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{selectView(target?"grades":"report")},[target]);
  if(!data)return <p role="status">Chargement du bulletin…</p>;

  return <div className="parent-space">
    <Results overview={{plans:[],history:[],...data,publishedGrades:grades.rows||[]}} child={{name:data.studentName}}
      view={view} selectView={selectView} student={grades} target={target}/>
  </div>;
}

function ScoreTable({chapter}) {
  return <div className="parent-table-wrap">
    <table className="parent-table">
      <thead><tr><th scope="col">Évaluation</th><th scope="col">Note / 20</th><th scope="col">Statut</th><th scope="col">Dernière tentative</th></tr></thead>
      <tbody>{[...chapter.lessons,chapter].map(unit=><tr key={unit.id}>
        <th scope="row"><MathText>{unit.kind==="chapter" ? "Quiz du chapitre" : unit.title}</MathText></th>
        <td>{score(unit.result?.score)}</td><td><span className="family-status" data-state={statusOf(unit)}>{statusOf(unit)}</span></td>
        <td>{unit.result ? date(unit.result.takenAt) : "—"}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

const resultViews=[
  ["report","Bulletin","grades","Bilan du niveau"],
  ["grades","Notes","courses","Notes et conseils des professeurs"],
  ["quiz","Quiz","evaluations","Cours et chapitres"]
];

export function Results({overview,child,view,selectView,student,target}) {
  const [subject,setSubject] = useState("");
  const [order,setOrder]=useState("recent");
  useEffect(()=>{
    if(!target)return;
    setSubject("");
    const frame=requestAnimationFrame(()=>document.getElementById("note-"+target.id)?.scrollIntoView({block:"center"}));
    return ()=>cancelAnimationFrame(frame);
  },[target,student?.rows==null]);
  const plans=overview.plans.filter(p=>p.published);
  const shown=plans.filter(p=>!subject||p.id===subject);
  const grades=overview.publishedGrades.filter(g=>!subject||g.subject===subject);
  if(student)grades.sort((a,b)=>{
    const recent=new Date(b.created)-new Date(a.created);
    if(order==="unread")return Number(!b.seen)-Number(!a.seen)||recent;
    if(order==="best")return (b.score??-1)-(a.score??-1)||recent;
    return recent;
  });
  const quiz=view==="quiz";
  const options=quiz?plans:[...overview.plans];
  if(!quiz)for(const note of overview.publishedGrades){
    if(note.subject&&!options.some(p=>p.id===note.subject))options.push({id:note.subject,name:note.subject});
  }
  return <section className="family-results">
    <div className="result-menu">
      <h1>Notes et bulletin</h1>
      <div role="group" aria-label="Choisir les résultats à afficher">
        {resultViews.map(([id,label,icon,hint])=><button key={id} className="result-choice"
          aria-pressed={view===id} aria-controls="school-results" onClick={()=>{setSubject("");selectView(id)}}>
          <SectionIcon section={icon}/>
          <span><strong>{label}</strong><small>{hint}</small></span>
          <b aria-hidden="true">{view===id?"→":"↗"}</b>
        </button>)}
      </div>
    </div>
    <div className="results-columns" id="school-results">
      {overview.error&&view!=="grades"?<p role="alert">{overview.error}</p>:view==="report"?<LevelReport overview={overview} child={child}/>:<section className="result-detail">
        <div className="parent-toolbar">
          <h2>{quiz?"Quiz de cours et de chapitre":"Notes des professeurs"}</h2>
          <label>Matière <select value={subject} onChange={e=>setSubject(e.target.value)}>
            <option value="">Toutes les matières</option>
            {options.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          {student&&!quiz&&<label>Tri <select value={order} onChange={e=>setOrder(e.target.value)}>
            <option value="recent">Plus récentes</option><option value="unread">Non lues en premier</option><option value="best">Meilleures notes</option>
          </select></label>}
        </div>
        {!student&&<p className="result-info">{quiz?"Les quiz de cours débloquent la suite du parcours. Seuls les quiz de chapitre validés comptent dans le bulletin.":"Les notes et conseils des professeurs sont affichés ici, hors bulletin."}</p>}
        {quiz?<div className="parent-stack">
          {!shown.length&&<p className="aside-box">Aucun quiz publié pour le moment.</p>}
          {shown.map(plan=><article className="aside-box" key={plan.id}>
            <h3>{plan.name}</h3>
            {plan.chapters.map(chapter=>{
              const steps=[...chapter.lessons,chapter];
              return <details key={chapter.id}>
                <summary><MathText>{chapter.title}</MathText> <small>{steps.filter(u=>u.done).length} / {steps.length} étapes validées</small></summary>
                <ScoreTable chapter={chapter}/>
              </details>
            })}
          </article>)}
        </div>:<div className="parent-stack family-grades">
          {student?.error&&<p role="alert">{student.error}</p>}
          {student&&!student.rows&&!student.error&&<p role="status">Chargement des notes…</p>}
          {(!student||student.rows)&&!grades.length&&<p className="aside-box">Aucune note publiée pour cette sélection.</p>}
          {grades.map(note=><article className="aside-box" key={note.id} id={"note-"+note.id}>
            <small>{overview.plans.find(p=>p.id===note.subject)?.name||note.subject} · {date(note.created)}</small>
            <div><h3><MathText>{note.title}</MathText></h3><b>{note.score==null?"En attente":score(note.score)+" / 20"}</b></div>
            {student&&!note.seen&&<button className="text-link" onClick={()=>student.mark(note.id)}>Marquer comme lue ✓</button>}
            {note.feedback&&<p><MathText>{note.feedback}</MathText></p>}
          </article>)}
        </div>}
      </section>}
    </div>
  </section>;
}

function LevelReport({overview,child}) {
  const {report,history}=overview;
  const previous=history.filter(item=>item.classroom!==report.classroom || item.level!==report.level);
  const [index,select]=useState(0);
  const active=[report,...previous][index]??report;
  return <section className="family-report">
    {!!previous.length && <div className="parent-toolbar">
      <label>Choisir le bulletin <select value={index} onChange={e=>select(Number(e.target.value))}>
        <option value={0}>Niveau actuel</option>
        {previous.map((item,i)=><option key={i} value={i+1}>{item.classroom} · {date(item.issued)}</option>)}
      </select></label>
    </div>}
    <Summary report={active} studentName={child.name}/>
    {active.missingWeights&&<p className="result-info">L’établissement doit compléter les coefficients pour calculer la moyenne.</p>}
    {active.marks.some(m=>m.eliminated)&&<p className="result-info">Matières à retravailler · {active.marks.filter(m=>m.eliminated).map(m=>m.name).join(", ")}</p>}
  </section>;
}
