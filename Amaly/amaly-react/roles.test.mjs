import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import backend from './backend.mjs';
import {school} from './school.mjs';

import {scryptSync} from 'node:crypto';

test('Accès immédiat et séparation des messages et des annonces',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'amaly-roles-'));
 const prior=process.env.AMALY_DATA_DIR;
 process.env.AMALY_DATA_DIR=dir;
 t.after(()=>{if(prior===undefined)delete process.env.AMALY_DATA_DIR;else process.env.AMALY_DATA_DIR=prior});
 const db=new DatabaseSync(join(dir,'amaly.sqlite'));
 db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,role TEXT,hash TEXT,salt TEXT,profile TEXT DEFAULT '{}')");
 const schoolDB=school(db);
 schoolDB.admin({action:"room",name:"Primaire",items:["math"]});
 const password='Test1234';
 for(const [i,role] of ['admin','teacher','student','parent','deleted'].entries()){
  const id=i+1,salt=String(id);
  db.prepare("INSERT INTO users(id,email,name,role,hash,salt) VALUES(?,?,?,?,?,?)").run(id,role,role,role,scryptSync(password,salt,64).toString('hex'),salt);
  const info=[{},{teachingAssignments:[{subject:'math',classes:[1]}]},{classId:1},{children:[3]},{}][i];
  schoolDB.save(id,info,false);
 }
 db.close();
 let handler;
 backend(dir).configureServer({middlewares:{use(fn){handler=fn}}});
 async function call(cookie,path,body,status=200){
  const req=Readable.from(body?[Buffer.from(JSON.stringify(body))]:[]);
  Object.assign(req,{headers:{cookie,'content-type':'application/json'},url:'/api/'+path,method:body?'POST':'GET',socket:{remoteAddress:'local'}});
  let result;
  const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(v){result=JSON.parse(v)}};
  await handler(req,res);
  assert.equal(res.statusCode,status,path+' '+result?.error);
  return {...result,cookie};
 }

 async function login(email){return (await call('','login',{email,password})).cookie}
 const a=await login('admin'),prof=await login('teacher'),s=await login('student'),p=await login('parent');
 await call('','login',{email:'deleted',password},401);
 const child=3,teacher={id:2};
 await call(a,'notices',{action:'publish',ids:[3],title:'Annonce',content:'Bienvenue'});
 assert.equal((await call(s,'notices')).rows[0].title,'Annonce');
 await call(s,'notices',{action:'contact',content:'Test'},403);
 const studentLife=await call(s,'life');
 assert.deepEqual(studentLife.contacts,[]);
 assert.deepEqual(studentLife.messages,[]);
 await call(s,'life',{action:'message',recipient:teacher.id,content:'Question'},403);
 await call(s,'life',{action:'read',message:1},403);
 await call(prof,'life',{action:'message',recipient:child,content:'Réponse'},403);
 await call(a,'life',{action:'message',recipient:child,content:'Administration'},403);
 const parentUser=(await call(p,'me')).user;
 const sent=(await call(p,'life',{child,action:'message',recipient:teacher.id,content:'Question'})).messages[0];
 assert.equal(sent.seen,0);
 await call(prof,'life',{action:'read',peer:parentUser.id,message:sent.id});
 assert.equal((await call(p,'life',{child})).messages[0].seen,1);
 await call(prof,'life',{action:'message',recipient:parentUser.id,content:'Réponse'});
 assert.equal((await call(p,'life',{child})).messages[0].content,'Réponse');
});
