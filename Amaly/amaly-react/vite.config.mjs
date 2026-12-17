import {defineConfig} from 'vite';
import backend from './backend.mjs';
export default defineConfig(({command})=>({plugins:command==='serve'?[backend(import.meta.dirname,true)]:[],server:{host:'127.0.0.1',fs:{deny:['**/.git/**','**/amaly-local-data/**','**/cles-api.txt','**/*.sqlite*','**/backend.mjs','**/ai-tutor.mjs','**/openrouter.mjs','**/path-quizzes.mjs','**/teaching.mjs','**/help-requests.mjs','**/parent-workspace.mjs','**/library.mjs','**/media.mjs','**/vite.config.mjs']}}}));
