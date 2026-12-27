import {HALF_W,HALF_H,project,worldBounds} from './iso-layout.js';

// Visual material assignment only. Nothing here is consulted by pathfinding,
// interaction, combat or action-log replay.
export const MATERIALS=['concrete','asphalt','soil','gravel','brick','stone'];
const FALLBACK={
 concrete:'#666d66',asphalt:'#464844',soil:'#8b7453',
 gravel:'#8f826b',brick:'#75604d',stone:'#89877a'
};
export const REGION_ART={
 shelter:{background:['#303631','#141b19'],floorShade:'rgba(22,39,35,.23)',wall:'concrete'},
 field:{background:['#544637','#211e19'],floorShade:'rgba(91,61,24,.10)',wall:'stone'},
 colony:{background:['#4b4032','#211f18'],floorShade:'rgba(72,49,22,.13)',wall:'brick'}
};
export function visualSeed(x,y,salt=0){
 let n=(Math.imul(x+41,374761393)^Math.imul(y+71,668265263)^Math.imul(salt+1,1442695041))>>>0;
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967296;
}
export function tileArt(region,map,x,y){
 const symbol=map[y][x],wall=symbol==='#',variant=Math.floor(visualSeed(x,y,1)*4);
 let material='concrete';
 if(region==='field')material=y===3?'asphalt':(x>=4&&x<=6&&(y===1||y===5)||(x===3||x===7)&&(y===2||y===4))?'gravel':'soil';
 if(region==='colony')material=symbol==='='?'gravel':y<4&&x>=7||y>=5&&x<4?'concrete':'soil';
 if(region==='shelter'&&y===3)material='asphalt';
 if(wall)material=REGION_ART[region].wall;
 const closeToWall=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>map[y+dy]?.[x+dx]==='#');
 const front=x===map[0].length-1||y===map.length-1;
 const height=wall?(front?9:region==='field'?13+Math.floor(visualSeed(x,y,3)*12):35):0;
 let decal=null;
 if(symbol==='.'&&visualSeed(x,y,4)>.53){
  if(region==='field'&&material==='soil')decal=closeToWall?'rubble':'scrub';
  if(region==='shelter')decal=closeToWall?'damp':visualSeed(x,y,5)>.7?'grate':null;
  if(region==='colony')decal=closeToWall?'rubble':material==='concrete'?'damp':'scrub';
 }
 return {symbol,material,variant,height,decal,closeToWall};
}
const rgba=(r,g,b,a)=>`rgba(${r},${g},${b},${a})`;

// Atlas coordinates are one rectangular cell per material, 2 columns × 3 rows.
// Draw into a normalized square then project its two axes into the world plane.
function surface(ctx,source,material,variant,o,u,v,shade,detail){
 ctx.save();
 ctx.transform(u.x,u.y,v.x,v.y,o.x,o.y);
 ctx.fillStyle=FALLBACK[material];
 ctx.fillRect(0,0,1,1);
 if(source){
  const i=MATERIALS.indexOf(material),cw=source.width/2,ch=source.height/3;
  // Crop the inner part of the material, avoiding atlas seams. Mirror different
  // cells to reduce repetition without generating unbounded texture variants.
  ctx.save();
  ctx.translate(variant&1?1:0,variant&2?1:0);
  ctx.scale(variant&1?-1:1,variant&2?-1:1);
  ctx.drawImage(source,(i%2+.035)*cw,(Math.floor(i/2)+.035)*ch,cw*.93,ch*.93,0,0,1,1);
  ctx.restore();
 }
 if(shade){ctx.fillStyle=shade;ctx.fillRect(0,0,1,1);}
 detail?.(ctx);
 ctx.restore();
}
function decal(ctx,art,x,y,region){
 // Thin, flat ground decals. They never add obstacles or hit targets.
 if(art.closeToWall){
  const g=ctx.createRadialGradient(.5,.5,.21,.5,.5,.7);
  g.addColorStop(0,'rgba(12,13,10,0)');g.addColorStop(1,'rgba(12,13,10,.21)');
  ctx.fillStyle=g;ctx.fillRect(0,0,1,1);
 }
 if(art.material==='concrete'){
  ctx.strokeStyle='rgba(15,21,17,.32)';ctx.lineWidth=.016;
  ctx.strokeRect(.009,.009,.982,.982);
 }
 if(art.material==='asphalt'&&region==='field'&&y===3&&x%2===0&&art.symbol!== '#'){
  ctx.fillStyle='rgba(185,169,123,.36)';ctx.fillRect(.18,.48,.54,.035);
 }
 const at=(i)=>.18+visualSeed(x,y,11+i)*.64;
 if(art.decal==='damp'){
  const dx=at(0),dy=at(1),g=ctx.createRadialGradient(dx,dy,0,dx,dy,.29);
  g.addColorStop(0,'rgba(22,36,31,.45)');g.addColorStop(1,'rgba(22,36,31,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,1,1);
 }
 if(art.decal==='grate'){
  ctx.fillStyle='#353b36';ctx.fillRect(.33,.31,.34,.38);
  ctx.strokeStyle='#7c8174';ctx.lineWidth=.017;ctx.strokeRect(.33,.31,.34,.38);
  ctx.strokeStyle='#171d1a';ctx.lineWidth=.027;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(.37,.36+i*.07);ctx.lineTo(.63,.36+i*.07);ctx.stroke();}
 }
 if(art.decal==='scrub'||art.decal==='rubble'){
  for(let i=0;i<6;i++){
   const dx=at(i*2),dy=at(i*2+1),size=.025+visualSeed(x,y,31+i)*.055;
   ctx.fillStyle=rgba(44,37,25,.45);ctx.beginPath();ctx.ellipse(dx+.018,dy+.025,size*1.35,size,.2,0,Math.PI*2);ctx.fill();
   if(art.decal==='rubble'){
    ctx.fillStyle=i%2?'#8f8775':'#b0a48b';ctx.beginPath();ctx.moveTo(dx-size,dy);
    ctx.lineTo(dx,dy-size);ctx.lineTo(dx+size,dy-size*.2);ctx.lineTo(dx+size*.5,dy+size);ctx.closePath();ctx.fill();
   }else{
    ctx.strokeStyle=i%2?'#8c8151':'#c0aa71';ctx.lineWidth=.018;ctx.beginPath();
    ctx.moveTo(dx,dy);ctx.lineTo(dx-size*.75,dy-size*1.7);ctx.moveTo(dx,dy);ctx.lineTo(dx+size*.9,dy-size*1.1);ctx.stroke();
   }
  }
 }
}
function canvasTexture(scene,key,width,height,draw){
 const texture=scene.textures.createCanvas(key,width,height);
 const ctx=texture.getContext();
 draw(ctx);texture.refresh();
 return texture;
}
function drawGround(ctx,source,map,region,bounds){
 const theme=REGION_ART[region],g=ctx.createRadialGradient(bounds.width*.5,bounds.height*.5,20,bounds.width*.5,bounds.height*.5,Math.min(bounds.width,bounds.height)*.49);
 g.addColorStop(0,theme.background[0]);g.addColorStop(1,theme.background[1]);
 ctx.fillStyle=g;ctx.fillRect(0,0,bounds.width,bounds.height);
 for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
  const p=project(x,y,map.length),art=tileArt(region,map,x,y);
  surface(ctx,source,art.material,art.variant,{x:p.x,y:p.y-HALF_H},{x:HALF_W,y:HALF_H},{x:-HALF_W,y:HALF_H},theme.floorShade,
    c=>decal(c,art,x,y,region));
 }
}
function drawWall(ctx,source,art,region){
 const w=HALF_W-1,h=HALF_H-1,z=art.height,theme=REGION_ART[region];
 const left={x:1,y:h+1},front={x:w+1,y:2*h+1};
 const wallMaterial=theme.wall;
 surface(ctx,source,wallMaterial,art.variant,left,{x:w,y:h},{x:0,y:z},'rgba(12,18,15,.43)');
 surface(ctx,source,wallMaterial,art.variant,front,{x:w,y:-h},{x:0,y:z},'rgba(9,12,10,.62)');
 surface(ctx,source,region==='colony'?'stone':wallMaterial,art.variant,{x:w+1,y:1},{x:w,y:h},{x:-w,y:h},region==='shelter'?'rgba(26,38,33,.22)':'rgba(44,36,25,.10)');
 ctx.strokeStyle='rgba(235,224,193,.32)';ctx.lineWidth=.8;
 ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.lineTo(front.x,front.y);ctx.lineTo(2*w+1,h+1);ctx.stroke();
}

// One composited ground texture per region plus a bounded cache of wall
// variants. Static objects survive movement/turns; dynamic actors remain
// independently depth-sorted by the scene. The atlas is optional.
export function createEnvironment(scene,atlasKey){
 const source=scene.textures.exists(atlasKey)?scene.textures.get(atlasKey).getSourceImage():null;
 let objects=[],keys=[],builds=0;
 const remove=()=>{
  objects.forEach(o=>o.destroy());objects=[];
  keys.forEach(key=>scene.textures.remove(key));keys=[];
 };
 const track=(o,depth)=>{o.setDepth(depth);objects.push(o);};
 const light=scene.add.graphics().setDepth(-3);
 scene.events.once('shutdown',remove);
 return {
  paint(map,region){
   remove();builds++;
   scene.cameras.main.setBackgroundColor(REGION_ART[region].background[1]);
   const prefix='environment-'+builds+'-',bounds=worldBounds(map[0].length,map.length);
   const ground=prefix+'ground';
   canvasTexture(scene,ground,bounds.width,bounds.height,ctx=>drawGround(ctx,source,map,region,bounds));
   keys.push(ground);
   track(scene.add.image(0,0,ground).setOrigin(0),-10);
   const walls=new Map();
   for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
    const art=tileArt(region,map,x,y);
    if(!art.height)continue;
    const variant=art.height+'-'+art.variant;
    if(!walls.has(variant)){
     const key=prefix+'wall-'+variant;
     canvasTexture(scene,key,2*HALF_W,2*HALF_H+art.height,ctx=>drawWall(ctx,source,art,region));
     walls.set(variant,key);keys.push(key);
    }
    const p=project(x,y,map.length);
    track(scene.add.image(p.x,p.y+HALF_H,walls.get(variant)).setOrigin(.5,1),(x+y)*20);
   }
   return {art:source?'atlas':'fallback',builds};
  },
  updateLights(model){
   light.clear();
   const {map,region}=model;
   const glow=(x,y,color,strength)=>{
    const p=project(x,y,map.length);
    for(let i=8;i>=1;i--)light.fillStyle(color,strength/8).fillEllipse(p.x,p.y,108*i/8,55*i/8);
   };
   if(region==='shelter'){
    glow(3,3,model.repaired?0x9fe0bd:0xe09953,model.repaired?.20:.13);
    glow(9,5,0xd8b471,.12);
   }
   if(region==='colony'&&model.pumpWorking)glow(5,1,0x9fcfa7,.20);
  }
 };
}
