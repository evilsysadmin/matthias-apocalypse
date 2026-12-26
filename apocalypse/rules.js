import {enterField,fieldAct} from './field.js';
import {enterColony,colonyAct} from './colony.js';
import {character,reward,train,effects} from './character.js';
export const MAP=[
  "############",
  "#..S..#....#",
  "#.....#....#",
  "#..G.......#",
  "#.....#....#",
  "#.....#..T.#",
  "#..B..#..E.#",
  "############"
];
export function makeRules(route){
 const initial=()=>({version:1,...character(),x:1,y:3,hp:100,hunger:0,thirst:0,steps:0,food:1,water:1,scrap:0,repaired:false,looted:false,bartered:false,escaped:false,message:"El generador agoniza. Busca suministros y una salida."});
 const point=(symbol)=>{const y=MAP.findIndex(r=>r.includes(symbol));return {x:MAP[y].indexOf(symbol),y};};
 const near=(s,symbol)=>{const p=point(symbol);return Math.abs(s.x-p.x)+Math.abs(s.y-p.y)<=1;};
 const fail=(s,message)=>({...s,message});
 const tick=(s,n)=>{let r={...s,steps:s.steps+n,hunger:Math.min(100,s.hunger+n),thirst:Math.min(100,s.thirst+n*2)};if(r.hunger>=100||r.thirst>=100)r.hp=Math.max(0,r.hp-n*2);return r;};
 function act(s,a){
  if(!a||s.hp<=0)return s;
  if(s.escaped&&!s.region)return a.type==='continue'?enterField(s):s;
  if(s.region==='field'&&s.field.completed)return a.type==='enterColony'?enterColony(s):s;
  if(s.region==='field'&&s.field.mode==='combat')return fieldAct(s,a,tick);
  if(a.type==="train")return train(s,a.key);
  const bonuses=effects(s);
  if(s.region==='field'&&!["drink","eat"].includes(a.type))return fieldAct(s,a,tick);
  if(s.region==='colony'&&!["drink","eat"].includes(a.type))return colonyAct(s,a,tick);
  if(a.type==="move"){
   if(!Number.isInteger(a.x)||!Number.isInteger(a.y)||!MAP[a.y]||!MAP[a.y][a.x]||MAP[a.y][a.x]==="#")return fail(s,"Paso bloqueado.");
   if(a.x>=7&&!s.repaired)return fail(s,"La compuerta del refugio está sin corriente.");
   if(a.x===s.x&&a.y===s.y)return s;
   const path=route(s,a,s.repaired);
   if(!path)return fail(s,"No hay camino accesible.");
   const n=Math.max(1,Math.ceil(path.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-path[i].x,p.y-path[i].y),0)));
   return tick({...s,x:a.x,y:a.y,message:"Matthias avanza entre el polvo."},n);
  }
  if(a.type==="search"&&near(s,"S")&&!s.looted)return reward(tick({...s,looted:true,scrap:s.scrap+2,food:s.food+1,water:s.water+1,message:"Dos piezas de repuesto y unas provisiones. Milagro burocrático."},1),10);
  if(a.type==="repair"&&near(s,"G")&&!s.repaired&&s.scrap>=1)return reward(tick({...s,repaired:true,scrap:s.scrap-1,message:"El generador resucita. La compuerta se abre."},bonuses.repairTime),20);
  if(a.type==="drink"&&s.water>0&&s.thirst>0)return {...s,water:s.water-1,thirst:Math.max(0,s.thirst-bonuses.recovery),message:"Agua. No sabe a combustible. Casi un lujo."};
  if(a.type==="eat"&&s.food>0&&s.hunger>0)return {...s,food:s.food-1,hunger:Math.max(0,s.hunger-bonuses.recovery),message:"Sardinas. La fecha de caducidad murió antes que la civilización."};
  if(a.type==="trade"&&near(s,"T")&&s.repaired&&!s.bartered&&s.scrap>=1)return reward(tick({...s,scrap:s.scrap-1,water:s.water+bonuses.waterTrade,bartered:true,message:`Mercader: ${bonuses.waterTrade} cantimploras por esa pieza. Trato hecho, forastero.`},1),10);
  if(a.type==="talk"&&near(s,"T")&&s.repaired)return fail(s,"Mercader: al este está la Colonia 17. No regalan nada, salvo problemas.");
  if(a.type==="leave"&&near(s,"E")&&s.repaired)return reward({...s,escaped:true,message:"Capítulo I completado. Matthias sale al yermo. Guten Morgen, cabronazos."},30);
  return fail(s,"No puedes hacer eso aquí o ya lo has hecho.");
 }
 return {initial,act,near};
}
