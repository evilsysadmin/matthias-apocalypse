import {effects,ATTRIBUTE_CAP} from './character.js';
import {FIELD_MAP,canStrike,canArrive} from './field.js';
import {MAP} from './rules.js';
import {rules} from './world.js';
const KEY='matthias-apocalypse:actions:v1', LIMIT=2000;
const el=id=>document.getElementById(id);
let log=[], state=rules.initial();
try{
 const saved=JSON.parse(localStorage.getItem(KEY)||'[]');
 if(Array.isArray(saved)&&saved.length<=LIMIT){for(const a of saved){if(a&&['move','search','repair','drink','eat','trade','talk','leave','train','continue','strike','endTurn','arrive'].includes(a.type)){state=rules.act(state,a);log.push(a);}}}
}catch{log=[];state=rules.initial();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(log));}catch{/* In-memory session remains playable. */}}
function dispatch(a){if(log.length>=LIMIT){el('message').textContent='Límite del prototipo alcanzado. Inicia una nueva partida.';return;}state=rules.act(state,a);log.push(a);save();render();}
const names={'.':'Suelo','#':'Muro',S:'Suministros',G:'Generador',B:'Litera',T:'Mercader',E:'Salida'};
const cells=[];
for(let y=0;y<MAP.length;y++)for(let x=0;x<MAP[y].length;x++){
 const c=MAP[y][x],b=document.createElement('button');b.type='button';b.className='tile';b.addEventListener('click',()=>dispatch({type:'move',x,y}));el('map').append(b);cells.push({b,x,y,c});
}
function action(label,type,enabled){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!enabled;b.addEventListener('click',()=>dispatch({type}));el('actions').append(b);}
function render(){
 const s=state,field=s.region==='field',combat=field&&s.field.mode==='combat',active=s.hp>0&&(!s.escaped||field&&!s.field.completed);
 const map=field?FIELD_MAP:MAP;
 el('chapter').textContent=field?'Capítulo II · El camino a Colonia 17':'Capítulo I · El refugio';
 el('legend').textContent=field?'M Matthias · X Criatura · E Colonia 17':'M Matthias · S Suministros · G Generador · B Litera · T Mercader · E Salida';
 el('map').setAttribute('aria-label',field?'Mapa del yermo':'Mapa del refugio');
 const bonuses=effects(s);
 el('character-summary').textContent=`Nivel ${s.level} · XP ${s.xp} · ${s.points} puntos disponibles`;
 el('attributes').replaceChildren();
 for(const [key,label,benefit] of [['technique','Técnica','6: reparación más rápida'],['charisma','Carisma','6: mejor trueque'],['survival','Supervivencia','6: mayor recuperación con provisiones']]){
  const row=document.createElement('div'),desc=document.createElement('span'),b=document.createElement('button');
  desc.textContent=`${label} ${s.attributes[key]} · ${benefit}`;b.type='button';b.textContent='+1';b.setAttribute('aria-label','Aumentar '+label);b.disabled=!active||combat||s.points===0||s.attributes[key]>=ATTRIBUTE_CAP;b.addEventListener('click',()=>dispatch({type:'train',key}));row.append(desc,b);el('attributes').append(row);
 }
 el('stats').textContent=`Salud ${s.hp} · Hambre ${s.hunger} · Sed ${s.thirst} · Comida ${s.food} · Agua ${s.water} · Repuestos ${s.scrap}`+(combat?` · Ronda ${s.field.round} · PA ${s.field.ap} · Criatura ${s.field.enemy.hp} PS`:'');
 for(const {b,x,y} of cells){const c=map[y][x],here=x===s.x&&y===s.y,gate=!field&&x===6&&y===3&&!s.repaired,enemy=field&&s.field.enemy.hp>0&&x===s.field.enemy.x&&y===s.field.enemy.y;
  b.dataset.kind=here?'player':enemy?'enemy':gate?'gate':c;b.textContent=here?'M':enemy?'X':gate?'▥':c==='.'||c==='#'?'':c;
  b.setAttribute('aria-label',(here?'Matthias':enemy?'Criatura':gate?'Compuerta cerrada':names[c])+' '+(x+1)+','+(y+1));b.disabled=!active||c==='#'||gate||enemy;}
 el('message').textContent=s.hp<=0?'Matthias ha caído.':s.message;
 el('actions').replaceChildren();
 if(field){
  if(combat){action('Atacar · 2 PA','strike',active&&canStrike(s));action('Terminar turno','endTurn',active);}
  else{action('Beber','drink',active&&s.water>0&&s.thirst>0);action('Comer','eat',active&&s.food>0&&s.hunger>0);action('Llegar a Colonia 17','arrive',active&&canArrive(s));}
  return;
 }
 if(s.escaped){action('Continuar al yermo','continue',s.hp>0);return;}
 action('Registrar suministros','search',active&&rules.near(s,'S')&&!s.looted);
 action('Reparar generador','repair',active&&rules.near(s,'G')&&!s.repaired&&s.scrap>=1);
 action('Beber','drink',active&&s.water>0&&s.thirst>0);
 action('Comer','eat',active&&s.food>0&&s.hunger>0);
 action('Hablar','talk',active&&rules.near(s,'T')&&s.repaired);
 action(`Trueque: 1 repuesto / ${bonuses.waterTrade} agua`,'trade',active&&rules.near(s,'T')&&s.repaired&&!s.bartered&&s.scrap>=1);
 action('Salir al yermo','leave',active&&rules.near(s,'E')&&s.repaired);
}
el('reset').addEventListener('click',()=>{if(confirm('¿Comenzar de nuevo?')){log=[];state=rules.initial();save();render();}});
render();
