import {state,save} from './state.js';
import {tone,fanfare} from './audio.js';
import {paintMiniStage} from './mini-art.js';
export const games=[
 ['별 받기','손가락으로 친구를 좌우로 움직여 떨어지는 별을 받으세요.'],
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
 const text=(x,y,t)=>add(scene.add.text(x,y,t,{fontFamily:'system-ui',fontSize:'17px',color:'#fff4dd',backgroundColor:'#5a7864',padding:{x:12,y:8}}).setOrigin(.5));
 const { trim: base, accent } = paintMiniStage(scene, index, w, h);
 const guide = add(scene.add.graphics()).setDepth(5);
 if (index === 0) {
   scene.baseY = h * .66;
   scene.shadow.y = scene.baseY + scene.size * .40;
 }
 const timer = scene.add.graphics().setDepth(7);
 scene.effects.add(timer);
 objects.push(timer);
 let streak = 0;
 const points=(n=1,x=scene.actor.x,y=scene.actor.y)=>{
   score+=n;
   tone(score%5);
   scene.react('joy',500);
   const tag=text(x,Math.max(h*.25,y-25),`+${n}`).setDepth(9);
   scene.tweens.add({targets:tag,y:tag.y-18,alpha:0,duration:560,onComplete:()=>tag.destroy()});
 };
 const stop=()=>{
   if(end)return;
   end=true;scene.miniInput=scene.miniMove=scene.miniUpdate=scene.cookProgress=null;
   for(const obj of objects)if(obj.active)obj.destroy();
   state.pet.records[index]=Math.max(score,state.pet.records[index]||0);
   state.pet.coins+=Math.min(score,35);
   save();fanfare();finish(score);
 };
 if(index<3){
   scene.actor.x=w*.5;
   const steer=p=>{if(index===0){scene.actor.x=Phaser.Math.Clamp(p.x,w*.14,w*.86);scene.shadow.x=scene.actor.x}};
   scene.miniMove=p=>{if(p.isDown)steer(p)};
   scene.miniInput=p=>{
      steer(p);
      if(index===0)return;
      const hit=objects.find(o=>o.born!==undefined&&o.active&&Phaser.Math.Distance.Between(o.x,o.y,p.x,p.y)<(index===2?o.radius+12:37));
      if(hit){scene.sparks(hit.x,hit.y,index===2?'#e4fbff':'#ffe78d');const {x,y}=hit;hit.destroy();points(++streak%4===0?2:1,x,y)}
   };
 }else if(index===3){
   const deck=Phaser.Utils.Array.Shuffle(['berry','bear','boat','flower','berry','bear','boat','flower'].map(k=>k==='boat'?'ball':k));
   const size=Math.min(w*.19,h*.19);
   deck.forEach((key,i)=>{
      const x=w*.5+(i%4-1.5)*size*1.18,y=h*.52+(Math.floor(i/4)-.5)*size*1.18;
      const node=add(scene.add.rectangle(x,y,size,size,0x83a689,.98).setStrokeStyle(2,0xffdeb0));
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
        if(a.key===b.key){
          a.setFillStyle(0xe9c979);b.setFillStyle(0xe9c979);
          points(5,b.x,b.y);pairs++;
          if(pairs===4){wait=Infinity;scene.time.delayedCall(560,()=>{if(scene.miniUpdate===tick)stop()})}
        }
        else{
          wait=scene.time.now+660;
          scene.time.delayedCall(650,()=>{for(const card of [a,b])if(card.active){card.front.setVisible(false);card.back.setVisible(true)}});
        }
      }
   };
 }else if(index===4){
   const pan=add(scene.add.ellipse(w*.5,h*.56,Math.min(h*.49,w*.56),h*.31,0x746453).setStrokeStyle(7,0xd7b5a2));
   const food=add(scene.add.image(w*.5,h*.55,'pancake').setDisplaySize(h*.29,h*.29).setVisible(false));
   const label=text(w*.5,h*.38,'팬을 터치해 반죽 붓기');
   const plateKeys=['berry','flower','cake'];
   const toppings=plateKeys.map((key,i)=>add(scene.add.image(w*.5+(i-1)*h*.13,h*.77,key).setDisplaySize(h*.085,h*.085).setVisible(false)));
   const cookBar=add(scene.add.graphics());
   let topping=0;
   const showTopping=()=>toppings.forEach((item,i)=>item.setAlpha(i===topping?1:.58));
   scene.miniInput=p=>{
     if(stage===0 && Math.abs(p.x-pan.x)<pan.width*.5 && Math.abs(p.y-pan.y)<pan.height*.6){
       stage++;panTime=scene.time.now;food.setVisible(true).setTint(0xffe6c2);label.setText('노릇해지면 팬을 터치해 뒤집기');tone(1);
     }else if(stage===1 && scene.time.now>panTime+2700 && Math.abs(p.x-pan.x)<pan.width*.55 && Math.abs(p.y-pan.y)<pan.height*.7){
       stage++;food.clearTint();toppings.forEach(o=>o.setVisible(true));showTopping();cookBar.clear();label.setText('토핑을 고르고 팬케이크에 올리기');points(4);
     }else if(stage===2){
       const chosen=toppings.findIndex(o=>Phaser.Math.Distance.Between(p.x,p.y,o.x,o.y)<h*.057);
       if(chosen!==-1){topping=chosen;showTopping();tone(0);return}
       if(Phaser.Math.Distance.Between(p.x,p.y,food.x,food.y)<h*.14){
        add(scene.add.image(p.x,p.y,plateKeys[topping]).setDisplaySize(h*.055,h*.055));points(2);
        if(score>=12){stage++;label.setText('완성!');scene.time.delayedCall(1000,()=>{if(scene.miniUpdate===tick)stop()})}
       }
     }
   };
   scene.cookProgress = () => {
     if(stage!==1)return;
     const progress=Math.min(1,(scene.time.now-panTime)/2700);
     cookBar.clear().fillStyle(0x3f2f34,0.9).fillRoundedRect(w*.38,h*.68,w*.24,8,4);
     if(progress>0) cookBar.fillStyle(accent,1).fillRoundedRect(w*.38,h*.68,w*.24*progress,8,4);
     if(progress===1)label.setText('지금 뒤집기!');
   };
 }else{
   const rail=scene.add.graphics().setDepth(6);
   rail.lineStyle(3,accent,.55).lineBetween(w*.13,h*.57,w*.91,h*.57);
   scene.effects.add(rail);
   objects.push(rail);
   add(scene.add.circle(w*.5,h*.57,37,0xffe0aa,.4).setStrokeStyle(4,0xffe4ac));
   scene.miniInput=()=>{
      const beat=objects.find(o=>o.beat&&o.active&&Math.abs(o.x-w*.5)<49);
      if(beat){
        const precise=Math.abs(beat.x-w*.5)<22;
        beat.destroy();points(precise?3:2,w*.5,h*.57);scene.react('dance',600);
      } else {
        const hint=text(w*.5,h*.73,'원에 들어올 때 톡!');
        scene.tweens.add({targets:hint,alpha:0,duration:540,onComplete:()=>hint.destroy()});
      }
   };
 }
 function tick(ms){
   if(start===null)start=ms;
   const t=(ms-start)/1000;
   if(t>=duration){stop();return}
   report(score,Math.ceil(duration-t));
   timer.clear().fillStyle(base,.85).fillRoundedRect(w*.23,h*.175,w*.54,7,3);
   timer.fillStyle(accent,1).fillRoundedRect(w*.23,h*.175,w*.54*(1-t/duration),7,3);
   if (index === 0) {
     const x = scene.actor.x;
     const y = scene.baseY + scene.size * .20;
     const width = scene.size * .48;
     guide.clear();
     guide.lineStyle(2, base, .32).lineBetween(w * .12, y, w * .88, y);
     guide.fillStyle(0xaa704a).fillRoundedRect(x-width/2, y-8, width, 25, 8);
     guide.fillStyle(0xf2c58a).fillRoundedRect(x-width/2-2, y-11, width+4, 10, 5);
     guide.lineStyle(2, 0xf3ca90, .8);
     for (let i = -2; i <= 2; i++) {
       const stripe = x + i * width / 6;
       guide.lineBetween(stripe, y+3, stripe, y+13);
     }
     guide.lineBetween(x-width*.38, y+8, x+width*.38, y+8);
   }
   if(index===4)scene.cookProgress?.();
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
       const previousY=o.y;
       const basketY=scene.baseY+scene.size*.12;
       o.y=h*.20+age*h*.31;o.rotation=age;
       const atBasket=Math.abs(o.y-basketY)<scene.size*.12 || previousY<basketY&&o.y>=basketY;
       if(atBasket&&Math.abs(o.x-scene.actor.x)<scene.size*.29){const {x,y}=o;o.destroy();points(++streak%4===0?2:1,x,y);scene.sparks(x,y)}
       else if(o.y>h*.84){streak=0;o.destroy()}
     }else if(index===1){o.x=o.pos+Math.sin(age*1.8)*w*.09;o.y=h*.50+Math.cos(age*2.6)*h*.17;o.scaleX=Math.max(.03,Math.abs(Math.cos(age*10)))*59/o.width;if(age>3.5){streak=0;o.destroy()}}
     else if(index===2){o.y=h*.84-age*o.dy;o.x=o.pos+Math.sin(age*3)*25;if(o.y<h*.20){streak=0;o.destroy()}}
     else{o.x=w*(.91-age*.35);if(o.x<w*.16)o.destroy()}
   }
 }
 scene.miniUpdate=tick;
 return stop;
}
