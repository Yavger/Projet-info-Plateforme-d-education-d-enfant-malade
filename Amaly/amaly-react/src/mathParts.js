// Délimiteurs LaTeX et expressions courantes dans les anciens cours.
const group = String.raw`\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}`;
const command = new RegExp(String.raw`\\(?:[dt]?frac\s*${group}\s*${group}|sqrt(?:\[\d+\])?\s*${group}|(?:vec|overline|boxed|text|mathrm|mathbf)\s*${group}|(?:times|div|cdot|pm|mp|leq?|geq?|neq?|approx|equiv|infty|pi|alpha|beta|gamma|theta|Delta|sum|int|circ|angle|parallel|perp|Rightarrow|rightarrow|to|in|notin|subset|cup|cap|emptyset|ldots|dots|degree)\b|%)`,'gu');
const delimited=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<![\\$])\$(?!\$|\s)([^\n$]+?)\$(?!\$)/gu;
const simple=/(?<![\p{L}\d_/:.])(?:\d+[ \t]*\/[ \t]*\d+(?![ \t]*\/\d)|(?:[a-zA-Z]|\d+|\([^()\n]{1,60}\))\s*[\^_](?:\{[^{}\n]+\}|-?\d+|[a-zA-Z])|(?:√|sqrt)\s*(?:\([^()\n]+\)|\d+)|\d+(?:[.,]\d+)?\s*[xX*]\s*\d+(?:[.,]\d+)?)(?![\p{L}\d_/]|\.\d)/gu;
function normalize(s){
 return s.replace(/(\d)\s*[xX*]\s*(?=\d)/g,'$1\\times ')
  .replace(/(?:√|\bsqrt)\s*(?:\(([^()]+)\)|(\d+))/g,(m,a,b,offset,source)=>source[offset-1]==='\\'?m:'\\sqrt{'+(a||b)+'}')
  .replace(/(\d+)\s*\/\s*(\d+)/g,'\\frac{$1}{$2}')
  .replace(/([\^_])(-?\d+)/g,'$1{$2}');
}
export function mathParts(value){
 if(typeof value!=='string')return [value];
 const source=value.replace(/\\\\(?=[()[\]]|[a-zA-Z])/g,'\\').replace(/\frac(?=\s*\{)/g,'\\frac')
   .replace(/\times\b/g,'\\times').replace(/Ã—/g,'×').replace(/Ã·/g,'÷').replace(/Â([²³°±])/g,'$1');
 const parts=[];
 function split(text,pattern,next,convert){
  let start=0;
  for(const match of text.matchAll(pattern)){
   if(match.index>start)next(text.slice(start,match.index));
   parts.push(convert(match));
   start=match.index+match[0].length;
  }
  if(start<text.length)next(text.slice(start));
 }
 const plain=text=>split(text,simple,s=>parts.push(s),m=>/^\d+\s*\/\s*20$/.test(m[0])&&text.trim()!==m[0]?m[0]:{tex:normalize(m[0])});
 const commands=text=>split(text,command,plain,m=>({tex:m[0]}));
 const bare=text=>split(text,/https?:\/\/[^\s]+/gu,commands,m=>m[0]);
 split(source,delimited,bare,m=>({tex:(m[1]||m[2]||m[3]||m[4]).trim(),block:!!(m[1]||m[2])}));
 return parts;
}
