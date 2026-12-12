'use client';
import {pollVisible,sameData} from './boardPerformance';
import {useEffect,useState} from 'react';
import {createClient} from '@/lib/supabase/client';
import type {BoardCharacter,SaveCast} from './BoardHud';
import type {Vital} from './BoardVitals';
import type {RollEntry} from './RollChat';
export const defenseTypes=['Cortante','Contundente','Perforante','Ácido','Frío','Fuego','Fuerza','Necrótico','Psíquico','Radiante','Relámpago','Trueno','Veneno'];
export const damageKey=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const infoKey=(id:string)=>`exodo:creature:v1:${id}`;
export const vitKey=(id:string)=>`exodo:board-vitals:v1:${id}`;
export const actionsKey=(id:string)=>`exodo:quick-rolls:v1:${id}`;
export function readLocal(key:string){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}}
type DB=ReturnType<typeof createClient>;
export type SyncedCreature={id:string;info:Record<string,unknown>;actions:unknown[];vitals:Vital};
export async function registerCreature(db:DB,id:string,meta:unknown,actions:unknown,vit:unknown){const {error}=await db.rpc('exodo_creature_register',{c:id,meta,actions_data:actions,vit});if(error)throw Error(error.message)}
export function useCreatureSync(db:DB,boardId:string|undefined,sessionId:string|undefined,roster:BoardCharacter[],dm:boolean){
 const [rows,R]=useState<Record<string,SyncedCreature>>({}),[syncError,E]=useState(''),[ready,Ready]=useState(false);
 const rosterKey=roster.map(r=>r.id).sort().join(',');
 useEffect(()=>{R({});Ready(false);E('');if(!boardId&&!sessionId)return;let alive=true,busy=false;
 async function load(){if(busy)return;busy=true;try{const fetchRows=async()=>{const {data,error}=await db.rpc('exodo_creatures_snapshot',{bid:boardId||null,sid:dm?null:sessionId||null});if(error)throw Error(error.message);return (data||[]) as SyncedCreature[]};let data=await fetchRows();if(!alive)return;
 if(dm){let migrated=false;const ids=new Set(data.map(r=>r.id));for(const c of roster){if(ids.has(c.id)||c.character_id)continue;const meta=readLocal(infoKey(c.id));if(!meta)continue;const vit=readLocal(vitKey(c.id))||{hp:meta.baseHp||30,max:meta.baseHp||30,temp:0,ac:meta.baseAc||13};await registerCreature(db,c.id,meta,readLocal(actionsKey(c.id))||[],vit);migrated=true;if(!alive)return;}if(migrated)data=await fetchRows();}
 if(!alive)return;const next=Object.fromEntries(data.map(r=>[r.id,r]));let actionsChanged=false;for(const r of data.filter(r=>dm||(r.info.playerControl===true&&roster.some(c=>c.id===r.id&&!!c.pet_id)))){for(const [key,value] of [[infoKey(r.id),JSON.stringify(r.info)],[vitKey(r.id),JSON.stringify(r.vitals)],[actionsKey(r.id),JSON.stringify(r.actions)]] as const){if(localStorage.getItem(key)===value)continue;localStorage.setItem(key,value);if(key===actionsKey(r.id))actionsChanged=true;}}if(actionsChanged)window.dispatchEvent(new Event('exodo-actions'));R(old=>sameData(old,next));Ready(true);E('');}catch(e){if(alive)E(e instanceof Error?e.message:String(e))}finally{busy=false}}
 void load();const timer=pollVisible(()=>load(),5000);window.addEventListener('exodo-creature-sync',load);return()=>{alive=false;timer();window.removeEventListener('exodo-creature-sync',load)};
 },[db,boardId,sessionId,rosterKey,dm]);return {rows,syncError,ready};
}
export type Aim={x:number;y:number};
export type CastPage={id:string;grid:number;grid_feet:number;cols:number;rows:number;pieces:{board_character_id?:string;layer:string;x:number;y:number;width?:number;height?:number}[]};
export const directionalCast=(cast:SaveCast|null)=>!!cast&&['Cono','Línea'].includes(cast.shape);
export function castOrigin(page:CastPage,cast:SaveCast,q:Aim):Aim{
 const g=page.grid||50;
 const source=page.pieces.find(p=>p.board_character_id===cast.caster&&p.layer==='tokens');
 if(cast.shape==='Emanación'&&source)return {x:source.x+(source.width||g)/2,y:source.y+(source.height||g)/2};
 if(cast.shape==='Cubo'){const half=cast.size/(page.grid_feet||5)/2;return {x:(Math.floor(q.x/g-half+.5)+half)*g,y:(Math.floor(q.y/g-half+.5)+half)*g};}
 const x=(Math.floor(q.x/g)+.5)*g,y=(Math.floor(q.y/g)+.5)*g;
 if(!directionalCast(cast))return {x,y};
 const dx=q.x-x,dy=q.y-y;
 return Math.abs(dx)>=Math.abs(dy)?{x:x+(dx<0?-1:1)*g/2,y}:{x,y:y+(dy<0?-1:1)*g/2};
}
export function castAngle(page:CastPage,cast:SaveCast,origin:Aim,pointer:Aim,fallback=0){
 const s=castOrigin(page,cast,origin),dx=pointer.x-s.x,dy=pointer.y-s.y;
 return Math.hypot(dx,dy)<1?fallback:Math.atan2(dy,dx);
}
// Positive-area intersection (SAT). Mere contact along a grid edge is not overlap.
export function polygonCellHit(x:number,y:number,sx:number,sy:number,n:number,w:number,direction:number,cone:boolean){
 const c=Math.cos(direction),s=Math.sin(direction),half=w/2,eps=1e-8;
 const pts=(cone?[[0,0],[n,half],[n,-half]]:[[0,half],[n,half],[n,-half],[0,-half]]).map(([u,v])=>[sx+u*c-v*s,sy+u*s+v*c]);
 const axes=[[1,0],[0,1],...pts.map((a,i)=>{const z=pts[(i+1)%pts.length];return [a[1]-z[1],z[0]-a[0]]})];
 return axes.every(([a,b])=>{const len=Math.hypot(a,b);if(len<eps)return true;a/=len;b/=len;const values=pts.map(([px,py])=>a*px+b*py),mid=a*(x+.5)+b*(y+.5),r=(Math.abs(a)+Math.abs(b))/2;return Math.min(...values)<mid+r-eps&&Math.max(...values)>mid-r+eps});
}
export function areaCells(page:CastPage|undefined|null,cast:SaveCast|null,q:Aim,direction:number){
 if(!page||!cast)return [];
 const g=page.grid||50,feet=page.grid_feet||5,s=castOrigin(page,cast,q),sx=s.x/g,sy=s.y/g;
 const n=cast.size/feet,w=Math.max(1,(cast.width||5)/feet),dirX=Math.cos(direction),dirY=Math.sin(direction),eps=1e-8;
 const reach=Math.ceil(n+Math.max(n,w)/2+2),cells:Aim[]=[];
 if(cast.shape==='Individual')return [{x:Math.floor(q.x/g),y:Math.floor(q.y/g)}].filter(c=>c.x>=0&&c.y>=0&&c.x<page.cols&&c.y<page.rows);
 for(let y=Math.max(0,Math.floor(sy-reach));y<Math.min(page.rows,Math.ceil(sy+reach));y++)for(let x=Math.max(0,Math.floor(sx-reach));x<Math.min(page.cols,Math.ceil(sx+reach));x++){
  const dx=x+.5-sx,dy=y+.5-sy,u=dx*dirX+dy*dirY,v=-dx*dirY+dy*dirX;
  const hit=cast.shape==='Cubo'?Math.abs(dx)<n/2+.5-eps&&Math.abs(dy)<n/2+.5-eps:cast.shape==='Cono'||cast.shape==='Línea'?polygonCellHit(x,y,sx,sy,n,cast.shape==='Línea'?w:n,direction,cast.shape==='Cono'):Math.hypot(Math.max(0,Math.abs(dx)-.5),Math.max(0,Math.abs(dy)-.5))<n-eps;
  if(hit)cells.push({x,y});
 }
 return cells;
}
export async function resolveCast(db:DB,id:string,page:CastPage,sessionId:string|undefined,cast:SaveCast,q:Aim,direction:number){const {data,error}=await db.rpc('exodo_resolve_save_cast',{cast_id:id,page_id_arg:page.id,session_arg:sessionId||null,spec:{...cast,areaVersion:5},px:q.x,py:q.y,direction_arg:direction});if(error)throw Error(error.message);window.dispatchEvent(new Event('exodo-creature-sync'));return data as RollEntry;}

export function affectedCreatureIds(page:CastPage|undefined|null,cast:SaveCast|null,aim:Aim|null,direction:number,creatures:Record<string,SyncedCreature>){
 if(!page||!cast||!aim)return new Set<string>();
 const cells=areaCells(page,cast,aim,direction),g=page.grid;
 const hits=page.pieces.filter(p=>p.layer==='tokens'&&p.board_character_id&&!!creatures[p.board_character_id]&&(!!creatures[p.board_character_id].info.templateId||!!creatures[p.board_character_id].info.petId||!Object.keys(creatures[p.board_character_id].info).some(k=>k!=='showVitals'))&&cells.some(c=>p.x<(c.x+1)*g&&p.x+(p.width||g)>c.x*g&&p.y<(c.y+1)*g&&p.y+(p.height||g)>c.y*g));
 return new Set((cast.shape==='Individual'?hits.slice(-1):hits).map(p=>p.board_character_id!));
}
