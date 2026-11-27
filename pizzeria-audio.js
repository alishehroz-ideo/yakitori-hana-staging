/* Small, locally synthesized kitchen effects. No external audio requests. */
(function(root){
class KitchenAudio {
 constructor(){this.ctx=null;this.master=null;this.music=null;this.musicPlaying=false;this.last={};this.enabled=true;try{this.enabled=localStorage.getItem('pizzeria-sound')!=='off';}catch{}}
 unlock(){if(!this.enabled)return;try{const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;if(!this.ctx){this.ctx=new AC();this.master=this.ctx.createGain();this.master.gain.value=.24;this.master.connect(this.ctx.destination);}if(this.musicPlaying&&!this.music&&root.makeKitchenMusic)this.music=root.makeKitchenMusic(this.ctx);this.syncMusic();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{}}
 toggle(){this.enabled=!this.enabled;try{localStorage.setItem('pizzeria-sound',this.enabled?'on':'off');}catch{}if(this.master)this.master.gain.value=this.enabled?.24:0;if(this.enabled){this.unlock();this.play('select');}this.syncMusic();return this.enabled;}
 syncMusic(){if(this.music)this.music.gain.gain.setTargetAtTime(this.enabled&&this.musicPlaying?.2:0,this.ctx.currentTime,.08);}
 stopMusic(){this.musicPlaying=false;this.syncMusic();}
 tone(freq,duration,delay=0,type='sine',volume=.4,end=freq){const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(volume,t+.008);v.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(v);v.connect(this.master);o.start(t);o.stop(t+duration+.02);o.onended=()=>{o.disconnect();v.disconnect();};}
 noise(duration,frequency,volume=.3,delay=0){const c=this.ctx,t=c.currentTime+delay,b=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1);const s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=frequency;v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(volume,t+.015);v.gain.exponentialRampToValueAtTime(.001,t+duration);s.connect(f);f.connect(v);v.connect(this.master);s.start(t);s.stop(t+duration+.02);s.onended=()=>{s.disconnect();f.disconnect();v.disconnect();};}
 play(kind){if(!this.enabled)return;this.unlock();if(!this.ctx||this.ctx.state!=='running')return;const now=this.ctx.currentTime;if(now-(this.last[kind]??-10)<.075)return;this.last[kind]=now;try{switch(kind){
 case 'dough':this.tone(140,.13,0,'sine',.65,65);this.noise(.09,450,.35);break;
 case 'sauce':this.noise(.23,800,.45);break;
 case 'ingredient':case 'garnish':this.noise(.08,1900,.3);this.tone(700,.06,0,'sine',.18,450);break;
 case 'oven':this.noise(.32,650,.55);this.tone(180,.15,0,'triangle',.25,80);break;
 case 'cut':this.noise(.17,4200,.48);this.tone(1100,.055,.07,'triangle',.12);break;
 case 'pour':this.noise(.48,1300,.4);for(let i=0;i<5;i++)this.tone(430+i*90,.075,i*.07,'sine',.16,260+i*70);break;
 case 'ready':[880,1175].forEach((f,i)=>this.tone(f,.28,i*.14,'sine',.45));break;
 case 'serve':[523,659,784,1047].forEach((f,i)=>this.tone(f,.24,i*.085,'sine',.45));break;
 case 'burn':case 'error':this.tone(220,.12,0,'triangle',.3,150);if(kind==='burn')this.tone(180,.18,.16,'triangle',.3,110);break;
 case 'discard':this.noise(.18,600,.4);this.tone(180,.1,.04,'triangle',.2,75);break;
 case 'end':[784,659,523].forEach((f,i)=>this.tone(f,.32,i*.18));break;
 case 'plate':this.tone(1400,.1,0,'sine',.2);this.tone(1900,.13,.025,'sine',.12);break;
 default:this.tone(650,.045,0,'sine',.18);
 }}catch{}}
 silence(){this.stopMusic();if(this.master)this.master.gain.value=0;}
 wake(){this.musicPlaying=true;if(this.master)this.master.gain.value=this.enabled?.24:0;this.unlock();}
}
function attachKitchenSounds(g,audio){
 for(const name of ['ingredient','oven','cut','choose','board','drink','tray','garnish','discard','update']){const original=g[name];g[name]=function(...args){const active=this.active,before={served:this.served,lost:this.lost,done:this.done,cut:this.cutting?.cut,ovens:this.ovens.map(o=>o?.p.state),boards:JSON.stringify(this.boards),garnishes:JSON.stringify(this.drinkGarnishes),drink:this.selectedDrink,cutting:this.cutting};const result=original.apply(this,args);if(!active)return result;let sound;
 if(this.served>before.served)sound='serve';
 else if(name==='update'){if(this.done&&!before.done)sound='end';else if(this.ovens.some((o,i)=>o?.p.state==='burnt'&&before.ovens[i]!=='burnt'))sound='burn';else if(this.ovens.some((o,i)=>o?.p.state==='baked'&&before.ovens[i]!=='baked'))sound='ready';else if(this.lost>before.lost)sound='error';}
 else if(name==='ingredient'&&JSON.stringify(this.boards)!==before.boards)sound=args[0]==='dough'?'dough':args[0]==='sauce'?'sauce':'ingredient';
 else if(name==='oven'&&JSON.stringify(this.ovens.map(o=>o?.p.state))!==JSON.stringify(before.ovens))sound=before.ovens[args[0]]==='burnt'?'discard':this.cutting!==before.cutting?'plate':'oven';
 else if(name==='cut'&&this.cutting?.cut>before.cut)sound='cut';
 else if(name==='drink'&&result)sound=before.drink!==args[0]?'pour':'plate';
 else if(name==='garnish'&&JSON.stringify(this.drinkGarnishes)!==before.garnishes)sound='garnish';
 else if(name==='discard'&&result)sound='discard';
 else if(name==='tray'&&result)sound='plate';
 else if(name==='choose'||name==='board')sound='select';
 else if(result===false)sound='error';
 if(sound)audio.play(sound);return result;};}return g;
}
const api={KitchenAudio,attachKitchenSounds};if(typeof module!=='undefined')module.exports=api;else Object.assign(root,api);
})(typeof window==='undefined'?globalThis:window);
