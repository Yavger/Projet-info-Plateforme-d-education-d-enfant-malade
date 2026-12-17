import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readdirSync, createReadStream} from 'node:fs';
import {join, relative, sep, extname} from 'node:path';
import {createHash} from 'node:crypto';

const root = import.meta.dirname;
const site = join(root, 'site');
const id = createHash('sha256').update(root).digest('hex').slice(0,20);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.svg':'image/svg+xml','.webp':'image/webp','.pdf':'application/pdf','.png':'image/png','.woff2':'font/woff2'};
const address = port => 'http://127.0.0.1:'+port;

function open(url) {
  console.log('\nAMALY est prêt. Ouvrez '+url+'\nAccès : IDENTIFIANTS.txt\nGardez cette fenêtre ouverte. Pour quitter, appuyez sur Ctrl+C.');
  if (process.env.BROWSER==='none' || process.platform!=='win32') return;
  spawn('cmd.exe',['/d','/c','start','',url],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log(url));
}

async function start() {
  // Réutiliser uniquement une instance de cette copie, jamais la plateforme de travail.
  let port;
  for (let n=4273;n<4283;n++) {
    try {
      const res = await fetch(address(n)+'/amaly-demo',{signal:AbortSignal.timeout(800)});
      if (res.headers.get('x-amaly-demo')===id) return open(address(n));
    } catch (e) {
      if(e.cause?.code==='ECONNREFUSED'){port=n;break;}
    }
  }
  if (!port) throw Error('Les ports 4273 à 4282 sont occupés. Fermez les autres instances.');
  const url=address(port);
  const files=new Map();
  for(const entry of readdirSync(site,{recursive:true,withFileTypes:true})){
    if(!entry.isFile())continue;
    const file=join(entry.parentPath,entry.name);
    files.set('/'+relative(site,file).split(sep).join('/'),file);
  }
  if(!files.has('/index.html'))throw Error('Interface absente. Extrayez le ZIP complet.');
  process.env.AMALY_DATA_DIR=join(root,'../amaly-local-data');
  const {default:backend}=await import('./backend.mjs');
  let api;
  backend(root,true).configureServer({middlewares:{use(fn){api=fn}}});
  createServer(async (req,res)=>{
    try {
      if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);return res.end();}
      const path=req.url.split('?')[0];
      if(path==='/amaly-demo'){res.writeHead(204,{'x-amaly-demo':id});return res.end();}
      if(path.startsWith('/api/'))return await api(req,res,()=>{res.writeHead(404);res.end()});
      const file=files.get(path==='/'?'/index.html':path);
      if(!file){res.writeHead(404);return res.end();}
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
      createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    } catch {
      if(!res.headersSent)res.writeHead(500);
      res.end();
    }
  }).on('error',err=>{console.error(err.message);process.exitCode=1;})
    .listen(port,'127.0.0.1',()=>open(url));
}
start().catch(e=>{console.error('Démarrage impossible. Vérifiez Node.js 26 et extrayez le dossier complet dans Documents.\n'+e.message);process.exitCode=1});
