"use client";
import {useEffect,useRef,useState} from 'react';
import type {createClient} from '@/lib/supabase/client';
import type {SaveCast} from './BoardHud';
import type {Aim,CastPage} from './CreatureSync';
import CastArea from './CastArea';
type Channel=ReturnType<ReturnType<typeof createClient>['channel']>;
type Preview={shape:string;size:number;width:number;aim:Aim;direction:number;color:string;locked:boolean};
type Remote=Preview&{id:string;page:string};
const event='board-cast-preview';
const valid=(p:Preview)=>['Individual','Esfera','Cubo','Cono','Línea'].includes(p.shape)&&Number.isFinite(p.size)&&p.size>=0&&p.size<=1000&&Number.isFinite(p.width)&&p.width>=0&&p.width<=1000&&Number.isFinite(p.aim?.x)&&Number.isFinite(p.aim?.y)&&Math.abs(p.aim.x)<=1000000&&Math.abs(p.aim.y)<=1000000&&Number.isFinite(p.direction)&&/^#[0-9a-f]{6}$/i.test(p.color)&&typeof p.locked==='boolean';
export function useSharedCastArea(userId:string,pageId:string|undefined,sessionId:string|undefined){
 const [remote,S]=useState<Record<string,Remote>>({});
 const connection=useRef<{ch:Channel;ready:()=>boolean}|null>(null),current=useRef<Remote|null>(null),sent=useRef<{value:Remote;key:string;time:number}|null>(null),timers=useRef(new Map<string,ReturnType<typeof setTimeout>>());
 const scope=useRef({pageId,sessionId});scope.current={pageId,sessionId};
 function send(payload:object){const c=connection.current;if(!c?.ready())return false;void c.ch.send({type:'broadcast',event,payload}).catch(()=>{});return true;}
 function clear(){const last=sent.current;sent.current=null;if(last)send({id:userId,page:last.value.page,visible:false});}
 function update(cast:SaveCast|null,aim:Aim|null,direction:number,color:string,locked:boolean){
  const page=scope.current.pageId;
  const value=cast&&aim&&page&&scope.current.sessionId?{id:userId,page,shape:cast.shape,size:cast.size,width:cast.width||5,aim,direction,color,locked}:null;
  current.current=value&&valid(value)?value:null;
  if(!current.current)clear();
 }
 function attach(ch:Channel,ready:()=>boolean){const c={ch,ready};connection.current=c;
  ch.on('broadcast',{event},({payload})=>{
   if(connection.current!==c||!payload||typeof payload.id!=='string'||payload.id===userId||payload.page!==scope.current.pageId)return;
   const id=payload.id;if(payload.visible!==false&&(payload.visible!==true||!valid(payload)))return;
   clearTimeout(timers.current.get(id));
   const remove=()=>{timers.current.delete(id);S(old=>{if(!old[id])return old;const next={...old};delete next[id];return next;});};
   if(!payload.visible){remove();return;}
   const value:Remote={id,page:payload.page,shape:payload.shape,size:payload.size,width:payload.width,aim:{x:payload.aim.x,y:payload.aim.y},direction:payload.direction,color:payload.color,locked:payload.locked};
   S(old=>JSON.stringify(old[id])===JSON.stringify(value)?old:{...old,[id]:value});timers.current.set(id,setTimeout(remove,3500));
  });return()=>{if(connection.current===c){clear();connection.current=null;}};
 }
 useEffect(()=>{S({});const timer=setInterval(()=>{
  const p=current.current;if(!p||p.page!==scope.current.pageId||document.hidden){clear();return;}
  const key=JSON.stringify(p),now=Date.now();if(sent.current?.key===key&&now-sent.current.time<1000)return;
  if(send({...p,visible:true}))sent.current={value:p,key,time:now};
 },100);const hide=()=>{if(document.hidden)clear()};document.addEventListener('visibilitychange',hide);
 return()=>{clear();clearInterval(timer);timers.current.forEach(t=>clearTimeout(t));timers.current.clear();document.removeEventListener('visibilitychange',hide);};},[pageId,sessionId,userId]);
 return {attach,update,remote:Object.values(remote).filter(p=>p.page===pageId)};
}
export function SharedCastAreas({areas,page,zoom}:{areas:Remote[];page:CastPage;zoom:number}){return <>{areas.map(p=><CastArea key={p.id} page={page} cast={{shape:p.shape,size:p.size,width:p.width,name:'',formula:'',attribute:0,dc:0,range:0,success:'',caster:''}} aim={p.aim} direction={p.direction} color={p.color} zoom={zoom} locked={p.locked} creatures={{}}/>)}</>}
