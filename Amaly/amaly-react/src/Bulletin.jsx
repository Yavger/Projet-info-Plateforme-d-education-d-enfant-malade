import React from "react";
import {SectionIcon} from "./StudentBanner";
import "./bulletin.css";

const decimal=new Intl.NumberFormat("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2});
const note=n=>n==null?"—":decimal.format(n);
const date=new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Africa/Casablanca"});

export default function Bulletin({report,studentName}){
 if(!report)return null;
 const {marks,average,levelFinished,issued}=report;
 const final=levelFinished&&average!=null;
 const counted=marks.filter(m=>m.coefficient>0);
 const finished=counted.filter(m=>m.total>0&&m.done===m.total).length;
 return <article className="printable-report amaly-sheet" aria-label="Bulletin scolaire">
  <div className="bs-cover">
   <div className="bs-line">
    <strong className="bs-logo"><svg width="25" height="25" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <path fill="#7752d8" d="M32 3c3.8 16.2 12.8 25.2 29 29-16.2 3.8-25.2 12.8-29 29C28.2 44.8 19.2 35.8 3 32 19.2 28.2 28.2 19.2 32 3Z"/>
</svg>
 AMALY <sup lang="ar">أملي</sup></strong>
    <span className={"bs-status"+(final?" final":"")}>{final?"Version finale":"Version provisoire"}</span>
   </div>
   <div className="bs-line bs-title">
    <div><SectionIcon section="grades"/><h2>Bulletin scolaire</h2></div>
    <div className="bs-average"><small>{final?"Moyenne générale":"Moyenne provisoire"}</small><b>{note(average??report.provisionalAverage)} <span>/ 20</span></b></div>
   </div>
  </div>
  <dl className="bs-info">
   <div><dt>Élève</dt><dd dir="auto">{studentName||"—"}</dd></div>
   <div><dt>Niveau</dt><dd>{report.classroom||(report.level?report.level+" AP":"Non attribué")}</dd></div>
   <div><dt>{issued?"Émis le":"Édité le"}</dt><dd>{date.format(issued??Date.now())}</dd></div>
  </dl>
  <div className="bs-body">
   <div className="bs-line bs-heading"><h3>Résultats par matière</h3>
    {!!marks.length&&<span>{finished} / {counted.length} {counted.length===1?"matière terminée":"matières terminées"}</span>}
   </div>
   {marks.length?<table aria-label="Résultats par matière">
    <thead><tr><th scope="col">Matière</th>
     <th scope="col">Chapitres validés</th><th scope="col">Coef.</th><th scope="col">Note / 20</th>
    </tr></thead>
    <tbody>{marks.map(m=><tr key={m.id}>
     <th scope="row"><bdi>{m.name}</bdi></th>
     <td>{m.total?<div className="bs-steps">{m.done} / {m.total}<span aria-hidden="true"><i style={{width:Math.min(100,m.done*100/m.total)+"%"}}/></span></div>:"—"}</td>
     <td>{m.coefficient??"—"}</td><td><strong>{note(m.score)}</strong>{m.eliminated&&<small style={{display:"block"}}>Sous le seuil de {note(m.minimum)}</small>}{!m.coefficient&&<small style={{display:"block"}}>Hors moyenne</small>}</td>
    </tr>)}</tbody>
   </table>:<p>Le bulletin sera renseigné dès que des matières seront attribuées à ce niveau.</p>}
   <p className="bs-key">Chaque note sur 20 est la moyenne des quiz de chapitre validés dans la matière. La moyenne provisoire tient compte des matières déjà notées, selon leurs coefficients. Les quiz de cours et les notes saisies séparément ne comptent pas.</p>
   <div className="bs-decision">
    <strong>{report.incompleteArchive?"Archive incomplète":!final?"Niveau en cours":report.eliminated?"Décision du professeur en attente":report.levelPassed?"Niveau validé":"Niveau à rattraper"}</strong>
    {report.incompleteArchive?<span>Les résultats de chapitre manquent pour certaines matières de cette archive.</span>:!final&&<span>{!counted.length?"Aucune matière avec un coefficient positif. Vérifiez le barème.":report.missingWeights?"Un coefficient manque.":"Chapitres à valider ou à publier · "+counted.filter(m=>!m.total||m.done!==m.total||m.score==null).map(m=>m.name).join(", ")}</span>}
   </div>
   <div className="bs-sign"><span>Signature de la direction</span><span>Signature du responsable légal</span></div>
   <button type="button" className="btn primary" onClick={()=>window.print()}>
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zm11-3h2"/></svg>
    Imprimer le bulletin
   </button>
  </div>
 </article>;
}
