import {readFileSync} from 'node:fs';
import {createHash, randomBytes, scryptSync} from 'node:crypto';
import {join} from 'node:path';

export function installerDemo(db, root) {
  // La démonstration utilise une base neuve. Ne jamais écraser les essais déjà faits.
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
      const read = name => readFileSync(join(root, '..', name));
      const data = JSON.parse(read('contenu/programme.json'));
      const codes = new Map(Array.from(read('IDENTIFIANTS.txt').toString('utf8')
        .matchAll(/^Identifiant : ([a-z.]+)\r?\nMot de passe : ([A-Za-z0-9]{8})\r?$/gm), m=>[m[1],m[2]]));
      if (codes.size !== 4) throw Error('Restaurez le fichier IDENTIFIANTS.txt fourni dans le ZIP.');
      for (const room of data.levels) {
        db.prepare('INSERT INTO classrooms(id,name,level,items) VALUES(?,?,?,?)')
          .run(room.id,room.name,room.level,room.items);
      }
      for (const a of data.accounts) {
        const salt = randomBytes(16).toString('hex');
        const hash = scryptSync(codes.get(a.login),salt,64).toString('hex');
        db.prepare('INSERT INTO users(id,email,name,role,hash,salt) VALUES(?,?,?,?,?,?)')
          .run(a.id,a.login,a.name,a.role,hash,salt);
        db.prepare('INSERT INTO links(uid,info,active) VALUES(?,?,1)').run(a.id,a.info);
      }
      for (const t of data.steps) {
        db.prepare('INSERT INTO teaching_steps(id,class_id,subject,parent_id,position,title,content,quiz) VALUES(?,?,?,?,?,?,?,?)')
          .run(t.id,t.class_id,t.subject,t.parent_id,t.position,t.title,t.content,JSON.stringify(t.quiz));
      }
      for (const f of data.files) {
        const bytes = read(join('contenu', f.path));
        if (createHash('sha256').update(bytes).digest('hex') !== f.sha256)
          throw Error('Support incomplet. Extrayez à nouveau le ZIP. Fichier concerné : '+f.name);
        db.prepare('INSERT INTO teaching_files(step_id,kind,mime,name,bytes) VALUES(?,?,?,?,?)')
          .run(f.step_id,f.kind,f.mime,f.name,bytes);
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
