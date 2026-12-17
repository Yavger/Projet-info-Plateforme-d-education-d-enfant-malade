import MathText from "./MathText";
import React,{useEffect,useState} from "react";
import {api} from "./Auth";
import {Modal} from "./components";
import "./books.css";

export function BooksIcon(){
 return <svg aria-hidden="true" width="64" height="62" viewBox="0 0 72 68" fill="none" stroke="#292634" strokeWidth="2.4" strokeLinejoin="round">
 <path d="M5 23Q20 18 36 30Q52 18 67 23V59Q51 55 36 64Q21 55 5 59Z" fill="#a887fa"/>
 <path d="M10 17Q24 16 36 27Q48 16 62 17V53Q48 51 36 60Q24 51 10 53Z" fill="#fffdf4"/>
 <path d="M36 27V60M17 30l11 4m-11 4 11 4m16-8 11-4m-11 12 11-4M34 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffdb66"/></svg>
}
const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();

const sections=["Littérature","Sciences","Histoire"];
const category=b=>b.category||"Littérature";
function PrintedPage({book,n,body,size}){
 const parts=body.split(/\n\s*\n/).map(t=>t.replace(/\s+/g," ").trim()).filter(Boolean);
 const heading=t=>t.length<180&&(/^(chapitre\b|préface$|table des matières$|au lecteur$|livre [ivx]+)/i.test(t)||(/[A-ZÀ-Ö]/.test(t)&&t===t.toUpperCase()));
 const first=parts.findIndex(t=>t.length>100&&!heading(t)&&/^[A-ZÀ-Ö]/.test(t));
 return <div className="folio" lang="fr" style={{fontSize:size,"--ribbon":book.color}}>
 <div className="running">{book.title}</div>
 {n===1&&<div className="frontispiece"><span aria-hidden="true">{book.art}</span><h1>{book.title}</h1><i>{book.author}</i></div>}
 {parts.map((t,i)=>{
 if(/^Produced by /i.test(t))return null;
 if(heading(t))return <h3 key={i}><MathText>{t}</MathText></h3>;
 const short=n===1&&i<18&&t.length<48&&!/^[—«-]/.test(t);
 return <p key={i} className={short?"imprint":i===first&&(i===0||heading(parts[i-1]))?"initial":""}>{t.split(/(_[^_]+_)/g).map((v,j)=>j%2?<i key={j}><MathText>{v.slice(1,-1)}</MathText></i>:<MathText key={j}>{v}</MathText>)}</p>
 })}
 <div className="folio-number">❧　{n}　❧</div></div>
}

function FullPage({book,n,page,body,size,close,error}){
 const dialog=React.useRef(),stage=React.useRef(),sheet=React.useRef();
 const [fit,setFit]=useState(1),[zoom,setZoom]=useState(null);
 const scale=zoom??fit;
 React.useLayoutEffect(()=>{
  const d=dialog.current;
  const overflow=document.body.style.overflow;
  document.body.style.overflow="hidden";d.showModal();
  return()=>{d.close();document.body.style.overflow=overflow};
 },[]);
 React.useLayoutEffect(()=>{
  if(!body)return;
  const box=stage.current,paper=sheet.current;
  const update=()=>setFit(Math.min((box.clientWidth-25)/paper.offsetWidth,(box.clientHeight-26)/paper.offsetHeight,1));
  const observer=new ResizeObserver(update);observer.observe(box);observer.observe(paper);update();
  box.scrollTo(0,0);
  return()=>observer.disconnect();
 },[body,n]);
 return <dialog ref={dialog} className="full-reader" aria-label={book.title} onCancel={close}>
 <div className="reader-bar"><button aria-label="Dézoomer la page" onClick={()=>setZoom(Math.max(.02,scale*.85))}>−</button>
 <button onClick={()=>setZoom(null)} aria-pressed={zoom===null}>Page entière · {Math.round(scale*100)} %</button>
 <button aria-label="Zoomer la page" onClick={()=>setZoom(Math.min(2,scale/.85))}>+</button>
 <button onClick={close} aria-label="Fermer la vue page entière">×</button></div>
 <div className="reader-stage" ref={stage}>{body?<div ref={sheet} className="reader-sheet" style={{zoom:scale}}><PrintedPage {...{book,n,body,size}}/></div>:error||"Ouverture…"}</div>
 <div className="reader-bar"><button disabled={n===1} onClick={()=>page(n-1)} aria-label="Page précédente">←</button><span>{n} / {book.total}</span><button disabled={n===book.total} onClick={()=>page(n+1)} aria-label="Page suivante">→</button></div>
 </dialog>
}
function AddBook({classes,onClose,onAdd,currentShelf}) {
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function submit(event){
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  const body=new FormData();
  const {title,author,category,classId}=Object.fromEntries(fields);
  body.set("payload",JSON.stringify({title,author,category,classId:Number(classId)}));
  body.set("pdf",fields.get("pdf"));
  setBusy(true);
  setError("");
  try{
   const response=await fetch("/api/teacher/books",{method:"POST",body});
   const data=await response.json();
   if(!response.ok)throw Error(data.error);
   onAdd(data.book);
  }catch(error){setError(error.message)}finally{setBusy(false)}
 }
 return <Modal id="add-book" onClose={()=>{if(!busy)onClose()}}>
  <h2 id="add-book-title">Ajouter un livre</h2>
  <form className="accountform" onSubmit={submit}>
   <label>Titre<input name="title" maxLength={150} required/></label>
   <label>Auteur<input name="author" maxLength={120}/></label>
   <label>Rayon<select name="category" defaultValue={currentShelf}>{sections.map(section=>
    <option key={section}>{section}</option>)}</select></label>
   <label>Niveau<select name="classId" required defaultValue={classes.length===1?classes[0].id:""}>
    <option value="">Choisir un niveau</option>
    {classes.map(room=><option key={room.id} value={room.id}>{room.name} · {room.level}AP</option>)}
   </select></label>
   <label>Fichier PDF<input name="pdf" type="file" accept="application/pdf" required/></label>
   <small>40 Mo maximum. Le livre sera accessible aux élèves du niveau choisi.</small>
   {error&&<p role="alert">{error}</p>}
   <button className="btn primary" disabled={busy}>{busy?"Dépôt en cours…":"Enregistrer le livre"}</button>
  </form>
 </Modal>;
}

function BookCover({book}) {
 return <span className="cover" title={[book.title,book.author].filter(Boolean).join(" — ")} style={{backgroundColor:book.color}}>
  <small><img className="book-brand-star" src="/illustrations/amaly-star.svg" alt=""/> AMALY</small>
  <strong className={book.title.length>35?"long-title":undefined}>{book.title}</strong><span aria-hidden="true">{book.art}</span>{book.author&&<em>{book.author}</em>}
 </span>;
}

export default function Books({teacher=false,classes=[]}){
 const [adding,setAdding]=useState(false),[notice,setNotice]=useState("");
 const [full,expand]=useState(false);
 const [all,setAll]=useState(null),[q,search]=useState(""),[genre,filter]=useState("Tout"),[shelf,change]=useState("Littérature"),[book,open]=useState(null),[n,page]=useState(1),[body,read]=useState(""),[error,fail]=useState(""),[size,font]=useState(20);
 useEffect(()=>{api("books").then(r=>setAll(r.books)).catch(e=>fail(e.message))},[]);
 useEffect(()=>{
  if(!book)return;
  let live=true;read("");fail("");
  api("books/"+book.id+"/"+n).then(r=>{
   if(!live)return;
   read(r.body);setAll(items=>items.map(b=>b.id===book.id?{...b,last:n}:b));
   api("bookmark",{id:book.id,n}).catch(()=>fail("Impossible de garder ta page."));
  }).catch(e=>{if(live)fail(e.message)});
  if(!full)window.scrollTo(0,0);return()=>{live=false}
 },[book,n]);
 if(book)return <section className="reading">{full&&<FullPage {...{book,n,page,body,size,error}} close={()=>expand(false)}/>}<button className="text-link" onClick={()=>{open(null);fail("")}}>← Bibliothèque</button>
 <article><div className="book-tools"><b>{book.title}</b><div>{[17,20,24].map(v=><button className="chip" key={v} aria-pressed={size===v} aria-label={"Taille "+v} style={{fontSize:v}} onClick={()=>font(v)}>A</button>)}</div><button className="btn primary" onClick={()=>expand(true)}>⛶ Page entière</button></div>
 <p>{book.author} · <a href={book.sourceUrl ?? "https://www.gutenberg.org/ebooks/"+book.id} target="_blank" rel="noreferrer">{book.source || "Édition source"} ↗</a>
 {book.source && <> · Texte repaginé · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a></>}</p>
 {body?<PrintedPage book={book} body={body} n={n} size={size}/>:<p>Ouverture…</p>}
 <div className="book-tools"><button className="btn" disabled={n===1} onClick={()=>page(n-1)}>← Précédente</button>
 <form key={n} onSubmit={e=>{e.preventDefault();page(Number(e.currentTarget.elements.num.value))}}><label>Page <input name="num" type="number" min="1" max={book.total} required defaultValue={n}/> / {book.total}</label> <button className="chip">Aller</button></form>
 <button className="btn primary" disabled={n===book.total} onClick={()=>page(n+1)}>Suivante →</button></div>{error&&<p role="alert">{error}</p>}</article></section>;
 function added(item){
  setAll(items=>[item,...(items||[])]);
  change(category(item));
  filter("Tout");
  search("");
  setAdding(false);
  setNotice("Livre ajouté à la bibliothèque de "+item.className+".");
 }
 const inProgress=shelf==="En lecture";
 const started=(all||[]).filter(b=>b.last);
 const suggest=inProgress && !started.length;
 const available=inProgress ? (suggest ? (all||[]).filter(b=>b.source==="Wikisource") : started)
   : (all||[]).filter(b=>category(b)===shelf);
 const genres=[...new Set(available.map(b=>b.genre).filter(Boolean))];
 const list=available.filter(b=>(genre==="Tout"||genre===b.genre)&&norm(b.title+" "+(b.author||"")).includes(norm(q.trim())));
 return <section className="books">
 <div className="book-banner"><BooksIcon/><div><span className="eyebrow">LE COIN LECTURE</span>
  <h1>Ma bibliothèque</h1><p>{teacher?"Livres du catalogue et des niveaux.":"Retrouve tes livres ouverts dans « En lecture »."}</p>
 </div></div>
 {teacher&&<div className="book-tools">
  <button className="btn primary" onClick={()=>{setNotice("");setAdding(true);}} disabled={!classes.length || !all}>Ajouter un livre</button>
  {!classes.length&&<small>Un niveau doit être attribué pour déposer un livre.</small>}
 </div>}
 {adding&&<AddBook {...{classes}} currentShelf={shelf} onClose={()=>setAdding(false)} onAdd={added}/>}
 {notice&&<p role="status">{notice}</p>}
 <div className="shelf-tabs">{(teacher?sections:[...sections,"En lecture"]).map(t=><button className={"chip "+(shelf===t?"selected":"")} key={t} aria-pressed={shelf===t} onClick={()=>{change(t);filter("Tout");search("")}}>{t}</button>)}</div>
 {available.length>0&&<div className="book-search"><input type="search" aria-label="Titre ou auteur" placeholder="Cherche un titre ou un auteur…" value={q} onChange={e=>search(e.target.value)}/><select aria-label="Genre" value={genre} onChange={e=>filter(e.target.value)}>{["Tout",...genres].map(g=><option key={g} value={g}>{g==="Tout"?"Tous les genres":g}</option>)}</select></div>}
 <h2>{suggest?"Suggestions de lecture":shelf} {list.length>0&&<small>· {list.length}</small>}</h2>
 {error?<p role="alert">{error}</p>:!all?<p>Ouverture…</p>:!list.length?<div className="empty">{q||genre!=="Tout"?"Aucun résultat. Essaie un autre titre ou genre.":shelf==="En lecture"?"Ouvre un premier livre pour le retrouver ici.":"Ce rayon accueillera bientôt de nouveaux livres."}</div>:<>
 <div className="shelves">{list.map(b=>{
    const details=<><BookCover book={b}/><small>{shelf==="En lecture"&&category(b)+" · "}
     {b.url?"PDF · "+b.className:b.genre+" · "+b.total+" pages"}</small></>;
    if(teacher)return <article className="volume volume-static" key={b.id}>{details}</article>;
    if(b.url)return <a className="volume" key={b.id} href={b.url} target="_blank" rel="noreferrer">{details}<b>Ouvrir le PDF ↗</b></a>;
    return <button className="volume" key={b.id} onClick={()=>{page(b.last||1);open(b)}}>
     {details}{inProgress && b.last>0 && <progress aria-label={"Page de lecture de "+b.title} value={b.last} max={b.total}/>}
     <b>{b.last?"Reprendre p. "+b.last:"Lire le livre"} ↗</b>
    </button>;
   })}</div></>}</section>
}
