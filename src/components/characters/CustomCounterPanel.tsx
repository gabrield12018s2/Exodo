'use client';
import {useEffect,useMemo,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import {Plus,X,RotateCcw,Settings,Swords,Shield,Heart,Flame,Snowflake,Skull,Eye,Star,Moon,Sun,Droplets,Zap,PawPrint,Leaf,Gem,Music4,Sparkles,BookOpen,Bone,Pickaxe,Target} from 'lucide-react';
import {classes} from '@/lib/dnd2024';
import ClassIcon from './ClassIcon';
import {createClient} from '@/lib/supabase/client';

type CounterColor='white'|'gold'|'red'|'green'|'blue'|'purple';
type Counter={id:string;name:string;icon:string;color?:CounterColor;max:number;off:number[];reset:'short'|'long'|'manual'};
const key=(id:string)=>`exodo:custom-counters:v1:${id}`;
const event='exodo-custom-counters';
const read=(id:string):Counter[]=>{try{const v=JSON.parse(localStorage.getItem(key(id))||'[]');return Array.isArray(v)?v:[]}catch{return []}};
function write(id:string,rows:Counter[]){localStorage.setItem(key(id),JSON.stringify(rows));window.dispatchEvent(new CustomEvent(event,{detail:id}))}
type CounterDB=ReturnType<typeof createClient>;
 async function remoteRead(db:CounterDB,id:string):Promise<Counter[]|null>{const {data,error}=await db.rpc('exodo_counters_read',{cid:id});if(error)throw error;return Array.isArray(data)?data as Counter[]:null;}
 async function remoteWrite(db:CounterDB,id:string,previous:Counter[]|null,rows:Counter[]){const {data,error}=await db.rpc('exodo_counters_write',{cid:id,expected:previous,items:rows});if(error)throw error;if(data!==true)throw Error('Los contadores cambiaron en otro dispositivo. Intenta de nuevo.');}
 export function restoreCustomCounters(id:string,short=false){void (async()=>{try{const db=createClient(),previous=await remoteRead(db,id),next=(previous??read(id)).map(r=>r.reset==='manual'||(short&&r.reset!=='short')?r:{...r,off:[]});if(previous===null&&!next.length)return;await remoteWrite(db,id,previous,next);write(id,next)}catch(e){console.error('No se pudieron recuperar los contadores',e)}})()}
const buttonStyle={background:'#141414',border:'1px solid #3f3f3f',borderRadius:8,padding:'8px 10px',color:'#f2f2f2'};
const subtleButton={background:'#141414',border:'1px solid #3f3f3f',borderRadius:8,padding:'6px 8px',color:'#f2f2f2'};
const inputStyle={background:'#0d0d0d',color:'#f2f2f2',border:'1px solid #404040',borderRadius:8,padding:'10px 11px',width:'100%',boxSizing:'border-box' as const};
const slotBase={width:24,height:24,minWidth:24,minHeight:24,padding:0,borderRadius:0,display:'grid',placeItems:'center' as const};
const colorChoices:{key:CounterColor;label:string;active:string;spent:string;glow:string}[]=[
 {key:'white',label:'Blanco',active:'#ffffff',spent:'#59616a',glow:'#ffffff88'},
 {key:'gold',label:'Dorado',active:'#ffd86a',spent:'#6e5b2e',glow:'#ffcf4d99'},
 {key:'red',label:'Rojo',active:'#ff6b6b',spent:'#6d3d3d',glow:'#ff5c5c99'},
 {key:'green',label:'Verde',active:'#63e283',spent:'#365b3f',glow:'#57dd7b99'},
 {key:'blue',label:'Azul',active:'#5cbcff',spent:'#35556b',glow:'#4ab5ff99'},
 {key:'purple',label:'Morado',active:'#b784ff',spent:'#58426d',glow:'#b06eff99'},
];
const getColor=(key?:CounterColor)=>colorChoices.find(c=>c.key===key)??colorChoices[0];
const extraIcons=[
 ['sword','Espada',Swords],['shield','Escudo',Shield],['heart','Corazón',Heart],['flame','Fuego',Flame],['snow','Escarcha',Snowflake],['skull','Calavera',Skull],
 ['eye','Ojo',Eye],['star','Estrella',Star],['moon','Luna',Moon],['sun','Sol',Sun],['drop','Gota',Droplets],['bolt','Rayo',Zap],['paw','Garra',PawPrint],
 ['leaf','Hoja',Leaf],['gem','Gema',Gem],['music','Música',Music4],['spark','Brillo',Sparkles],['book','Libro',BookOpen],['bone','Hueso',Bone],['pick','Pico',Pickaxe],['target','Objetivo',Target]
] as const;
function CounterGlyph({icon}:{icon:string}){
 const extra=extraIcons.find(([id])=>id===icon);
 if(extra){const C=extra[2];return <C size={18} strokeWidth={1.9}/>;}
 return <ClassIcon classKey={icon}/>;
}
const iconChoices=[
 ...Object.entries(classes).map(([id,v])=>({id,label:v.name,group:'Clases'})),
 ...extraIcons.map(([id,label])=>({id,label,group:'Símbolos'})),
];
export default function CustomCounterPanel({characterId,editable=true}:{characterId:string;editable?:boolean}){
 const [snapshot,S]=useState<{id:string;rows:Counter[]}>({id:'',rows:[]}),[draft,D]=useState<Counter|null>(null),[adjust,A]=useState(false),[error,E]=useState('');
 const [db]=useState(createClient),[busy,B]=useState(false);const saving=useRef(false),revision=useRef(0);
 const ready=snapshot.id===characterId,rows=ready?snapshot.rows:[];
 const grouped=useMemo(()=>({
  clases:iconChoices.filter(x=>x.group==='Clases'),
  simbolos:iconChoices.filter(x=>x.group==='Símbolos')
 }),[]);
 useEffect(()=>{let alive=true,loading=false;async function load(){if(!alive||loading||saving.current)return;loading=true;const rev=revision.current;try{let rows=await remoteRead(db,characterId);if(rows===null){const local=read(characterId);if(local.length&&editable){try{await remoteWrite(db,characterId,null,local);rows=local}catch{rows=await remoteRead(db,characterId);if(rows===null)throw Error('No se pudieron importar los contadores locales.')}}}if(alive&&rev===revision.current&&!saving.current){const next=rows??[];S(old=>old.id===characterId&&JSON.stringify(old.rows)===JSON.stringify(next)?old:{id:characterId,rows:next});E('');}}catch(e){if(alive)E((e as {message?:string}).message||String(e))}finally{loading=false}}const changed=(e:Event)=>{if((e as CustomEvent).detail===characterId)void load()};S({id:'',rows:[]});D(null);A(false);E('');void load();const timer=setInterval(()=>{if(!document.hidden)void load()},2500);window.addEventListener(event,changed);return()=>{alive=false;clearInterval(timer);window.removeEventListener(event,changed)}},[characterId,db,editable]);
 useEffect(()=>{if(!adjust)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){A(false);D(null)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[adjust]);
 async function change(fn:(rows:Counter[])=>Counter[]){if(!ready||!editable||saving.current)return false;saving.current=true;revision.current++;B(true);try{const previous=await remoteRead(db,characterId);const next=fn(previous??read(characterId));await remoteWrite(db,characterId,previous,next);S({id:characterId,rows:next});write(characterId,next);E('');return true}catch(e){E((e as {message?:string}).message||String(e));return false}finally{saving.current=false;B(false)}}
 async function save(){if(!draft||!draft.name.trim()||!Number.isInteger(draft.max)||draft.max<1||draft.max>100)return;const v={...draft,name:draft.name.trim(),color:draft.color??'white',off:draft.off.filter(i=>i<draft.max)};if(await change(old=>old.some(r=>r.id===v.id)?old.map(r=>r.id===v.id?v:r):[...old,v])){D(null);A(false)}}
 const editor=draft&&adjust?createPortal(
  <div style={{position:'fixed',inset:0,zIndex:2147483000,background:'rgba(0,0,0,.72)',display:'grid',placeItems:'center',padding:16}} onMouseDown={e=>{if(e.target===e.currentTarget){A(false);D(null)}}}>
   <div role="dialog" aria-modal="true" aria-label="Configurar contador" style={{width:'min(560px, calc(100vw - 32px))',maxHeight:'min(84vh, 760px)',overflow:'auto',display:'grid',gap:14,background:'#101010',color:'#f4f4f4',border:'1px solid #575757',borderRadius:14,padding:18,boxShadow:'0 25px 70px rgba(0,0,0,.65)'}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,paddingBottom:10,borderBottom:'1px solid #2d2d2d'}}><div style={{display:'grid',gap:3}}><strong style={{font:'700 26px/1.05 Georgia,serif'}}>Configurar contador</strong><small style={{color:'#bdbdbd'}}>{draft.name.trim()||'Nuevo contador'}</small></div><button type="button" aria-label="Cerrar" style={{...subtleButton,padding:'7px'}} onClick={()=>{A(false);D(null)}}><X size={16}/></button></div>
    <label style={{display:'grid',gap:7,color:'#ededed'}}>Nombre<input style={inputStyle} value={draft.name} maxLength={100} onChange={e=>D({...draft,name:e.target.value})}/></label>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <label style={{display:'grid',gap:7,color:'#ededed'}}>Usos máximos<input style={inputStyle} type="number" min={1} max={100} value={draft.max||''} onChange={e=>D({...draft,max:Number(e.target.value)})}/></label>
      <label style={{display:'grid',gap:7,color:'#ededed'}}>Recuperación<select style={inputStyle} value={draft.reset} onChange={e=>D({...draft,reset:e.target.value as Counter['reset']})}><option value="manual">Manual</option><option value="short">Descanso corto o largo</option><option value="long">Descanso largo</option></select></label>
    </div>
    <div style={{display:'grid',gap:10,paddingTop:4,borderTop:'1px solid #232323'}}>
      <strong style={{font:'700 18px Georgia,serif',color:'#fff'}}>Icono</strong>
      <small style={{color:'#bdbdbd'}}>Ahora puedes elegir entre iconos de clase y muchos símbolos adicionales.</small>
      <div style={{display:'grid',gap:8}}>
        <small style={{color:'#d9d9d9'}}>Clases</small>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(42px,1fr))',gap:6}}>{grouped.clases.map(choice=>{const selected=draft.icon===choice.id;return <button type="button" key={choice.id} title={choice.label} aria-label={choice.label} aria-pressed={selected} style={{...subtleButton,padding:'9px 6px',display:'grid',placeItems:'center',background:selected?'#1c1c1c':'#141414',border:selected?'1px solid #f1f1f1':'1px solid #3f3f3f'}} onClick={()=>D({...draft,icon:choice.id})}><CounterGlyph icon={choice.id}/></button>})}</div>
      </div>
      <div style={{display:'grid',gap:8}}>
        <small style={{color:'#d9d9d9'}}>Símbolos</small>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(42px,1fr))',gap:6}}>{grouped.simbolos.map(choice=>{const selected=draft.icon===choice.id;return <button type="button" key={choice.id} title={choice.label} aria-label={choice.label} aria-pressed={selected} style={{...subtleButton,padding:'9px 6px',display:'grid',placeItems:'center',background:selected?'#1c1c1c':'#141414',border:selected?'1px solid #f1f1f1':'1px solid #3f3f3f'}} onClick={()=>D({...draft,icon:choice.id})}><CounterGlyph icon={choice.id}/></button>})}</div>
      </div>
    </div>
    <div style={{display:'grid',gap:8,paddingTop:4,borderTop:'1px solid #232323'}}>
      <strong style={{font:'700 18px Georgia,serif',color:'#fff'}}>Color</strong>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{colorChoices.map(choice=>{const selected=(draft.color??'white')===choice.key;return <button key={choice.key} type="button" title={choice.label} aria-label={choice.label} aria-pressed={selected} onClick={()=>D({...draft,color:choice.key})} style={{width:30,height:30,borderRadius:999,border:selected?'2px solid #fff':'1px solid #525252',background:choice.active,boxShadow:selected?`0 0 0 2px #00000040, 0 0 8px ${choice.glow}`:'none',cursor:'pointer'}}/>})}</div>
    </div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap',justifyContent:'flex-end',paddingTop:10,borderTop:'1px solid #2d2d2d'}}>
      {rows.some(r=>r.id===draft.id)&&<button type="button" style={{...buttonStyle,color:'#ffbcbc'}} title="Eliminar contador" onClick={async()=>{if(window.confirm(`¿Eliminar ${draft.name}?`)&&await change(old=>old.filter(r=>r.id!==draft.id))){D(null);A(false)}}}><X size={14}/> Eliminar</button>}
      <button type="button" style={buttonStyle} title="Recuperar todos los usos" onClick={()=>D({...draft,off:[]})}><RotateCcw size={14}/> Restaurar</button>
      <button type="button" style={buttonStyle} onClick={()=>{D(null);A(false)}}>Cancelar</button>
      <button type="button" style={{...buttonStyle,background:'#f1f1f1',color:'#111',borderColor:'#f1f1f1',fontWeight:700}} disabled={busy||!draft.name.trim()||!Number.isInteger(draft.max)||draft.max<1||draft.max>100} onClick={save}>Guardar</button>
    </div>
   </div>
  </div>,document.body):null;
 return <section aria-label="Contadores personalizados" style={{display:'grid',gap:10,color:'#f0f0f0',minWidth:0}}>
  {rows.map(r=>{const tone=getColor(r.color);return <div key={r.id} style={{display:'grid',gap:7,borderBottom:'1px solid #ffffff1f',paddingBottom:10}}><div style={{display:'flex',alignItems:'center',gap:7}}><strong style={{flex:1,overflowWrap:'anywhere',font:'700 18px Georgia,serif',color:'#fff'}}>{r.name}</strong><small style={{color:'#f0f0f0'}}>{r.max-r.off.length}/{r.max}</small>{editable&&<button type="button" style={subtleButton} title={`Editar ${r.name}`} aria-label={`Editar ${r.name}`} onClick={()=>{A(true);D({...r,color:r.color??'white'})}}><Settings size={14}/></button>}</div><div style={{display:'flex',gap:5,flexWrap:'wrap'}}>{Array.from({length:r.max},(_,i)=>{const on=!r.off.includes(i);return <button key={i} type="button" disabled={!editable||!ready||busy} aria-label={`${r.name}, uso ${i+1}`} aria-pressed={on} title={on?'Gastar uso':'Recuperar uso'} onClick={()=>change(old=>old.map(x=>x.id===r.id?{...x,off:x.off.includes(i)?x.off.filter(n=>n!==i):[...x.off,i]}:x))} style={{...slotBase,border:0,background:'transparent',boxShadow:'none',color:on?tone.active:tone.spent,cursor:editable?'pointer':'default'}}><span style={{display:'inline-flex',opacity:on?1:.35,filter:on?`drop-shadow(0 0 5px ${tone.glow})`:'none'}}><CounterGlyph icon={r.icon}/></span></button>})}</div></div>})}
  {!rows.length&&<small style={{color:'#c9c9c9'}}>Sin contadores personalizados.</small>}
  {editable&&ready&&!busy&&<button type="button" style={{...buttonStyle,justifySelf:'stretch'}} onClick={()=>{A(true);D({id:crypto.randomUUID(),name:'',icon:'fighter',color:'white',max:3,off:[],reset:'manual'})}}><Plus size={14}/> Añadir contador</button>}
  {editor}
  {error&&<small role="alert" style={{color:'#ffaaaa'}}>{error}</small>}
 </section>
}
