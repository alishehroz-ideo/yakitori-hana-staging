(function(root){
'use strict';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const star=(filled)=>'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5 40 23 60 25 45 39 49 59 32 49 15 59 19 39 4 25 24 23Z" fill="'+(filled?'#d49a32':'#fff2cf')+'" stroke="#a96b20" stroke-width="3"/></svg>';
const retryIcon='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M39 15A17 17 0 1 0 40 31M39 5v12H27" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const beerIcon='<svg viewBox="0 0 54 60" aria-hidden="true"><defs><linearGradient id="beer-gold" x2="0" y2="1"><stop stop-color="#ffcc45"/><stop offset="1" stop-color="#d8790c"/></linearGradient></defs><path d="M38 20h7q7 0 7 8v10q0 8-14 8" fill="none" stroke="#b68b4d" stroke-width="4"/><path d="M6 17h33v36q-16 7-33 0Z" fill="url(#beer-gold)" stroke="#a37838" stroke-width="2"/><path d="M10 25v22m21-22v22" stroke="#fff5be" stroke-width="3" opacity=".8"/><path d="M5 20Q-1 11 7 8Q7 0 16 4Q23-2 29 5Q42 1 42 13Q44 24 35 23Q28 28 23 21Q15 27 11 21Z" fill="#fff8e1" stroke="#d7b688" stroke-width="1.5"/></svg>';
function render(s,g,stars,warning=false,total=300){
 const clear=stars>0,next=clear&&s.id<total;
 const hint=stars===3?'みなさん大満足。<br>見事なおもてなし！':stars===2?'全員に提供できました！<br>次は焼きたてを増やそう。':clear?'次は全員に提供して、<br>星を増やそう。':'お酒を先に出すと<br>待ち時間が5秒回復。';
 const totalSkewers=s.orders.reduce((sum,o)=>sum+o.count,0);
 const rows=[['提供',g.served+' / '+s.total+'組'],['お帰り',g.lost+'人'],['焼きたて',g.freshServed+' / '+totalSkewers+'本'],['特別ボーナス','＋'+g.stageBonus.toLocaleString()+'点'],['接客時間',Math.round(g.time)+'秒']];
 return '<header class="result-heading"><small>STAGE '+s.id+'　'+escape(s.name)+'</small><h1>'+(clear?'暖簾を、次へ。':'もう一度、焼こう。')+'</h1></header><div class="result-stars" role="img" aria-label="星'+stars+'">'+[0,1,2].map(i=>star(i<stars)).join('')+'</div><p class="result-status">'+(clear?'営業クリア！':'クリアまで、あと'+Math.max(0,s.goal-g.served)+'組。')+'</p><div class="result-score"><strong>'+g.score.toLocaleString()+'</strong><span>点</span></div><dl class="result-details">'+rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl><aside class="result-hint">'+(clear?'<span class="result-stamp" aria-hidden="true">花丸</span>':beerIcon)+'<p>'+hint+'</p></aside>'+(warning?'<p class="save-warning">進み具合を保存できませんでした。</p>':'')+(clear&&!next?'<p class="result-complete">全300ステージを制覇！</p>':'')+'<button id="'+(next?'next-stage':'again')+'" class="result-primary">'+(next?'':retryIcon)+'<span>'+(next?'次の営業へ · '+(s.id+1):'もう一度挑戦')+'</span></button>'+'<button id="home" class="result-home">タイトルへ</button>';
}
const api={render};if(typeof module!=='undefined')module.exports=api;else root.HanaResult=api;
})(typeof window==='undefined'?globalThis:window);
