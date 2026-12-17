import MathText from "./MathText";
import { flushSync } from "react-dom";
import { minChoices, maxChoices, maxQuestions, removeChoice } from "./quizChoices.js";
import React, { useState } from "react";
import { api } from "./Auth";

const blank = () => ({ question: "", options: ["", "", ""], answer: null });
export const blankQuiz = () => Array.from({ length: 5 }, blank);

export default function QuizEditor({ quiz, onChange, generationContext, onGenerating }) {
  const [current,select] = useState(0);
  const total = quiz.reduce((sum,q)=>sum + Math.round((q.points ?? 1)*100),0)/100;
  const active = Math.min(current,quiz.length-1);
  const [busy, setBusy] = useState(false);
  const [prompt,setPrompt]=useState("");
  const [count,setCount] = useState(quiz.length);
  const [error, setError] = useState("");

  function updateQuestion(index, patch) {
    onChange(quiz.map((item, i) => i === index ? { ...item, ...patch } : item));
  }

  async function generate() {
    if (quiz.some(q => q.question || q.options.some(Boolean)) &&
        !window.confirm("Remplacer les questions du formulaire par une proposition de l’IA ?")) return;
    const context = generationContext();
    setBusy(true);
    onGenerating(true);
    setError("");
    try {
      const data = await api("teacher/generate", {...context,count,prompt:prompt.trim()});
      select(0);
      onChange(data.quiz);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      onGenerating(false);
    }
  }

  return <section className="teacher-quiz">
    {generationContext&&<label>Consigne pour l’IA (facultative)
      <textarea rows={3} maxLength={2000} disabled={busy} value={prompt}
        placeholder="Ex. Propose des questions progressives sur la comparaison de fractions, avec des exemples du quotidien."
        onChange={event=>setPrompt(event.target.value)}/>
    </label>}
    <div className="teacher-toolbar">
      <h3>Questions · 3 à {maxQuestions}</h3>
      {generationContext && <label>Nombre de questions <select value={count} disabled={busy} onChange={e=>setCount(Number(e.target.value))}>{Array.from({length:maxQuestions-2},(_,i)=><option key={i} value={i+3}>{i+3}</option>)}</select></label>}
      {generationContext && <button type="button" className="btn" onClick={generate} disabled={busy}
        aria-describedby="quiz-generation-context">{busy ? "Génération…" : "Générer avec l’IA Amaly"}</button>}
    </div>
    {generationContext && <p id="quiz-generation-context">Le titre suffit. Ajoutez une consigne pour préciser les notions ou la difficulté. Relisez le corrigé avant publication.</p>}
    {error && <p role="alert">{error}</p>}
    <p aria-live="polite"><strong>Total du quiz · {total.toLocaleString("fr-FR")} pts</strong> — La note finale est ramenée sur 20.</p>
    <div className="question-tabs" role="group" aria-label="Choisir une question">
      {quiz.map((item,i)=><button key={i} type="button" disabled={busy}
        aria-current={active===i?"step":undefined} aria-label={"Question "+(i+1)}
        onClick={()=>select(i)}>{i+1} · {item.points === "" ? "…" : (item.points ?? 1).toLocaleString("fr-FR")} pt{item.points>1?"s":""}</button>)}
    </div>
    {quiz.map((item, index) => <fieldset hidden={index!==active}
      onInvalid={event=>{
        const input=event.target;
        if (!input.form) return;
        if(input===input.form.querySelector(":invalid:not(fieldset)")){
          flushSync(()=>select(index));
        } else event.preventDefault();
      }} className="quiz-editor-question" key={index} disabled={busy}>
      <legend>Question {index + 1}</legend>
      <label>Points de la question {index + 1}
        <input type="number" required min="0.01" max="1000000" step="0.01" inputMode="decimal"
          value={item.points ?? 1} onChange={event=>updateQuestion(index,{
            points:event.target.value==="" ? "" : event.target.valueAsNumber
          })}/>
      </label>
      <label>Énoncé<input required maxLength={400} value={item.question}
        onChange={event => updateQuestion(index, { question: event.target.value })}/></label>
      <MathText preview>{item.question}</MathText>
      {item.options.map((option, i) => <div className="quiz-choice" key={i}>
        <label>Choix {i + 1}
          <input required maxLength={250} value={option} onChange={event => updateQuestion(index, {
            options: item.options.map((value, j) => i === j ? event.target.value : value)
          })}/>
          <MathText preview>{option}</MathText>
        </label>
        <button type="button" className="btn" disabled={item.options.length <= minChoices}
          aria-label={"Retirer le choix " + (i + 1)}
          onClick={() => updateQuestion(index, removeChoice(item, i))}>− Retirer</button>
      </div>)}
      <div className="teacher-toolbar quiz-choice-tools">
        <button type="button" className="btn" disabled={item.options.length >= maxChoices}
          onClick={() => updateQuestion(index, {options: [...item.options, ""]})}>+ Ajouter un choix</button>
        <small>{minChoices} à {maxChoices} choix par question</small>
      </div>
      <label>Bonne réponse<select required value={item.answer ?? ""}
        onChange={event => updateQuestion(index, {answer: Number(event.target.value)})}>
        <option value="" disabled>Choisir la bonne réponse…</option>
        {item.options.map((value, i) => <option key={i} value={i}>Choix {i + 1}{value && " · " + value}</option>)}
      </select></label>
      <button type="button" className="text-link" disabled={quiz.length <= 3}
        onClick={() => onChange(quiz.filter((_, i) => i !== index))}>Retirer cette question</button>
    </fieldset>)}
    <button type="button" className="btn" disabled={busy || quiz.length >= maxQuestions}
      onClick={() => {select(quiz.length);onChange([...quiz, blank()])}}>Ajouter une question</button>
  </section>;
}
