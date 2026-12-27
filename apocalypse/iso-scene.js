import Phaser from 'phaser';
import {project,unproject,cameraView,HALF_W,HALF_H} from './iso-layout.js';
import {createEnvironment} from './iso-environment.js';
import terrain from './assets/terrain.webp';
import matthias from './assets/matthias.webp';
import iria from './assets/iria.webp';
import vega from './assets/vega.webp';
import bruno from './assets/bruno.webp';
import mara from './assets/mara.webp';
import creature from './assets/creature.webp';
import generator from './assets/generator.webp';
import pump from './assets/pump.webp';
import crate from './assets/crate.webp';
const assets={matthias,iria,vega,bruno,mara,creature,generator,pump,crate};
const cells=(map)=>map.flatMap((row,y)=>[...row].map((symbol,x)=>({x,y,symbol})));
const shade=(color,delta)=>{
 const clamp=n=>Math.min(255,Math.max(0,n));
 return (clamp((color>>16)+delta)<<16)|(clamp(((color>>8)&255)+delta)<<8)|clamp((color&255)+delta);
};
const diamond=(x,y,w=HALF_W,h=HALF_H)=>[{x,y:y-h},{x:x+w,y},{x,y:y+h},{x:x-w,y}];
function poly(g,points,color,alpha=1){g.fillStyle(color,alpha).fillPoints(points,true);}
function outline(g,points,color,alpha=1,width=1){g.lineStyle(width,color,alpha).strokePoints(points,true);}
function block(g,p,w,h,height,color){
 const bottom=diamond(p.x,p.y,w,h),top=bottom.map(v=>({x:v.x,y:v.y-height}));
 poly(g,[top[3],top[2],bottom[2],bottom[3]],shade(color,-39));
 poly(g,[top[2],top[1],bottom[1],bottom[2]],shade(color,-60));
 poly(g,top,color);outline(g,top,shade(color,35),.52);
 return {bottom,top};
}
const NPC_ASSET={I:'iria',V:'vega',B:'bruno',C:'mara'};
const npcNames={I:'Iria',V:'Vega',B:'Bruno',C:'Mara'};
const labels={S:'Suministros',G:'Generador',B:'Litera',T:'Mercader',E:'Salida',P:'Bomba',R:'Taller'};
export function createIsoView(host,onSelect,onStatus=()=>{}){
 let model=null,mode='fit',scene=null,ready=false,failed=false,visible=true;
 const setStatus=(value)=>{host.dataset.status=value;onStatus(value);};
 setStatus('loading');
 class MapScene extends Phaser.Scene{
  constructor(){super('apocalypse-map');}
  preload(){
   for(const [name,url] of Object.entries(assets))this.load.image(name,url);
   this.load.image('terrain-atlas',terrain);
   this.load.on('loaderror',file=>{if(file.key!=='terrain-atlas'){failed=true;setStatus('error');}});
  }
  create(){
   if(failed)return;
   scene=this;this.map=null;this.objects=[];this.targets=[];this.playerVisual=null;
   this.environment=createEnvironment(this,'terrain-atlas');
   this.hover=this.add.graphics().setDepth(-2);
   this.marker=this.add.graphics().setDepth(-1);
   this.input.on('pointermove',pointer=>this.highlight(pointer));
   this.input.on('pointerdown',pointer=>{this.down={x:pointer.x,y:pointer.y};});
   this.input.on('pointerup',pointer=>{
    if(!this.down||Math.hypot(pointer.x-this.down.x,pointer.y-this.down.y)>12)return;
    this.down=null;this.select(pointer);
   });
   this.input.on('gameout',()=>this.hover.clear());
   this.scale.on('resize',()=>{if(model&&visible)this.layoutCamera();});
   ready=true;setStatus('ready');if(model&&visible)this.paint();
  }
  worldPoint(pointer){
   return this.cameras.main.getWorldPoint(pointer.x,pointer.y);
  }
  tileAt(pointer){
   const p=this.worldPoint(pointer);
   return unproject(p.x,p.y,model.map.length);
  }
  allowed(x,y){
   return Boolean(model?.active&&model.map[y]?.[x]!==undefined&&model.canSelect(x,y));
  }
  hitTarget(pointer){
   const p=this.worldPoint(pointer);
   return this.targets.slice().reverse().find(t=>t.bounds.contains(p.x,p.y)&&this.allowed(t.x,t.y));
  }
  highlight(pointer){
   this.hover.clear();if(!model||!visible)return;
   const t=this.hitTarget(pointer)||this.tileAt(pointer);
   if(!this.allowed(t.x,t.y))return;
   const p=project(t.x,t.y,model.map.length),d=diamond(p.x,p.y);
   poly(this.hover,d,0xd7b777,.24);outline(this.hover,d,0xf5d795,.9,2);
  }
  select(pointer){
   if(!model||!visible)return;
   const t=this.hitTarget(pointer)||this.tileAt(pointer);
   if(this.allowed(t.x,t.y))onSelect(t.x,t.y);
  }
  layoutCamera(){
   if(!model)return;
   const {width,height}=this.scale.gameSize;
   if(width<1||height<1)return;
   const v=cameraView(width,height,model.map[0].length,model.map.length,model.player,mode);
   const cam=this.cameras.main;cam.setZoom(v.zoom);cam.centerOn(v.cx,v.cy);
   host.dataset.camera=JSON.stringify({...v,width,height,rows:model.map.length});
  }
  clearObjects(){
   this.objects.forEach(o=>{this.tweens.killTweensOf(o);o.destroy();});this.objects=[];this.targets=[];
  }
  track(o,depth){o.setDepth(depth);this.objects.push(o);return o;}
  sprite(t,key,height,depth,label,role='prop',tint=null){
   const p=project(t.x,t.y,model.map.length);
   const shadow=this.add.ellipse(p.x,p.y+2,role==='actor'?29:44,role==='actor'?12:19,0x11110c,.38);
   this.track(shadow,depth);
   const img=this.add.image(p.x,p.y+2,key).setOrigin(.5,1);
   img.setScale(height/img.height);if(tint!==null)img.setTint(tint);
   this.track(img,depth+1);
   if(label&&(role==='actor'||t.x!==model.player.x||t.y!==model.player.y))this.label(p.x,p.y-height-4,label,role==='enemy'?'#ffb1a0':'#f0e2bd',depth+4);
   if(this.allowed(t.x,t.y)&&role!=='actor'){
    this.targets.push({x:t.x,y:t.y,bounds:img.getBounds()});
   }
   return img;
  }
  label(x,y,label,color,depth){
   this.track(this.add.text(x,y,label,{fontFamily:'system-ui,sans-serif',fontSize:'14px',fontStyle:'bold',color,stroke:'#111610',strokeThickness:4,padding:{x:2,y:1}}).setOrigin(.5,1),depth);
  }
  drawItem(t,p,depth){
   const {symbol}=t,r=model.region;
   if(symbol==='#')return;
   if(r==='colony'&&NPC_ASSET[symbol]){
    this.sprite(t,NPC_ASSET[symbol],78,depth,npcNames[symbol],'npc');return;
   }
   if(symbol==='S'||symbol==='R'){this.sprite(t,'crate',39,depth,labels[symbol],'prop',model.looted&&symbol==='S'?0x999999:null);return;}
   if(symbol==='G'){this.sprite(t,'generator',46,depth,labels.G,'prop',model.repaired?0xafffb2:null);return;}
   if(symbol==='P'){this.sprite(t,'pump',53,depth,labels.P,'prop',model.pumpWorking?0xb7e5b3:null);return;}
   if(symbol==='T'){this.sprite(t,'bruno',76,depth,labels.T,'npc');return;}
   if(symbol==='B'&&r==='shelter'){
    const g=this.track(this.add.graphics(),depth);
    block(g,p,29,13,9,0x6d6451);block(g,{x:p.x-12,y:p.y-5},10,6,12,0xa6a38f);
    this.label(p.x,p.y-21,'Litera','#ded6bc',depth+4);return;
   }
   if(symbol==='E'){
    const g=this.track(this.add.graphics(),depth);
    outline(g,diamond(p.x,p.y,HALF_W-4,HALF_H-3),0xaed09b,.9,2);
    poly(g,diamond(p.x,p.y,HALF_W-4,HALF_H-3),0x6dbd7d,.24);
    this.label(p.x,p.y-13,r==='field'?'Colonia 17':'Salida','#b6e2ae',depth+4);
   }
   if(r==='shelter'&&!model.repaired&&t.x===6&&t.y===3){
    const g=this.track(this.add.graphics(),depth);
    block(g,p,HALF_W-3,HALF_H-3,37,0x866347);
    this.label(p.x,p.y-42,'Cerrada','#f1c49b',depth+4);
   }
  }
  paint(){
   const {map,region,player,enemy}=model;
   const changed=this.map!==map||this.region!==region;
   const previousPlayer=this.playerVisual;
   if(changed){
    this.hover.clear();
    const environment=this.environment.paint(map,region);
    host.dataset.environment=environment.art;
    host.dataset.environmentBuilds=environment.builds;
    this.map=map;this.region=region;
   }
   this.environment.updateLights(model);
   this.clearObjects();
   this.marker.clear();
   const p=project(player.x,player.y,map.length);
   poly(this.marker,diamond(p.x,p.y,HALF_W-5,HALF_H-3),0xe5bd66,.39);
   outline(this.marker,diamond(p.x,p.y,HALF_W-5,HALF_H-3),0xffd789,.95,2);
   const sorted=cells(map).sort((a,b)=>a.x+a.y-b.x-b.y||a.x-b.x);
   for(const t of sorted)this.drawItem(t,project(t.x,t.y,map.length),(t.x+t.y)*20);
   if(enemy&&enemy.hp>0){
    const depth=(enemy.x+enemy.y)*20+10;
    this.sprite(enemy,'creature',53,depth,'Criatura','enemy');
    const e=project(enemy.x,enemy.y,map.length),g=this.track(this.add.graphics(),depth+8);
    g.fillStyle(0x381c1c,1).fillRect(e.x-23,e.y-82,46,5);
    g.fillStyle(0xc96751,1).fillRect(e.x-23,e.y-82,46*Math.min(1,enemy.hp/45),5);
   }
   const depth=(player.x+player.y)*20+10;
   const actor=this.sprite(player,'matthias',82,depth,'Matthias','actor',model.alive?null:0x888888);
   // A short visual interpolation only; authoritative moves and AP remain in rules.js.
   if(!changed&&previousPlayer&&(previousPlayer.x!==player.x||previousPlayer.y!==player.y)){
    const old=project(previousPlayer.x,previousPlayer.y,map.length);
    actor.setFlipX(p.x<old.x);
    actor.setPosition(p.x+(old.x-p.x)*.18,p.y+2+(old.y-p.y)*.18);
    this.tweens.add({targets:actor,x:p.x,y:p.y+2,duration:150,ease:'Sine.Out'});
   }
   this.playerVisual={...player};
   this.targets.sort((a,b)=>a.x+a.y-b.x-b.y);
   this.layoutCamera();host.dataset.region=region;host.dataset.player=player.x+','+player.y;
  }
 }
 let game;
 try{
  game=new Phaser.Game({type:Phaser.CANVAS,parent:host,backgroundColor:'#171b17',
   width:Math.max(1,host.clientWidth),height:Math.max(1,host.clientHeight),scene:MapScene,
   scale:{mode:Phaser.Scale.RESIZE},render:{antialias:true,pixelArt:false},audio:{noAudio:true},banner:false});
 }catch(e){failed=true;setStatus('error');}
 const observer=new ResizeObserver(()=>{
  if(!game||!visible||host.clientWidth<1||host.clientHeight<1)return;
  if(game.scale.gameSize.width!==host.clientWidth||game.scale.gameSize.height!==host.clientHeight)game.scale.resize(host.clientWidth,host.clientHeight);
 });
 observer.observe(host);
 return {
  update(next){model=next;if(ready&&visible)scene.paint();},
  setMode(next){mode=next;if(ready&&visible)scene.layoutCamera();},
  setVisible(next){
   visible=next;
   if(!game)return;
   if(next){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);if(game.scale.gameSize.width!==w||game.scale.gameSize.height!==h)game.scale.resize(w,h);if(ready&&model)scene.paint();}
  },
  destroy(){observer.disconnect();game?.destroy(true);}
 };
}
