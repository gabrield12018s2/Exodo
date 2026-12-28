'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MapPin,Circle,Triangle,Ruler,Flame,Snowflake,Skull,EyeOff,Zap,Moon,Heart,Link,Shield,Footprints,Eye,VolumeX,AlertTriangle,Hand,UserRound,Clock,Lock,X,Check,Trash2} from 'lucide-react';
import type {createClient} from '@/lib/supabase/client';
import {pollVisible,sameData} from './boardPerformance';
import './board-annotations.css';

type DB=ReturnType<typeof createClient>;
export type Point={x:number;y:number};
export type Measure={x:number;y:number;ex:number;ey:number};
export type RulerShape='distance'|'sphere'|'cone';
export type Marker=Point&{published?:boolean;id:string;owner_id:string;label:string;color:string};
export const statuses=[
 {id:'dead',label:'Muerto',Icon:X,color:'#ff6262'},
 {id:'blinded',label:'Cegado',Icon:EyeOff,color:'#e1dfd4'},
 {id:'charmed',label:'Hechizado',Icon:Heart,color:'#eeb0d0'},
 {id:'deafened',label:'Ensordecido',Icon:VolumeX,color:'#c7b5e8'},
 {id:'exhaustion',label:'Agotamiento',Icon:Clock,color:'#cfb07e'},
 {id:'frightened',label:'Asustado',Icon:AlertTriangle,color:'#e5ba72'},
 {id:'grappled',label:'Agarrado',Icon:Hand,color:'#d7c29a'},
 {id:'incapacitated',label:'Incapacitado',Icon:Shield,color:'#a8aebd'},
 {id:'invisible',label:'Invisible',Icon:Eye,color:'#a2cbea'},
 {id:'paralyzed',label:'Paralizado',Icon:Lock,color:'#f1c965'},
 {id:'petrified',label:'Petrificado',Icon:UserRound,color:'#aaaeb6'},
 {id:'poisoned',label:'Envenenado',Icon:Skull,color:'#a5dd85'},
 {id:'prone',label:'Derribado',Icon:Footprints,color:'#c8bcab'},
 {id:'restrained',label:'Apresado',Icon:Link,color:'#ced2dd'},
 {id:'stunned',label:'Aturdido',Icon:Zap,color:'#f7d466'},
 {id:'unconscious',label:'Inconsciente',Icon:Moon,color:'#c7b9ef'},
 {id:'burning',label:'Ardiendo',Icon:Flame,color:'#ff9860'},
 {id:'frozen',label:'Congelado',Icon:Snowflake,color:'#8fd6f4'},
] as const;
type StatusId=typeof statuses[number]['id'];
type AnnotationData={markers:Marker[];effects:Record<string,StatusId[]>};
const empty:AnnotationData={markers:[],effects:{}};
const eventName='exodo-annotations';
const validColor=(value:string)=>/^#[0-9a-f]{6}$/i.test(value);
const errorText=(e:unknown)=>e&&typeof e==='object'&&'message' in e?String(e.message):String(e);

// One read per page, shared for markers and all token conditions. Realtime invalidation uses the existing board channel.
export function useBoardAnnotations(db:DB,pageId:string|undefined,sessionId:string|undefined,userId:string,dm:boolean,width:number,height:number,privateMode=false,dmId?:string){
 const scope=privateMode?`exodo:dm-pins:${userId}:${pageId}`:`${pageId??''}:${dm?'dm':sessionId??''}`;
 const [record,S]=useState<{scope:string;data:AnnotationData}|null>(null);
 const [error,E]=useState(''),[busy,B]=useState(false);
 const [color,C]=useState('#996515'),[shape,H]=useState<RulerShape>('distance');
 const [dialog,D]=useState<{scope:string;kind:'marker';marker:Marker;anchor:DOMRect}|{scope:string;kind:'effects';id:string;name:string}|null>(null);
 const revision=useRef(0),writing=useRef(false),currentScope=useRef(scope);currentScope.current=scope;
 const auraKey=`exodo:auras:${pageId??''}`;
 const [auras,Auras]=useState<Record<string,{feet:number;color:string}>>({});
 useEffect(()=>{const load=()=>{try{Auras(JSON.parse(localStorage.getItem(auraKey)||'{}'))}catch{Auras({})}};load();window.addEventListener('storage',load);window.addEventListener('exodo-local-auras',load);return()=>{window.removeEventListener('storage',load);window.removeEventListener('exodo-local-auras',load)}},[auraKey]);
 function saveAura(id:string,feet:number,color:string){const next={...auras};if(feet>0&&validColor(color))next[id]={feet:Math.min(120,feet),color};else delete next[id];localStorage.setItem(auraKey,JSON.stringify(next));Auras(next);window.dispatchEvent(new Event('exodo-local-auras'));}
 function auraStyle(id:string,cell:number,gridFeet:number){const a=auras[id];if(!a||!validColor(a.color)||!Number.isFinite(a.feet))return undefined;const spread=a.feet*cell/(gridFeet||5);return {position:"absolute" as const,inset:-spread,borderRadius:"50%",border:`1px solid ${a.color}95`,background:`${a.color}22`,pointerEvents:"none" as const,boxSizing:"border-box" as const};}
 const data=record?.scope===scope?record.data:empty;
 const ready=record?.scope===scope;
 useEffect(()=>{try{const c=localStorage.getItem((privateMode?'exodo:dm-pin-color:':'exodo:marker-color:')+userId);C(c&&validColor(c)?c:'#996515')}catch{C('#996515')}},[userId]);
 function setColor(value:string){if(!validColor(value))return;C(value);try{localStorage.setItem((privateMode?'exodo:dm-pin-color:':'exodo:marker-color:')+userId,value)}catch{/* optional browser preference */}}
 useEffect(()=>{let alive=true,reading=false,queued=false;D(null);E('');
  if(!pageId||(!dm&&!sessionId))return;
  if(privateMode){
   function readPins(){
    try{const markers:Marker[]=JSON.parse(localStorage.getItem(scope)||'[]');S({scope,data:{markers:markers.filter(m=>m.owner_id===userId),effects:{}}})}
    catch{E('No se pudieron leer los pines privados.')}
   }
   readPins();window.addEventListener('storage',readPins);return()=>window.removeEventListener('storage',readPins);
  }
  async function load(){if(!alive)return;if(writing.current){queued=true;return;}if(reading){queued=true;return;}reading=true;queued=false;const r=revision.current;try{
   const {data,error}=await db.rpc('exodo_annotations_read',{p_page:pageId,p_session:dm?null:sessionId});if(!alive||r!==revision.current)return;
   if(error)throw error;const next:AnnotationData={markers:(data?.markers??[]).map((m:Marker)=>({...m,published:m.owner_id===(dm?userId:dmId)&&m.id.startsWith('d0c0ffee-')})),effects:data?.effects??{}};S(old=>sameData(old,{scope,data:next}));E('');
  }catch(e){if(alive&&r===revision.current)E(errorText(e))}finally{reading=false;if(queued&&alive&&!writing.current)void load()}}
  void load();const stop=pollVisible(load,30000);const refresh=()=>void load();window.addEventListener(eventName,refresh);return()=>{alive=false;stop();window.removeEventListener(eventName,refresh)};
 },[db,pageId,sessionId,dm,scope,dmId,userId]);
 async function write(run:()=>PromiseLike<{error:unknown}>,apply:(old:AnnotationData)=>AnnotationData){
  if(!pageId||!ready||writing.current)return false;writing.current=true;revision.current++;B(true);E('');let ok=false;
  try{const {error}=await run();if(error)throw error;ok=true;if(currentScope.current===scope)S(old=>old?.scope===scope?{scope,data:apply(old.data)}:old);return true;}
  catch(e){if(currentScope.current===scope)E(errorText(e));return false;}
  finally{writing.current=false;B(false);if(ok)window.dispatchEvent(new Event(eventName));}
 }
 function clamp(p:Point){return {x:Math.max(0,Math.min(width,p.x)),y:Math.max(0,Math.min(height,p.y))};}
 function canEdit(marker:Marker){return dm||marker.owner_id===userId;}
 function storePrivate(markers:Marker[]){
  if(!privateMode||!ready||currentScope.current!==scope)return false;
  try{localStorage.setItem(scope,JSON.stringify(markers));S({scope,data:{markers,effects:{}}});E('');return true}
  catch{E('No se pudo guardar el pin privado en este navegador.');return false}
 }
 async function saveMarker(marker:Marker,remove=false){const next={...marker,...clamp(marker),label:marker.label.trim().slice(0,80)};if(privateMode){const rest=data.markers.filter(m=>m.id!==next.id);return storePrivate(remove?rest:[...rest,next])}
 return write(()=>db.rpc('exodo_marker_write',{p_page:pageId,p_session:dm?null:sessionId,p_id:next.id,p_x:next.x,p_y:next.y,p_label:next.label,p_color:next.color,p_remove:remove}),old=>({...old,markers:remove?old.markers.filter(m=>m.id!==next.id):[...old.markers.filter(m=>m.id!==next.id),next]}));}
 function addMarker(p:Point){if(p.x<0||p.y<0||p.x>width||p.y>height||!Number.isFinite(p.x)||!Number.isFinite(p.y))return;void saveMarker({...p,id:crypto.randomUUID(),owner_id:userId,label:'',color});}
 function editMarker(marker:Marker,anchor:DOMRect){D({scope,kind:'marker',marker,anchor})}
 const mine=data.markers.filter(m=>m.owner_id===userId);
 async function clearMine(){
   if(!mine.length||!window.confirm('¿Eliminar todos tus pines de esta página?'))return;
   if(privateMode){storePrivate([]);return}
   for(const marker of mine){
     if(currentScope.current!==scope||!await saveMarker(marker,true))break;
   }
 }
 function editToken(id:string,name:string){D({scope,kind:'effects',id,name})}
 async function saveEffects(id:string,effects:StatusId[]){return write(()=>db.rpc('exodo_token_effects_write',{p_page:pageId,p_session:dm?null:sessionId,p_piece:id,p_effects:effects}),old=>({...old,effects:{...old.effects,[id]:effects}}));}
 return {storePrivate,privateMode,mine,clearMine,data,auras,saveAura,auraStyle,ready,busy,error,color,setColor,shape,setShape:H,addMarker,saveMarker,canEdit,editMarker,editToken,saveEffects,dialog:dialog?.scope===scope?dialog:null,closeDialog:()=>D(null),width,height};
}
type AnnotationController=ReturnType<typeof useBoardAnnotations>;
const pinColors=['#996515','#8c2131','#aa4218','#77610c','#336329','#146054','#135584','#343884','#602881','#822351','#543324','#000000'];
// UUID reservado para distinguir los pines publicados mediante la API de marcadores.
const publicPin=(m:Marker)=>m.published===true;
const rulerColors=['#e6ca88','#ffffff','#ef5350','#ff9800','#f5df45','#75c75c','#2bc4b6','#54a5ff','#836cf0','#dc76dd','#a76a42','#555555'];
export function dmPinViews(shared:AnnotationController,local:AnnotationController){
 const published=shared.data.markers.filter(publicPin);
 const ids=new Set(published.map(m=>m.id));
 const hidden=local.mine.filter(m=>!ids.has(m.id));
 const mine=[...hidden,...shared.mine.filter(publicPin)];
 const regular={...shared,data:{...shared.data,markers:shared.data.markers.filter(m=>!publicPin(m))}};
 const clear=async()=>{
  const own=shared.mine.filter(m=>!publicPin(m));
  if(!own.length||!window.confirm('¿Eliminar todos tus pines normales de esta página?'))return;
  for(const m of own)if(!await shared.saveMarker(m,true))break;
 };
 async function saveMarker(m:Marker,remove=false){
  if(ids.has(m.id))return shared.saveMarker(m,remove);
  return local.saveMarker(m,remove);
 }
 async function toggle(m:Marker){
  if(ids.has(m.id)){
   const copy={...m,published:false,id:crypto.randomUUID()};
   if(!await local.saveMarker(copy))return false;
   if(await shared.saveMarker(m,true))return true;
   await local.saveMarker(copy,true);
   return false;
  }
  const next={...m,published:true,id:'d0c0ffee-'+crypto.randomUUID().slice(9)};
  if(!await shared.saveMarker(next))return false;
  return local.saveMarker(m,true);
 }
 async function clearMine(){
  if(!mine.length||!window.confirm('¿Eliminar todos tus pines DM, incluidos los visibles, de esta página?'))return;
  for(const m of shared.mine.filter(publicPin))if(!await shared.saveMarker(m,true))return;
  local.storePrivate([]);
 }
 return {regular:{...regular,mine:shared.mine.filter(m=>!publicPin(m)),clearMine:clear},pins:{...local,ready:local.ready&&shared.ready,busy:local.busy||shared.busy,error:local.error||shared.error,mine,clearMine,saveMarker,data:{...local.data,markers:[...hidden,...published]}},toggle};
}
export function PinControl({active,onToggle,controller:c}:{active:boolean;onToggle:(enabled:boolean)=>void;controller:AnnotationController}){
 const anchor=useRef<HTMLButtonElement>(null);const popup=useRef<HTMLDivElement>(null);
 const [open,O]=useState(false);const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!open)return;function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node)&&!anchor.current?.contains(e.target as Node)&&!popup.current?.contains(e.target as Node))O(false)}function key(e:KeyboardEvent){if(e.key==='Escape')O(false)}document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}},[open]);

 const rect=open?(anchor.current??root.current)?.getBoundingClientRect():null;
 const menu=open&&<div ref={popup} className="xb-ruler-flyout xb-pin-menu" style={c.privateMode&&rect?{position:'fixed',left:Math.max(4,rect.left-265),top:Math.max(6,Math.min(rect.top,window.innerHeight-210)),zIndex:10055}:undefined}>
 {c.privateMode&&<strong>Pines del DM</strong>}
 <small>Color del pin</small><div className="xb-ruler-palette">{pinColors.map(color=><button key={color} type="button" aria-label={color} aria-pressed={c.color===color} onClick={()=>c.setColor(color)}><span style={{display:'block',width:'100%',height:'100%',borderRadius:3,backgroundColor:color}}/></button>)}</div>
 <div className="xb-ruler-shapes">
 <button type="button" disabled={!c.ready||c.busy||!c.mine.length} onClick={()=>{O(false);onToggle(false);void c.clearMine()}}><Trash2 size={16}/>{c.privateMode?'Eliminar mis pines DM':'Eliminar todos mis pines'}</button>
 </div></div>;
 if(c.privateMode)return <><button ref={anchor} type="button" title="Pines del DM" aria-pressed={active} aria-expanded={open} className={active?'active':''} onClick={()=>{O(!open);onToggle(!open)}}><small>DM</small><MapPin size={18}/></button>{open&&createPortal(<div className="xb-private-menu">{menu}</div>,document.body)}</>;
 return <div className="xb-ruler-options" ref={root}>
 <button type="button" className={active?'active':''} aria-expanded={open} title="Pines" onClick={()=>{O(!open);onToggle(!open)}}><span className="xb-hex-face" aria-hidden="true"><MapPin/></span><span className="xb-tool-name">Pines</span></button>{menu}</div>
}
export function PieceName({name,rotation=0,zoom}:{name:string;rotation?:number;zoom:number}){
 return <span className="xb-piece-label" style={{transform:`rotate(${-rotation}deg)`}}><span style={{transform:`translateX(-50%) scale(${1/zoom})`}}>{name}</span></span>
}
export function RulerControls({shape,setShape,color,setColor,active,onToggle}:{shape:RulerShape;setShape:(v:RulerShape)=>void;color:string;setColor:(v:string)=>void;active:boolean;onToggle:()=>void}){
 const [open,O]=useState(false);const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!active)O(false)},[active]);
 useEffect(()=>{if(!open)return;function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))O(false)}function key(e:KeyboardEvent){if(e.key==='Escape')O(false)}document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}},[open]);
 return <div className="xb-ruler-options" ref={root}><button type="button" className={active?'active':''} title="Regla" aria-expanded={open} onClick={()=>{onToggle();O(v=>!v)}}><span className="xb-hex-face" aria-hidden="true"><Ruler/></span><span className="xb-tool-name">Regla</span></button>{open&&active&&<div className="xb-ruler-flyout"><div className="xb-ruler-shapes" role="group" aria-label="Forma de medición">{([{id:'distance',label:'Distancia',Icon:Ruler},{id:'sphere',label:'Esfera',Icon:Circle},{id:'cone',label:'Cono',Icon:Triangle}] as const).map(({id,label,Icon})=><button type="button" key={id} title={label} aria-label={label} aria-pressed={shape===id} className={shape===id?'active':''} onClick={()=>setShape(id)}><Icon size={16}/>{label}</button>)}</div><small>Color de regla y cursor</small><div className="xb-ruler-palette" role="group" aria-label="Color">{rulerColors.map(c=><button type="button" key={c} aria-label={'Color '+c} aria-pressed={color===c} title={c} className={color===c?'active':''} style={{background:c}} onClick={()=>setColor(c)}/>)}</div></div>}</div>;
}
export function RulerGraphic({points,distance,feet,color,zoom=1}:{points:Point[];distance:number;feet:number;color:string;zoom?:number}){
 if(points.length<2)return null;
 const end=points[points.length-1],prev=points[points.length-2],dx=end.x-prev.x,dy=end.y-prev.y,angle=Math.atan2(dy,dx)*180/Math.PI;
 const ft=String(Number(distance.toFixed(1)))+' ft',sq=String(Number((distance/(feet||5)).toFixed(1)))+' sq',w=Math.max(44,ft.length*9+12,sq.length*7+12),h=42;
 const labelX=end.x+12/zoom,labelY=end.y-(h+48)/zoom;
 return <g pointerEvents="none"><polyline points={points.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke={color} strokeWidth={4/zoom} strokeLinecap="round" strokeLinejoin="round"/>{points.slice(0,-1).map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={4/zoom} fill={color}/>)}<g transform={`translate(${end.x} ${end.y}) rotate(${angle}) scale(${1/zoom})`}><path d="M 0 0 L -12 -6 L -12 6 Z" fill={color}/></g><g transform={`translate(${labelX} ${labelY}) scale(${1/zoom})`}><rect width={w} height={h} rx={4} fill="#14161a" fillOpacity={.94} stroke={color} strokeOpacity={.6}/><text x={w/2} y={17} textAnchor="middle" fontSize={15} fontWeight="700" fill="#fff">{ft}</text><text x={w/2} y={33} textAnchor="middle" fontSize={11} fontWeight="600" fill="#eee">{sq}</text></g></g>;
}
export function MeasureOverlay({measure,shape,color,cell,feet,zoom=1}:{measure:Measure;shape:RulerShape;color:string;cell:number;feet:number;zoom?:number}){
 const dx=measure.ex-measure.x,dy=measure.ey-measure.y,r=Math.hypot(dx,dy),distance=shape==='distance'?Math.max(Math.abs(dx),Math.abs(dy)):r;
 const vx=r?-dy/r*r/2:0,vy=r?dx/r*r/2:0;
 return <svg className="xb-measure xb-shape-measure" aria-hidden="true">{shape==='sphere'&&<circle cx={measure.x} cy={measure.y} r={r} fill={color} fillOpacity={.18} stroke={color} strokeWidth={2/zoom}/>} {shape==='cone'&&<polygon points={`${measure.x},${measure.y} ${measure.ex+vx},${measure.ey+vy} ${measure.ex-vx},${measure.ey-vy}`} fill={color} fillOpacity={.18} stroke={color} strokeWidth={2/zoom}/>}<RulerGraphic points={[{x:measure.x,y:measure.y},{x:measure.ex,y:measure.ey}]} distance={distance/cell*feet} feet={feet} color={color} zoom={zoom}/></svg>;
}
// The player's marker layer follows the visual fog mask, so hidden labels are not interactive.
export function markerVisible(p:Point,width:number,height:number,fog:{full:boolean;shapes:{hide:boolean;points:Point[]}[]}){
 if(!width||!height)return false;const x=p.x/width,y=p.y/height;let hidden=fog.full;
 for(const s of fog.shapes){let inside=false;for(let i=0,j=s.points.length-1;i<s.points.length;j=i++){const a=s.points[i],b=s.points[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}if(inside)hidden=s.hide;}
 return !hidden;
}
function MapMarker({marker,zoom,controller,disabled}:{marker:Marker;zoom:number;controller:AnnotationController;disabled:boolean}){
 const [preview,P]=useState<Point|null>(null),start=useRef<{clientX:number;clientY:number;position:Point}|null>(null);
 const hiddenDM=controller.privateMode&&!publicPin(marker);
 const editable=controller.canEdit(marker),position=preview??marker;
 return <button type="button" className="xb-map-marker" title={marker.label||'Marcador'} aria-label={marker.label||'Marcador del mapa'} style={{opacity:hiddenDM?0.48:undefined,zIndex:publicPin(marker)?112:undefined,left:position.x,top:position.y,width:28/zoom,height:28/zoom,borderWidth:0,pointerEvents:disabled?'none':'auto',cursor:editable?'grab':'pointer'}} onPointerDown={e=>{if(e.button===1)return;e.stopPropagation();if(e.button!==0||controller.busy)return;if(!editable){controller.editMarker(marker,e.currentTarget.getBoundingClientRect());return;}e.preventDefault();start.current={clientX:e.clientX,clientY:e.clientY,position:{x:marker.x,y:marker.y}};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!start.current)return;e.stopPropagation();const s=start.current;P({x:Math.max(0,Math.min(controller.width,s.position.x+(e.clientX-s.clientX)/zoom)),y:Math.max(0,Math.min(controller.height,s.position.y+(e.clientY-s.clientY)/zoom))})}} onPointerUp={e=>{if(!start.current)return;e.stopPropagation();const s=start.current;start.current=null;P(null);if(Math.hypot(e.clientX-s.clientX,e.clientY-s.clientY)>3){void controller.saveMarker({...marker,x:s.position.x+(e.clientX-s.clientX)/zoom,y:s.position.y+(e.clientY-s.clientY)/zoom});}else controller.editMarker(marker,e.currentTarget.getBoundingClientRect())}} onPointerCancel={()=>{start.current=null;P(null)}} onContextMenu={e=>{e.preventDefault();e.stopPropagation();controller.editMarker(marker,e.currentTarget.getBoundingClientRect())}}>{(controller.privateMode||publicPin(marker))&&<span style={{position:"absolute",bottom:"96%",left:"50%",transform:"translateX(-50%)",whiteSpace:"pre-wrap",overflowWrap:"anywhere",width:"max-content",maxWidth:200/zoom,lineHeight:1.2,fontSize:12/zoom,fontWeight:800,color:"white",textShadow:"0 1px 3px black",pointerEvents:"none"}}>DM{publicPin(marker)&&marker.label?` · ${marker.label}`:""}</span>}<MapPin size="100%" fill={marker.color} color="#eee" strokeWidth={1.1}/>{hiddenDM&&<svg aria-hidden="true" viewBox="0 0 28 28" style={{position:'absolute',inset:0,pointerEvents:'none'}} strokeLinecap="round"><path d="M4 24L24 4" stroke="#000" strokeWidth={4}/><path d="M4 24L24 4" stroke="#fff" strokeWidth={2}/></svg>}</button>;
}
export function MapMarkers({controller,zoom,disabled,visible}:{controller:AnnotationController;zoom:number;disabled?:boolean;visible?:(p:Point)=>boolean}){return <>{controller.data.markers.filter(m=>publicPin(m)||!visible||visible(m)).map(m=><MapMarker key={m.id} marker={m} zoom={zoom} controller={controller} disabled={!!disabled}/>)}</>}
export function TokenEffects({effects}:{effects?:StatusId[]}){if(!effects?.length)return null;return <><div className="xb-token-effects" aria-label="Efectos del token">{statuses.filter(s=>s.id!=='dead'&&effects.includes(s.id)).map(({id,label,Icon,color})=><span key={id} title={label} aria-label={label} style={{color}}><Icon size="100%" strokeWidth={2.4}/></span>)}</div>{effects.includes('dead')&&<svg className="xb-token-dead" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Muerto"><path d="M5 5L50 44L95 5L56 50L95 95L50 56L5 95L44 50Z" fill="#72151f" stroke="#26070b" strokeWidth="1.4" strokeLinejoin="miter"/><path d="M12 12L50 47L88 12L53 50L88 88L50 53L12 88L47 50Z" fill="#a42b35" opacity=".85"/></svg>}</>}
function MarkerDialog({marker,controller:c,anchor,toggle}:{toggle?:(m:Marker)=>Promise<boolean>;marker:Marker;controller:AnnotationController;anchor:DOMRect}){
 const [label,L]=useState(marker.label),[color,C]=useState(marker.color);
 const editable=c.canEdit(marker);
 async function save(remove=false){if(editable&&await c.saveMarker({...marker,label,color},remove))c.closeDialog()}
 const above=anchor.top>230;
 const left=Math.max(8,Math.min(window.innerWidth-244,anchor.left+anchor.width/2-118));
 return <div className="xb-pin-cover" onPointerDown={e=>{if(e.target===e.currentTarget&&!c.busy)c.closeDialog()}}>
 <form className="xb-pin-note" role="dialog" aria-label="Nota del pin" style={{left,borderColor:color,...(above?{bottom:window.innerHeight-anchor.top+6}:{top:anchor.bottom+6})}} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape'&&!c.busy)c.closeDialog()}} onSubmit={e=>{e.preventDefault();void save()}}>
 <header><strong>Nota del pin</strong><button type="button" aria-label="Cerrar" onClick={c.closeDialog}><X size={15}/></button></header>
 <textarea autoFocus aria-label="Nota" readOnly={!editable} maxLength={80} rows={3} placeholder={editable?'Escribe una nota…':'Sin nota'} value={editable?label:(c.data.markers.find(m=>m.id===marker.id)?.label??'')} onChange={e=>L(e.target.value)}/>
 {c.error&&<small role="alert">{c.error}</small>}
 {editable&&toggle&&<button type="button" disabled={c.busy||!c.ready} onClick={async()=>{if(await toggle({...marker,label,color}))c.closeDialog()}}>{publicPin(marker)?<><EyeOff size={15}/> Ocultar a jugadores</>:<><Eye size={15}/> Mostrar a todos</>}</button>}
 {editable&&<footer><input aria-label="Color del pin" type="color" value={color} onChange={e=>C(e.target.value)}/><button type="button" title="Eliminar pin" disabled={c.busy} onClick={()=>void save(true)}><Trash2 size={15}/></button><button disabled={c.busy} type="submit">Guardar</button></footer>}
 </form></div>
}
function EffectsDialog({id,name,controller}:{id:string;name:string;controller:AnnotationController}){const [effects,S]=useState<StatusId[]>(controller.data.effects[id]??[]);const [radius,Radius]=useState(controller.auras[id]?.feet??0),[auraColor,AuraColor]=useState(controller.auras[id]?.color??controller.color);async function save(){if(await controller.saveEffects(id,effects)){controller.saveAura(id,radius,auraColor);controller.closeDialog();}}return <div className="xb-annotation-back" onPointerDown={e=>{if(e.target===e.currentTarget&&!controller.busy)controller.closeDialog()}}><form className="xb-annotation-dialog xb-effects-dialog" onSubmit={e=>{e.preventDefault();void save()}}><header><strong>Efectos · {name}</strong><button type="button" title="Cerrar" onClick={controller.closeDialog} disabled={controller.busy}><X size={16}/></button></header><div className="xb-effect-grid">{statuses.map(({id,label,Icon,color})=><button key={id} type="button" aria-pressed={effects.includes(id)} className={effects.includes(id)?'active':''} onClick={()=>S(old=>old.includes(id)?old.filter(v=>v!==id):[...old,id])}><Icon size={19} style={{color}}/><span>{label}</span>{effects.includes(id)&&<Check size={12}/>}</button>)}</div><section style={{display:'grid',gap:6,margin:'8px 0'}}><strong>Aura (local)</strong><label>Radio desde la ficha (pies)<input type="number" min={0} max={120} step={5} value={radius} onChange={e=>Radius(Math.max(0,Math.min(120,Number(e.target.value)||0)))}/></label><div style={{display:'flex',flexWrap:'wrap',gap:4}}>{rulerColors.map(c=><button key={c} type="button" aria-label={c} aria-pressed={c===auraColor} style={{width:22,height:22,background:c,border:c===auraColor?'2px solid white':'1px solid #555'}} onClick={()=>AuraColor(c)}/>)}</div><button type="button" onClick={()=>Radius(0)}>Quitar aura</button></section><small>La X de muerte es manual. Los efectos son indicadores visuales; no modifican las tiradas.</small>{controller.error&&<p role="alert">{controller.error}</p>}<footer><button type="button" disabled={controller.busy} onClick={()=>S([])}>Quitar todos</button><button type="submit" disabled={controller.busy||!controller.ready}>Guardar</button></footer></form></div>}
export function AnnotationDialogs({controller,toggle}:{controller:AnnotationController;toggle?:(m:Marker)=>Promise<boolean>}){if(!controller.dialog||typeof document==='undefined')return null;const d=controller.dialog;if(d.kind==="marker"&&!controller.data.markers.some(m=>m.id===d.marker.id))return null;return createPortal(d.kind==='marker'?<MarkerDialog toggle={toggle} anchor={d.anchor} key={d.marker.id} marker={d.marker} controller={controller}/>:<EffectsDialog key={d.id} id={d.id} name={d.name} controller={controller}/>,document.body);}
