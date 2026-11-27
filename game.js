(()=>{'use strict';const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d'),W=600,H=1066;const audio=new KitchenAudio();const grillSound=new GrillSizzle(audio);audio.enabled=false;let difficulty='normal';let storage;try{storage=localStorage;}catch{}let progress=HanaStages.readProgress(storage),currentStage=null,pendingStage=null,mapChapter=Math.floor((HanaStages.unlocked(progress)-1)/10),storageWarning=false;let guide=null,guideStep=null;let g=null,bg,food,liver,hearts,ume,servers,drinks,lantern,highball,last=0,faces=[],sceneImages={};const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,names=['もも','ねぎま','つくね','ハツ','レバー','ししとう'];function fit(){const stage=$('stage'),vv=window.visualViewport,safe=getComputedStyle(document.documentElement),edge=n=>parseFloat(safe.getPropertyValue('--safe-'+n))||0,left=edge('left'),right=edge('right'),top=edge('top'),bottom=edge('bottom'),width=(vv?.width||innerWidth)-left-right,height=(vv?.height||innerHeight)-top-bottom,scale=Math.min(width/W,height/H);stage.style.left=((vv?.offsetLeft||0)+left+width/2)+'px';stage.style.top=((vv?.offsetTop||0)+top+height/2)+'px';stage.style.transform=`translate(-50%,-50%) scale(${scale})`;stage.style.setProperty('--panel-font',Math.max(22,14/scale)+'px');const density=Math.min(3,Math.max(1,(devicePixelRatio||1)*scale));canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);if(bg)draw();}addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);fit();
function text(t,x,y,n=20,color='#fff3d7',width=2*Math.min(x,W-x)){return HanaText.drawText(ctx,t,x,y,{width,height:n*1.3,size:n,minSize:14,color});}function box(x,y,w,h,r,color,border){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();if(border){ctx.lineWidth=1.5;ctx.strokeStyle=border;ctx.stroke();}}// Tight per-item bounds keep neighboring atlas cells out and preserve the full silhouette.
const seatColors=['#f3c878','#85d4cf','#e9aaa0'];
function outline(x,y,w,h,r,color,selected){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=selected?4:1.5;ctx.shadowColor=selected?color:'transparent';ctx.shadowBlur=selected?12:0;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.stroke();ctx.restore();}
const itemBounds={12:[.025,.758,.238,.235],13:[.292,.758,.164,.232],14:[.482,.753,.225,.233],15:[.724,.779,.243,.207]};
function sprite(i,x,y,w,h=w){if(!food)return;const r=itemBounds[i];if(r){const [sx,sy,sw,sh]=r.map((v,j)=>v*(j%2?food.height:food.width)),scale=Math.min(w/sw,h/sh);ctx.drawImage(food,sx,sy,sw,sh,x-sw*scale/2,y-sh*scale/2,sw*scale,sh*scale);return;}const sw=food.width/4,sh=food.height/4;ctx.drawImage(food,i%4*sw,Math.floor(i/4)*sh,sw,sh,x-w/2,y-h/2,w,h);}function drinkSprite(i,x,y,w,h=w){if(i===3&&highball){ctx.drawImage(highball,highball.width*.25,0,highball.width*.5,highball.height,x-w*.31,y-h/2,w*.62,h);return;}if(!drinks)return;const sw=drinks.width/3;ctx.drawImage(drinks,i*sw,0,sw,drinks.height,x-w/2,y-h/2,w,h);}function skewer(p,x,y,w,h){ctx.save();if(p.state==='burnt')ctx.filter='brightness(.23) saturate(.3)';if(p.state==='stale')ctx.filter='saturate(.15) brightness(.65)';const row=p.state==='raw'?0:p.flavor==='tare'?2:1;if((p.kind===4&&liver)||(p.kind===3&&hearts)){const im=p.kind===4?liver:hearts,sw=im.width/3;ctx.drawImage(im,(row+.23)*sw,0,sw*.54,im.height,x-w/2,y-h/2,w,h);}else if(food){const sw=food.width/4,sh=food.height/4;ctx.drawImage(food,((p.kind===5?3:p.kind)+.19)*sw,row*sh,sw*.64,sh,x-w/2,y-h/2,w,h);}ctx.restore();}function freshness(p,x,y,w){const left=Math.max(0,Math.ceil(26-p.elapsed));meter(x-w/2,y,w,left/20,left>8?'#96b46b':'#dc714b');text(p.state==='stale'?'廃棄':left+'秒',x,y+18,21,p.state==='stale'?'#ffc09c':'#fff3d7',w-12);}function meter(x,y,w,f,color){box(x,y,w,9,4,'#231c1b');box(x+1,y+1,Math.max(1,(w-2)*Math.min(1,Math.max(0,f))),7,3,color);}function sound(){if(g?.sound){audio.play(g.sound);g.sound=null;}}function action(fn,name){if(g?.active){if(guide&&!guide.finished&&!guide.allows(name))return;audio.unlock();fn();sound();syncGuide();draw();}}function hit(x,y,w,h,name,fn){const el=document.createElement('button');el.className='hit';el.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;el.setAttribute('aria-label',name);el.onclick=()=>action(fn,name);$('hits').append(el);}
function draw(){ctx.clearRect(0,0,W,H);if(bg)ctx.drawImage(bg,0,0,W,H);drawAtmosphere();if(!g)return;if(!guide||guide.finished)text(currentStage?'STAGE '+currentStage.id+' · '+currentStage.name:['名物レバーでお出迎え','2本注文のお客様も登場','2本そろえておもてなし','最後まで、焼きたてを'][g.phase],300,450,22,'#fff3d7',548);text(g.score.toLocaleString(),158,27,32,'#fff3d7',148);const t=Math.ceil(180-g.time);text(pendingStage?'練習':g.stage?g.served+'/'+g.stage.goal+'組':Math.floor(t/60)+':'+String(t%60).padStart(2,'0'),300,27,g.stage?27:32,'#fff3d7',108);text('×'+g.combo,448,27,28,'#e7c57d',110);
for(let i=0;i<3;i++){const c=g.customers[i],x=114+i*184;if(!c)continue;ctx.save();if(c.departing){ctx.globalAlpha=reduced?1:Math.min(1,(c.departAt-g.time)/.35);box(x-87,196,174,59,15,'#fff7e7','#b49a6e');HanaText.drawText(ctx,({'レバー、最高！':'レバー、\n最高！','焼きたて嬉しい！':'焼きたて\n嬉しい！','梅サワーもいいね！':'梅サワーも\nいいね！'}[c.thanks]||c.thanks||'ありがとう！'),x,225.5,{width:146,height:51,size:21,minSize:20,maxLines:2,color:'#714936'});}else{box(x-87,66,174,164,17,'#fff9edee','#b7a07e');outline(x-87,66,174,164,17,seatColors[i],g.focus===i);if(g.focus===i){ctx.fillStyle=seatColors[i];ctx.beginPath();ctx.moveTo(x-8,235);ctx.lineTo(x+8,235);ctx.lineTo(x,245);ctx.fill();}skewer({kind:c.kind,state:'ready',flavor:c.flavor},x-39,139,72,122);drinkSprite(c.drink,x+43,113,72,76);sprite(c.flavor==='tare'?14:15,x+43,174,63,42);text(c.flavor==='tare'?'タレ':'塩',x+43,201,21,'#6b4d32',65);text(names[c.kind],x-39,82,22,'#6b4d32',90);if(c.count>1)text('あと'+(c.count-c.received)+'本',x-39,201,21,'#983c22',90);meter(x-75,216,150,c.left/c.max,c.left/c.max>.5?'#87aa67':c.left/c.max>.25?'#d7ad54':'#c46045');}
const mood=c.departing?'happy':c.left/c.max>.6?'normal':c.left/c.max>.3?'worried':'angry',im=faces[c.id%6]?.[mood];if(im){const ch=im.height*.64,h=108,w=im.width/ch*h,bounce=c.departing&&!reduced?Math.sin(Math.min(1,(g.time-c.departAt+1.6)/.6)*Math.PI)*5:0;const impatient=!reduced&&mood==='angry'?Math.sin(g.time*27)*3:0;ctx.drawImage(im,0,0,im.width,ch,x-w/2+impatient,365-h-bounce,w,h);}const tx=132+i*171;if(!c.departing){const selected=g.focus===i;if(selected)box(tx-72,375,144,49,9,seatColors[i]+'38');outline(tx-72,375,144,49,9,seatColors[i],selected);if(selected){ctx.fillStyle=seatColors[i];ctx.beginPath();ctx.moveTo(tx-8,367);ctx.lineTo(tx+8,367);ctx.lineTo(tx,375);ctx.fill();}}if(c.received)skewer({kind:c.kind,state:'ready',flavor:c.flavor},tx-27,398,49,55);if(c.cup)drinkSprite(c.drink,tx+35,397,39,50);ctx.restore();}
for(let i=0;i<4;i++){const x=80+i*146,p=g.grill[i];if(!reduced){const glow=ctx.createRadialGradient(x,613,4,x,613,70);glow.addColorStop(0,`rgba(255,90,10,${.13+.04*Math.sin(g.time*3+i)})`);glow.addColorStop(1,'#ff590000');ctx.fillStyle=glow;ctx.fillRect(x-66,540,132,120);}if(p){skewer(p,x,563,91,164);meter(x-52,658,104,p.state==='raw'?p.elapsed/6:1-(p.elapsed-6)/20,p.state==='ready'?'#97b96c':'#d29c4d');if(p.state==='ready'){text(Math.max(0,Math.ceil(26-p.elapsed))+'秒',x,683,22,'#fff3d7',104);ctx.save();ctx.fillStyle='#e6efcf';ctx.beginPath();ctx.arc(x+47,495,10,0,7);ctx.fill();text('✓',x+47,495,15,'#41623f',18);ctx.restore();}if(p.state!=='raw'&&!reduced){for(let n=0;n<4;n++){const a=(g.time*.4+n/4)%1;ctx.save();ctx.globalAlpha=(1-a)*(p.state==='burnt'?.65:.24);ctx.fillStyle=p.state==='burnt'?'#3e3936':'#ffedd2';ctx.beginPath();ctx.ellipse(x+Math.sin(a*7+n)*18,535-a*70,5+a*13,9+a*20,0,0,7);ctx.fill();ctx.restore();}}}}
// Separate finishing counter, ingredient bins, and full-width server bank.
box(0,700,600,222,0,HanaScenes.forStage(currentStage,mapChapter).counter);for(let y=706;y<918;y+=15){ctx.strokeStyle='#bd855029';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(600,y+3);ctx.stroke();}
for(let i=0;i<3;i++){const x=58+i*112,p=g.plates[i];ctx.save();if(g.selected===i){ctx.shadowColor='#ffce72';ctx.shadowBlur=12;}box(x-50,720,100,70,10,'#262622','#a58d66');ctx.restore();if(bg)ctx.drawImage(bg,bg.width*.025,bg.height*.675,bg.width*.28,bg.height*.083,x-50,720,100,70);if(p){ctx.save();ctx.translate(x,754);ctx.rotate(Math.PI/2);skewer(p,0,0,45,88);ctx.restore();if(p.flavor)sprite(p.flavor==='tare'?14:15,x+34,776,23,20);freshness(p,x,795,96);}}
[14,15].forEach((id,i)=>{const x=382+i*86;box(x-42,717,84,110,10,'#3d2b20','#a58a65');sprite(id,x,755,74,64);text(i?'塩':'タレ',x,808,22,'#fff3d7',70);});box(512,717,84,110,10,'#422c27','#ad8771');ctx.save();ctx.strokeStyle='#f5dfba';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(536,744);ctx.lineTo(572,744);ctx.moveTo(545,738);ctx.lineTo(563,738);ctx.moveTo(540,750);ctx.lineTo(542,780);ctx.lineTo(566,780);ctx.lineTo(568,750);ctx.moveTo(550,753);ctx.lineTo(550,773);ctx.moveTo(558,753);ctx.lineTo(558,773);ctx.stroke();ctx.restore();text('廃棄',554,808,22,'#fff3d7',70);
for(let i=0;i<6;i++){const kind=[4,0,1,2,3,5][i],x=50+i*100,metal=ctx.createLinearGradient(x-55,836,x+55,920);metal.addColorStop(0,'#e3d5c4');metal.addColorStop(.2,'#796454');metal.addColorStop(1,'#b8a18b');box(x-47,837,94,82,8,metal,'#dfcbb3');box(x-41,842,82,63,5,'#514138');for(const offset of [-17,17])skewer({kind,state:'raw'},x+offset,869,28,56);box(x-43,899,86,23,4,'#493426');text(names[kind],x,911,20,'#fff7e1',78);}
box(0,922,600,144,0,'#392319');if(servers)ctx.drawImage(servers,0,922,600,144);
for(let i=0;i<4;i++){const x=111+i*126,cup=g.cups[i],fill=cup?1-cup.left/2:0;const liquid=['#efad31','#8e461b','#dca66c','#f2d688'][i];
box(x-58,931,116,35,6,'#38251df5','#b09b70');text(['ビール','ウーロン茶','梅酒サワー','ハイボール'][i],x,949,20,'#fff4d6',104);
// Glass remains visible throughout the pour, with a moving liquid surface.
ctx.save();ctx.strokeStyle='#edf5f5b0';ctx.lineWidth=1.5;ctx.fillStyle='#e7f6ff15';ctx.beginPath();ctx.moveTo(x-16,1004);ctx.lineTo(x-12,1051);ctx.quadraticCurveTo(x,1055,x+12,1051);ctx.lineTo(x+16,1004);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(x,1004,16,3,0,0,7);ctx.stroke();if(i===0){ctx.beginPath();ctx.roundRect(x+15,1015,10,22,4);ctx.stroke();}
if(cup){ctx.save();ctx.beginPath();ctx.rect(x-32,1057-56*fill,64,56*fill);ctx.clip();drinkSprite(i,x,1028,60,57);ctx.restore();if(cup.left>0){ctx.strokeStyle=liquid;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,999);ctx.lineTo(x+Math.sin(g.time*43)*1.3,1051-40*fill);ctx.stroke();ctx.fillStyle=i===0?'#fff0ca':'#fff1d27a';ctx.beginPath();ctx.ellipse(x,1051-40*fill,11,2.5,0,0,7);ctx.fill();}else{ctx.shadowColor='#ffd889';ctx.shadowBlur=9;ctx.strokeStyle='#f7d38c88';ctx.beginPath();ctx.ellipse(x,1054,27,4,0,0,7);ctx.stroke();}}ctx.restore();}
if((!guide||guide.finished)&&g.message&&g.time<g.messageUntil){box(22,427,556,39,9,'#faf0dbf2','#a17c53');text(g.message,300,447,22,'#6f3d2d',528);}}
for(let i=0;i<3;i++){hit(27+i*184,66,174,299,'お客様 '+(i+1)+' の注文',()=>g.choose(i));hit(57+i*171,372,150,61,'提供トレー '+(i+1),()=>g.serve(i));hit(8+i*112,717,100,110,'仕上げ皿 '+(i+1),()=>g.plate(i));}for(let i=0;i<4;i++){hit(15+i*146,470,130,207,'焼き台 '+(i+1)+' 取り出す・焦げを廃棄',()=>g.take(i));};for(let i=0;i<6;i++){const kind=[4,0,1,2,3,5][i];hit(i*100,834,100,87,names[kind]+'を焼く',()=>g.stock(kind));}for(let i=0;i<4;i++)hit(47+i*126,924,125,138,['ビール','ウーロン茶','梅酒サワー','ハイボール'][i]+'を注ぐ・提供',()=>g.drink(i));hit(340,717,84,110,'タレで仕上げる',()=>g.season('tare'));hit(426,717,84,110,'塩で仕上げる',()=>g.season('salt'));hit(512,717,84,110,'選んだ皿の焼き鳥を廃棄',()=>g.discard());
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
 * Stage Mode (gb/yh-host.js = the API):
 *  - their 「この営業をはじめる」 (and 「もう一度挑戦」 / やり直す) go through their startStage(), which waits here for
 *    POST /play/plays (1 Life for the next stage; a stage already cleared is free or refused, as the admin set it);
 *  - their result screen reports a clear (1 star or more, their own rule) with POST /play/stage-clears;
 *  - which stage their title offers is the server's (highestCleared + 1), not this browser's save.
 * Display: their own fit() keeps scaling their 600x1066 stage to the window. GameBull adds a blurred copy of their
 * current scene behind it (no dark bars), and in the GameBull app's expanded view their stage starts below the app's
 * Done / collapse buttons, which would otherwise cover their ♪ and Ⅱ buttons. No scroll, no zoom.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────── */
const gbApi = window.YHGB;
const gbEnv = window.YH_GB || {};
const gbLog = (...a) => console.log('[YH-GB]', ...a);
const gbStageEl = $('stage');
const GB_TOTAL = HanaStages.stages.length; // 300 (checked at build time)

/* ── GameBull's styles, after theirs; sizes are their stage units (600 wide), so everything scales with their stage ── */
{
  const css = document.createElement('style');
  css.id = 'yhgb-style';
  css.textContent = `
html,body{position:fixed;inset:0;overscroll-behavior:none;touch-action:none;-webkit-touch-callout:none}
body{-webkit-user-select:none;user-select:none}
.panel{touch-action:pan-y}
#yhgb-sides{position:fixed;inset:-24px;background:#141719 center/cover no-repeat;pointer-events:none}
#yhgb-layer{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:24px;background:#21150ccc;touch-action:none;
  font-family:'Yu Gothic',Meiryo,sans-serif}
#yhgb-layer[hidden]{display:none}
#yhgb-layer.yhgb-wait{background:transparent}
#yhgb-layer.yhgb-wait.yhgb-dim{background:#21150c88}
.yhgb-wait-text{padding:14px 26px;border-radius:14px;background:#2b1e20e6;border:1.5px solid #d4b778;color:#fff1d9;font-weight:700;font-size:var(--panel-font)}
.yhgb-panel{width:100%;max-width:540px;max-height:100%;overflow:hidden;padding:28px 26px;background:linear-gradient(135deg,#fff8e9,#e9dbc0);border:2px solid #a57b48;
  border-radius:16px;text-align:center;color:#4c3a2c;box-shadow:0 12px 50px #0008}
.yhgb-panel h2{margin:4px 0 14px;font:36px/1.3 'Yu Mincho',serif;color:#553021}
.yhgb-panel p{margin:0 0 12px;font-size:var(--panel-font);line-height:1.65;white-space:pre-line;overflow-wrap:anywhere}
.yhgb-panel img{display:block;max-width:100%;max-height:220px;margin:10px auto;border-radius:10px}
.yhgb-panel button{display:block;width:100%;margin:14px 0 0;min-height:76px;padding:12px;border-radius:9px;border:1px solid #b5a180;background:transparent;color:#35465a;
  font:bold max(24px,var(--panel-font))/1.4 'Yu Gothic',Meiryo,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.yhgb-panel button.yhgb-primary{background:#624535;color:#fff4de}
.panel .yhgb-line{margin:10px 0 0;font-size:calc(var(--panel-font) - 2px);line-height:1.5;font-weight:700;color:#7d5a3c;overflow-wrap:anywhere}
.panel .yhgb-line.yhgb-warn{color:#a43321}
.panel.result-board .yhgb-line{margin:2px 0 0;color:#55301c;overflow:hidden;line-height:1.4}
.panel #open-stage{position:relative}
.yhgb-badge{position:absolute;right:12px;top:0;transform:translateY(-58%);padding:1px 12px;border-radius:14px;background:#2b1e20;border:1.5px solid #d4b778;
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

/* ── behind their stage: their current scene, blurred (baked by bake_art.py, no CSS blur), instead of dark bars ── */
const gbSides = document.createElement('div');
gbSides.id = 'yhgb-sides';
document.body.insertBefore(gbSides, document.body.firstChild);
let gbSidesScene = '';
function gbSidesArt() {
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

/* ── GameBull messages: a layer inside their stage, in the look of their panels ── */
const gbLayer = document.createElement('div');
gbLayer.id = 'yhgb-layer';
gbLayer.hidden = true;
gbStageEl.appendChild(gbLayer);
const gbPara = (t) => { const p = document.createElement('p'); p.textContent = t; return p; };
function gbDialog(nodes, buttons) {
  const panelEl = document.createElement('div');
  panelEl.className = 'yhgb-panel';
  panelEl.append(...nodes);
  for (const b of buttons) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = b.label;
    if (b.primary) el.className = 'yhgb-primary';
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
  gbLayer.className = 'yhgb-wait';
  gbLayer.replaceChildren();
  gbLayer.hidden = false;
  clearTimeout(gbBusyTimer);
  gbBusyTimer = setTimeout(() => {
    if (!gbLayer.classList.contains('yhgb-wait')) return;
    const t = document.createElement('div');
    t.className = 'yhgb-wait-text';
    t.textContent = 'GameBullに接続しています…';
    gbLayer.classList.add('yhgb-dim');
    gbLayer.replaceChildren(t);
  }, 400);
}
function gbBusyOff() {
  gbBusy = false;
  clearTimeout(gbBusyTimer);
  if (gbLayer.classList.contains('yhgb-wait')) { gbLayer.hidden = true; gbLayer.className = ''; gbLayer.replaceChildren(); }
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
  if (!el) { el = document.createElement('p'); el.id = id; el.className = 'yhgb-line'; parent.appendChild(el); }
  return el;
}
const gbFmt = (ms) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const gbLivesText = () => (gbApi.context ? 'ライフ ' + gbApi.lives : '');

/* ── progress: the server's. Their title offers highestCleared + 1; their stars stay as this browser saved them ── */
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
  if (gbInternalStart) return gbTheirStart(stage, skipGuide);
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
restart = function () { gbLeave('やり直す'); return gbTheirRestart(); };

let gbImagesReady = () => {};
const gbTheirHome = home;
home = function () {
  gbLeave('タイトルへ');
  gbSync();
  gbTheirHome();
  gbDecorateHome();
  gbImagesReady(); // their first home() comes when their pictures are loaded
};
function gbDecorateHome() {
  const p = document.querySelector('#modal .panel.linear-home');
  if (p && gbApi.context) gbLine(p, 'yhgb-home-line').textContent = gbLivesText();
}

const gbTheirBrief = stageBrief;
stageBrief = function (id) {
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
  badge.className = 'yhgb-badge';
  badge.textContent = t;
  b.appendChild(badge);
}

const gbTheirPause = pause;
pause = function () {
  const was = !!(g && g.paused);
  gbTheirPause();
  if (g && g.paused && !was) gbDecoratePause();
};
$('pause').onclick = pause;  // their button kept the original function
function gbDecoratePause() {
  const p = document.querySelector('#modal .panel');
  if (!p || !gbAttempt) return;
  gbLine(p, 'yhgb-pause-line').textContent = gbAttempt.kind === 'FREE_REPLAY' ? 'やり直す・タイトルへを選ぶと、この挑戦は終わります。'
    : 'やり直す・タイトルへを選ぶと、この挑戦は終わります。次の開始でライフを1つ使います（残りライフ ' + gbApi.lives + '）。';
  gbPauseTime();
}
// Their pause stops their kitchen, not GameBull's clock: the server measures an attempt from start to clear (Kurozumi QA).
function gbPauseTime() {
  const p = document.querySelector('#modal .panel');
  if (!p || !gbAttempt || !p.querySelector('#yhgb-pause-line')) return;
  const left = gbApi.remainingMs(gbAttempt.attemptId);
  const el = gbLine(p, 'yhgb-pause-time');
  el.hidden = left > 600000;
  el.classList.toggle('yhgb-warn', left <= 60000);
  el.textContent = 'GameBullの制限時間は一時停止中も進みます（残り ' + gbFmt(left) + '）';
}

const gbTheirResult = showResult;
showResult = function () {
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
function gbResultLine() {
  const p = document.querySelector('#modal .panel.result-board');
  if (!p) return;
  const el = gbLine(p, 'yhgb-result-line');
  el.textContent = gbClear ? gbClear.line : 'もう一度挑戦でライフを1つ使います（残り ' + gbApi.lives + '）';
  el.classList.toggle('yhgb-warn', !!gbClear && (gbClear.state === 'failed' || gbClear.state === 'late'));
  el.style.whiteSpace = 'nowrap';
  el.hidden = false;
  for (let s = 21; s >= 14; s--) { el.style.fontSize = s + 'px'; if (el.scrollWidth <= el.clientWidth) break; }
  // Their clipboard's paper ends 55 units above the board's bottom (their wooden frame below). Their stage 300 board adds
  // 「全300ステージを制覇！」 and leaves no room: the line is left out there (the reward message says it was recorded).
  if (el.offsetTop + el.offsetHeight > p.clientHeight - GB_PAPER_BOTTOM) el.hidden = true;
}
const GB_PAPER_BOTTOM = 55;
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

/* ── their canvas: their drawing, then GameBull's time line (only in the last 10 minutes of an attempt) ── */
const gbTheirDraw = draw;
draw = function () {
  gbTheirDraw();
  gbSidesArt();
  if (!g || !gbAttempt || g.done) return;
  const left = gbApi.remainingMs(gbAttempt.attemptId);
  if (left > 600000) return;
  // Between their header row (its numbers end at about y 43) and their order cards (from y 66), in their HUD colours.
  box(236, 44, 128, 21, 10, '#2b1e20e8', '#d4b778');
  text('残り ' + gbFmt(left), 300, 55, 15, left <= 60000 ? '#ff9a8f' : '#fff3d7', 120);
};

/* ── sound: their default is OFF and their ♪ button is the only switch (kept as delivered). Their kitchen unlocks
 * audio on every tap; iPhone also needs the audio session set to playback (trap W2). ── */
document.addEventListener('pointerdown', () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* n/a */ } }, { capture: true, once: true });

/* ── start-up: GameBull's progress and their pictures behind the loading page; a launch that cannot play says so ── */
{
  const toLoader = (p) => { try { if (window.parent.gbLoaderProgress) window.parent.gbLoaderProgress(p); } catch { /* not in our frame */ } };
  let signalled = false, imagesReady = false, extraReady = false, contextDone = false, total = 0, loaded = 0;
  const done = () => {
    if (signalled) return;
    signalled = true;
    toLoader(1);
    try { if (window.parent.gbLoaderDone) window.parent.gbLoaderDone(); } catch { /* not in our frame */ }
  };
  const maybeDone = () => { if (imagesReady && extraReady && contextDone) done(); };
  setTimeout(done, 20000); // never keep the loading page up on an answer that will not come
  toLoader(0.02);
  // Their own picture loader, counted for the loading bar (their Promise.all still gets their promise).
  const gbTheirLoad = load;
  load = function (src) {
    total++;
    const p = gbTheirLoad(src);
    p.then(() => { loaded++; toLoader(0.05 + 0.9 * loaded / total); }, () => { loaded++; gbLog('Picture not loaded: ' + src); done(); });
    return p;
  };
  // Their result board's clipboard is a CSS background (2.5 MB): loaded now, so their first result is not blank.
  load('assets/result-clipboard.png').catch(() => {}).finally(() => { extraReady = true; maybeDone(); });
  gbImagesReady = () => { if (!imagesReady) { imagesReady = true; maybeDone(); } };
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
}

/* ── localhost build only: test handles. auto() plays with their own kitchen methods (the bot of their own
 * tests/yakitori-stages.test.cjs); speed > 1 runs extra 0.25 s steps of their kitchen per frame. ── */
if (gbEnv.dev) {
  let autoSpeed = 0, autoSkip = new Set();
  const botStep = (k) => {
    const pending = k.customers.map((c, i) => ({ c, i })).filter(({ c }) => c && !c.departing && !autoSkip.has(c.id));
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
  };
  const tick = () => {
    if (autoSpeed && g && g.active && g.stage && (!guide || guide.finished)) {
      botStep(g);
      for (let n = 1; n < autoSpeed && g.active; n++) { g.update(0.25); if (g.active) botStep(g); }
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
        stage: currentStage && currentStage.id, guide: !!(guide && !guide.finished), pendingStage: !!pendingStage,
        g: g && { stage: g.stage && g.stage.id, time: +g.time.toFixed(2), served: g.served, lost: g.lost, done: g.done, paused: g.paused, score: g.score, fresh: g.freshServed },
        progress: { stars: Object.keys(progress.stars).length, unlocked: HanaStages.unlocked(progress), tutorial: progress.tutorial },
        attempt: gbAttempt && { id: gbAttempt.attemptId, stage: gbAttempt.stage, kind: gbAttempt.kind, left: gbApi.remainingMs(gbAttempt.attemptId) },
        clear: gbClear && { state: gbClear.state, line: gbClear.line }, busy: gbBusy, layer: gbLayer.hidden ? null : gbLayer.innerText,
        band: gbBandNow, modal: $('modal').innerText.replace(/\s+/g, ' ').slice(0, 300), lives: gbApi.context ? gbApi.lives : null,
        sound: audio.enabled, ctx: audio.ctx ? audio.ctx.state : null, music: !!audio.music, musicOn: audio.musicPlaying
      };
    },
    dialogButtons: () => [...gbLayer.querySelectorAll('button')].map((b) => b.textContent),
    fit: gbFit
  };
}

panel('<h1>開店準備中…</h1>');Promise.all([...HanaScenes.scenes.map(s=>load(s.src).then(im=>{sceneImages[s.id]=im;})),load('assets/hana-interior.png').then(im=>bg=im),load('assets/food.png').then(im=>food=im),load('assets/liver.png').then(im=>liver=im),load('assets/hearts.png').then(im=>hearts=im),load('assets/ume.png').then(im=>ume=im),load('assets/servers-four.png').then(im=>servers=im),load('assets/hana-lantern.png').then(im=>lantern=im),load('assets/drinks.png').then(im=>drinks=im),load('assets/highball.png').then(im=>highball=im),...Array.from({length:6},(_,i)=>Promise.all(['normal','worried','angry','happy'].map(m=>load('assets/customer'+i+'-'+m+'.webp').then(im=>{faces[i]??={};faces[i][m]=im;}))))]).then(()=>{home();requestAnimationFrame(frame);}).catch(()=>panel('<h1>読み込みできませんでした</h1><p>ページを再読み込みしてください。</p>'));})();
