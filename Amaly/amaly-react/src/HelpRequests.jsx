import MathText from "./MathText";
import React, { useEffect, useId, useRef, useState } from "react";
import { api } from "./Auth";
import "./help-requests.css";

const blankAvailability = id => ({ id, kind: "day", start: "", end: "" });
const calendarDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const formatDate = value => calendarDate.format(new Date(value + "T00:00:00Z"));

export function HelpRequestForm({ childId, draft, plans=[] }) {
  const fieldId = useId();
  const [context, setContext] = useState(null);
  const [subject, setSubject] = useState(draft?.subject || "");
  const [lessonId,chooseLesson]=useState(draft?.lessonId||"");
  const chapters=plans.find(p=>p.id===subject&&p.published)?.chapters.filter(c=>c.lessons.length)??[];
  const selectedLesson=chapters.flatMap(c=>c.lessons).find(l=>l.id===lessonId);
  const [slots, setSlots] = useState(() => [blankAvailability(0)]);
  const [description, setDescription] = useState(draft?.description || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter,setFilter] = useState("all");
  const rows = context?.rows ?? [];
  const filtered = rows.filter(row=>filter==="all" || (filter==="accepted")===Boolean(row.acceptedAt));
  const nextSlot = useRef(1);
  const submissionId = useRef(null);

  useEffect(() => {
    let active = true;
    api("help-requests" + (childId == null ? "" : "?childId=" + childId)).then(data => {
      if (active) {
        setContext(data);
        if (!data.subjects.some(item=>item.id===draft?.subject)) setSubject("");
      }
    }).catch(e => {
      if (active) setError(e.message);
    });
    return () => { active = false; };
  }, [childId,draft]);

  function updateSlot(id, patch) {
    setSlots(current => current.map(slot => slot.id === id ? { ...slot, ...patch } : slot));
  }

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      submissionId.current ??= crypto.randomUUID();
      await api("help-requests", {
        submissionId: submissionId.current,
        childId,
        subject,
        lessonId:selectedLesson?.id??null,
        description,
        availability: slots.map(({ kind, start, end }) => kind === "range" ? { kind, start, end } : { kind, start })
      });
      submissionId.current = null;
      setFilter("all");
      setSubject("");chooseLesson("");
      setSlots([blankAvailability(nextSlot.current++)]);
      setDescription("");
      setMessage("Votre demande d’aide a été enregistrée.");
      try {
        setContext(await api("help-requests" + (childId == null ? "" : "?childId="+childId)));
      } catch {
        setError("Le suivi n’a pas pu être actualisé. Rouvrez la page pour consulter la demande.");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="aside-box help-request">
    <h2>Nouvelle demande</h2>
    {!childId && context?.childName && <p>Pour {context.childName}</p>}
    {!context && !error && <p role="status">Chargement des matières…</p>}
    {context?.subjects.length === 0 && <p>Aucune matière n’est disponible pour votre enfant.</p>}
    {!!context?.subjects.length && <form className="accountform help-form" onSubmit={submit}>
      <div className="help-select">
        <label htmlFor={fieldId + "-subject"}>1. Matière</label>
        <select id={fieldId + "-subject"} required value={subject} disabled={busy} onChange={event => {setSubject(event.target.value);chooseLesson("")}}>
          <option value="">Choisir une matière</option>
          {context.subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <div className="help-select">
        <label htmlFor={fieldId+"-lesson"}>2. Cours concerné</label>
        <select id={fieldId+"-lesson"} value={selectedLesson?.id??""} disabled={busy||!chapters.length}
          onChange={e=>chooseLesson(e.target.value)}>
          <option value="">{!subject?"Choisir d’abord une matière":!chapters.length?"Aucun cours publié":"Question générale ou sur un chapitre"}</option>
          {chapters.map(c=><optgroup label={c.title} key={c.id}>
            {c.lessons.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}
          </optgroup>)}
        </select>
      </div>
      <fieldset className="help-availability" disabled={busy}>
        <legend>3. Disponibilités de l’élève</legend>
        {slots.map(({ id, kind, start, end }, index) => <fieldset className="help-slot" key={id}>
          <legend>Disponibilité {index + 1}</legend>
          <div className="help-select">
            <label htmlFor={fieldId + "-kind-" + id}>Type de disponibilité</label>
            <select id={fieldId + "-kind-" + id} value={kind} onChange={event => updateSlot(id, { kind: event.target.value })}>
              <option value="day">À la date</option>
              <option value="range">De… à…</option>
            </select>
          </div>
          <div className="help-dates">
            <label>{kind === "range" ? "De" : "À la date"}
              <input type="date" required value={start} onChange={event => updateSlot(id, { start: event.target.value })}/>
            </label>
            {kind === "range" && <label>À
              <input type="date" min={start || undefined} required value={end}
                onChange={event => updateSlot(id, { end: event.target.value })}/>
            </label>}
          </div>
          {slots.length > 1 && <button type="button" className="text-link"
            onClick={() => setSlots(current => current.filter(slot => slot.id !== id))}>
            Retirer cette disponibilité
          </button>}
        </fieldset>)}
        <button type="button" className="btn" onClick={() => {
          const slot = blankAvailability(nextSlot.current++);
          setSlots(current => [...current, slot]);
        }}>Ajouter une disponibilité</button>
      </fieldset>
      <label>4. Difficulté rencontrée
        <textarea placeholder="Indiquez le cours et ce qui pose problème à votre enfant." rows={4} required maxLength={2000} value={description} disabled={busy}
          onChange={event => setDescription(event.target.value)}/>
      </label>
      <button className="btn primary" disabled={busy}>{busy ? "Envoi…" : "Envoyer la demande"}</button>
    </form>}
    {context && <section className="family-requests">
      <h2>Suivi des demandes</h2>
      {rows.length>0&&<div className="family-filters">
        {[["all","Toutes"],["pending","En attente"],["accepted","Acceptées"]].map(([key,label])=>
          <button type="button" key={key} className="chip" aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</button>)}
      </div>}
      {!filtered.length&&<p>{rows.length?"Aucune demande dans cette catégorie.":"Vos demandes et les réponses des professeurs apparaîtront ici."}</p>}
      {filtered.map(row=><article key={row.id} className="aside-box">
        <small>{new Date(row.createdAt).toLocaleDateString("fr-FR",{dateStyle:"long",timeZone:"Africa/Casablanca"})}</small>
        <h3>{context.subjects.find(s=>s.id===row.subject)?.name || row.subject}</h3>
        {row.lessonTitle&&<b><MathText>{row.lessonTitle}</MathText></b>}
        <p className="help-description"><MathText>{row.description}</MathText></p>
        <strong>Disponibilités proposées</strong>
        <ul>{row.availability?.map(({kind,start,end},i)=><li key={i}>
          {kind==="range"?"Du "+formatDate(start)+" au "+formatDate(end):"Le "+formatDate(start)}
        </li>)}</ul>
        <div className={row.acceptedAt?"family-response accepted":"family-response"}><ReplyStatus request={row}/></div>
      </article>)}
    </section>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function useHelpRequests() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [readError, setReadError] = useState("");
  const sequence = useRef(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const current = ++sequence.current;
      try {
        const data = await api("help-requests");
        if (active && current === sequence.current) {
          setRows(data.rows);
          setError("");
        }
      } catch (e) {
        if (active && current === sequence.current) setError(e.message);
      }
    }
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, []);

  async function mark(id) {
    setReadError("");
    try {
      await api("help-requests/read", { id });
      ++sequence.current;
      setRows(items => items?.map(item => item.id === id ? { ...item, seen: true } : item));
    } catch (e) {
      setReadError(e.message);
    }
  }

  async function accept(id,message,teams){
    await api("help-requests/accept",{id,message,teams});
    ++sequence.current;
    setRows(items=>items.map(r=>r.id===id?{...r,seen:true,acceptedAt:Date.now(),message,teams}:r));
  }
  return { rows, error: readError || error, mark, accept };
}

function ReplyStatus({request}){
  if(!request.acceptedAt)return <p>En attente de réponse</p>;
  return <div><strong>Demande acceptée{request.teacher && " par "+request.teacher}</strong>
    {request.message && <p className="help-description"><MathText>{request.message}</MathText></p>}
    {request.teams && <a href={request.teams} target="_blank" rel="noreferrer">Rejoindre la réunion Teams ↗</a>}
  </div>;
}

function TeacherReply({request,accept}){
  const [busy,wait]=useState(false),[error,setError]=useState("");
  if(request.acceptedAt)return <ReplyStatus request={request}/>;
  return <form className="accountform" onSubmit={async e=>{
    e.preventDefault();const fields=new FormData(e.currentTarget);
    wait(true);setError("");
    try{await accept(request.id,fields.get("message"),fields.get("teams"))}
    catch(err){setError(err.message)}finally{wait(false)}
  }}>
    <label>Message au parent<textarea name="message" maxLength={2000}/></label>
    <label>Lien de réunion Microsoft Teams<input type="url" name="teams" maxLength={3000}/></label>
    <button className="btn primary" disabled={busy}>Accepter et répondre au parent</button>
    {error&&<p role="alert">{error}</p>}
  </form>;
}
export function TeacherRequests({ inbox, selection }) {
  useEffect(() => {
    if (!selection) return;
    const item = document.getElementById("help-request-" + selection.id);
    item?.focus({ preventScroll: true });
    item?.scrollIntoView({ block: "center" });
  }, [selection]);

  return <section>

    {inbox.error && <p role="alert">{inbox.error}</p>}
    {!inbox.rows && !inbox.error && <p role="status">Chargement des demandes…</p>}
    {inbox.rows?.length === 0 && <div className="desk-empty"><h3>Aucune demande pour le moment</h3><p>Les questions envoyées depuis les cours de vos niveaux apparaîtront ici.</p></div>}
    <div className="help-inbox">{inbox.rows?.map(request => <article className="aside-box help-card"
      key={request.id} id={"help-request-" + request.id} tabIndex={-1}>
      <p className="eyebrow">{request.className} · {request.subjectName}</p>
      <h2>{request.studentName}</h2>
      {request.lessonTitle&&<strong>Cours · <MathText>{request.lessonTitle}</MathText></strong>}
      <p>Demande reçue le {new Date(request.createdAt).toLocaleDateString("fr-FR")}</p>
      <h3>Disponibilités</h3>
      <ul>{request.availability.map(({ kind, start, end }, index) => <li key={index}>
        {kind === "range" ? `Du ${formatDate(start)} au ${formatDate(end)}` : `Le ${formatDate(start)}`}
      </li>)}</ul>
      <h3>Description</h3>
      <p className="help-description"><MathText>{request.description}</MathText></p>
      <TeacherReply request={request} accept={inbox.accept}/>
      {!request.seen && <button className="text-link" onClick={() => inbox.mark(request.id)}>Marquer comme lue ✓</button>}
    </article>)}</div>
  </section>;
}
