import {state,save} from './state.js';
import {tone,fanfare} from './audio.js';
export const games=[
 ['별 받기','손가락으로 모모를 좌우로 움직여 떨어지는 별을 받으세요.'],
 ['나비 잡기','날개를 움직이는 나비를 따라가 터치하세요.'],
 ['비눗방울 놀이','바람에 흘러가는 방울을 터뜨리세요.'],
 ['짝 맞추기','카드를 두 장씩 뒤집어 같은 소품을 찾으세요.'],
 ['팬케이크 꾸미기','반죽을 굽고 팬케이크 위 원하는 자리에 토핑을 놓으세요.'],
 ['리듬 놀이','빛이 중앙 원에 들어오는 순간 화면을 두드리세요.']
];
export function play(scene,index,report,finish){
 const w=scene.scale.width,h=scene.scale.height;
 let start=null;
 const duration=[35,32,32,75,90,35][index], objects=[];
 let score=0,last=0,end=false,flipped=[],wait=0,pairs=0,stage=0,panTime=0;
 const add=obj=>{scene.effects.add(obj.setDepth(7));objects.push(obj);return obj};
 const text=(x,y,t)=>add(scene.add.text(x,y,t,{fontFamily:'system-ui',fontSize:'17px',color:'#fff4dd',backgroundColor:'#553b59',padding:{x:12,y:8}}).setOrigin(.5));
 const points=(n=1)=>{score+=n;tone(score%5);scene.react('joy',500)};
 const stop=()=>{
   if(end)return;
   end=true;scene.miniInput=scene.miniMove=scene.miniUpdate=null;
   for(const obj of objects)if(obj.active)obj.destroy();
   state.pet.records[index]=Math.max(score,state.pet.records[index]||0);
   state.pet.coins+=Math.min(score,35);
   save();fanfare();finish(score);
 };
 if(index<3){
   scene.actor.x=w*.5;
   const steer=p=>{if(index===0){scene.actor.x=Phaser.Math.Clamp(p.x,scene.size*.3,w-scene.size*.3);scene.shadow.x=scene.actor.x}};
   scene.miniMove=p=>{if(p.isDown)steer(p)};
   scene.miniInput=p=>{
      steer(p);
      if(index===0)return;
      const hit=objects.find(o=>o.active&&Phaser.Math.Distance.Between(o.x,o.y,p.x,p.y)<40);
      if(hit){scene.sparks(hit.x,hit.y,index===2?'#e4fbff':'#ffe78d');hit.destroy();points()}
   };
 }else if(index===3){
   const deck=Phaser.Utils.Array.Shuffle(['berry','bear','boat','flower','berry','bear','boat','flower'].map(k=>k==='boat'?'ball':k));
   const size=Math.min(w*.19,h*.19);
   deck.forEach((key,i)=>{
      const x=w*.5+(i%4-1.5)*size*1.18,y=h*.52+(Math.floor(i/4)-.5)*size*1.18;
      const node=add(scene.add.rectangle(x,y,size,size,0x935778,.98).setStrokeStyle(2,0xffdeb0));
      node.front=add(scene.add.image(x,y,key).setDisplaySize(size*.79,size*.79).setVisible(false));
      node.back=add(scene.add.star(x,y,5,size*.12,size*.24,0xf5d18b));
      node.key=key;node.card=true;
   });
   scene.miniInput=p=>{
      if(scene.time.now<wait)return;
      const n=objects.find(o=>o.card&&!o.front.visible&&Math.abs(o.x-p.x)<size/2&&Math.abs(o.y-p.y)<size/2);
      if(!n)return;
      n.front.setVisible(true);n.back.setVisible(false);flipped.push(n);tone(1);
      if(flipped.length===2){
        const [a,b]=flipped;
        flipped=[];
        if(a.key===b.key){points(5);pairs++;if(pairs===4)stop()}
        else{
          wait=scene.time.now+660;
          scene.time.delayedCall(650,()=>{for(const card of [a,b])if(card.active){card.front.setVisible(false);card.back.setVisible(true)}});
        }
      }
   };
 }else if(index===4){
   const pan=add(scene.add.ellipse(w*.5,h*.56,Math.min(h*.49,w*.56),h*.31,0x403447).setStrokeStyle(7,0xd7b5a2));
   const food=add(scene.add.image(w*.5,h*.55,'pancake').setDisplaySize(h*.29,h*.29).setVisible(false));
   const label=text(w*.5,h*.38,'팬을 터치해 반죽 붓기');
   const plateKeys=['berry','flower','cake'];
   const toppings=plateKeys.map((key,i)=>add(scene.add.image(w*.5+(i-1)*h*.13,h*.77,key).setDisplaySize(h*.085,h*.085).setVisible(false)));
   let topping=0;
   scene.miniInput=p=>{
     if(stage===0 && Math.abs(p.x-pan.x)<pan.width*.5 && Math.abs(p.y-pan.y)<pan.height*.6){
       stage++;panTime=scene.time.now;food.setVisible(true).setTint(0xffe6c2);label.setText('노릇해지면 팬을 터치해 뒤집기');tone(1);
     }else if(stage===1 && scene.time.now>panTime+2700 && Math.abs(p.x-pan.x)<pan.width*.55 && Math.abs(p.y-pan.y)<pan.height*.7){
       stage++;food.clearTint();toppings.forEach(o=>o.setVisible(true));label.setText('토핑을 고르고 팬케이크에 올리기');points(4);
     }else if(stage===2){
       const chosen=toppings.findIndex(o=>Phaser.Math.Distance.Between(p.x,p.y,o.x,o.y)<h*.057);
       if(chosen!==-1){topping=chosen;tone(0);return}
       if(Phaser.Math.Distance.Between(p.x,p.y,food.x,food.y)<h*.14){
        add(scene.add.image(p.x,p.y,plateKeys[topping]).setDisplaySize(h*.055,h*.055));points(2);
        if(score>=12){stage++;label.setText('완성!');scene.time.delayedCall(1000,()=>{if(scene.miniUpdate===tick)stop()})}
       }
     }
   };
 }else{
   add(scene.add.circle(w*.5,h*.57,37,0xffe0aa,.4).setStrokeStyle(4,0xffe4ac));
   scene.miniInput=()=>{
      const beat=objects.find(o=>o.beat&&o.active&&Math.abs(o.x-w*.5)<49);
      if(beat){beat.destroy();points(2);scene.react('dance',600)}
   };
 }
 function tick(ms){
   if(start===null)start=ms;
   const t=(ms-start)/1000;
   if(t>=duration){stop();return}
   report(score,Math.ceil(duration-t));
   if(index<3 && t-last>(index===0?.73:1.05)){
     last=t;
     const x=Phaser.Math.Between(w*.13,w*.87), y=index===0?-25:index===1?h*.5:h*.84;
     let o;
     if(index===0)o=scene.add.star(x,y,5,10,20,0xffdf82).setStrokeStyle(2,0xfff9d3);
     else if(index===1)o=scene.add.image(x,y,'butterfly').setDisplaySize(59,54);
     else o=scene.add.circle(x,y,Phaser.Math.Between(13,24),0xcddcff,.38).setStrokeStyle(2,0xffffff,.95);
     add(o);o.born=t;o.pos=x;o.dy=Phaser.Math.Between(60,120);
   }
   if(index===5 && t-last>1.02){
      last=t;tone(0,.03);
      const o=add(scene.add.circle(w*.91,h*.57,14,0xeab9dc).setStrokeStyle(2,0xfff1ca));
      o.beat=true;o.born=t;
   }
   for(let i=objects.length-1;i>=0;i--){
     const o=objects[i];
     if(!o.active){objects.splice(i,1);continue}
     if(o.born===undefined)continue;
     const age=t-o.born;
     if(index===0){
       o.y=age*h*.46;o.rotation=age;
       if(Math.abs(o.y-scene.actor.y)<scene.size*.21&&Math.abs(o.x-scene.actor.x)<scene.size*.42){o.destroy();points();scene.sparks(o.x,o.y)}
       else if(o.y>h)o.destroy();
     }else if(index===1){o.x=o.pos+Math.sin(age*1.8)*w*.09;o.y=h*.50+Math.cos(age*2.6)*h*.17;o.scaleX=Math.max(.03,Math.abs(Math.cos(age*10)))*59/o.width;if(age>3.5)o.destroy()}
     else if(index===2){o.y=h*.84-age*o.dy;o.x=o.pos+Math.sin(age*3)*25;if(o.y<h*.20)o.destroy()}
     else{o.x=w*(.91-age*.35);if(o.x<w*.16)o.destroy()}
   }
 }
 scene.miniUpdate=tick;
 return stop;
}
