import {build} from 'esbuild';
import {readFileSync, readdirSync,writeFileSync} from 'node:fs';
const result=await build({entryPoints:['xlsx-populate'],bundle:true,platform:'node',format:'cjs',metafile:true,outfile:'excel.cjs',minify:true});
const libs=new Set(['react','react-dom','scheduler','katex']);
for(const file of Object.keys(result.metafile.inputs)) if(file.startsWith('node_modules/')) libs.add(file.split('/')[1]);
const notices=[];
for (const name of [...libs].sort()){
  const folder='node_modules/'+name+'/';
  const file=readdirSync(folder).find(f=>/^licen[cs]e(\.|$)/i.test(f));
  const license=file?readFileSync(folder+file,'utf8'):readFileSync(folder+'README.md','utf8').split('## License').at(-1);
  notices.push(name+'\n'+license.trim().replace(/[ \t]+$/gm,''));
}
writeFileSync('LICENCES.txt',notices.join('\n\n')+'\n');
