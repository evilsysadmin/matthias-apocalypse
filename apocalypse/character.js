export const ATTRIBUTE_CAP=6;

export function character(){
 const attributes={technique:5,charisma:5,survival:5};
 return {attributes,xp:0,level:1,points:2};
}

export function reward(s,xp){
 const total=s.xp+xp,level=1+Math.floor(total/40);
 return {...s,xp:total,level,points:s.points+level-s.level};
}

export function train(s,key){
 if(!Object.hasOwn(s.attributes,key)||s.points<1||s.attributes[key]>=ATTRIBUTE_CAP)return s;
 return {...s,points:s.points-1,attributes:{...s.attributes,[key]:s.attributes[key]+1}};
}

export function effects(s){
 const a=s.attributes;
 return {repairTime:a.technique>=6?1:2,waterTrade:a.charisma>=6?3:2,recovery:a.survival>=6?45:35};
}
