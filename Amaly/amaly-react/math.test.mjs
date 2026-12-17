import test from 'node:test';
import assert from 'node:assert/strict';
import {mathParts} from './src/mathParts.js';
import katex from 'katex';
const formulas=s=>mathParts(s).filter(p=>p.tex).map(p=>p.tex);
test('Fractions, racines et exposants des cours et des quiz',()=>{
 assert.deepEqual(formulas('1/2 + √16 et x^12'),['\\frac{1}{2}','\\sqrt{16}','x^{12}']);
 assert.deepEqual(formulas('\\\\frac{1}{2} et 4 x 6'),['\\frac{1}{2}','4\\times 6']);
 const parts=mathParts('قارن \\(x^2\\) et $$\\frac{1}{\\sqrt{2}}$$');
 assert.equal(parts.at(-1).block,true);
 const html=katex.renderToString(parts.at(-1).tex,{output:'mathml',trust:false});
 assert.match(html,/<mfrac>/);
 assert.match(html,/<msqrt>/);
});
test('Les dates, liens et notes restent en texte simple',()=>{
 for(const s of ['17/12/2026','Note : 14/20','https://exemple.test/2026/12','5 $ et 10 $','CE2 · Étape 1']){
  assert.equal(mathParts(s).join(''),s);
 }
});
