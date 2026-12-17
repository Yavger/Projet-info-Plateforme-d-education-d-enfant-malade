import { quizScore } from "./path-quizzes.mjs";
import { removeChoice } from "./src/quizChoices.js";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { teaching } from "./teaching.mjs";

test("Publication, accès, échec, délai de 24 h et validation à exactement 50 %", async t => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,profile TEXT); INSERT INTO users VALUES(2,'{}')");
  const room = { id: 1, subject: "math" };
  const app = teaching(db, {
    teachingScopes: () => [room], room: () => room, context: () => ({ subjects: [{id:"math"}] })
  }, {});
  const call = (role, route, body, query = "") => app.handle({
    user: {role, id: role === "teacher" ? 1 : 2, profile: db.prepare("SELECT profile FROM users").get().profile},
    route: "/api/" + route, req: {method: body ? "POST" : "GET", url: "/api/" + route + "?" + query},
    body, files: {}, send: (status, data) => ({status, ...data})
  });
  const save = data => call("teacher", "teacher/path", {classId:1, subjectId:"math", ...data});
  const get = id => call("student", "path-quiz", null, "subjectId=math&stepId=" + id);
  const submit = (stepId, version, answers) => call("student", "path-quiz", {subjectId:"math", stepId, version, answers});
  const quiz = [1,2,3,4].map(i => ({question:"Question " + i, options:["A","B","C"], answer:0}));
  const paths = async () => (await call("student","student-paths")).paths.math;
  assert.deepEqual(await paths(), []);
  assert.equal((await get("observer")).status,404);
  const {stepId:id} = await save({title:"Calcul",quiz:null});
  assert.equal((await paths())[0].title,"Calcul");
  assert.deepEqual((await paths())[0].lessons,[]);
  const publish = {action:"publishQuiz", id, quiz, previousQuiz:null};
  assert.equal((await save(publish)).status,404);
  for (const value of [undefined,null,[]]) {
    assert.equal((await save({title:"Sommes",parentId:id,group:1,quiz:value})).status,400);
  }
  assert.deepEqual((await paths())[0].lessons,[]);
  const {stepId:lesson} = await save({title:"Sommes",parentId:id,group:1,quiz});
  assert.equal((await save({id:lesson,title:"Sommes",parentId:id,group:1,quiz:null})).status,400);
  // Ancien cours sans quiz : le professeur peut le régulariser.
  db.prepare("UPDATE teaching_steps SET quiz='null' WHERE id=?").run(lesson);
  assert.equal((await paths())[0].lessons[0].hasQuiz,false);
  assert.equal((await get(lesson)).status,409);
  const courseQuiz = {...publish,kind:"lesson",id:lesson};
  assert.equal((await save({...publish,kind:"lesson"})).status,404);
  assert.equal((await save({...publish,id:lesson})).status,404);
  assert.equal((await save(courseQuiz)).status,200);
  assert.equal((await save(courseQuiz)).status,409);
  assert.equal((await save({id:lesson,title:"Sommes",parentId:id,group:1})).status,200);
  const [visible] = await paths();
  assert.equal(visible.hasQuiz,false);
  assert.equal(visible.lessons[0].hasQuiz,true);
  assert.equal("quiz" in visible.lessons[0],false);
  for (const points of [0,-1,null,"2",0.001]) {
    const invalid = [{...quiz[0],points},...quiz.slice(1)];
    assert.equal((await save({title:"Barème",parentId:id,group:1,quiz:invalid})).status,400);
  }
  const weighted = quiz.map((q,i)=>({...q,points:[0.5,1.5,2,6][i]}));
  const {stepId:second} = await save({title:"Différences",parentId:id,group:1,quiz:weighted});
  const readSecond = () => call("student","student-lesson",null,"subjectId=math&stepId="+second);
  assert.equal((await readSecond()).status,403);
  assert.equal((await get(second)).status,409);
  const {stepId:next} = await save({title:"Suite",quiz});
  const twenty = Array.from({length:20},(_,i)=>({...quiz[0],question:"Q"+(i+1)}));
  const otherCourse = {title:"Autre",parentId:next,group:1};
  assert.equal((await save({...otherCourse,quiz:[...twenty,quiz[0]]})).status,400);
  const {stepId:other} = await save({...otherCourse,quiz:twenty});
  assert.equal((await get(id)).status,409);
  assert.equal((await submit(lesson,(await get(lesson)).version,[1,1,1,1])).passed,false);
  assert.equal((await readSecond()).status,403);
  assert.equal((await get(second)).status,409);
  const retry=quiz.map(q=>({...q,question:"Reprise "+q.question}));
  db.prepare('UPDATE teaching_failures SET failed_at=0,replacement=? WHERE step_id=?').run(JSON.stringify(retry),lesson);
  assert.equal((await submit(lesson,(await get(lesson)).version,[0,0,0,0])).passed,true);
  assert.equal((await readSecond()).status,200);
  assert.equal((await get(id)).status,409);
  const exam = await get(second);
  assert.deepEqual(exam.questions.map(q=>q.points),[0.5,1.5,2,6]);
  assert.ok(exam.questions.every(q=>!("answer" in q)));
  const weightedResult = await submit(second,exam.version,[1,1,1,0]);
  assert.equal(weightedResult.score,12);
  assert.equal(weightedResult.passed,true);
  assert.equal((await get(id)).status,409);
  assert.equal((await save({...publish,classId:2})).status,404);
  assert.equal((await save({...publish,quiz:[]})).status,400);
  for (const options of [["A"], ["A"," A "], Array.from("ABCDEFGHIJK")]) {
    assert.equal((await save({...publish,quiz:[{...quiz[0],options},...quiz.slice(1)]})).status,400);
  }
  quiz[0].options = ["A","B"];
  quiz[2].options = Array.from("ABCD");
  quiz[3] = {...quiz[3], options:Array.from("ABCDEFGHIJ"), answer:9};
  assert.equal((await save(publish)).status,200);
  assert.equal((await save(publish)).status,409);
  const before=await get(id);
  assert.equal(before.threshold,9);
  db.prepare('INSERT OR REPLACE INTO validation_rules VALUES(1,6,10,12)').run();
  assert.equal((await submit(id,before.version,[0,0,0,0])).status,409);
  const {version,questions,threshold} = await get(id);
  assert.equal(threshold,10);
  assert.deepEqual(questions.map(q => q.options.length),[2,3,4,10]);
  assert.equal("answer" in questions[0],false);
  assert.equal((await submit(id,version,[0])).status,400);
  const profile = JSON.parse(db.prepare("SELECT profile FROM users").get().profile);
  profile.courseTracking.math.completedLessons.push("prior-lesson");
  profile.courseTracking.math.completedChapters=["prior-chapter"];
  db.prepare("UPDATE users SET profile=?").run(JSON.stringify(profile));
  const failed = await submit(id,version,[1,1,1,9]);
  assert.equal(failed.score,5);
  const {taken_at} = db.prepare("SELECT taken_at FROM quiz_results WHERE passed=0 AND step_id=?").get(id);
  assert.equal(failed.attempt.retryAt - taken_at,86400000);
  assert.equal((await get(id)).questions,undefined);
  assert.equal((await submit(id,version,[0,0,0,0])).status,409);
  assert.equal((await get(other)).status,409);
  db.exec("UPDATE teaching_failures SET failed_at=failed_at-86400000");
  assert.equal(failed.restart,true);
  assert.deepEqual(failed.tracking.completedLessons,["prior-lesson"]);
  assert.deepEqual(failed.tracking.completedChapters,["prior-chapter"]);
  assert.equal((await get(id)).status,409);
  assert.equal((await get(other)).status,409);
  assert.equal((await readSecond()).status,403);
  assert.equal((await submit(lesson,(await get(lesson)).version,[0,0,0,0])).passed,true);
  assert.equal((await get(id)).status,409);
  assert.equal((await submit(second,(await get(second)).version,[1,1,1,0])).passed,true);
  db.exec("UPDATE teaching_failures SET failed_at=failed_at+86400000");
  assert.equal((await get(id)).questions,undefined);
  assert.equal((await submit(id,version,[0,1,1,9])).status,409);
  db.exec("UPDATE teaching_failures SET failed_at=failed_at-86400000");
  const result = await submit(id,(await get(id)).version,[0,1,1,9]);
  assert.equal(result.score,10);
  assert.equal(result.passed,true);
  const full = await get(other);
  assert.equal(full.questions.length,20);
  assert.equal((await submit(other,full.version,Array(20).fill(0))).score,20);
});

test("Retirer un choix conserve la réponse ciblée ou demande une nouvelle sélection", () => {
  const item = {options:["A","B","C","D"], answer:2};
  assert.deepEqual(removeChoice(item,0), {options:["B","C","D"], answer:1});
  assert.equal(removeChoice(item,2).answer,null);
  assert.equal(removeChoice(item,3).answer,2);
});


test("Barème des anciens quiz et seuil exact avec points décimaux",()=>{
  const q = {answer:0,options:["A","B"]};
  assert.equal(quizScore([q,q,q,q],[0,1,1,1]),5);
  const weighted = [0.1,0.2,0.3].map(points=>({...q,points}));
  assert.equal(quizScore(weighted,[1,1,0]),10);
  assert.equal(quizScore(weighted,[0,0,0]),20);
});
