import MathText from "./MathText";
import {useLifeAlerts} from "./Life";
import {StudentResults} from "./Results";
import {GradeAccountTools,useGrades} from "./Grades";
import Books from "./Books";
import "./student-layout.css";
import WorkspaceHeader from "./WorkspaceHeader";
import { api } from "./Auth";
import React, { useEffect, useRef, useState } from "react";
import { assignment, studentSubjects, setSchool } from "./curriculum";
import { Courses, Evaluations } from "./courses";
import { Home } from "./pages";
import { Modal, ChatDialog, ProfileDialog } from "./components";
const defaults = { name: "Yasmine", energy: "normal", progress: 1, level: assignment.level, days: [0, 0, 1], completed: [], lastCourse: null, recentSubjects: [], courseTracking: {} };
function readProfile(storage) {
  try {
    storage ??= window.localStorage;
    const value = JSON.parse(storage.getItem("amaly-react-v1") || storage.getItem("amaly-demo") || "{}") || {};
    return {
      name: typeof value.name === "string" && value.name.trim() ? value.name.slice(0, 25) : defaults.name,
      energy: "normal",
      progress: [1, 2, 3].includes(value.progress) ? value.progress : 1,
      level: assignment.level,
      lastCourse: studentSubjects.some(subject => subject.id === value.lastCourse) ? value.lastCourse : null,
      recentSubjects: [...new Set([value.lastCourse, ...(Array.isArray(value.recentSubjects) ? value.recentSubjects : [])])]
        .filter(id => studentSubjects.some(subject => subject.id === id)).slice(0,3),
      courseTracking: Object.fromEntries(studentSubjects.map(subject => {
        const saved = value.courseTracking?.[subject.id];
        return [subject.id, {
          completedLessons: Array.isArray(saved?.completedLessons) ? saved.completedLessons.filter(id => typeof id === "string") : [],
          completedChapters: Array.isArray(saved?.completedChapters) ? saved.completedChapters.filter(id => typeof id === "string") : [],
          tab: ["pdf", "video", "exercises"].includes(saved?.tab) ? saved.tab : "pdf",
          completedResources: Array.isArray(saved?.completedResources) ? saved.completedResources.filter(id => typeof id === "string") : []
        }];
      })),
      days: Array.isArray(value.days) && value.days.length === 3 && value.days.every((d) => Number.isInteger(d) && d >= 0) ? value.days : [...defaults.days],
      completed: Array.isArray(value.completed) ? value.completed.filter((x) => ["moon", "pizza", "lighthouse"].includes(x)) : []
    };
  } catch {
    return { ...defaults, days: [...defaults.days] };
  }
}
function useProfile(initialProfile) {
  const [profile, setProfile] = useState(() => readProfile({getItem: () => JSON.stringify(initialProfile)}));
  const previous=useRef(profile),queue=useRef(Promise.resolve());
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    if(previous.current===profile)return;
    previous.current=profile;
    queue.current=queue.current.then(async()=>{
      try{
        const res=await fetch("/api/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(profile),keepalive:true});
        setStorageError(!res.ok);
      }catch{setStorageError(true)}
    });
  }, [profile]);
  return [profile, setProfile, storageError];
}
const pages = ["evaluations","grades","books","home", "courses", "library"];
function currentPage() {
  const name = location.hash.slice(1);
  return pages.includes(name) ? name : "home";
}
export default function App({ initialProfile, onLogout }) {
  const [profile, setProfile, storageError] = useProfile(initialProfile);
  const grades=useGrades();
  const life=useLifeAlerts();
  const [page, setPage] = useState(currentPage);
  const [paths, setPaths] = useState(null);
  const [pathError, setPathError] = useState("");
  useEffect(() => {
    let active = true;
    let request = 0;
    async function load() {
      const revision = ++request;
      try {
        const data = await api("student-paths");
        if (active && revision === request) {
          if(data.school)setSchool(data.school);
          setPaths(data.paths);
          setPathError("");
        }
      } catch (error) {
        if (active && revision === request) setPathError(error.message);
      }
    }
    load();
    const timer=["home","courses"].includes(page) ? setInterval(load,30000) : undefined;
    window.addEventListener("focus", load);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", load); };
  }, [page]);
  const [resumeStep,setResumeStep]=useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");
  const timer = useRef(null);
  useEffect(() => {
    const change = () => {if(currentPage()!=="grades")targetGrade(null);setPage(currentPage())};
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  function toast(message) {
    setNotice(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 4e3);
  }
  const [gradeTarget,targetGrade]=useState(null);
  function navigate(next, noteId) {
    targetGrade(next==="grades" && noteId!=null ? {id:noteId} : null);
    setSelectedCourse(null);
    location.hash = next;
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function selectCourse(id,step=null) {
    setResumeStep(step);
    setSelectedCourse(id);
    if (id) setProfile(p => ({
      ...p, lastCourse: id,
      recentSubjects: [id, ...p.recentSubjects.filter(previous => previous !== id)].slice(0,3)
    }));
  }
  function resumeCourse(id,step) {
    navigate("courses");
    selectCourse(id,step);
  }
  function updateCourseTracking(id, tracking, restartScore=null) {
    if(restartScore!==null){
      navigate("courses");
      selectCourse(id);
      setModal({type:"restart",score:restartScore});
    }
    setProfile(p => ({
      ...p,
      courseTracking: { ...p.courseTracking, [id]: { ...p.courseTracking[id], ...tracking } }
    }));
  }
  return <div className="student-workspace"><WorkspaceHeader student page={page}
    pages={[["home", "Accueil"], ["courses", "Mes cours"], ["evaluations","Évaluations"], ["library", "Bibliothèque"], ["grades", "Mes notes"]]}
    navigate={navigate}>
    <GradeAccountTools life={life} openAnnouncement={row=>setModal({type:"news",row})} name={initialProfile.name} grades={grades} navigate={navigate} onLogout={onLogout} profile={()=>setModal({type:"profile"})}/>
  </WorkspaceHeader>
 <main className="shell">
 {storageError && <p className="notice" role="alert">Sauvegarde impossible. Vérifie ta connexion au site avant de quitter.</p>}
 {page==="evaluations"?<Evaluations paths={paths} pathError={pathError} profile={profile} onQuizPassed={updateCourseTracking}/>:page === "home" ? <Home recentSubjects={profile.recentSubjects} paths={paths} pathError={pathError} onResumeCourse={resumeCourse} profile={profile} onNavigate={navigate} onChat={() => setModal({ type: "chat" })} /> : page === "courses" ? <Courses resumeStep={resumeStep} paths={paths} pathError={pathError} profile={profile} selectedId={selectedCourse} onSelect={selectCourse} onQuizPassed={updateCourseTracking} /> : (page === "library" || page === "books") ? <Books /> : page==="grades" ? <StudentResults grades={grades} target={gradeTarget}/> : null}</main>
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
 {modal?.type==="restart"&&<Modal id="chapter-restart" onClose={()=>setModal(null)}>
  <p className="eyebrow">ÉVALUATION DU CHAPITRE</p><h2 id="chapter-restart-title">On reprend ensemble ?</h2>
  <p>Tu as obtenu {modal.score.toLocaleString("fr-FR",{maximumFractionDigits:2})}/20. Cette tentative ne compte pas dans ton bulletin.</p>
  <p>Recommence au premier cours de ce chapitre et valide chaque quiz. Tu pourras repasser l’évaluation après 24 h. Tes autres chapitres restent validés.</p>
  <button className="btn primary" onClick={()=>setModal(null)}>Retour aux cours →</button>
 </Modal>}
 {modal?.type==="news" && <Modal id="announcement" onClose={()=>setModal(null)}>
   <h2 id="announcement-title"><MathText>{modal.row.title}</MathText></h2>
   <p>{modal.row.author} · {new Date(modal.row.created).toLocaleDateString("fr-FR")}</p>
   <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}><MathText>{modal.row.content}</MathText></p>
 </Modal>}
 {modal?.type === "chat" && <ChatDialog onClose={() => setModal(null)} />}
 {modal?.type === "profile" && <ProfileDialog onLogout={onLogout} name={profile.name} onSave={(name) => {
    setProfile((p) => ({ ...p, name }));
    setModal(null);
    toast("Ton espace est prêt !");
  }} onClose={() => setModal(null)} />}
 <div id="toast" className="toast" style={{ display: notice ? "block" : "none" }} role="status">{notice}</div></div>;
}
