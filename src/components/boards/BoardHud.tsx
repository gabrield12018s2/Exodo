'use client';
import {startWait} from './RollWait';
import {createPortal} from 'react-dom';
import CustomCounterPanel from '../characters/CustomCounterPanel';
import SpellSlotPanel,{spellSlotRows} from '../characters/SpellSlotPanel';
import {readSheet,invalidateSheet} from './boardPerformance';
import {racialSkills} from '@/lib/expandedSpecies';
import {useEffect, useMemo, useState, useRef} from 'react';
import {Users, Swords, Shield, ListChecks, X, UserCircle, Plus, Trash2, Settings, ExternalLink, NotebookPen, Sparkles, Hash} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {usePjResistance,ResistanceList,resistanceTypes,resistanceKey} from "./PjResistance";
import PlaySheet from '../characters/PlaySheet';
import CharacterNotes from '../characters/CharacterNotes';
import {skilledSkills} from '@/lib/repeatFeats';
import {hasSavingProficiency} from '@/lib/savingProficiency';
import {abilities, classes, backgrounds, skillStats, stats, mod, type Origin, type Level} from '@/lib/dnd2024';
import type {RollEntry} from './RollChat';
import {creatureKey} from './CreatureCreator';
import {DamageExpression,DamageIcon} from './DamageExpression';
import {VitalBars,ArmorBadge,type Vital} from './BoardVitals';

function WingIcon(){return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 20c2-4 1-8 5-11 3-2 8-3 13-7 0 4-1 7-5 10l3-1c-1 4-4 6-8 7l2 1c-3 2-7 2-10 1Z"/><path d="M4 20 16 9M8 16l4 1M11 13l4 1"/></svg>;}

export type BoardCharacter = {
  id: string;
  name: string;
  owner_id: string;
  image_url: string | null;
  character_id: string | null;
  token_path: string | null;
  size: number;
  pet_id?:string|null;
  token_url?:string;
  portrait_override?:string;
};

export type SaveCast={name:string;formula:string;attribute:number;dc:number;shape:string;size:number;width:number;range:number;success:string;caster:string;abilityModifiers?:number[]};
import {skillProficiency,skillProficiencyBonus} from '@/lib/skillProficiency';
import {useCharacterRolls,writeCharacterRoll,rollAction} from './characterRolls';
import QuickRollEditor,{type QuickRoll,attackWithProficiency,criticalFormula} from './QuickRollEditor';
const abilityLabels=["FUE","DEX","CON","INT","SAB","CAR"];
const abilityTags=["fue","dex","con","int","sab","car"];
const normalizeTag=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const isAbilityTag=(v:string)=>[...abilityTags,"des","str","wis","cha"].includes(normalizeTag(v));
const damageTypes:Record<string,string>={Cortante:"#e0e0e0",Contundente:"#c5b6a0",Perforante:"#bfc8d8",Ácido:"#a3d65c",Frío:"#78d8ff",Fuego:"#ff9860",Fuerza:"#ff6b6b",Necrótico:"#9fc989",Psíquico:"#f5a4df",Radiante:"#ffe29a",Relámpago:"#e9dc67",Trueno:"#aab5ff",Veneno:"#a6e378"};
const emptyQuick=()=>({id:"",name:"",attack:"0",damage:"1d6",description:""});
export function parseAttack(text:string){const v=text.replace(/\s/g,'').replace(/\(([^()]+)\)/g,(full,tag)=>isAbilityTag(tag)?'':full);if(!/^[+-]?\d{1,4}(?:[+-]\d{1,4})*$/.test(v))return null;const n=(v.match(/[+-]?\d+/g)||[]).reduce((sum,x)=>sum+Number(x),0);return Number.isSafeInteger(n)&&Math.abs(n)<=9999?n:null;}
export function parseDamage(formula:string){const v=formula.replace(/\s/g,'');if(!v||v.length>500)return null;const re=/([+-]?)(?:(\d{1,2})d(\d{1,3})|(\d{1,4}))((?:\([^()]+\))*)/iy;let pos=0,bonus=0;const groups:{count:number;sides:number;type?:string}[]=[];while(pos<v.length){re.lastIndex=pos;const m=re.exec(v);if(!m||(pos>0&&!m[1]))return null;pos=re.lastIndex;let type:string|undefined;for(const tag of Array.from(m[5].matchAll(/\(([^()]+)\)/g))){const found=Object.keys(damageTypes).find(t=>normalizeTag(t)===normalizeTag(tag[1]));if(found){if(type&&type!==found)return null;type=found;}else if(!m[4]||!isAbilityTag(tag[1]))return null;}if(m[2]){if(m[1]==='-'||+m[2]<1||+m[3]<2||+m[3]>100)return null;groups.push({count:+m[2],sides:+m[3],type});}else bonus+=(m[1]==='-'?-1:1)*Number(m[4]);}if(groups.reduce((n,g)=>n+g.count,0)>50)return null;return {groups,bonus};}
function coloredFormula(formula:string){return <DamageExpression formula={formula}/>;}
function appendModifier(text:string,n:number,tag?:string){const suffix=(n>=0?'+':'')+n+(tag?`(${tag})`:'');return text.trim()?text.replace(/\+$/,'')+suffix:suffix;}
type SheetData = {
  characterId:string;
  origin: Origin;
  levels: Level[];
  overrides: Record<string, number>;
  equipment: {equipment_id: string; item_name: string}[];
};

export default function BoardHud({characters,communityId,sessionId,boardId,onRoll,vitals,activeCreatureId,onSaveCast,creatureRows}: {creatureRows?:Record<string,{info:Record<string,unknown>}>;onSaveCast?:(cast:SaveCast)=>void;activeCreatureId?:string;characters: BoardCharacter[];communityId?:string;sessionId?:string;boardId?:string;onRoll:(r:RollEntry)=>void;vitals:Record<string,Vital>}) {
  const [db] = useState(createClient);
  const [selectedId, setSelectedId] = useState('');
  const [menu, setMenu] = useState('');
  const [popupPositions,setPopupPositions]=useState<Record<string,{x:number;y:number}>>({});
  function movePopup(e:React.PointerEvent<HTMLDivElement>){if(e.button!==0||(e.target as HTMLElement).closest('button,input,select,textarea,a,.xb-sheet-vertical'))return;const el=e.currentTarget.parentElement;if(!el)return;const rect=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,handle=e.currentTarget,key=menu;handle.setPointerCapture(e.pointerId);e.preventDefault();const move=(ev:PointerEvent)=>setPopupPositions(old=>({...old,[key]:{x:Math.max(0,Math.min(window.innerWidth-rect.width,rect.left+ev.clientX-sx)),y:Math.max(0,Math.min(window.innerHeight-44,rect.top+ev.clientY-sy))}}));const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);handle.removeEventListener('lostpointercapture',end)};handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);handle.addEventListener('lostpointercapture',end);}

  const [data, setData] = useState<SheetData | null>(null);
  const [sheetRevision,setSheetRevision]=useState(0);
  useEffect(()=>{const refresh=()=>{invalidateSheet(db);setSheetRevision(n=>n+1)};const sync=(e:StorageEvent)=>{if(e.key?.startsWith('exodo:sheet-revision:'))refresh()};window.addEventListener('exodo-sheet-updated',refresh);window.addEventListener('storage',sync);return()=>{window.removeEventListener('exodo-sheet-updated',refresh);window.removeEventListener('storage',sync)}},[db]);
  const [error, setError] = useState('');
  const [roll, setRoll] = useState('');
  const [mode, setMode] = useState('normal');
  const [critical,setCritical]=useState(false);
  const [initiativeDice,SetInitiativeDice]=useState('');
  const [initiativeConfig,SetInitiativeConfig]=useState(false);
  const [initiativeDraft,SetInitiativeDraft]=useState('');
  const [initiativeError,SetInitiativeError]=useState('');
  useEffect(()=>{if(menu!=='Competencias')SetInitiativeConfig(false)},[menu]);
  useEffect(()=>{if(!initiativeConfig)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')SetInitiativeConfig(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[initiativeConfig]);


  useEffect(()=>{if(activeCreatureId){setSelectedId(activeCreatureId);setMenu('');}},[activeCreatureId]);
  const isCreature=(id:string)=>{try{return !!creatureRows?.[id]||!!localStorage.getItem(creatureKey(id))}catch{return false}};
  const people=characters.filter(x=>!x.pet_id&&!isCreature(x.id));
  const companions=characters.filter(x=>!!x.pet_id||isCreature(x.id));
  const character = characters.find(x => x.id === selectedId) || people[0] || characters.find(x=>x.id===activeCreatureId) || companions[0];
  useEffect(()=>{setCritical(false)},[character?.id]);
  const initiativeKey=`exodo:initiative-formula:${character?.character_id||character?.id||''}`;
  useEffect(()=>{SetInitiativeConfig(false);try{SetInitiativeDice(localStorage.getItem(initiativeKey)||'')}catch{SetInitiativeDice('')}},[initiativeKey]);
  function initiativeFormula(bonus:number){const old=typeof window!=='undefined'?localStorage.getItem(initiativeKey.replace('initiative-formula','initiative-dice')):'';return initiativeDice||`1d20${signed(bonus)}${old?`+${old}`:''}`;}
  function initiativeParts(formula:string){const v=formula.replace(/\s/g,'').toLowerCase();if(!/^1d20(?:[+-]\d{1,4}|\+\d{1,2}d\d{1,3})*$/.test(v))return null;return parseDamage('0'+v.slice(4));}
  function saveInitiativeDice(){const formula=initiativeDraft.replace(/\s/g,'').toLowerCase();if(!initiativeParts(formula)){SetInitiativeError('Usa 1d20 seguido de modificadores o dados, por ejemplo 1d20+5+1d8+2d4.');return;}try{localStorage.setItem(initiativeKey,formula);SetInitiativeDice(formula);SetInitiativeConfig(false);setRoll('');}catch{SetInitiativeError('No se pudo guardar la iniciativa.');}}


  const [localQuick,Q]=useState<QuickRoll[]>([]),[draft,D]=useState<QuickRoll|null>(null),[quickError,QE]=useState('');

  const shared=useCharacterRolls(character?.character_id??'',menu==='Tiradas');
  const key=`exodo:quick-rolls:v1:${character?.character_id||character?.id||''}`;
  useEffect(()=>{D(null);QE('');if(character?.character_id){Q([]);return;}function load(){try{const old:QuickRoll[]=JSON.parse(localStorage.getItem(key)||'[]');const sheet=character?.character_id?JSON.parse(localStorage.getItem(`exodo:actions:v1:${character.character_id}`)||'[]'):[];const map=new Map(old.map(q=>[q.id,q]));for(const a of sheet)if(a.boardRoll)map.set(a.id,a.boardRoll);Q([...map.values()]);}catch{Q([])}}load();D(null);QE('');window.addEventListener('exodo-actions',load);const sync=(e:StorageEvent)=>{if(e.key===key||e.key===`exodo:actions:v1:${character?.character_id}`)load()};window.addEventListener('storage',sync);return()=>{window.removeEventListener('exodo-actions',load);window.removeEventListener('storage',sync)}},[key,character?.character_id]);
  function persist(next:QuickRoll[],skipRemote=false){try{localStorage.setItem(key,JSON.stringify(next));Q(next);if(character?.character_id){const ak=`exodo:actions:v1:${character.character_id}`;const old=JSON.parse(localStorage.getItem(ak)||'[]');const rows=next.map(q=>({id:q.id,name:q.name,category:'Otra',weapon:'',timing:'Acción',attack:q.save?'Salvación':q.attack?'Cuerpo a cuerpo':'Sin tirada',ability:'none',proficient:false,bonus:parseAttack(q.attack)||0,range:'',damage:q.damage,damageType:q.damageType||'',addAbility:false,saveAbility:abilityLabels[q.save?.attribute??1],dc:q.save?String(q.save.dc):'',target:'',description:q.description,boardRoll:q}));localStorage.setItem(ak,JSON.stringify([...old.filter((a:{id:string;boardRoll?:QuickRoll})=>!a.boardRoll&&!rows.some(r=>r.id===a.id)),...rows]));window.dispatchEvent(new Event('exodo-actions'));}if(!skipRemote&&character&&isCreature(character.id))void db.rpc('exodo_creature_actions',{c:character.id,actions_data:next}).then(({error})=>{if(error)QE(error.message);else window.dispatchEvent(new Event('exodo-creature-sync'))});return true}catch{QE('No se pudo guardar');return false}}
  async function deleteQuick(id:string){
   if(!character)throw Error('Selecciona un personaje');
   if(character.character_id){await writeCharacterRoll(db,character.character_id,id,null);D(null);QE('');return;}
   const creatureAction=isCreature(character.id);
   if(creatureAction){const {error}=await db.rpc('exodo_creature_action_delete',{c:character.id,action_id:id});if(error)throw Error(error.message);}
   const latest:QuickRoll[]=JSON.parse(localStorage.getItem(key)||'[]');
   localStorage.setItem(key,JSON.stringify(latest.filter(q=>q.id!==id)));
   if(character.character_id){const ak=`exodo:actions:v1:${character.character_id}`,old=JSON.parse(localStorage.getItem(ak)||'[]');localStorage.setItem(ak,JSON.stringify(old.filter((a:{id:string})=>a.id!==id)));}
   Q(old=>old.filter(q=>q.id!==id));window.dispatchEvent(new Event('exodo-actions'));if(creatureAction)window.dispatchEvent(new Event('exodo-creature-sync'));D(null);QE('');
  }
  function iconUrl(path?:string){return path&&/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(path)?db.storage.from('roll-icons').getPublicUrl(path).data.publicUrl:undefined}
  const sheetRef=useRef<HTMLDivElement>(null);
  function resizeSheet(e:React.PointerEvent<HTMLDivElement>,side:string){const el=sheetRef.current;if(!el)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const start=e.clientX,startY=e.clientY,rect=el.getBoundingClientRect(),handle=e.currentTarget;function move(ev:PointerEvent){if(side==='top'||side==='bottom'){const dy=ev.clientY-startY;const height=Math.max(Math.min(240,window.innerHeight-16),Math.min(side==='top'?rect.height-dy:rect.height+dy,side==='top'?rect.bottom-8:window.innerHeight-rect.top-8));el!.style.maxHeight='none';el!.style.height=height+'px';el!.style.top=(side==='top'?rect.bottom-height:rect.top)+'px';return}const dx=ev.clientX-start;const width=Math.max(Math.min(520,window.innerWidth-16),Math.min(side==='left'?rect.width-dx:rect.width+dx,side==='left'?rect.right-8:window.innerWidth-rect.left-8));el!.style.width=width+'px';el!.style.left=(side==='left'?rect.right-width:rect.left)+'px';el!.style.transform='none'}function stop(){handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop)}handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop)}
  const portrait = character?.portrait_override || character?.token_url || character?.image_url || (character?.token_path?.startsWith('http') ? character.token_path : '') || '';

  useEffect(() => {
    setData(old=>old?.characterId===character?.character_id?old:null);
    setError('');
    setRoll('');
    if (!character?.character_id) return;

    let alive = true;
    const cid = character.character_id;

    void (async () => {
      const [sheetResult, levelResult, equipmentResult] = await readSheet(db,cid);

      if (!alive) return;
      if (sheetResult.error || levelResult.error || !sheetResult.data?.origin || !levelResult.data?.length) {
        setError('No hay una hoja completa disponible.');
        return;
      }

      setData({
        characterId:cid,
        origin: sheetResult.data.origin,
        levels: levelResult.data.map(x => ({...x.selections, class_key: x.class_key})),
        overrides: sheetResult.data.play_overrides || {},
        equipment: equipmentResult.data || [],
      });
    })();

    return () => {
      alive = false;
    };
  }, [character?.character_id, db,sheetRevision]);

  const creatureSnapshot=character?creatureRows?.[character.id]?.info:undefined;
  const creature=useMemo(()=>{if(!character||character.character_id)return null;try{const raw=(creatureSnapshot??JSON.parse(localStorage.getItem(creatureKey(character.id))||'null')) as {scores?:number[];modifiers?:number[];saves?:number[];resistances?:string[];immunities?:string[];vulnerabilities?:string[];speed:number;type:string;cr:string;notes:string}|null;if(!raw||!Array.isArray(raw.scores))return null;const scores=Array.from({length:6},(_,i)=>raw.scores?.[i]??10);const modifiers=scores.map((n,i)=>raw.modifiers?.[i]??mod(n));return {...raw,scores,modifiers,saves:scores.map((n,i)=>raw.saves?.[i]??modifiers[i])}}catch{return null}},[character?.id,character?.character_id,creatureSnapshot]);
  function abilityBonus(key?:string){if(key&&creature)return (creature.modifiers[Number(key)]??0);if(!data||!key)return 0;const i=Number(key);return mod(data.overrides[`score${i}`]??stats(data.origin,data.levels).scores[i]);}
  function attackFormula(q:QuickRoll){return q.attackAbility?appendModifier(q.attack,abilityBonus(q.attackAbility),abilityTags[Number(q.attackAbility)]):q.attack;}
  const currentProf=data?(data.overrides.prof??stats(data.origin,data.levels).prof):0;
  const quick=character?.character_id?shared.rows.map(a=>{if(a.boardRoll)return a.boardRoll;const m=a.ability==='none'?0:abilityBonus(String(a.ability??'0'));let damage=String(a.damage??'');if(damage&&a.damageType&&!damage.includes('(')&&!['Curación','Otro'].includes(String(a.damageType)))damage=damage.replace(/(\d+d\d+)/i,`$1(${String(a.damageType).toLowerCase()})`);if(damage&&a.addAbility&&m)damage=appendModifier(damage,m);return {id:a.id,name:a.name,attack:a.attack==='Sin tirada'||a.attack==='Salvación'?'':String(m+Number(a.bonus||0)),damage,description:String(a.description??''),autoProficiency:!!a.proficient,save:a.attack==='Salvación'?{attribute:Math.max(0,abilityLabels.indexOf(String(a.saveAbility))),dc:Number(a.dc)||8+currentProf+m+Number(a.bonus||0),shape:'Individual',size:5,width:5,range:10000,success:'half'}:undefined} as QuickRoll}):localQuick;
  function attackTotal(q:QuickRoll){return (parseAttack(attackWithProficiency(q,currentProf))||0)+abilityBonus(q.attackAbility)}
  function damageFormula(q:QuickRoll){let v=q.damage;if(q.damageType&&v&&!v.includes('('))v=v.replace(/(\d+d\d+)/i,`$1(${q.damageType.toLowerCase()})`);if(q.damageAbility&&v)v=appendModifier(v,abilityBonus(q.damageAbility));return v;}
  function editQuick(q:QuickRoll){D({...q,attack:attackFormula(q),damage:damageFormula(q),attackAbility:undefined,damageAbility:undefined,damageType:undefined});QE('')}
  const rows = useMemo<{name:string;bonus:number;rank?:number;stat?:string;damage?:string;description?:string}[]>(() => {
    if(creature&&menu==='Salvaciones')return abilityLabels.map((name,i)=>({name,bonus:creature.saves[i]}));
    if(creature&&menu==='Competencias')return [{name:'Iniciativa',bonus:creature.modifiers[1]},...abilityLabels.map((name,i)=>({name,bonus:creature.modifiers[i]})),...Object.entries(skillStats).map(([name,i])=>({name,bonus:creature.modifiers[i]}))];
    if (!data || !character) return [] as {name: string; bonus: number; damage?: string;description?:string}[];

    const {origin, levels, overrides} = data;
    const base = stats(origin, levels);
    const scores = base.scores.map((value, index) => overrides[`score${index}`] ?? value);
    const prof = overrides.prof ?? base.prof;

    if (menu === 'Salvaciones') {
      return abilities.map((name,index)=>{
        const flag=overrides[`saveprof:${index}`];
        const trained=flag===undefined?hasSavingProficiency(classes[levels[0]?.class_key]?.saves,levels,index):flag===1;
        return {name,rank:trained?1:0,bonus:overrides[`save${index}`]??(mod(scores[index])+(trained?prof:0))};
      });
    }

    if(menu==='Competencias'){
      const extra=skilledSkills(origin,levels);
      const skills=Object.entries(skillStats).map(([name,i])=>{
        const rank=skillProficiency(overrides,name,extra.includes(name)||origin.skills.includes(name)||!!backgrounds[origin.background]?.skills.includes(name)||racialSkills(origin.species,origin.race_choices).includes(name),levels);
        return {name,rank,stat:abilityLabels[i],bonus:overrides[`skill:${name}`]??(mod(scores[i])+skillProficiencyBonus(prof,rank))};
      });
      return [{name:'Iniciativa',bonus:overrides.initiative??(mod(scores[1])+(origin.species==='Harengon'?prof:0))},...abilities.map((name,i)=>({name,bonus:mod(scores[i])})),...skills];
    }

    return [];
  }, [character, data, menu, creature]);

  const checks=rows.filter(r=>r.name!=='Iniciativa');
  const passive=checks.find(r=>r.name==='Percepción');
  const resistance=usePjResistance(character&&!isCreature(character.id)?character.id:undefined);
  if (!character) return null;

  function signed(n: number) {
    return n >= 0 ? `+${n}` : `${n}`;
  }

  async function rollDice(name: string, bonus: number, description?:string, attackExpression?:string, iconPath?:string,kindOverride?:string) {
    if (!character || !Number.isInteger(bonus)) return;
    if(name==='Iniciativa'&&menu==='Competencias'){if(initiativeConfig){setRoll('Guarda primero la fórmula de iniciativa.');return;}const formula=initiativeFormula(bonus),parts=initiativeParts(formula);if(!parts){setRoll('Fórmula de iniciativa inválida.');return;}const groups=parts.groups.map(g=>({...g,dice:Array.from({length:g.count},()=>1+Math.floor(Math.random()*g.sides))}));const extra=groups.flatMap(g=>g.dice).reduce((a,b)=>a+b,0),modifier=parts.bonus+extra;const breakdown=groups.map(g=>`${g.count}d${g.sides}: [${g.dice.join(', ')}]`).join(' · ');if(sessionId||boardId){const finish=startWait(sessionId||boardId,character.name+' · Iniciativa');try{const {data,error}=await db.rpc('exodo_turn_roll',{bid:boardId||null,sid:sessionId||null,cid:character.id,bonus_arg:modifier,mode_arg:mode});if(error){setRoll(error.message);return;}window.dispatchEvent(new Event('exodo-turn-refresh'));window.dispatchEvent(new Event('exodo-chat-refresh'));const total=Number(data.total);const body=`${character.name} · Iniciativa: ${formula} · d20 elegido: ${total-modifier}${breakdown?' · '+breakdown:''} · Modificador: ${parts.bonus} · Total: ${total}`;setRoll(`Iniciativa: ${total}`);try{if(sessionId){const {data:auth}=await db.auth.getUser();if(!auth.user)throw Error('Sesión no disponible');const {error}=await db.from('exodo_board_chat_messages').insert({session_id:sessionId,author_id:auth.user.id,body});if(error)throw error;window.dispatchEvent(new Event('exodo-chat-refresh'));}else{const {error}=await db.rpc('exodo_board_chat_offline',{bid:boardId,item:crypto.randomUUID(),content:body});if(error)throw error;}}catch{setRoll(body+' · No se pudo publicar el desglose.');}finally{window.dispatchEvent(new Event('exodo-chat-refresh'));}return;}finally{finish()}}const a=1+Math.floor(Math.random()*20),b=1+Math.floor(Math.random()*20),chosen=mode==='adv'?Math.max(a,b):mode==='dis'?Math.min(a,b):a,total=chosen+modifier;onRoll({id:crypto.randomUUID(),actor:'Local',character:character.name,board_character_id:character.id,label:`Iniciativa\n${character.name} · Iniciativa: ${formula} · d20 elegido: ${chosen}${breakdown?' · '+breakdown:''} · Modificador: ${parts.bonus} · Total: ${total}`,mode,dice:mode==='normal'?[a]:[a,b],bonus:modifier,total,created_at:new Date().toISOString()});setRoll(`Iniciativa: ${total} · ${breakdown}`);return;}

    const kind=kindOverride||(menu==='Tiradas'?'Ataque':menu==='Salvaciones'?'Salvación':'Prueba de habilidad');
    const expression=attackExpression?.trim();
    const label=[`${kind}: ${name}`,expression?`Fórmula de ataque: ${expression}`:undefined,iconPath?`Icono de tirada: ${iconPath}`:undefined,description].filter(Boolean).join("\n");
    if (sessionId) {
      const finish=startWait(sessionId,character.name+' · '+label);try{      const {data,error}=await db.rpc('exodo_submit_roll',{s:sessionId,r:character.id,label,modifier:bonus,roll_mode:mode});
      if(error){setRoll(error.message);return;}
      if(data?.id&&Array.isArray(data.dice)){onRoll(data as RollEntry);if(kind==='Ataque'){const natural=Number(data.total)-bonus;setCritical(natural===20);}}window.dispatchEvent(new Event("exodo-attack-refresh"));setRoll(`${name}: ${data.total}`);return;}finally{finish()}
    }
    const a=1+Math.floor(Math.random()*20), b=1+Math.floor(Math.random()*20);
    const value=mode==='adv'?Math.max(a,b):mode==='dis'?Math.min(a,b):a;
    const entry:RollEntry={id:crypto.randomUUID(),actor:'Local',character:character.name,board_character_id:character.id,label,mode,dice:mode==='normal'?[a]:[a,b],bonus,total:value+bonus,created_at:new Date().toISOString()};
    if(kind==='Ataque')setCritical(value===20);onRoll(entry);setRoll(`${name}: ${entry.total}`);
  }

  async function rollDamage(name:string,formula:string,description?:string,damageType?:string,iconPath?:string){if(!character)return;const f=parseDamage(formula);if(!f){setRoll('Fórmula no válida: '+formula);return}if(critical&&f.groups.reduce((n,g)=>n+g.count,0)>25){setRoll('El crítico excede el límite de 50 dados.');return}const damageGroups=f.groups.map(g=>({...g,count:g.count*(critical?2:1),dice:Array.from({length:g.count*(critical?2:1)},()=>1+Math.floor(Math.random()*g.sides))}));if(critical)formula=criticalFormula(formula);const dice=damageGroups.flatMap(g=>g.dice);const total=dice.reduce((a,b)=>a+b,0)+f.bonus;const entry:RollEntry={id:crypto.randomUUID(),actor:'Local',character:character.name,board_character_id:character.id,label:[`Daño: ${name}`,iconPath?`Icono de tirada: ${iconPath}`:undefined,critical?'Daño crítico':undefined,description].filter(Boolean).join('\n'),mode:'damage',dice,bonus:f.bonus,total,created_at:new Date().toISOString(),formula,damageType,damageGroups};if(sessionId){const finish=startWait(sessionId,character.name+' · Daño: '+name);try{const {data,error}=await db.rpc("exodo_damage_roll_publish",{s:sessionId,entry});if(error){setRoll(error.message);return;}onRoll(data?.id?data as RollEntry:entry);window.dispatchEvent(new Event("exodo-damage-refresh"));}finally{finish()}}else onRoll(entry);setRoll(`${name}: ${total}`)}
  return (
    <div className="xb-hud">
      {activeCreatureId===character.id&&creature&&<div className="xb-creature-saves"><div className="xb-creature-saves-head"><strong>{character.name} · Salvaciones</strong><select aria-label="Modo de salvación" value={mode} onChange={e=>setMode(e.target.value)}><option value="normal">Normal</option><option value="adv">Ventaja</option><option value="dis">Desventaja</option></select></div><div className="xb-creature-saves-grid">{abilityLabels.map((a,i)=><button key={a} onClick={()=>void rollDice(a,creature.saves[i],undefined,undefined,undefined,'Salvación')}><small>{a}</small><strong>{signed(creature.saves[i])}</strong></button>)}</div></div>}
      <button title="Elegir personaje" className={menu === 'Elegir' ? 'active' : ''} onClick={() => setMenu(menu === 'Elegir' ? '' : 'Elegir')}>
        <span className="xb-hex-face" aria-hidden="true"><Users size={20} /></span><span className="xb-tool-name">Personajes</span>
      </button>

      <div className="xb-portrait-wrap"><button
        title="Hoja de personaje · también puedes arrastrarlo como ficha"
        className={`xb-token-portrait ${menu === 'Hoja' ? 'active' : ''}`}
        draggable
        onDragStart={e => e.dataTransfer.setData('application/x-exodo-character', character.id)}
        onClick={() => setMenu(menu === 'Hoja' ? '' : 'Hoja')}
      >
        {portrait ? <img src={portrait} alt={character.name} /> : <UserCircle />}
      </button>

      <button type="button" className="xb-tool-name xb-open-sheet" onClick={() => setMenu(menu === 'Hoja' ? '' : 'Hoja')}>Hoja de personaje</button><ArmorBadge value={vitals[character.id]} character={character}/></div>
      <VitalBars value={vitals[character.id]} character={character}/><div className="xb-resistance-icons">{resistanceTypes.filter(t=>resistance.types.includes(resistanceKey(t))).map(t=><DamageIcon key={t} type={t}/>)}</div>
      {[{name: 'Tiradas', Icon: Swords}, {name: 'Salvaciones', Icon: WingIcon}, {name: 'Competencias', Icon: ListChecks},...(!creature&&data&&data.characterId===character.character_id&&spellSlotRows(data.levels).some(r=>r.max>0)?[{name:'Espacios de conjuro',Icon:Sparkles}]:[]),...(character.character_id&&!creature?[{name:'Contadores',Icon:Hash}]:[]),{name:'Resistencias',Icon:Shield},...((character.character_id||creature)?[{name:'Notas',Icon:NotebookPen}]:[])].map(({name, Icon}) => (
        <button key={name} title={name}  className={menu === name ? 'active' : ''} onClick={() => {setMenu(menu === name ? '' : name); setRoll('');}}>
          <span className="xb-hex-face" aria-hidden="true"><Icon /></span><span className="xb-tool-name">{name}</span>
        </button>
      ))}

      {menu && (
        <div style={popupPositions[menu]?{left:popupPositions[menu].x,top:popupPositions[menu].y,right:'auto',bottom:'auto',transform:'none'}:undefined} ref={menu==='Hoja'?sheetRef:undefined} className={menu === 'Hoja' ? 'xb-hud-sheet' : `xb-hud-popup${' xb-grimoire'}`}>
          {menu==='Hoja'&&['left','right'].map(side=><div key={side} className={`xb-sheet-resize ${side}`} onPointerDown={e=>resizeSheet(e,side)}/>)}{menu==='Hoja'&&<div className="xb-sheet-bottom-anchor"><div className="xb-sheet-vertical bottom" onPointerDown={e=>resizeSheet(e,'bottom')}/></div>}
          <div onPointerDown={movePopup} style={{cursor:'grab',touchAction:'none'}} className={menu==='Hoja'?'xb-sheet-actions':'xb-pagehead'}>
            {menu==='Hoja'&&<div className="xb-sheet-vertical top" onPointerDown={e=>resizeSheet(e,'top')}/>}
            {menu!=='Hoja'&&<strong className="xb-sheet-title">{menu}<small>{character.name}</small></strong>}
            <div className="xb-head-actions">{menu==='Hoja'&&character.character_id&&!creature&&<button title="Abrir hoja completa en otra pestaña" onClick={()=>window.open('/?community='+encodeURIComponent(communityId||'')+'&personaje='+encodeURIComponent(character.character_id!), '_blank','noopener,noreferrer')}><ExternalLink size={16}/></button>}{menu==='Tiradas'&&(!character.character_id||shared.canEdit)&&<button title="Añadir tirada" onClick={()=>{D(emptyQuick());QE('')}}><Plus size={16}/></button>}<button onClick={() => setMenu('')}><X size={16} /></button></div>
          </div>

          {menu==='Contadores'&&character.character_id?<CustomCounterPanel key={character.character_id} characterId={character.character_id}/>:menu==='Espacios de conjuro'?data&&data.characterId===character.character_id&&character.character_id?<SpellSlotPanel key={character.character_id} characterId={character.character_id} levels={data.levels}/>:<p>Cargando hoja…</p>:menu==='Notas'&&(character.character_id||creature)?<CharacterNotes key={character.character_id||character.id} characterId={character.character_id||character.id} creature={!character.character_id} heading={false}/>:menu==='Resistencias'?(creature?<div className="xb-defense-summary">
 {(['resistances','immunities','vulnerabilities'] as const).map(key=>{
   const values=creature[key];
   return <section key={key}><strong>{{resistances:'Resistencias',immunities:'Inmunidades',vulnerabilities:'Vulnerabilidades'}[key]}</strong>
   <div>{Array.isArray(values)&&values.length?values.join(' · '):'Ninguna'}</div></section>
 })}
 </div>:<ResistanceList state={resistance}/>):menu === 'Elegir' ? (
            <div className="xb-hud-list">
              {[...people,...companions].map((item,index) => {
                const itemPortrait = item.token_url || item.image_url || (item.token_path?.startsWith('http') ? item.token_path : '') || '';
                return (
                  <div key={item.id}>{index===0&&people.length>0&&<small style={{display:"block",color:"#aaa",padding:"8px 0"}}>PERSONAJES</small>}{index===people.length&&companions.length>0&&<small style={{display:"block",color:"#aaa",padding:"12px 0 6px",borderTop:people.length?"1px solid #555":undefined}}>CRIATURAS</small>}<button style={{width:"100%"}} className={`xb-hud-choice ${character.id === item.id ? 'active' : ''}`} onClick={() => {setSelectedId(item.id); setMenu('');}}>
                    <span className="xb-hud-choice-main">
                      {itemPortrait ? <img className="xb-roster-icon" src={itemPortrait} alt={item.name} /> : <UserCircle size={18} />}
                      <span>{item.name}</span>
                    </span>
                    {character.id === item.id && <strong>Activo</strong>}
                  </button></div>
                );
              })}
            </div>
          ) : error && menu!=='Tiradas' ? (
            <p>{error}</p>
          ) : !data && !creature && menu!=='Tiradas' ? (
            <p>{character.character_id ? 'Cargando hoja…' : 'Personaje sin hoja vinculada.'}</p>
          ) : menu === 'Hoja' && creature ? (<div className="xb-creature-sheet"><h3>{character.name}</h3><p>{creature.type} · CR {creature.cr||'—'} · {creature.speed} ft</p><p>{abilityLabels.map((a,i)=>`${a} ${creature.scores[i]} (${signed(creature.modifiers[i])}; salvación ${signed(creature.saves[i])})`).join(' · ')}</p><p style={{whiteSpace:'pre-wrap'}}>{creature.notes}</p></div>) : menu === 'Hoja' ? (
            <div className="xb-sheet-wrap">
              <PlaySheet communityId={communityId}
                key={character.id}
                characterId={character.character_id!}
                name={character.name}
                imageUrl={character.image_url}
                origin={data!.origin}
                levels={data!.levels}
                editable={false}
              />
            </div>
          ) : (
            <>
              <div style={{display:"flex",gap:6,alignItems:"center"}}><select style={{flex:1,minWidth:0}} value={mode} onChange={e => setMode(e.target.value)}>
                <option value="normal">Normal</option>
                <option value="adv">Ventaja</option>
                <option value="dis">Desventaja</option>
              </select>
              {menu==='Tiradas'&&<button type="button" role="switch" aria-checked={critical} onClick={()=>setCritical(v=>!v)} style={{display:"inline-flex",alignItems:"center",gap:6,flexShrink:0,border:0,background:"transparent",padding:"4px 2px",margin:0,whiteSpace:"nowrap"}}><span>Crítico</span><span aria-hidden="true" style={{display:"inline-flex",alignItems:"center",width:30,height:16,borderRadius:12,padding:2,boxSizing:"border-box",background:critical?"#ffffff":"#41434a",border:"1px solid "+(critical?"#ffffff":"#666"),justifyContent:critical?"flex-end":"flex-start"}}><span style={{width:10,height:10,borderRadius:"50%",background:critical?"#15354a":"#c4c4c4"}}/></span></button>}</div>
              {menu==='Competencias'&&rows.filter(row=>row.name==='Iniciativa').map(row=><div key={row.name} className="xb-initiative-card"><div className="xb-initiative-head"><strong>Iniciativa</strong><button type="button" title="Configurar fórmula de iniciativa" aria-label="Configurar fórmula de iniciativa" onClick={()=>{SetInitiativeDraft(initiativeFormula(row.bonus));SetInitiativeError('');SetInitiativeConfig(true)}}><Settings size={14}/></button></div><button type="button" className="xb-initiative-roll" onClick={()=>void rollDice(row.name,row.bonus,row.description)}><span>{initiativeFormula(row.bonus)}</span><strong>Tirar</strong></button>{initiativeConfig&&createPortal(<div className="xb-initiative-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)SetInitiativeConfig(false)}}><form role="dialog" aria-modal="true" aria-label="Editar iniciativa" className="xb-initiative-dialog" onSubmit={e=>{e.preventDefault();saveInitiativeDice()}}><header><strong>Editar iniciativa</strong><button type="button" aria-label="Cerrar" onClick={()=>SetInitiativeConfig(false)}><X size={16}/></button></header><small>{character.name}</small><label>Fórmula completa<input autoFocus value={initiativeDraft} placeholder="1d20+3+1d8" onChange={e=>{SetInitiativeDraft(e.target.value);SetInitiativeError('')}}/></label><small>Ejemplo: 1d20+3+1d8. Conserva el d20 inicial.</small>{initiativeError&&<p role="alert">{initiativeError}</p>}<footer><button type="button" onClick={()=>{try{localStorage.removeItem(initiativeKey);localStorage.removeItem(initiativeKey.replace('initiative-formula','initiative-dice'));SetInitiativeDice('');SetInitiativeConfig(false);setRoll('')}catch{SetInitiativeError('No se pudo restaurar la iniciativa.')}}}>Restaurar base</button><button type="button" onClick={()=>SetInitiativeConfig(false)}>Cancelar</button><button type="submit">Guardar</button></footer></form></div>,document.body)}</div>)}
              {menu==='Competencias'||menu==='Salvaciones'?<div className="xb-sheet-checks">
                {menu==='Competencias'&&<div className="xb-check-caption">Características</div>}
                <div className="xb-check-grid">{checks.slice(0,6).map(row=>
                  <button key={row.name} type="button" data-trained={row.rank===1} title={row.rank===undefined?row.name:row.rank?'Con competencia':'Sin competencia'} onClick={()=>void rollDice(row.name,row.bonus,row.description)}>
                    <span>{row.rank===undefined?'':row.rank?'✓ ':'○ '}{row.name}</span><b>{signed(row.bonus)}</b>
                  </button>)}</div>
                {menu==='Competencias'&&<>
                  <div className="xb-check-caption">Habilidades {!creature&&<span>Competencia {signed(currentProf)}</span>}</div>
                  {!creature&&<small>○ Sin competencia · ×1 Competencia · ×2 Pericia{checks.some(r=>r.rank===0.5)&&' · ½ Media'}</small>}
                  {checks.slice(6).map(row=><button key={row.name} type="button" className="xb-check-line" data-rank={row.rank} onClick={()=>void rollDice(row.name,row.bonus,row.description)}>
                    <b>{row.rank===undefined?'':row.rank===2?'×2':row.rank===1?'×1':row.rank===0.5?'½':'○'}</b>
                    <span>{row.name}</span><small>{row.stat}</small><strong>{signed(row.bonus)}</strong>
                  </button>)}
                  {passive&&<div className="xb-check-caption">Percepción pasiva <b>{10+passive.bonus}</b></div>}
                </>}
              </div>:<div className="xb-hud-list">
                {rows.map((row,index)=><div className="xb-quick-block" key={index}><div className="xb-quick-heading"><strong>{row.name}</strong><button type="button" className="xb-quick-settings" title="Crear versión personalizada con icono" onClick={()=>{D({id:"",name:row.name,attack:String(row.bonus),damage:row.damage||"",description:row.description||""});QE("")}}><Settings size={13}/></button></div><div className="xb-quick-roll-actions"><button className="xb-quick-attack" onClick={()=>void rollDice(row.name,row.bonus,row.description)}><span className="xb-action-label">Ataque</span><strong>{signed(row.bonus)}</strong></button>{row.damage&&parseDamage(row.damage)&&<button className="xb-quick-damage" onClick={()=>rollDamage(row.name,row.damage!,row.description)}><span className="xb-action-label">Daño</span><span className="xb-action-value xb-action-value-damage"><DamageExpression formula={row.damage}/></span></button>}</div></div>)}
                {menu==='Tiradas'&&quick.map(q=><div className="xb-quick-block xb-quick-block-custom" key={q.id}><div className="xb-quick-heading">{iconUrl(q.iconPath)&&<img className="xb-action-icon" src={iconUrl(q.iconPath)} alt=""/>}<strong>{q.name}</strong><button type="button" className="xb-quick-settings" title="Configurar tirada" aria-label={`Configurar ${q.name}`} disabled={!!character.character_id&&!shared.canEdit} onClick={()=>editQuick(q)}><Settings size={13}/></button></div>{q.description&&<small>{q.description}</small>}<div className="xb-quick-roll-actions">{q.save?<button className="xb-quick-attack" disabled={!onSaveCast} onClick={()=>{onSaveCast?.({...q.save!,shape:['Cilindro','Emanación'].includes(q.save!.shape)?'Esfera':q.save!.shape,name:q.name,formula:damageFormula(q),caster:character.id,abilityModifiers:data||creature?abilityLabels.map((_,i)=>abilityBonus(String(i))):undefined});setMenu('')}}><span>Salvación {abilityLabels[q.save.attribute]}</span><strong>CD {q.save.dc}</strong></button>:null}{!q.save&&[q.attack].map((formula,i)=>({formula,i})).filter(x=>x.formula.trim()).map(({formula,i},_,all)=>{const attackRoll=i===0?q:{...q,attack:formula,attackAbility:undefined,autoProficiency:false};return <button key={`attack-${i}`} className="xb-quick-attack" onClick={()=>void rollDice(q.name,attackTotal(attackRoll),q.description,attackWithProficiency({...attackRoll,attack:attackFormula(attackRoll)},currentProf),q.iconPath)}><span className="xb-action-label">Ataque{all.length>1?` ${i+1}`:''}</span><strong>{attackWithProficiency({...attackRoll,attack:attackFormula(attackRoll)},currentProf).trim().replace(/^(?=\d)/,"+")}</strong></button>})}{!q.save&&[damageFormula(q),...(q.extraDamage??[])].filter(v=>v.trim()).map((formula,i,all)=><button key={i} className="xb-quick-damage" onClick={()=>rollDamage(q.name,formula,q.description,undefined,q.iconPath)}><span className="xb-action-label">Daño{all.length>1?` ${i+1}`:''}</span><span className="xb-action-value xb-action-value-damage"><DamageExpression formula={formula}/></span></button>)}</div></div>)}
              </div>}
              {menu==='Tiradas'&&draft&&(!character.character_id||shared.canEdit)&&<QuickRollEditor key={draft.id||'new'} initial={draft} abilityBonus={abilityBonus} proficiency={currentProf} available={!!data||!!creature} onSave={async saved=>{if(character.character_id){await writeCharacterRoll(db,character.character_id,saved.id,{...shared.rows.find(a=>a.id===saved.id),...rollAction(saved)});D(null);QE('');return;}const latest:QuickRoll[]=JSON.parse(localStorage.getItem(key)||'[]');const merged=new Map([...quick,...latest].map(q=>[q.id,q]));merged.set(saved.id,saved);const next=[...merged.values()];if(character&&isCreature(character.id)){const {error}=await db.rpc('exodo_creature_actions',{c:character.id,actions_data:next});if(error)throw Error(error.message);}if(!persist(next,true))throw Error('No se pudo guardar en el navegador');window.dispatchEvent(new Event('exodo-creature-sync'));D(null);QE('')}} onClose={()=>{D(null);QE('')}} onDelete={deleteQuick}/>}
              {character.character_id&&menu==='Tiradas'&&shared.error&&<p role="alert">{shared.error}</p>}{character.character_id&&menu==='Tiradas'&&!shared.ready&&!shared.error&&<small>Cargando tiradas…</small>}{!rows.length&&!quick.length&&(!character.character_id||shared.ready) && <small>No hay tiradas disponibles.</small>}
              {quickError&&<p role="alert">{quickError}</p>}{roll && <p role="status">{roll}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
