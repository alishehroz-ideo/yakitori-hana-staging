(()=>{'use strict';const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),W=600,H=1066;const audio=new KitchenAudio();const grillSound=new GrillSizzle(audio);audio.enabled=false;let difficulty='normal';let storage;try{storage=localStorage;}catch{}let progress=HanaStages.readProgress(storage),currentStage=null,pendingStage=null,mapChapter=Math.floor((HanaStages.unlocked(progress)-1)/10),storageWarning=false;let guide=null,guideStep=null;let g=null,bg,food,liver,hearts,ume,servers,drinks,lantern,highball,last=0,faces=[],sceneImages={};const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,names=['もも','ねぎま','つくね','ハツ','レバー','ししとう'];function fit(){const stage=$('stage'),vv=window.visualViewport,safe=getComputedStyle(document.documentElement),edge=n=>parseFloat(safe.getPropertyValue('--safe-'+n))||0,left=edge('left'),right=edge('right'),top=edge('top'),bottom=edge('bottom'),width=(vv?.width||innerWidth)-left-right,height=(vv?.height||innerHeight)-top-bottom,scale=Math.min(width/W,height/H);stage.style.left=((vv?.offsetLeft||0)+left+width/2)+'px';stage.style.top=((vv?.offsetTop||0)+top+height/2)+'px';stage.style.transform=`translate(-50%,-50%) scale(${scale})`;stage.style.setProperty('--panel-font',Math.max(22,14/scale)+'px');const density=Math.min(3,Math.max(1,(devicePixelRatio||1)*scale));canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);if(bg)draw();}addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);fit();
function text(t,x,y,n=20,color='#fff3d7',width=2*Math.min(x,W-x)){return HanaText.drawText(ctx,t,x,y,{width,height:n*1.3,size:n,minSize:14,color});}function box(x,y,w,h,r,color,border){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();if(border){ctx.lineWidth=1.5;ctx.strokeStyle=border;ctx.stroke();}}// Tight per-item bounds keep neighboring atlas cells out and preserve the full silhouette.
const seatColors=['#f3c878','#85d4cf','#e9aaa0'];
function outline(x,y,w,h,r,color,selected){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=selected?4:1.5;ctx.shadowColor=selected?color:'transparent';ctx.shadowBlur=selected?12:0;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.stroke();ctx.restore();}
const itemBounds={12:[.025,.758,.238,.235],13:[.292,.758,.164,.232],14:[.482,.753,.225,.233],15:[.724,.779,.243,.207]};
function sprite(i,x,y,w,h=w){if(!food)return;const r=itemBounds[i];if(r){const [sx,sy,sw,sh]=r.map((v,j)=>v*(j%2?food.height:food.width)),scale=Math.min(w/sw,h/sh);ctx.drawImage(food,sx,sy,sw,sh,x-sw*scale/2,y-sh*scale/2,sw*scale,sh*scale);return;}const sw=food.width/4,sh=food.height/4;ctx.drawImage(food,i%4*sw,Math.floor(i/4)*sh,sw,sh,x-w/2,y-h/2,w,h);}

const beverages = [
  {name:'ビール', ink:'#75400c', paper:'#ffebbd', stream:'#efad31'},
  {name:'ウーロン茶', ink:'#49230e', paper:'#efd9be', stream:'#57230d'},
  {name:'梅サワー', ink:'#911d38', paper:'#ffdae0', stream:'#ff9da8'},
  {name:'ハイボール', ink:'#255144', paper:'#daeee3', stream:'#f2d688'}
];
// Use the same glass at all three stations. Preserve its proportions even in a small tray.
function drinkSprite(i,x,y,w,h=w){
  const im = i===2 ? ume : i===3 ? highball : drinks;
  if(!im)return;
  const sw = i<2 ? im.width/3 : i===3 ? im.width/2 : im.width;
  const sx = i<2 ? i*sw : i===3 ? im.width/4 : 0;
  const scale = Math.min(w/sw,h/im.height),dw=sw*scale,dh=im.height*scale;
  ctx.save();
  if(i===1)ctx.filter='brightness(0.72) saturate(0.82)';
  ctx.drawImage(im,sx,0,sw,im.height,x-dw/2,y-dh/2,dw,dh);
  ctx.restore();
}
function drawOrderItems(c,x){
  const d = beverages[c.drink], left=x-48, right=x+35;
  text(names[c.kind],left,84,21,'#572f1c',72);
  skewer({kind:c.kind,state:'ready',flavor:c.flavor},left,142,66,108);
  if(c.count>1)text('あと'+(c.count-c.received)+'本',left,201,20,'#983c22',76);
  drinkSprite(c.drink,right,111,74,72);
  box(right-48,149,96,27,7,d.paper);
  text(d.name,right,162.5,21,d.ink,92);
  sprite(c.flavor==='tare'?14:15,right-23,195,45,33);
  text(c.flavor==='tare'?'タレ':'塩',right+22,196,20,'#58351d',44);
}
function skewer(p,x,y,w,h){ctx.save();if(p.state==='burnt')ctx.filter='brightness(.23) saturate(.3)';if(p.state==='stale')ctx.filter='saturate(.15) brightness(.65)';const row=p.state==='raw'?0:p.flavor==='tare'?2:1;if((p.kind===4&&liver)||(p.kind===3&&hearts)){const im=p.kind===4?liver:hearts,sw=im.width/3;ctx.drawImage(im,(row+.23)*sw,0,sw*.54,im.height,x-w/2,y-h/2,w,h);}else if(food){const sw=food.width/4,sh=food.height/4;ctx.drawImage(food,((p.kind===5?3:p.kind)+.19)*sw,row*sh,sw*.64,sh,x-w/2,y-h/2,w,h);}ctx.restore();}function freshness(p,x,y,w){const left=Math.max(0,Math.ceil(26-p.elapsed));meter(x-w/2,y,w,left/20,left>8?'#96b46b':'#dc714b');text(p.state==='stale'?'廃棄':left+'秒',x,y+18,21,p.state==='stale'?'#ffc09c':'#fff3d7',w-12);}function meter(x,y,w,f,color){box(x,y,w,9,4,'#231c1b');box(x+1,y+1,Math.max(1,(w-2)*Math.min(1,Math.max(0,f))),7,3,color);}function sound(){if(g?.sound){audio.play(g.sound);g.sound=null;}}function action(fn,name){if(g?.active){if(guide&&!guide.finished&&!guide.allows(name))return;audio.unlock();fn();sound();syncGuide();draw();}}function hit(x,y,w,h,name,fn){const el=document.createElement('button');el.className='hit';el.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;el.setAttribute('aria-label',name);el.onclick=()=>action(fn,name);$('hits').append(el);}
function draw(){ctx.clearRect(0,0,W,H);if(bg)ctx.drawImage(bg,0,0,W,H);drawAtmosphere();if(!g)return;if(!guide||guide.finished)text(currentStage?'STAGE '+currentStage.id+' · '+currentStage.name:['名物レバーでお出迎え','2本注文のお客様も登場','2本そろえておもてなし','最後まで、焼きたてを'][g.phase],300,450,22,'#fff3d7',548);text(g.score.toLocaleString(),158,27,32,'#fff3d7',148);const t=Math.ceil(180-g.time);text(pendingStage?'練習':g.stage?g.served+'/'+g.stage.goal+'組':Math.floor(t/60)+':'+String(t%60).padStart(2,'0'),300,27,g.stage?27:32,'#fff3d7',108);text('×'+g.combo,448,27,28,'#e7c57d',110);
for(let i=0;i<3;i++){const c=g.customers[i],x=114+i*184;if(!c)continue;ctx.save();if(c.departing){ctx.globalAlpha=reduced?1:Math.min(1,(c.departAt-g.time)/.35);box(x-87,196,174,59,15,'#fff7e7','#b49a6e');HanaText.drawText(ctx,({'レバー、最高！':'レバー、\n最高！','焼きたて嬉しい！':'焼きたて\n嬉しい！','梅サワーもいいね！':'梅サワーも\nいいね！'}[c.thanks]||c.thanks||'ありがとう！'),x,225.5,{width:146,height:51,size:21,minSize:20,maxLines:2,color:'#714936'});}else{box(x-87,66,174,164,17,'#fff9edee','#b7a07e');outline(x-87,66,174,164,17,seatColors[i],g.focus===i);if(g.focus===i){ctx.fillStyle=seatColors[i];ctx.beginPath();ctx.moveTo(x-8,235);ctx.lineTo(x+8,235);ctx.lineTo(x,245);ctx.fill();}drawOrderItems(c,x);meter(x-75,216,150,c.left/c.max,c.left/c.max>.5?'#87aa67':c.left/c.max>.25?'#d7ad54':'#c46045');}
const mood=c.departing?'happy':c.left/c.max>.6?'normal':c.left/c.max>.3?'worried':'angry',im=faces[c.id%6]?.[mood];if(im){const ch=im.height*.64,h=108,w=im.width/ch*h,bounce=c.departing&&!reduced?Math.sin(Math.min(1,(g.time-c.departAt+1.6)/.6)*Math.PI)*5:0;const impatient=!reduced&&mood==='angry'?Math.sin(g.time*27)*3:0;ctx.drawImage(im,0,0,im.width,ch,x-w/2+impatient,365-h-bounce,w,h);}const tx=132+i*171;if(!c.departing){const selected=g.focus===i;if(selected)box(tx-72,375,144,49,9,seatColors[i]+'38');outline(tx-72,375,144,49,9,seatColors[i],selected);if(selected){ctx.fillStyle=seatColors[i];ctx.beginPath();ctx.moveTo(tx-8,367);ctx.lineTo(tx+8,367);ctx.lineTo(tx,375);ctx.fill();}}if(c.received)skewer({kind:c.kind,state:'ready',flavor:c.flavor},tx-27,398,49,55);if(c.cup)drinkSprite(c.drink,tx+35,397,39,50);ctx.restore();}
for(let i=0;i<4;i++){const x=80+i*146,p=g.grill[i];if(!reduced){const glow=ctx.createRadialGradient(x,613,4,x,613,70);glow.addColorStop(0,`rgba(255,90,10,${.13+.04*Math.sin(g.time*3+i)})`);glow.addColorStop(1,'#ff590000');ctx.fillStyle=glow;ctx.fillRect(x-66,540,132,120);}if(p){skewer(p,x,563,91,164);meter(x-52,658,104,p.state==='raw'?p.elapsed/6:1-(p.elapsed-6)/20,p.state==='ready'?'#97b96c':'#d29c4d');if(p.state==='ready'){text(Math.max(0,Math.ceil(26-p.elapsed))+'秒',x,683,22,'#fff3d7',104);ctx.save();ctx.fillStyle='#e6efcf';ctx.beginPath();ctx.arc(x+47,495,10,0,7);ctx.fill();text('✓',x+47,495,15,'#41623f',18);ctx.restore();}if(p.state!=='raw'&&!reduced){for(let n=0;n<4;n++){const a=(g.time*.4+n/4)%1;ctx.save();ctx.globalAlpha=(1-a)*(p.state==='burnt'?.65:.24);ctx.fillStyle=p.state==='burnt'?'#3e3936':'#ffedd2';ctx.beginPath();ctx.ellipse(x+Math.sin(a*7+n)*18,535-a*70,5+a*13,9+a*20,0,0,7);ctx.fill();ctx.restore();}}}}
// Separate finishing counter, ingredient bins, and full-width server bank.
box(0,700,600,222,0,HanaScenes.forStage(currentStage,mapChapter).counter);for(let y=706;y<918;y+=15){ctx.strokeStyle='#bd855029';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(600,y+3);ctx.stroke();}
for(let i=0;i<3;i++){const x=58+i*112,p=g.plates[i];ctx.save();if(g.selected===i){ctx.shadowColor='#ffce72';ctx.shadowBlur=12;}box(x-50,720,100,70,10,'#262622','#a58d66');ctx.restore();if(bg)ctx.drawImage(bg,bg.width*.025,bg.height*.675,bg.width*.28,bg.height*.083,x-50,720,100,70);if(p){ctx.save();ctx.translate(x,754);ctx.rotate(Math.PI/2);skewer(p,0,0,45,88);ctx.restore();if(p.flavor)sprite(p.flavor==='tare'?14:15,x+34,776,23,20);freshness(p,x,795,96);}}
[14,15].forEach((id,i)=>{const x=382+i*86;box(x-42,717,84,110,10,'#3d2b20','#a58a65');sprite(id,x,755,74,64);text(i?'塩':'タレ',x,808,22,'#fff3d7',70);});box(512,717,84,110,10,'#422c27','#ad8771');ctx.save();ctx.strokeStyle='#f5dfba';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(536,744);ctx.lineTo(572,744);ctx.moveTo(545,738);ctx.lineTo(563,738);ctx.moveTo(540,750);ctx.lineTo(542,780);ctx.lineTo(566,780);ctx.lineTo(568,750);ctx.moveTo(550,753);ctx.lineTo(550,773);ctx.moveTo(558,753);ctx.lineTo(558,773);ctx.stroke();ctx.restore();text('廃棄',554,808,22,'#fff3d7',70);
for(let i=0;i<6;i++){const kind=[4,0,1,2,3,5][i],x=50+i*100,metal=ctx.createLinearGradient(x-55,836,x+55,920);metal.addColorStop(0,'#e3d5c4');metal.addColorStop(.2,'#796454');metal.addColorStop(1,'#b8a18b');box(x-47,837,94,82,8,metal,'#dfcbb3');box(x-41,842,82,63,5,'#514138');for(const offset of [-17,17])skewer({kind,state:'raw'},x+offset,869,28,56);box(x-43,899,86,23,4,'#493426');text(names[kind],x,911,20,'#fff7e1',78);}
box(0,922,600,144,0,'#392319');if(servers)ctx.drawImage(servers,0,922,600,144);
for(let i=0;i<4;i++){const x=111+i*126,cup=g.cups[i],fill=cup?1-cup.left/2:0;const liquid=beverages[i].stream;
box(x-58,931,116,35,6,beverages[i].ink,'#dcb885');text(beverages[i].name,x,949,21,'#fff9ea',108);
// Glass remains visible throughout the pour, with a moving liquid surface.
ctx.save();ctx.strokeStyle='#edf5f5b0';ctx.lineWidth=1.5;ctx.fillStyle='#e7f6ff15';ctx.beginPath();ctx.moveTo(x-16,1004);ctx.lineTo(x-12,1051);ctx.quadraticCurveTo(x,1055,x+12,1051);ctx.lineTo(x+16,1004);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(x,1004,16,3,0,0,7);ctx.stroke();if(i===0){ctx.beginPath();ctx.roundRect(x+15,1015,10,22,4);ctx.stroke();}
if(cup){ctx.save();ctx.beginPath();ctx.rect(x-32,1057-56*fill,64,56*fill);ctx.clip();drinkSprite(i,x,1028,60,57);ctx.restore();if(cup.left>0){ctx.strokeStyle=liquid;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,999);ctx.lineTo(x+Math.sin(g.time*43)*1.3,1051-40*fill);ctx.stroke();ctx.fillStyle=i===0?'#fff0ca':'#fff1d27a';ctx.beginPath();ctx.ellipse(x,1051-40*fill,11,2.5,0,0,7);ctx.fill();}else{ctx.shadowColor='#ffd889';ctx.shadowBlur=9;ctx.strokeStyle='#f7d38c88';ctx.beginPath();ctx.ellipse(x,1054,27,4,0,0,7);ctx.stroke();}}ctx.restore();}
if((!guide||guide.finished)&&g.message&&g.time<g.messageUntil){box(22,427,556,39,9,'#faf0dbf2','#a17c53');text(g.message,300,447,22,'#6f3d2d',528);}}
for(let i=0;i<3;i++){hit(27+i*184,66,174,299,'お客様 '+(i+1)+' の注文',()=>g.choose(i));hit(57+i*171,372,150,61,'提供トレー '+(i+1),()=>g.serve(i));hit(8+i*112,717,100,110,'仕上げ皿 '+(i+1),()=>g.plate(i));}for(let i=0;i<4;i++){hit(15+i*146,470,130,207,'焼き台 '+(i+1)+' 取り出す・焦げを廃棄',()=>g.take(i));};for(let i=0;i<6;i++){const kind=[4,0,1,2,3,5][i];hit(i*100,834,100,87,names[kind]+'を焼く',()=>g.stock(kind));}for(let i=0;i<4;i++)hit(47+i*126,924,125,138,beverages[i].name+'を注ぐ・提供',()=>g.drink(i));hit(340,717,84,110,'タレで仕上げる',()=>g.season('tare'));hit(426,717,84,110,'塩で仕上げる',()=>g.season('salt'));hit(512,717,84,110,'選んだ皿の焼き鳥を廃棄',()=>g.discard());
function syncGuide(){const el=$('tutorial');if(!guide||guide.finished){if(el.hidden&&guideStep===null)return;el.hidden=true;for(const b of $('hits').children){b.disabled=false;b.classList.remove('guide-target');}guideStep=null;return;}if(guideStep===guide.step)return;guideStep=guide.step;const [step,title,originalDetail]=guide.instruction,detail=pendingStage&&guide.step==='thanks'?'いよいよ、最初の三組をお迎えします':originalDetail;el.hidden=false;const current=guide.step==='thanks'?6:Number(step.split('/')[0]),done=guide.step==='thanks';el.dataset.state=done?'complete':'learning';el.innerHTML='<div class="guide-heading"><span class="guide-seal" aria-hidden="true">はな</span><div class="guide-heading-copy"><small>はじめてのお客様</small><span class="guide-kicker">おもてなしの手ほどき</span></div><div class="guide-count" aria-label="'+(done?'完了':current+' / 6')+'">'+(done?'✓':'<b>'+String(current).padStart(2,'0')+'</b><span>/ 06</span>')+'</div></div><div class="guide-progress" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<i class="'+(i<current?'is-reached':'')+'"></i>').join('')+'</div><div class="guide-copy"><strong>'+title+'</strong><p>'+detail+'</p></div><div class="guide-footer"><span class="guide-safe"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8v8m4-8v8"/></svg>時間は減りません</span><button id="skip-guide">スキップ <span aria-hidden="true">›</span></button></div>';$('skip-guide').onclick=()=>{if(pendingStage){finishStageGuide();}else{g=new YakitoriKitchen(g.practice,g.difficulty);guide=null;syncGuide();draw();}};for(const b of $('hits').children){const enabled=guide.allows(b.getAttribute('aria-label'));b.disabled=!enabled;b.classList.toggle('guide-target',enabled);}}
function persist(){storageWarning=!HanaStages.saveProgress(storage,progress);}
function finishStageGuide(){const stage=pendingStage;pendingStage=null;progress.tutorial=true;persist();guide=null;guideStep=null;g=new YakitoriKitchen(false,'normal',stage);syncGuide();draw();}
function startStage(stage,skipGuide=false){
 if(!stage||!HanaStages.canStart(progress,stage.id))return;
 currentStage=stage;pendingStage=null;guide=null;guideStep=null;
 if(stage.id===1&&!progress.tutorial&&!skipGuide){pendingStage=stage;g=new YakitoriKitchen();guide=new YakitoriTutorial(g);}
 else g=new YakitoriKitchen(false,'normal',stage);
 $('modal').innerHTML='';syncGuide();audio.wake();draw();
}
function restart(){if(currentStage)startStage(currentStage,true);else start(g.practice,g.difficulty);}
function home(){
 guide=null;pendingStage=null;currentStage=null;syncGuide();g=null;grillSound.stop();audio.silence();
 const id=HanaStages.unlocked(progress),s=HanaStages.stages[id-1],complete=Boolean(progress.stars[300]);mapChapter=s.chapter;draw();
 panel('<div class="journey-heading"><div class="seal">はな</div><div><small>やきとりクッキングゲーム</small><h1>今夜も、はなで。</h1></div></div><section class="chapter-card"><small>'+(complete?'全300ステージクリア':'本日の営業 · STAGE '+id)+'</small><h2>'+s.name+'</h2><p>'+s.estimate+' · ご来店 '+s.total+'組</p></section><p class="journey-note">'+(complete?'三百夜のおもてなし、ありがとう。<br>最後の営業をもう一度楽しめます。':'一つずつ、腕を磨こう。<br>クリアすると次の営業へ進みます。')+'</p><button id="continue-stage">'+(complete?'最後の営業に再挑戦':id===1?'営業をはじめる':'ステージ '+id+' をつづける')+'</button>'+(storageWarning?'<p class="save-warning">このブラウザーでは進み具合を保存できません。</p>':''));
 document.querySelector('.panel').classList.add('linear-home');decorateChapter();
 $('continue-stage').onclick=()=>stageBrief(id);
}
function stageBrief(id){
 if(!HanaStages.canStart(progress,id))return;
 const s=HanaStages.stages[id-1],theme=HanaStages.themes[s.chapter];currentStage=s;draw();
 const menu=[...new Set(s.orders.map(o=>names[o.kind]))].join('・');
 panel('<div class="chapter-card chapter-'+theme.id+'"><small>'+theme.name+' / STAGE '+String(s.id).padStart(2,'0')+'</small><h1>'+s.name+'</h1><p>'+s.estimate+' · ご来店 '+s.total+'組</p><span class="difficulty-badge">'+(s.difficulty||'通常')+' · 待ち時間 '+s.orders[0].patience+'秒</span></div><p class="stage-hook">'+s.hint+'</p><div class="stage-goal"><small>クリア目標</small><strong>'+s.total+'組中 '+s.goal+'組に提供</strong><p>本日の串：'+menu+'</p></div><ul class="star-rules">'+(s.goal===s.total?'<li><b>★★</b> 全員に提供してクリア</li>':'<li><b>★</b> 目標の組数に提供</li><li><b>★★</b> 全員に提供</li>')+'<li><b>★★★</b> 全員＋焼きたて '+s.freshGoal+'本</li></ul><p class="journey-note">全員の接客が終わると結果へ。<br>お客様ごとの待ち時間に気をつけて。<br>焼き上がりから8秒以内の提供で「焼きたて」。</p><button id="open-stage">この営業をはじめる</button><button id="map" class="secondary">タイトルへ</button>');
 decorateChapter();
 $('open-stage').onclick=()=>startStage(s);$('map').onclick=home;
}
function showResult(){
 grillSound.stop();audio.silence();
 if(!g.stage){panel('<small>'+modeName()+'</small><small>'+(g.endReason==='customer-left'?'お客様がお帰りになりました':'本日の営業')+'</small><h1>'+g.score.toLocaleString()+'点</h1><p>提供 '+g.served+'組 ／ お帰り '+g.lost+'人<br>焼きたて '+g.freshServed+'本</p><button id="again">もう一度遊ぶ</button><button id="home" class="secondary">タイトルへ</button>');$('again').onclick=restart;$('home').onclick=home;return;}
 const s=g.stage,stars=HanaStages.starsFor(s,g),clear=stars>0;
 if(clear){HanaStages.record(progress,s.id,stars);persist();}mapChapter=s.chapter;
 panel(HanaResult.render(s,g,stars,storageWarning,HanaStages.stages.length));
 document.querySelector('.panel').classList.add('result-board');$('modal').classList.add('result-modal');$('modal').style.setProperty('--result-room','url("'+HanaScenes.forStage(s).src+'")');
 if($('next-stage'))$('next-stage').onclick=()=>stageBrief(s.id+1);if($('again'))$('again').onclick=restart;$('home').onclick=home;
}
function drawAtmosphere(){
 const scene=HanaScenes.forStage(currentStage,mapChapter),im=sceneImages[scene.id];ctx.save();
 // A real restaurant image replaces the distant room. Gameplay objects draw afterwards.
 if(im)ctx.drawImage(im,...HanaScenes.coverRect(im.width,im.height*.62,0,54,600,313));
 // The Hana lantern hangs on the right wall, below orders and beside faces in every scene.
 if(lantern){ctx.save();ctx.shadowColor='#ff9d3866';ctx.shadowBlur=12;ctx.drawImage(lantern,550,244,48,48*lantern.height/lantern.width);ctx.restore();}
 ctx.fillStyle=scene.header;ctx.fillRect(76,0,448,54);
 ctx.fillStyle=scene.tint;ctx.fillRect(0,367,600,699);
 ctx.restore();
}

function decorateChapter(){
 const el=document.querySelector('.chapter-card');if(!el)return;
 const scene=HanaScenes.forStage(currentStage,mapChapter);el.classList.add('scene-card');el.style.setProperty('--scene-image','url("'+scene.src+'")');
 const caption=document.createElement('p');caption.className='scene-caption';caption.textContent=scene.name;el.append(caption);
}
function modeName(){if(currentStage)return 'STAGE '+currentStage.id+' · '+currentStage.name;return g?.practice?'練習':g?.difficulty==='expert'?'上級 · 1人帰ると終了':'通常 · お帰りは−1,200点';}
function panel(html){$('modal').classList.remove('result-modal');$('modal').innerHTML='<section class="panel">'+html+'</section>';}function start(practice,mode=difficulty){currentStage=null;pendingStage=null;g=new YakitoriKitchen(practice,mode);guide=new YakitoriTutorial(g);guideStep=null;$('modal').innerHTML='';syncGuide();audio.wake();draw();}function pause(){if(!g?.active)return;g.paused=true;grillSound.stop();audio.silence();panel('<h1>ひと休み</h1><small>'+modeName()+'</small><button id="resume">つづける</button><button id="again" class="secondary">やり直す</button><button id="home" class="secondary">タイトルへ</button>');$('resume').onclick=()=>{g.paused=false;audio.wake();$('modal').innerHTML='';};$('again').onclick=()=>restart();$('home').onclick=home;}$('pause').onclick=pause;$('sound').onclick=()=>{audio.toggle();$('sound').textContent=audio.enabled?'♪':'♪̸';$('sound').setAttribute('aria-label',audio.enabled?'音をオフにする':'音をオンにする');};document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});function frame(t){grillSound.update(g);const dt=Math.min(.25,(t-last)/1000||0);last=t;if(g?.active){if(guide&&!guide.finished)guide.update(dt);else g.update(dt);if(guide?.finished&&pendingStage)finishStageGuide();syncGuide();sound();draw();if(g.done){showResult();}}requestAnimationFrame(frame);}function load(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});}
/* ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
 * GameBull hooks. vite.gamebull.config.ts inserts this file inside their game.js function, right before their start-up
 * statement (panel('<h1>開店準備中…</h1>');Promise.all(...)), because their state (progress, g, currentStage) is not
 * reachable from outside it. Their function declarations are mutable bindings, so wrapping one here is seen by every
 * caller that looks the name up when it runs (playbook section 22). Their game.js file itself is never edited.
 *
 * One build, two kinds of launch; the GameBull shell (gamebull/App.tsx) asks /context and picks one:
 *  - Stage Mode (stageMode in /context: the app's "Play Stage Mode"): their own title, brief, kitchen and result board,
 *    on the Stage Mode API (gb/yh-host.js): their 「この営業をはじめる」 (and 「もう一度挑戦」 / やり直す) wait here for
 *    POST /play/plays (1 Life), their result reports a clear (1 star or more, their rule) with POST /play/stage-clears,
 *    their title offers the server's next stage. The shell draws nothing over it.
 *  - GameBull (no stageMode: "Game Start", or a store without Stage Mode): the GameBull lobby, tournaments and Score
 *    Challenge (the shell), and a run = their own 180-second shift, their engine's own score mode (their guide: 「これから
 *    180秒の営業です」), driven through window.YHClient below. Their title and result screens never show.
 * Display (both): their own fit() keeps scaling their 600x1066 stage to the window; a blurred copy of their scene (or
 * the tenant's background) fills the window behind it; in the GameBull app's expanded view their stage starts below the
 * app's Done / collapse buttons, which would otherwise cover their ♪ and Ⅱ. No scroll, no zoom.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const gbApi = window.YHGB;
const gbEnv = window.YH_GB || {};
const gbLog = (...a) => console.log('[YH-GB]', ...a);
const gbStageEl = $('stage');
const GB_TOTAL = HanaStages.stages.length; // 300 (checked at build time)
let gbMode = null;  // null until the shell has read /context: 'stage' | 'gamebull'

/* ── GameBull's styles, after theirs; sizes are their stage units (600 wide), so everything scales with their stage.
 * (Prefix yhsm-: the shell's CSS reset applies to every class containing "gb-".) ── */
{
  const css = document.createElement('style');
  css.id = 'yhsm-style';
  css.textContent = `
html,body{position:fixed;inset:0;overscroll-behavior:none;touch-action:none;-webkit-touch-callout:none}
body{-webkit-user-select:none;user-select:none}
.panel{touch-action:pan-y}
#yhsm-sides{position:fixed;inset:-24px;background:#141719 center/cover no-repeat;pointer-events:none}
#yhsm-layer{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:24px;background:#21150ccc;touch-action:none;
  font-family:'Yu Gothic',Meiryo,sans-serif}
#yhsm-layer[hidden]{display:none}
#yhsm-layer.yhsm-wait{background:transparent}
#yhsm-layer.yhsm-wait.yhsm-dim{background:#21150c88}
.yhsm-wait-text{padding:14px 26px;border-radius:14px;background:#2b1e20e6;border:1.5px solid #d4b778;color:#fff1d9;font-weight:700;font-size:var(--panel-font)}
.yhsm-panel{width:100%;max-width:540px;max-height:100%;overflow:hidden;padding:28px 26px;background:linear-gradient(135deg,#fff8e9,#e9dbc0);border:2px solid #a57b48;
  border-radius:16px;text-align:center;color:#4c3a2c;box-shadow:0 12px 50px #0008}
.yhsm-panel h2{margin:4px 0 14px;font:36px/1.3 'Yu Mincho',serif;color:#553021}
.yhsm-panel p{margin:0 0 12px;font-size:var(--panel-font);line-height:1.65;white-space:pre-line;overflow-wrap:anywhere}
.yhsm-panel img{display:block;max-width:100%;max-height:220px;margin:10px auto;border-radius:10px}
.yhsm-panel button{display:block;width:100%;margin:14px 0 0;min-height:76px;padding:12px;border-radius:9px;border:1px solid #b5a180;background:transparent;color:#35465a;
  font:bold max(24px,var(--panel-font))/1.4 'Yu Gothic',Meiryo,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.yhsm-panel button.yhsm-primary{background:#624535;color:#fff4de}
.panel .yhsm-line{margin:10px 0 0;font-size:calc(var(--panel-font) - 2px);line-height:1.5;font-weight:700;color:#7d5a3c;overflow-wrap:anywhere}
.panel .yhsm-line.yhsm-warn{color:#a43321}
.panel.result-board .yhsm-line{margin:2px 0 0;color:#55301c;overflow:hidden;line-height:1.4}
.panel #open-stage{position:relative}
.yhsm-badge{position:absolute;right:12px;top:0;transform:translateY(-58%);padding:1px 12px;border-radius:14px;background:#2b1e20;border:1.5px solid #d4b778;
  color:#fff1d9;font:700 calc(var(--panel-font) * .85)/1.5 'Yu Gothic',Meiryo,sans-serif;white-space:nowrap;pointer-events:none}
`;
  document.head.appendChild(css);
}

/* ── no scroll, no zoom (trap W7); only their own panels scroll, when their content is taller than the panel ── */
function gbScrollable(t) {
  for (let el = t instanceof Element ? t : null; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}
{
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu']) document.addEventListener(t, stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !gbScrollable(e.target)) stop(e); }, { passive: false });
  document.addEventListener('wheel', (e) => { if (e.ctrlKey || !gbScrollable(e.target)) stop(e); }, { passive: false });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) stop(e); });
}

/* ── behind their stage: their current scene, blurred (baked by bake_art.py, no CSS blur), or the tenant's background ── */
const gbSides = document.createElement('div');
gbSides.id = 'yhsm-sides';
document.body.insertBefore(gbSides, document.body.firstChild);
let gbSidesScene = '', gbPartner = null;
function gbSidesArt() {
  if (gbMode === 'gamebull' && gbPartner) {
    if (gbSidesScene !== 'partner') { gbSidesScene = 'partner'; gbSides.style.backgroundImage = 'url("' + gbPartner.src.replace(/"/g, '%22') + '")'; }
    return;
  }
  const s = HanaScenes.forStage(currentStage, mapChapter);
  if (s.id === gbSidesScene) return;
  gbSidesScene = s.id;
  gbSides.style.backgroundImage = 'url("gb/sides-' + s.id + '.jpg?v=' + gbEnv.build + '")';
}

/* ── the GameBull app's expanded view: their ♪ / Ⅱ sit in their stage's top corners, where the app draws Done and
 * collapse (gamebull-whitelabel ImmersiveControls: about 64x44 and 44x44, 4 px in). loader.ts infers the view and sets
 * YH_APP_CORNERS; then, when their stage reaches those corners, it starts 50 px down. Their own fit() does the layout:
 * it already reads its top inset from their --safe-top variable (0 inside a frame). ── */
const GB_BAND = 50, GB_CORNER_W = 72;
let gbBandNow = -1;
function gbFit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  if (!vw || !vh) return;
  const s = Math.min(vw / W, vh / H), mx = (vw - W * s) / 2, my = (vh - H * s) / 2;
  const band = window.YH_APP_CORNERS && mx < GB_CORNER_W && my < GB_BAND ? GB_BAND : 0;
  if (band) document.documentElement.style.setProperty('--safe-top', band + 'px');
  else document.documentElement.style.removeProperty('--safe-top');
  fit();
  if (band !== gbBandNow) {
    gbBandNow = band;
    const k = Math.min(vw / W, (vh - band) / H);
    gbLog(`Fit: window ${vw}x${vh}, their stage ${Math.round(W * k)}x${Math.round(H * k)} (scale ${k.toFixed(3)})${band ? ', below the app\'s Done / collapse (expanded view)' : ''}.`);
  }
}
window.YHFit = gbFit;
gbFit();

/* ── GameBull messages (Stage Mode): a layer inside their stage, in the look of their panels ── */
const gbLayer = document.createElement('div');
gbLayer.id = 'yhsm-layer';
gbLayer.hidden = true;
gbStageEl.appendChild(gbLayer);
const gbPara = (t) => { const p = document.createElement('p'); p.textContent = t; return p; };
function gbDialog(nodes, buttons) {
  const panelEl = document.createElement('div');
  panelEl.className = 'yhsm-panel';
  panelEl.append(...nodes);
  for (const b of buttons) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = b.label;
    if (b.primary) el.className = 'yhsm-primary';
    el.addEventListener('click', () => { gbLayer.hidden = true; gbLayer.replaceChildren(); if (b.run) b.run(); });
    panelEl.appendChild(el);
  }
  clearTimeout(gbBusyTimer);
  gbLayer.className = '';
  gbLayer.replaceChildren(panelEl);
  gbLayer.hidden = false;
}
// While a GameBull call runs: taps are held at once, a line shows after 400 ms.
let gbBusy = false, gbBusyTimer = 0;
function gbBusyOn() {
  gbBusy = true;
  gbLayer.className = 'yhsm-wait';
  gbLayer.replaceChildren();
  gbLayer.hidden = false;
  clearTimeout(gbBusyTimer);
  gbBusyTimer = setTimeout(() => {
    if (!gbLayer.classList.contains('yhsm-wait')) return;
    const t = document.createElement('div');
    t.className = 'yhsm-wait-text';
    t.textContent = 'GameBullに接続しています…';
    gbLayer.classList.add('yhsm-dim');
    gbLayer.replaceChildren(t);
  }, 400);
}
function gbBusyOff() {
  gbBusy = false;
  clearTimeout(gbBusyTimer);
  if (gbLayer.classList.contains('yhsm-wait')) { gbLayer.hidden = true; gbLayer.className = ''; gbLayer.replaceChildren(); }
}
function gbCloseToApp(to) {
  if (window.parent === window) return false;
  const m = { type: 'gamebull:close' };
  if (to) m.to = to;
  window.parent.postMessage(m, location.origin); // the loading page relays it to the app (trap W18)
  gbLog('gamebull:close sent to the loading page' + (to ? ' (to ' + to + ')' : '') + '.');
  return true;
}
// A GameBull line at the end of one of their panels (created once per panel).
function gbLine(parent, id) {
  let el = parent.querySelector('#' + id);
  if (!el) { el = document.createElement('p'); el.id = id; el.className = 'yhsm-line'; parent.appendChild(el); }
  return el;
}
const gbFmt = (ms) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const gbLivesText = () => (gbApi.context ? 'ライフ ' + gbApi.lives : '');

/* ── progress (Stage Mode): the server's. Their title offers highestCleared + 1; their stars stay as this browser saved them ── */
const gbLocalStars = Object.assign({}, progress.stars);
function gbSync() {
  const m = gbApi.context && gbApi.context.stageMode;
  if (!m) return;
  const h = Math.max(0, Math.min(m.highestCleared, GB_TOTAL)), stars = {};
  for (let i = 1; i <= h; i++) stars[i] = progress.stars[i] || gbLocalStars[i] || 1;
  progress.stars = stars;
}
window.addEventListener('yh-gb:context', gbSync);
// Their "progress cannot be saved in this browser" warnings: GameBull saves the progress on the player's account.
storageWarning = false;
const gbTheirPersist = persist;
persist = function () { gbTheirPersist(); storageWarning = false; };

/* ── Stage Mode ── */
let gbAttempt = null;   // the attempt running on their kitchen
let gbClear = null;     // { attempt, state: sending | ok | replay | late | failed, line, promise }
let gbInternalStart = false;

const gbTheirStart = startStage;
startStage = function (stage, skipGuide) {
  if (gbInternalStart || gbMode !== 'stage') return gbTheirStart(stage, skipGuide);
  gbRequestStart(stage, skipGuide);
  return undefined;
};
async function gbRequestStart(stage, skipGuide) {
  if (gbBusy || !stage) return;
  if (!HanaStages.canStart(progress, stage.id)) { gbLog(`Stage ${stage.id}: not the stage GameBull offers; their title instead.`); home(); return; }
  gbBusyOn();
  let a;
  try {
    if (gbClear && gbClear.promise) await gbClear.promise;
    a = await gbApi.begin(stage.id);
  } catch (e) {
    gbBusyOff();
    gbLog(`Stage ${stage.id} not started: ${e.code || e.message}.`);
    gbDialog([gbPara(e.message)], [{ label: 'OK', primary: true }]);
    return;
  }
  gbBusyOff();
  gbAttempt = a;
  gbClear = null;
  gbInternalStart = true;
  try { gbTheirStart(stage, skipGuide); } finally { gbInternalStart = false; }
  gbLog(`Stage ${stage.id}: their kitchen opened${pendingStage ? ' (their first-guest guide first)' : ''} (attempt ${a.attemptId}, ${a.kind}).`);
}

// Their やり直す and タイトルへ throw the running stage away: that attempt is over, the next start is a new one.
function gbLeave(why) {
  if (!gbAttempt || !g || g.done) return;
  gbApi.left(gbAttempt.attemptId, why);
  gbAttempt = null;
}
const gbTheirRestart = restart;
restart = function () { if (gbMode === 'stage') gbLeave('やり直す'); return gbTheirRestart(); };

let gbImagesLoaded = false;        // their start-up pictures are in (their first home() call)
let gbStageImagesReady = () => {};
const gbTheirHome = home;
home = function () {
  gbImagesLoaded = true;
  gbMarkReady();
  if (!gbMode) return;                                   // the shell has not read /context yet: their title waits
  if (gbMode === 'gamebull') { window.YHClient.park(); return; }   // the GameBull lobby replaces their title
  gbLeave('タイトルへ');
  gbSync();
  gbTheirHome();
  gbDecorateHome();
  gbStageImagesReady();
};
function gbDecorateHome() {
  const p = document.querySelector('#modal .panel.linear-home');
  if (p && gbApi.context) gbLine(p, 'yhsm-home-line').textContent = gbLivesText();
}

const gbTheirBrief = stageBrief;
stageBrief = function (id) {
  if (gbMode !== 'stage') return gbTheirBrief(id);
  if (gbBusy) return;
  if (gbClear && gbClear.promise) {
    // their 「次の営業へ」 waits for the clear report of the stage just played
    const p = gbClear.promise;
    gbBusyOn();
    p.finally(() => { gbBusyOff(); stageBrief(id); });
    return;
  }
  if (gbClear && gbClear.state === 'failed') { gbClearFailed(gbClear.attempt); return; }
  if (!HanaStages.canStart(progress, id)) { gbLog(`Stage ${id}: not the stage GameBull offers; their title instead.`); home(); return; }
  gbTheirBrief(id);
  gbDecorateBrief(id);
};
// What their 「この営業をはじめる」 costs, on a badge at its corner (their brief panel is full to the last line).
function gbDecorateBrief(id) {
  const b = $('open-stage');
  const m = gbApi.context && gbApi.context.stageMode;
  if (!b || !m) return;
  let t;
  if (gbApi.attemptFor(id)) t = '挑戦中・ライフは使いません';
  else if (m.nextStage === null || id < m.nextStage) t = m.freeReplays ? 'クリア済み・ライフは使いません' : 'クリア済み';
  else t = 'ライフを1つ使います（残り ' + gbApi.lives + '）';
  const badge = document.createElement('span');
  badge.className = 'yhsm-badge';
  badge.textContent = t;
  b.appendChild(badge);
}

const gbTheirPause = pause;
pause = function () {
  if (gbMode === 'gamebull') return;   // a GameBull run has no pause (their Ⅱ is hidden, their auto-pause blocked)
  const was = !!(g && g.paused);
  gbTheirPause();
  if (g && g.paused && !was) gbDecoratePause();
};
$('pause').onclick = pause;  // their button kept the original function
function gbDecoratePause() {
  const p = document.querySelector('#modal .panel');
  if (!p || !gbAttempt) return;
  gbLine(p, 'yhsm-pause-line').textContent = gbAttempt.kind === 'FREE_REPLAY' ? 'やり直す・タイトルへを選ぶと、この挑戦は終わります。'
    : 'やり直す・タイトルへを選ぶと、この挑戦は終わります。次の開始でライフを1つ使います（残りライフ ' + gbApi.lives + '）。';
  gbPauseTime();
}
// Their pause stops their kitchen, not GameBull's clock: the server measures an attempt from start to clear (Kurozumi QA).
function gbPauseTime() {
  const p = document.querySelector('#modal .panel');
  if (!p || !gbAttempt || !p.querySelector('#yhsm-pause-line')) return;
  const left = gbApi.remainingMs(gbAttempt.attemptId);
  const el = gbLine(p, 'yhsm-pause-time');
  el.hidden = left > 600000;
  el.classList.toggle('yhsm-warn', left <= 60000);
  el.textContent = 'GameBullの制限時間は一時停止中も進みます（残り ' + gbFmt(left) + '）';
}

const gbTheirResult = showResult;
showResult = function () {
  if (gbMode === 'gamebull') { gbRunEnded(); return; }   // the GameBull board replaces their result screen
  const a = gbAttempt, s = g && g.stage;
  const stars = s ? HanaStages.starsFor(s, g) : 0;
  gbTheirResult();
  if (!s || !a || a.stage !== s.id) return;
  gbAttempt = null;
  gbLog(`Stage ${s.id}: their result, served ${g.served}/${s.total} (goal ${s.goal}), ${stars} star(s), ${g.score} points, ${Math.round(g.time)} s.`);
  if (stars > 0) gbSendClear(a);
  else { gbApi.missed(a.attemptId); gbClear = null; gbResultLine(); }
};
// The GameBull line on their result board: the clear report, or what their 「もう一度挑戦」 costs. Their clipboard is full
// down to their タイトルへ, so it is one line under it, its type shrunk until it fits the paper's width.
const GB_PAPER_BOTTOM = 55;
function gbResultLine() {
  const p = document.querySelector('#modal .panel.result-board');
  if (!p) return;
  const el = gbLine(p, 'yhsm-result-line');
  el.textContent = gbClear ? gbClear.line : 'もう一度挑戦でライフを1つ使います（残り ' + gbApi.lives + '）';
  el.classList.toggle('yhsm-warn', !!gbClear && (gbClear.state === 'failed' || gbClear.state === 'late'));
  el.style.whiteSpace = 'nowrap';
  el.hidden = false;
  for (let s = 21; s >= 14; s--) { el.style.fontSize = s + 'px'; if (el.scrollWidth <= el.clientWidth) break; }
  // Their clipboard's paper ends 55 units above the board's bottom (their wooden frame below). Their stage 300 board adds
  // 「全300ステージを制覇！」 and leaves no room: the line is left out there (the reward message says it was recorded).
  if (el.offsetTop + el.offsetHeight > p.clientHeight - GB_PAPER_BOTTOM) el.hidden = true;
}
function gbSendClear(a) {
  const r = { attempt: a, state: 'sending', line: 'GameBullに記録しています…', promise: null };
  gbClear = r;
  gbResultLine();
  r.promise = (async () => {
    const res = await gbApi.completeStage(a.attemptId);
    r.promise = null;
    if (res.ok) {
      const d = res.result;
      if (d.status === 'CLEARED' || d.status === 'ALREADY_CLEARED') { r.state = 'ok'; r.line = 'GameBullに記録しました（' + d.highestCleared + ' / ' + GB_TOTAL + '）'; }
      else if (d.status === 'REPLAY') { r.state = 'replay'; r.line = '再挑戦のクリア（GameBullの記録は変わりません）'; }
      else {
        r.state = 'late';
        r.line = '制限時間切れのため記録されませんでした';
        gbDialog([gbPara('制限時間切れのため、このクリアは記録されませんでした。\nもう一度挑戦すると、ライフを1つ使います。')], [
          { label: 'もう一度挑戦する', primary: true, run: () => startStage(HanaStages.stages[a.stage - 1], true) },
          { label: 'タイトルへ', run: () => home() }]);
      }
      gbSync();
      if (d.reward) gbShowReward(d.reward);
    } else if (res.final) {
      r.state = 'late';
      r.line = res.message;
    } else {
      r.state = 'failed';
      r.line = 'クリア記録を送信できませんでした';
      gbClearFailed(a, res.message);
    }
    if (gbClear === r) gbResultLine();
  })();
}
function gbClearFailed(a, message) {
  gbDialog([gbPara(message || 'クリア記録をGameBullに送信できませんでした。通信を確認して、もう一度お試しください。')], [
    { label: 'クリア記録を再送信', primary: true, run: () => gbSendClear(a) },
    { label: '閉じる' }]);
}

function gbTimeUp(a) {
  gbApi.timeUp(a.attemptId);
  gbAttempt = null;
  if (g) g.paused = true;
  grillSound.stop();
  audio.silence();
  gbLog(`Stage ${a.stage}: attempt time limit reached.`);
  gbDialog([gbPara('制限時間になりました。\nもう一度挑戦すると、ライフを1つ使います。')], [
    { label: 'もう一度挑戦する', primary: true, run: () => startStage(HanaStages.stages[a.stage - 1], true) },
    { label: 'タイトルへ', run: () => home() }]);
}
setInterval(() => {
  if (gbMode !== 'stage') return;
  if (gbAttempt && g && !g.done && gbLayer.hidden && gbApi.remainingMs(gbAttempt.attemptId) <= 0) gbTimeUp(gbAttempt);
  else if (gbAttempt && g && g.paused) gbPauseTime();
}, 250);

const gbSafeUrl = (v) => { try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password ? u : null; } catch { return null; } };
function gbShowReward(reward) {
  gbLog('All-clear reward: ' + reward.status + '.');
  if (reward.status === 'NONE_CONFIGURED') return;
  const text = { ISSUED: 'ギフト券が発行され、GameBullのクーポン一覧に入りました。', ALREADY_CLAIMED: 'この店舗の特典はすでに受け取り済みです。',
    OUT_OF_STOCK: '特典は一時的に在庫切れです。後でGameBullアプリのゲーム画面から受け取れます。' }[reward.status] || '特典の状態はGameBullでご確認ください。';
  const h = document.createElement('h2');
  h.textContent = reward.title || '全ステージ達成特典';
  const nodes = [h, gbPara('全' + GB_TOTAL + 'ステージ達成、おめでとうございます！'), gbPara(text)];
  if (reward.benefit) nodes.push(gbPara(reward.benefit));
  const img = gbSafeUrl(reward.imageUrl);
  if (img) { const im = new Image(); im.alt = reward.title || '全ステージ達成特典'; im.referrerPolicy = 'no-referrer'; im.src = img.href; nodes.push(im); }
  const buttons = [];
  const redeem = reward.status === 'ISSUED' && gbSafeUrl(reward.redeemUrl);
  if (redeem) buttons.push({ label: 'GameBullでギフト券を開く', primary: true, run: () => {
    // Inside the app the frame has no allow-popups: close the game and let the app open the coupon. Outside it, the link.
    const m = /^\/coupons\/[^/?#]+$/.exec(redeem.pathname);
    if (gbApi.embedded && gbCloseToApp(m ? m[0] : undefined)) return;
    const l = document.createElement('a'); l.href = redeem.href; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.click();
  } });
  buttons.push({ label: '閉じる', primary: !redeem });
  gbDialog(nodes, buttons);
}

/* ── their canvas: their drawing, then GameBull's (Stage Mode time line; GameBull runs: the tenant's background in their
 * scene's place, and their clock digits left out while the GameBull 10..1 is drawn over them) ── */
let gbHideClock = false;
const gbTheirText = text;
text = function (t, x, y) {
  // Their clock (their header, centre: x 300, y 27) in a GameBull run, while the final countdown takes it over.
  if (gbHideClock && gbMode === 'gamebull' && x === 300 && y === 27) return undefined;
  return gbTheirText.apply(this, arguments);
};
const gbTheirDraw = draw;
draw = function () {
  let sid = null, theirs;
  if (gbMode === 'gamebull' && gbPartner) { sid = HanaScenes.forStage(currentStage, mapChapter).id; theirs = sceneImages[sid]; sceneImages[sid] = gbPartner; }
  try { gbTheirDraw(); } finally { if (sid !== null) sceneImages[sid] = theirs; }
  gbSidesArt();
  if (gbMode !== 'stage' || !g || !gbAttempt || g.done) return;
  const left = gbApi.remainingMs(gbAttempt.attemptId);
  if (left > 600000) return;
  // Between their header row (its numbers end at about y 43) and their order cards (from y 66), in their HUD colours.
  box(236, 44, 128, 21, 10, '#2b1e20e8', '#d4b778');
  text('残り ' + gbFmt(left), 300, 55, 15, left <= 60000 ? '#ff9a8f' : '#fff3d7', 120);
};

/* ── start-up: their pictures are counted (Stage Mode shows the count on the loading page; in GameBull mode the shell's
 * preload does) ── */
const gbLoad = { total: 0, loaded: 0, failed: false };
const gbToLoader = (p) => { try { if (window.parent.gbLoaderProgress) window.parent.gbLoaderProgress(p); } catch { /* not in our frame */ } };
const gbTheirLoad = load;
load = function (src) {
  gbLoad.total++;
  const p = gbTheirLoad(src);
  p.then(() => { gbLoad.loaded++; if (gbMode === 'stage') gbToLoader(0.05 + 0.9 * gbLoad.loaded / gbLoad.total); },
    () => { gbLoad.loaded++; gbLoad.failed = true; gbLog('Picture not loaded: ' + src); });
  return p;
};

/* ── Stage Mode start-up (the shell calls YHClient.enterStageMode() when /context has stageMode) ── */
function gbStageStartup() {
  let signalled = false, imagesReady = false, extraReady = false, contextDone = false;
  const done = () => {
    if (signalled) return;
    signalled = true;
    gbToLoader(1);
    try { if (window.parent.gbLoaderDone) window.parent.gbLoaderDone(); } catch { /* not in our frame */ }
  };
  const maybeDone = () => { if (imagesReady && extraReady && contextDone) done(); };
  setTimeout(done, 20000); // never keep the loading page up on an answer that will not come
  if (gbLoad.failed) done();
  gbToLoader(0.05 + 0.9 * gbLoad.loaded / Math.max(1, gbLoad.total));
  // Their result board's clipboard is a CSS background (2.5 MB): loaded now, so their first result is not blank.
  load('assets/result-clipboard.png').catch(() => {}).finally(() => { extraReady = true; maybeDone(); });
  gbStageImagesReady = () => { if (!imagesReady) { imagesReady = true; maybeDone(); } };
  gbApi.check()
    .then((c) => {
      const m = c.stageMode;
      gbLog(`Progress ${m.highestCleared} / ${GB_TOTAL}, ${gbApi.lives} Lives, next stage ${m.nextStage === null ? 'none (all cleared)' : m.nextStage}.`);
      gbSync();
      if (document.querySelector('#modal .panel.linear-home')) home(); // their title, now on the server's stage
      return gbApi.settlePendingClears().catch(() => { /* sent again before the next start */ });
    })
    .catch((e) => {
      gbLog('Start-up message: ' + e.message);
      if (e.code === 'network') { gbDialog([gbPara(e.message)], [{ label: 'もう一度', primary: true, run: () => location.reload() }]); return; }
      const buttons = gbApi.embedded ? [{ label: 'GameBullに戻る', primary: true, run: () => gbCloseToApp() }, { label: '閉じる' }] : [{ label: 'OK', primary: true }];
      gbDialog([gbPara(e.message)], buttons);
    })
    .finally(() => { contextDone = true; maybeDone(); });
  if (gbImagesLoaded) home();  // their pictures were in before /context: their title now
}

/* ── GameBull mode: lobby, tournaments, Score Challenge (window.YHClient, driven by the shell) ───────────────────────
 * A run = their own 180-second shift: their start(false,'normal') (their engine's score mode: their guests, their orders,
 * their difficulty steps every 45 s, their scoring: 500 a skewer, +100 焼きたて, ×streak × 50, up to 150 for the wait
 * left, −1,200 a guest who leaves, −50 a discard, never below 0). Nothing random decides it (their guests come from their
 * fixed lists by number), so every player gets the same shift; the GameBull seed is only logged. No lives (their design:
 * a guest leaving costs points, not the run). Their first-guest guide (their YakitoriTutorial, which holds their clock)
 * shows on this device's first run, as their stage 1 does (their progress.tutorial), never in a Score Challenge.
 * A challenge time limit L shorter than their 180 s starts their clock with 180 − L already used (their own clock code,
 * difficulty steps and guest timing unchanged: the run is the last L seconds of their shift). Their Ⅱ is hidden and their
 * auto-pause blocked in a run. Their result screen never shows; their numbers go to the GameBull board.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const GB_SHIFT = 180;   // their engine: a non-stage kitchen is done at time 180 (engine.js, checked at build time)
let gbReady = false;
const gbReadyWaiters = [];
function gbMarkReady() { if (gbReady) return; gbReady = true; gbReadyWaiters.splice(0).forEach((f) => f()); }
const gbHooks = { onLock: null, onEnd: null };
let gbRun = null, gbLast = null;

// Their sound switch is their ♪ (audio.enabled, music, grill and effects together); GameBull's mute IS it, in both kinds
// of launch. Their page starts muted on every load (音は初期オフ); GameBull starts it ON (user's request 2026-11-27, QA:
// "starts on mute by default"; as the other GameBull ports, trap W6) until the player turns their ♪ off, and remembers
// the player's choice (their page never reads its own saved setting back).
const GB_MUTE_KEY = 'YakitoriHana_Muted';
let gbMuted = false;
try { gbMuted = localStorage.getItem(GB_MUTE_KEY) === '1'; } catch { /* private mode */ }
const gbSaveMute = () => { try { localStorage.setItem(GB_MUTE_KEY, gbMuted ? '1' : '0'); } catch { /* private mode */ } };
function gbApplySound() { if (audio.enabled !== !gbMuted) $('sound').onclick(); }   // their own ♪ handler: their toggle + label
$('sound').addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  gbMuted = !audio.enabled; gbSaveMute();
  gbLog('Their ♪: sound ' + (gbMuted ? 'off' : 'on') + ' (remembered).');
});
// iPhone: a stage or a run starts after a server call, outside the tap (trap W1); their own audio context is created /
// resumed inside every tap (their title and brief, the lobby) when the player has sound on. Audio session "playback" (W2).
for (const t of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(t, () => {
  if (!gbMode || gbMuted) return;
  try {
    if (!audio.ctx) { const was = audio.enabled; audio.enabled = true; audio.unlock(); audio.enabled = was; if (audio.master && !was) audio.master.gain.value = 0; }
    else if (audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {});
  } catch { /* no Web Audio */ }
}, { capture: true, passive: true });
document.addEventListener('pointerdown', () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* n/a */ } }, { capture: true, once: true });

// Their score, split the way their engine awards it, on this kitchen (their methods wrapped on the instance only).
function gbTrack(k) {
  const rows = { serve: 0, fresh: 0, combo: 0, wait: 0, left: 0, discard: 0 }, n = { skewers: 0, fresh: 0, guests: 0, left: 0, discards: 0 };
  const complete = k.complete;
  k.complete = function (i) {
    const c = this.customers[i], before = this.score, served = this.served;
    const out = complete.apply(this, arguments);
    if (c && this.served > served) {
      const d = this.score - before, s = 500 * c.count, f = (c.freshCount || 0) * 100, cb = this.combo * 50;
      rows.serve += s; rows.fresh += f; rows.combo += cb; rows.wait += d - s - f - cb;
      n.skewers += c.count; n.fresh += c.freshCount || 0; n.guests++;
    }
    return out;
  };
  const update = k.update;
  k.update = function () {
    const before = this.score, lost = this.lost;
    const out = update.apply(this, arguments);
    if (this.score !== before) rows.left += this.score - before;   // their −1,200 a guest who leaves (never below 0)
    if (this.lost > lost) n.left += this.lost - lost;
    return out;
  };
  for (const m of ['take', 'discard']) {
    const f = k[m];
    k[m] = function () {
      const before = this.score;
      const out = f.apply(this, arguments);
      if (this.score !== before) { rows.discard += this.score - before; n.discards++; }   // their −50 (a burnt skewer or a plate)
      return out;
    };
  }
  return { rows, n };
}

function gbRunEnded() {
  if (!gbRun || !gbRun.live || gbRun.ended) return;
  gbRoundOver('time');
}
function gbRoundOver(why) {
  gbRun.ended = true; gbRun.locked = true;
  if (g) g.paused = true;
  const t = gbRun.track, r = t.rows, sum = r.serve + r.fresh + r.combo + r.wait + r.left + r.discard;
  gbLast = { reason: why, total: g ? g.score : 0, rows: Object.assign({}, r), counts: Object.assign({}, t.n),
    playMs: Math.round(performance.now() - gbRun.startedAt) };
  gbLog(`Run over (${why}): their score ${gbLast.total} = served ${r.serve} + 焼きたて ${r.fresh} + streak ${r.combo} + wait ${r.wait}` +
    ` + guests left ${r.left} + discards ${r.discard}; ${sum === gbLast.total ? 'score check ok' : 'SCORE CHECK FAILED (' + sum + ')'}` +
    ` (${t.n.guests} guests, ${t.n.skewers} skewers, ${t.n.left} left).`);
  if (why !== 'target' && gbHooks.onLock) gbHooks.onLock('time');
  if (gbHooks.onEnd) gbHooks.onEnd(gbLast);
}
// Every frame of a run: a kitchen their スキップ made anew is tracked from its start; their guide done = this device's
// guide seen (their progress.tutorial, as their stage 1 sets it); a challenge target locks the run (no scoring after it)
// and ends it 0.9 s later.
function gbWatch() {
  if (gbRun && gbRun.live && !gbRun.ended && g) {
    if (g !== gbRun.kitchen) { gbRun.kitchen = g; gbRun.track = gbTrack(g); gbLog('Their スキップ: their shift starts again without the guide (score 0).'); }
    if (gbRun.guide && (!guide || guide.finished) && !progress.tutorial) { progress.tutorial = true; persist(); gbLog('Their first-guest guide done on this device (their progress.tutorial).'); }
    if (gbRun.target > 0 && !gbRun.locked && g.score >= gbRun.target) {
      gbRun.locked = true; gbRun.why = 'target'; g.paused = true;
      gbLog(`Challenge target ${gbRun.target} reached: their score ${g.score}; scoring locked, ending in 0.9 s.`);
      if (gbHooks.onLock) gbHooks.onLock('target');
      setTimeout(() => { if (gbRun && !gbRun.ended) gbRoundOver('target'); }, 900);
    }
  }
  requestAnimationFrame(gbWatch);
}
requestAnimationFrame(gbWatch);

const gbRect = (r) => (r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null);
// A rect of their stage (stage units) on the page.
function gbStageRect(x, y, w, h) {
  const r = gbStageEl.getBoundingClientRect(), k = r.width / W;
  return { left: r.left + x * k, top: r.top + y * k, right: r.left + (x + w) * k, bottom: r.top + (y + h) * k, width: w * k, height: h * k };
}
// The bot of their own tests/yakitori-stages.test.cjs: their own kitchen methods, every order obeyed.
function gbBotStep(k, skip) {
  const pending = k.customers.map((c, i) => ({ c, i })).filter(({ c }) => c && !c.departing && !(skip && skip.has(c.id)));
  for (const { c, i } of pending) {
    k.choose(i);
    if (!c.cup && (!k.cups[c.drink] || k.cups[c.drink].left === 0)) k.drink(c.drink);
    let inKitchen = [...k.grill, ...k.plates].filter((p) => p && p.kind === c.kind).length;
    const demand = pending.filter((v) => v.c.kind === c.kind).reduce((t, v) => t + v.c.count - v.c.received, 0);
    while (inKitchen < demand && k.grill.some((p) => !p)) { k.stock(c.kind); inKitchen++; }
    for (let gi = 0; gi < 4 && c.received < c.count; gi++) {
      const p = k.grill[gi];
      if (p && p.kind === c.kind && p.state === 'ready' && k.plates.some((v) => !v)) { k.take(gi); k.season(c.flavor); k.serve(i); }
    }
  }
}

window.YHClient = {
  hooks: gbHooks,
  whenReady() { return new Promise((res) => { if (gbReady) res(); else gbReadyWaiters.push(res); }); },
  isReady() { return gbReady; },
  mode() { return gbMode; },
  // /context has stageMode: their own Stage Mode flow (the hooks above); the shell draws nothing.
  enterStageMode() {
    if (gbMode) return;
    gbMode = 'stage';
    gbLog('Stage Mode launch: their own title, brief, kitchen and result, on the Stage Mode API.');
    // Sound ON unless the player turned their ♪ off (their own ♪ handler; their title stays silent: their home()
    // silences it, their kitchen starts their music).
    gbApplySound();
    gbLog('Sound ' + (gbMuted ? 'off (the player\'s choice).' : 'on (GameBull default; their ♪ turns it off).'));
    gbStageStartup();
  },
  // Under the GameBull lobby: no kitchen, no panel of theirs, their sound stopped; their Ⅱ hidden (a GameBull run has no pause).
  park() {
    if (gbMode === 'stage') return;
    if (gbMode !== 'gamebull') gbLog('GameBull launch (no Stage Mode): their title is replaced by the GameBull lobby.');
    gbMode = 'gamebull';
    if (gbRun && gbRun.live && !gbRun.ended) gbRun.silent = true;
    gbRun = null;
    if (g) g.paused = true;
    g = null; currentStage = null; pendingStage = null; guide = null; guideStep = null;
    syncGuide();
    $('modal').innerHTML = '';
    $('modal').classList.remove('result-modal');
    $('pause').style.visibility = 'hidden';
    gbHideClock = false;
    grillSound.stop();
    audio.silence();
    draw();
  },
  // Their kitchen for a run, frozen (no clock, no input yet). opt.seconds = the run length (their 180 s, a challenge limit
  // or ?devSeconds; at most their 180); opt.target = challenge target (0 = none); opt.guide = their first-guest guide
  // allowed (tournaments: on this device's first run; only on a full 180 s run: their スキップ starts a new kitchen at 0 s).
  prepare(opt) {
    opt = opt || {};
    gbMode = 'gamebull';
    const secs = Math.min(GB_SHIFT, opt.seconds > 0 ? opt.seconds : GB_SHIFT);
    gbRun = { seconds: secs, target: opt.target || 0, guide: !!opt.guide && !progress.tutorial && secs === GB_SHIFT, live: false, locked: false, ended: false, silent: false,
      why: null, kitchen: null, track: null, startedAt: -1 };
    gbLast = null;
    $('pause').style.visibility = 'hidden';
    start(false, 'normal');                                     // their own start(): their 180-second shift and their guide
    if (!gbRun.guide) { const s = $('skip-guide'); if (s && s.onclick) s.onclick(); }   // their own スキップ: the shift, no guide
    if (secs < GB_SHIFT) {
      // Their clock with 180 − L already used: their own spawn step at that time (their guests, their step for that time).
      g.time = GB_SHIFT - secs; g.customers = [null, null, null]; g.serial = 0; g.next = g.time; g.focus = 0; g.update(0);
    }
    gbApplySound();
    g.paused = true;
    grillSound.stop();
    audio.silence();
    gbRun.kitchen = g; gbRun.track = gbTrack(g);
    draw();
    gbLog(`Their kitchen is set: their 180-second shift${secs < GB_SHIFT ? ` from ${GB_SHIFT - secs} s (a ${secs} s run)` : ''}` +
      `${gbRun.guide ? ', their first-guest guide first' : ''}${gbRun.target ? ', challenge target ' + gbRun.target : ''}; waiting for the start.`);
  },
  go() {
    if (!gbRun || gbRun.live) return;
    gbRun.live = true; gbRun.startedAt = performance.now();
    g.paused = false;
    audio.wake();                                                // their own: their music (if their sound is on)
    gbLog(`Run started: ${gbRun.seconds} s on their clock; sound ${gbMuted ? 'off' : 'on'}.`);
  },
  start(opt) { window.YHClient.prepare(opt); window.YHClient.go(); },
  // Under the results board: their kitchen stopped, their sounds stopped.
  silence() {
    if (gbRun) gbRun.silent = true;
    if (g) g.paused = true;
    grillSound.stop();
    audio.silence();
    gbLog('Game audio stopped under the results board (their music and grill stopped, their kitchen stopped).');
  },
  totalScore() { return gbRun && !gbRun.ended && g ? g.score : gbLast ? gbLast.total : 0; },
  remaining() { return gbRun && gbRun.live && !gbRun.ended && g ? Math.max(0, GB_SHIFT - g.time) : 0; },
  isLive() { return !!gbRun && gbRun.live && !gbRun.ended; },
  // Their clock digits (their header centre, x 300 y 27, 32 units) on the page, and the switch that leaves them out of
  // their drawing while the GameBull 10..1 is drawn over them.
  clock() {
    const r = gbStageEl.getBoundingClientRect(); if (!r.width) return null;
    const k = r.width / W;
    return { left: r.left + 246 * k, top: r.top + 6 * k, width: 108 * k, height: 42 * k, cx: r.left + 300 * k, cy: r.top + 27 * k, fontPx: 32 * k };
  },
  hideClock(hide) { if (gbHideClock !== !!hide) { gbHideClock = !!hide; if (g) draw(); } },
  // Free spots, page pixels: their whole stage; their header row; their ♪; where their Ⅱ is (hidden in a GameBull run:
  // the EN | JP switch goes there); the strip between their header numbers and their order cards (y 44..65).
  spots() {
    const r = gbStageEl.getBoundingClientRect(); if (!r.width) return null;
    return { game: gbRect(r), header: gbStageRect(76, 0, 448, 54), mute: gbRect($('sound').getBoundingClientRect()),
      langSpot: gbRect($('pause').getBoundingClientRect()), strip: gbStageRect(150, 44, 300, 21) };
  },
  muted() { return gbMuted; },
  setMuted(v) {
    gbMuted = !!v; gbSaveMute();
    if (gbRun && gbRun.live && !gbRun.ended && !gbRun.silent) gbApplySound();
  },
  // The tenant's background: in their scene's place (the restaurant view above their counter) and behind their stage.
  setPartnerBackground(url) {
    const im = new Image(); // no crossOrigin (trap 27): only drawn, never read
    im.onload = () => { gbPartner = im; gbSidesScene = ''; gbSidesArt(); draw(); gbLog('Tenant background in their scene\'s place and behind their stage: ' + url); };
    im.onerror = () => gbLog('Tenant background did not load: ' + url);
    im.src = url;
  },
  // Localhost autoplay (gamebull/ui/DevAuto.tsx, every frame): the bot of their own tests, through their kitchen methods.
  autoStep() { if (gbRun && gbRun.live && !gbRun.locked && g && g.active && (!guide || guide.finished)) gbBotStep(g); },
};
window.dispatchEvent(new Event('yhclient-ready'));

/* ── localhost build only: test handles (Stage Mode). auto() plays with their own kitchen methods (the bot of their own
 * tests/yakitori-stages.test.cjs); speed > 1 runs extra 0.25 s steps of their kitchen per frame. ── */
if (gbEnv.dev) {
  let autoSpeed = 0, autoSkip = new Set();
  const tick = () => {
    if (autoSpeed && g && g.active && (gbMode === 'stage' ? g.stage : gbRun && gbRun.live && !gbRun.locked) && (!guide || guide.finished)) {
      gbBotStep(g, autoSkip);
      for (let n = 1; n < autoSpeed && g.active; n++) { g.update(0.25); if (g.active) gbBotStep(g, autoSkip); }
      // Their frame() shows their result only when ITS update ends the stage; an extra step here ended it instead.
      if (g.done) showResult();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.YHDev = {
    // speed: extra kitchen steps per frame; skip: how many guests (from the first) are left unserved (skip 99 = fail)
    auto(speed = 1, skip = 0) { autoSpeed = speed; autoSkip = new Set(Array.from({ length: skip }, (_, i) => i)); },
    info() {
      return {
        mode: gbMode, stage: currentStage && currentStage.id, guide: !!(guide && !guide.finished), pendingStage: !!pendingStage,
        g: g && { stage: g.stage && g.stage.id, time: +g.time.toFixed(2), served: g.served, lost: g.lost, done: g.done, paused: g.paused, score: g.score, fresh: g.freshServed },
        progress: { stars: Object.keys(progress.stars).length, unlocked: HanaStages.unlocked(progress), tutorial: progress.tutorial },
        attempt: gbAttempt && { id: gbAttempt.attemptId, stage: gbAttempt.stage, kind: gbAttempt.kind, left: gbApi.remainingMs(gbAttempt.attemptId) },
        clear: gbClear && { state: gbClear.state, line: gbClear.line }, busy: gbBusy, layer: gbLayer.hidden ? null : gbLayer.innerText,
        band: gbBandNow, modal: $('modal').innerText.replace(/\s+/g, ' ').slice(0, 300), lives: gbApi.context ? gbApi.lives : null,
        sound: audio.enabled, ctx: audio.ctx ? audio.ctx.state : null, music: !!audio.music, musicOn: audio.musicPlaying,
        run: gbRun && { seconds: gbRun.seconds, target: gbRun.target, live: gbRun.live, locked: gbRun.locked, ended: gbRun.ended, guide: gbRun.guide, rows: gbRun.track && gbRun.track.rows },
        last: gbLast, muted: gbMuted, hideClock: gbHideClock, pauseHidden: $('pause').style.visibility === 'hidden'
      };
    },
    dialogButtons: () => [...gbLayer.querySelectorAll('button')].map((b) => b.textContent),
    fit: gbFit
  };
}

panel('<h1>開店準備中…</h1>');Promise.all([...HanaScenes.scenes.map(s=>load(s.src).then(im=>{sceneImages[s.id]=im;})),load('assets/hana-interior.png').then(im=>bg=im),load('assets/food.png').then(im=>food=im),load('assets/liver.png').then(im=>liver=im),load('assets/hearts.png').then(im=>hearts=im),load('assets/ume.png').then(im=>ume=im),load('assets/servers-four.png').then(im=>servers=im),load('assets/hana-lantern.png').then(im=>lantern=im),load('assets/drinks.png').then(im=>drinks=im),load('assets/highball.png').then(im=>highball=im),...Array.from({length:6},(_,i)=>Promise.all(['normal','worried','angry','happy'].map(m=>load('assets/customer'+i+'-'+m+'.webp').then(im=>{faces[i]??={};faces[i][m]=im;}))))]).then(()=>{home();requestAnimationFrame(frame);}).catch(()=>panel('<h1>読み込みできませんでした</h1><p>ページを再読み込みしてください。</p>'));})();
