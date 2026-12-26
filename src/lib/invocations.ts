import type {Level} from './dnd2024';
export type PickInvocation={id:string;detail?:string};
export type InvocationData={invocations?:PickInvocation[]};
type Rule=[string,string,number,string,string?,string?];
const wowRules:Rule[]=[
 ['legion','Pacto de la Legión',1,'Aprendes Find Familiar y puedes lanzarlo como acción de Magia sin gastar espacio para invocar un diablillo vil (Fel Imp). Cuando realizas la acción de Ataque, puedes renunciar a uno de tus ataques para que el familiar ataque una vez con su reacción.'],
 ['corruption','Maldición de la corrupción',2,'Si un enemigo comienza su turno bajo una maldición de un conjuro de brujo que lanzaste, como Hex, debe superar una salvación de Carisma. Si falla, recibe daño necrótico igual a tu modificador de Carisma.'],
 ['funnel','Embudo de salud',2,'Como acción adicional, gasta y tira tantos dados de golpe disponibles como desees. Suma tu modificador de Carisma a cada dado. Tu familiar u otro infernal bajo tu mando recibe el total en PG temporales.'],
 ['void','Llamado del vacío',5,'Al usar Find Familiar con el Pacto de la Legión, elige un diablillo vil o un abisario (Voidwalker). Con una acción adicional puedes ordenarle realizar la acción de Ataque. El familiar usa tu bonificador de ataque de conjuro en sus ataques. Si tu abisario recibe daño, puedes gastar tu reacción para otorgarle resistencia a ese daño.','legion'],
 ['demonologist','Maestro demonólogo',5,'Los infernales bajo tu mando también infligen el daño adicional de tu conjuro Hex contra su objetivo, como si atacaras tú.'],
 ['minions','Esbirros prescindibles',9,'Cuando muere tu familiar o una criatura invocada que controlas, tú u otra criatura a 60 pies o menos de ti recupera PG iguales a tu nivel de brujo más tu modificador de Carisma.'],
 ['summonLegion','Invocación de la Legión',9,'Puedes lanzar Planar Binding sin gastar espacio. Al hacerlo, invocas un guardia vil (Felguard), un can vil (Felhound), un íncubo o un súcubo como objetivo del conjuro. Recuperas este uso al terminar un descanso largo.','legion']
];
export const isWowInvocation=(id:string)=>wowRules.some(r=>r[0]===id);
export const rules:Rule[]=[
 ...wowRules,
 ['armor','Armadura de sombras',1,'Puedes lanzar Mage Armor sobre ti sin gastar un espacio.'],
 ['mind','Mente sobrenatural',1,'Ventaja para mantener la concentración mediante salvaciones de Constitución.'],
 ['blade','Pacto del filo',1,'Vincula un arma de pacto y usa Carisma para atacar con ella.'],
 ['chain','Pacto de la cadena',1,'Obtienes Find Familiar con formas adicionales y opciones de ataque.'],
 ['tome','Pacto del tomo',1,'Tu grimorio concede tres trucos y dos rituales de nivel 1.'],
 ['agonizing','Descarga agonizante',2,'Añade Carisma al daño del truco elegido.','','Truco de brujo que inflige daño'],
 ['spear','Lanza sobrenatural',2,'Amplía el alcance de un truco de daño con alcance mínimo de 10 pies.','','Truco de brujo que inflige daño'],
 ['repel','Descarga repelente',2,'Al impactar puedes alejar hasta 10 pies a un objetivo Grande o menor.','','Truco de brujo con ataque y daño'],
 ['devil','Vista del diablo',2,'Ves en penumbra y oscuridad, incluso mágica, hasta 120 pies.'],
 ['vigor','Vigor infernal',2,'Puedes lanzar False Life sobre ti sin espacio y con el resultado máximo.'],
 ['lessons','Lecciones de los primeros',2,'Elige una dote de origen distinta para cada selección.','','Dote de origen'],
 ['mask','Máscara de múltiples rostros',2,'Puedes lanzar Disguise Self sin gastar espacios.'],
 ['mist','Visiones brumosas',2,'Puedes lanzar Silent Image sin gastar espacios.'],
 ['leap','Salto sobrenatural',2,'Puedes lanzar Jump sobre ti sin gastar espacios.'],
 ['ascend','Paso ascendente',5,'Puedes lanzar Levitate sobre ti sin gastar espacios.'],
 ['smite','Castigo sobrenatural',5,'Al impactar con tu arma de pacto puedes gastar un espacio de pacto para causar daño de fuerza adicional.','blade'],
 ['gaze','Mirada de dos mentes',5,'Enlaza tus sentidos con otra criatura voluntaria.'],
 ['depth','Don de las profundidades',5,'Ganas movilidad acuática, respiración bajo el agua y acceso a Water Breathing.'],
 ['master','Inversión del maestro de la cadena',5,'Potencias el movimiento, los ataques y las defensas de tu familiar.','chain'],
 ['forms','Maestro de múltiples formas',5,'Puedes lanzar Alter Self sin gastar espacios.'],
 ['shadow','Uno con las sombras',5,'Puedes lanzar Invisibility sobre ti en penumbra u oscuridad sin gastar espacios.'],
 ['thirst','Filo sediento',5,'Puedes realizar dos ataques con tu arma de pacto al usar la acción de Ataque.','blade'],
 ['grave','Susurros de la tumba',7,'Puedes lanzar Speak with Dead sin gastar espacios.'],
 ['protect','Don de los protectores',9,'Inscribe nombres en el grimorio para proteger a sus portadores cuando caigan a 0 PG.','tome'],
 ['life','Bebedor de vida',9,'Tu arma de pacto puede infligir daño adicional y permitirte gastar un dado de golpe para sanar.','blade'],
 ['far','Visiones de reinos lejanos',9,'Puedes lanzar Arcane Eye sin gastar espacios.'],
 ['devour','Filo devorador',12,'Puedes realizar tres ataques con tu arma de pacto en lugar de dos.','thirst'],
 ['witch','Vista de bruja',15,'Obtienes visión verdadera a 30 pies.']
];
export const limit=(n:number)=>[0,1,3,3,3,5,5,6,6,7,7,7,8,8,8,9,9,9,10,10,10][n]??0;
export function known(ls:Level[]):PickInvocation[]{
 for(let i=ls.length-1;i>=0;i--){const l=ls[i] as Level&InvocationData;if(l.class_key==='warlock'&&Array.isArray(l.invocations))return l.invocations}
 return [];
}
export const label=(id:string)=>rules.find(r=>r[0]===id)?.[1]??id;
const key=(p:PickInvocation)=>p.id+'|'+(p.detail??'').trim().toLowerCase();
export function problem(ls:Level[],i:number){
 if(ls[i]?.class_key!=='warlock')return '';
 const part=ls.slice(0,i+1),n=part.filter(l=>l.class_key==='warlock').length;
 const list=known(part),before=known(ls.slice(0,i));
 if(list.length!==limit(n))return 'Brujo nivel '+n+' · Elige '+limit(n)+' invocaciones en total.';
 const seen=new Set<string>();
 for(const p of list){
 const rule=rules.find(r=>r[0]===p.id);
 if(!rule||rule[2]>n)return 'Invocación no disponible en este nivel.';
 if(rule[4]&&!list.some(v=>v.id===rule[4]))return rule[1]+' requiere '+label(rule[4])+'.';
 if(rule[5]&&!p.detail?.trim())return 'Completa la elección de '+rule[1]+'.';
 const k=rule[5]?key(p):p.id;
 if(seen.has(k))return 'Elección repetida en '+rule[1]+'.';
 seen.add(k);
 }
 if(before.filter(p=>!list.some(v=>key(v)===key(p))).length>1)return 'Solo puedes reemplazar una invocación por nivel de brujo.';
 return '';
}
