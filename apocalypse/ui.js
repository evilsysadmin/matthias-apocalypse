import {effects,ATTRIBUTE_CAP} from './character.js';
import {FIELD_MAP,canStrike,canArrive} from './field.js';
import {COLONY_MAP,NPCS,FIXTURES,nearColony,colonyJournal,dialogueText,dialogueOptions,canSearchWorkshop} from './colony.js';
import {MAP} from './rules.js';
import {rules} from './world.js';
const KEY='matthias-apocalypse:actions:v1', LIMIT=2000;
const el=id=>document.getElementById(id);
const allowed=['move','search','repair','drink','eat','trade','talk','leave','train','continue','strike','endTurn','arrive','enterColony','talkNpc','closeDialogue','searchWorkshop','inspectPump','dialogueChoice'];
let log=[], state=rules.initial();
try{
 const saved=JSON.parse(localStorage.getItem(KEY)||'[]');
 if(Array.isArray(saved)&&saved.length<=LIMIT){for(const a of saved){if(a&&allowed.includes(a.type)){state=rules.act(state,a);log.push(a);}}}
}catch{log=[];state=rules.initial();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(log));}catch{/* In-memory session remains playable. */}}
function dispatch(a){if(log.length>=LIMIT){el('message').textContent='Límite del prototipo alcanzado. Inicia una nueva partida.';return;}state=rules.act(state,a);log.push(a);save();render();if(a.type==='talkNpc'&&!el('dialogue').hidden)el('dialogue').scrollIntoView({block:'nearest'});}
const names={'.':'Suelo','#':'Muro','=':'Calle principal',S:'Suministros',G:'Generador',B:'Litera',T:'Mercader',E:'Salida'};
const colonyNames={...names,...FIXTURES,...Object.fromEntries(Object.entries(NPCS).map(([id,n])=>[id,n.name]))};
let cells=[],currentMap=null,iso=null,isoStatus='loading',view='iso',cameraMode='fit',isoModel=null;
function syncView(){
 const showIso=view==='iso'&&isoStatus!=='error';
 el('iso-host').hidden=!showIso;
 el('map').hidden=!showIso?false:isoStatus==='ready';
 el('view-toggle').textContent=showIso?'Tablero táctico':'Vista isométrica';
 el('view-toggle').setAttribute('aria-pressed',String(!showIso));
 el('view-toggle').disabled=isoStatus==='error';
 el('camera-toggle').hidden=!showIso||isoStatus!=='ready';
 el('legend').hidden=showIso&&isoStatus==='ready';
 el('camera-toggle').textContent=cameraMode==='fit'?'Acercar a Matthias':'Vista general';
 el('camera-toggle').setAttribute('aria-pressed',String(cameraMode==='focus'));
 el('view-status').textContent=isoStatus==='loading'?'Cargando escenario…':isoStatus==='error'?'Escenario no disponible; puedes seguir en el tablero.':'';
 iso?.setVisible(showIso);
}
el('view-toggle').addEventListener('click',()=>{view=view==='iso'?'grid':'iso';syncView();});
el('camera-toggle').addEventListener('click',()=>{
 cameraMode=cameraMode==='fit'?'focus':'fit';iso?.setMode(cameraMode);
 el('camera-toggle').textContent=cameraMode==='fit'?'Acercar a Matthias':'Vista general';
 el('camera-toggle').setAttribute('aria-pressed',String(cameraMode==='focus'));
});
import('./iso-scene.js').then(({createIsoView})=>{
 iso=createIsoView(el('iso-host'),tileClick,status=>{isoStatus=status;syncView();});
 if(isoModel)iso.update(isoModel);
}).catch(()=>{isoStatus='error';syncView();});
syncView();
function tileClick(x,y){
 if(state.region==='colony'){
  const c=COLONY_MAP[y][x];
  if(Object.hasOwn(NPCS,c))return dispatch({type:'talkNpc',npc:c});
  if(c==='R')return dispatch({type:'searchWorkshop'});
  if(c==='P')return dispatch({type:'inspectPump'});
 }
 dispatch({type:'move',x,y});
}
function layoutMap(map){
 if(map===currentMap)return;
 currentMap=map;cells=[];el('map').replaceChildren();
 el('map').style.setProperty('--columns',map[0].length);
 for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
  const b=document.createElement('button');b.type='button';b.className='tile';b.addEventListener('click',()=>tileClick(x,y));el('map').append(b);cells.push({b,x,y});
 }
}
function action(label,type,enabled,payload={},target='actions',reason=''){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!enabled;
 if(reason&&!enabled){b.title=reason;b.setAttribute('aria-description',reason);}
 b.addEventListener('click',()=>dispatch({type,...payload}));el(target).append(b);
}
function consumables(s,active){
 action('Beber','drink',active&&s.water>0&&s.thirst>0);
 action('Comer','eat',active&&s.food>0&&s.hunger>0);
}
function colonyPanel(s,active){
 const journal=colonyJournal(s),d=s.colony.dialogue;
 el('journal-title').textContent=journal.title;
 el('journal-status').textContent=journal.status;
 el('journal-text').textContent=journal.description;
 el('factions').textContent=Object.entries({colony:'Colonia',traders:'Comerciantes',clinic:'Clínica'}).map(([k,label])=>label+' '+(s.colony.rep[k]>0?'+':'')+s.colony.rep[k]).join(' · ');
 el('dialogue').hidden=!d;
 el('dialogue-choices').replaceChildren();
 if(d){
  el('dialogue-name').textContent=NPCS[d.npc].name;
  el('dialogue-role').textContent=NPCS[d.npc].role;
  el('dialogue-text').textContent=dialogueText(s);
  for(const choice of dialogueOptions(s)){
   const suffix=choice.enabled?'':choice.reason?' · '+choice.reason:'';
   action(choice.label+suffix,'dialogueChoice',active&&choice.enabled,{id:choice.id},'dialogue-choices',choice.reason);
  }
  action('Terminar conversación','closeDialogue',true,{},'dialogue-choices');
 }else{
  for(const [id,npc] of Object.entries(NPCS)){
   if(nearColony(s,id))action('Hablar con '+npc.name,'talkNpc',active,{npc:id});
  }
  if(nearColony(s,'R'))action('Registrar taller','searchWorkshop',active&&canSearchWorkshop(s));
 }
 consumables(s,active);
}
function render(){
 const s=state,field=s.region==='field',colony=s.region==='colony',combat=field&&s.field.mode==='combat',active=s.hp>0&&(!s.escaped||colony||field&&!s.field.completed);
 const map=colony?COLONY_MAP:field?FIELD_MAP:MAP;
 const mapNames=colony?colonyNames:names;
 document.body.dataset.region=colony?'colony':field?'field':'shelter';
 layoutMap(map);
 el('chapter').textContent=colony?'Capítulo III · Colonia 17':field?'Capítulo II · El camino a Colonia 17':'Capítulo I · El refugio';
 el('legend').textContent=colony?'I Iria · C Mara · B Bruno · V Vega · P Bomba · R Taller':field?'M Matthias · X Criatura · E Colonia 17':'M Matthias · S Suministros · G Generador · B Litera · T Mercader · E Salida';
 el('map').setAttribute('aria-label',colony?'Mapa de Colonia 17':field?'Mapa del yermo':'Mapa del refugio');
 el('journal').hidden=!colony;el('dialogue').hidden=true;
 const bonuses=effects(s);
 el('character-summary').textContent=`Nivel ${s.level} · XP ${s.xp} · ${s.points} puntos disponibles`;
 el('attributes').replaceChildren();
 for(const [key,label,benefit] of [['technique','Técnica','6: reparación más rápida y soluciones mecánicas'],['charisma','Carisma','6: mejor trueque y negociación'],['survival','Supervivencia','6: mayor recuperación con provisiones']]){
  const row=document.createElement('div'),desc=document.createElement('span'),b=document.createElement('button');
  desc.textContent=`${label} ${s.attributes[key]} · ${benefit}`;b.type='button';b.textContent='+1';b.setAttribute('aria-label','Aumentar '+label);b.disabled=!active||combat||s.points===0||s.attributes[key]>=ATTRIBUTE_CAP;b.addEventListener('click',()=>dispatch({type:'train',key}));row.append(desc,b);el('attributes').append(row);
 }
 const stats=[['Salud',s.hp,'health'],['Hambre',s.hunger,'hunger'],['Sed',s.thirst,'thirst'],['Comida',s.food],['Agua',s.water],['Repuestos',s.scrap]];
 if(colony)stats.push(['Fichas',s.colony.credits]);
 if(combat)stats.push(['Ronda',s.field.round],['PA',s.field.ap],['Criatura',s.field.enemy.hp]);
 el('stats').replaceChildren(...stats.map(([label,value,kind])=>{
  const item=document.createElement('div'),tag=document.createElement('span'),amount=document.createElement('strong');
  item.className='stat';tag.textContent=label;amount.textContent=value+(label==='Criatura'?' PS':'');item.append(tag,amount);
  if(kind){const bar=document.createElement('span');bar.className='meter '+kind;bar.style.setProperty('--value',value+'%');item.append(bar);}
  // Preserve a separating whitespace for assistive tech and existing smoke assertions.
  tag.append(' ');item.append(' ');return item;
 }));
 for(const {b,x,y} of cells){
  const c=map[y][x],here=x===s.x&&y===s.y,gate=!field&&!colony&&x===6&&y===3&&!s.repaired,enemy=field&&s.field.enemy.hp>0&&x===s.field.enemy.x&&y===s.field.enemy.y,
   npc=colony&&Object.hasOwn(NPCS,c),fixture=colony&&Object.hasOwn(FIXTURES,c);
  b.dataset.kind=here?'player':enemy?'enemy':gate?'gate':npc?'npc':fixture?'fixture':c;
  b.dataset.symbol=c;
  b.textContent=here?'M':enemy?'X':gate?'▥':c==='.'||c==='#'||c==='='?'':c;
  b.setAttribute('aria-label',(here?'Matthias':enemy?'Criatura':gate?'Compuerta cerrada':mapNames[c])+' '+(x+1)+','+(y+1));
  b.title=here?'Matthias':enemy?'Criatura':gate?'Compuerta cerrada':mapNames[c];
  b.disabled=!active||c==='#'||gate||enemy;
  b.classList.toggle('nearby',colony&&(npc||fixture)&&nearColony(s,c));
 }
 isoModel={map,region:colony?'colony':field?'field':'shelter',player:{x:s.x,y:s.y},
  enemy:field?s.field.enemy:null,alive:s.hp>0,active,looted:s.looted,repaired:s.repaired,
  pumpWorking:colony&&s.colony.quest.outcome==='communal',
  canSelect:(x,y)=>{const c=map[y]?.[x];return Boolean(active&&c!==undefined&&c!=='#'&&
    !(!field&&!colony&&!s.repaired&&x===6&&y===3)&&!(field&&s.field.enemy.hp>0&&x===s.field.enemy.x&&y===s.field.enemy.y));}};
 iso?.update(isoModel);
 el('message').textContent=s.hp<=0?'Matthias ha caído.':s.message;
 el('actions').replaceChildren();
 if(colony){colonyPanel(s,active);return;}
 if(field){
  if(s.field.completed){action('Entrar en Colonia 17','enterColony',s.hp>0);return;}
  if(combat){action('Atacar · 2 PA','strike',active&&canStrike(s));action('Terminar turno','endTurn',active);}
  else{consumables(s,active);action('Llegar a Colonia 17','arrive',active&&canArrive(s));}
  return;
 }
 if(s.escaped){action('Continuar al yermo','continue',s.hp>0);return;}
 action('Registrar suministros','search',active&&rules.near(s,'S')&&!s.looted);
 action('Reparar generador','repair',active&&rules.near(s,'G')&&!s.repaired&&s.scrap>=1);
 consumables(s,active);
 action('Hablar','talk',active&&rules.near(s,'T')&&s.repaired);
 action(`Trueque: 1 repuesto / ${bonuses.waterTrade} agua`,'trade',active&&rules.near(s,'T')&&s.repaired&&!s.bartered&&s.scrap>=1);
 action('Salir al yermo','leave',active&&rules.near(s,'E')&&s.repaired);
}
el('reset').addEventListener('click',()=>{if(confirm('¿Comenzar de nuevo?')){log=[];state=rules.initial();save();render();}});
render();
