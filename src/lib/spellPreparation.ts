import {spellCatalog} from './dndCatalog';
export const fullPrepared=[4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22];
export const halfPrepared=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
export const flexibleClasses=['wizard','cleric','druid','paladin','ranger','artificer'];
export const isLeveled=(name:string)=>(spellCatalog.find(s=>s.name===name)?.level??0)>0;
export function preparationPool(key:string,n:number,known:string[]){return key==='wizard'?known.filter(isLeveled):spellCatalog.filter(s=>s.classes.includes(key)&&s.level>0&&s.level<=Math.min(['paladin','ranger','artificer'].includes(key)?5:9,Math.ceil(n/(['paladin','ranger','artificer'].includes(key)?4:2)))).map(s=>s.name)}
export function preparationLimit(key:string,n:number){return (['paladin','ranger','artificer'].includes(key)?halfPrepared:fullPrepared)[n-1]??0}
