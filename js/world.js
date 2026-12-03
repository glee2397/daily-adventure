import {rooms,propKeys,clothes,decorations,furnitureSizes} from './catalog.js';
import {state} from './state.js';

class Playfield extends Phaser.Scene {
  constructor(){super('world')}
  preload(){
    for(const id of ["cream","blue","gold","moss","lilac","coral"])this.load.image("pal-"+id,"./assets/pals/"+id+".png");
    for(const key of ['forest','shop','momo','gift','fridge-closed','fridge-open','pitcher','cup','fish','curtain-closed','curtain-open','chest-closed','chest-open','sofa','bookcase',...decorations.map(([key])=>key).filter(key=>!propKeys.includes(key)),...propKeys,...clothes.slice(1).filter(key=>key!=='season'),'butterfly'])this.load.image(key,`./assets/${key}.webp`);
  }
  create(){
    this.art=this.add.group();
    this.touch=this.add.group();
    this.effects=this.add.group();
    this.input.on('pointerdown',(p,objects)=>{
      if(this.miniInput){this.miniInput(p);return}
      if(objects.length||!this.pet||!this.room)return;
      this.origin={x:p.x,y:p.y,time:this.time.now,pet:this.near(p.x,p.y,.6)};
      if(this.origin.pet)this.react('blush',360);
      else this.walk(p.x);
    });
    this.input.on('pointermove',p=>{
      if(this.miniMove){this.miniMove(p);return}
      if(!p.isDown)return;
      if(this.drag){
        const {node,action}=this.drag;
        if(action==='pour')this.updatePour(p.x,p.y);
        if(['eat','sip','filled-sip'].includes(action))this.gaze=p.x;
        node.setPosition(p.x,p.y);
        if(this.near(p.x,p.y,.65) && this.time.now>(this.lastRub||0)+55){
          this.lastRub=this.time.now;
          if(action==='soap')this.makeBubble(p.x,p.y);
          if(action==='shower'){
            this.bubbles=this.bubbles.filter(b=>{
              if(Phaser.Math.Distance.Between(b.x,b.y,p.x,p.y)<46){b.destroy();return false}
              return true;
            });
            this.sparks(p.x,p.y,'#ade6fc',3);
          }
          if(['brush','dry'].includes(action))this.sparks(p.x,p.y,'#fff8d6',2);
          if(['eat','sip'].includes(action))this.react('open',250);
        }
        return;
      }
      if(this.origin?.pet&&this.near(p.x,p.y,.6)){
        this.react('pet',450);
        if(this.time.now>(this.lastRub||0)+110){this.lastRub=this.time.now;this.sparks(p.x,p.y,'#ffadc8',2)}
      }
    });
    this.input.on('pointerup',p=>{
      if(this.drag){
        const {node,action,key,x,y}=this.drag;
        if(action==='curtain-drag'){node.setPosition(x,y).setDepth(1.4);this.drag=null;this.callback('curtain');return}
        if(action==='furnish'){
          this.finishPlacement(node,p.x,p.y);
          this.drag=null;return;
        }
        if(action==='pour'){this.endPour();this.drag=null;return}
        this.gaze=null;
        const moved=Phaser.Math.Distance.Between(x,y,p.x,p.y)>15;
        const target=['plant','water','harvest','ball','pillow','sleep'].includes(action) ? moved : moved&&this.near(p.x,p.y,.65);
        node.setDepth(3);
        if(target||!moved)this.callback(action,key);
        this.tweens.add({targets:node,x,y,duration:210,ease:'Quad.Out'});
        this.drag=null;
      }else if(this.origin?.pet){
        const rested=this.time.now-this.origin.time>500;
        const moved=Phaser.Math.Distance.Between(this.origin.x,this.origin.y,p.x,p.y)>45;
        if(moved&&this.room==='bedroom')this.callback('bed');
        else if(moved&&this.room==='bath')this.callback('tub');
        else this.callback(state.pet.sleep?'wake':rested||moved?'pet':'cheek');
      }
      this.origin=null;
    });
    this.game.canvas.addEventListener('pointercancel',()=>{
      if(this.drag){const {node,x,y}=this.drag;node.setPosition(x,y).setDepth(3)}
      if(this.drag?.action==='pour')this.endPour();
      this.drag=null;this.origin=null;this.gaze=null;
    });
    this.scale.on('resize',()=>{if(this.config&&!this.miniFriend&&!this.miniUpdate)this.show(...this.config)});
    this.game.events.emit('momo-ready',this);
  }
  show(key, callback, minigame = false){
    this.config=[key,callback,minigame];this.callback=callback;this.room=!minigame && rooms[key]?key:null;
    for(const group of [this.art,this.touch,this.effects])group.clear(true,true);
    this.tweens.killAll();
    if (this.miniFriend) this.textures.remove('current-mini-friend');
    this.miniFriend = null;
    this.miniUpdate=this.miniInput=this.miniMove=null;
    this.drag=this.origin=null;this.poseY=null;this.roomLights={};this.bubbles=[];this.gaze=null;this.cupFill=0;this.pouring=false;this.fridgeMoving=false;
    const {width:w,height:h}=this.scale;
    if (!minigame) {
      const wide=this.room&&w/h>=1.55, background=wide?key+'-wide':key;
      const ready=this.textures.exists(background), bg=this.add.image(w/2,h/2,ready?background:'forest').setDepth(-4);
      this.art.add(bg);
      const room=this.room;
      const fit=()=>{
        const ratio=Math.max(w/bg.width,h/bg.height);
        bg.setScale(ratio);
        if(room&&w>h)bg.setDisplaySize(w,h);
      };
      fit();
      if(!ready){
        this.load.once('filecomplete-image-'+background,()=>{
          if(bg.active){bg.setTexture(background);fit()}
        });
        this.load.image(background,`./assets/${background}.webp`);
        if(!this.load.isLoading())this.load.start();
      }
    }
    this.filter=this.add.rectangle(w/2,h/2,w,h,0x171534,0).setDepth(1);
    this.art.add(this.filter);
    this.size=Math.min(h*(w>h?.43:.31),w*.52);
    this.baseX=w*.5;this.baseY=h*(w>h?.58:.45);
    this.actor=this.add.container(this.baseX,this.baseY).setDepth(2);
    this.art.add(this.actor);
    this.shadow=this.add.ellipse(this.baseX,this.baseY+this.size*.46,this.size*.69,this.size*.12,0x362838,.23).setDepth(1);
    this.art.add(this.shadow);
    this.pet=this.add.image(0,0,'momo').setDisplaySize(this.size*.94,this.size);
    this.actor.add(this.pet);
    this.look=this.add.container();this.actor.add(this.look);this.refreshLook();
    this.face=this.add.graphics();this.actor.add(this.face);
    this.ears=[this.cropSprite(.24,.03,.26,.30,1),this.cropSprite(.76,.00,.24,.29,1)];
    this.paws=[this.cropSprite(.40,.57,.13,.105),this.cropSprite(.66,.57,.14,.13)];
    this.clapMask=this.add.graphics();this.actor.addAt(this.clapMask,this.actor.getIndex(this.paws[0]));
    this.blanket=null;
    if(this.room) for(const item of rooms[key][2])this.prop(item);
    if(this.room==='kitchen')this.kitchen();
    if(['living','bedroom'].includes(this.room))this.buildFixtures();
    if(this.room)this.restoreFurniture();
    if(this.room==='garden')this.garden();
    if(this.room==='bedroom'&&state.pet.sleep){this.poseY=this.baseY-this.size*.06;this.cover()}
    this.react(state.pet.sleep?'sleep':'idle',0);
  }
  useMiniFriend(canvas) {
    this.textures.addCanvas('current-mini-friend', canvas);
    this.actor.list.forEach(part => part.setVisible(false));
    this.miniFriend = this.add.image(0, 0, 'current-mini-friend').setDisplaySize(this.size, this.size);
    this.actor.add(this.miniFriend);
  }
  cropSprite(u,v,uw,vh,index=this.actor.length){
    const s=this.size;
    const source=this.textures.get('momo').getSourceImage();
    const a=this.add.image(0,0,'momo');
    a.setScale(s*.94/source.width,s/source.height);
    a.setCrop(Math.round(u*source.width),Math.round(v*source.height),Math.round(uw*source.width),Math.round(vh*source.height));
    this.actor.addAt(a,index);
    return a;
  }
  kitchen(){
    const w=this.scale.width,h=this.scale.height;
    const fridge=this.add.image(w*.106,h*.43,'fridge-closed').setDisplaySize(w*.19,h*.51).setDepth(.8).setInteractive({useHandCursor:true});
    this.touch.add(fridge);this.fridge=fridge;this.fridgeOpen=false;
    fridge.on('pointerdown',()=>{if(!this.miniUpdate)this.callback('fridge')});
    const pitcher=this.add.image(w*.78,h*.52,'pitcher').setDisplaySize(h*.135,h*.135).setDepth(4).setInteractive({useHandCursor:true});
    this.touch.add(pitcher);
    pitcher.on('pointerdown',()=>{this.drag={node:pitcher,action:'pour',x:pitcher.x,y:pitcher.y};pitcher.setDepth(6)});
    const cup=this.add.image(w*.68,h*.60,'cup').setDisplaySize(h*.106,h*.106).setDepth(4).setInteractive({useHandCursor:true});
    this.touch.add(cup);this.cup=cup;
    cup.on('pointerdown',()=>{
      if(this.cupFill<1){this.callback('empty-cup');return}
      this.drag={node:cup,action:'filled-sip',x:cup.x,y:cup.y};cup.setDepth(6);
    });
    this.stream=this.add.graphics().setDepth(7);this.touch.add(this.stream);
  }
  buildFixtures(){
    const {width:w,height:h}=this.scale;
    const isBedroom=this.room==='bedroom';
    const curtain=this.add.image(w*(isBedroom?.36:.48),h*.29,'curtain-open');
    curtain.setDisplaySize(w*.22,h*.29).setDepth(1.4).setInteractive({useHandCursor:true});
    this.touch.add(curtain);this.curtain=curtain;this.curtainClosed=false;
    curtain.on('pointerdown',()=>{this.drag={node:curtain,action:'curtain-drag',x:curtain.x,y:curtain.y}});
    if(isBedroom)return;
    const chest=this.add.image(w*.15,h*.68,'chest-closed').setDisplaySize(h*.16,h*.13).setDepth(3).setInteractive({useHandCursor:true});
    this.touch.add(chest);this.chest=chest;this.chestOpen=false;
    chest.on('pointerdown',()=>this.callback('box'));
  }
  toggleCurtain(){
    if(!this.curtain?.active)return;
    const {width:w,height:h}=this.scale;
    this.curtainClosed=!this.curtainClosed;
    this.curtain.setTexture(this.curtainClosed?'curtain-closed':'curtain-open').setDisplaySize(w*.22,h*.29);
    this.roomLights.curtain=this.curtainClosed;
    this.filter.setAlpha((this.curtainClosed?.23:0)+(this.roomLights.light?.27:0));
  }
  toggleChest(){
    if(!this.chest?.active)return;
    this.chestOpen=!this.chestOpen;
    const h=this.scale.height;
    this.chest.setTexture(this.chestOpen?'chest-open':'chest-closed').setDisplaySize(h*.16,h*.13).setAlpha(.8);
    this.tweens.add({targets:this.chest,alpha:1,duration:180});
    this.chestToy?.destroy();
    if(!this.chestOpen)return;
    const x=this.chest.x,y=this.chest.y-h*.045;
    const toy=this.add.image(x,y,'bear').setDisplaySize(h*.095,h*.095).setDepth(4).setInteractive({useHandCursor:true});
    this.touch.add(toy);this.chestToy=toy;
    toy.on('pointerdown',()=>{this.drag={node:toy,action:'hug',key:'bear',x,y};toy.setDepth(6)});
  }
  toggleFridge(){
    const {fridge}=this;
    if(!fridge?.active||this.fridgeMoving)return;
    this.fridgeMoving=true;this.fridgeOpen=!this.fridgeOpen;
    const w=this.scale.width,h=this.scale.height;
    fridge.setTexture(this.fridgeOpen?'fridge-open':'fridge-closed');
    fridge.x=w*(this.fridgeOpen?.151:.106);
    fridge.setDisplaySize(w*(this.fridgeOpen?.28:.19),h*.51).setAlpha(.72);
    this.tweens.add({targets:fridge,alpha:1,duration:190,onComplete:()=>{this.fridgeMoving=false}});
    if(this.fridgeOpen){
      const x=this.scale.width*.16,y=this.scale.height*.50;
      const food=this.add.image(x,y,'berry').setDisplaySize(this.size*.17,this.size*.17).setDepth(5).setInteractive({useHandCursor:true});
      food.on('pointerdown',()=>{this.drag={node:food,action:'eat',key:'berry',x,y};food.setDepth(6)});
      this.touch.add(food);this.fridgeFood=food;
    }else this.fridgeFood?.destroy();
  }
  updatePour(x,y){
    const cup=this.cup;
    this.pouring=Math.abs(x-cup.x)<this.size*.24&&y<cup.y&&cup.y-y<this.size*.54;
    this.drag.node.angle=this.pouring?-38:0;
  }
  endPour(){
    const {node,x,y}=this.drag;
    this.pouring=false;node.setDepth(4).setAngle(0);this.stream?.clear();
    this.tweens.add({targets:node,x,y,duration:210});
  }
  restoreFurniture(){
    for(const item of state.pet.furniture?.[this.room]||[])this.furnish(item);
  }
  furnish(item){
    if(!this.room||!this.textures.exists(item.key))return;
    const h=this.scale.height,w=this.scale.width;
    const [fw,fh]=furnitureSizes[item.key]||furnitureSizes.bear;
    const node=this.add.image(item.x*w,item.y*h,item.key).setDisplaySize(Math.min(w*.42,h*fw),h*fh).setDepth(2.5).setInteractive({useHandCursor:true});
    this.touch.add(node);
    node.on('pointerdown',()=>{this.drag={node,action:'furnish',x:node.x,y:node.y};node.setDepth(6)});
    node.placement=item;
  }
  finishPlacement(node,x,y){
    const w=this.scale.width,h=this.scale.height;
    const placement=node.placement;
    const margin=node.displayWidth/(2*w);
    placement.x=Phaser.Math.Clamp(x/w,margin,1-margin);
    placement.y=Phaser.Math.Clamp(y/h,.30,.87-node.displayHeight/(2*h));
    node.setPosition(placement.x*w,placement.y*h).setDepth(2.5);
    this.callback('placement');
  }
  prop([key,name,action,x,y]){
    const w=this.scale.width,h=this.scale.height;
    const px=w*x,py=h*y;
    const scale=Math.max(42,Math.min(90,h*.11,w*.16));
    const node=key?this.add.image(px,py,key).setDisplaySize(scale,scale):this.add.text(px,py,name,{fontFamily:'system-ui',fontSize:Math.max(12,Math.min(17,w/80))+'px',backgroundColor:'#fff2df',color:'#583754',padding:{x:9,y:5}}).setOrigin(.5);
    this.touch.add(node.setInteractive({useHandCursor:true}).setDepth(3));
    node.on('pointerdown',()=>{
      if(this.miniUpdate)return;
      if(!key){this.callback(action,key);return}
      this.drag={node,key,action,x:px,y:py};node.setDepth(6);
    });
    if(key){
      const caption=this.add.text(px,py+scale*.53,name,{fontFamily:'system-ui',fontSize:'12px',color:'#fff7df',stroke:'#4e3a49',strokeThickness:4}).setOrigin(.5).setDepth(3);
      this.touch.add(caption);
    }
  }
  refreshLook(){
    if(!this.look)return;
    this.look.removeAll(true);
    const {style,dress,decor,blush,makeup,hat,bottom,shoes}=state.pet.look,s=this.size;
    const key=style==='season'?'coat':style;
    if(this.textures.exists(key)&&clothes.includes(style)&&style!=='none'){
      const leg=['pants','shoes','skirt'].includes(style);
      const item=this.add.image(s*.12,s*(leg?.37:.26),key).setDisplaySize(s*(leg?.45:.57),s*(leg?.28:.46));
      if(/^#[a-f0-9]{6}$/i.test(dress)&&dress!=='#f4a9ca')item.setTint(Phaser.Display.Color.HexStringToColor(dress).color);
      this.look.add(item);
    }
    if(bottom&&this.textures.exists(bottom))this.look.add(this.add.image(s*.12,s*.34,bottom).setDisplaySize(s*.46,s*.27));
    if(shoes)this.look.add(this.add.image(s*.12,s*.45,'shoes').setDisplaySize(s*.40,s*.15));
    const g=this.add.graphics();
    if(makeup||blush!=='#f5a5b5'){
      const color=Phaser.Display.Color.HexStringToColor(blush||'#f5a5b5').color;
      if(makeup==='립스틱')g.fillStyle(color,.67).fillEllipse(s*.106,-s*.12,s*.071,s*.027);
      else if(makeup==='아이섀도'||makeup==='눈 주변 장식')for(const x of [-.018,.239])g.fillStyle(color,.67).fillEllipse(s*x,-s*.284,s*.079,s*.029);
      else for(const x of [-.045,.265])g.fillStyle(color,.54).fillEllipse(s*x,-s*.153,s*.084,s*.049);
      if(['얼굴 반짝이','얼굴 스티커'].includes(makeup))for(const x of [-.06,.29])g.fillStyle(0xfff2ae,.9).fillCircle(s*x,-s*.17,s*.024);
    }
    this.look.add(g);
    const parts=decor.length?decor:hat==='bow'?[{key:'bow',x:.21,y:-.42,size:.23,angle:0}]:[];
    for(const p of parts)if(this.textures.exists(p.key)){
      this.look.add(this.add.image(s*p.x,s*p.y,p.key).setDisplaySize(s*p.size,s*p.size).setAngle(p.angle));
    }
  }
  placeProp(key,x,y){
    const size=this.size*.29;
    const node=this.add.image(x,y,key).setDisplaySize(size,size).setDepth(1.5);
    this.effects.add(node);
    this.tweens.add({targets:node,alpha:0,delay:2300,duration:500,onComplete:()=>node.destroy()});
  }
  cover(){
    this.blanket?.destroy();
    this.blanket=this.add.image(this.actor.x,(this.poseY??this.baseY)+this.size*.28,'quilt').setDisplaySize(this.size*.85,this.size*.56).setDepth(4);
    this.blanketScales=[this.blanket.scaleX,this.blanket.scaleY];this.effects.add(this.blanket);
  }
  near(x,y,tolerance){return !!this.actor && Math.abs(x-this.actor.x)<this.size*tolerance && Math.abs(y-this.actor.y)<this.size*tolerance}
  react(name,duration=1000){
    this.action=name;this.until=this.time.now+duration;
  }
  walk(x){
    const dest=Phaser.Math.Clamp(x,this.scale.width*.25,this.scale.width*.75);
    this.react(Math.abs(dest-this.actor.x)>this.size?'run':'walk',620);
    this.tweens.killTweensOf(this.actor);
    this.tweens.add({targets:this.actor,x:dest,duration:580,ease:'Sine.InOut'});
    this.tweens.add({targets:this.shadow,x:dest,duration:580,ease:'Sine.InOut'});
  }
  sparks(x,y,color='#ffe79c',n=11){
    for(let i=0;i<n;i++){
      const c=this.add.circle(x,y,Phaser.Math.Between(2,5),Phaser.Display.Color.HexStringToColor(color).color).setDepth(8);
      this.effects.add(c);
      this.tweens.add({targets:c,x:x+Phaser.Math.Between(-90,90),y:y+Phaser.Math.Between(-100,22),alpha:0,duration:Phaser.Math.Between(370,880),onComplete:()=>c.destroy()});
    }
  }
  makeBubble(x,y){
    if(this.bubbles.length>=48)this.bubbles.shift().destroy();
    const c=this.add.circle(x,y,Phaser.Math.Between(6,13),0xe5f8ff,.57).setStrokeStyle(1,0xffffff,.89).setDepth(5);
    this.effects.add(c);this.bubbles.push(c);
  }
  fish(){
    const w=this.scale.width,h=this.scale.height;
    const fish=this.add.image(w*.14,h*.48,'fish').setDisplaySize(h*.095,h*.06).setDepth(4).setAlpha(0);
    this.effects.add(fish);
    this.tweens.add({targets:fish,x:w*.29,y:h*.43,alpha:1,duration:700,ease:'Sine.Out',onComplete:()=>{
      this.tweens.add({targets:fish,x:w*.37,y:h*.50,alpha:0,duration:1000,ease:'Sine.In',onComplete:()=>fish.destroy()});
    }});
  }
  garden(){
    this.plants?.forEach(p=>{if(p.active)p.destroy()});this.plants=[];
    for(const [i,p] of Object.entries(state.pet.garden)){
      const plant=this.add.image(this.scale.width*(.36+Number(i)*.07),this.scale.height*.84,p.mature?'flower':'seed').setDisplaySize(42,42).setDepth(4);
      this.touch.add(plant);this.plants.push(plant);
    }
  }
  update(ms,delta){
    if(!this.pet?.active)return;
    this.miniUpdate?.(ms,delta);
    const t=ms/1000,s=this.size;
    const a=this.time.now<this.until?this.action:state.pet.sleep?'sleep':state.pet.stats[4]<32?'tired':'idle';
    const bop=['jump','joy','dance','run','walk','swing','stretch','surprise'].includes(a);
    this.actor.y=(this.poseY??this.baseY)-(bop?Math.abs(Math.sin(t*(a==='walk'?9:12)))*s*.12:Math.sin(t*2)*s*.009);
    this.actor.rotation=['pet','dance','swing','blush'].includes(a)?Math.sin(t*8)*.085:0;
    this.actor.setScale(1+Math.sin(t*2)*.013,1+Math.sin(t*2)*.017);
    if (this.miniFriend) {
      this.shadow.x = this.actor.x;
      return;
    }
    if(this.blanket?.active)this.blanket.setScale(this.blanketScales[0],this.blanketScales[1]*(1+Math.sin(t*2)*.026));
    const clapping=a==='clap';
    const beat=(1+Math.cos(t*22))/2;
    this.clapMask.clear();
    if(clapping){
      this.clapMask.fillStyle(0xe6b78e).fillEllipse(-s*.036,s*.124,s*.099,s*.11);
      this.clapMask.fillEllipse(s*.194,s*.152,s*.115,s*.12);
    }
    this.paws.forEach((paw,i)=>{
      paw.setVisible(clapping);
      if(clapping)paw.setPosition((i?-1:1)*s*(.02+.09*beat),-s*(.07+beat*.03)).setAngle((i?-1:1)*beat*13);
    });
    this.ears.forEach((ear,i)=>{ear.rotation=Math.sin(t*4+i*1.4)*.013+(a==='surprise'?(i?-.045:.045):0)});
    this.face.clear();
    if(this.gaze!==null && ['open','idle'].includes(a)){
      const dx=Phaser.Math.Clamp((this.gaze-this.actor.x)/s,-.018,.018)*s;
      for(const [x,y] of [[-.013,-.191],[.198,-.207]]){
        this.face.fillStyle(0x4d281c).fillEllipse(x*s,y*s,s*.068,s*.065);
        this.face.fillStyle(0xfff6dc).fillCircle(x*s+dx,(y-.012)*s,s*.012);
      }
    }
    if(this.pouring&&this.cup?.active){
      const cup=this.cup;
      this.cupFill=Math.min(1,this.cupFill+delta/850);
      this.stream.clear();
      if(this.cupFill<1)this.stream.lineStyle(3,0x9de9fd,.85).lineBetween(this.drag.node.x+s*.055,this.drag.node.y,cup.x,cup.y);
      else if(cup.texture.key!=='water'){cup.setTexture('water').setDisplaySize(this.scale.height*.106,this.scale.height*.106);this.sparks(cup.x,cup.y,'#c9f2fc',6)}
    }
    if(a==='sleep'||a==='pet'||a==='joy'||a==='clap'||a==='tired'||t%4.7>4.52){
      for(const [x,y] of [[-.013,-.191],[.198,-.207]]){
        const eyeY=y*s;
        this.face.fillStyle(0xdf9b70,1).fillEllipse(x*s,eyeY,s*.103,s*.094);
        this.face.lineStyle(s*.009,0x623e31,1).beginPath().arc(x*s,eyeY-s*.023,s*.035,.25,2.88,false).strokePath();
      }
    }
    if(a==='swallow'){
      this.actor.setScale(1,1+Math.sin(Math.PI*Phaser.Math.Clamp(1-(this.until-this.time.now)/260,0,1))*.026);
      this.face.fillStyle(0xeac096).fillEllipse(s*.109,-s*.121,s*.092,s*.052);
      this.face.lineStyle(s*.008,0x815040).lineBetween(s*.081,-s*.119,s*.135,-s*.119);
    }
    if(['chew','open','sip','surprise'].includes(a)){
      const h=a==='chew'?(Math.sin(t*18)+2)*s*.023:s*.068;
      this.face.fillStyle(0xe8b38a).fillEllipse(s*.109,-s*.145,s*.12,s*.09);
      this.face.fillStyle(0x743a39).fillEllipse(s*.109,-s*.145,s*.079,h);
    }
  }
}
export function mount(){
  return new Promise(resolve=>{
    const game=new Phaser.Game({type:Phaser.CANVAS,parent:'world',backgroundColor:'#392a43',scale:{mode:Phaser.Scale.RESIZE,width:innerWidth,height:innerHeight},render:{antialias:true},scene:Playfield});
    game.events.once('momo-ready',resolve);
  });
}
