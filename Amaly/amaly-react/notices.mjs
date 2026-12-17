export function notices(db,school){
 db.exec(`CREATE TABLE IF NOT EXISTS announcements(id INTEGER PRIMARY KEY,author INTEGER,title TEXT,content TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS deliveries(notice INTEGER,recipient INTEGER,seen INTEGER DEFAULT 0,PRIMARY KEY(notice,recipient));
 CREATE INDEX IF NOT EXISTS by_recipient ON deliveries(recipient,notice);`);
 return (user,b,send)=>{
  const admin=user.role==='admin',id=user.id;
  const deny=()=>send(403,{error:'Action non autorisée.'});
  const bad=error=>send(400,{error});
  const content=typeof b.content==='string'?b.content.trim():'';
  if(b.action==='publish'){
   if(!admin)return deny();
   const title=typeof b.title==='string'?b.title.trim():'';
   if(!title||title.length>100||!content||content.length>3000)return bad('Vérifiez le titre et le message.');
   const ids=[...new Set(Array.isArray(b.ids)?b.ids:[])];
   const eligible=db.prepare("SELECT id FROM users WHERE id=? AND role IN ('teacher','student','parent')");
   if(!ids.length||ids.some(uid=>!Number.isInteger(uid)||!eligible.get(uid)||!school.info(uid).active))
    return bad('Vérifiez les destinataires.');
   db.exec('BEGIN IMMEDIATE');
   try{
    const n=db.prepare('INSERT INTO announcements(author,title,content,created) VALUES(?,?,?,?)').run(id,title,content,Date.now());
    const add=db.prepare('INSERT INTO deliveries(notice,recipient) VALUES(?,?)');
    ids.forEach(uid=>add.run(n.lastInsertRowid,uid));
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e}
  }else if(b.action==='contact'){
   if(admin||user.role==='student')return deny();
   if(!content||content.length>3000)return bad('Écrivez un message de 3 000 caractères maximum.');
   const admins=db.prepare("SELECT id FROM users WHERE role='admin'").all().filter(a=>school.info(a.id).active);
   if(!admins.length)return bad('Aucun administrateur disponible.');
   const add=db.prepare('INSERT INTO inbox(author,recipient,content,created) VALUES(?,?,?,?)');
   for(const a of admins)add.run(id,a.id,content,Date.now());
   return send(200,{ok:true});
  }else if(b.action==='read'){
   if(!Number.isInteger(b.id))return bad('Message introuvable.');
   db.prepare(admin?'UPDATE inbox SET seen=1 WHERE recipient=? AND id=?':'UPDATE deliveries SET seen=1 WHERE recipient=? AND notice=?').run(id,b.id);
  }
  if(b.action==='history'||b.action==='publish'){
   if(!admin)return deny();
   return send(200,{rows:db.prepare(`SELECT a.*,count(*) total,sum(d.seen) opened FROM announcements a JOIN deliveries d ON d.notice=a.id
    WHERE a.author=? GROUP BY a.id ORDER BY a.id DESC LIMIT 20`).all(id)});
  }
  const rows=admin?db.prepare(`SELECT i.id,i.content,i.created,i.seen,u.name,u.role FROM inbox i JOIN users u ON u.id=i.author WHERE i.recipient=? ORDER BY i.id DESC`).all(id)
   :db.prepare(`SELECT a.id,a.title,a.content,a.created,d.seen FROM announcements a JOIN deliveries d ON a.id=d.notice WHERE d.recipient=? ORDER BY a.id DESC`).all(id);
  return send(200,{rows});
 };
}
