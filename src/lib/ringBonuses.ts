export const ringAttributes=['Fuerza','Destreza','Constitución','Inteligencia','Sabiduría','Carisma'] as const;
export const ringNorm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const strengtheningRing=(name:string)=>/^anillos? (?:de )?fortalecimiento\b/.test(ringNorm(name));
export const coatedRing=(name:string)=>/^anillos? revestidos?\b/.test(ringNorm(name));
export const ringSaveIndex=(name:string)=>strengtheningRing(name)?ringAttributes.findIndex(a=>ringNorm(name).endsWith(' · '+ringNorm(a))):-1;
export type StrengtheningGroup='physical'|'magic';
export function strengtheningGroup(name:string):StrengtheningGroup|null{
 if(!strengtheningRing(name))return null;
 const n=ringNorm(name);
 if(/\bmagicos?$/.test(n))return 'magic';
 if(/\bfisicos?$/.test(n))return 'physical';
 // Los anillos comprados antes de la migración conservan su ID y pasan al grupo correspondiente.
 const old=ringAttributes.findIndex(a=>n.endsWith(' · '+ringNorm(a)));
 return old<0?null:old<3?'physical':'magic';
}
export const groupedStrengtheningRing=(name:string)=>strengtheningRing(name)&&/\b(?:fisicos?|magicos?)$/.test(ringNorm(name))&&!name.includes(' · ');
export const strengtheningTemplate=(name:string)=>strengtheningRing(name)&&!groupedStrengtheningRing(name)&&!name.includes(' · ');
export function ringNote(name:string){
 const group=strengtheningGroup(name);
 return group==='physical'?'(+1 a las salvaciones de FUE, DES y CON)':group==='magic'?'(+1 a las salvaciones de INT, SAB y CAR)':coatedRing(name)?'(+1 a la CA)':strengtheningTemplate(name)?'(Anillo antiguo sin tipo elegido)':'';
}
export function equippedRingBonuses(equipment:{equipment_id:string;item_name:string;quantity?:number}[],worn:Partial<Record<string,string>>){
 const saves=[0,0,0,0,0,0];let ac=0;const used=new Map<string,number>();
 for(const [slot,id] of Object.entries(worn)){
  if(!/^ring(?:[1-9]|10)$/.test(slot)||!id)continue;
  const e=equipment.find(x=>x.equipment_id===id);if(!e)continue;
  const count=used.get(id)??0;if(count>=Math.max(0,e.quantity??1))continue;
  used.set(id,count+1);
  const group=strengtheningGroup(e.item_name);
  if(group)for(const index of group==='physical'?[0,1,2]:[3,4,5])saves[index]++;
  else if(coatedRing(e.item_name))ac++;
 }
 return {ac,saves};
}
