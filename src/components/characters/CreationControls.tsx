'use client';
import {useState} from 'react';
import {isWowInvocation,rules,label,known,limit,problem,type PickInvocation} from '@/lib/invocations';
import type {Level} from '@/lib/dnd2024';

export function BaseScore({name,value,min,max,set}:{name:string;value:number;min:number;max:number;set:(n:number)=>void}){
 const [draft,edit]=useState<string|null>(null);
 const clamp=(n:number)=>Math.min(max,Math.max(min,n));
 function commit(){if(draft)set(clamp(Number(draft)));edit(null)}
 function add(delta:number){set(clamp((draft?Number(draft):value)+delta));edit(null)}
 const style={padding:0,width:25,minWidth:25,height:30,lineHeight:1};
 return <div style={{display:'flex',alignItems:'center',gap:3}}>
 <button type="button" style={style} disabled={value<=min} aria-label={'Reducir '+name} onClick={()=>add(-1)}>−</button>
 <input style={{width:42,minWidth:32,padding:2,textAlign:'center'}} aria-label={name+' base'} inputMode="numeric" type="text" maxLength={2}
 value={draft??String(value)} onFocus={e=>e.target.select()} onChange={e=>{const s=e.target.value;if(!/^\d{0,2}$/.test(s))return;edit(s);if(s)set(clamp(Number(s)))}}
 onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();add(e.key==='ArrowUp'?1:-1)}}}/>
 <button type="button" style={style} disabled={value>=max} aria-label={'Aumentar '+name} onClick={()=>add(1)}>+</button>
 </div>
}
export function InvocationPicker({levels,i,set,wowAllowed}:{wowAllowed:boolean;levels:Level[];i:number;set:(p:PickInvocation[])=>void}){
 const part=levels.slice(0,i+1),n=part.filter(l=>l.class_key==='warlock').length,list=known(part),max=limit(n);
 const message=problem(levels,i);
 return <section className="cr-origin-list"><h4>Invocaciones sobrenaturales · {list.length} / {max}</h4>
 <small>Brujo nivel {n} · Eldritch Invocations</small>
 {list.map((p,j)=>{const r=rules.find(v=>v[0]===p.id);return <div key={j} style={{padding:'10px 0',borderBottom:'1px solid #ffffff35'}}>
 <button type="button" onClick={()=>set(list.filter((_,k)=>k!==j))}>− Quitar {label(p.id)}</button>{isWowInvocation(p.id)&&<small>WoW · pág. 65</small>}
 {r?.[5]&&<label>{r[5]}<input value={p.detail??''} onChange={e=>set(list.map((v,k)=>k===j?{...v,detail:e.target.value}:v))}/></label>}</div>})}
 {message&&<p role="status">{message}</p>}
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(235px,100%),1fr))',gap:8}}>
 {rules.filter(r=>r[2]<=n&&(wowAllowed||!isWowInvocation(r[0]))).map(([id,title,,info,req,repeat])=>{
 const locked=req&&!list.some(p=>p.id===req),selected=list.some(p=>p.id===id);
 return <button key={id} type="button" disabled={!!locked||list.length>=max||(selected&&!repeat)} onClick={()=>set([...list,{id}])}
 style={{display:'grid',height:'auto',whiteSpace:'normal',textAlign:'left',padding:12,gap:6,background:'#0a0a0b',color:'#fff',border:'1px solid '+(selected?'#ffffff':'#ffffff33'),borderRadius:8}}>
 <strong style={{color:'#ffffff'}}>{selected?'✓ ':''}{title}{isWowInvocation(id)?' · WoW':''}</strong><small>{info}</small>{locked&&<small>Requiere {label(req!)}</small>}</button>})}</div></section>
}
