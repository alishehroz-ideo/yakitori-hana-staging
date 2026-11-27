(function(root){
'use strict';
// The first guest uses the real kitchen actions. Only cooking/pouring clocks
// advance during guidance; patience, freshness and the 180-second shift wait.
class YakitoriTutorial {
  constructor(kitchen){this.kitchen=kitchen;this.finished=false;this.thanksTime=0;}
  get step(){
    const g=this.kitchen,c=g.customers[0];
    if(this.finished)return 'done';
    if(c?.departing)return 'thanks';
    if(!c?.received){
      const plate=g.plates[0],grill=g.grill[0];
      if(plate)return plate.flavor?'serve':'season';
      if(grill)return grill.state==='ready'?'take':'bake';
      return 'stock';
    }
    const cup=g.cups[c.drink];
    return !cup?'pour':cup.left>0?'pouring':'drink';
  }
  get instruction(){return {
    stock:['1 / 6','レバーをタップ','光っている串を焼き台へ'],
    bake:['1 / 6','焼き上がりを待とう','6秒で焼き上がります'],
    take:['2 / 6','焼けた串をタップ','仕上げのお皿に移します'],
    season:['3 / 6','タレの器をタップ','注文と同じ味に仕上げます'],
    serve:['4 / 6','お客様のトレーをタップ','焼き鳥をお出しします'],
    pour:['5 / 6','梅酒サワーをタップ','サーバーから注ぎます'],
    pouring:['5 / 6','注ぎ終わるまで待とう','2秒でグラスが満たされます'],
    drink:['6 / 6','同じグラスをタップ','ドリンクをお出しします'],
    thanks:['できました！','ありがとう！','これから180秒の営業です']
  }[this.step]||[];}
  get target(){return {stock:'レバーを焼く',take:'焼き台 1 取り出す・焦げを廃棄',season:'タレで仕上げる',serve:'提供トレー 1',pour:'梅酒サワーを注ぐ・提供',drink:'梅酒サワーを注ぐ・提供'}[this.step]||null;}
  allows(name){return !this.finished&&name===this.target;}
  update(dt){
    const g=this.kitchen;
    if(this.finished||!g.active)return;
    dt=Math.min(.25,Math.max(0,dt));
    for(const p of g.grill)if(p&&p.state==='raw'){
      p.elapsed=Math.min(6,p.elapsed+dt);
      if(p.elapsed>=6){p.state='ready';g.sound='ready';}
    }
    for(const c of g.cups)if(c)c.left=Math.max(0,c.left-dt);
    if(this.step==='thanks'){
      this.thanksTime+=dt;
      if(this.thanksTime>=2){
        g.customers[0]=null;g.next=0;g.message='';
        this.finished=true;
      }
    }
  }
}
if(typeof module!=='undefined')module.exports={YakitoriTutorial};else root.YakitoriTutorial=YakitoriTutorial;
})(typeof window==='undefined'?globalThis:window);
