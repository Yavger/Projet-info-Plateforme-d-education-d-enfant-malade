import { diagnostic } from './openrouter.mjs';
import { resolve } from 'node:path';

const dir=process.env.AMALY_DATA_DIR || resolve(import.meta.dirname,'../amaly-local-data');
try {
 const result=diagnostic(resolve(dir,'cles-api.txt'));
 console.log('AMALY · Configuration hors ligne (clés non testées)');
 for(const [usage,route] of Object.entries(result)) console.log(usage+' · '+route);
} catch(error) {
 console.error(error.message);
 process.exitCode=1;
}
