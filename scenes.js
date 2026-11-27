(function(root){
'use strict';
const scenes=[
 {id:'sunset',name:'夕暮れの本店',header:'#613c25',counter:'#70472d',tint:'#c58c4220'},
 {id:'alley',name:'雨の路地裏',header:'#253c51',counter:'#393b40',tint:'#23476a38'},
 {id:'festival',name:'夏祭りの屋台',header:'#74312c',counter:'#793b27',tint:'#b1312224'},
 {id:'sakura',name:'桜の庭園',header:'#72514f',counter:'#8a6348',tint:'#edb89a24'},
 {id:'river',name:'川床の夕涼み',header:'#224e51',counter:'#42554d',tint:'#286e7528'},
 {id:'snow',name:'雪見の古民家',header:'#414c65',counter:'#524438',tint:'#8b9ca920'}
].map(s=>({...s,src:'assets/scenes/'+s.id+'.jpg'}));
function forChapter(chapter=0){return scenes[((Math.floor(chapter)||0)%scenes.length+scenes.length)%scenes.length];}
function forStage(stage,chapter=0){return forChapter(stage?.chapter??chapter);}
function coverRect(iw,ih,x,y,w,h){const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;return [(iw-sw)/2,(ih-sh)/2,sw,sh,x,y,w,h];}
const api={scenes,forChapter,forStage,coverRect};
if(typeof module!=='undefined')module.exports=api;else root.HanaScenes=api;
})(typeof window==='undefined'?globalThis:window);
