'use client';
import {useEffect,useRef,useState} from 'react';
import {createClient} from '@/lib/supabase/client';
import {errorText,po} from '@/lib/economy';
import {rpc,type InventoryRow,type Item} from '@/lib/market';

export type ArmorBase={code:string;name:string;armor_group:string;price:number;position:number};
// Tabla de venta de equipo inicial oculto; no cambia el precio de compra.
const initialPrices:Record<string,number>={"arco corto":25,"arco largo":50,"armadura de cuero":10,"armadura de cuero tachonado":45,"bolsas":1,"camisote de malla":50,"carcaj":1,"cimitarra":25,"cota de malla":75,"dagas":2,"escudo":10,"espada corta":10,"espadón":50,"flechas":1,"foco druídico (bastón)":5,"foco druídico (muérdago)":1,"hacha a dos manos":30,"hachas de mano":5,"herramientas de ladrón":25,"hoz":1,"jabalinas":1,"juego de ajedrez de dragón":1,"juego de naipes":1,"kit de herboristería":5,"kit de sanador":5,"lanza":1,"mayal":10,"maza":5,"paquete de explorador":10,"paquete de ladrón":16,"paquete de mazmorras":12,"paquete de sacerdote":33,"ropa de viajero":2,"saco de dormir":1,"símbolo sagrado":5,"daga":2,"hacha de mano":5,"jabalina":1,"bolsa":1,"espada larga":15,"paquete de explorador de mazmorras":12,"paquete de artista":40,"paquete de erudito":40,"foco arcano (cristal)":10,"foco arcano (orbe)":20,"foco arcano (bastón)":5,"túnica":1,"libro de conjuros":50};
type ResaleItem=Item&{ring_parent_id?:string|null;exodo_advanced?:boolean;exodo_potion?:boolean;exodo_advanced_variant?:boolean};
const priceKey=(name:string)=>{
 const n=name.trim().toLowerCase();
 const aliases:Record<string,string>={'dagas':'daga','hachas de mano':'hacha de mano','jabalinas':'jabalina','bolsas':'bolsa','paquete de explorador de mazmorras':'paquete de mazmorras'};
 return Object.prototype.hasOwnProperty.call(aliases,n)?aliases[n]:n;
};
const ordinary=(i:ResaleItem)=>i.store_kind==='general'&&i.rarity==='none'&&!i.weapon_parent_id&&!i.armor_parent_id&&!i.ring_parent_id&&!i.exodo_advanced&&!i.exodo_potion&&!i.exodo_advanced_variant;
export function resalePricing(i:Item,items:Item[]=[]){
 const price=Number(i.price),name=i.name.trim().toLowerCase();
 if(price!==0||i.is_visible||!ordinary(i))return {price,units:1};
 const key=priceKey(i.name);
 const exact=(v:Item)=>v.name.trim().toLowerCase()===name?1:0;
 const common=items.filter(v=>v.community_id===i.community_id&&ordinary(v)&&v.is_visible&&!v.is_archived&&Number(v.price)>0&&priceKey(v.name)===key)
 .sort((a,b)=>exact(b)-exact(a)||(a.id<b.id?-1:a.id>b.id?1:0))[0];
 const fallback=Object.prototype.hasOwnProperty.call(initialPrices,name)?initialPrices[name]:0;
 return {price:common?Number(common.price):fallback,units:name==='flechas'?20:1};
}
export function resalePriceLabel(i:Item,items:Item[]=[]){const p=resalePricing(i,items);return po(p.price)+(p.units>1?' / '+p.units+' unidades':'');}
export type SaleSelection={row:InventoryRow;item:Item;characterId:string|null;characterName:string;quantity:number};

export function InventoryNotes({communityId,userId}:{communityId:string;userId:string}){
 const [content,setContent]=useState(''),[saved,setSaved]=useState(''),[loading,setLoading]=useState(true),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false);
 useEffect(()=>{let active=true;setLoading(true);setReady(false);setError('');void(async()=>{try{const {data,error}=await createClient().from('inventory_notes').select('content').eq('community_id',communityId).eq('user_id',userId).maybeSingle();if(error)throw error;if(active){setContent(data?.content??'');setSaved(data?.content??'');setReady(true);}}catch(e){if(active)setError(errorText(e));}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[communityId,userId]);
 async function save(){if(lock.current||loading||!ready)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await rpc('save_inventory_notes',{p_community_id:communityId,p_content:content});setSaved(content);setNotice('Notas guardadas.');}catch(e){setError(errorText(e));}finally{lock.current=false;setBusy(false);}}
 return <section className="mk-note-panel"><h3>Notas personales</h3><p className="mk-muted">Texto libre privado de tu cuenta en esta comunidad. No modifica el oro, los objetos ni el ranking.</p><textarea aria-label="Notas personales" rows={14} maxLength={20000} disabled={loading||busy||!ready} value={content} onChange={e=>{setContent(e.target.value);setNotice('');}} placeholder="Anota aquí materiales, objetos narrativos o cualquier información..."/><div className="mk-actions"><small>{content.length.toLocaleString('es-CL')} / 20.000 caracteres{content!==saved?' · Cambios sin guardar':''}</small><button type="button" className="mk-btn primary" disabled={loading||busy||!ready||content===saved} onClick={()=>void save()}>{busy?'Guardando...':'Guardar notas'}</button></div>{error&&<p className="mk-error">{error}</p>}{notice&&<p className="mk-notice">{notice}</p>}</section>;
}

export function ResaleSettings({communityId,percent,onSaved}:{communityId:string;percent:number;onSaved:(n:number)=>void}){
 const [value,setValue]=useState(String(percent)),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');const lock=useRef(false);
 useEffect(()=>setValue(String(percent)),[percent]);
 const n=Number(value),valid=value.trim()!==''&&Number.isInteger(n)&&n>=0&&n<=100;
 async function save(){if(lock.current||!valid)return;lock.current=true;setBusy(true);setError('');setNotice('');try{onSaved(await rpc<number>('set_community_resale_percent',{p_community_id:communityId,p_percent:n}));setNotice('Porcentaje actualizado.');}catch(e){setError(errorText(e));}finally{lock.current=false;setBusy(false);}}
 return <section className="mk-note-panel"><h3>Configuración de ventas</h3><p className="mk-muted">Porcentaje del valor actual de cada objeto que recibe el jugador al vender. Las ventas con valor positivo devuelven al menos 1 PO si la reventa es superior a 0 %. Las ventas no reponen el stock.</p><form className="mk-form" onSubmit={e=>{e.preventDefault();void save();}}><label>Porcentaje de reventa (%)<input type="number" min={0} max={100} step={1} required value={value} onChange={e=>setValue(e.target.value)} disabled={busy}/></label><p>Ejemplo: un objeto de 1.000 PO devuelve {valid?po(Math.floor(1000*n/100)):'—'}.</p><button className="mk-btn primary" disabled={busy||!valid}>{busy?'Guardando...':'Guardar porcentaje'}</button></form>{error&&<p className="mk-error">{error}</p>}{notice&&<p className="mk-notice">{notice}</p>}</section>;
}

export function SaleDialog({sale,items,communityId,percent,close,done,payer,payerName}:{payer:string;payerName:string;sale:SaleSelection;items:Item[];communityId:string;percent:number;close:()=>void;done:(amount:number)=>void}){
 const {price,units}=resalePricing(sale.item,items);const [qty,setQty]=useState(String(units)),[busy,setBusy]=useState(false),[frozen,setFrozen]=useState(false),[error,setError]=useState('');const lock=useRef(false),request=useRef<string|null>(null);
 const q=Number(qty),validQty=qty.trim()!==''&&Number.isSafeInteger(q)&&q>=units&&q<=sale.quantity&&q%units===0;const validPrice=Number.isSafeInteger(price)&&price>0,validPercent=Number.isInteger(percent)&&percent>=0&&percent<=100;const value=validQty&&validPrice&&validPercent&&percent>0?Math.max(1,Number(BigInt(price)*BigInt(q)*BigInt(percent)/(BigInt(100)*BigInt(units)))):0,valid=!!payer&&validQty&&validPrice&&validPercent&&Number.isSafeInteger(value)&&value<=1e12;
 async function submit(){if(lock.current||!valid)return;lock.current=true;setBusy(true);setFrozen(true);setError('');try{request.current??=crypto.randomUUID();const amount=await rpc<number>('exodo_gold_shop_129',{p_payer:payer,p_request_id:request.current,p_community_id:communityId,p_inventory_id:sale.row.id,p_character_id:sale.characterId,p_quantity:q,p_expected_unit_price:price,p_expected_percent:percent});done(Number(amount));}catch(e){setError(errorText(e)+' Puedes reintentar con los mismos datos o cerrar y actualizar el inventario.');}finally{lock.current=false;setBusy(false);}}
 return <div className="mk-overlay"><section className="mk-dialog" role="dialog" aria-modal="true" aria-label="Vender objeto"><header className="mk-header"><h3>Vender objeto</h3><button type="button" className="mk-btn" onClick={close} disabled={busy}>Cerrar</button></header><form className="mk-form" onSubmit={e=>{e.preventDefault();void submit();}}><strong>{sale.item.name}</strong><p>{payerName?'Recibe el oro · '+payerName:'Selecciona un personaje activo para vender.'}</p><small>{sale.characterName} · {sale.quantity} disponibles</small><label>Cantidad<input type="number" min={units} max={sale.quantity} step={units} value={qty} required disabled={frozen} onChange={e=>setQty(e.target.value)}/></label><div className="mk-line"><span>{units===1?"Valor actual por unidad":"Valor por lote"}</span><strong>{resalePriceLabel(sale.item,items)}</strong></div><div className="mk-line"><span>Reventa</span><strong>{percent}%</strong></div><div className="mk-line"><span>Oro que recibirás</span><strong className="mk-gold">{valid?po(value):'—'}</strong></div><small>La venta es definitiva. {sale.characterId?'Se retirarán las unidades del equipamiento de este personaje. ':''}No se repone el stock de la tienda.</small>{units>1&&<small>Las flechas se venden en lotes completos de {units} unidades.</small>}{!validPrice&&<p className="mk-error">Este objeto no tiene un valor de reventa registrado. Solicita al propietario que revise su precio antes de venderlo.</p>}{valid&&value===0&&<p className="mk-error">La reventa está configurada al 0%. No recibirás oro.</p>}{error&&<p className="mk-error">{error}</p>}<button className="mk-btn primary" disabled={busy||!valid}>{busy?'Procesando...':frozen?'Reintentar':'Confirmar venta'}</button></form></section></div>;
}

export function SalesHistory({communityId,userId}:{communityId:string;userId:string}){
 type SaleRow={id:string;item_name:string;quantity:number;amount:number;created_at:string};
 const [rows,setRows]=useState<SaleRow[]>([]),[error,setError]=useState(''),[more,setMore]=useState(false),[busy,setBusy]=useState(false);const lock=useRef(false);
 async function load(offset:number){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const {data,error}=await createClient().from('inventory_sales').select('id,item_name,quantity,amount,created_at').eq('community_id',communityId).eq('user_id',userId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+49);if(error)throw error;const page=(data??[]) as SaleRow[];setRows(old=>offset?[...old,...page]:page);setMore(page.length===50);}catch(e){setError(errorText(e));}finally{lock.current=false;setBusy(false);}}
 useEffect(()=>{void load(0);},[communityId,userId]);
 return <details className="mk-inventory-group"><summary><strong>Historial de ventas</strong></summary><div className="mk-group-rows">{rows.map(row=><div key={row.id} className="mk-line"><div><strong>{row.item_name} ×{row.quantity}</strong><small>{new Date(row.created_at).toLocaleString('es-CL')}</small></div><strong className="mk-gold">+{po(row.amount)}</strong></div>)}{!rows.length&&!busy&&!error&&<small>No hay ventas registradas.</small>}{error&&<p className="mk-error">{error}</p>}{more&&<button type="button" className="mk-btn" disabled={busy} onClick={()=>void load(rows.length)}>Cargar más</button>}{busy&&<small>Cargando...</small>}</div></details>;
}

