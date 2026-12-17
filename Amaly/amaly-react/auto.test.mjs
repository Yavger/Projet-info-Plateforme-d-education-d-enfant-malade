import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {schoolAccess} from './access.mjs';
import Excel from 'xlsx-populate';
import {mkdtempSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('Excel automatique, redémarrage et remplacement du code',{skip:process.platform!=='win32'},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'amaly-excel-')),db=new DatabaseSync(join(dir,'test.sqlite'));
 db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT,email TEXT,role TEXT,hash TEXT);INSERT INTO users VALUES(1,'Admin','admin','admin','a'),(2,'Test','test','student','b')");
 const user={id:1,role:'admin'},file=join(dir,'AMALY-Acces-1.xlsx');
 let access=schoolAccess(db,dir);
 access.save(1,2,'test1234');assert.ok(await access.flush());
 const send=(status,r)=>({status,...r});
 assert.equal((await access.handle({id:2,role:'student'},{action:'key'},null,send)).status,403);
 const {pass}=await access.handle(user,{action:'key'},null,send);
 async function check(code){
  const book=await Excel.fromFileAsync(file,{password:pass});
  assert.equal(book.sheet(0).cell('C2').value(),code);
  assert.equal(book.sheet(0).cell('C3').value(),undefined);
 }
 await check('test1234');
 access=schoolAccess(db,dir);
 assert.equal((await access.handle(user,{action:'key'},null,send)).pass,pass);
 db.exec("UPDATE users SET hash='c' WHERE id=2");
 access.save(1,2,'code5678');assert.ok(await access.flush());await check('code5678');
 db.exec("UPDATE users SET hash='d',role='deleted' WHERE id=2");
 assert.ok(await access.flush());assert.ok(!existsSync(file));db.close();
});
