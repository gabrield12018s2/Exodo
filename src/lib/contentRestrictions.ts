import {useEffect,useState} from 'react';
import {createClient} from '@/lib/supabase/client';
import {spellCatalog,featCatalog} from '@/lib/dndCatalog';
import {expandedSpecies} from '@/lib/expandedSpecies';
import {subclassCatalog} from '@/lib/dndSubclasses';
import {classes,species} from '@/lib/dnd2024';
import {featBooks} from '@/lib/featBooks';
export type Kind='books'|'races'|'subclasses'|'spells';
export type Restrictions=Record<Kind,string[]>;
export const emptyRestrictions:Restrictions={books:[],races:[],subclasses:[],spells:[]};
export const bookNames:Record<string,string>={...featBooks,AAG:"Astral Adventurer's Guide",GGR:"Guildmasters' Guide to Ravnica",MOT:'Mythic Odysseys of Theros',MPMM:'Mordenkainen Presents: Monsters of the Multiverse',SCC:'Strixhaven: A Curriculum of Chaos',WoW:'D&D: World of Warcraft',XGE:"Xanathar's Guide to Everything",TCE:"Tasha's Cauldron of Everything",EGW:"Explorer's Guide to Wildemount",FTD:"Fizban's Treasury of Dragons",BMT:'The Book of Many Things',SAiS:'Sigil and the Outlands',SATO:'Sigil and the Outlands',"VSS'24":"Valda's Spire of Secrets: Player Pack"};
export const raceBook=(id:string)=>expandedSpecies[id]?.source??"PHB'24";
export const subBook=(k:string,n:string)=>subclassCatalog[k]?.[n]?.source??"PHB'24";
export const spellBook=(n:string)=>spellCatalog.find(s=>s.name===n)?.source??"PHB'24";
export const allowed=(r:Restrictions,kind:Kind,id:string,book?:string)=>!r[kind].includes(id)&&(!book||!r.books.includes(book));
export const catalog={races:species.map(id=>({id,name:id,book:raceBook(id)})),subclasses:Object.keys(classes).flatMap(k=>[...new Set([...classes[k].sub,...Object.keys(subclassCatalog[k]??{})])].map(n=>({id:`${k}:${n}`,name:`${n} · ${k}`,book:subBook(k,n)}))),spells:spellCatalog.map(s=>({id:s.name,name:s.name,book:s.source})),books:[] as {id:string;name:string;book?:string}[]};
catalog.books=[...new Set([...catalog.races,...catalog.subclasses,...catalog.spells].map(x=>x.book).concat(featCatalog.map(f=>f.book)))].map(id=>({id,name:bookNames[id]??id}));
export async function readRestrictions(id:string):Promise<Restrictions>{const {data,error}=await createClient().from('community_content_restrictions').select('blocked').eq('community_id',id).maybeSingle();if(error)throw error;const b=data?.blocked??{};return Object.fromEntries(Object.keys(emptyRestrictions).map(k=>[k,Array.isArray(b[k])?b[k].filter((x:unknown)=>typeof x==='string'):[]])) as Restrictions;}
export async function writeRestrictions(id:string,blocked:Restrictions){const {error}=await createClient().from('community_content_restrictions').upsert({community_id:id,blocked});if(error)throw error;}
export function useRestrictions(id:string){const [state,setState]=useState<{value:Restrictions;ready:boolean;error:string}>({value:emptyRestrictions,ready:false,error:''});useEffect(()=>{if(!id)return;let active=true;const load=()=>readRestrictions(id).then(value=>{if(active)setState({value,ready:true,error:''})}).catch(e=>{if(active)setState(s=>({...s,ready:false,error:e.message??String(e)}))});void load();window.addEventListener('focus',load);const timer=setInterval(load,15000);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load)}},[id]);return state;}
