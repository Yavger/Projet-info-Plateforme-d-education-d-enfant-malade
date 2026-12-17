function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeAvailability(availability) {
  if (!Array.isArray(availability) || !availability.length) return null;
  const slots = [];
  for (const slot of availability) {
    if (!validDate(slot?.start)) return null;
    if (slot.kind === 'day') slots.push({ kind: 'day', start: slot.start });
    else if (slot.kind === 'range' && validDate(slot.end) && slot.end >= slot.start) {
      slots.push({ kind: 'range', start: slot.start, end: slot.end });
    } else return null;
  }
  return slots.sort((first, second) => first.start.localeCompare(second.start));
}

export function helpRequests(db, school) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS help_requests (
      id INTEGER PRIMARY KEY,
      parent_id INTEGER NOT NULL,
      submission_id TEXT NOT NULL,
      student_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      availability TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(parent_id, submission_id)
    );
    CREATE TABLE IF NOT EXISTS help_responses (
      request_id INTEGER PRIMARY KEY REFERENCES help_requests(id),
      teacher_id INTEGER NOT NULL, message TEXT NOT NULL, teams TEXT NOT NULL, accepted_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS help_requests_by_class_and_subject ON help_requests(class_id, subject);
    CREATE TABLE IF NOT EXISTS help_request_reads (
      request_id INTEGER NOT NULL,
      teacher_id INTEGER NOT NULL,
      PRIMARY KEY(request_id, teacher_id)
    );
  `);

  const columns=db.prepare("PRAGMA table_info(help_requests)").all();
  for(const col of ["lesson_id","lesson_title"]){
    if(!columns.some(c=>c.name===col))db.exec("ALTER TABLE help_requests ADD COLUMN "+col+" TEXT");
  }
  const scope = `EXISTS (SELECT 1 FROM json_each(?) AS assignment
    WHERE json_extract(assignment.value,'$.id')=r.class_id AND json_extract(assignment.value,'$.subject')=r.subject)`;
  const insertRequest = db.prepare(`
    INSERT INTO help_requests (parent_id,submission_id,student_id,class_id,subject,availability,description,created_at,lesson_id,lesson_title)
    VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(parent_id,submission_id) DO NOTHING
  `);
  const teacherRequests = db.prepare(`
    SELECT r.id,r.lesson_id AS lessonId,r.lesson_title AS lessonTitle,r.subject,r.availability,r.description,r.created_at AS createdAt,c.name AS className,
      u.name AS studentName,response.message,response.teams,response.accepted_at AS acceptedAt,(read.request_id IS NOT NULL) AS seen
    FROM help_requests r JOIN classrooms c ON c.id=r.class_id JOIN users u ON u.id=r.student_id
    LEFT JOIN help_responses response ON response.request_id=r.id
    LEFT JOIN help_request_reads read ON read.request_id=r.id AND read.teacher_id=?
    WHERE ${scope} ORDER BY r.created_at DESC,r.id DESC
  `);
  const teacherRequest = db.prepare('SELECT r.id FROM help_requests r WHERE r.id=? AND ' + scope);
  const markRead = db.prepare('INSERT OR IGNORE INTO help_request_reads (request_id,teacher_id) VALUES (?,?)');

  return function handle({ user, route, req, send, body }) {
    if (route === '/api/help-requests' && user.role === 'parent') {
      const children = school.childrenOf(user.id);
      const params = new URLSearchParams(req.url.split('?')[1]);
      const requested = req.method === 'GET' ? params.get('childId') : body?.childId;
      const child = requested == null ? children[0] : children.find(item => item.id === Number(requested));
      if (requested != null && !child) return send(404, { error: 'Élève introuvable.' });
      const room = child && school.room(child.id);
      const subjects = room ? school.context(child).subjects.map(({ id, name }) => ({ id, name })) : [];
      if (req.method === 'GET') {
        const rows=child ? db.prepare(`SELECT r.id,r.lesson_id AS lessonId,r.lesson_title AS lessonTitle,r.description,r.subject,r.created_at AS createdAt,r.availability,a.message,a.teams,a.accepted_at AS acceptedAt,t.name AS teacher
          FROM help_requests r LEFT JOIN help_responses a ON a.request_id=r.id LEFT JOIN users t ON t.id=a.teacher_id
          WHERE r.parent_id=? AND r.student_id=? ORDER BY r.id DESC`).all(user.id,child.id).map(row=>({...row,availability:JSON.parse(row.availability)})) : [];
        return send(200,{childName:child?.name ?? null,subjects,rows});
      }
      if (req.method !== 'POST') return send(405, { error: 'Méthode refusée.' });
      if (!room) return send(409, { error: 'Aucun niveau n’est attribué à votre enfant.' });
      if (!subjects.some(({ id }) => id === body?.subject)) {
        return send(400, { error: 'Choisissez une matière du niveau de votre enfant.' });
      }
      const availability = normalizeAvailability(body.availability);
      if (!availability) return send(400, { error: 'Indiquez des dates valides et vérifiez l’ordre des dates de chaque période.' });
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      if (!description || description.length > 2000) {
        return send(400, { error: 'La description doit contenir entre 1 et 2 000 caractères.' });
      }
      if (typeof body.submissionId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.submissionId)) {
        return send(400, { error: 'Identifiant de demande invalide.' });
      }
      let title=null;
      if(body.lessonId!=null){
        if(typeof body.lessonId!=="string")return send(400,{error:"Cours invalide."});
        const lesson=db.prepare(`SELECT c.title AS chapter,l.title FROM teaching_steps l
          JOIN teaching_steps c ON c.id=l.parent_id AND c.class_id=l.class_id AND c.subject=l.subject
          WHERE l.id=? AND l.class_id=? AND l.subject=? AND c.parent_id IS NULL`).get(body.lessonId,room.id,body.subject);
        if(!lesson)return send(400,{error:"Ce cours est indisponible pour cette matière et ce niveau."});
        title=lesson.chapter+" · "+lesson.title;
      }
      insertRequest.run(user.id, body.submissionId, child.id, room.id, body.subject,
        JSON.stringify(availability), description, Date.now(),body.lessonId??null,title);
      return send(201, { ok: true });
    }

    if (user.role !== 'teacher') return send(403, { error: 'Accès réservé aux parents et aux professeurs concernés.' });
    const scopes = school.teachingScopes(user);
    const args = [JSON.stringify(scopes)];
    const names = new Map(scopes.map(scope=>[scope.subject,scope.subjectName]));
    if (route === '/api/help-requests' && req.method === 'GET') {
      const rows = teacherRequests.all(user.id, ...args).map(row => ({
        ...row, subjectName: names.get(row.subject), availability: JSON.parse(row.availability)
      }));
      return send(200, { rows });
    }
    if(route === '/api/help-requests/accept' && req.method === 'POST'){
      if(!Number.isInteger(body?.id)||!teacherRequest.get(body.id,...args))return send(404,{error:'Demande introuvable.'});
      const message=typeof body.message==='string'?body.message.trim():'';
      const teams=typeof body.teams==='string'?body.teams.trim():'';
      if((!message&&!teams)||message.length>2000||teams.length>3000)return send(400,{error:'Indiquez un message ou un lien de réunion Teams.'});
      if(teams){
        let url;
        try{url=new URL(teams)}catch{}
        if(url?.protocol!=='https:'||url.username||url.password||url.port||
           !['teams.microsoft.com','teams.live.com','teams.cloud.microsoft'].includes(url.hostname))
          return send(400,{error:'Le lien doit être une adresse HTTPS de Microsoft Teams.'});
      }
      const result=db.prepare('INSERT OR IGNORE INTO help_responses VALUES(?,?,?,?,?)').run(body.id,user.id,message,teams,Date.now());
      if(!result.changes)return send(409,{error:'Cette demande a déjà été acceptée.'});
      markRead.run(body.id,user.id);
      return send(200,{ok:true});
    }
    if (route === '/api/help-requests/read' && req.method === 'POST') {
      if (!Number.isInteger(body?.id) || !teacherRequest.get(body.id, ...args)) {
        return send(404, { error: 'Demande introuvable.' });
      }
      markRead.run(body.id, user.id);
      return send(200, { ok: true });
    }
    return send(405, { error: 'Méthode refusée.' });
  };
}
