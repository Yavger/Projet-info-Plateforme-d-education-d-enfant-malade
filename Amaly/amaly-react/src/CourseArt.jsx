import React from "react";
const subjectIcons = {"math":"mathematiques","arabic":"arabe","french":"francais","science":"sciences","amazigh":"amazighe","islamic":"education-islamique","arts":"arts","sport":"sport"};

// Only mask the light backdrop connected to the outer edge of the illustration.
function drawIcon(event) {
 const img=event.currentTarget, canvas=img.previousElementSibling;
 const ctx=canvas.getContext("2d"), w=canvas.width;
 ctx.drawImage(img,0,0,w,w);
 const pixels=ctx.getImageData(0,0,w,w), d=pixels.data, stack=[];
 const visit=i=>{
  const j=i*4;
  if(d[j+3] && d[j]+d[j+1]+d[j+2]>510 && Math.min(d[j],d[j+1],d[j+2])>118){
   d[j+3]=0;stack.push(i);
  }
 };
 for(let i=0;i<w;i++){visit(i);visit(w*(w-1)+i);visit(i*w);visit(i*w+w-1)}
 while(stack.length){
  const i=stack.pop();
  if(i%w)visit(i-1);
  if(i%w<w-1)visit(i+1);
  if(i>=w)visit(i-w);
  if(i<w*(w-1))visit(i+w);
 }
 ctx.putImageData(pixels,0,0);
}
export default function CourseArt({subject}){
 const name=subjectIcons[subject.id];
 return <svg viewBox="0 0 360 180" aria-hidden="true" focusable="false">
 <rect width="360" height="180" fill={subject.color}/>
 {subject.id.startsWith("extra")?<g transform="translate(180 90) rotate(-9)" stroke="#29223f" strokeWidth="4" strokeLinejoin="round">
 <rect x="-54" y="-61" width="108" height="132" rx="12" fill="#ffdc66"/>
 <rect x="-54" y="-70" width="108" height="132" rx="12" fill="#fff9e8"/>
 <rect x="-54" y="-70" width="108" height="120" rx="12" fill="#946ae3"/>
 <path d="M-34 -70V50" fill="none"/>
 <path fill="#ffdf65" d="M9 -45L19 -24 43 -21 26 -4 30 19 9 8 -12 19 -8 -4 -25 -21 -1 -24Z"/>
 <path fill="#95dfc6" d="M17 51h20v30l-10-8-10 8Z"/>
 <path fill="#ffdf65" d="M73 -70l5 13 13 5-13 5-5 13-5-13-13-5 13-5Z"/>
 </g>:subject.id==="social"?<g transform="translate(180 90) rotate(-7)"><rect x="-55" y="-65" width="110" height="130" rx="12" fill="#fff9db" stroke="#292634" strokeWidth="3"/><g stroke="#292634" strokeWidth="3" strokeLinejoin="round">
 <circle r="41" fill="#92d5ff"/>
 <path d="M-36-19l18-5 9 8-3 10 10 5-7 13-12-3-5-11-14-3M7-40l16 7-4 11 12 3 8 12-9 7-10-4-7 13-9-3-8-13 8-9-7-8zM-6 17l14-5 11 11-11 15-11-8z" fill="#a5df91"/>
 <path d="M23-48v23m-11-12h22" stroke="#6645ba" strokeLinecap="round"/>
 </g></g>:name?<foreignObject x="90" y="0" width="180" height="180">
 <canvas width="288" height="288" style={{display:"block",width:180,height:180}}/><img hidden alt="" src={"/illustrations/matieres/"+name+".webp"} onLoad={drawIcon}/>
 </foreignObject>:<g stroke="#29223f" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
 <path fill="#ff937e" d="M180 110C166 101 119 70 139 45Q156 25 180 49Q205 25 221 45C241 70 194 101 180 110Z"/>
 <path fill="#df655f" stroke="none" d="M145 76Q185 110 224 57Q229 74 180 108Z"/>
 <path d="M145 58q1-13 14-13" fill="none" stroke="white" strokeWidth="5"/>
 {[1,-1].map(k=><g key={k} transform={"translate(180 0) scale("+k+" 1)"}>
 <path fill="#ffd5aa" d="M-54 139Q-68 121-69 108L-70 74Q-65 64-59 75L-53 102Q-51 90-43 95L-16 116Q-7 124-9 147Z"/>
 <path fill="none" d="M-53 102l20 20"/>
 <path fill="#8f72d9" d="M-58 133l50 7-2 20-51-7Z"/>
 <path stroke="#d8c6ff" d="M-55 139l41 6"/><circle fill="#ffde6b" cx="-20" cy="151" r="3"/>
 </g>)}
 <path fill="#ffde61" d="M120 29l3 9 8 3-8 3-3 9-3-9-8-3 8-3ZM233 19l3 7 7 3-7 3-3 8-3-8-7-3 7-3Z"/>
 <circle cx="101" cy="88" r="3" fill="#a985e9"/><circle cx="259" cy="60" r="3" fill="#a985e9"/>
 </g>}</svg>
}
