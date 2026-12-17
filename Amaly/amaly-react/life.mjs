export function life(db,school){
 db.exec(`CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,author INTEGER,room INTEGER,subject TEXT,kind TEXT,content TEXT,due INTEGER,created INTEGER);
 CREATE TABLE IF NOT EXISTS submissions(post INTEGER,student INTEGER,answer TEXT,feedback TEXT,PRIMARY KEY(post,student));
 CREATE TABLE IF NOT EXISTS inbox(id INTEGER PRIMARY KEY,author INTEGER,recipient INTEGER,content TEXT,created INTEGER,seen INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS breaks(id INTEGER PRIMARY KEY,student INTEGER,minutes INTEGER,status TEXT,created INTEGER,until_at INTEGER);`);
 return (user,b,send)=>{
  const {id,role}=user,admin=role==='admin',teacher=role==='teacher',parent=role==='parent',staff=admin||teacher;
  const deny=()=>send(403,{error:'Action indisponible pour ce compte ou ce niveau.'});
  const student=parent?school.childrenOf(id).find(c=>c.id===b.child)?.id:role==='student'?id:null;
  if(parent&&!student)return deny();
  const room=student?school.room(student):null;
  const scopes=admin?school.rooms().flatMap(r=>r.items.map(subject=>({id:r.id,name:r.name,subject,subjectName:school.context(user).subjects.find(s=>s.id===subject)?.name}))):school.teachingScopes(user);
  const includes=(r,s)=>staff?scopes.some(c=>c.id===r&&c.subject===s):room?.id===r&&room.items.includes(s);
  const people=db.prepare('SELECT id,name,role FROM users ORDER BY name').all().filter(u=>school.info(u.id).active);
  const contacts=people.filter(u=>{
   if(role==="student"||u.role==="student"||u.id===id||u.role==="deleted")return false;
   if(admin||u.role==='admin')return true;
   if(teacher)return u.role==='parent'&&school.childrenOf(u.id).some(c=>school.canTeach(user,c.id));
   return !!student&&u.role==='teacher'&&school.canTeach(u,student);
  });
  const now=Date.now(),content=String(b.content??'').trim().slice(0,5000);
  const post=db.prepare('SELECT * FROM posts WHERE id=?').get(b.post??0);
  if(b.action==='post'){
   if(!staff||!includes(b.room,b.subject)||!content||!['work','news'].includes(b.kind)||b.kind==='work'&&!(Number.isSafeInteger(b.due)&&b.due>now))return deny();
   db.prepare('INSERT INTO posts(author,room,subject,kind,content,due,created) VALUES(?,?,?,?,?,?,?)').run(id,b.room,b.subject,b.kind,content,b.kind==='work'?b.due:null,now);
  }else if(b.action==='answer'||b.action==='correct'){
   if(!content||post?.kind!=='work'||!includes(post.room,post.subject))return deny();
   if(b.action==='answer'){
    if(role!=='student'||post.due<now)return deny();
    db.prepare('INSERT INTO submissions VALUES(?,?,?,NULL) ON CONFLICT(post,student) DO UPDATE SET answer=excluded.answer WHERE feedback IS NULL').run(post.id,id,content);
   }else{
    if(!staff||school.room(b.student)?.id!==post.room)return deny();
    db.prepare('UPDATE submissions SET feedback=? WHERE post=? AND student=?').run(content,post.id,b.student);
   }
  }else if(b.action==='message'){
   if(!content||!contacts.some(c=>c.id===b.recipient))return deny();
   db.prepare('INSERT INTO inbox(author,recipient,content,created) VALUES(?,?,?,?)').run(id,b.recipient,content,now);
  }else if(b.action==='read'){
   if(role==='student')return deny();
   if(b.peer!=null){
    if(!contacts.some(c=>c.id===b.peer))return deny();
    db.prepare('UPDATE inbox SET seen=1 WHERE author=? AND recipient=? AND id<=?').run(b.peer,id,b.message);
   }else
   db.prepare('UPDATE inbox SET seen=1 WHERE recipient=? AND id=?').run(id,b.message);
  }
  if(['request','approved','declined','stopped'].includes(b.action))return deny();
  const posts=db.prepare('SELECT p.*,u.name FROM posts p JOIN users u ON u.id=p.author ORDER BY p.id DESC').all().filter(p=>includes(p.room,p.subject)).map(p=>({...p,
   level:school.rooms().find(r=>r.id===p.room)?.name,
   subjectName:school.context(user).subjects.find(s=>s.id===p.subject)?.name??school.context({role:'admin'}).subjects.find(s=>s.id===p.subject)?.name,
   answers:db.prepare('SELECT s.*,u.name FROM submissions s JOIN users u ON u.id=s.student WHERE post=? AND (?=1 OR student=?)').all(p.id,Number(staff),student).filter(a=>school.room(a.student)?.id===p.room)
  }));
  const messages=role==='student'?[]:db.prepare('SELECT * FROM inbox WHERE recipient=? OR author=? ORDER BY id DESC').all(id,id).filter(m=>contacts.some(c=>c.id===(m.author===id?m.recipient:m.author)));
  const breaks=[];
  return send(200,{id,role,scopes,posts,contacts,messages,breaks});
 };
}
