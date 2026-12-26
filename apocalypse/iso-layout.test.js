import test from 'node:test';
import assert from 'node:assert/strict';
import {project,unproject,worldBounds,cameraView,HALF_W,HALF_H} from './iso-layout.js';
test('all tile centers round-trip on both map dimensions',()=>{
 for(const rows of [8,10])for(let y=0;y<rows;y++)for(let x=0;x<12;x++){
  const p=project(x,y,rows);assert.deepEqual(unproject(p.x,p.y,rows),{x,y});
  assert.deepEqual(unproject(p.x+HALF_W*.15,p.y+HALF_H*.15,rows),{x,y});
 }
});
test('fit and focus cameras stay within sane scale on desktop and phone',()=>{
 for(const [w,h] of [[900,500],[375,320]]){
  const b=worldBounds(12,10),fit=cameraView(w,h,12,10,{x:1,y:8});
  assert.ok(b.width*fit.zoom<=w+1e-8&&b.height*fit.zoom<=h+1e-8);
  assert.equal(fit.cx,b.width/2);
  const focus=cameraView(w,h,12,10,{x:1,y:8},'focus');
  assert.ok(focus.zoom>=fit.zoom);assert.ok(Number.isFinite(focus.cx)&&Number.isFinite(focus.cy));
 }
});
