import {geometryFromMap,makeGeometry} from '../src/geometry.js';
import {makeNavigator} from '../src/navigation.js';
import {AP_MAX,AP_COST,movementCost} from '../src/turns.js';
import {initiativeOrder} from '../src/initiative.js';
import {reward} from './character.js';

export const FIELD_MAP=[
 '############',
 '#..........#',
 '#...###....#',
 '#..........#',
 '#...###....#',
 '#..........#',
 '#.........E#',
 '############'
];
const width=FIELD_MAP[0].length,height=FIELD_MAP.length;
const geometry=geometryFromMap(FIELD_MAP,new Map());
const center=p=>({x:p.x+.5,y:p.y+.5});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=(p)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&FIELD_MAP[p.y]?.[p.x]!==undefined&&FIELD_MAP[p.y][p.x]!=='#';
const same=(a,b)=>a.x===b.x&&a.y===b.y;
const msg=(s,message)=>({...s,message});
const adjacent=(a,b)=>distance(a,b)<=1.5&&geometry.sight(center(a),center(b));
const pathAround=(a,b,block)=>{
 const g=makeGeometry(width,height,[...geometry.obstacles,{x:block.x,y:block.y,w:1,h:1}]);
 return makeNavigator(g,width,height).find(center(a),center(b));
};
const active=s=>s.field.enemy.hp>0&&s.field.mode==='combat';
export function enterField(s){
 return {...s,region:'field',x:1,y:3,field:{mode:'explore',enemy:{x:8,y:3,hp:45},ap:0,round:0,completed:false},message:'Capítulo II · El camino a Colonia 17. Algo se mueve entre las ruinas.'};
}
export function fieldMovePreview(s,a){
 if(!valid(a)||same(s,a)||s.field.completed)return null;
 const enemy=s.field.enemy;
 if(enemy.hp>0&&same(a,enemy))return null;
 const route=enemy.hp>0?pathAround(s,a,enemy):makeNavigator(geometry,width,height).find(center(s),center(a));
 if(!route)return null;
 return movementCost(center(s),route.slice(1),false,()=>null);
}
function engage(s){
 if(s.field.enemy.hp<=0||s.field.mode!=='explore'||distance(s,s.field.enemy)>4||!geometry.sight(center(s),center(s.field.enemy)))return s;
 const order=initiativeOrder([{hp:s.hp,speed:50}],[{hp:s.field.enemy.hp,engaged:true,ability:{mobility:40}}]);
 return {...s,field:{...s.field,mode:'combat',ap:AP_MAX,round:1,order},message:'Una criatura del yermo te ha detectado. Comienza el combate por turnos.'};
}
function enemyTurn(s){
 let enemy={...s.field.enemy};
 if(!adjacent(enemy,s)){
  const candidates=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:enemy.x+dx,y:enemy.y+dy})).filter(p=>valid(p)&&!same(p,s)&&geometry.clearWalk(center(enemy),center(p))).sort((a,b)=>distance(a,s)-distance(b,s));
  if(candidates.length&&distance(candidates[0],s)<distance(enemy,s))enemy={...enemy,...candidates[0]};
 }
 const hit=adjacent(enemy,s),hp=Math.max(0,s.hp-(hit?12:0));
 return {...s,hp,field:{...s.field,enemy,ap:hp>0?AP_MAX:0,round:s.field.round+1},message:hit?'La criatura te hiere. Pierdes 12 PS.':'La criatura se acerca. Tu turno.'};
}
export function fieldAct(s,a,tick){
 if(s.hp<=0||s.field.completed)return s;
 if(a.type==='move'){
  const p=fieldMovePreview(s,a);
  if(!p)return msg(s,'Paso bloqueado.');
  if(active(s)&&p.ap>s.field.ap)return msg(s,'No tienes suficientes puntos de acción.');
  let n={...s,x:a.x,y:a.y};
  if(active(s))n={...n,field:{...n.field,ap:n.field.ap-p.ap},message:'Movimiento realizado.'};
  else n=tick({...n,message:'Avanzas por el yermo.'},Math.max(1,Math.ceil(p.distance)));
  return n.hp>0?engage(n):n;
 }
 if(a.type==='strike'&&active(s)){
  if(s.field.ap<AP_COST.shot||!adjacent(s,s.field.enemy))return msg(s,'Acércate a la criatura y reserva 2 PA.');
  const hp=Math.max(0,s.field.enemy.hp-15),field={...s.field,enemy:{...s.field.enemy,hp},ap:s.field.ap-AP_COST.shot};
  if(hp===0)return reward({...s,field:{...field,mode:'explore',ap:0,order:null},message:'La criatura cae. El camino vuelve a estar despejado.'},25);
  return {...s,field,message:'Impacto: 15 PS. La criatura sigue en pie.'};
 }
 if(a.type==='endTurn'&&active(s))return enemyTurn(s);
 if(a.type==='arrive'&&s.field.enemy.hp===0&&Math.abs(s.x-10)+Math.abs(s.y-6)<=1)return {...s,field:{...s.field,completed:true},message:'Colonia 17 a la vista. Fin del segundo capítulo.'};
 return msg(s,'Esa acción no está disponible.');
}
export const canStrike=s=>active(s)&&s.field.ap>=AP_COST.shot&&adjacent(s,s.field.enemy);
export const canArrive=s=>!s.field.completed&&s.field.enemy.hp===0&&Math.abs(s.x-10)+Math.abs(s.y-6)<=1;
