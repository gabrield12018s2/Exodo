import {arcaneSubclass,type Level} from './dnd2024';
import {spellCatalog} from './dndCatalog';
export const removalPrefix='@replace:';
export const spellEntries=(l?:Level)=>l?.spells.split('\n').filter(Boolean)??[];
export const spellAdditions=(l?:Level)=>spellEntries(l).filter(x=>!x.startsWith(removalPrefix));
export const spellRemovals=(l?:Level)=>spellEntries(l).filter(x=>x.startsWith(removalPrefix)).map(x=>x.slice(removalPrefix.length));
export function knownClassSpells(levels:Level[],key:string){const known=new Set<string>();for(const l of levels){if(l.class_key!==key)continue;for(const x of spellRemovals(l))known.delete(x);for(const x of spellAdditions(l))known.add(x)}return [...known]}
export const spellLevelOf=(name:string)=>spellCatalog.find(s=>s.name===name)?.level;
const full=[4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22];
const half=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
const pact=[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15];
const third=[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13];
export function progressionLimits(key:string,n:number,levels:Level[]){if(n<1||n>20)return null;const extra=Number(n>=4)+Number(n>=10);if(key==='artificer')return {tricks:2+Number(n>=10)+Number(n>=14),spells:half[n-1]};if(key==='wizard')return {tricks:3+extra,spells:6+2*(n-1)};if(key==='warlock')return {tricks:2+extra,spells:pact[n-1]};if(key==='bard')return {tricks:2+extra,spells:full[n-1]};if(key==='sorcerer')return {tricks:4+extra,spells:n<=2?[2,4][n-1]:full[n-1]};if(key==='cleric'||key==='druid')return {tricks:(key==='cleric'?3:2)+extra,spells:full[n-1]};if(key==='paladin'||key==='ranger')return {tricks:0,spells:half[n-1]};if(n>=3&&arcaneSubclass(key,levels))return {tricks:(key==='rogue'?3:2)+Number(n>=10),spells:third[n-1]};return null}
export function canReplaceAtLevel(key:string,n:number,level:number,levels:Level[]){if(n<=1)return false;if(level===0)return ['artificer','cleric','druid','sorcerer','warlock'].includes(key)||(n>3&&arcaneSubclass(key,levels));return ['artificer','bard','sorcerer','warlock'].includes(key)||(n>3&&arcaneSubclass(key,levels))}
