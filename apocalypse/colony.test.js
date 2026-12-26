import test from 'node:test';
import assert from 'node:assert/strict';
import {rules} from './world.js';
import {colonyJournal,dialogueOptions,servicePrices,COLONY_MAP} from './colony.js';
const act=(s,type,extra={})=>rules.act(s,{type,...extra});
const move=(s,x,y)=>act(s,'move',{x,y});
const choose=(s,id)=>act(s,'dialogueChoice',{id});
const talk=(s,npc)=>act(s,'talkNpc',{npc});
const steps=[
 {type:'move',x:3,y:1},{type:'search'},{type:'move',x:3,y:3},{type:'repair'},
 {type:'move',x:9,y:6},{type:'leave'},{type:'continue'},{type:'move',x:5,y:3},
 {type:'move',x:7,y:3},{type:'strike'},{type:'strike'},{type:'endTurn'},{type:'strike'},
 {type:'move',x:10,y:6},{type:'arrive'},{type:'enterColony'}
];
const start=()=>steps.reduce(rules.act,rules.initial());
function travel(s,x,y){
 // Consume carried supplies as needed; travel itself keeps advancing scarcity.
 if(s.thirst>=35&&s.water)s=act(s,'drink');
 if(s.hunger>=35&&s.food)s=act(s,'eat');
 const next=move(s,x,y);assert.equal(next.x,x);assert.equal(next.y,y);assert.ok(next.hp>0);
 return next;
}
function accept(s){
 s=talk(travel(s,2,1),'I');return choose(s,'accept');
}
function find(s){
 s=travel(s,8,3);return act(s,'searchWorkshop');
}
test('legacy action log reaches Chapter II unchanged, explicit entry preserves character and grants one ration',()=>{
 const old=steps.slice(0,-1).reduce(rules.act,rules.initial());
 assert.equal(old.field.completed,true);
 assert.equal(old.region,'field');
 const s=act(old,'enterColony');
 assert.equal(s.region,'colony');assert.equal(s.hp,old.hp);assert.equal(s.xp,old.xp);
 assert.equal(s.food,old.food+1);assert.equal(s.water,old.water+1);
 assert.equal(act(s,'enterColony').food,s.food);assert.equal(act(s,'continue').region,'colony');
 assert.equal(COLONY_MAP.every(r=>r.length===12),true);
 assert.equal(colonyJournal(s).status,'Por descubrir');
});
test('proximity, occupied fixtures, dialogue choices and search preconditions are enforced',()=>{
 let s=start();
 assert.equal(talk(s,'I').colony.dialogue,null);
 assert.equal(choose(s,'accept').colony.quest.status,'new');
 assert.equal(act(s,'searchWorkshop').colony.quest.status,'new');
 assert.deepEqual([move(s,1,8).x,move(s,1,8).y],[s.x,s.y]);
 assert.deepEqual([move(s,0,0).x,move(s,0,0).y],[s.x,s.y]);
 s=talk(s,'V');assert.equal(s.colony.dialogue.npc,'V');
 s=choose(s,'vega-history');assert.equal(s.colony.dialogue.topic,'vega-history');
 s=travel(s,2,1);assert.equal(s.colony.dialogue,null);
 s=talk(s,'I');assert.equal(choose(s,'private').colony.quest.status,'new');
});
test('communal outcome changes reputation, prices and XP exactly once',()=>{
 let s=find(accept(start()));
 assert.equal(s.colony.quest.status,'found');
 assert.equal(act(s,'searchWorkshop').colony.quest.status,'found');
 s=talk(travel(s,2,1),'I');
 const xp=s.xp,water=s.water;
 s=choose(s,'communal');assert.equal(s.colony.quest.outcome,'communal');assert.equal(s.colony.credits,25);
 assert.equal(s.colony.rep.colony,2);assert.equal(s.colony.rep.traders,-1);assert.equal(s.water,water+2);
 assert.equal(s.xp,xp+40);assert.equal(servicePrices(s).water,7);
 assert.equal(choose(s,'communal').xp,s.xp);assert.equal(choose(s,'clinic').colony.credits,s.colony.credits);
 assert.equal(colonyJournal(s).status,'Resuelta');
});
test('technique unlocks repair without regulator; untrained characters cannot bypass',()=>{
 let s=accept(start());assert.equal(dialogueOptions(s).find(o=>o.id==='bypass').enabled,false);
 assert.equal(choose(s,'bypass').colony.quest.status,'accepted');
 s=act(s,'train',{key:'technique'});s=choose(s,'bypass');
 assert.equal(s.colony.quest.method,'bypass');assert.equal(s.colony.quest.outcome,'communal');
 s=travel(s,8,3);assert.equal(act(s,'searchWorkshop').colony.quest.status,'resolved');
});
test('merchant route rewards negotiation and changes finite market inventory',()=>{
 let s=find(accept(start()));
 s=act(s,'train',{key:'charisma'});
 s=talk(travel(s,2,6),'B');
 assert.equal(dialogueOptions(s).find(o=>o.id==='bargain').enabled,true);
 s=choose(s,'bargain');assert.equal(s.colony.quest.outcome,'private');assert.equal(s.colony.credits,55);
 assert.equal(s.colony.rep.colony,-2);assert.equal(servicePrices(s).water,3);assert.equal(servicePrices(s).treatment,18);
 for(let i=0;i<3;i++)s=choose(s,'buyWater');
 assert.equal(s.colony.stock.water,0);assert.equal(s.colony.credits,46);
 const again=choose(s,'buyWater');assert.equal(again.colony.credits,46);assert.equal(again.water,s.water);
});
test('clinic outcome offers limited free medical treatment and refuses repeat reward',()=>{
 let s=find(accept(start()));s=talk(travel(s,7,1),'C');
 s=choose(s,'clinic');
 assert.equal(s.colony.quest.outcome,'clinic');assert.equal(s.colony.rep.clinic,2);assert.equal(s.colony.credits,15);
 assert.equal(servicePrices(s).treatment,0);
 const hp=s.hp;assert.ok(hp<100);
 s=choose(s,'treat');assert.equal(s.hp,Math.min(100,hp+30));assert.equal(s.colony.credits,15);
 assert.equal(s.colony.stock.medicine,1);
 assert.equal(choose(s,'clinic').colony.credits,15);
 assert.equal(choose(s,'private').colony.quest.outcome,'clinic');
});
test('quest and dialogue replay deterministically from the same action log',()=>{
 const log=[...steps,{type:'move',x:2,y:1},{type:'talkNpc',npc:'I'},{type:'dialogueChoice',id:'accept'},
  {type:'train',key:'technique'},{type:'dialogueChoice',id:'bypass'}];
 const a=log.reduce(rules.act,rules.initial()),b=JSON.parse(JSON.stringify(log)).reduce(rules.act,rules.initial());
 assert.equal(a.colony.quest.outcome,'communal');assert.deepEqual(a,b);
});
