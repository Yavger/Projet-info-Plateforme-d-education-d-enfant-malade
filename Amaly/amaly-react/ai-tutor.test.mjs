import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chatService} from './ai-tutor.mjs';
import {askAmaly} from './openrouter.mjs';

function settings(){
 const config=join(mkdtempSync(join(tmpdir(),'amal-chat-')),'cles-api.txt');
 writeFileSync(config,'MODEL_1_ID=example/test\nMODEL_1_API_KEY=demo');
 return config;
}

test('Amal utilise le contexte de la fenêtre sans enregistrer le fil',async t=>{
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec("CREATE TABLE amal_turns(student,created); INSERT INTO amal_turns VALUES(1,9999999999999),(2,9999999999999)");
 const chat=chatService(db,settings(),{context:()=>({level:'CE2',subjects:[]})},{});
 const call=history=>chat.handle({id:1,role:'student',profile:'{}'},'POST',{question:'Pourquoi ?',history},
   (status,data)=>({status,...data}));
 let seen;
 t.mock.method(globalThis,'fetch',async(_,options)=>{
  seen=JSON.parse(options.body).messages;
  return Response.json({choices:[{message:{content:'réponse'}}]});
 });
 assert.equal((await call(['Combien ?', 'Deux'])).status,200);
 assert.equal(seen.length,4);
 assert.equal((await call([])).status,200);
 assert.equal(seen.length,2);
 assert.equal((await call(['seul'])).status,400);
 assert.deepEqual(db.prepare('SELECT student FROM amal_turns').all().map(row=>row.student),[2]);
});

test('Le flux garde les accents et masque les balises de réflexion fragmentées',async()=>{
 const parts=[];
 const events=['<thi','nk>secret</th','ink>Hé','llo'].map(content=>'data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\n');
 const bytes=new TextEncoder().encode(events.join('')+'data: [DONE]\n\n');
 const fetcher=async()=>new Response(new ReadableStream({start(c){
  for(const byte of bytes)c.enqueue(Uint8Array.of(byte));
  c.close();
 }}),{headers:{'Content-Type':'text/event-stream'}});
 const answer=await askAmaly(settings(),[],{fetcher,env:{},onDelta:t=>parts.push(t)});
 assert.deepEqual(parts,['Hé','llo']);
 assert.equal(answer,'Héllo');
});
