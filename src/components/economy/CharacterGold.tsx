'use client';
import {useEffect,useState,useRef} from 'react';
import {readGold,moveGold,type GoldState} from '@/lib/characterGold';
import {po,errorText} from '@/lib/economy';
import {rpc} from '@/lib/market';
import type {Character} from '@/lib/characters';

export function GoldSetting({cid}:{cid:string}) {
 const [enabled,set]=useState<boolean|null>(null),[busy,B]=useState(false),[msg,M]=useState('');
 useEffect(()=>{let live=true;set(null);readGold(cid).then(s=>{if(live)set(s.enabled)}).catch(e=>{if(live)M(errorText(e))});return()=>{live=false}},[cid]);
 async function change(){
  if(busy||enabled===null)return;
  B(true);M('');
  try{await rpc('exodo_gold_switch_129',{p_cid:cid,p_enabled:!enabled});set(!enabled);M('Cambio guardado.')}
  catch(e){M(errorText(e))}finally{B(false)}
 }
 return <section className="eco-balance" style={{marginBottom:14}}>
  <label><input type="checkbox" checked={enabled===true} disabled={busy||enabled===null} onChange={()=>void change()}/> Permitir transferencias de oro entre personajes</label>
  <small>Se aplica a toda la comunidad, incluso entre personajes del mismo jugador. La creación es gratuita.</small>
  <small role="status">{msg}</small>
 </section>
}
export function GoldDialog({cid,source,rows,owner,state,close,done}:{cid:string;source:Character;rows:Character[];owner:(id:string)=>string;state:GoldState;close:()=>void;done:()=>void}){
 const [to,T]=useState(''),[amount,A]=useState(''),[busy,B]=useState(false),[err,E]=useState('');
 const lock=useRef(false),req=useRef('');
 const amountPO=Number(amount),balance=state.balances[source.id]??0;
 const dest=rows.find(c=>c.id===to);
 const valid=!!dest&&Number.isSafeInteger(amountPO)&&amountPO>0&&amountPO<=balance;
 async function send(){
  if(!valid||!dest||lock.current||!window.confirm(`¿Enviar ${po(amountPO)} de ${source.name} a ${dest.name} (${owner(dest.user_id)})?`))return;
  lock.current=true;B(true);E('');
  try{
   req.current||=crypto.randomUUID();
   await moveGold(cid,req.current,'transfer',source.id,[to],amountPO,('Transferencia · '+source.name+' → '+dest.name).slice(0,400));done()
  }catch(e){E(errorText(e))}finally{lock.current=false;B(false)}
 }
 return <div className="ch-overlay"><section className="ch-dialog" role="dialog" aria-modal="true" aria-label="Oro del personaje">
  <header className="ch-head"><h3>{source.name} · {po(balance)}</h3><button type="button" className="ch-button" disabled={busy} onClick={close}>Cerrar</button></header>
  {state.enabled&&!source.is_archived?<form className="pj-send" onSubmit={e=>{e.preventDefault();void send()}}>
    <label>Enviar a<select required disabled={busy} value={to} onChange={e=>{T(e.target.value);req.current=''}}><option value="">Seleccionar personaje</option>{rows.filter(c=>c.id!==source.id&&!c.is_archived).map(c=><option key={c.id} value={c.id}>{c.name} · {owner(c.user_id)}</option>)}</select></label>
    <label>Oro<input required type="number" min={1} max={balance} step={1} value={amount} disabled={busy} onChange={e=>{A(e.target.value);req.current=''}}/></label>
    <button className="ch-button ch-primary" disabled={!valid||busy}>Transferir</button></form>:<p>Transferencias desactivadas.</p>}
  {err&&<p role="alert">{err}</p>}
  <h4>Movimientos recientes</h4>
  {state.history.filter(x=>x.pj===source.id).map(x=><p key={x.entry}>{x.reason} · {x.amount>0?'+':''}{po(x.amount)} <small>Saldo {po(x.after_balance)} · {new Date(x.created_at).toLocaleString('es-CL')}</small></p>)}
 </section></div>
}
