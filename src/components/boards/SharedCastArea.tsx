"use client";
import {useEffect,useRef,useState} from 'react';
import type {createClient} from '@/lib/supabase/client';
import type {SaveCast} from './BoardHud';
import type {Aim,CastPage,SyncedCreature} from './CreatureSync';
import CastArea from './CastArea';
type Channel=ReturnType<ReturnType<typeof createClient>['channel']>;
type Preview={shape:string;size:number;width:number;aim:Aim;direction:number;color:string;locked:boolean};
type Remote=Preview&{id:string;page:string};
const event='board-cast-preview';
const valid=(p:Preview)=>['Individual','Esfera','Cubo','Cono','Línea'].includes(p.shape)&&Number.isFinite(p.size)&&p.size>=0&&p.size<=1000&&Number.isFinite(p.width)&&p.width>=0&&p.width<=1000&&Number.isFinite(p.aim?.x)&&Number.isFinite(p.aim?.y)&&Math.abs(p.aim.x)<=1000000&&Math.abs(p.aim.y)<=1000000&&Number.isFinite(p.direction)&&/^#[0-9a-f]{6}$/i.test(p.color)&&typeof p.locked==='boolean';
export function useSharedCastArea(userId:string,pageId:string|undefined,sessionId:string|undefined,canPublish=true){
 const [remote,S]=useState<Record<string,Remote>>({});
 const connection=useRef<{ch:Channel;ready:()=>boolean}|null>(null),current=useRef<Remote|null>(null),sent=useRef<{value:Remote;key:string;time:number}|null>(null),timers=useRef(new Map<string,ReturnType<typeof setTimeout>>());
 const scope=useRef({pageId,sessionId,canPublish});scope.current={pageId,sessionId,canPublish};
 const instance=useRef<string>('');
 if(!instance.current)instance.current=userId+':'+Math.random().toString(36).slice(2);
 const warning=useRef(0);
 function retain(value:Remote,ms:number){clearTimeout(timers.current.get(value.id));S(old=>({...old,[value.id]:value}));timers.current.set(value.id,setTimeout(()=>{timers.current.delete(value.id);S(old=>{const next={...old};delete next[value.id];return next;});},ms));}
 function launched(cast:SaveCast,aim:Aim,direction:number,color:string,page:string){const value:Remote={id:instance.current+":cast:"+crypto.randomUUID(),page,shape:cast.shape,size:Number(cast.size),width:Number(cast.width)||5,aim,direction,color,locked:true};if(!valid(value))return;retain(value,4000);if(scope.current.sessionId&&scope.current.canPublish&&page===scope.current.pageId)send({...value,visible:true,launched:true});current.current=null;clear();}
 function send(payload:object){const c=connection.current;if(!c?.ready()){if(Date.now()-warning.current>5000){warning.current=Date.now();console.warn("[Éxodo] Área: canal no conectado");}return false;}void c.ch.send({type:'broadcast',event,payload}).then(status=>{if(status!=='ok'&&Date.now()-warning.current>5000){warning.current=Date.now();console.warn('[Éxodo] Área compartida: envío Realtime',status);sent.current=null;}}).catch(error=>{if(Date.now()-warning.current>5000){warning.current=Date.now();console.warn('[Éxodo] Área compartida: error Realtime',error);}sent.current=null;});return true;}
 function clear(){const last=sent.current;sent.current=null;if(last)send({id:instance.current,page:last.value.page,visible:false});}
 function update(cast:SaveCast|null,aim:Aim|null,direction:number,color:string,locked:boolean){
  const page=scope.current.pageId;
  const value=cast&&aim&&page&&scope.current.sessionId&&scope.current.canPublish?{id:instance.current,page,shape:cast.shape,size:Number(cast.size),width:Number(cast.width)||5,aim,direction,color,locked}:null;
  current.current=value&&valid(value)?value:null;
  if(!current.current)clear();
 }
 function attach(ch:Channel,ready:()=>boolean){const c={ch,ready};connection.current=c;
  ch.on('broadcast',{event},({payload})=>{
   if(connection.current!==c||!payload||typeof payload.id!=='string'||(payload.id===instance.current||payload.id.startsWith(instance.current+':'))||typeof payload.page!=='string')return;
   const id=payload.id;if(payload.visible!==false&&(payload.visible!==true||!valid(payload)))return;
   clearTimeout(timers.current.get(id));
   const remove=()=>{timers.current.delete(id);S(old=>{if(!old[id])return old;const next={...old};delete next[id];return next;});};
   if(!payload.visible){remove();return;}
   const value:Remote={id,page:payload.page,shape:payload.shape,size:payload.size,width:payload.width,aim:{x:payload.aim.x,y:payload.aim.y},direction:payload.direction,color:payload.color,locked:payload.locked};
   if(payload.launched===true){retain(value,4000);return;}S(old=>JSON.stringify(old[id])===JSON.stringify(value)?old:{...old,[id]:value});timers.current.set(id,setTimeout(remove,3500));
  });return()=>{if(connection.current===c){clear();connection.current=null;}};
 }
 useEffect(()=>{S({});const timer=setInterval(()=>{
  const p=current.current;if(!p||!scope.current.canPublish||p.page!==scope.current.pageId||document.hidden){clear();return;}
  const key=JSON.stringify(p),now=Date.now();if(sent.current?.key===key&&now-sent.current.time<1000)return;
  if(send({...p,visible:true}))sent.current={value:p,key,time:now};
 },100);const hide=()=>{if(document.hidden)clear()};document.addEventListener('visibilitychange',hide);
 return()=>{clear();clearInterval(timer);timers.current.forEach(t=>clearTimeout(t));timers.current.clear();document.removeEventListener('visibilitychange',hide);};},[sessionId,userId]);
 return {attach,update,launched,remote:Object.values(remote).filter(p=>p.page===pageId)};
}
export function SharedCastAreas({areas,page,zoom,creatures}:{areas:Remote[];page:CastPage;zoom:number;creatures:Record<string,SyncedCreature>}){return <>{areas.map(p=><CastArea key={p.id} page={page} cast={{shape:p.shape,size:p.size,width:p.width,name:'',formula:'',attribute:0,dc:0,range:0,success:'',caster:''}} aim={p.aim} direction={p.direction} color={p.color} zoom={zoom} locked={p.locked} creatures={creatures}/>)}</>}
