import React from "react";
import katex from "katex";

export default React.memo(function Formula({tex,block}){
 try{
  if(tex.length>3000) return tex;
  const markup=katex.renderToString(tex,{output:"mathml",displayMode:block,
    trust:false,strict:"ignore",maxExpand:200,maxSize:6,throwOnError:true});
  return <span className={block?"math-expression standalone":"math-expression"} dir="ltr"
    dangerouslySetInnerHTML={{__html:markup}}/>;
 }catch{return <bdi>{tex}</bdi>}
});
