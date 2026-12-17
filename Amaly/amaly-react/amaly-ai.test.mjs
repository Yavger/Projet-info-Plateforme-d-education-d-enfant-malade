import test from 'node:test';
import assert from 'node:assert/strict';
import {askAmaly,diagnostic,template} from './openrouter.mjs';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

function config(values){
 const file=join(mkdtempSync(join(tmpdir(),'amaly-ai-')),'settings.txt');
 writeFileSync(file,values);
 return file;
}
const reply=content=>Response.json({choices:[{message:{content}}]});
test('Chaque fournisseur reçoit seulement sa clé et les quiz invalides sont écartés',async()=>{
 const calls=[];
 const fetcher=async(url,options)=>{
  calls.push([new URL(url).host,options.headers.Authorization]);
  if(calls.length===1)return new Response(null,{status:401});
  if(calls.length===2)return reply('invalide');
  return reply('[1]');
 };
 const result=await askAmaly(config('GROQ_API_KEY=a\nCEREBRAS_API_KEY=b\nDEEPSEEK_API_KEY=c'),[],{env:{},fetcher,quiz:true,parse:JSON.parse});
 assert.deepEqual(result,[1]);
 assert.deepEqual(calls,[['api.groq.com','Bearer a'],['api.cerebras.ai','Bearer b'],['api.deepseek.com','Bearer c']]);
});
test('Configuration historique OpenRouter et absence de clé',async()=>{
 const fetcher=async url=>{assert.equal(new URL(url).host,'openrouter.ai');return reply('ok')};
 assert.equal(await askAmaly(config('OPENROUTER_API_KEY=test\nQUIZ_MODEL=test/model'),[],{env:{},quiz:true,fetcher}),'ok');
 await assert.rejects(askAmaly(config(''),[],{env:{},fetcher}),/IA non configurée/);
});

test('Une route par usage avec sélection du modèle et clés distinctes',async()=>{
 const file=config(`CHAT_PROVIDERS=openrouter
COACH_PROVIDERS=cerebras
QUIZ_PROVIDERS=deepseek
PRACTICE_PROVIDERS=groq`);
 const env={GROQ_API_KEY:'g',CEREBRAS_API_KEY:'c',DEEPSEEK_API_KEY:'d',OPENROUTER_API_KEY:'common',
   ASSISTANT_API_KEY:'Bearer personal',ASSISTANT_MODEL:'test/model',GROQ_STUDENT_MODEL:'short'};
 const calls=[];
 const fetcher=async(url,o)=>{
  calls.push([new URL(url).hostname,o.headers.Authorization,JSON.parse(o.body).model]);
  return reply('ok');
 };
 for(const [teacher,quiz] of [[false,false],[true,false],[true,true],[false,true]]){
  await askAmaly(file,[],{env,fetcher,teacher,quiz});
 }
 assert.deepEqual(calls,[
  ['openrouter.ai','Bearer personal','test/model'],
  ['api.cerebras.ai','Bearer c','qwen-3.8-27b'],
  ['api.deepseek.com','Bearer d','deepseek-flash'],
  ['api.groq.com','Bearer g','short']
 ]);
 assert.deepEqual(diagnostic(file,env),{CHAT:'OpenRouter',COACH:'Cerebras',QUIZ:'DeepSeek',PRACTICE:'Groq'});
});

test('Aucun envoi imprévu et relecture immédiate des clés',async()=>{
 const file=config('CHAT_PROVIDERS=off');
 let calls=0;
 const options={env:{GROQ_API_KEY:'another'},fetcher:async()=>{calls++;return reply('ok')}};
 await assert.rejects(askAmaly(file,[],options),/désactivée/);
 writeFileSync(file,'CHAT_PROVIDERS=openrouter');
 await assert.rejects(askAmaly(file,[],options),/non configurée/);
 writeFileSync(file,'CHAT_PROVIDERS=unknown');
 await assert.rejects(askAmaly(file,[],options),/inconnu/);
 assert.equal(calls,0);
 writeFileSync(file,'CHAT_PROVIDERS=openrouter\nOPENROUTER_API_KEY="Bearer test"');
 assert.equal(await askAmaly(file,[],options),'ok');
 assert.equal(calls,1);
});

test('Quota OpenRouter et relais autorisé sans fuite du message fournisseur',async()=>{
 const file=config('OPENROUTER_API_KEY=q\nDEEPSEEK_API_KEY=d\nCHAT_PROVIDERS=openrouter');
 const hosts=[];
 const fetcher=async url=>{
  hosts.push(new URL(url).hostname);
  return hosts.length===3?reply('ok'):Response.json({error:{message:'daily secret'}},{status:429});
 };
 await assert.rejects(askAmaly(file,[],{fetcher,env:{}}),e=>/quota quotidien/.test(e.message)&&!e.message.includes('secret'));
 assert.equal(await askAmaly(file,[],{fetcher,env:{CHAT_PROVIDERS:'openrouter,deepseek'}}),'ok');
 assert.deepEqual(hosts,['openrouter.ai','openrouter.ai','api.deepseek.com']);
});

test('OpenRouter limite chaque envoi au fournisseur demandé et utilise sa clé dédiée ou la clé commune',async()=>{
 const file=config(template);
 const env={OPENROUTER_API_KEY:'common',OPENROUTER_GROQ_API_KEY:'g',OPENROUTER_CEREBRAS_API_KEY:'c',
  OPENROUTER_DEEPSEEK_API_KEY:'d',CHAT_PROVIDERS:'openrouter-groq',COACH_PROVIDERS:'openrouter-cerebras',
  QUIZ_PROVIDERS:'openrouter-deepseek',PRACTICE_PROVIDERS:'openrouter-groq'};
 const calls=[];
 const fetcher=async(url,o)=>{
  const {provider,model}=JSON.parse(o.body);
  calls.push([url,o.headers.Authorization,provider,model]);
  return reply('ok');
 };
 for(const [teacher,quiz] of [[false,false],[true,false],[true,true],[false,true]]){
  if (!teacher && quiz) delete env.OPENROUTER_GROQ_API_KEY;
  await askAmaly(file,[],{env,fetcher,teacher,quiz});
 }
 assert.deepEqual(calls,[
  ['g','groq','openai/gpt-oss-20b'],['c','cerebras','openai/gpt-oss-120b'],
  ['d','deepseek','deepseek/deepseek-v4.1-flash-1214'],['common','groq','openai/gpt-oss-20b']
 ].map(([key,target,model])=>['https://openrouter.ai/api/v1/chat/completions','Bearer '+key,{only:[target],allow_fallbacks:false},model]));
 await assert.rejects(askAmaly(file,[],{env:{GROQ_API_KEY:'sk-or-test'},fetcher}),/OPENROUTER_GROQ_API_KEY/);
 assert.equal(calls.length,4);
});

test('Clé propre à chaque modèle OpenRouter, même chez un fournisseur commun',async()=>{
 const file=config(`MODEL_1_ID=org/first
MODEL_1_API_KEY=one
MODEL_1_PROVIDER=groq
MODEL_2_ID=org/second
MODEL_2_API_KEY=two
MODEL_2_PROVIDER=groq
MODEL_12_ID=org/free-choice
MODEL_12_API_KEY=three
CHAT_PROVIDERS=model-1
COACH_PROVIDERS=model-2
QUIZ_PROVIDERS=model-12
PRACTICE_PROVIDERS=model-4
OPENROUTER_API_KEY=unused`);
 const calls=[];
 const fetcher=async(url,o)=>{
  const {provider,model}=JSON.parse(o.body);
  calls.push([new URL(url).hostname,model,o.headers.Authorization,provider?.only]);
  return reply('ok');
 };
 for(const [teacher,quiz] of [[false,false],[true,false],[true,true]])
  await askAmaly(file,[],{teacher,quiz,fetcher,env:{}});
 await assert.rejects(askAmaly(file,[],{quiz:true,fetcher,env:{}}),/non configurée/);
 assert.deepEqual(calls,[
  ['openrouter.ai','org/first','Bearer one',['groq']],
  ['openrouter.ai','org/second','Bearer two',['groq']],
  ['openrouter.ai','org/free-choice','Bearer three',undefined]
 ]);
});

test('Le fichier simplifié affecte trois clés aux quatre fonctions',()=>{
 const file=config(template);
 assert.equal(template.match(/_API_KEY=/g).length,3);
 assert.deepEqual(diagnostic(file,{MODEL_1_API_KEY:'a',MODEL_2_API_KEY:'b',MODEL_3_API_KEY:'c'}),{
  CHAT:'OpenRouter · model-1',COACH:'OpenRouter · model-2',QUIZ:'OpenRouter · model-3',PRACTICE:'OpenRouter · model-1'
 });
});
