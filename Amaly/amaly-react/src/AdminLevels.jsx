import React,{useState} from "react";
import CourseArt from "./CourseArt";
import "./admin-levels.css";

const fold=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
const count=(n,label)=>n+" "+label+(n>1?"s":"");

function LevelSymbol({variant=0}){
 return <svg viewBox="0 0 80 72" aria-hidden="true" width="68" height="62" fill="none" stroke="#292634" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
  {variant%3===0?<g transform="rotate(-9 40 38)">
   <path d="M17 33v18q23 17 45 0V33" fill="#ffdb66"/>
   <path d="M5 29 39 12l35 17-35 17Z" fill="#ad8af5"/>
   <path d="m39 29 28 10v15"/><circle cx="67" cy="55" r="4" fill="#ffdb66"/>
  </g>:variant%3===1?<g transform="rotate(7 36 38)">
   <path fill="#a184ec" d="M7 18q16-4 30 3 16-7 31-3v42q-17-3-31 4-14-7-30-4Z"/>
   <path fill="#fffaf0" d="M11 13q14-3 26 4 13-7 27-4v42q-13-2-27 5-13-7-26-5Zm26 4v43"/>
   <path d="m18 25 12 3m-12 6 12 3m14-9 12-3m-12 12 12-3"/>
   <path d="M48 14v14l5-5 4 3V12Z" fill="#ffdb66"/>
  </g>:<g transform="rotate(12 38 38)">
   <path d="M9 62 49 12v50Zm18-9h13V37Z" fill="#ffdb66" fillRule="evenodd"/>
   <path d="M18 61v-4m8 4v-4m8 4v-4"/>
   <path d="M54 16h13v36l-6 12-7-12Z" fill="#98dfc5"/>
   <path d="M54 25h13m-13 27h13M61 26v25"/>
  </g>}
  <path fill="#fffaf0" d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
 </svg>;
}

export default function AdminLevels({levels,subjects,users,start,openRules}){
 const [query,search]=useState("");
 const term=fold(query);
 const cards=levels.map((room,index)=>{
  const items=subjects.filter(s=>room.items.includes(s.id));
  const teachers=users.filter(u=>u.role==="teacher"&&u.teachingAssignments?.some(a=>a.levels.includes(room.level)));
  const students=users.filter(u=>u.role==="student"&&u.level===room.level).length;
  return {room,items,teachers,students,index};
 }).filter(({room,items})=>fold(room.name).includes(term)||items.some(s=>fold(s.name).includes(term)));

 return <section className="level-desk">
  <div className="level-welcome">
   <LevelSymbol/>
   <div><span className="eyebrow">ORGANISATION SCOLAIRE</span><h1>Mes niveaux</h1></div>
   <button className="btn primary" onClick={()=>start("room")}>＋ Créer un niveau</button>
  </div>
  {!levels.length?<div className="level-empty">
    <h2>Votre premier niveau</h2><p>Donnez un nom au niveau et choisissez ses matières. Vous pourrez ensuite y inscrire les élèves.</p>
  </div>:<>
   <div className="level-tools">
    <h2 aria-live="polite">Niveaux <span>{cards.length}</span></h2>
    <label>
     <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
     <input type="search" aria-label="Rechercher un niveau ou une matière" placeholder="Rechercher un niveau ou une matière" value={query} onChange={e=>search(e.target.value)}/>
    </label>
   </div>
   {!cards.length&&<div className="level-empty"><p>Aucun niveau trouvé.</p><button className="text-link" onClick={()=>search("")}>Afficher tous les niveaux</button></div>}
   <div className="level-deck">
    {cards.map(({room,items,teachers,students,index})=><article className="level-tile" key={room.id} data-tone={index%4}>
     <div className="level-heading"><h3>{room.name}</h3><LevelSymbol variant={index+1}/></div>
     <div className="level-counts">
      <div><b>{students}</b><span>Élève{students>1?"s":""}</span></div>
      <div><b>{teachers.length}</b><span>Professeur{teachers.length>1?"s":""}</span></div>
      <div><b>{items.length}</b><span>Matière{items.length>1?"s":""}</span></div>
     </div>
     <details open={!!term&&!fold(room.name).includes(term)}>
      <summary>Matières et professeurs</summary>
      <ul>{items.map(s=>{
       const staff=teachers.filter(t=>t.teachingAssignments.some(a=>a.subject===s.id&&a.levels.includes(room.level)));
       return <li key={s.id} className={term&&fold(s.name).includes(term)?"level-match":""}>
        <CourseArt subject={s}/><div><b>{s.name}</b><small>{staff.map(t=>t.name).join(", ")||"Aucun professeur affecté"}</small></div>
       </li>
      })}</ul>
      <button className="text-link" onClick={()=>openRules(room.id)}>Régler les seuils par matière ↗</button>
     </details>
     <div className="level-actions">
      <button className="btn" aria-label={"Ajouter un élève au niveau "+room.name} onClick={()=>start("new",{level:room.level})}>＋ Ajouter un élève</button>
      <button className="text-link" aria-label={"Modifier le niveau "+room.name} onClick={()=>start("room",room)}>Modifier</button>
     </div>
    </article>)}
   </div>
  </>}
 </section>;
}

export function LevelFields({form,show,subjects,busy,addSubject}){
 const selected=form.items||[];
 const all=subjects.length>0&&subjects.every(s=>selected.includes(s.id));
 return <>
  <label>Nom du niveau<input name="name" required maxLength={60} placeholder="Ex. 1re année primaire" defaultValue={form.name}/></label>
  <fieldset className="room-picker">
   <legend>Matières du niveau</legend>
   <div className="picker-tools">
    <span aria-live="polite">{count(selected.length,"matière")} sur {subjects.length}</span>
    <button type="button" className="text-link" disabled={!subjects.length||busy} onClick={()=>show({...form,items:all?[]:subjects.map(s=>s.id)})}>
     {all?"Tout désélectionner":"Tout sélectionner"}
    </button>
   </div>
   {subjects.map(s=><label key={s.id}><input type="checkbox" name="items" value={s.id} checked={selected.includes(s.id)}
    onChange={e=>show({...form,items:e.target.checked?[...selected,s.id]:selected.filter(id=>id!==s.id)})}/>
    <CourseArt subject={s}/>{s.name}</label>)}
  </fieldset>
  <details className="level-add" open={!subjects.length}>
   <summary>Ajouter une matière au catalogue</summary>
   <div className="room-add"><input id="extra-name" aria-label="Nouvelle matière" maxLength={60} placeholder="Ex. Robotique" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(!busy)addSubject(e.currentTarget)}}}/>
    <button type="button" className="btn" disabled={busy} onClick={e=>addSubject(e.currentTarget.previousElementSibling)}>＋ Ajouter</button></div>
   <small>La matière sera sélectionnée ici et disponible pour tous les niveaux.</small>
  </details>
 </>;
}
