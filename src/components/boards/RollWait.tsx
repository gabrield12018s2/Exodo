import {useEffect,useState} from 'react';
import {createClient} from '@/lib/supabase/client';
import './roll-wait.css';

type Signal={id:string;title:string;done:boolean};
const key='exodo-roll-wait';
export function startWait(scope:string|undefined,title:string){
 const id=crypto.randomUUID();
 function signal(done:boolean){
  window.dispatchEvent(new CustomEvent(key,{detail:{scope,signal:{id,title:title.split('\n')[0].slice(0,110),done}}}));
 }
 signal(false);
 return ()=>signal(true);
}
export async function waitCast<T>(scope:string|undefined,title:string,run:()=>Promise<T>){
 const finish=startWait(scope,title);
 try{return await run()}finally{finish()}
}
export default function RollWait({session,board}:{session?:string;board?:string}){
 const [rows,set]=useState<Signal[]>([]);
 useEffect(()=>{
  const scope=session||board;
  const timers=new Map<string,number>();
  let alive=true,connected=false,refresh=0;
  set([]);
  function remove(id:string){
   window.clearTimeout(timers.get(id));timers.delete(id);
   set(old=>old.filter(r=>r.id!==id));
  }
  function receive(s:Signal,remote=false){
   if(!alive||!s||typeof s.id!=='string'||s.id.length!==36||typeof s.title!=='string'||typeof s.done!=='boolean')return;
   if(s.done){
    if(!timers.has(s.id))return;
    if(remote){
     clearTimeout(refresh);
     refresh=window.setTimeout(()=>{
      window.dispatchEvent(new Event('exodo-roll-refresh'));
      window.dispatchEvent(new Event('exodo-chat-refresh'));
     },60);
    }
    remove(s.id);return;
   }
   if(timers.has(s.id)||timers.size>=20)return;
   timers.set(s.id,window.setTimeout(()=>remove(s.id),30000));
   set(old=>[...old,{id:s.id,title:s.title.slice(0,110),done:false}]);
  }
  const db=createClient();
  const room=session?db.channel('roll-wait-v1:'+session).on('broadcast',{event:'wait'},({payload})=>receive(payload,true)).subscribe(status=>{connected=status==='SUBSCRIBED'}):null;
  function handle(e:Event){
   const d=(e as CustomEvent<{scope?:string;signal:Signal}>).detail;
   if(d.scope!==scope)return;
   receive(d.signal);
   if(room&&connected)void room.send({type:'broadcast',event:'wait',payload:d.signal}).catch(()=>{});
  }
  window.addEventListener(key,handle);
  return ()=>{alive=false;window.removeEventListener(key,handle);timers.forEach(t=>clearTimeout(t));clearTimeout(refresh);if(room)void db.removeChannel(room)};
 },[session,board]);
 if(!rows.length)return null;
 return <div className="ex-waits" role="status">{rows.map(r=><div key={r.id}>
  <span className="ex-dice" aria-hidden="true"><i/><i/></span>
  <span><strong>{r.title}</strong><small>Lanzando dados…</small></span>
 </div>)}</div>
}
