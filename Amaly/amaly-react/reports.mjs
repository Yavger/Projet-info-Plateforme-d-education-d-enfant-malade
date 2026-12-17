export function reports(db,school){
 db.exec(`CREATE TABLE IF NOT EXISTS report_rules(
 level INTEGER, subject TEXT, student INTEGER, weight REAL, minimum REAL,
 PRIMARY KEY(level,subject,student));
 INSERT OR IGNORE INTO report_rules SELECT level,subject,0,weight,NULL FROM primary_weights;`);
 const get=db.prepare('SELECT weight,minimum FROM report_rules WHERE level=? AND subject=? AND student=?');
 function rule(level,subject,student){
  const base=get.get(level,subject,0)||{}, own=student?get.get(level,subject,student)||{}:{};
  return {weight:own.weight??base.weight??1,minimum:own.minimum??base.minimum??10,own};
 }
 function handle(user,body,send,overview){
  if(!['teacher','admin'].includes(user.role))return send(403,{error:'Accès réservé au personnel.'});
  const admin=user.role==='admin';
  const scopes=school.teachingScopes(user);
  const students=db.prepare("SELECT id,name FROM users WHERE role='student' ORDER BY name").all();
  const levels=school.rooms().map(r=>({...r,
   subjects:school.context({role:'admin'}).subjects.filter(s=>r.items.includes(s.id)&&(admin||scopes.some(a=>a.id===r.id&&a.subject===s.id))),
   students:students.filter(s=>school.info(s.id).classId===r.id)
  })).filter(r=>r.subjects.length);
  const level=body.level??levels[0]?.level, student=body.student??0;
  if(!levels.length)return send(200,{levels});
  const current=levels.find(l=>l.level===level);
  if(!current||student!==0&&!current.students.some(s=>s.id===student))return send(403,{error:'Niveau ou élève inaccessible.'});
  if(body.rules){
   if(!Array.isArray(body.rules)||!body.rules.length||body.rules.some(r=>!current.subjects.some(s=>s.id===r?.id)||
     [r.weight,r.minimum].some(v=>v!==null&&(!Number.isFinite(v)||v<0))||r.minimum>20||r.weight>1000))
    return send(400,{error:'Vérifiez les matières et les valeurs.'});
   db.exec('BEGIN');
   try{
    for(const r of body.rules)db.prepare('INSERT OR REPLACE INTO report_rules VALUES(?,?,?,?,?)').run(level,r.id,student,r.weight,r.minimum);
    db.exec('COMMIT');
   }catch(err){db.exec('ROLLBACK');throw err}
  }
  const rows=current.subjects.map(s=>({...s,...rule(level,s.id,student),base:rule(level,s.id,0)}));
  const report=admin&&student?overview(db.prepare('SELECT * FROM users WHERE id=?').get(student)).report:null;
  return send(200,{levels,level,student,rows,report});
 }
 return {rule,handle};
}
