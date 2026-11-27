(function(root){
'use strict';
const themes=[
  {id:'sunset',name:'夕暮れの開店',subtitle:'一串ずつ、顔なじみを増やそう',color:'#a85c37',symbol:'夕',range:'01 — 10'},
  {id:'night',name:'路地裏の夜営業',subtitle:'二本注文と、にぎわうカウンター',color:'#405b76',symbol:'夜',range:'11 — 20'},
  {id:'festival',name:'はなの夏祭り',subtitle:'提灯の下で、仲間と乾杯',color:'#9b383b',symbol:'祭',range:'21 — 30'}
];
// Authored order patterns. The controls and cooking rules stay identical in every chapter.
const patterns=[
  {name:'はじめの三組',hint:'レバーを一串ずつ。まずは落ち着いて接客。',kinds:[4,4,4],flavors:['tare'],drinks:[2]},
  {name:'塩の香り',hint:'味付けは全員、塩。白い器で仕上げよう。',kinds:[0,1,4],flavors:['salt'],drinks:[1,2]},
  {name:'タレと塩',hint:'同じレバーでも味が違う。注文の器に注目。',kinds:[4,4,4],flavors:['tare','salt'],drinks:[2,0]},
  {name:'お先に乾杯',hint:'ドリンクを先に出すと、待ち時間が5秒回復。',kinds:[0,2,1],flavors:['tare'],drinks:[0,2,3,1]},
  {name:'ふたり連れ',hint:'二組が一緒に来店。焼き台を並行して使おう。',kinds:[4,0,1,4],flavors:['tare','salt'],drinks:[2,0],wave:true},
  {name:'塩焼き日和',hint:'ししとう・ハツ・もも。今日は塩だけの日。',kinds:[5,3,0],flavors:['salt'],drinks:[1,3]},
  {name:'名物レバーの日',hint:'レバーをまとめ焼き。焼きたてのうちに提供。',kinds:[4,4,4,4],flavors:['tare','salt'],drinks:[2,0,3]},
  {name:'おかわり二本',hint:'二本そろえて一人前。注文の残り本数を確認。',kinds:[2,0,4],flavors:['tare','salt'],drinks:[0,3,2],pairs:true},
  {name:'おすすめ食べ比べ',hint:'串もお酒もさまざま。選んだお客様の色を目印に。',kinds:[4,1,3,5,2,0],flavors:['tare','salt'],drinks:[3,1,0,2]},
  {name:'はなの大入り',hint:'二組ずつ来店する締めの営業。次の注文にも備えよう。',kinds:[4,1,2,5,3,0],flavors:['tare','salt'],drinks:[2,0,1,3],wave:true,pairs:true}
];
const chapterNames=[null,
 ['夜の口開け','塩焼きの常連さん','ふたつの味','仕事帰りの乾杯','待ち合わせの二組','路地裏の塩焼き','今夜も名物レバー','二本で一人前','夜の食べ比べ','路地裏の大入り'],
 ['祭りのはじまり','塩の屋台','タレ塩合戦','祭りの乾杯','連れだってご来店','炭火の香り','祭りの名物レバー','おかわり大歓迎','屋台の食べ比べ','千客万来の夜']];
const stages=Array.from({length:30},(_,i)=>{
  const chapter=Math.floor(i/10),local=i%10,p=patterns[local];
  const total=chapter===0?(local<4?3:4):chapter===1?5:6;
  const interval=chapter===0?12:chapter===1?8:6;
  const orders=Array.from({length:total},(_,j)=>{
    const kind=p.kinds[(j+chapter)%p.kinds.length];
    return {at:p.wave?Math.floor(j/2)*(chapter===0?22:chapter===1?16:14):j*interval,kind,
      flavor:kind===5?'salt':p.flavors[j%p.flavors.length],
      drink:p.drinks[(j+chapter)%p.drinks.length],
      count:(p.pairs&&j%2===0)||(chapter>0&&j%3===2)||(chapter===2&&local>=6)?2:1,
      patience:chapter===0?48:chapter===1?42:36};
  });
  return {id:i+1,chapter,local,name:chapterNames[chapter]?.[local]||p.name,theme:themes[chapter].id,hint:local===0&&chapter>0?'名物レバーでお出迎え。二本注文のお客様も登場。':local===3?'串より先にお酒を提供すると、乾杯ボーナス＋150点。':local===6?'名物レバーを提供するたび、おすすめボーナス＋150点。':p.hint,bonus:local===3?'toast':local===6?'liver':null,
    total,goal:total-(i>=4?1:0),capacity:p.wave||chapter>0?3:2,
    estimate:chapter===0?'約30〜45秒':chapter===1?'約40〜55秒':'約45〜60秒',
    freshGoal:Math.ceil(orders.reduce((n,o)=>n+o.count,0)*.7),orders};
});

// Keep the original 30 stages and their saved star records unchanged.
const chapterTitles=['春宵の暖簾','常連さんの寄り道','桜の下の乾杯','雨宿りの一杯','路地の週末','炭火の食べ歩き','百夜のありがとう','職人への登竜門','宵越しの賑わい','名物を求めて','三組の待ち合わせ','塩とタレの競演','夜風と炭火','乾杯の連続','祭りの帰り道','焼き手の腕試し','二百夜の祝杯','達人のカウンター','月明かりの繁盛店','夜市の名物串','絶えない乾杯','三組同時のおもてなし','塩焼きの真髄','タレ焼きの極み','祭りの最高潮','はなの看板職人','三百夜の大団円'];
for(let chapter=3;chapter<30;chapter++){
 const base=themes[chapter%3];
 themes.push({...base,name:chapterTitles[chapter-3],range:(chapter*10+1)+' — '+((chapter+1)*10),
  subtitle:chapter<10?'味と段取りを覚える十の営業':chapter<20?'上級・全員への提供に挑戦':'達人・素早い段取りで全員に提供'});
}
function randomFor(id){let seed=(id*2654435761)>>>0;return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
for(let id=31;id<=300;id++){
 const chapter=Math.floor((id-1)/10),local=(id-1)%10,p=patterns[local],hard=id>=100,master=id>200;
 const random=randomFor(id),pick=a=>a[Math.floor(random()*a.length)];
 const total=id<=60?5:6;
 const patience=hard?34-Math.floor((id-100)/25):38-Math.floor((id-31)/35);
 const pairs=hard?(master?total:4+((id-100)%3)):2+Math.floor((id-31)/35);
 const orderOfPairs=Array.from({length:total},(_,j)=>j).map(j=>({j,r:random()})).sort((a,b)=>a.r-b.r).slice(0,pairs).map(v=>v.j);
 // Authored arrival motifs: spaced service, paired waves, three-seat rush, late burst.
 const arrivals=hard?
   (local%3===0?[0,0,0,22,22,22]:local%3===1?[0,1,2,21,23,25]:[0,0,12,20,20,32]):
   (p.wave?[0,0,16,16,32,32]:local===8?[0,9,18,27,30,33]:[0,7,14,21,28,35]);
 const orders=Array.from({length:total},(_,j)=>{
  const kind=local===0||local===6?4:local===5?pick([5,3,0]):local===2?pick([4,0]):pick([0,1,2,3,4,5]);
  return {at:arrivals[j]+(hard?(j>=3?(chapter%5)*.75:0):j*(chapter%3)*.25),kind,flavor:kind===5||local===1||local===5?'salt':local===0?'tare':pick(['tare','salt']),
   drink:local===0?2:pick([0,1,2,3]),count:orderOfPairs.includes(j)?2:1,patience};
 });
 const hints=['名物レバーの注文。焼く本数とお酒を先に確認。','全員塩焼き。白い器で仕上げよう。','同じ串でもタレと塩が別々。注文の器を目印に。','串より先にお酒を提供すると、乾杯ボーナス＋150点。','来店の波に備え、空いた焼き台で次の串を。','ししとう・ハツ・ももを塩焼きで食べ比べ。','名物レバーを提供するたび、おすすめボーナス＋150点。','二本注文を先読み。四つの焼き台を使い分けよう。','串・味付け・お酒を確認して食べ比べを提供。','十夜の締めくくり。注文を並行して焼き上げよう。'];
 stages.push({id,chapter,local,name:local===0?'名物でお出迎え':p.name,theme:themes[chapter].id,
  hint:hints[local],bonus:local===3?'toast':local===6?'liver':null,total,goal:hard?total:total-1,capacity:3,
  estimate:'約30〜60秒',difficulty:master?'達人':hard?'上級':'通常',
  freshGoal:Math.ceil(orders.reduce((n,o)=>n+o.count,0)*(master?.85:hard?.8:.7)),orders});
}
for(const stage of stages){stage.difficulty??='通常';}

function starsFor(stage,g){if(g.served<stage.goal)return 0;if(g.served<stage.total)return 1;return g.freshServed>=stage.freshGoal?3:2;}
// Normal release: clear each stage to unlock the next one.
const testUnlockAll=false;
function availableThrough(p){return unlocked(p);}
function canStart(p,id){return Number.isInteger(id)&&id===unlocked(p);}
const KEY='hana-stage-progress-v1';
function empty(){return {version:1,stars:{},tutorial:false};}
function readProgress(storage){try{const v=JSON.parse(storage.getItem(KEY));const p=empty();if(v?.version!==1)return p;for(const s of stages){const n=v.stars?.[s.id];if(!Number.isInteger(n)||n<1||n>3)break;p.stars[s.id]=n;}p.tutorial=v.tutorial===true;return p;}catch{return empty();}}
function saveProgress(storage,p){try{storage.setItem(KEY,JSON.stringify(p));return true;}catch{return false;}}
function unlocked(p){let id=1;while(id<stages.length&&p.stars[id])id++;return id;}
function record(p,id,stars){if(Number.isInteger(id)&&id>=1&&id<=unlocked(p)&&Number.isInteger(stars)&&stars>0&&stars<=3)p.stars[id]=Math.max(p.stars[id]||0,stars);return p;}
const api={testUnlockAll,availableThrough,canStart,themes,stages,starsFor,readProgress,saveProgress,unlocked,record};
if(typeof module!=='undefined')module.exports=api;else root.HanaStages=api;
})(typeof window==='undefined'?globalThis:window);
