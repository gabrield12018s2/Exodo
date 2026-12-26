import {skilledSkills} from './repeatFeats';
import {backgrounds,skillStats,classLevel,type Origin,type Level} from './dnd2024';
import {activeRaceChoices,racialSkills} from './expandedSpecies';
import {skillChoices} from './dndWorkspace';
import {expertiseGrant,scholarSkills} from './skillProficiency';
export const raceSkillKeys=['skill','skill2','skillOrTool'];
export const racialPicks=(o:Origin,n:number)=>activeRaceChoices(o.species,o.race_choices??{},n).filter(p=>raceSkillKeys.includes(p.id));
export const backgroundSkills=(o:Origin)=>backgrounds[o.background]?.skills??[];
export function raceSkillOptions(o:Origin,n:number,id:string){const p=racialPicks(o,n).find(x=>x.id===id);if(!p)return [];const other={...o.race_choices};delete other[id];const blocked=new Set([...backgroundSkills(o),...racialSkills(o.species,other)]);return p.options.filter(v=>!blocked.has(v));}
export function classSkillOptions(o:Origin,ls:Level[]){const blocked=new Set([...backgroundSkills(o),...racialSkills(o.species,o.race_choices)]);return (skillChoices[ls[0]?.class_key]?.options??[]).filter(v=>!blocked.has(v));}
export function selectedClassSkills(o:Origin,ls:Level[]){const opts=classSkillOptions(o,ls);return [...new Set(o.skills.filter(v=>opts.includes(v)))];}
export function classSkillCount(o:Origin,ls:Level[]){return Math.min(skillChoices[ls[0]?.class_key]?.count??0,classSkillOptions(o,ls).length);}
export function expertiseOptionsFor(o:Origin,ls:Level[],i:number){const l=ls[i];if(!l)return [];const prior=new Set(ls.slice(0,i).flatMap(v=>v.expertise??[]));const trained=new Set([...skilledSkills(o,ls.slice(0,i+1)),...o.skills,...backgroundSkills(o),...racialSkills(o.species,o.race_choices)]);return Object.keys(skillStats).filter(v=>trained.has(v)&&!prior.has(v)&&(l.class_key!=='wizard'||scholarSkills.includes(v)));}
export function expertiseCountFor(o:Origin,ls:Level[],i:number){return Math.min(expertiseGrant(ls[i].class_key,classLevel(ls,i)),expertiseOptionsFor(o,ls,i).length);}
export function cleanSkillChoices(o:Origin,ls:Level[]){const origin={...o,skills:selectedClassSkills(o,ls).slice(0,classSkillCount(o,ls))};const levels:Level[]=[];for(const [i,l] of ls.entries()){const next=[...levels,l];const opts=expertiseOptionsFor(origin,next,i);levels.push({...l,expertise:[...new Set(l.expertise??[])].filter(v=>opts.includes(v)).slice(0,expertiseCountFor(origin,next,i))});}return {origin,levels};}
export function skillChoiceProblem(o:Origin,ls:Level[]){for(const p of racialPicks(o,ls.length)){if(!raceSkillOptions(o,ls.length,p.id).includes(o.race_choices?.[p.id]??''))return `Selecciona ${p.label.toLowerCase()} sin repetir competencias.`;}if(o.skills.length!==classSkillCount(o,ls)||selectedClassSkills(o,ls).length!==o.skills.length)return 'Completa las competencias de clase sin duplicados.';for(const [i,l] of ls.entries()){const chosen=l.expertise??[],options=expertiseOptionsFor(o,ls,i);if(chosen.length!==expertiseCountFor(o,ls,i)||new Set(chosen).size!==chosen.length||chosen.some(v=>!options.includes(v)))return `Completa las pericias de nivel ${i+1}.`;}return '';}
