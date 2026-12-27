import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,REGION_ART,tileArt,visualSeed} from './iso-environment.js';
import {MAP} from './rules.js';
import {FIELD_MAP} from './field.js';
import {COLONY_MAP} from './colony.js';

test('each region uses distinct ground and wall materials',()=>{
 assert.equal(tileArt('shelter',MAP,2,1).material,'concrete');
 assert.equal(tileArt('field',FIELD_MAP,2,3).material,'asphalt');
 assert.equal(tileArt('colony',COLONY_MAP,2,4).material,'gravel');
 assert.deepEqual(Object.values(REGION_ART).map(t=>t.wall),['concrete','stone','brick']);
});
test('art decisions are deterministic, bounded and do not alter authored maps',()=>{
 for(const [region,map] of [['shelter',MAP],['field',FIELD_MAP],['colony',COLONY_MAP]]){
  const before=JSON.stringify(map);
  for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
   const art=tileArt(region,map,x,y);
   assert.deepEqual(art,tileArt(region,map,x,y));
   assert.ok(MATERIALS.includes(art.material));
   assert.ok(art.variant>=0&&art.variant<4);
   assert.equal(art.height>0,map[y][x]==='#');
   assert.ok(visualSeed(x,y,4)>=0&&visualSeed(x,y,4)<1);
   if(map[y][x]!=='.')assert.equal(art.decal,null);
   if(map[y][x]==='#'&&(x===map[0].length-1||y===map.length-1))assert.equal(art.height,9);
  }
  assert.equal(JSON.stringify(map),before);
 }
});
