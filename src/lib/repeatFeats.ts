import type {Origin,Level} from './dnd2024';
export const isSkilled=(n:string)=>/^(skilled|hábil|habil|habilidoso)$/i.test((n||'').trim());
export type SkilledData={skilledPicks?:Record<string,string[]>};
export function skilledSlots(o:Origin,ls:Level[]){
 const rows:{id:string;choices:string[];level:number}[]=[];
 function add(v:SkilledData,id:string,level:number){rows.push({id,level,choices:v.skilledPicks?.[id]??[]});}
 if(isSkilled(o.feat))add(o as Origin&SkilledData,'origin',0);
 (o.extra??[]).forEach((n,i)=>{if(isSkilled(n))add(o as Origin&SkilledData,'extra'+i,0)});
 ls.forEach((l,i)=>{if(isSkilled(l.feat))add(l as Level&SkilledData,'level',i+1)});
 return rows;
}
export const skilledSkills=(o:Origin,ls:Level[])=>skilledSlots(o,ls).flatMap(row=>row.choices).filter(Boolean);
export function toggleRepeatable(picks:string[],name:string,max:number,repeatable:boolean){
 const i=picks.lastIndexOf(name);
 if(i>=0&&(!repeatable||picks.length>=max))return picks.filter((_,j)=>j!==i);
 return picks.length<max?[...picks,name]:picks;
}
