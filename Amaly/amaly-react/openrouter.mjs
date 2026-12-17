import fs from 'node:fs';

export const template = `# AMALY · OpenRouter · Colle chaque clé après API_KEY=

# 1 · Assistant élève et entraînements
MODEL_1_ID=openrouter/free
MODEL_1_API_KEY=
MODEL_1_PROVIDER=

# 2 · Préparation des cours
MODEL_2_ID=openrouter/free
MODEL_2_API_KEY=
MODEL_2_PROVIDER=

# 3 · Création des QCM
MODEL_3_ID=openrouter/free
MODEL_3_API_KEY=
MODEL_3_PROVIDER=
`;

const routed = {
 groq:'openai/gpt-oss-20b',
 cerebras:'openai/gpt-oss-120b',
 deepseek:'deepseek/deepseek-v4.1-flash-1214'
};

const fields = [
 "OPENROUTER_API_KEY",
 "OPENROUTER_GROQ_API_KEY",
 "OPENROUTER_CEREBRAS_API_KEY",
 "OPENROUTER_DEEPSEEK_API_KEY",
 "OPENROUTER_GROQ_MODEL",
 "OPENROUTER_CEREBRAS_MODEL",
 "OPENROUTER_DEEPSEEK_MODEL",
 "CHAT_PROVIDERS",
 "COACH_PROVIDERS",
 "QUIZ_PROVIDERS",
 "PRACTICE_PROVIDERS",
 "GROQ_API_KEY",
 "CEREBRAS_API_KEY",
 "DEEPSEEK_API_KEY",
 "GROQ_STUDENT_MODEL",
 "GROQ_TEACHER_MODEL",
 "CEREBRAS_MODEL",
 "DEEPSEEK_MODEL",
 "ASSISTANT_MODEL",
 "QUIZ_MODEL",
 "ASSISTANT_API_KEY",
 "QUIZ_API_KEY"
];

function readSettings(config, env) {
 let raw;
 try { raw=fs.readFileSync(config,'utf8'); }
 catch { throw Error('Impossible de lire cles-api.txt. Vérifiez le dossier amaly-local-data.'); }
 const values={};
 const isModel=key=>/^MODEL_[1-9]\d*_(ID|API_KEY|PROVIDER)$/.test(key);
 for (const line of raw.split(/\r?\n/)) {
  const match=line.trim().match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
  if (!match || (!fields.includes(match[1]) && !isModel(match[1]))) continue;
  const [,key,value]=match;
  if (Object.hasOwn(values,key)) throw Error('Ligne en double dans cles-api.txt · '+key);
  values[key]=value.replace(/^(["'])(.*)\1$/,'$2').trim();
 }
 for (const key of new Set([...fields,...Object.keys(values),...Object.keys(env).filter(isModel)])) {
  let value=env[key]?.trim() || values[key] || '';
  if (key.endsWith('_API_KEY')) value=value.replace(/^Bearer\s+/i,'').trim();
  if (['GROQ_API_KEY','CEREBRAS_API_KEY','DEEPSEEK_API_KEY'].includes(key) && /^sk-or-/i.test(value))
   throw Error('Déplacez la clé OpenRouter de '+key+' vers OPENROUTER_'+key+'.');
  values[key]=value;
 }
 return values;
}

const endpoints={
 groq:['Groq','GROQ_API_KEY','https://api.groq.com/openai/v1/chat/completions'],
 cerebras:['Cerebras','CEREBRAS_API_KEY','https://api.cerebras.ai/v1/chat/completions'],
 deepseek:['DeepSeek','DEEPSEEK_API_KEY','https://api.deepseek.com/chat/completions'],
 openrouter:['OpenRouter','OPENROUTER_API_KEY','https://openrouter.ai/api/v1/chat/completions']
};

function providersFor(values,teacher,quiz) {
 const usage=teacher?(quiz?'QUIZ':'COACH'):(quiz?'PRACTICE':'CHAT');
 const field=usage+'_PROVIDERS';
 // Sans routage explicite, les blocs numérotés suivent le modèle de fichier simplifié.
 const defaultsByUsage={CHAT:'model-1',PRACTICE:'model-1',COACH:'model-2',QUIZ:'model-3'};
 const numbered=Object.keys(values).some(key=>/^MODEL_[1-3]_ID$/.test(key));
 const order=values[field].toLowerCase() || (numbered?defaultsByUsage[usage]:'');
 if (order==='off') return [];
 const ids=order ? order.split(',').map(id=>id.trim()) : [
  ...Object.keys(endpoints),
  ...Object.keys(routed).filter(id=>values['OPENROUTER_'+id.toUpperCase()+'_API_KEY']).map(id=>'openrouter-'+id)
 ];
 const router=quiz?'QUIZ':'ASSISTANT';
 const groq=teacher?'GROQ_TEACHER_MODEL':'GROQ_STUDENT_MODEL';
 const defaults=['openai/gpt-oss-20b','openai/gpt-oss-120b'];
 if (teacher) defaults.reverse();
 const models={
  groq:values[groq]?[values[groq]]:[...defaults,'qwen/qwen3.8-27b'],
  cerebras:[values.CEREBRAS_MODEL||'qwen-3.8-27b'],
  deepseek:[values.DEEPSEEK_MODEL||'deepseek-flash'],
  openrouter:[values[router+'_MODEL']||'openrouter/free']
 };
 return [...new Set(ids)].flatMap(id=>{
  if (/^model-[1-9]\d*$/.test(id)) {
   const prefix=id.toUpperCase().replace('-','_');
   const secret=prefix+'_API_KEY';
   if (!values[secret]) return [];
   const model=values[prefix+'_ID']||'';
   const target=values[prefix+'_PROVIDER']?.toLowerCase();
   if (!/^[a-z0-9._-]+\/[a-z0-9._:-]+$/i.test(model))
    throw Error('Vérifiez '+prefix+'_ID dans cles-api.txt.');
   if (target && !/^[a-z0-9_-]+(?:\/[a-z0-9._-]+)?$/.test(target))
    throw Error('Vérifiez '+prefix+'_PROVIDER dans cles-api.txt.');
   return [{name:'OpenRouter · '+id,secret,url:endpoints.openrouter[2],model,
    provider:target?{only:[target],allow_fallbacks:false}:undefined}];
  }
  if (id.startsWith('openrouter-')) {
   const target=id.slice('openrouter-'.length);
   if (!Object.hasOwn(routed,target)) throw Error('Destination OpenRouter inconnue dans '+field+'.');
   const prefix='OPENROUTER_'+target.toUpperCase();
   const secret=values[prefix+'_API_KEY']?prefix+'_API_KEY':'OPENROUTER_API_KEY';
   if (!values[secret]) return [];
   const model=values[prefix+'_MODEL']||routed[target];
   if (!/^[a-z0-9._-]+\/[a-z0-9._:-]+$/i.test(model)) throw Error('Vérifiez '+prefix+'_MODEL dans cles-api.txt.');
   return [{name:'OpenRouter → '+endpoints[target][0],secret,url:endpoints.openrouter[2],model,
    provider:{only:[target],allow_fallbacks:false}}];
  }
  if (!Object.hasOwn(endpoints,id)) throw Error('Fournisseur inconnu dans '+field+'.');
  const [name,common,url]=endpoints[id];
  const secret=id==='openrouter' && values[router+'_API_KEY'] ? router+'_API_KEY' : common;
  if (!values[secret]) return [];
  return models[id].map(model=>{
   if (/\s|^sk-|^gsk_|^csk_/i.test(model) || (id==='openrouter'&&!/^[^/]+\/.+/.test(model)))
    throw Error('Vérifiez le modèle '+name+' dans cles-api.txt.');
   const reasoning_effort=id==='groq' && model.startsWith('openai/gpt-oss-')?'low':
    (id==='groq'||id==='cerebras') && ['qwen-3.8-27b','qwen/qwen3.8-27b'].includes(model)?'none':undefined;
   return {name,secret,url,model,reasoning_effort};
  });
 });
}

// Aucun appel réseau, aucune valeur de clé dans le résultat.
export function diagnostic(config,env={}) {
 const values=readSettings(config,env);
 return Object.fromEntries(['CHAT','COACH','QUIZ','PRACTICE'].map(usage=>{
  const names=providersFor(values,usage==='COACH'||usage==='QUIZ',usage==='QUIZ'||usage==='PRACTICE')
    .map(p=>p.name);
  return [usage,values[usage+'_PROVIDERS'].toLowerCase()==='off'?'désactivé':
    [...new Set(names)].join(' → ')||'aucune clé disponible'];
 }));
}

async function readStream(response,onDelta){
 let buffer='',answer='',done=false,hidden=false,tail='';
 function emit(text){
  if(!text)return;
  if(answer.length+text.length>6000)throw Error('Réponse trop longue');
  answer+=text;
  onDelta(text);
 }
 // Les balises de réflexion peuvent être réparties entre plusieurs fragments.
 function filter(chunk){
  tail+=chunk;
  while(tail){
   const tag=hidden?'</think>':'<think>';
   const index=tail.toLowerCase().indexOf(tag);
   if(index>=0){
    if(!hidden)emit(tail.slice(0,index));
    hidden=!hidden;
    tail=tail.slice(index+tag.length);
   }else{
    let keep=Math.min(tag.length-1,tail.length);
    while(keep&&!tag.startsWith(tail.slice(-keep).toLowerCase()))keep--;
    if(!hidden)emit(tail.slice(0,tail.length-keep));
    tail=keep?tail.slice(-keep):'';
    break;
   }
  }
 }
 for await(const part of response.body.pipeThrough(new TextDecoderStream())){
  const lines=(buffer+part).split('\n');
  buffer=lines.pop();
  for(const line of lines){
   if(!line.startsWith('data:'))continue;
   const data=line.slice(5).trim();
   if(data==='[DONE]'){done=true;break}
   if(!data)continue;
   const event=JSON.parse(data);
   const choice=event.choices?.[0];
   if(event.error||choice?.error||choice?.finish_reason&&choice.finish_reason!=='stop')throw Error('Réponse interrompue');
   if(typeof choice?.delta?.content==='string')filter(choice.delta.content);
   if(choice?.finish_reason==='stop')done=true;
  }
  if(done)break;
 }
 if(!done||hidden)throw Error('Réponse interrompue');
 emit(tail);
 if(!answer.trim())throw Error('Réponse vide');
 return answer;
}

export async function askAmaly(config,messages,{teacher=false,quiz=false,onDelta,signal,parse=x=>x,fetcher=fetch,env={}}={}){
 const values=readSettings(config,env);
 const providers=providersFor(values,teacher,quiz);
 const usage=teacher?(quiz?'QUIZ':'COACH'):(quiz?'PRACTICE':'CHAT');
 if(values[usage+'_PROVIDERS'].toLowerCase()==='off')throw Error('Cette fonction IA est désactivée.');
 if(!providers.length)throw Error('IA non configurée. Vérifiez les clés et '+usage+'_PROVIDERS dans cles-api.txt.');

 const longTask=teacher || quiz;
 const tokens=teacher&&quiz?8192:longTask?4096:2048;
 const blocked=new Set(),deadline=Date.now()+(teacher&&quiz?120000:longTask?75000:45000);
 let failure;
 for(const [index,p] of providers.entries()){
  if(blocked.has(p.secret))continue;
  const remaining=deadline-Date.now();
  if(remaining<300)break;
  const timeout=index===providers.length-1?remaining:Math.ceil(remaining/Math.min(3,providers.length-index));
  let started=false;
  try{
   const response=await fetcher(p.url,{
    method:'POST',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(timeout)]):AbortSignal.timeout(timeout),
    headers:{Authorization:'Bearer '+values[p.secret],'Content-Type':'application/json'},
    body:JSON.stringify({model:p.model,messages,stream:!!onDelta,provider:p.provider,
     ...(p.reasoning_effort?{reasoning_effort:p.reasoning_effort,max_completion_tokens:tokens}:{max_tokens:tokens})})
   });
   if(!response.ok){
    const code=response.status;
    if([401,402,403].includes(code) || (code===429 && response.headers?.get("retry-after")) )blocked.add(p.secret);
    const reason=({401:'clé invalide',403:'accès refusé',402:'crédit insuffisant',429:'quota atteint',404:'modèle indisponible'})[code]||'erreur HTTP '+code;
    if(p.url===endpoints.openrouter[2] && code===429){
     const details=await response.json().catch(()=>({}));
     failure=new Error(openRouterError(code,details||{},response.headers?.get('retry-after')));
     continue;
    }
    failure=new Error(p.name+' · '+reason+'.');
    continue;
   }
   if(onDelta&&response.headers?.get('content-type')?.includes('text/event-stream')){
    return await readStream(response,text=>{started=true;onDelta(text)});
   }
   const data=await response.json();
   const choice=data.choices?.[0];
   if(choice?.finish_reason==='length'){
    failure=new Error(quiz?'Réponse incomplète. Essaie moins de questions ou un texte plus court.':'Réponse incomplète. Essaie une demande plus courte.');
    continue;
   }
   const raw=choice?.message?.content;
   if(typeof raw!=='string')throw Error();
   const content=raw.replace(/<think>[\s\S]*?<\/think>/gi,'').trim();
   if(!content||/<\/?think>/i.test(content))throw Error();
   try{return parse(content.trim())}catch{failure=new Error('QCM invalide, incomplet ou répétitif. Ajoutez du contenu ou demandez moins de questions.')}
  }catch(error){
   if(signal?.aborted)throw error;
   if(started)throw Error('La réponse a été interrompue. Réessaie.');
   blocked.add(p.secret);failure=new Error(error.name==='TimeoutError'?'Le délai de réponse est dépassé. Réessaie avec une demande plus courte.':p.name+' ne répond pas ou a renvoyé une réponse illisible.')}
 }
 throw failure||Error('Délai de génération dépassé.');
}

export function openRouterError(status,details={},retryAfter=null){
 if(status===429){
  const source=String(details.error?.metadata?.limit_source||'');
  const text=String(details.error?.message||'')+' '+String(details.error?.metadata?.raw||'');
  if(/per_day|per.day|per-day|daily|day limit/i.test(source+' '+text))return 'Le quota quotidien OpenRouter est atteint. Attends son renouvellement.';
  if(/upstream|shared_pool|provider/i.test(source+' '+text))return 'Le fournisseur du modèle est temporairement saturé. Réessaie plus tard. Ce blocage peut arriver même avec très peu de questions.';
  const seconds=Number(retryAfter);
  const wait=Number.isFinite(seconds)&&seconds>0?Math.ceil(seconds):null;
  if(/per_minute|per.min|per-min/i.test(source+' '+text))return 'La limite de demandes par minute OpenRouter est atteinte. '+(wait?'Réessaie dans '+wait+' secondes.':'Attends une minute avant de réessayer.');
  return 'OpenRouter limite actuellement les demandes. '+(wait?'Réessaie dans '+wait+' secondes.':'Vérifie ton utilisation sur OpenRouter ou réessaie plus tard.');
 }
 return ({401:'Clé OpenRouter invalide.',402:'Crédit OpenRouter insuffisant ou plafond de la clé atteint.',404:'Ce modèle OpenRouter est indisponible. Vérifie son identifiant.'})[status]||'OpenRouter a refusé la demande. Vérifie le modèle et sa disponibilité.';
}
