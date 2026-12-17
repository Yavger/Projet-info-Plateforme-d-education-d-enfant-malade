import { validChoices } from "./quizChoices.js";
import React, { useState } from "react";
import { api } from "./Auth";
import QuizEditor, { blankQuiz } from "./QuizEditor";

export default function ChapterPublisher({ returnLabel = "Retour aux cours", initialTarget, room, chapters, onClose, onPublish, onWriting }) {
  const [drafts,setDrafts]=useState([]);
  React.useEffect(()=>{
    api("teacher/path",{action:"suggestions",classId:room.id,subjectId:room.subject})
      .then(data=>setDrafts(data.drafts)).catch(e=>setError(e.message));
  },[room.id,room.subject]);
  const [kind, setKind] = useState("lesson");
  const [parent, setParent] = useState(initialTarget?.chapter || "");
  const [lesson, setLesson] = useState(initialTarget?.lesson || "");
  const [quiz, setQuiz] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = chapters.filter(c => c.lessons.length);
  const chapter = options.find(c => c.id === parent);
  const single = kind === "lesson";
  const target = single ? chapter?.lessons.find(l => l.id === lesson) : chapter;
  const label = single ? "Quiz de cours" : "Quiz de chapitre";

  function context() {
    return {kind,classId:room.id,subjectId:room.subject,title:target.title};
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !target) return;
    const invalid = quiz.findIndex(q => !q.question.trim() ||
      !validChoices(q.options.map(v => v.trim()), q.answer));
    if (invalid >= 0) return setError("Question " + (invalid+1) + " · Vérifiez les choix et la bonne réponse.");
    setBusy(true);
    setError("");
    try {
      const data = await api("teacher/path", {
        action:"publishQuiz", classId:room.id, subjectId:room.subject,
        kind, id:target.id, quiz, previousQuiz:target.quiz
      });
      onPublish(data.chapters, chapter, label + " · " + target.title);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return <section className="path-content">
    <span className="eyebrow">{room.name} · {room.subjectName}</span>
    <h2>{quiz ? label + " · " + target.title : "Créer un quiz"}</h2>
    {!quiz ? <div className="accountform teacher-editor">
      <div className="quiz-scope">
        {["lesson","chapter"].map(type => <button key={type} type="button"
          className="btn" aria-pressed={type === kind} onClick={() => setKind(type)}>
          {type === "lesson" ? "Quiz de cours" : "Quiz de chapitre"}
          <small>{type === "lesson" ? "Un seul cours" : "Bilan des cours du chapitre"}</small>
        </button>)}
      </div>
      {!options.length ? <p>Ajoutez d’abord un cours dans un chapitre.</p> : <>
        <label>Chapitre<select value={parent} onChange={e => {setParent(e.target.value); setLesson("");}}>
          <option value="">Choisir un chapitre…</option>
          {options.map(c => <option key={c.id} value={c.id}>{c.title}{!single && c.quiz ? " · Quiz publié" : ""}</option>)}
        </select></label>
        {single && <label>Cours<select disabled={!chapter} value={lesson} onChange={e => setLesson(e.target.value)}>
          <option value="">Choisir un cours…</option>
          {chapter?.lessons.map(l => <option key={l.id} value={l.id}>{l.title}{l.quiz ? " · Quiz publié" : ""}</option>)}
        </select></label>}
        {!single && chapter && <p>Bilan de fin de chapitre · {chapter.lessons.map(l => l.title).join(" · ")}</p>}
        <button className="btn primary" disabled={!target} onClick={() => {
          setQuiz(target.quiz ?? blankQuiz()); onWriting(true);
        }}>{target?.quiz ? "Modifier le quiz" : "Rédiger ou générer avec l’IA"} →</button>
      </>}
      <button className="btn" onClick={onClose}>{returnLabel}</button>
    </div> : <form className="accountform teacher-editor" onSubmit={submit}>
      <p>{single ? "Ce quiz valide uniquement ce cours." : "Ce bilan s’ouvre après validation des cours du chapitre."}
        {target.quiz && " Les validations déjà obtenues seront conservées."}</p>
      <fieldset disabled={busy}>
        {drafts.some(d=>single?d.lesson===lesson:chapter.lessons.some(l=>l.id===d.lesson))&&
          <label>Propositions des élèves · Adaptez les questions déjà vues avant publication
           <select value="" onChange={e=>{
             const draft=drafts.find(d=>d.id===e.target.value);
             if(draft&&window.confirm("Remplacer le formulaire par cette proposition à relire ?"))setQuiz(draft.quiz);
           }}>
            <option value="">Importer un entraînement…</option>
            {drafts.filter(d=>single?d.lesson===lesson:chapter.lessons.some(l=>l.id===d.lesson)).map(d=>
             <option key={d.id} value={d.id}>{d.title} · {d.quiz[0].question.slice(0,70)}</option>)}
           </select>
          </label>}
        <QuizEditor quiz={quiz} onChange={setQuiz} onGenerating={setBusy} generationContext={context}/>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="teacher-toolbar">
        <button type="button" className="btn" disabled={busy} onClick={() => {
          if (!window.confirm("Quitter sans publier les modifications ?")) return;
          setQuiz(null); setError(""); onWriting(false);
        }}>← Changer de cible</button>
        <button className="btn primary" disabled={busy}>{target.quiz ? "Remplacer le quiz" : "Publier le quiz"}</button>
      </div>
    </form>}
  </section>;
}
