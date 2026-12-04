"use client";
import {useEffect,useRef,useState} from 'react';
import type {createClient} from '@/lib/supabase/client';
import type {Point} from './BoardAnnotations';
type Channel=ReturnType<ReturnType<typeof createClient>['channel']>;
type Cursor=Point&{id:string;page:string;color:string;visible:boolean};
const event='board-cursor';
export function useSharedCursor(userId:string,pageId:string|undefined,sessionId:string|undefined){
 const [remote,S]=useState<Record<string,Cursor>>({});
 const connection=useRef<{ch:Channel;ready:()=>boolean}|null>(null),active=useRef<Cursor|null>(null),last=useRef(0),timers=useRef<Record<string,ReturnType<typeof setTimeout>>>({});
 const scope=useRef({pageId,sessionId});scope.current={pageId,sessionId};
 function send(p:Cursor){const c=connection.current;if(c?.ready())void c.ch.send({type:'broadcast',event,payload:p}).catch(()=>{});}
 function stop(){const p=active.current;active.current=null;if(p)send({...p,visible:false});}
 function attach(ch:Channel,ready:()=>boolean){const c={ch,ready};connection.current=c;ch.on('broadcast',{event},({payload})=>{
  if(connection.current!==c||!payload||typeof payload.id!=='string'||payload.id===userId||payload.page!==scope.current.pageId||typeof payload.visible!=='boolean')return;
  const id=payload.id;clearTimeout(timers.current[id]);
  const remove=()=>{delete timers.current[id];S(old=>{if(!old[id])return old;const next={...old};delete next[id];return next;});};
  if(!payload.visible){remove();return;}
  if(!Number.isFinite(payload.x)||!Number.isFinite(payload.y)||typeof payload.color!=='string'||!/^#[0-9a-f]{6}$/i.test(payload.color))return;
  S(old=>({...old,[id]:{id,page:payload.page,x:payload.x,y:payload.y,color:payload.color,visible:true}}));timers.current[id]=setTimeout(remove,2500);
 });return()=>{if(connection.current===c){stop();connection.current=null;}};}
 function start(p:Point,color:string){if(!pageId||!sessionId||!connection.current?.ready())return;stop();const next={...p,id:userId,page:pageId,color,visible:true};active.current=next;last.current=performance.now();send(next);}
 function move(p:Point,buttons:number){if(!active.current)return;if(!(buttons&2)){stop();return;}active.current={...active.current,...p};const now=performance.now();if(now-last.current>=100){last.current=now;send(active.current);}}
 useEffect(()=>{S({});stop();const release=(e:PointerEvent)=>{if(e.button===2||!(e.buttons&2))stop()};const hide=()=>{if(document.hidden)stop()};window.addEventListener('pointerup',release);window.addEventListener('pointercancel',stop);window.addEventListener('blur',stop);document.addEventListener('visibilitychange',hide);const heartbeat=setInterval(()=>{if(active.current&&performance.now()-last.current>=900){last.current=performance.now();send(active.current);}},500);return()=>{stop();clearInterval(heartbeat);Object.values(timers.current).forEach(clearTimeout);timers.current={};window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',stop);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',hide);};},[pageId,sessionId,userId]);
 return {attach,start,move,stop,remote:Object.values(remote).filter(p=>p.page===pageId)};
}
export function SharedCursors({cursors,zoom}:{cursors:Cursor[];zoom:number}){return <>{cursors.map(p=><svg key={p.id} className="xb-shared-cursor" aria-hidden="true" viewBox="0 0 26 32" style={{left:p.x,top:p.y,width:26/zoom,height:32/zoom,color:p.color}}><path d="M2 2L2 25L9 19L14 30L19 27L14 17L24 16Z" fill="currentColor" stroke="#111" strokeWidth="1.6" strokeLinejoin="round"/><path d="M2 2L2 25L9 19L14 30" fill="none" stroke="#fff" strokeWidth=".8"/></svg>)}</>}
