import {validationRules} from './thresholds.mjs';
import { pathStepStates } from './src/path.js';

const day = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Africa/Casablanca', year:'numeric', month:'2-digit', day:'2-digit'
});
function schoolWeek(now = Date.now()) {
  const start = new Date(day.format(new Date(now))+'T00:00:00Z');
  start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate()+6);
  return { start:start.toISOString().slice(0,10), end:end.toISOString().slice(0,10) };
}

function chapterReport({level,classroom,levelThreshold,marks}) {
  const counted=marks.filter(m=>m.coefficient>0);
  const missingWeights=marks.some(m=>!Number.isFinite(m.coefficient));
  const missingScores=counted.some(m=>!Number.isFinite(m.score));
  const graded=counted.filter(m=>Number.isFinite(m.score));
  const weight=graded.reduce((sum,m)=>sum+m.coefficient,0);
  const provisionalAverage=weight?graded.reduce((sum,m)=>sum+m.score*m.coefficient,0)/weight:null;
  const complete=!missingWeights && counted.length>0 && !missingScores &&
    counted.every(m=>m.total>0 && m.done===m.total);
  const average=complete?provisionalAverage:null;
  const eliminated=counted.some(m=>m.eliminated);
  return {basis:'chapters',level,classroom,levelThreshold,marks,complete,levelFinished:complete,
    missingWeights,missingScores,eliminated,average,provisionalAverage,
    levelPassed:average===null?null:!eliminated && average>=levelThreshold};
}

function chapterMark({id,name,coefficient,minimum},total,done,score) {
  return {id,name,coefficient,minimum,total,done,score,
    eliminated:coefficient>0 && total>0 && done===total && score!=null && score<minimum};
}

// Reconstituer les anciennes moyennes sans écraser le document d’origine.
function archivedReport({report,issued}) {
  const saved=JSON.parse(report);
  if(saved.basis==='chapters'){
    const marks=saved.marks.map(m=>chapterMark(m,m.total,m.done,m.score));
    return {...chapterReport({...saved,marks}),issued};
  }
  const marks=saved.marks.map(m=>{
    const chapter=m.breakdown?.chapter;
    return chapterMark(m,chapter?.total??0,chapter?.count??0,chapter?.average??null);
  });
  return {...chapterReport({...saved,levelThreshold:saved.levelThreshold??10,marks}),issued,
    incompleteArchive:marks.some(m=>!m.total||m.score==null)};
}

export function parentWorkspace(db, school, studentPath, rule) {
  db.exec(`CREATE TABLE IF NOT EXISTS primary_reports (
    student INTEGER NOT NULL, class_id INTEGER NOT NULL, level INTEGER NOT NULL,
    issued INTEGER NOT NULL, report TEXT NOT NULL, PRIMARY KEY(student,class_id,level)
  )`);
  // Les échecs enregistrés avant le suivi des notes peuvent encore être affichés.
  const failures = db.prepare(`
    SELECT subject,step_id,score,0 AS passed,failed_at AS takenAt FROM teaching_failures
    WHERE student=? AND class_id=?
  `);
  const results = db.prepare(`
    SELECT subject,step_id,score,passed,taken_at AS takenAt FROM quiz_results
    WHERE student=? AND class_id=? ORDER BY id
  `);
  const grades = db.prepare('SELECT id,subject,title,score,feedback,created FROM school_grades WHERE student=? AND level=? ORDER BY created DESC,id DESC');
  const reports = db.prepare('SELECT issued,report FROM primary_reports WHERE student=? ORDER BY issued DESC');
  const saveReport = db.prepare('INSERT OR IGNORE INTO primary_reports VALUES (?,?,?,?,?)');

  const thresholds=validationRules(db);
  function overview(student,archive=true) {
    const room = school.room(student.id);
    const subjects = room ? school.context(student).subjects : [];
    const classId = room?.id ?? 0;
    const profile = JSON.parse(student.profile) || {};
    const index = new Map();
    for (const row of [...failures.all(student.id,classId),...results.all(student.id,classId)]) {
      index.set(row.subject+'/'+row.step_id, { score:row.score, passed:!!row.passed, takenAt:row.takenAt });
    }
    const week = schoolWeek();
    const plans = subjects.map(({id,name}) => {
      const { published, path } = studentPath(student,id);
      const tracking = profile.courseTracking?.[id] ?? {};
      const states = pathStepStates(tracking,path);
      const complete = {
        lesson:new Set(Array.isArray(tracking.completedLessons)?tracking.completedLessons:[]),
        chapter:new Set(Array.isArray(tracking.completedChapters)?tracking.completedChapters:[])
      };
      function step(item,kind) {
        const result = index.get(id+'/'+item.id) ?? null;
        const done = kind==='chapter' && result ? result.passed : complete[kind].has(item.id);
        const takenDay = result?.takenAt && day.format(new Date(result.takenAt));
        return {
          id:item.id,title:item.title,kind,done,state:states[item.id],result,
          doneThisWeek:!!(done && result?.passed && takenDay>=week.start && takenDay<=week.end)
        };
      }
      return { id,name,published:!!published.length,
        chapters:path.map(chapter=>({...step(chapter,'chapter'),lessons:chapter.lessons.map(lesson=>step(lesson,'lesson'))})) };
    });
    const publishedGrades=grades.all(student.id,room?.level??0).filter(row=>subjects.some(item=>item.id===row.subject));
    const marks = plans.map(plan => {
      const chapters=plan.published?plan.chapters:[];
      const valid=chapters.filter(c=>c.done && c.result?.passed && Number.isFinite(c.result.score));
      const score=valid.length?valid.reduce((sum,c)=>sum+c.result.score,0)/valid.length:null;
      const {weight,minimum}=rule(room.level,plan.id,student.id);
      return chapterMark({...plan,coefficient:weight,minimum},chapters.length,valid.length,score);
    });
    const report=chapterReport({level:room?.level??null,classroom:room?.name??null,
      levelThreshold:thresholds.get(classId).annual,marks});
    if (archive && report.levelFinished && report.average !== null) saveReport.run(student.id,room.id,room.level,Date.now(),JSON.stringify(report));
    const history = archive?reports.all(student.id).map(archivedReport):[];
    return { plans,week,report,history,publishedGrades };
  }

  function handle({user, req, send}) {
    if(user.role!=='parent')return send(403,{error:'Accès réservé aux parents.'});
    if(req.method!=='GET')return send(405,{error:'Méthode refusée.'});
    const children = school.childrenOf(user.id);
    const params = new URLSearchParams(req.url.split('?')[1]);
    const requested = params.get('childId');
    const selected = requested===null ? children[0] : children.find(child=>child.id===Number(requested));
    if(requested!==null&&!selected)return send(404,{error:'Élève introuvable.'});
    return send(200,{
      children:children.map(({id,name})=>({id,name,classroom:school.room(id)?.name??null})),
      childId:selected?.id??null,
      overview:selected?overview(selected):null
    });
  }

  return { handle, record:overview };
}
