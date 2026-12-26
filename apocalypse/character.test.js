import test from 'node:test';
import assert from 'node:assert/strict';
import {character,reward,train,effects,ATTRIBUTE_CAP} from './character.js';
import {rules} from './world.js';
const action=(s,type,extra={})=>rules.act(s,{type,...extra});
const move=(s,x,y)=>action(s,'move',{x,y});
test('allocation immutable, bounded, and only valid attributes',()=>{
 const s=character(),a=train(s,'charisma'),b=train(a,'technique');
 assert.equal(s.points,2);assert.equal(a.attributes.charisma,6);assert.equal(b.points,0);
 assert.equal(train(b,'survival'),b);assert.equal(train(a,'charisma'),a);assert.equal(train(s,'__proto__'),s);
 assert.equal(train({...s,attributes:{...s.attributes,technique:ATTRIBUTE_CAP}},'technique').points,2);
});
test('real rewards cannot be farmed and trained stats change outcomes',()=>{
 let s=rules.initial();s=action(s,'train',{key:'technique'});s=action(s,'train',{key:'charisma'});
 s=move(s,3,1);s=action(s,'search');assert.equal(s.xp,10);assert.equal(action(s,'search').xp,10);
 s=move(s,3,3);const n=s.steps;s=action(s,'repair');assert.equal(s.steps,n+1);assert.equal(s.xp,30);
 assert.equal(action(s,'repair').xp,30);s=move(s,9,5);const water=s.water;
 s=action(s,'trade');assert.equal(s.water,water+3);assert.equal(s.level,2);assert.equal(s.points,1);assert.equal(action(s,'trade').xp,40);
 s=move(s,9,6);s=action(s,'leave');assert.equal(s.xp,70);assert.equal(action(s,'leave').xp,70);
});
test('survival recovery and level jumps',()=>{
 const s=train(character(),'survival');assert.equal(effects(s).recovery,45);
 assert.equal(reward(s,85).points,3);assert.equal(reward(s,85).level,3);
 let w=action(rules.initial(),'train',{key:'survival'});w={...w,thirst:70};assert.equal(action(w,'drink').thirst,25);
});
