import {expandedSpecies} from './expandedSpecies';
export const abilities=['FUE','DES','CON','INT','SAB','CAR'];
export const classes: Record<string,{name:string;die:number;req:number[];saves:number[];sub:string[];caster:number;magic:number}>={
 artificer:{name:'Artificiero',die:8,req:[3],saves:[2,3],sub:[
  "Alquimista",
  "Armero",
  "Artillero",
  "Herrero de batalla",
  "Cartógrafo",
  "Reanimador"
],caster:0.5,magic:3},
 barbarian:{name:'Bárbaro',die:12,req:[0],saves:[0,2],sub:['Berserker','Corazón salvaje','Árbol del mundo','Fanático'],caster:0,magic:-1},
 bard:{name:'Bardo',die:8,req:[5],saves:[1,5],sub:['Danza','Glamour','Conocimiento','Valor'],caster:1,magic:5},
 cleric:{name:'Clérigo',die:8,req:[4],saves:[4,5],sub:['Vida','Luz','Engaño','Guerra'],caster:1,magic:4},
 druid:{name:'Druida',die:8,req:[4],saves:[3,4],sub:['Tierra','Luna','Mar','Estrellas'],caster:1,magic:4},
 fighter:{name:'Guerrero',die:10,req:[0],saves:[0,2],sub:['Campeón','Maestro de batalla','Caballero arcano','Guerrero psíquico'],caster:0,magic:-1},
 monk:{name:'Monje',die:8,req:[1,4],saves:[0,1],sub:['Mano abierta','Sombras','Elementos','Misericordia'],caster:0,magic:-1},
 paladin:{name:'Paladín',die:10,req:[0,5],saves:[4,5],sub:['Devoción','Gloria','Antiguos','Venganza'],caster:0.5,magic:5},
 ranger:{name:'Explorador',die:10,req:[1,4],saves:[0,1],sub:['Cazador','Maestro de bestias','Acechador sombrío','Viajero feérico'],caster:0.5,magic:4},
 rogue:{name:'Pícaro',die:8,req:[1],saves:[1,3],sub:['Ladrón','Asesino','Embaucador arcano','Alma psíquica'],caster:0,magic:-1},
 sorcerer:{name:'Hechicero',die:6,req:[5],saves:[2,5],sub:['Aberrante','Mecanismo','Dracónico','Magia salvaje'],caster:1,magic:5},
 warlock:{name:'Brujo',die:8,req:[5],saves:[4,5],sub:['Archifata','Celestial','Infernal','Gran antiguo'],caster:0,magic:5},
 wizard:{name:'Mago',die:6,req:[3],saves:[3,4],sub:['Abjurador','Adivino','Evocador','Ilusionista'],caster:1,magic:3},
};
export const species=Object.keys(expandedSpecies).sort((a,b)=>a.localeCompare(b,'es'));
export const backgrounds:Record<string,{stats:number[];feat:string;skills:string[]}>=Object.fromEntries(([
 ['Acólito',[3,4,5],'Iniciado en la magia (clérigo)',['Perspicacia','Religión']],['Artesano',[0,1,3],'Artesano',['Investigación','Persuasión']],['Charlatán',[1,2,5],'Hábil',['Engaño','Juego de manos']],['Criminal',[1,2,3],'Alerta',['Juego de manos','Sigilo']],['Artista',[0,1,5],'Músico',['Acrobacias','Interpretación']],['Granjero',[0,2,4],'Duro',['Trato con animales','Naturaleza']],['Guardia',[0,3,4],'Alerta',['Atletismo','Percepción']],['Guía',[1,2,4],'Iniciado en la magia (druida)',['Sigilo','Supervivencia']],['Ermitaño',[2,4,5],'Sanador',['Medicina','Religión']],['Mercader',[2,3,5],'Afortunado',['Trato con animales','Persuasión']],['Noble',[0,3,5],'Hábil',['Historia','Persuasión']],['Sabio',[2,3,4],'Iniciado en la magia (mago)',['Arcanos','Historia']],['Marinero',[0,1,4],'Matón de taberna',['Acrobacias','Percepción']],['Escriba',[1,3,4],'Hábil',['Investigación','Percepción']],['Soldado',[0,1,2],'Atacante salvaje',['Atletismo','Intimidación']],['Vagabundo',[1,4,5],'Afortunado',['Perspicacia','Sigilo']]
] as [string,number[],string,string[]][]).map(([n,stats,feat,skills])=>[n,{stats,feat,skills}]));
export const originFeats=['Alerta','Artesano','Sanador','Afortunado','Iniciado en la magia (clérigo)','Iniciado en la magia (druida)','Iniciado en la magia (mago)','Músico','Atacante salvaje','Hábil','Matón de taberna','Duro'];
export const skillStats:Record<string,number>={'Acrobacias':1,'Arcanos':3,'Atletismo':0,'Engaño':5,'Historia':3,'Interpretación':5,'Intimidación':5,'Investigación':3,'Juego de manos':1,'Medicina':4,'Naturaleza':3,'Percepción':4,'Perspicacia':4,'Persuasión':5,'Religión':3,'Sigilo':1,'Supervivencia':4,'Trato con animales':4};
export type Origin={race_choices?:Record<string,string>;species:string;lineage:string;background:string;method:string;scores:number[];bonuses:number[];feat:string;extra:string[];languages:string;skills:string[];rolled:number[]};
export type Level={expertise?:string[];class_key:string;hp_method:string;hp:number;subclass:string;feat:string;asi:number[];features:string;spells:string;resources:string};
export const emptyOrigin:Origin={species:'Humano',lineage:'',background:'Soldado',method:'points',scores:[8,8,8,8,8,8],bonuses:[2,1,0,0,0,0],feat:'Atacante salvaje',extra:[],languages:'Común',skills:[],rolled:[]};
export const newLevel=(key='fighter',method='average'):Level=>({class_key:key,hp_method:method,hp:0,subclass:'',feat:'',asi:[0,0,0,0,0,0],features:'',spells:'',resources:''});
export const mod=(n:number)=>Math.floor((n-10)/2);
export const classLevel=(levels:Level[],i:number)=>levels.slice(0,i+1).filter(l=>l.class_key===levels[i].class_key).length;
export const featLevel=(k:string,n:number)=>[4,8,12,16,19].includes(n)||(k==='fighter'&&[6,14].includes(n))||(k==='rogue'&&n===10);
export function stats(o:Origin,ls:Level[]){const scores=o.scores.map((n,i)=>n+o.bonuses[i]+ls.reduce((s,l)=>s+(l.asi[i]||0),0));const prof=2+Math.floor((Math.max(1,ls.length)-1)/4);const hp=ls.reduce((sum,l)=>sum+Math.max(1,l.hp+mod(scores[2])),0)+(o.feat==='Duro'||o.extra.includes('Duro')?2*ls.length:0);return {scores,prof,hp,ac:10+mod(scores[1]),initiative:mod(scores[1])+(o.species==='Harengon'?prof:0),speed:expandedSpecies[o.species]?.speed??30};}
const slotTable=[[],[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
export function arcaneSubclass(k:string,ls:Level[]){return ls.some(l=>l.class_key===k&&(k==='fighter'?/^(caballero arcano|guerrero arcano|eldritch knight)$/i.test(l.subclass.trim()):k==='rogue'?/^(embaucador arcano|tramposo arcano|arcane trickster)$/i.test(l.subclass.trim()):false));}
export function magic(ls:Level[]){const counts:Record<string,number>={};for(const l of ls)counts[l.class_key]=(counts[l.class_key]||0)+1;let caster=0;const users:string[]=[];for(const [k,n] of Object.entries(counts)){const c=classes[k];if(!c)continue;if(c.caster){caster+=Math.ceil(n*c.caster);users.push(k)}else if(arcaneSubclass(k,ls)){caster+=Object.keys(counts).length===1?Math.ceil(n/3):Math.floor(n/3);users.push(k)}}const w=counts.warlock||0;return {slots:slotTable[Math.min(20,caster)]||[],pact:w?{count:w===1?1:w<11?2:w<17?3:4,level:Math.min(5,Math.ceil(w/2))}:null,users};}
