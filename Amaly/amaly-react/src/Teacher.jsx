import MathText from "./MathText";
import Messages from "./Messages";
import {useLifeAlerts} from "./Life";
import Reports from "./Reports";
import ChapterPublisher from "./ChapterPublisher";
import React, { useEffect, useRef, useState } from "react";
import { api } from "./Auth";
import Books from "./Books";
import { AccountTools, PublishGrade } from "./Grades";
import { Modal } from "./components";
import WorkspaceHeader from "./WorkspaceHeader";
import QuizEditor, { blankQuiz } from "./QuizEditor";
import { TeacherRequests, useHelpRequests } from "./HelpRequests";
import "./teacher.css";
import {TeacherHome,TeacherBanner,LevelArt,Illustration} from "./TeacherDesk";
import "./teacher-desk.css";
import "./path.css";
import CourseArt from "./CourseArt";
import { subjects } from "./curriculum";
import "./teacher-catalog.css";

const pages = [
  ["home", "Accueil"], ["courses", "Cours"], ["evaluations", "Évaluations"],
  ["books", "Bibliothèque"], ["classes", "Niveaux"], ["reports","Bulletins"], ["requests", "Demandes"], ["messages","Messagerie"]
];
const pageIds = new Set([...pages.map(([id]) => id), "notes"]);
const currentPage = () => pageIds.has(location.hash.slice(1)) ? location.hash.slice(1) : "home";
const resources = [
  ["pdf", "PDF", "application/pdf"], ["image", "Image", "image/png,image/jpeg,image/webp,image/gif"],
  ["video", "Vidéo", "video/mp4,video/webm"]
];
const date = timestamp => new Date(timestamp).toLocaleDateString("fr-FR", { dateStyle: "long" });

function TeacherClasses({ directory, initialClassId }) {
  // Fiches de classe et liste des élèves adaptées de madrassati-maak-amaly/web/school-teacher.js.
  const [selected, setSelected] = useState(initialClassId ?? null);
  const [query, setQuery] = useState("");
  const room = directory.classes.find(item => item.id === selected);
  const key = value => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("fr");
  const roster = directory.students.filter(student => student.classId === selected && key(student.name).includes(key(query)));
  if (room) return <section>
    <button className="text-link" onClick={() => { setSelected(null); setQuery(""); }}>← Mes niveaux</button>
    <h2 className="desk-title">{room.name} · Mes élèves</h2>
    <div className="aside-box accountform">
      <label>Rechercher un élève<input type="search" value={query} onChange={event => setQuery(event.target.value)}/></label>
      <p role="status">{roster.length} élève{roster.length > 1 ? "s" : ""}</p>
      {roster.length ? <ul className="teacher-roster">{roster.map(student => <li key={student.id}>
        <span className="avatar" aria-hidden="true">{student.name[0]}</span>
        <strong>{student.name}</strong><span className="tag mint">{room.name}</span>
      </li>)}</ul> : <p>{query ? "Aucun élève ne correspond à la recherche." : "Aucun élève inscrit dans ce niveau."}</p>}
    </div>
  </section>;
  return <section>

    {directory.classes.length ? <div className="class-grid">{directory.classes.map(item => {
      const count = directory.students.filter(student => student.classId === item.id).length;
      return <article key={item.id} className="aside-box">
        <LevelArt room={item}/>
        <h2>{item.name}</h2>
        <p>{count} élève{count > 1 ? "s" : ""}</p>
        <button className="btn" onClick={() => setSelected(item.id)}>Voir les élèves</button>
      </article>;
    })}</div> : <p>Aucun niveau ne vous est attribué.</p>}
  </section>;
}

function StepEditor({ room, editor, onSave, onClose }) {
  const { item, chapter, groupCount } = editor;
  const needsQuiz = !!chapter && !item?.quiz;
  const [quizStep,setQuizStep] = useState(false);
  const heading = useRef(null);
  useEffect(()=>{
    if (needsQuiz) heading.current?.scrollIntoView({block:"start"});
  },[quizStep,needsQuiz]);
  const [quiz, setQuiz] = useState(blankQuiz);
  const [generating, setGenerating] = useState(false);
  const [title, setTitle] = useState(item?.title ?? "");
  const [content, setContent] = useState(item?.text ?? item?.content ?? "");
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  async function coach(){
    if(!title.trim())return setError("Indiquez le titre à préparer.");
    setBusy(true);setError("");
    try{
      const result=await api("coach",{room:room.id,subject:room.subject,kind:chapter?"lesson":"chapter",title,content});
      if(!content||window.confirm("Remplacer le texte actuel par le brouillon proposé ?"))setContent(result.answer);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const titleInput = useRef(null);
  const attachments = useRef(null);

  useEffect(() => {
    if (!editor.focus) return;
    const target = editor.focus === "resource" ? attachments.current : titleInput.current;
    target?.focus();
    target?.scrollIntoView({ block: "center" });
  }, [editor.focus]);

  async function submit(event) {
    event.preventDefault();
    if (busy || generating) return;
    if (needsQuiz && !quizStep) {
      if (!title.trim()) return setError("Indiquez un titre pour le cours.");
      setError("");
      setQuizStep(true);
      return;
    }
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      classId: room.id, subjectId: room.subject, parentId: chapter?.id ?? null, id: item?.id, title, content,
      ...(needsQuiz && { quiz }),
      group: Number(form.get("group")), remove: form.getAll("remove")
    };
    const request = new FormData();
    request.set("payload", JSON.stringify(payload));
    for (const [kind] of resources) {
      const file = form.get(kind);
      if (file?.size) request.set(kind, file);
    }
    try {
      const response = await fetch("/api/teacher/path", { method: "POST", body: request });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      onSave(result.chapters);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="path-content">
    <h2 ref={heading} className="course-heading">{quizStep ? <MathText>{title}</MathText> : (item ? "Modifier" : "Ajouter") + (chapter ? " un cours" : " un chapitre")}</h2>
    {needsQuiz && <div className="course-steps">
      <span aria-current={!quizStep ? "step" : undefined}>1 · Cours</span>
      <span aria-current={quizStep ? "step" : undefined}>2 · Quiz final</span>
    </div>}
    <form className="accountform teacher-editor" onSubmit={submit}>
      <fieldset disabled={busy} hidden={quizStep}>
        <label>Titre<input ref={titleInput} required maxLength={150} value={title} onChange={event => setTitle(event.target.value)}/></label>
        {chapter && <label>Étape du parcours<select name="group" defaultValue={editor.group}>
          {Array.from({length: groupCount}, (_, i) => <option key={i+1} value={i+1}>Étape {i+1}</option>)}
        </select></label>}
        <label>{chapter ? "Contenu du cours" : "Objectifs ou contenu du chapitre"}
          <textarea maxLength={10000} rows={4} value={content} onChange={event => setContent(event.target.value)}/>
        </label>
        <MathText preview>{content}</MathText>
        <button type="button" className="btn" onClick={coach}>Préparer avec Amaly</button>

        {chapter && <details className="course-files" open={editor.focus==="resource" || !!item}>
          <summary>Supports facultatifs · PDF, image ou vidéo</summary>
          <fieldset ref={attachments} tabIndex={-1} className="teacher-attachments"><legend>Supports du cours · 40 Mo par fichier</legend>
          {resources.map(([kind, label, accept]) => <div key={kind}>
            <label>{label}<input type="file" name={kind} accept={accept}/></label>
            {item?.resources[kind] && <>
              <a href={item.resources[kind].url} target="_blank" rel="noreferrer">{item.resources[kind].name} ↗</a>
              <label className="teacher-checkbox"><input type="checkbox" name="remove" value={kind}/> Retirer ce support</label>
            </>}
          </div>)}
        </fieldset></details>}
      </fieldset>
      {needsQuiz ? quizStep && <fieldset disabled={busy}>
          <QuizEditor quiz={quiz} onChange={setQuiz} onGenerating={setGenerating}
            generationContext={() => ({ classId:room.id, subjectId:room.subject, title })}/>
        </fieldset> : <p>{item?.quiz ? "Le quiz publié reste inchangé." : "Créez le bilan du chapitre après avoir ajouté ses cours."}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="teacher-toolbar">
        <button type="button" className="btn" disabled={busy || generating} onClick={quizStep ? ()=>{setError("");setQuizStep(false)} : onClose}>{quizStep ? "← Retour au cours" : "Annuler"}</button>
        <button className="btn primary" disabled={busy || generating}>{busy ? "Enregistrement…" : needsQuiz ? quizStep ? "Publier le cours et son quiz" : "Continuer vers le quiz →" : "Enregistrer"}</button>
      </div>
    </form>
  </div>;
}

function CourseQuickAction({ action, chapters, onChoose, onClose }) {
  const addingCourse = action === "course";
  const hasLessons = chapters.some(chapter => chapter.lessons.length > 0);
  return <section className="aside-box teacher-quick-action">
    <div className="teacher-toolbar">
      <h2>{addingCourse ? "Ajouter un cours" : "Ajouter une ressource"}</h2>
      <button className="text-link" onClick={onClose}>Fermer</button>
    </div>
    {addingCourse && !chapters.length && <p>Créez d’abord un chapitre dans cette matière.</p>}
    {!addingCourse && !hasLessons && <p>Créez d’abord un cours dans cette matière.</p>}
    {(addingCourse ? chapters.length > 0 : hasLessons) && <form className="accountform" onSubmit={event => {
      event.preventDefault();
      onChoose(new FormData(event.currentTarget).get("target"));
    }}>
      <label htmlFor="teacher-quick-target">{addingCourse ? "Chapitre" : "Cours"}</label>
      <select id="teacher-quick-target" name="target" required defaultValue="">
        <option value="">{addingCourse ? "Choisir un chapitre" : "Choisir un cours"}</option>
        {addingCourse ? chapters.map(chapter => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)
          : chapters.filter(chapter => chapter.lessons.length).map(chapter => <optgroup key={chapter.id} label={chapter.title}>
            {chapter.lessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
          </optgroup>)}
      </select>
      <button className="btn primary">Continuer</button>
    </form>}
  </section>;
}

function EvaluationQuiz({scopes, onClose}) {
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState("");
  const [path, setPath] = useState(null);
  const levels = [...new Map(scopes.map(s=>[s.id,s])).values()].sort((a,b)=>a.level-b.level);
  const choices = scopes.filter(s=>s.id===level);
  const room = choices.find(s=>s.subject===subject);
  useEffect(()=>{
    if (!level || !subject) return;
    let active = true;
    api("teacher/path?" + new URLSearchParams({classId:level,subjectId:subject}))
      .then(data=>{ if(active) setPath(data); })
      .catch(error=>{ if(active) setPath({error:error.message}); });
    return ()=>{ active=false; };
  },[level,subject]);

  if(notice) return <section className="aside-box">
    <h2 role="status">{notice}</h2>
    <button className="btn primary" onClick={onClose}>Retour aux évaluations</button>
  </section>;
  return <section className="aside-box">
    {!writing && <div className="accountform quiz-destination">
      <label>Niveau<select value={level} onChange={e=>{
        setLevel(e.target.value === "" ? "" : Number(e.target.value)); setSubject(""); setPath(null);
      }}>
        <option value="">Choisir un niveau</option>
        {levels.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select></label>
      <label>Matière<select disabled={!level} value={subject} onChange={e=>{
        setSubject(e.target.value); setPath(null);
      }}>
        <option value="">Choisir une matière</option>
        {choices.map(s=><option key={s.subject} value={s.subject}>{s.subjectName}</option>)}
      </select></label>
    </div>}
    {room && !path && <p role="status">Chargement des chapitres…</p>}
    {path?.error && <p role="alert">{path.error}</p>}
    {room && path?.chapters
      ? <ChapterPublisher room={room} chapters={path.chapters} onWriting={setWriting}
          onClose={onClose} returnLabel="Retour aux évaluations"
          onPublish={(_,chapter,label)=>setNotice("Quiz publié · "+label)}/>
      : <button className="btn" onClick={onClose}>Retour aux évaluations</button>}
  </section>;
}

function CourseCatalog({classes,initialAction}) {
  const [levelId,setLevel] = useState(null);
  const [subjectId,setSubject] = useState(null);
  const levels = [...new Map(classes.map(item=>[item.id,item])).values()].sort((a,b)=>a.level-b.level);
  const level = levels.find(item=>item.id===levelId);
  const choices = classes.filter(item=>item.id===level?.id);
  const room = choices.find(item=>item.subject===subjectId);
  const action = {course:"Ajouter un cours",quiz:"Créer un quiz",resource:"Ajouter une ressource"}[initialAction];

  function choose(id,subject=null) {
    setLevel(id);
    setSubject(subject);
    window.scrollTo(0,0);
  }
  function trail(disabled=false) {
    return <div className="catalog-trail" role="group" aria-label="Parcours des cours">
      <button disabled={disabled} onClick={()=>choose(null)}>Mes niveaux</button>
      {level && <><span aria-hidden="true">›</span>{room
        ? <button disabled={disabled} onClick={()=>choose(level.id)}>{level.name}</button>
        : <strong>{level.name}</strong>}</>}
      {room && <><span aria-hidden="true">›</span><strong>{room.subjectName}</strong></>}
    </div>;
  }
  if(!levels.length)return <p className="desk-empty">Aucune matière ne vous est attribuée pour le moment.</p>;
  if(room)return <CoursePlanner key={room.id+"/"+room.subject} room={room} trail={trail} initialAction={initialAction}/>;
  return <section className="teacher-catalog">
    {level && trail()}
    <h2>{action ? action+" · " : ""}{level?"Choisir une matière":"Choisir un niveau"}</h2>
    <div className="catalog-grid">
      {level ? choices.map(item=>{
        const subject=subjects.find(s=>s.id===item.subject) || {id:"extra",color:"#e5dafa"};
        return <button className="catalog-card" key={item.subject} onClick={()=>choose(level.id,item.subject)}>
          <span className="catalog-art" style={{background:subject.color}}><CourseArt subject={subject}/></span>
          <strong>{item.subjectName}</strong><span className="catalog-link">Voir les chapitres <span aria-hidden="true">→</span></span>
        </button>;
      }) : levels.map(item=>{
        const count=classes.filter(s=>s.id===item.id).length;
        return <button className="catalog-card" key={item.id} onClick={()=>choose(item.id)}>
          <span className="catalog-level"><Illustration id="classes"/><span>{count} matière{count>1?"s":""}</span></span>
          <strong>{item.name}</strong><span className="catalog-link">Voir les matières <span aria-hidden="true">→</span></span>
        </button>;
      })}
    </div>
  </section>;
}

function CoursePlanner({room,trail,initialAction}) {
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState("");
  const [quizTarget,setQuizTarget] = useState(null);
  const [quickAction, setQuickAction] = useState(initialAction);
  const [chapters, setChapters] = useState(null);
  const [openChapter, setOpenChapter] = useState();
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api("teacher/path?" + new URLSearchParams({classId:room.id,subjectId:room.subject})).then(result => {
      if (active) {
        setError("");
        setChapters(result.chapters);
        setOpenChapter(previous=>previous===undefined ? result.chapters[0]?.id ?? null : previous);
      }
    }).catch(e => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, [room]);

  async function rearrange(payload) {
    setBusy(true);
    setError("");
    try {
      const data = await api("teacher/path", { classId:room.id, subjectId:room.subject, ...payload });
      setChapters(data.chapters);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function editLesson(chapter, item, group, focus) {
    const lastGroup = Math.max(0, ...chapter.lessons.map(lesson => lesson.group));
    setEditor({ chapter, item, group, focus, groupCount: Math.min(99, lastGroup + 1) });
  }

  function startQuickAction(id) {
    const addingCourse = quickAction === "course";
    const chapter = chapters.find(item => addingCourse ? item.id === id : item.lessons.some(lesson => lesson.id === id));
    if (!chapter) return;
    const lesson = chapter.lessons.find(item => item.id === id);
    const nextGroup = Math.min(99, Math.max(0, ...chapter.lessons.map(item => item.group)) + 1);
    setOpenChapter(chapter.id);
    editLesson(chapter, lesson, lesson?.group ?? nextGroup, quickAction);
    setQuickAction(null);
  }


  return <section className="course-detail teacher-planner">
    {trail(!!editor || busy || writing)}
    <div className="teacher-toolbar planner-tools">
      <div className="catalog-total"><h2>Chapitres et cours</h2>
        {chapters && <span>{chapters.length} chapitre{chapters.length>1?"s":""} · {chapters.reduce((n,c)=>n+c.lessons.length,0)} cours</span>}
      </div>
      <button className="btn primary" disabled={!chapters || !!editor || busy || !!quickAction} onClick={() => setEditor({})}>Ajouter un chapitre</button>
      <button className="btn primary" disabled={!chapters || !!editor || busy || !!quickAction}
        onClick={() => { setNotice(""); setQuizTarget(null); setQuickAction("quiz"); }}>Créer un quiz</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!chapters && !error && <p role="status">Chargement du parcours…</p>}
    {notice && <p role="status" className="path-content">{notice}</p>}
    {chapters?.length===0&&!editor&&!quickAction&&<div className="desk-empty"><h3>Votre premier chapitre</h3><p>Ajoutez un chapitre pour y organiser vos cours. Chaque quiz de passage débloque le cours suivant.</p></div>}
    {quickAction === "quiz" && chapters && <ChapterPublisher initialTarget={quizTarget} onWriting={setWriting} room={room} chapters={chapters}
      onClose={() => { setWriting(false); setQuickAction(null); }} onPublish={(items, chapter, label) => {
        setWriting(false); setChapters(items); setQuickAction(null); setOpenChapter(chapter.id);
        setNotice("Quiz publié · " + label);
      }}/>}
    {quickAction !== "quiz" && quickAction && chapters && !editor && <CourseQuickAction action={quickAction} chapters={chapters}
      onChoose={startQuickAction} onClose={() => setQuickAction(null)}/>}
    {editor && !editor.chapter && !editor.item && <StepEditor room={room} editor={editor}
      onSave={updated => { setChapters(updated); setEditor(null); }} onClose={() => setEditor(null)}/>}
    {quickAction !== "quiz" && chapters?.map((chapter, index) => {
      const open = openChapter === chapter.id;
      const groups = [...new Set(chapter.lessons.map(lesson => lesson.group))];
      return <section key={chapter.id} className="teacher-chapter">
        <div className="teacher-chapter-heading">
          <button className="path-step current" aria-expanded={open} disabled={!!editor && !open || busy} onClick={() => {
            if (!editor) setOpenChapter(open ? null : chapter.id);
          }}><span className="path-circle" aria-hidden="true">{index + 1}</span><strong><MathText>{chapter.title}</MathText></strong>
            <small>{chapter.lessons.length ? chapter.lessons.length + " cours" : "Aucun cours"} · {chapter.quiz ? "Quiz publié" : "Sans quiz"}</small>
          </button>
          <div className="teacher-order">
            <button className="btn" aria-label={"Monter " + chapter.title} disabled={!!editor || busy || index === 0} onClick={() => rearrange({action:"move", id:chapter.id, direction:-1})}>↑</button>
            <button className="btn" aria-label={"Descendre " + chapter.title} disabled={!!editor || busy || index === chapters.length - 1} onClick={() => rearrange({action:"move", id:chapter.id, direction:1})}>↓</button>
          </div>
        </div>
        {open && <div className="path-lessons">
          <div className="teacher-toolbar">
            <button className="btn" disabled={!!editor} onClick={() => setEditor({item:chapter})}>Modifier le chapitre</button>
            <button className="btn primary" disabled={!!editor} onClick={() => editLesson(chapter, null, Math.min(99, Math.max(0,...groups) + 1))}>Ajouter un cours</button>
          </div>
          {editor?.item?.id === chapter.id && <StepEditor room={room} editor={editor}
            onSave={updated => { setChapters(updated); setEditor(null); }} onClose={() => setEditor(null)}/>}
          {groups.map(group => <section key={group} className="teacher-group">
            <div className="teacher-toolbar"><h3>Étape {group}</h3><button className="text-link" disabled={!!editor}
              onClick={() => editLesson(chapter, null, group)}>Ajouter un cours à cette étape</button></div>
            {chapter.lessons.filter(lesson => lesson.group === group).map(lesson => <div key={lesson.id}>
              <div className="teacher-lesson-row">
                <button className="path-step done" disabled={!!editor || busy} onClick={() => editLesson(chapter, lesson, group)}>
                  <strong><MathText>{lesson.title}</MathText></strong><small>{lesson.quiz ? "Quiz publié" : "Quiz obligatoire à ajouter"} · Modifier</small>
                </button>
                <button className="btn" disabled={!!editor || busy} onClick={()=>{setQuizTarget({chapter:chapter.id,lesson:lesson.id});setQuickAction("quiz")}}>{lesson.quiz ? "Modifier le quiz du cours" : "Créer le quiz du cours"}</button>
                <label className="teacher-group-picker">Étape <select aria-label={"Étape de " + lesson.title} value={group}
                  disabled={!!editor || busy} onChange={event => rearrange({
                    action:"group", id:lesson.id, group:Number(event.target.value)
                  })}>
                  {Array.from({length:Math.min(99, Math.max(...groups) + 1)}, (_, i) =>
                    <option key={i+1} value={i+1}>{i+1}</option>)}
                </select></label>
              </div>
              {editor?.item?.id === lesson.id && <StepEditor room={room} editor={editor}
                onSave={updated => { setChapters(updated); setEditor(null); }} onClose={() => setEditor(null)}/>}
            </div>)}
          </section>)}
          {editor?.chapter?.id === chapter.id && !editor.item && <StepEditor room={room} editor={editor}
            onSave={updated => { setChapters(updated); setEditor(null); }} onClose={() => setEditor(null)}/>}
        </div>}
      </section>;
    })}
  </section>;
}

function ReplacementEditor({ failure, onSave, onClose }) {
  const [quiz, setQuiz] = useState(blankQuiz);
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (generating) return;
    setBusy(true);
    setError("");
    try {
      const data = await api("teacher/replacement", {
        classId:failure.classId, subjectId:failure.subjectId, stepId:failure.stepId, studentId:failure.studentId, failedAt:failure.failedAt, quiz
      });
      onSave(data.failures);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="path-content">
    <h3>Quiz de reprise pour {failure.studentName}</h3>
    <form className="accountform teacher-editor" onSubmit={submit}>
      <fieldset disabled={busy}>
        <QuizEditor quiz={quiz} onChange={setQuiz} onGenerating={setGenerating} generationContext={() => ({classId:failure.classId,subjectId:failure.subjectId,title:failure.title,kind:failure.kind})}/>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="teacher-toolbar">
        <button type="button" className="btn" disabled={busy} onClick={onClose}>Annuler</button>
        <button className="btn primary" disabled={busy || generating}>Enregistrer le quiz de reprise</button>
      </div>
    </form>
  </div>;
}

function Evaluations() {
  const [failures, setFailures] = useState(null);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api("teacher/evaluations").then(data => {
      if (active) setFailures(data.failures);
    }).catch(e => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, []);
  const groups = new Map();
  for (const failure of failures ?? []) {
    const key = failure.classId + "/" + failure.subjectId + "/" + failure.stepId;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(failure);
  }
  return <section>

    {error && <p role="alert">{error}</p>}
    {!failures && !error && <p role="status">Chargement…</p>}
    {failures?.length === 0 && <div className="desk-empty"><h3>Aucune reprise en attente</h3><p>Les quiz à repasser apparaîtront ici, regroupés par matière et par niveau.</p></div>}
    <div className="teacher-evaluations">{[...groups].map(([key, entries]) => {
      const [first] = entries;
      return <article key={key} className="aside-box">
        <span className="eyebrow">{first.className} · {first.subjectName} · {first.kind === "chapter" ? "Chapitre" : "Cours"}</span>
        <h2><MathText>{first.title}</MathText></h2>
        {entries.map(failure => <div className="teacher-failure" key={failure.studentId}>
          <div><strong>{failure.studentName}</strong><p>{failure.score.toLocaleString("fr-FR", {maximumFractionDigits:2})}/20 · Reprise à partir du {date(failure.retryAt)}</p></div>
          <button className="btn" disabled={!!editor} onClick={() => setEditor(failure)}>
            {failure.replacement ? "Remplacer le quiz de reprise" : "Créer un quiz de reprise"}
          </button>
          {editor === failure && <ReplacementEditor failure={failure} onClose={() => setEditor(null)}
            onSave={updated => { setFailures(updated); setEditor(null); }}/>}
        </div>)}
      </article>;
    })}</div>
  </section>;
}

export default function Teacher({ user, onLogout }) {
  const [page, setPage] = useState(currentPage);
  const [directory, setDirectory] = useState(null);
  const alerts = (directory?.alerts ?? []).map(row => ({
    ...row, subjectAlert:true, seen:localStorage.getItem(row.id)==="read",
    title:row.studentName+" · "+row.subjectName+" · "+row.score.toLocaleString("fr-FR",{maximumFractionDigits:2})+"/20 sous le seuil de "+row.minimum+"/20"
  }));
  const [error, setError] = useState("");
  const [account, setAccount] = useState(false);
  const [destination, setDestination] = useState(null);
  const requests = useHelpRequests();
  const life=useLifeAlerts();
  useEffect(() => {
    const change = () => setPage(currentPage());
    window.addEventListener("hashchange", change);
    let active = true;
    const refresh = () => api("teacher/classes").then(data => {
      if (active) {setDirectory(data);setError("")}
    }).catch(e => {
      if (active) setError(e.message);
    });
    refresh(); window.addEventListener("focus",refresh);
    const timer = setInterval(()=>{if(!document.hidden) refresh()},60000);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus",refresh); window.removeEventListener("hashchange", change); };
  }, []);
  function navigate(id, destination = null) {
    if(id==="courses" && page==="courses"){ window.scrollTo(0,0); return; }
    setDestination(destination);
    location.hash = id;
    setPage(id);
    window.scrollTo(0, 0);
  }

  return <div className="prof-space">
    <WorkspaceHeader {...{pages, page, navigate}} brandIcon="/illustrations/amaly-star.svg">
      <AccountTools name={user.name} notifications={{...requests,rows:[...alerts,...life.rows.filter(row=>row.tab==="message"),...(requests.rows??[])]}} role="Professeur"
        emptyMessage="Aucune demande d’aide pour le moment."
        notificationLabel={item => item.subjectAlert||item.life?item.title:`Demande d’aide · ${item.studentName} · ${item.subjectName}`}
        onOpenNotification={item => {
          if(item.subjectAlert){
            localStorage.setItem(item.id,"read");
            setDirectory(current=>({...current}));
            navigate("evaluations");
            return;
          }
          if(item.life){life.read(item);navigate("messages",{tab:item.tab,peer:item.peer});return}
          if (!item.seen) requests.mark(item.id);
          navigate("requests", { id: item.id });
        }}
        onLogout={onLogout} profile={() => setAccount(true)}/>
    </WorkspaceHeader>
    <main className="shell teacher-space" data-section={page}>
      {page!=="home"&&page!=="books"&&page!=="messages"&&<TeacherBanner page={page} navigate={navigate} ready={!!directory?.scopes.length} creating={destination?.createQuiz}/>}
      {page==="messages"&&<Messages initialPeer={destination?.peer}/>}
      {page==="evaluations" && alerts.length>0 && <section className="amaly-sheet">
        <h2>Moyennes de matière à examiner</h2>
        <p>Tous les chapitres sont validés. Vous décidez de la suite pour chaque élève.</p>
        <ul>{alerts.map(row=><li key={row.id}><MathText>{row.title}</MathText></li>)}</ul>
      </section>}
      {page==="home" && <TeacherHome {...{user, directory, error, navigate, requests}}/>}
      {page === "evaluations" && (destination?.createQuiz
        ? <EvaluationQuiz scopes={directory?.scopes ?? []} onClose={()=>navigate("evaluations")}/>
        : <Evaluations/>)}
      {page === "books" && <Books teacher classes={directory?.classes ?? []}/>}
      {page === "reports" && <Reports/>}
      {page === "notes" && <PublishGrade/>}
      {page === "requests" && <TeacherRequests inbox={requests} selection={destination}/>}
      {["courses", "classes"].includes(page) && (error ? <p role="alert">{error}</p>
        : !directory ? <p role="status">Chargement des niveaux…</p>
        : page === "courses" ? <CourseCatalog
          classes={directory.scopes} initialAction={destination?.courseAction}/>
          : <TeacherClasses key={destination?.classId ?? "classes"} directory={directory} initialClassId={destination?.classId}/>)}
    </main>
    {account && <Modal id="teacher-account" onClose={() => setAccount(false)}>
      <p className="eyebrow">ESPACE PROFESSEUR</p><h2 id="teacher-account-title">{user.name}</h2><p>Professeur · {user.email}</p>
      {user.school.subjects.map(subject => <span className="chip" key={subject.id}>{subject.name}</span>)}
    </Modal>}
  </div>;
}
