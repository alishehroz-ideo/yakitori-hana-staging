(function(root){
'use strict';
function layoutText(ctx,value,{width,height,size=20,minSize=size,maxLines=1,lineHeight=1.2}){
  const content=String(value),font=n=>`bold ${n}px 'Yu Gothic',Meiryo,sans-serif`;
  function wrap(n){
    ctx.font=font(n);
    if(maxLines===1)return [content.replace(/\n/g,' ')];
    const lines=[];
    for(const paragraph of content.split('\n')){
      let line='';
      for(const char of paragraph){
        if(line&&ctx.measureText(line+char).width>width){
          // Keep closing punctuation with the preceding character.
          if(/[、。，．！？!?」』）]/.test(char)&&line.length>1){
            const chars=Array.from(line),last=chars.pop();lines.push(chars.join(''));line=last+char;
          }else{lines.push(line);line=char;}
        }else line+=char;
      }
      lines.push(line);
    }
    return lines;
  }
  let n=size,lines=wrap(n);
  const fits=()=>lines.length<=maxLines&&lines.length*n*lineHeight<=height&&lines.every(s=>ctx.measureText(s).width<=width+.01);
  while(!fits()&&n>minSize){n=Math.max(minSize,n-.5);lines=wrap(n);}
  // Current copy is audited without truncation; this bounds future unexpected text too.
  let truncated=false;
  if(!fits()){
    truncated=true;lines=lines.slice(0,Math.max(1,Math.min(maxLines,Math.floor(height/(n*lineHeight)))));
    lines=lines.map((line,i)=>{
      let chars=Array.from(line),suffix=i===lines.length-1?'…':'';
      while(chars.length&&ctx.measureText(chars.join('')+suffix).width>width)chars.pop();
      return chars.join('')+suffix;
    });
  }
  return {lines,size:n,lineHeight:n*lineHeight,font:font(n),truncated};
}
function drawText(ctx,value,x,y,{width,height,size=20,minSize=14,maxLines=1,color='#fff3d7',lineHeight=1.2}){
  ctx.save();
  const result=layoutText(ctx,value,{width,height,size,minSize,maxLines,lineHeight});
  ctx.font=result.font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  const first=y-(result.lines.length-1)*result.lineHeight/2;
  result.lines.forEach((line,i)=>ctx.fillText(line,x,first+i*result.lineHeight));
  ctx.restore();return result;
}
const api={layoutText,drawText};
if(typeof module!=='undefined')module.exports=api;else root.HanaText=api;
})(typeof window==='undefined'?globalThis:window);
