import {geometryFromMap,makeGeometry} from '../src/geometry.js';
import {makeNavigator} from '../src/navigation.js';
import {reward} from './character.js';

// Authored settlement: market in the south, clinic and pump in the north,
// abandoned maintenance workshop on the east side. Walls and fixtures block travel.
export const COLONY_MAP=[
 '############',
 '#..I.P..C..#',
 '#..#..#....#',
 '#..#..#..R.#',
 '#==========#',
 '#..#..#....#',
 '#..B..#....#',
 '#..........#',
 '#V.........#',
 '############'
];
export const NPCS={
 V:{name:'Vega',role:'Vigilante de la entrada'},
 I:{name:'Iria',role:'Mecánica del asentamiento'},
 B:{name:'Bruno',role:'Comerciante'},
 C:{name:'Mara',role:'Médica'},
};
export const FIXTURES={P:'Bomba de agua',R:'Taller abandonado'};
const markers={...NPCS,...FIXTURES};
const point=symbol=>{
 const y=COLONY_MAP.findIndex(row=>row.includes(symbol));
 return y<0?null:{x:COLONY_MAP[y].indexOf(symbol),y};
};
const center=p=>({x:p.x+.5,y:p.y+.5});
const base=geometryFromMap(COLONY_MAP,new Map());
const geometry=makeGeometry(COLONY_MAP[0].length,COLONY_MAP.length,[
 ...base.obstacles,...Object.keys(markers).map(k=>({...point(k),w:1,h:1,vision:false})),
]);
const navigator=makeNavigator(geometry,COLONY_MAP[0].length,COLONY_MAP.length);
export const nearColony=(s,symbol)=>{
 const p=point(symbol);
 return !!p&&Math.abs(s.x-p.x)+Math.abs(s.y-p.y)===1;
};
const msg=(s,message)=>({...s,message});
const patch=(s,colony,message=s.message)=>({...s,colony:{...s.colony,...colony},message});
const isOpen=q=>q.status==='accepted'||q.status==='found';
const names={communal:'Agua para todos',private:'El precio del agua',clinic:'Primero los enfermos'};

export function enterColony(s){
 return {...s,region:'colony',x:2,y:8,water:s.water+1,food:s.food+1,
  colony:{credits:0,quest:{status:'new',outcome:null,method:null},rep:{colony:0,traders:0,clinic:0},
   stock:{food:3,water:3,medicine:2},dialogue:null},
  message:'Vega te entrega una ración de bienvenida. Colonia 17: aquí el agua vale más que las palabras.'};
}

export function colonyJournal(s){
 const q=s.colony.quest;
 const details={
  new:'Habla con Iria junto a la bomba del norte. Averigua por qué la colonia se está quedando sin agua.',
  accepted:'Busca el regulador en el taller del este. Si dominas Técnica, Iria puede ayudarte a improvisar otra solución.',
  found:'El regulador funciona. Iria quiere restaurar la bomba común, Bruno quiere comprártelo y Mara lo necesita para la clínica.',
  resolved:{
   communal:'La bomba común vuelve a funcionar. Los vecinos confían en Matthias, pero Bruno no olvida el negocio perdido.',
   private:'Bruno controla el nuevo suministro. Has ganado dinero, pero los vecinos recuerdan a quién elegiste.',
   clinic:'Mara ha recuperado el agua para sus pacientes. El mercado y la bomba común deberán esperar.',
  }[q.outcome],
 };
 return {title:q.status==='resolved'?names[q.outcome]:'El agua tiene dueño',description:details[q.status],
  status:q.status==='resolved'?'Resuelta':q.status==='new'?'Por descubrir':'En curso'};
}
export function servicePrices(s){
 const {rep}=s.colony;
 return {food:rep.traders>0?4:rep.traders<0?8:6,water:rep.traders>0?3:rep.traders<0?7:5,
  treatment:rep.clinic>0?0:rep.clinic<0?18:12};
}
export function dialogueText(s){
 const d=s.colony.dialogue;
 if(!d)return '';
 const q=s.colony.quest;
 if(d.topic==='vega-water')return 'Iria lleva tres noches arreglando la bomba. Bruno vende agua de sus reservas. Mara apenas puede limpiar la clínica. No somos una ciudad: somos una discusión con murallas.';
 if(d.topic==='vega-history')return 'Antes esto era una estación de mantenimiento. Nos quedamos porque los muros aún aguantaban. Lo demás lo construimos con chatarra y paciencia.';
 if(d.npc==='V')return 'Alto, forastero. Aquí no se sobrevive a solas. Si buscas trabajo, sigue la calle al norte y pregunta por Iria.';
 if(d.npc==='I'){
  if(q.status==='new')return 'El regulador de presión se ha quemado. Hay otro en el taller del este, pero nadie quiere abandonar su turno. ¿Me echas una mano?';
  if(q.status==='accepted')return 'El taller está detrás del mercado, al este. El regulador tiene una carcasa naranja. Tráelo antes de que la última reserva se agote.';
  if(q.status==='found')return '¡Eso es! Encaja en la bomba vieja. Si lo instalamos, el agua volverá a ser de todos.';
  return q.outcome==='communal'?'Escucha ese zumbido. La bomba funciona. No te faltará un sitio en esta colonia.':'Sin el regulador, solo podemos racionar lo que queda. Espero que supieras lo que hacías.';
 }
 if(d.npc==='B'){
  if(q.status==='found')return '¿Ese regulador? Yo tengo un depósito casi intacto. Te pagaré cuarenta fichas. El agua no es gratis, amigo.';
  return q.outcome==='private'?'Los buenos negocios merecen buenos precios. Mira lo que tengo hoy.':'Mi mercancía no se come sola. Tengo comida, agua y poco sentido del altruismo.';
 }
 if(d.npc==='C'){
  if(q.status==='found')return 'Con ese regulador podría recuperar el fregadero de la clínica. Tengo pacientes que no pueden esperar al próximo reparto.';
  return q.outcome==='clinic'?'Los pacientes tienen agua limpia gracias a ti. Si estás herido, tengo un poco de material.':'No tengo milagros, solo vendas y manos. El agua limpia haría bastante diferencia.';
 }
 return '';
}
const option=(id,label,enabled=true,reason='')=>({id,label,enabled,reason});
export function dialogueOptions(s){
 const d=s.colony.dialogue;
 if(!d||!nearColony(s,d.npc)||s.hp<=0)return [];
 const q=s.colony.quest,prices=servicePrices(s),stock=s.colony.stock,credits=s.colony.credits,options=[];
 if(d.npc==='V')options.push(option('vega-water','¿Qué pasa con el agua?'),option('vega-history','¿Cómo nació Colonia 17?'));
 if(d.npc==='I'){
  if(q.status==='new')options.push(option('accept','Buscaré ese regulador.'));
  if(q.status==='accepted')options.push(option('bypass','[Técnica 6] Improvisemos un puente de presión.',s.attributes.technique>=6,'Requiere Técnica 6'));
  if(q.status==='found')options.push(option('communal','Instala el regulador. El agua es para todos.'));
 }
 if(d.npc==='B'){
  if(q.status==='found')options.push(option('private','Vender regulador por 40 fichas.'),option('bargain','[Carisma 6] Negociar 55 fichas.',s.attributes.charisma>=6,'Requiere Carisma 6'));
  options.push(option('buyFood','Comprar comida · '+prices.food+' fichas',stock.food>0&&credits>=prices.food,stock.food===0?'Sin existencias':'Fichas insuficientes'),
   option('buyWater','Comprar agua · '+prices.water+' fichas',stock.water>0&&credits>=prices.water,stock.water===0?'Sin existencias':'Fichas insuficientes'));
 }
 if(d.npc==='C'){
  if(q.status==='found')options.push(option('clinic','Quédate el regulador. Que no muera nadie más.'));
  options.push(option('treat','Curar heridas · '+(prices.treatment===0?'gratis':prices.treatment+' fichas'),stock.medicine>0&&credits>=prices.treatment&&s.hp<100,
   stock.medicine===0?'Sin material médico':s.hp===100?'No tienes heridas':'Fichas insuficientes'));
 }
 return options;
}
function resolve(s,outcome,method='regulator',bargain=false){
 const rewards={
  communal:{credits:25,water:2,rep:{colony:2,traders:-1,clinic:1},message:'Iria abre la válvula. Por primera vez en días, el agua corre por la bomba común.'},
  private:{credits:bargain?55:40,water:0,rep:{colony:-2,traders:2,clinic:-1},message:'Bruno te paga. Fuera del mercado, alguien empieza a discutir por el precio del agua.'},
  clinic:{credits:15,water:1,rep:{colony:0,traders:-1,clinic:2},message:'Mara pone en marcha el grifo de la clínica. Los pacientes vuelven a tener agua limpia.'},
 };
 const r=rewards[outcome];
 return reward({...s,water:s.water+r.water,colony:{...s.colony,
  credits:s.colony.credits+r.credits,rep:r.rep,quest:{status:'resolved',outcome,method}},message:r.message},40);
}
export function colonyAct(s,a,tick){
 if(a.type==='move'){
  if(!Number.isInteger(a.x)||!Number.isInteger(a.y)||!['.','='].includes(COLONY_MAP[a.y]?.[a.x]))return msg(s,'Ese lugar está ocupado o no es transitable.');
  if(a.x===s.x&&a.y===s.y)return s;
  const path=navigator.find(center(s),center(a));
  if(!path)return msg(s,'No hay paso por ahí.');
  const cost=Math.max(1,Math.ceil(path.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-path[i].x,p.y-path[i].y),0)));
  return tick(patch({...s,x:a.x,y:a.y},{dialogue:null},'Recorres las calles de Colonia 17.'),cost);
 }
 if(a.type==='talkNpc'){
  if(!Object.hasOwn(NPCS,a.npc)||!nearColony(s,a.npc))return msg(s,'Acércate para hablar.');
  return patch(s,{dialogue:{npc:a.npc,topic:null}},'Conversación con '+NPCS[a.npc].name+'.');
 }
 if(a.type==='closeDialogue')return patch(s,{dialogue:null});
 if(a.type==='inspectPump'){
  if(!nearColony(s,'P'))return msg(s,'Acércate a la bomba.');
  return msg(s,s.colony.quest.outcome==='communal'?'La bomba funciona. Un hilo de agua cae en el depósito común.':'La bomba está parada. El depósito común está casi vacío.');
 }
 if(a.type==='searchWorkshop'){
  if(!nearColony(s,'R'))return msg(s,'Acércate al taller.');
  if(s.colony.quest.status!=='accepted')return msg(s,s.colony.quest.status==='new'?'Hay un regulador; pregunta primero a Iria.':'Ya no queda nada que necesites aquí.');
  return patch(s,{quest:{...s.colony.quest,status:'found'}},'Encuentras un regulador intacto entre los escombros. Decide a quién entregarlo.');
 }
 if(a.type==='dialogueChoice'){
  const choice=dialogueOptions(s).find(o=>o.id===a.id&&o.enabled);
  if(!choice)return msg(s,'Esa opción no está disponible.');
  if(['vega-water','vega-history'].includes(a.id))return patch(s,{dialogue:{...s.colony.dialogue,topic:a.id}});
  if(a.id==='accept')return patch(s,{quest:{...s.colony.quest,status:'accepted'}},'Misión iniciada: El agua tiene dueño.');
  if(a.id==='communal')return resolve(s,'communal');
  if(a.id==='bypass')return resolve(s,'communal','bypass');
  if(a.id==='private'||a.id==='bargain')return resolve(s,'private','regulator',a.id==='bargain');
  if(a.id==='clinic')return resolve(s,'clinic');
  const prices=servicePrices(s);
  const item={buyFood:'food',buyWater:'water',treat:'medicine'}[a.id];
  if(item){
   const price=item==='medicine'?prices.treatment:prices[item];
   return patch({...s,...(item==='medicine'?{hp:Math.min(100,s.hp+30)}:{[item]:s[item]+1})},
    {credits:s.colony.credits-price,stock:{...s.colony.stock,[item]:s.colony.stock[item]-1}},
    item==='medicine'?'Mara limpia y venda tus heridas. Recuperas hasta 30 PS.':'Trueque realizado. Recibes '+(item==='food'?'comida.':'agua.'));
  }
 }
 return msg(s,'Esa acción no está disponible.');
}
export const canSearchWorkshop=s=>nearColony(s,'R')&&s.colony.quest.status==='accepted';
