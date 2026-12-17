const defaults = {lesson:6, chapter:9, annual:10};
function valid(n){return Number.isFinite(n)&&n>=0&&n<=20}
export function validationRules(db) {
 db.exec(`CREATE TABLE IF NOT EXISTS validation_rules (
   room INTEGER PRIMARY KEY, lesson REAL NOT NULL, chapter REAL NOT NULL, annual REAL NOT NULL);
 CREATE TABLE IF NOT EXISTS subject_thresholds (
   room INTEGER NOT NULL, subject TEXT NOT NULL, lesson REAL, chapter REAL, PRIMARY KEY(room,subject))`);
 const lookup=db.prepare('SELECT lesson,chapter,annual FROM validation_rules WHERE room=?');
 const overrides=db.prepare('SELECT subject,lesson,chapter FROM subject_thresholds WHERE room=?');
 const find=db.prepare('SELECT lesson,chapter FROM subject_thresholds WHERE room=? AND subject=?');
 return {
  get(room,subject){
   const base=lookup.get(room??0)??{...defaults};
   const own=subject&&find.get(room,subject);
   return own?{lesson:own.lesson??base.lesson,chapter:own.chapter??base.chapter,annual:base.annual}:base;
  },
  overrides(room){return Object.fromEntries(overrides.all(room).map(({subject,...values})=>[subject,values]))},
  set(room,rules){
   const values=Object.keys(defaults).map(key=>rules?.[key]);
   if(!values.every(valid))throw Error('Chaque seuil doit être compris entre 0 et 20.');
   db.prepare('INSERT OR REPLACE INTO validation_rules VALUES(?,?,?,?)').run(room,...values);
  },
  customize(room,subject,rules){
   const {lesson,chapter}=rules??{};
   if(![lesson,chapter].every(v=>v===null||valid(v)))throw Error('Chaque seuil doit être compris entre 0 et 20.');
   if(lesson===null&&chapter===null)db.prepare('DELETE FROM subject_thresholds WHERE room=? AND subject=?').run(room,subject);
   else db.prepare('INSERT OR REPLACE INTO subject_thresholds VALUES(?,?,?,?)').run(room,subject,lesson,chapter);
  }
 };
}
