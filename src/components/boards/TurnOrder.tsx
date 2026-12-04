'use client';
import {cachedRead,pollVisible,sameData} from './boardPerformance';
import {useEffect,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import {createClient} from '@/lib/supabase/client';
type Entry={id:string;name:string;total:number};type State={active:boolean;round:number;current:string|null;entries:Entry[]};type Portrait={id:string;token_url?:string;image_url?:string|null;portrait_override?:string;token_path?:string|null};type Props={roster?:Portrait[];boardId?:string;sessionId?:string;dm?:boolean};
function useTurns({boardId,sessionId}:Props){const [db]=useState(createClient),[state,S]=useState<State|null>(null),[error,E]=useState(''),[busy,B]=useState(false);useEffect(()=>{let alive=true;let reading=false;async function load(){if(reading||(!boardId&&!sessionId))return;reading=true;try{const {data,error}=await cachedRead(db,`turn:${boardId||''}:${sessionId||''}`,300,()=>db.rpc('exodo_turn_read',{bid:boardId||null,sid:sessionId||null}),r=>!r.error);if(alive){if(error)E(error.message);else{S(old=>sameData(old,data));E('')}}}finally{reading=false}}void load();const timer=pollVisible(load,5000);window.addEventListener('exodo-turn-refresh',load);return()=>{alive=false;timer();window.removeEventListener('exodo-turn-refresh',load)}},[db,boardId,sessionId]);async function action(cmd:string){if(busy)return;B(true);try{const {data,error}=await db.rpc('exodo_turn_command',{bid:boardId||null,sid:sessionId||null,cmd});if(error)E(error.message);else{S(data);window.dispatchEvent(new Event('exodo-turn-refresh'))}}finally{B(false)}}return {state,error,busy,action};}
export function TurnControl(props:Props){const {state,error,busy,action}=useTurns(props);return <><button disabled={busy} onClick={()=>void action(state?.active?'end':'start')}>{state?.active?'Finalizar turnos':'Iniciar turnos'}</button>{error&&<small title={error}>Error turnos</small>}</>}
export default function TurnOrder(props:Props){
 const {state,error,busy,action}=useTurns(props);
 const [position,P]=useState({x:110,y:85});
 const panel=useRef<HTMLElement|null>(null);
 const drag=useRef<{id:number;dx:number;dy:number}|null>(null);
 function clamp(x:number,y:number){const w=panel.current?.offsetWidth??220;return {x:Math.max(0,Math.min(x,window.innerWidth-w)),y:Math.max(0,Math.min(y,window.innerHeight-44))};}
 useEffect(()=>{const resize=()=>P(p=>clamp(p.x,p.y));window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[]);
 if(!state?.active||typeof document==='undefined')return null;
 return createPortal(<section ref={panel} className="xb-turn-order xb-turn-floating" style={{left:position.x,top:position.y}} onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
 <header className="xb-turn-drag" title="Arrastrar ventana" onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();drag.current={id:e.pointerId,dx:e.clientX-position.x,dy:e.clientY-position.y};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(d?.id===e.pointerId)P(clamp(e.clientX-d.dx,e.clientY-d.dy))}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}><span>⠿ Turnos</span><small>Ronda {state.round}</small></header>
 <div className="xb-turn-entries">{state.entries.map(r=>{const p=props.roster?.find(c=>c.id===r.id);const src=p?.token_url||p?.portrait_override||p?.image_url||(p?.token_path?.startsWith('http')?p.token_path:undefined);return <div key={r.id} className={state.current===r.id?'current':''}><span className="xb-turn-person">{src?<img src={src} alt="" draggable={false}/>:<span className="xb-turn-avatar">{r.name.slice(0,1)}</span>}<span>{r.name}</span></span><b>{r.total}</b></div>})}{!state.entries.length&&<small>Lanza iniciativas</small>}</div>
 {props.dm&&<nav><button disabled={busy} onClick={()=>void action('prev')}>‹</button><button disabled={busy} onClick={()=>void action('next')}>Siguiente ›</button></nav>}{error&&<small>{error}</small>}</section>,document.body);
}
