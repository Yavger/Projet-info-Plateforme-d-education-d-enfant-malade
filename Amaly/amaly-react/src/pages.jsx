import MathText from "./MathText";
import {SectionIcon} from "./StudentBanner";
import {BooksIcon} from "./Books";
import React from "react";
import { studentSubjects } from "./curriculum";
import { CourseArt } from "./courses";
import { chapterEvaluations, pathStepStates } from "./path";
import "./student-home.css";

function subjectSummary(subject, chapters, tracking) {
  const states = pathStepStates(tracking, chapters);
  const lessons = chapters.flatMap(chapter => chapter.lessons);
  const quizzes = chapterEvaluations(chapters);
  let next;
  for (const chapter of chapters) {
    const lesson = chapter.lessons.find(item => states[item.id] === "current");
    if (lesson || (chapter.hasQuiz && states[chapter.id] === "current" && chapter.lessons.length)) {
      next = {chapter:chapter.id, lesson:lesson?.id, title:lesson?.title ?? "Quiz · "+chapter.title};
      break;
    }
  }
  return {subject, next, count:lessons.length, total:quizzes.length,
    finished:quizzes.filter(item=>states[item.id]==="done").length};
}

export function Home({ recentSubjects=[], paths, pathError, onResumeCourse, profile, onNavigate, onChat }) {
  const subjects = studentSubjects.filter(s => paths?.[s.id]?.length)
    .map(s => subjectSummary(s, paths[s.id], profile.courseTracking?.[s.id]));
  const byId = new Map(subjects.map(item=>[item.subject.id,item]));
  const recent = recentSubjects.map(id=>byId.get(id)).filter(Boolean);
  const current = subjects.find(s => s.subject.id === profile.lastCourse && s.next)
    ?? subjects.find(s => s.next);
  const total = subjects.reduce((sum,s)=>sum+s.total,0);
  const finished = subjects.reduce((sum,s)=>sum+s.finished,0);
  const shortcuts = [["books",<BooksIcon/>,"Bibliothèque"],["courses",<SectionIcon section="courses"/>,"Mes cours"],
    ["evaluations",<SectionIcon section="evaluations"/>,"Évaluations"],["grades",<SectionIcon section="grades"/>,"Mon bulletin"]];
  return <section id="home">
    <div className="hero">
      <div className="hero-copy">
        <p className="eyebrow">ESPACE ÉLÈVE</p>
        <h1>De grandes idées.<br/><span className="underline">De petits pas.</span></h1>
        <p><MathText>{current ? current.subject.name+" · "+current.next.title : "Découvre tes cours et avance à ton rythme."}</MathText></p>
        {current && <button className="btn primary" onClick={()=>onResumeCourse(current.subject.id,current.next)}>Continuer mon parcours ↗</button>}
      </div>
      <img className="hero-art" src="/illustrations/hero.svg" alt=""/>
    </div>
    <div className="layout">
      <div>
        <div className="section-head"><h2>Mon espace élève</h2></div>
        <div className="paths">
          {shortcuts.map(([id,icon,title])=><button className="path" key={id} onClick={()=>onNavigate(id)}>
            <span className="icon" aria-hidden="true">{icon}</span><strong>{title} ↗</strong>
          </button>)}
        </div>
        <div className="section-head">
          <h2>Mes matières</h2>
          <button className="text-link" onClick={()=>onNavigate("courses")}>Toutes les matières ↗</button>
        </div>
        {pathError && <p role="alert">{pathError}</p>}
        {!paths && !pathError && <p role="status">Chargement des matières…</p>}
        {paths && !subjects.length && <p>Aucun cours publié pour ton niveau.</p>}
        {subjects.length>0 && !recent.length && <p>Ouvre une matière dans « Mes cours » pour la retrouver ici.</p>}
        <div className="home-subjects">
          {recent.slice(0,3).map(({subject,count})=><article key={subject.id}>
            <CourseArt subject={subject}/>
            <div><small>{count} cours</small><h3>{subject.name}</h3>
              <button className="text-link" onClick={()=>onResumeCourse(subject.id)}>Voir les chapitres ↗</button>
            </div>
          </article>)}
        </div>
      </div>
      <aside className="aside">
        <section className="aside-box">
          <h3>Bonjour, <bdi>{profile.name.trim().split(/\s+/)[0]}</bdi></h3>
          <div className="resume">
            <strong>Évaluations de chapitre</strong>
            {total ? <><p><b>{finished} / {total}</b> {total===1?"évaluation validée":"évaluations validées"}</p>
              <progress max={total} value={finished} aria-label="Évaluations de chapitre"/></>
              : <p>{paths ? "Aucune évaluation publiée pour le moment." : "Progression indisponible"}</p>}
          </div>
          <button className="btn primary full" onClick={()=>onNavigate("evaluations")}>Mes évaluations ↗</button>
        </section>
        <section className="aside-box helper">
          <div className="helper-head"><span className="spark">✦</span><div><h3>Dis-moi, Amal.</h3><small>Ton coach d’études</small></div></div>
          <button className="btn full" onClick={onChat}>Je pose ma question ↗</button>
        </section>
      </aside>
    </div>
  </section>;
}
