'use client';
import {racialSkills} from '@/lib/expandedSpecies';
import {useEffect, useMemo, useState, useRef} from 'react';
import {Users, Swords, Shield, ListChecks, X, UserCircle, Plus, Trash2, Settings, ExternalLink, NotebookPen} from 'lucide-react';
import {createClient} from '@/lib/supabase/client';
import {usePjResistance,ResistanceList,resistanceTypes,resistanceKey} from "./PjResistance";
import PlaySheet from '../characters/PlaySheet';
import CharacterNotes from '../characters/CharacterNotes';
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
  token_url?:string;
  portrait_override?:string;
};

export type SaveCast={name:string;formula:string;attribute:number;dc:number;shape:string;size:number;width:number;range:number;success:string;caster:string;abilityModifiers?:number[]};
type QuickRoll={id:string;name:string;attack:string;damage:string;extraDamage?:string[];description:string;damageType?:string;attackAbility?:string;damageAbility?:string;iconPath?:string;save?:{attribute:number;dc:number;shape:string;size:number;width:number;range:number;success:string}};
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
  origin: Origin;
  levels: Level[];
  overrides: Record<string, number>;
  equipment: {equipment_id: string; item_name: string}[];
};

export default function BoardHud({characters,communityId,sessionId,boardId,onRoll,vitals,activeCreatureId,onSaveCast}: {onSaveCast?:(cast:SaveCast)=>void;activeCreatureId?:string;characters: BoardCharacter[];communityId?:string;sessionId?:string;boardId?:string;onRoll:(r:RollEntry)=>void;vitals:Record<string,Vital>}) {
  const [db] = useState(createClient);
  const [selectedId, setSelectedId] = useState('');
  const [menu, setMenu] = useState('');
  const [data, setData] = useState<SheetData | null>(null);
  const [error, setError] = useState('');
  const [roll, setRoll] = useState('');
  const [mode, setMode] = useState('normal');

  useEffect(()=>{if(activeCreatureId){setSelectedId(activeCreatureId);setMenu('');}},[activeCreatureId]);
  const isCreature=(id:string)=>{try{return !!localStorage.getItem(creatureKey(id))}catch{return false}};
  const people=characters.filter(x=>!isCreature(x.id));
  const character = characters.find(x => x.id === selectedId && (!isCreature(x.id)||x.id===activeCreatureId)) || people[0] || characters.find(x=>x.id===activeCreatureId);
  const [quick,Q]=useState<QuickRoll[]>([]),[draft,D]=useState<QuickRoll|null>(null),[quickError,QE]=useState('');
  const [uploading,UP]=useState(false);
  const key=`exodo:quick-rolls:v1:${character?.character_id||character?.id||''}`;
  useEffect(()=>{function load(){try{const old:QuickRoll[]=JSON.parse(localStorage.getItem(key)||'[]');const sheet=character?.character_id?JSON.parse(localStorage.getItem(`exodo:actions:v1:${character.character_id}`)||'[]'):[];const map=new Map(old.map(q=>[q.id,q]));for(const a of sheet)if(a.boardRoll)map.set(a.id,a.boardRoll);Q([...map.values()]);}catch{Q([])}}load();D(null);QE('');window.addEventListener('exodo-actions',load);return()=>window.removeEventListener('exodo-actions',load)},[key,character?.character_id]);
  function persist(next:QuickRoll[]){try{localStorage.setItem(key,JSON.stringify(next));Q(next);if(character?.character_id){const ak=`exodo:actions:v1:${character.character_id}`;const old=JSON.parse(localStorage.getItem(ak)||'[]');const rows=next.map(q=>({id:q.id,name:q.name,category:'Otra',weapon:'',timing:'Acción',attack:q.save?'Salvación':q.attack?'Cuerpo a cuerpo':'Sin tirada',ability:'none',proficient:false,bonus:parseAttack(q.attack)||0,range:'',damage:q.damage,damageType:q.damageType||'',addAbility:false,saveAbility:abilityLabels[q.save?.attribute??1],dc:q.save?String(q.save.dc):'',target:'',description:q.description,boardRoll:q}));localStorage.setItem(ak,JSON.stringify([...old.filter((a:{id:string;boardRoll?:QuickRoll})=>!a.boardRoll&&!rows.some(r=>r.id===a.id)),...rows]));window.dispatchEvent(new Event('exodo-actions'));}if(character&&isCreature(character.id))void db.rpc('exodo_creature_actions',{c:character.id,actions_data:next}).then(({error})=>{if(error)QE(error.message);else window.dispatchEvent(new Event('exodo-creature-sync'))});return true}catch{QE('No se pudo guardar');return false}}
  function iconUrl(path?:string){return path&&/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(path)?db.storage.from('roll-icons').getPublicUrl(path).data.publicUrl:undefined}
  async function uploadRollIcon(file:File){if(!draft||uploading)return;const target=draft;UP(true);QE('');try{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Usa PNG, JPG o WEBP de hasta 8 MB.');const {data:{user}}=await db.auth.getUser();if(!user)throw Error('Inicia sesión para subir una imagen.');const img=await createImageBitmap(file);let blob:Blob;try{const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo procesar la imagen.');const side=Math.min(img.width,img.height);ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,128,128);blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.type==='image/webp'?resolve(b):reject(Error('No se pudo convertir la imagen.')),'image/webp',.85));}finally{img.close()}const path=`${user.id}/${crypto.randomUUID()}.webp`;const {error}=await db.storage.from('roll-icons').upload(path,blob,{contentType:'image/webp',upsert:false});if(error)throw error;D(old=>old&&old.id===target.id?{...old,iconPath:path}:old);}catch(e){QE(e instanceof Error?e.message:String((e as {message?:string})?.message||e))}finally{UP(false)}}
  function saveQuick(){if(!draft||uploading)return;const a=draft.save?'':draft.attack.trim(),d=draft.damage.trim(),extra=draft.save?[]:(draft.extraDamage??[]).map(v=>v.trim()).filter(Boolean);if(!draft.name.trim()||(draft.save&&(!d||!Number.isInteger(draft.save.dc)||draft.save.dc<1||draft.save.dc>99||draft.save.size<1))||(!a&&!d&&!extra.length)|| (a&&parseAttack(a)===null)||(d&&!parseDamage(d))||extra.some(v=>!parseDamage(v))){QE('Indica nombre y una fórmula válida (ej. ataque 3+2; daño 1d6(frío)+1d8(cortante)).');return}const saved={...draft,id:draft.id||crypto.randomUUID(),name:draft.name.trim(),attack:a,damage:d||extra.shift()||'',extraDamage:extra};if(persist(draft.id?quick.map(q=>q.id===draft.id?saved:q):[...quick,saved])){D(null);QE('')}}
  const attackInput=useRef<HTMLInputElement>(null),damageInput=useRef<HTMLInputElement>(null);
  const sheetRef=useRef<HTMLDivElement>(null);
  function resizeSheet(e:React.PointerEvent<HTMLDivElement>,side:string){const el=sheetRef.current;if(!el)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const start=e.clientX,startY=e.clientY,rect=el.getBoundingClientRect(),handle=e.currentTarget;function move(ev:PointerEvent){if(side==='top'||side==='bottom'){const dy=ev.clientY-startY;const height=Math.max(Math.min(240,window.innerHeight-16),Math.min(side==='top'?rect.height-dy:rect.height+dy,side==='top'?rect.bottom-8:window.innerHeight-rect.top-8));el!.style.maxHeight='none';el!.style.height=height+'px';el!.style.top=(side==='top'?rect.bottom-height:rect.top)+'px';return}const dx=ev.clientX-start;const width=Math.max(Math.min(520,window.innerWidth-16),Math.min(side==='left'?rect.width-dx:rect.width+dx,side==='left'?rect.right-8:window.innerWidth-rect.left-8));el!.style.width=width+'px';el!.style.left=(side==='left'?rect.right-width:rect.left)+'px';el!.style.transform='none'}function stop(){handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop)}handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop)}
  const portrait = character?.portrait_override || character?.token_url || character?.image_url || (character?.token_path?.startsWith('http') ? character.token_path : '') || '';

  useEffect(() => {
    setData(null);
    setError('');
    setRoll('');
    if (!character?.character_id) return;

    let alive = true;
    const cid = character.character_id;

    void (async () => {
      const [sheetResult, levelResult, equipmentResult] = await Promise.all([
        db.from('character_sheets').select('origin,play_overrides').eq('character_id', cid).single(),
        db.from('character_sheet_levels').select('class_key,selections,level_number').eq('character_id', cid).order('level_number'),
        db.rpc('get_character_equipment', {p_character_id: cid}),
      ]);

      if (!alive) return;
      if (sheetResult.error || levelResult.error || !sheetResult.data?.origin || !levelResult.data?.length) {
        setError('No hay una hoja completa disponible.');
        return;
      }

      setData({
        origin: sheetResult.data.origin,
        levels: levelResult.data.map(x => ({...x.selections, class_key: x.class_key})),
        overrides: sheetResult.data.play_overrides || {},
        equipment: equipmentResult.data || [],
      });
    })();

    return () => {
      alive = false;
    };
  }, [character?.character_id, db, menu]);

  const creature=useMemo(()=>{if(!character||character.character_id)return null;try{return JSON.parse(localStorage.getItem(creatureKey(character.id))||'null') as {scores:number[];saves:number[];speed:number;type:string;cr:string;notes:string}|null}catch{return null}},[character?.id,character?.character_id]);
  function abilityBonus(key?:string){if(key&&creature)return mod(creature.scores[Number(key)]??10);if(!data||!key)return 0;const i=Number(key);return mod(data.overrides[`score${i}`]??stats(data.origin,data.levels).scores[i]);}
  function attackFormula(q:QuickRoll){return q.attackAbility?appendModifier(q.attack,abilityBonus(q.attackAbility),abilityTags[Number(q.attackAbility)]):q.attack;}
  function attackTotal(q:QuickRoll){return (parseAttack(q.attack)||0)+abilityBonus(q.attackAbility)}
  function damageFormula(q:QuickRoll){let v=q.damage;if(q.damageType&&v&&!v.includes('('))v=v.replace(/(\d+d\d+)/i,`$1(${q.damageType.toLowerCase()})`);if(q.damageAbility&&v)v=appendModifier(v,abilityBonus(q.damageAbility));return v;}
  function editQuick(q:QuickRoll){D({...q,attack:attackFormula(q),damage:damageFormula(q),attackAbility:undefined,damageAbility:undefined,damageType:undefined});QE('')}
  function abilityPicker(q:QuickRoll,field:'attack'|'damage'){return <div className="xb-ability-picker" role="group" aria-label="Modificador de característica">{abilityLabels.map((label,i)=><button type="button" key={label} disabled={!data&&!creature} onMouseDown={e=>e.preventDefault()} onClick={()=>{const el=field==='attack'?attackInput.current:damageInput.current;const pos=document.activeElement===el?(el?.selectionStart??q[field].length):q[field].length,end=document.activeElement===el?(el?.selectionEnd??pos):pos;const left=q[field].slice(0,pos),right=q[field].slice(end);const next=appendModifier(left,abilityBonus(String(i)),abilityTags[i]);D({...q,[field]:next+right});requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(next.length,next.length)})}}>{label}{data||creature?` ${signed(abilityBonus(String(i)))}`:''}</button>)}</div>}
  function setExtraDamage(index:number,value:string){D(old=>old?{...old,extraDamage:(old.extraDamage??[]).map((v,i)=>i===index?value:v)}:old);}
  function insertDamageType(q:QuickRoll,type:string){const el=damageInput.current;const start=document.activeElement===el?(el?.selectionStart??q.damage.length):q.damage.length,end=document.activeElement===el?(el?.selectionEnd??start):start;const tag=`(${normalizeTag(type)})`;const value=q.damage.slice(0,start)+tag+q.damage.slice(end);D({...q,damage:value});requestAnimationFrame(()=>{el?.focus();el?.setSelectionRange(start+tag.length,start+tag.length)});}
  const rows = useMemo<{name:string;bonus:number;damage?:string;description?:string}[]>(() => {
    if(creature&&menu==='Salvaciones')return abilityLabels.map((name,i)=>({name,bonus:creature.saves[i]}));
    if(creature&&menu==='Competencias')return [{name:'Iniciativa',bonus:mod(creature.scores[1]??10)},...abilityLabels.map((name,i)=>({name,bonus:mod(creature.scores[i]??10)})),...Object.entries(skillStats).map(([name,i])=>({name,bonus:mod(creature.scores[i]??10)}))];
    if (!data || !character) return [] as {name: string; bonus: number; damage?: string;description?:string}[];

    const {origin, levels, overrides} = data;
    const base = stats(origin, levels);
    const scores = base.scores.map((value, index) => overrides[`score${index}`] ?? value);
    const prof = overrides.prof ?? base.prof;

    if (menu === 'Salvaciones') {
      return abilities.map((name, index) => ({
        name,
        bonus:
          overrides[`save${index}`] ??
          (mod(scores[index]) + (classes[levels[0].class_key]?.saves.includes(index) ? prof : 0)),
      }));
    }

    if (menu === 'Competencias') {
      return [{name:"Iniciativa",bonus:overrides.initiative??(mod(scores[1])+(origin.species==='Harengon'?prof:0))},...abilities.map((name,i)=>({name,bonus:mod(scores[i])})),...Object.entries(skillStats).map(([name, abilityIndex]) => ({
        name,
        bonus:
          overrides[`skill:${name}`] ??
          (mod(scores[abilityIndex]) +
            (origin.skills.includes(name) || backgrounds[origin.background]?.skills.includes(name) || racialSkills(origin.species,origin.race_choices).includes(name) ? prof : 0)),
      }))];
    }

    if (menu === 'Tiradas') {
      const output: {name: string; bonus: number; damage?: string;description?:string}[] = [];
      try {
        const custom = JSON.parse(localStorage.getItem(`exodo:actions:v1:${character.character_id}`) || '[]');
        for (const action of custom) {
          if (action.boardRoll || action.attack === 'Salvación' || action.attack === 'Sin tirada') continue;
          const actionMod = action.ability === 'none' ? 0 : mod(scores[Number(action.ability)] ?? 10);
          output.push({
            name: action.name,
            bonus: actionMod + (action.proficient ? prof : 0) + Number(action.bonus || 0),
            damage: action.damage,
            description: action.description,
          });
        }
      } catch {}
      return output;
    }

    return [];
  }, [character, data, menu, creature]);

  const resistance=usePjResistance(character&&!isCreature(character.id)?character.id:undefined);
  if (!character) return null;

  function signed(n: number) {
    return n >= 0 ? `+${n}` : `${n}`;
  }

  async function rollDice(name: string, bonus: number, description?:string, attackExpression?:string, iconPath?:string,kindOverride?:string) {
    if (!character || !Number.isInteger(bonus)) return;
    if(name==='Iniciativa'&&menu==='Competencias'&&(sessionId||boardId)){const {data,error}=await db.rpc('exodo_turn_roll',{bid:boardId||null,sid:sessionId||null,cid:character.id,bonus_arg:bonus,mode_arg:mode});setRoll(error?error.message:`Iniciativa: ${data.total}`);window.dispatchEvent(new Event('exodo-turn-refresh'));return;}
    const kind=kindOverride||(menu==='Tiradas'?'Ataque':menu==='Salvaciones'?'Salvación':'Prueba de habilidad');
    const expression=attackExpression?.trim();
    const label=[`${kind}: ${name}`,expression?`Fórmula de ataque: ${expression}`:undefined,iconPath?`Icono de tirada: ${iconPath}`:undefined,description].filter(Boolean).join("\n");
    if (sessionId) {
      const {data,error}=await db.rpc('exodo_submit_roll',{s:sessionId,r:character.id,label,modifier:bonus,roll_mode:mode});
      if(error){setRoll(error.message);return;}
      if(data?.id&&Array.isArray(data.dice))onRoll(data as RollEntry);window.dispatchEvent(new Event("exodo-roll-refresh"));setRoll(`${name}: ${data.total}`);return;
    }
    const a=1+Math.floor(Math.random()*20), b=1+Math.floor(Math.random()*20);
    const value=mode==='adv'?Math.max(a,b):mode==='dis'?Math.min(a,b):a;
    const entry:RollEntry={id:crypto.randomUUID(),actor:'Local',character:character.name,board_character_id:character.id,label,mode,dice:mode==='normal'?[a]:[a,b],bonus,total:value+bonus,created_at:new Date().toISOString()};
    onRoll(entry);setRoll(`${name}: ${entry.total}`);
  }

  async function rollDamage(name:string,formula:string,description?:string,damageType?:string,iconPath?:string){if(!character)return;const f=parseDamage(formula);if(!f){setRoll('Fórmula no válida: '+formula);return}const damageGroups=f.groups.map(g=>({...g,dice:Array.from({length:g.count},()=>1+Math.floor(Math.random()*g.sides))}));const dice=damageGroups.flatMap(g=>g.dice);const total=dice.reduce((a,b)=>a+b,0)+f.bonus;const entry:RollEntry={id:crypto.randomUUID(),actor:'Local',character:character.name,board_character_id:character.id,label:[`Daño: ${name}`,iconPath?`Icono de tirada: ${iconPath}`:undefined,description].filter(Boolean).join('\n'),mode:'damage',dice,bonus:f.bonus,total,created_at:new Date().toISOString(),formula,damageType,damageGroups};if(sessionId){const {data,error}=await db.rpc("exodo_damage_roll_publish",{s:sessionId,entry});if(error){setRoll(error.message);return;}onRoll(data?.id?data as RollEntry:entry);window.dispatchEvent(new Event("exodo-roll-refresh"));}else onRoll(entry);setRoll(`${name}: ${total}`)}
  return (
    <div className="xb-hud">
      {activeCreatureId===character.id&&creature&&<div className="xb-creature-saves"><div className="xb-creature-saves-head"><strong>{character.name} · Salvaciones</strong><select aria-label="Modo de salvación" value={mode} onChange={e=>setMode(e.target.value)}><option value="normal">Normal</option><option value="adv">Ventaja</option><option value="dis">Desventaja</option></select></div><div className="xb-creature-saves-grid">{abilityLabels.map((a,i)=><button key={a} onClick={()=>void rollDice(a,creature.saves[i],undefined,undefined,undefined,'Salvación')}><small>{a}</small><strong>{signed(creature.saves[i])}</strong></button>)}</div></div>}
      <button title="Elegir personaje" className={menu === 'Elegir' ? 'active' : ''} onClick={() => setMenu(menu === 'Elegir' ? '' : 'Elegir')}>
        <Users size={20} />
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

      <ArmorBadge value={vitals[character.id]} character={character}/></div>
      <VitalBars value={vitals[character.id]} character={character}/><div className="xb-resistance-icons">{resistanceTypes.filter(t=>resistance.types.includes(resistanceKey(t))).map(t=><DamageIcon key={t} type={t}/>)}</div>
      {[{name: 'Tiradas', Icon: Swords}, {name: 'Salvaciones', Icon: WingIcon}, {name: 'Competencias', Icon: ListChecks},...(!creature?[{name:'Resistencias',Icon:Shield}]:[]),...((character.character_id||creature)?[{name:'Notas',Icon:NotebookPen}]:[])].map(({name, Icon}) => (
        <button key={name} title={name} className={menu === name ? 'active' : ''} onClick={() => {setMenu(menu === name ? '' : name); setRoll('');}}>
          <Icon />
        </button>
      ))}

      {menu && (
        <div ref={menu==='Hoja'?sheetRef:undefined} className={menu === 'Hoja' ? 'xb-hud-sheet' : `xb-hud-popup${['Tiradas','Salvaciones','Competencias','Resistencias','Notas'].includes(menu)?' xb-grimoire':''}`}>
          {menu==='Hoja'&&['left','right'].map(side=><div key={side} className={`xb-sheet-resize ${side}`} onPointerDown={e=>resizeSheet(e,side)}/>)}{menu==='Hoja'&&<div className="xb-sheet-bottom-anchor"><div className="xb-sheet-vertical bottom" onPointerDown={e=>resizeSheet(e,'bottom')}/></div>}
          <div className={menu==='Hoja'?'xb-sheet-actions':'xb-pagehead'}>
            {menu==='Hoja'&&<div className="xb-sheet-vertical top" onPointerDown={e=>resizeSheet(e,'top')}/>}
            {menu!=='Hoja'&&<strong>{menu} · {character.name}</strong>}
            <div className="xb-head-actions">{menu==='Hoja'&&character.character_id&&!creature&&<button title="Abrir hoja completa en otra pestaña" onClick={()=>window.open('/?community='+encodeURIComponent(communityId||'')+'&personaje='+encodeURIComponent(character.character_id!), '_blank','noopener,noreferrer')}><ExternalLink size={16}/></button>}{menu==='Tiradas'&&<button title="Añadir tirada" onClick={()=>{D(emptyQuick());QE('')}}><Plus size={16}/></button>}<button onClick={() => setMenu('')}><X size={16} /></button></div>
          </div>

          {menu==='Notas'&&(character.character_id||creature)?<CharacterNotes key={character.character_id||character.id} characterId={character.character_id||character.id} creature={!character.character_id} heading={false}/>:menu==='Resistencias'?<ResistanceList state={resistance}/>:menu === 'Elegir' ? (
            <div className="xb-hud-list">
              {people.map(item => {
                const itemPortrait = item.token_url || item.image_url || (item.token_path?.startsWith('http') ? item.token_path : '') || '';
                return (
                  <button key={item.id} className={`xb-hud-choice ${character.id === item.id ? 'active' : ''}`} onClick={() => {setSelectedId(item.id); setMenu('');}}>
                    <span className="xb-hud-choice-main">
                      {itemPortrait ? <img className="xb-roster-icon" src={itemPortrait} alt={item.name} /> : <UserCircle size={18} />}
                      <span>{item.name}</span>
                    </span>
                    {character.id === item.id && <strong>Activo</strong>}
                  </button>
                );
              })}
            </div>
          ) : error && menu!=='Tiradas' ? (
            <p>{error}</p>
          ) : !data && !creature && menu!=='Tiradas' ? (
            <p>{character.character_id ? 'Cargando hoja…' : 'Personaje sin hoja vinculada.'}</p>
          ) : menu === 'Hoja' && creature ? (<div className="xb-creature-sheet"><h3>{character.name}</h3><p>{creature.type} · CR {creature.cr||'—'} · {creature.speed} ft</p><p>{abilityLabels.map((a,i)=>`${a} ${creature.scores[i]}`).join(' · ')}</p><p style={{whiteSpace:'pre-wrap'}}>{creature.notes}</p></div>) : menu === 'Hoja' ? (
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
              <select value={mode} onChange={e => setMode(e.target.value)}>
                <option value="normal">Normal</option>
                <option value="adv">Ventaja</option>
                <option value="dis">Desventaja</option>
              </select>
              {menu==='Competencias'&&rows.filter(row=>row.name==='Iniciativa').map(row=><div className="xb-initiative-section" key={row.name}><button type="button" onClick={()=>void rollDice(row.name,row.bonus,row.description)}><span>{row.name}</span><strong>{signed(row.bonus)}</strong></button></div>)}
              <div className="xb-hud-list">
                {rows.filter(row=>menu!=='Competencias'||row.name!=='Iniciativa').map((row,index)=>menu==='Tiradas'?<div className="xb-quick-block" key={index}><div className="xb-quick-heading"><strong>{row.name}</strong><button type="button" className="xb-quick-settings" title="Crear versión personalizada con icono" onClick={()=>{D({id:"",name:row.name,attack:String(row.bonus),damage:row.damage||"",description:row.description||""});QE("")}}><Settings size={13}/></button></div><div className="xb-quick-roll-actions"><button className="xb-quick-attack" onClick={()=>void rollDice(row.name,row.bonus,row.description)}><span className="xb-action-label">Ataque</span><strong>{signed(row.bonus)}</strong></button>{row.damage&&parseDamage(row.damage)&&<button className="xb-quick-damage" onClick={()=>rollDamage(row.name,row.damage!,row.description)}><span className="xb-action-label">Daño</span><span className="xb-action-value xb-action-value-damage"><DamageExpression formula={row.damage}/></span></button>}</div></div>:<button key={index} onClick={()=>void rollDice(row.name,row.bonus,row.description)}><span>{row.name}</span><strong>{signed(row.bonus)}</strong></button>)}
                {menu==='Tiradas'&&quick.map(q=><div className="xb-quick-block xb-quick-block-custom" key={q.id}><div className="xb-quick-heading">{iconUrl(q.iconPath)&&<img className="xb-action-icon" src={iconUrl(q.iconPath)} alt=""/>}<strong>{q.name}</strong><button type="button" className="xb-quick-settings" title="Configurar tirada" aria-label={`Configurar ${q.name}`} onClick={()=>editQuick(q)}><Settings size={13}/></button></div>{q.description&&<small>{q.description}</small>}<div className="xb-quick-roll-actions">{q.save?<button className="xb-quick-attack" disabled={!onSaveCast} onClick={()=>{onSaveCast?.({...q.save!,name:q.name,formula:damageFormula(q),caster:character.id,abilityModifiers:data||creature?abilityLabels.map((_,i)=>abilityBonus(String(i))):undefined});setMenu('')}}><span>Salvación {abilityLabels[q.save.attribute]}</span><strong>CD {q.save.dc}</strong></button>:null}{!q.save&&q.attack.trim()&&<button className="xb-quick-attack" onClick={()=>void rollDice(q.name,attackTotal(q),q.description,attackFormula(q),q.iconPath)}><span className="xb-action-label">Ataque</span><strong>{attackFormula(q).trim().replace(/^(?=\d)/,"+")}</strong></button>}{!q.save&&[damageFormula(q),...(q.extraDamage??[])].filter(v=>v.trim()).map((formula,i,all)=><button key={i} className="xb-quick-damage" onClick={()=>rollDamage(q.name,formula,q.description,undefined,q.iconPath)}><span className="xb-action-label">Daño{all.length>1?` ${i+1}`:''}</span><span className="xb-action-value xb-action-value-damage"><DamageExpression formula={formula}/></span></button>)}</div></div>)}
              </div>
              {menu==='Tiradas'&&draft&&<div className="xb-modal-back xb-quick-modal-back" onPointerDown={e=>{if(e.target===e.currentTarget){D(null);QE('')}}}><form className="xb-quick-form xb-quick-form-modal" onPointerDown={e=>e.stopPropagation()} onSubmit={e=>{e.preventDefault();saveQuick()}}><div className="xb-pagehead"><strong>{draft.id?'Configurar tirada':'Crear tirada'}</strong><button type="button" onClick={()=>{D(null);QE('')}}><X size={16}/></button></div><label>Nombre<input value={draft.name} onChange={e=>D({...draft,name:e.target.value})}/></label><div className="xb-icon-config"><div className="xb-icon-preview">{iconUrl(draft.iconPath)?<img src={iconUrl(draft.iconPath)} alt="Icono de la tirada"/>:<Swords size={22}/>}</div><div><label className="xb-icon-upload">{uploading?'Subiendo…':'Subir icono de tirada'}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void uploadRollIcon(f)}}/></label>{draft.iconPath&&<button type="button" disabled={uploading} onClick={()=>D({...draft,iconPath:undefined})}>Quitar imagen</button>}<small>PNG, JPG o WEBP · visible en el chat</small></div></div><label style={{background:'#383227',border:'1px solid #aa9160',borderRadius:8,padding:12,fontWeight:700,color:'#e5cda0'}}>Tipo de tirada<select value={draft.save?'save':'attack'} onChange={e=>D({...draft,save:e.target.value==='save'?{attribute:1,dc:15,shape:'Esfera',size:20,width:5,range:10000,success:'half'}:undefined})}><option value="attack">Ataque / daño</option><option value="save">Salvación automática</option></select></label>{draft.save&&<div className="xb-save-fields">{(['attribute','shape','success'] as const).map(k=><label key={k}>{k==='attribute'?'Atributo':k==='shape'?'Área':'Al superar'}<select value={draft.save![k]} onChange={e=>D({...draft,save:{...draft.save!,[k]:k==='attribute'?Number(e.target.value):e.target.value}})}>{(k==='attribute'?abilityLabels.map((a,i)=>[String(i),a]):k==='shape'?['Individual','Esfera','Cubo','Cono','Línea','Cilindro','Emanación'].map(a=>[a,a]):[['half','Mitad del daño'],['none','Sin daño'],['full','Daño completo']]).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>)}{(['dc','size'] as const).map(k=><label key={k}>{({dc:'CD',size:'Radio / longitud (ft)'})[k]}<input type="number" min={1} max={k==='dc'?99:1000} required value={draft.save![k]} onChange={e=>D({...draft,save:{...draft.save!,[k]:Number(e.target.value)}})}/></label>)}</div>}{!draft.save&&<><div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><strong>Ataque</strong><button type="button" onClick={()=>D({...draft,attack:draft.attack.trim()?'':'0'})}>{draft.attack.trim()?'Quitar ataque':'+ Añadir ataque'}</button></div><label>Ataque (bonificador)<div className="xb-formula-line"><span className="xb-fixed-die">1d20</span><span aria-hidden="true">+</span><input ref={attackInput} aria-label="Bonificador manual de ataque" placeholder="Vacío = sin ataque" value={draft.attack} onChange={e=>D({...draft,attack:e.target.value})}/></div></label>{abilityPicker(draft,'attack')}</>}<label>Daño {draft.extraDamage?.length?'1':''}{!draft.save&&<button type="button" onClick={()=>D({...draft,damage:''})}>Quitar daño</button>}<div className="xb-formula-line"><input ref={damageInput} placeholder="Vacío = sin daño" value={draft.damage} onChange={e=>D({...draft,damage:e.target.value})}/></div></label><div className="xb-damage-picker" role="group" aria-label="Tipo de daño">{Object.entries(damageTypes).map(([type,color])=><button type="button" key={type} style={{color}} onMouseDown={e=>e.preventDefault()} onClick={()=>insertDamageType(draft,type)}><DamageIcon type={type}/>{type}</button>)}</div>{abilityPicker(draft,'damage')}<small className="xb-formula-preview">{coloredFormula(draft.damage)}</small>{!draft.save&&<>{(draft.extraDamage??[]).map((formula,i)=><div key={i} style={{border:'1px solid #444',borderRadius:8,padding:8,display:'grid',gap:6}}><div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}><strong>Daño {i+2}</strong><button type="button" title="Quitar daño" onClick={()=>D({...draft,extraDamage:(draft.extraDamage??[]).filter((_,j)=>j!==i)})}><X size={14}/></button></div><input aria-label={`Fórmula de daño ${i+2}`} placeholder="Ej. 2d6(fuego)" value={formula} onChange={e=>setExtraDamage(i,e.target.value)}/><div className="xb-damage-picker">{Object.entries(damageTypes).map(([type,color])=><button key={type} type="button" style={{color}} onClick={()=>setExtraDamage(i,formula+`(${normalizeTag(type)})`)}><DamageIcon type={type}/>{type}</button>)}</div><div className="xb-ability-picker">{abilityLabels.map((label,j)=><button key={label} type="button" disabled={!data&&!creature} onClick={()=>setExtraDamage(i,appendModifier(formula,abilityBonus(String(j)),abilityTags[j]))}>{label} {signed(abilityBonus(String(j)))}</button>)}</div><small className="xb-formula-preview">{coloredFormula(formula)}</small></div>)}<button type="button" onClick={()=>D({...draft,extraDamage:[...(draft.extraDamage??[]),'']})}>+ Añadir daño</button></>}<label>Descripción<textarea value={draft.description} onChange={e=>D({...draft,description:e.target.value})}/></label>{quickError&&<small role="alert">{quickError}</small>}<div className="xb-quick-actions"><button type="submit" disabled={uploading}>Guardar</button><button type="button" onClick={()=>{D(null);QE('')}}>Cancelar</button>{draft.id&&<button type="button" className="xb-quick-delete" title="Eliminar tirada" aria-label="Eliminar tirada" onClick={()=>{if(window.confirm('¿Eliminar esta tirada?')&&persist(quick.filter(q=>q.id!==draft.id))){D(null);QE('')}}}><Trash2 size={13}/></button>}</div></form></div>}
              {!rows.length&&!quick.length && <small>No hay tiradas disponibles en este navegador.</small>}
              {roll && <p role="status">{roll}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
