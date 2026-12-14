'use client';
import {useEffect,useState} from 'react';
import {Store,Swords} from 'lucide-react';
import {rpc} from '@/lib/market';
import '@/app/market.css';
type Settings={make_a_wish:boolean;advanced:boolean};
export default function ShopCatalogSettings({communityId}:{communityId:string}){
 const [state,S]=useState<Settings|null>(null),[busy,B]=useState(false),[error,E]=useState('');
 useEffect(()=>{let live=true;rpc<Settings>('exodo_shop_catalog_read',{cid:communityId}).then(v=>{if(live)S(v)}).catch(e=>{if(live)E(e?.message??String(e))});return()=>{live=false}},[communityId]);
 async function toggle(key:keyof Settings){if(!state||busy)return;B(true);E('');try{S(await rpc<Settings>('exodo_shop_catalog_set',{cid:communityId,catalog:key,enabled:!state[key]}))}catch(e){E((e as {message?:string})?.message??String(e))}finally{B(false)}}
 return <div className="module mk"><header className="mk-header"><div><h2>Tiendas de la comunidad</h2><p>Activa los catálogos disponibles para tus jugadores.</p></div></header>{error&&<p className="mk-error" role="alert">{error}</p>}{!state&&!error&&<p>Cargando…</p>}{state&&<>{([{key:'make_a_wish',title:'Make a Wish',desc:'Catálogo general existente de esta comunidad.',Icon:Store},{key:'advanced',title:'Armas avanzadas',desc:'11 armas a distancia, con propiedades y maestrías especiales.',Icon:Swords}] as const).map(({key,title,desc,Icon})=><div className="mk-line" key={key}><div style={{display:'flex',gap:14,alignItems:'center'}}><Icon size={24} color="#c9b38a"/><div><strong>{title}</strong><small>{desc}</small></div></div><button type="button" role="switch" aria-checked={state[key]} aria-label={title} className="mk-btn" disabled={busy} onClick={()=>void toggle(key)} style={{display:'flex',gap:10,alignItems:'center'}}><span style={{width:36,height:20,borderRadius:12,background:state[key]?'#c9b38a':'#45454b',padding:3,boxSizing:'border-box',display:'flex',justifyContent:state[key]?'flex-end':'flex-start'}}><span style={{width:14,height:14,borderRadius:'50%',background:state[key]?'#171717':'#fff'}}/></span>{state[key]?'Activada':'Desactivada'}</button></div>)}<small>Desactivar un catálogo no elimina compras ni objetos del inventario.</small></>}</div>
}
