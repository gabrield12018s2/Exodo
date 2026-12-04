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
 if(!alive)return;const next=Object.fromEntries(data.map(r=>[r.id,r]));for(const r of data.filter(r=>dm||r.info.playerControl===true)){localStorage.setItem(infoKey(r.id),JSON.stringify(r.info));localStorage.setItem(vitKey(r.id),JSON.stringify(r.vitals));localStorage.setItem(actionsKey(r.id),JSON.stringify(r.actions));}R(old=>sameData(old,next));Ready(true);E('');}catch(e){if(alive)E(e instanceof Error?e.message:String(e))}finally{busy=false}}
 void load();const timer=pollVisible(()=>load(),5000);window.addEventListener('exodo-creature-sync',load);return()=>{alive=false;timer();window.removeEventListener('exodo-creature-sync',load)};
 },[db,boardId,sessionId,rosterKey,dm]);return {rows,syncError,ready};
}
export type Aim={x:number;y:number};
export type CastPage={id:string;grid:number;grid_feet:number;cols:number;rows:number;pieces:{board_character_id?:string;layer:string;x:number;y:number;width?:number;height?:number}[]};
export function areaCells(page:CastPage|undefined|null,cast:SaveCast|null,q:Aim,direction:number){if(!page||!cast)return [];const g=page.grid||50,feet=page.grid_feet||5,source=page.pieces.find(p=>p.board_character_id===cast.caster&&p.layer==='tokens');const cx=cast.shape==='Emanación'&&source?(source.x+(source.width||g)/2)/g:Math.round(q.x/g),cy=cast.shape==='Emanación'&&source?(source.y+(source.height||g)/2)/g:Math.round(q.y/g),n=cast.size/feet,w=5/feet;const cells:Aim[]=[];if(cast.shape==='Individual')return [{x:Math.floor(q.x/g),y:Math.floor(q.y/g)}].filter(c=>c.x>=0&&c.y>=0&&c.x<page.cols&&c.y<page.rows);const reach=Math.ceil(n+w+2);for(let y=Math.max(0,Math.floor(cy-reach));y<Math.min(page.rows,cy+reach);y++)for(let x=Math.max(0,Math.floor(cx-reach));x<Math.min(page.cols,cx+reach);x++){const dx=x+.5-cx,dy=y+.5-cy,u=dx*Math.cos(direction)+dy*Math.sin(direction),v=-dx*Math.sin(direction)+dy*Math.cos(direction);if(cast.shape==='Cubo'?dx>=0&&dy>=0&&dx<n&&dy<n:cast.shape==='Cono'?u>=0&&u<=n&&Math.abs(v)<=u/2:cast.shape==='Línea'?u>=0&&u<=n&&Math.abs(v)<=w/2:Math.hypot(dx,dy)<=n)cells.push({x,y});}return cells;}
export async function resolveCast(db:DB,id:string,page:CastPage,sessionId:string|undefined,cast:SaveCast,q:Aim,direction:number){const {data,error}=await db.rpc('exodo_resolve_save_cast',{cast_id:id,page_id_arg:page.id,session_arg:sessionId||null,spec:cast,px:q.x,py:q.y,direction_arg:direction});if(error)throw Error(error.message);window.dispatchEvent(new Event('exodo-creature-sync'));return data as RollEntry;}

export function affectedCreatureIds(page:CastPage|undefined|null,cast:SaveCast|null,aim:Aim|null,direction:number,creatures:Record<string,SyncedCreature>){if(!page||!cast||!aim)return new Set<string>();const cells=areaCells(page,cast,aim,direction),g=page.grid;const hits=page.pieces.filter(p=>p.layer==='tokens'&&p.board_character_id&&(!creatures[p.board_character_id]||creatures[p.board_character_id].info.templateId)&&cells.some(c=>p.x<(c.x+1)*g&&p.x+(p.width||g)>c.x*g&&p.y<(c.y+1)*g&&p.y+(p.height||g)>c.y*g));return new Set((cast.shape==='Individual'?hits.slice(-1):hits).map(p=>p.board_character_id!));}
