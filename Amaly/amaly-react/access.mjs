import {randomBytes,scryptSync,createCipheriv,createDecipheriv,timingSafeEqual} from 'node:crypto';

import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function protect(data,unlock=false){
 const script="$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;"+
  "$bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd());"+
  "$result=[Security.Cryptography.ProtectedData]::"+(unlock?'Unprotect':'Protect')+
  "($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Write([Convert]::ToBase64String($result))";
 return Buffer.from(execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
  ['-NoProfile','-NonInteractive','-Command',script],{input:Buffer.from(data).toString('base64'),windowsHide:true,timeout:15000}).toString(),'base64');
}

export function schoolAccess(db,dir){
 db.exec(`CREATE TABLE IF NOT EXISTS access_vault(owner INTEGER PRIMARY KEY,salt BLOB,check_key BLOB);
 CREATE TABLE IF NOT EXISTS saved_codes(owner INTEGER,uid INTEGER,nonce BLOB,tag BLOB,cipher BLOB,PRIMARY KEY(owner,uid));
 CREATE TABLE IF NOT EXISTS excel_keys(owner INTEGER PRIMARY KEY,secret BLOB);
 CREATE TABLE IF NOT EXISTS excel_pending(owner INTEGER PRIMARY KEY,revision TEXT);
 CREATE TRIGGER IF NOT EXISTS sync_code_delete AFTER DELETE ON saved_codes BEGIN
 INSERT OR REPLACE INTO excel_pending VALUES(OLD.owner,hex(randomblob(16))); END;
 CREATE TRIGGER IF NOT EXISTS sync_code_insert AFTER INSERT ON saved_codes BEGIN
 INSERT OR REPLACE INTO excel_pending VALUES(NEW.owner,hex(randomblob(16))); END;
 CREATE TRIGGER IF NOT EXISTS forget_access AFTER UPDATE OF hash ON users BEGIN
 DELETE FROM saved_codes WHERE uid=NEW.id OR (NEW.role='deleted' AND owner=NEW.id);
 DELETE FROM access_vault WHERE NEW.role='deleted' AND owner=NEW.id; END;`);
 const file=owner=>path.join(dir,'AMALY-Acces-'+owner+'.xlsx');
 const cache=new Map();
 function keys(owner){
  const vault=db.prepare('SELECT * FROM access_vault WHERE owner=?').get(owner);
  const secret=db.prepare('SELECT secret FROM excel_keys WHERE owner=?').get(owner)?.secret;
  if(secret&&vault&&cache.has(owner))return cache.get(owner);
  if(vault&&!secret)throw Error('Registre existant verrouillé.');
  const pass=secret?protect(secret,true).toString():randomBytes(18).toString('base64url');
  const salt=vault?.salt??randomBytes(16);
  const derived=scryptSync(pass,salt,64,{N:32768,maxmem:67108864});
  const key=derived.subarray(0,32),check=derived.subarray(32);
  if(vault&&!timingSafeEqual(check,vault.check_key))throw Error('Clé invalide.');
  if(!secret)db.prepare('INSERT INTO excel_keys VALUES(?,?)').run(owner,protect(pass));
  if(!vault)db.prepare('INSERT INTO access_vault VALUES(?,?,?)').run(owner,salt,check);
  cache.set(owner,{pass,key});
  return {pass,key};
 }
 function save(owner,uid,code){
  const {key}=keys(owner);
  const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(Buffer.from(String(uid)));
  const encrypted=Buffer.concat([cipher.update(code,'utf8'),cipher.final()]);
  db.prepare('INSERT OR REPLACE INTO saved_codes VALUES(?,?,?,?,?)').run(owner,uid,nonce,cipher.getAuthTag(),encrypted);
 }
 async function render(owner){
  const {pass,key}=keys(owner);

  const rows=db.prepare("SELECT s.*,u.name,u.email,u.role FROM saved_codes s JOIN users u ON u.id=s.uid WHERE owner=? AND u.role!='deleted' ORDER BY u.name").all(owner);
  const {default:Excel}=await import('./excel.cjs');
  const book=await Excel.fromBlankAsync(),sheet=book.sheet(0).name('Accès scolaires');
  const roles={admin:'Administrateur',teacher:'Professeur',student:'Élève',parent:'Parent'};
  sheet.cell('A1').value([['Nom','Identifiant scolaire','Code personnel','Rôle'],...rows.map(r=>{
   const dec=createDecipheriv('aes-256-gcm',key,r.nonce);
   dec.setAuthTag(r.tag);dec.setAAD(Buffer.from(String(r.uid)));
   return [r.name,r.email,Buffer.concat([dec.update(r.cipher),dec.final()]).toString('utf8'),roles[r.role]];
  })]);
  sheet.range('A1:D1').style({bold:true,fill:'DFD4FA',fontColor:'292634'});
  sheet.row(1).height(26);
  [34,42,25,22].forEach((n,i)=>sheet.column(i+1).width(n));
  sheet.range('A2:D'+(rows.length+1)).style({numberFormat:'@',wrapText:true});
  sheet.range('A1:D'+(rows.length+1)).autoFilter();
  sheet.freezePanes(0,1);
  const bytes=await book.outputAsync({password:pass});
  return bytes;
 }
 let queue=Promise.resolve(),retry;
 async function sync(){
  for(const {owner,revision} of db.prepare('SELECT * FROM excel_pending').all()){
   try{
    if(!db.prepare('SELECT 1 FROM saved_codes WHERE owner=?').get(owner)){
     fs.rmSync(file(owner),{force:true});
     if(!db.prepare("SELECT 1 FROM users WHERE id=? AND role='admin'").get(owner)){
      db.prepare('DELETE FROM excel_keys WHERE owner=?').run(owner);cache.delete(owner);
     }
    }else{
     const bytes=await render(owner);
     if(!db.prepare('SELECT 1 FROM excel_pending WHERE owner=? AND revision=?').get(owner,revision))continue;
     const tmp=file(owner)+'.tmp';
     fs.writeFileSync(tmp,bytes,{mode:0o600});
     fs.renameSync(tmp,file(owner));
    }
    db.prepare('DELETE FROM excel_pending WHERE owner=? AND revision=?').run(owner,revision);
   }catch{
    if(!retry)retry=setTimeout(()=>{retry=null;flush()},15000).unref();
   }
  }
  return !db.prepare('SELECT 1 FROM excel_pending').get();
 }
 function flush(){queue=queue.then(sync,sync);return queue}
 let scheduled;
 function schedule(){
  if(scheduled)return;
  scheduled=setTimeout(()=>{
   scheduled=null;
   flush().catch(()=>{if(!retry)retry=setTimeout(()=>{retry=null;schedule()},15000).unref()});
  },250);
 }
 if(db.prepare('SELECT 1 FROM excel_pending').get())schedule();
 async function handle(user,b,res,send){
  if(user.role!=='admin')return send(403,{error:'Accès administrateur requis.'});
  const owner=user.id;
  if(b.action==='prepare'){
   try{keys(owner);return send(200,{ready:true})}
   catch{return send(503,{error:"Le registre Windows n’est pas disponible."})}
  }
  const count=db.prepare('SELECT count(*) n FROM saved_codes WHERE owner=?').get(owner).n;
  if(count&&!fs.existsSync(file(owner)))db.prepare('INSERT OR IGNORE INTO excel_pending VALUES(?,hex(randomblob(16)))').run(owner);
  if(db.prepare('SELECT 1 FROM excel_pending WHERE owner=?').get(owner))await flush();
  const pending=!!db.prepare('SELECT 1 FROM excel_pending WHERE owner=?').get(owner);
  if(b.action==='info')return send(200,{count,pending,filename:path.basename(file(owner))});
  if(!count)return send(400,{error:'Registre vide.'});
  if(b.action==='key')return send(200,{pass:keys(owner).pass});
  if(b.action!=='download')return send(400,{error:'Action inconnue.'});
  if(pending)return send(409,{error:'Fermez le classeur Excel et réessayez.'});
  const bytes=fs.readFileSync(file(owner));
  res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition','attachment; filename="AMALY-Acces.xlsx"');
  res.end(bytes);
 }
 return {handle,save,flush,schedule};
}
