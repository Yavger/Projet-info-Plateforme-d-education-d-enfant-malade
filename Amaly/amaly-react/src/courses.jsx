import MathText from "./MathText";
import StudentBanner from "./StudentBanner";
import Practice from "./Practice";
import useQuizScreen from "./useQuizScreen";
import React, { useEffect, useRef, useState } from "react";
import { api } from "./Auth";
import { studentSubjects } from "./curriculum";

import { chapterEvaluations, pathStepStates } from "./path";
import "./path.css";
import CourseArt from "./CourseArt";
export {CourseArt};
function Step({state,open,onClick,children}) {
  const label = {done:"Terminé",current:"En cours",locked:"À suivre"}[state];
  return <button className={"path-step "+state} disabled={state==="locked"} aria-expanded={open} onClick={onClick}>
    <span className="path-circle" aria-hidden="true">{state==="done"?"✓":""}</span>
    <strong>{children}</strong><small>{label}</small>
  </button>;
}
function PathQuiz({ subjectId, stepId, kind, completed = false, onQuizPassed }) {
  const [questions, setQuestions] = useState(null);
  const [version, setVersion] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [retake, setRetake] = useState(null);
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef(null);
  const screen = useQuizScreen();
  const chapter = kind === "chapter";
  const [threshold,setThreshold]=useState(null);

  useEffect(() => {
    if (completed) return;
    let closed = false;
    setError("");
    heading.current?.focus();
    const params = new URLSearchParams({ subjectId, stepId });
    api("path-quiz?" + params).then(data => {
      if (closed) return;
      setThreshold(data.threshold ?? null);
      setQuestions(data.questions ?? null);
      setVersion(data.version ?? "");
      setAttempt(data.attempt ?? null);
      setRetake(data.retake ?? null);
      setNow(Date.now());
      if (data.questions) setResult(null);
    }).catch(e => {
      if (!closed) setError(e.message);
    });
    return () => { closed = true; };
  }, [subjectId, stepId, completed, reload]);
  useEffect(() => {
    if (!attempt || attempt.retryAt <= Date.now()) return;
    const timer = setTimeout(() => {
      setNow(Date.now());
      setReload(value => value + 1);
    }, attempt.retryAt - Date.now() + 50);
    return () => clearTimeout(timer);
  }, [attempt?.retryAt]);

  async function submit(event) {
    event.preventDefault();
    if (busy || (chapter && (!screen.active || document.fullscreenElement !== screen.panel.current || document.hidden))) return;
    const form = new FormData(event.currentTarget);
    const answers = questions.map((_, index) => Number.parseInt(form.get("question-" + index), 10));
    setError("");
    setBusy(true);
    try {
      const data = await api("path-quiz", { subjectId, stepId, version, answers });
      if (chapter) screen.finish();
      setResult(data);
      if (data.passed || data.restart) onQuizPassed(subjectId, data.tracking, data.restart ? data.score : null);
      else {
        setNow(Date.now());
        setAttempt(data.attempt);
        setQuestions(null);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const retryLocked = attempt && now < attempt.retryAt;
  const displayedScore = result?.score ?? attempt?.score ?? retake?.previousScore;
  return <div className="path-quiz" ref={screen.panel}>
    <h3 ref={heading} tabIndex={-1}>{kind === "chapter" ? "Quiz de fin de chapitre" : "Quiz de fin de cours"}</h3>
    <div role="status">{displayedScore !== undefined
      ? <p><strong>{displayedScore.toLocaleString("fr-FR", {maximumFractionDigits:2})}/20</strong> · {result?.passed ? "Quiz validé !" : "Quiz non validé."}</p>
      : completed && <p>Quiz validé.</p>}</div>
    {error && <p role="alert">{error}</p>}
    {screen.error && <p role="alert">{screen.error}</p>}
    {attempt && <>
      <p>{retryLocked ? "Tu peux reprendre le quiz à partir du " +
        new Date(attempt.retryAt).toLocaleString("fr-FR", {dateStyle:"long", timeStyle:"short"}) + "."
        : chapter ? "Tu peux réessayer." : "Ton professeur prépare un nouveau quiz de reprise."}</p>
      {!chapter && <button className="btn primary" disabled>Prendre un autre quiz</button>}
      {!retryLocked && <button className="btn" onClick={() => setReload(value => value + 1)}>Actualiser</button>}
    </>}
    {retake && !chapter && <>
      <p>Ton nouveau quiz est prêt.</p>
      <button className="btn primary" onClick={() => setRetake(null)}>Prendre un autre quiz</button>
    </>}
    {!completed && !questions && !error && !attempt && <p role="status">Chargement du quiz…</p>}
    {chapter && questions && !completed && !result && !attempt && !screen.active && <>
      <p>{questions.length} questions · Il faut au moins {threshold}/20 pour valider. En cas d’échec, reprends tous les cours du chapitre et valide à nouveau leurs quiz. Tu pourras repasser cette évaluation après 24 h.</p>
      <p>{screen.paused ? "Quiz en pause. Reviens en plein écran pour continuer." :
        "Le quiz se déroule en plein écran. Changer d’onglet ou quitter le plein écran masque les questions. Fermer la page efface les réponses en cours."}</p>
      <button className="btn primary" disabled={busy} onClick={screen.start}>
        {screen.paused ? "Reprendre en plein écran" : "Commencer en plein écran"}
      </button>
    </>}
    {questions && !completed && !result?.passed && !attempt && (chapter || !retake) &&
      <form hidden={chapter && !screen.active} key={version} onSubmit={submit}>
      <p>Note minimale pour valider le quiz · {threshold}/20.</p>
      {questions.map(({ question, options, points = 1 }, index) => <fieldset key={index} disabled={busy}>
        <legend>{index + 1}. <MathText>{question}</MathText> · {points.toLocaleString("fr-FR")} pt{points>1?"s":""}</legend>
        {options.map((option, value) => <label key={option}>
          <input type="radio" name={"question-" + index} value={value} required /><span className="answer-text"><MathText>{option}</MathText></span>
        </label>)}
      </fieldset>)}
      <button className="btn primary" disabled={busy}>{busy ? "Correction…" : "Valider mes réponses"}</button>
    </form>}
  </div>;
}

function CourseSupport({ subjectId, lesson }) {
  const [published, setPublished] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ subjectId, stepId:lesson.id });
    api("student-lesson?" + params).then(data => {
      if (active) setPublished(data.lesson);
    }).catch(e => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, [subjectId, lesson.id, lesson.group]);
  if (!published) return error ? <p role="alert">{error}</p> : <p role="status">Chargement du cours…</p>;
  const { pdf, image, video } = published?.resources ?? {};
  return <>
    {pdf && <a href={pdf.url} target="_blank" rel="noreferrer">Ouvrir le support PDF ↗</a>}
    {image && <img className="path-media" src={image.url} alt={"Support du cours : " + lesson.title}/>}
    {video && <video className="path-media" src={video.url} controls preload="metadata" aria-label={"Vidéo : " + lesson.title}/>}
    {published?.text && <p className="path-lesson-text"><MathText>{published.text}</MathText></p>}
  </>;
}

function CourseWindow({resumeStep,subject,profile,curriculum,onQuizPassed,onBack}) {
  const [expanded,setExpanded]=useState(resumeStep?.chapter ?? null);
  const [lessonId,setLesson]=useState(resumeStep?.lesson ?? null);
  const [quizId,setQuiz]=useState(resumeStep && !resumeStep.lesson ? resumeStep.chapter : null);
  const states=pathStepStates(profile.courseTracking?.[subject.id], curriculum);
  return <div className="course-detail"><button className="text-link course-back" onClick={onBack}>← Retour à mes cours</button>
    <div className="quiz-subject" style={{background:subject.color}}><CourseArt subject={subject}/><h1>{subject.name}</h1></div>
    <CourseProgress subject={subject} profile={profile} curriculum={curriculum}/>
    {curriculum.length>0 && <p>Pour ouvrir le cours suivant, réussis le quiz de fin de cours avec la note minimale affichée. L’entraînement ne valide pas le cours.</p>}
    {curriculum.map((chapter,i)=>{
      const chapterQuiz=states[chapter.id];
      const state=chapter.lessons.some(lesson=>states[lesson.id]==="current")?"current":chapterQuiz;
      const open=expanded===chapter.id && state!=="locked";
      return <section key={chapter.id}><Step state={state} open={open} onClick={()=>{setExpanded(open?null:chapter.id);setLesson(null);setQuiz(null);}}>Chapitre {i+1} · <MathText>{chapter.title}</MathText></Step>
      {open && <div className="path-lessons">
        {chapter.content && <p style={{whiteSpace:"pre-wrap"}}><MathText>{chapter.content}</MathText></p>}
        {!chapter.lessons.length && <p>Aucun cours disponible dans ce chapitre.</p>}
        {chapter.lessons.map((l,j)=>{
        const status=states[l.id];
        const show=lessonId===l.id && status!=="locked";
        return <div key={l.id}>
          {l.group && l.group!==chapter.lessons[j-1]?.group && <h3 className="path-group-label">Étape {l.group}</h3>}
          <Step state={status} open={show} onClick={()=>{setLesson(show?null:l.id);setQuiz(null);}}>Cours {j+1} · <MathText>{l.title}</MathText></Step>
          {show && <div className="path-content"><CourseSupport subjectId={subject.id} lesson={l}/><Practice key={l.id} subjectId={subject.id} stepId={l.id}/>
          {quizId===l.id ? <PathQuiz subjectId={subject.id} stepId={l.id} kind="lesson" onQuizPassed={onQuizPassed}/>
            : status==="current" && l.hasQuiz && <button className="btn primary" onClick={()=>setQuiz(l.id)}>Passer le quiz du cours</button>}
          {status==="current" && !l.hasQuiz && <p>Ton professeur doit encore ajouter le quiz de ce cours. Le cours suivant restera verrouillé jusque-là.</p>}</div>}</div>;
      })}
        {chapter.lessons.length > 0 && chapterQuiz === "current" && chapter.hasQuiz === false && <p>Quiz en attente de publication par ton professeur.</p>}
        {chapter.lessons.length > 0 && chapterQuiz !== "locked" && chapter.hasQuiz !== false && <Step state={chapterQuiz} open={quizId===chapter.id} onClick={()=>{setLesson(null);setQuiz(quizId===chapter.id?null:chapter.id);}}>{chapterQuiz === "done" ? "Quiz de fin de chapitre" : "Passer le quiz du chapitre"}</Step>}
        {chapterQuiz!=="locked" && quizId===chapter.id && <div className="path-content">
          <PathQuiz subjectId={subject.id} stepId={chapter.id} kind="chapter" completed={chapterQuiz==="done"} onQuizPassed={onQuizPassed}/>
        </div>}
      </div>}</section>;
    })}</div>;
}

export function Evaluations({paths,pathError,profile,onQuizPassed}){
  const [opened,select]=useState(null);
  const [filter,setFilter]=useState(null);
  const chosen=studentSubjects.find(subject=>subject.id===filter);
  const groups=(chosen?[chosen]:studentSubjects).flatMap(subject=>{
    const chapters=paths?.[subject.id] || [];
    const quizzes=chapterEvaluations(chapters);
    const states=pathStepStates(profile.courseTracking?.[subject.id],chapters);
    return quizzes.length ? [{subject,quizzes,states}] : [];
  });
  const quizzes=groups.flatMap(group=>group.quizzes.map(q=>group.states[q.id]));
  return <section className="course-detail quiz-directory">
    <StudentBanner section="evaluations">
      {quizzes.length>0 && <>{quizzes.filter(state=>state==="done").length} / {quizzes.length} {quizzes.length===1?"évaluation validée":"évaluations validées"} · {chosen?.name??"Toutes les matières"}</>}
    </StudentBanner>
    {pathError && <p role="alert">{pathError}</p>}
    {!paths && !pathError && <p>Chargement des évaluations…</p>}
    {paths && <div className="subject-filters" role="group" aria-label="Filtrer les évaluations par matière">
      {[{id:null,name:"Toutes les matières"},...studentSubjects].map(({id,name})=>{
        const active=id===(chosen?.id??null);
        return <button key={id??"all"} className={active?"chip selected":"chip"} aria-pressed={active}
          onClick={()=>{if(!active){select(null);setFilter(id)}}}>{name}</button>;
      })}
    </div>}
    {paths && !pathError && !groups.length && <p role="status">Aucune évaluation de chapitre publiée {chosen?"en "+chosen.name:"pour ton niveau"} pour le moment.</p>}
    {groups.map(({subject,quizzes,states})=><article className="aside-box" key={subject.id}>
      <div className="quiz-subject" style={{background:subject.color}}>
        <CourseArt subject={subject}/><h2>{subject.name}</h2>
        <b>{quizzes.filter(q=>states[q.id]==="done").length} / {quizzes.length}</b>
      </div>
      {quizzes.map(quiz=>{
        const state=states[quiz.id];
        const key=subject.id+"/"+quiz.id;
        return <div key={key} className="evaluation-row">
          <div className="quiz-name"><small>Fin de chapitre</small>
            <h3><MathText>{quiz.title}</MathText></h3></div>
          {state==="current" ? <button className="btn primary" onClick={()=>select(opened===key?null:key)}>
            {opened===key?"Fermer":"Ouvrir l’évaluation"}</button>
            : <span className={state==="done"?"tag mint":"tag"}>{state==="done"?"Validée":"Verrouillée"}</span>}
          {opened===key && state!=="locked" && <PathQuiz subjectId={subject.id} stepId={quiz.id}
            kind="chapter" completed={state==="done"} onQuizPassed={onQuizPassed}/>}
        </div>;
      })}
    </article>)}
  </section>;
}

export function Courses({ resumeStep, paths, pathError, profile, selectedId, onSelect, onQuizPassed }) {
  const [filter, setFilter] = useState("all");
  const available = studentSubjects;
  const selected = available.find(subject => subject.id === selectedId);
  const returnTo = useRef(null);
  const shown = available.some(s => s.id === filter) ? available.filter(s => s.id === filter) : available;
  if (!paths) return <section id="courses"><StudentBanner section="courses"/>
    {pathError ? <p role="alert">{pathError}</p> : <p role="status">Chargement de tes cours…</p>}
  </section>;
  if (!available.length) return <section id="courses" className="course-detail">
    <StudentBanner section="courses"/><p>Aucune matière n’est encore associée à ton niveau.</p>
  </section>;
  const totals = available.map(s => chapterProgress(paths[s.id] ?? [], profile.courseTracking?.[s.id]));
  const chapterCount = totals.reduce((sum, item) => sum + item.total, 0);
  const completedCount = totals.reduce((sum, item) => sum + item.done, 0);
  if (selected) return <section id="courses"><CourseWindow resumeStep={resumeStep} key={selected.id} subject={selected} profile={profile} curriculum={paths[selected.id]??[]} onQuizPassed={onQuizPassed} onBack={() => { onSelect(null); requestAnimationFrame(() => document.getElementById(returnTo.current)?.focus()); }} /></section>;
  return <section id="courses" className="courses-page">
    <StudentBanner section="courses">
      {available.length} matière{available.length>1?"s":""}{chapterCount>0 && <> · {completedCount} / {chapterCount} {chapterCount===1?"chapitre validé":"chapitres validés"}</>}
    </StudentBanner>
    <div className="subject-filters" aria-label="Filtrer les matières"><button className={`chip ${filter === "all" ? "selected" : ""}`} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Toutes les matières</button>{available.map(subject => <button key={subject.id} className={`chip ${filter === subject.id ? "selected" : ""}`} aria-pressed={filter === subject.id} onClick={() => setFilter(subject.id)}>{subject.name}</button>)}</div>
    <div className="course-grid">{shown.map(subject => <article className="course-card" key={subject.id}><div className="course-thumbnail" style={{background:subject.color}}><CourseArt subject={subject} /></div><div className="course-card-body"><h3>{subject.name}</h3><CourseProgress subject={subject} profile={profile} curriculum={paths[subject.id]} /><button id={`open-${subject.id}`} aria-label={`Ouvrir l’espace ${subject.name}`} onClick={() => { returnTo.current = `open-${subject.id}`; onSelect(subject.id); window.scrollTo({ top: 0, behavior: "instant" }); }}>{paths[subject.id]?.length ? "Voir les chapitres" : "Ouvrir la matière"} <span aria-hidden="true">↗</span></button></div></article>)}</div>

  </section>;
}

// La consultation seule ne valide pas une ressource pédagogique.
function chapterProgress(chapters, tracking) {
  const validated = new Set(tracking?.completedChapters ?? []);
  const done = chapters.filter(chapter => validated.has(chapter.id)).length;
  const total = chapters.length;
  return {done, total, percent: total ? Math.round(done * 100 / total) : 0};
}

export function CourseProgress({ subject, profile, curriculum = [] }) {
  const {done, total, percent} = chapterProgress(curriculum, profile.courseTracking?.[subject.id]);
  return <div className="course-progress"><div className="course-progress-label"><span>Ma progression</span><strong>{percent} %</strong></div><div className="progress" role="progressbar" aria-label={"Progression : " + subject.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: percent + "%" }} /></div><small>{total ? done + " / " + total + (total===1 ? " chapitre validé" : " chapitres validés") : "Aucun chapitre disponible"}</small></div>;
}
