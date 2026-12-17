import { sendMedia } from './media.mjs';

const categories = ['Littérature','Sciences','Histoire'];
const bookView = book => ({
  ...book, id:'pdf-'+book.id, url:'/api/library-books/'+book.id+'/pdf',
  genre:'PDF', color:'#e4d7fa', art:'📖'
});

export function library(db, school) {
  db.exec(`CREATE TABLE IF NOT EXISTS library_books (
    id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL, title TEXT NOT NULL,
    author TEXT NOT NULL, category TEXT NOT NULL, bytes BLOB NOT NULL
  )`);
  const books = db.prepare(`
    SELECT b.id,b.title,b.author,b.category,c.name AS className
    FROM library_books b JOIN classrooms c ON c.id=b.class_id
    WHERE class_id IN (SELECT value FROM json_each(?)) ORDER BY b.id DESC
  `);
  const metadata = db.prepare('SELECT class_id,length(bytes) AS length FROM library_books WHERE id=?');
  const bytes = db.prepare('SELECT substr(bytes,?,?) AS bytes FROM library_books WHERE id=?');
  const insert = db.prepare('INSERT INTO library_books(class_id,title,author,category,bytes) VALUES(?,?,?,?,?)');

  function classIds(user) {
    if (user.role==='teacher') return [...new Set(school.teachingScopes(user).map(scope=>scope.id))];
    if (user.role==='student') {
      const room = school.room(user.id);
      if (room) return [room.id];
    }
    return [];
  }

  return {
    list(user) {
      return books.all(JSON.stringify(classIds(user))).map(bookView);
    },
    add(user, req, send, body, files) {
      if (user.role!=='teacher') return send(403,{error:'Accès réservé aux professeurs.'});
      if (req.method!=='POST') return send(405,{error:'Méthode refusée.'});
      const {classId,category}=body;
      const room=school.teachingScopes(user).find(scope=>scope.id===classId);
      if (!room) return send(404,{error:'Niveau introuvable.'});
      const title=typeof body.title==='string'?body.title.trim():'';
      const author=typeof body.author==='string'?body.author.trim():'';
      if (!title || title.length>150 || author.length>120 || !categories.includes(category) || !files.pdf) {
        return send(400,{error:'Indiquez un titre, un rayon et un fichier PDF valide.'});
      }
      const {lastInsertRowid}=insert.run(classId,title,author,category,files.pdf.bytes);
      return send(201,{book:bookView({id:lastInsertRowid,title,author,category,className:room.name})});
    },
    open(user,req,res,send,id) {
      if (!['GET','HEAD'].includes(req.method)) return send(405,{error:'Méthode refusée.'});
      const file=metadata.get(id);
      if (!file || !classIds(user).includes(file.class_id)) return send(404,{error:'Livre introuvable.'});
      return sendMedia(req,res,send,{mime:'application/pdf',length:file.length},
        (start,length)=>bytes.get(start,length,id).bytes);
    }
  };
}
