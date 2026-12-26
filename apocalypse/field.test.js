import test from 'node:test';
import assert from 'node:assert/strict';
import {rules} from './world.js';
import {canStrike,fieldMovePreview} from './field.js';
const act=(s,type,extra={})=>rules.act(s,{type,...extra});
const move=(s,x,y)=>act(s,'move',{x,y});
function start(){
 let s=rules.initial();s=move(s,3,1);s=act(s,'search');s=move(s,3,3);s=act(s,'repair');s=move(s,9,6);s=act(s,'leave');
 assert.equal(s.escaped,true);return act(s,'continue');
}
test('second map preserves character and starts a turn encounter',()=>{
 let s=start();assert.equal(s.region,'field');assert.equal(s.field.mode,'explore');assert.equal(s.xp,60);
 s=move(s,5,3);assert.equal(s.field.mode,'combat');assert.equal(s.field.ap,6);assert.equal(s.field.order[0].side,'squad');
 assert.equal(act(s,'strike').field.ap,6);assert.equal(act(s,'drink').water,s.water); 
});
test('AP, enemy phase, victory XP once and arrival',()=>{
 let s=move(start(),5,3);s=move(s,7,3);assert.equal(s.field.ap,4);assert.equal(canStrike(s),true);
 s=act(s,'strike');s=act(s,'strike');assert.equal(s.field.ap,0);assert.equal(s.field.enemy.hp,15);
 assert.equal(act(s,'strike').field.enemy.hp,15);assert.equal(move(s,6,3).x,7);
 const hp=s.hp;s=act(s,'endTurn');assert.equal(s.hp,hp-12);assert.equal(s.field.ap,6);
 s=act(s,'strike');assert.equal(s.field.mode,'explore');assert.equal(s.xp,85);
 assert.equal(act(s,'strike').xp,85);s=move(s,10,6);s=act(s,'arrive');assert.equal(s.field.completed,true);
 assert.equal(move(s,1,1),s);
});
test('blocked movement, occupied tile and early exit denied',()=>{
 const s=start();assert.equal(fieldMovePreview(s,{x:4,y:2}),null);assert.equal(fieldMovePreview(s,{x:8,y:3}),null);
 assert.equal(act(s,'arrive').field.completed,false);
});
