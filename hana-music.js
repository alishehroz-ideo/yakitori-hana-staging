/* Original "Hana, evening charcoal": a relaxed Japanese pentatonic 4/4 groove.
   Shamisen-like plucks, sparse koto answers, soft taiko and wooden clicks.
   Synthesized locally; no recordings or external requests. */
(function(root){
function makeKitchenMusic(ctx){
 const rate=22050,beat=60/88,bars=16,duration=bars*4*beat;
 const buffer=ctx.createBuffer(1,Math.round(duration*rate),rate),out=buffer.getChannelData(0);
 const phrases=[
 [69,null,72,74,76,null,74,72],[69,null,67,null,64,67,69,null],
 [72,null,74,76,79,null,76,74],[72,69,67,null,69,null,null,null],
 [76,null,74,72,69,null,72,74],[76,74,72,null,67,null,69,null],
 [72,null,69,67,64,null,67,69],[72,69,67,null,69,null,null,null]
 ];
 const bass=[45,40,48,45,41,43,40,45];let seed=54321;
 function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
 function add(start,len,sample){const offset=Math.round(start*rate);for(let n=0;n<len*rate;n++)out[(offset+n)%out.length]+=sample(n/rate);}
 function pluck(m,start,vol,koto=false){if(m===null)return;const f=440*2**((m-69)/12),len=koto?1.1:.65;
 add(start,len,t=>{const attack=Math.min(1,t/.003),tail=Math.min(1,(len-t)/.04),p=2*Math.PI*f*t;
 const body=Math.sin(p)+.42*Math.sin(2*p)*Math.exp(-t*6)+.2*Math.sin(3*p)*Math.exp(-t*10)+.1*Math.sin(5*p)*Math.exp(-t*15);
 const pick=(random()*2-1)*Math.exp(-t*110)*(koto?.15:.55);
 const buzz=koto?0:.11*Math.sin(p*6.003)*Math.exp(-t*22);
 return (body*Math.exp(-t/(koto?.32:.18))+pick+buzz)*attack*tail*vol;});}
 function drum(start,vol){add(start,.45,t=>{const env=Math.min(1,t/.004)*Math.exp(-t*11)*Math.min(1,(.45-t)/.04);return (Math.sin(2*Math.PI*(72*t+3*(1-Math.exp(-t*22))))+.18*Math.sin(2*Math.PI*125*t)+(random()*2-1)*.25*Math.exp(-t*60))*env*vol;});}
 function click(start,vol){add(start,.08,t=>(Math.sin(t*2*Math.PI*1150)+.3*Math.sin(t*2*Math.PI*1790))*Math.min(1,t/.001)*Math.exp(-t*85)*Math.min(1,(.08-t)/.01)*vol);}
 for(let bar=0;bar<bars;bar++){
 const base=bar*4*beat,phrase=phrases[bar%8];
 for(let n=0;n<8;n++){const swing=n%2?.035:0;pluck(phrase[n],base+n*beat/2+swing,bar<8?.19:.16);}
 pluck(bass[bar%8],base,.14,true);pluck(bass[bar%8]+7,base+2*beat,.09,true);
 if(bar%2===1){pluck(81,base+2.75*beat,.055,true);pluck(76,base+3.5*beat,.05,true);}
 drum(base,.13);drum(base+2*beat,.085);click(base+beat,.055);click(base+3*beat,.045);
 }
 // Gentle circular room reflections preserve the seamless loop.
 const dry=out.slice();for(const [delay,level] of [[.073,.12],[.137,.07]]){const shift=Math.round(delay*rate);for(let n=0;n<out.length;n++)out[(n+shift)%out.length]+=dry[n]*level;}
 let peak=0;for(const n of out)peak=Math.max(peak,Math.abs(n));if(peak>.8)for(let n=0;n<out.length;n++)out[n]*=.8/peak;
 const gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
 const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();return{source,gain,duration};
}
if(typeof module!=='undefined')module.exports={makeKitchenMusic};else root.makeKitchenMusic=makeKitchenMusic;
})(typeof window==='undefined'?globalThis:window);
