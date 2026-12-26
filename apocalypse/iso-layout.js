// Projection is pure and deliberately independent of the game simulation.
export const TILE_W=80,TILE_H=40,HALF_W=TILE_W/2,HALF_H=TILE_H/2;
export function project(x,y,rows){
 return {x:(x-y+rows)*HALF_W+20,y:(x+y)*HALF_H+76};
}
export function unproject(x,y,rows){
 const a=(x-20)/HALF_W-rows,b=(y-76)/HALF_H;
 return {x:Math.round((a+b)/2)+0,y:Math.round((b-a)/2)+0};
}
export function worldBounds(cols,rows){
 return {width:(cols+rows)*HALF_W+40,height:(cols+rows)*HALF_H+116};
}
export function cameraView(width,height,cols,rows,player,mode='fit'){
 const bounds=worldBounds(cols,rows);
 const fit=Math.min(width/bounds.width,height/bounds.height);
 if(mode==='fit')return {zoom:fit,cx:bounds.width/2,cy:bounds.height/2};
 const p=project(player.x,player.y,rows),zoom=Math.min(1.65,Math.max(fit*1.5,width<500?.8:fit*1.6));
 // Center on actor (not on its feet) and keep the viewport within the level.
 const clamp=(n,lo,hi)=>lo>hi?(lo+hi)/2:Math.min(hi,Math.max(lo,n));
 return {zoom,cx:clamp(p.x,width/zoom/2,bounds.width-width/zoom/2),
  cy:clamp(p.y-25,height/zoom/2,bounds.height-height/zoom/2)};
}
