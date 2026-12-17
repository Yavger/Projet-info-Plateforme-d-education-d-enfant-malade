import {validationRules} from './thresholds.mjs';
import {subjects} from './src/curriculum.js';
export function school(db){
 db.exec(`CREATE TABLE IF NOT EXISTS classrooms(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,level INTEGER,items TEXT);
 CREATE TABLE IF NOT EXISTS extra_subjects(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE);
 CREATE TABLE IF NOT EXISTS links(uid INTEGER PRIMARY KEY,info TEXT,active INTEGER);
 CREATE TABLE IF NOT EXISTS primary_weights(level INTEGER NOT NULL,subject TEXT NOT NULL,weight REAL NOT NULL,
  PRIMARY KEY(level,subject));`);
 // level remains a stable internal key for reports and teaching assignments.
 const rooms=()=>db.prepare('SELECT * FROM classrooms ORDER BY level,name').all().map(c=>({...c,items:JSON.parse(c.items)}));
 const catalog=()=>[...subjects,...db.prepare('SELECT * FROM extra_subjects').all().map(x=>({id:'extra'+x.id,name:x.name,color:'#e4d7fa'}))];
 function info(id){
  const row=db.prepare('SELECT * FROM links WHERE uid=?').get(id);
  return row?{...JSON.parse(row.info),active:!!row.active}:{active:true};
 }
 const room=id=>rooms().find(c=>c.id===info(id).classId);
 function assignments(details){
  return Array.isArray(details.teachingAssignments)?details.teachingAssignments
   : details.subject&&Array.isArray(details.classes)?[{subject:details.subject,classes:details.classes}]:[];
 }
 function teachingScopes(user){
  if(user.role!=='teacher')return [];
  const entries=assignments(info(user.id)), names=new Map(catalog().map(item=>[item.id,item.name]));
  return rooms().flatMap(room=>entries.filter(entry=>entry.classes.includes(room.id)&&room.items.includes(entry.subject))
   .map(({subject})=>({id:room.id,name:room.name,level:room.level,subject,subjectName:names.get(subject)})));
 }
 function context(u){
  const c=room(u.id);
  const taught=u.role==='teacher'?new Set(teachingScopes(u).map(item=>item.subject)):null;
  return {level:c?c.name:'Niveau non attribué',
   subjects:catalog().filter(s=>taught?taught.has(s.id):c?c.items.includes(s.id):u.role==='admin'||u.role!=='student'&&subjects.includes(s)&&s.id!=='social')};
 }
 function childrenOf(parentId){
  const details=info(parentId);
  const ids=Array.isArray(details.children)?details.children:[details.child];
  const student=db.prepare("SELECT id,name,role,profile FROM users WHERE id=? AND role='student'");
  return [...new Set(ids)].filter(Number.isInteger).map(id=>student.get(id)).filter(Boolean);
 }
 function validate(role,b){
  // Resolve school years to stable storage keys, including migrated databases.
  const byLevel=new Map(rooms().map(r=>[r.level,r.id]));
  const classId=b.level!==undefined?byLevel.get(Number(b.level)):Number(b.classId);
  if(role==='student'&&!classId)throw Error('Choisis un niveau valide.');
  if(role==='student'&&rooms().some(c=>c.id===classId))return {classId};
  if(role==='parent'){
   const children=[...new Set((Array.isArray(b.children)?b.children:[b.child]).map(Number))];
   const student=db.prepare("SELECT id FROM users WHERE id=? AND role='student'");
   if(children.length&&children.every(id=>Number.isInteger(id)&&student.get(id)))return {children};
  }
  if(role==='teacher'){
   const roomsById=new Map(rooms().map(c=>[c.id,c]));
   const selected=assignments(b).map(entry=>Array.isArray(entry?.levels)
    ? {subject:entry.subject,classes:entry.levels.map(year=>byLevel.get(Number(year)))}
    : entry), unique=new Set(selected.map(entry=>entry?.subject));
   if(selected.length&&unique.size===selected.length&&selected.every(entry=>
    typeof entry?.subject==='string'&&Array.isArray(entry.classes)&&entry.classes.length&&
    entry.classes.every(id=>roomsById.get(Number(id))?.items.includes(entry.subject)))){
    return {teachingAssignments:selected.map(({subject,classes})=>({subject,classes:[...new Set(classes.map(Number))]}))};
   }
   throw Error('Choisis au moins une matière et un niveau pour chaque matière.');
  }
  if(role==='admin')return {};
  throw Error('Vérifie les affectations du compte.');
 }
 function save(id,data,active=true){db.prepare('INSERT OR REPLACE INTO links VALUES(?,?,?)').run(id,JSON.stringify(data),Number(active))}
 const thresholds=validationRules(db);
 function admin(b){
  const levels=rooms();
  const years=new Map(levels.map(r=>[r.id,r.level]));
  const users=db.prepare("SELECT id,name,email,role FROM users WHERE role!='deleted' ORDER BY name").all().map(u=>{
   const details=info(u.id);
   return {...u,...details,level:years.get(details.classId),
    ...(u.role==='teacher'&&{teachingAssignments:assignments(details).map(entry=>({
     ...entry,levels:entry.classes.map(id=>years.get(id)).filter(Boolean)
    }))})};
  });
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').normalize('NFC'):'';
  const same=(a,b)=>a.localeCompare(b,'fr',{sensitivity:'base'})===0;
  if(b.action==='subject'){
   const name=clean(b.name);
   if(!name||name.length>60)throw Error('Indique un nom de matière de 1 à 60 caractères.');
   if(catalog().some(s=>same(s.name,name)))throw Error('Cette matière existe déjà.');
   const result=db.prepare('INSERT INTO extra_subjects(name) VALUES(?)').run(name);
   return {subjects:catalog(),subjectId:'extra'+result.lastInsertRowid};
  }
  if(b.action==='subjectThresholds'){
   const room=levels.find(r=>r.id===b.id);
   if(!room?.items.includes(b.subject))throw Error('Matière absente de ce niveau.');
   thresholds.customize(room.id,b.subject,b.rules);
  }else if(b.action==='thresholds'){
   if(!levels.some(r=>r.id===b.id))throw Error('Niveau introuvable.');
   thresholds.set(b.id,b.rules);
  }else if(b.action==='room'){
   const items=[...new Set(Array.isArray(b.items)?b.items:[])];
   const current=levels.find(r=>r.id===b.id);
   if(b.id!=null&&!current)throw Error('Niveau introuvable.');
   const name=clean(b.name??current?.name);
   if(!name||name.length>60)throw Error('Indique un nom de niveau de 1 à 60 caractères.');
   if(levels.some(r=>r.id!==b.id&&same(r.name,name)))throw Error('Ce niveau existe déjà.');
   if(!items.length||items.some(id=>!catalog().some(s=>s.id===id)))throw Error('Choisis au moins une matière du catalogue.');
   if(users.some(u=>u.teachingAssignments?.some(entry=>entry.classes.includes(b.id)&&!items.includes(entry.subject))))throw Error('Réaffecte d’abord le professeur de la matière retirée.');
   if(current)db.prepare('UPDATE classrooms SET name=?,items=? WHERE id=?').run(name,JSON.stringify(items),b.id);
   else db.prepare('INSERT INTO classrooms(name,level,items) SELECT ?,COALESCE(MAX(level),0)+1,? FROM classrooms').run(name,JSON.stringify(items));
  }else if(b.action==='edit'){
   const target=users.find(u=>u.id===b.id&&u.role!=='admin');
   if(!target)throw Error('Compte introuvable.');
   const data=validate(target.role,b);
   save(target.id,data);
  }
  return {users,levels:rooms().map(r=>({...r,thresholds:thresholds.get(r.id),overrides:thresholds.overrides(r.id)})),rooms:rooms(),subjects:catalog(),weights:db.prepare("SELECT level,subject,weight FROM primary_weights").all()};
 }
 return {info,room,rooms,context,childrenOf,validate,save,admin,teachingScopes,canTeach:(u,id,subject)=>u.role==='admin'||teachingScopes(u).some(item=>item.id===info(id).classId&&(!subject||item.subject===subject))};
}
