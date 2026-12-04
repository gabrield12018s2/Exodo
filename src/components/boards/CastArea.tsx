"use client";
import type {SaveCast} from './BoardHud';
import {areaCells,castOrigin,affectedCreatureIds,type Aim,type CastPage,type SyncedCreature} from './CreatureSync';
export default function CastArea({page,cast,aim,direction,creatures,color,zoom,locked}:{page:CastPage;cast:SaveCast;aim:Aim;direction:number;creatures:Record<string,SyncedCreature>;color:string;zoom:number;locked:boolean}){
 const g=page.grid,feet=page.grid_feet||5,r=cast.size/feet*g,w=Math.max(1,(cast.width||5)/feet)*g,s=castOrigin(page,cast,aim),ux=cast.shape==='Cubo'?1:Math.cos(direction),uy=cast.shape==='Cubo'?0:Math.sin(direction),ex=s.x+r*ux,ey=s.y+r*uy,vx=-uy,vy=ux;
 const half=cast.shape==='Línea'?w/2:r/2;
 const cone=`${s.x},${s.y} ${ex+vx*half},${ey+vy*half} ${ex-vx*half},${ey-vy*half}`;
 const rect=`${s.x+vx*half},${s.y+vy*half} ${ex+vx*half},${ey+vy*half} ${ex-vx*half},${ey-vy*half} ${s.x-vx*half},${s.y-vy*half}`;
 const radial=['Esfera','Cilindro','Emanación'].includes(cast.shape),square=cast.shape==='Cubo',directional=['Cono','Línea'].includes(cast.shape),targets=affectedCreatureIds(page,cast,aim,direction,creatures),stroke=2/zoom;
 const width=page.cols*g,height=page.rows*g;
 // The targeting template must remain above the fog. Creature outlines stay below it,
 // so a player cannot discover hidden creatures by looking at the preview.
 const overlay={position:'absolute' as const,left:0,top:0,width,height,maxWidth:'none',maxHeight:'none',display:'block',pointerEvents:'none' as const,overflow:'hidden'};
 return <><svg className="xb-cast-area" width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{...overlay,zIndex:120}} aria-hidden="true">
 {areaCells(page,cast,aim,direction).map(c=><rect key={`${c.x}:${c.y}`} x={c.x*g} y={c.y*g} width={g} height={g} fill={color} fillOpacity={.34} stroke={color} strokeOpacity={.9} strokeWidth={1/zoom}/>)}
 {radial&&<circle cx={s.x} cy={s.y} r={r} fill="none" stroke={color} strokeWidth={stroke}/>}
 {square&&<rect x={s.x-r/2} y={s.y-r/2} width={r} height={r} fill="none" stroke={color} strokeWidth={stroke}/>}
 {directional&&<polygon points={cast.shape==='Cono'?cone:rect} fill="none" stroke={color} strokeWidth={stroke}/>}
 {square&&<><circle cx={s.x} cy={s.y} r={3/zoom} fill={color}/><text x={s.x+r/2+8/zoom} y={s.y-8/zoom} fontSize={14/zoom} fill={color} stroke="#111" paintOrder="stroke" strokeWidth={3/zoom}>{cast.size} pies</text></>}
 {(radial||directional)&&<><line x1={s.x} y1={s.y} x2={ex} y2={ey} stroke={color} strokeWidth={stroke} strokeDasharray={`${6/zoom} ${4/zoom}`}/><circle cx={s.x} cy={s.y} r={3/zoom} fill={color}/><text x={ex+8/zoom} y={ey-8/zoom} fontSize={14/zoom} fill={color} stroke="#111" paintOrder="stroke" strokeWidth={3/zoom}>{cast.size} pies{directional&&!locked?' · Fijar origen':''}</text></>}
 </svg><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{...overlay,zIndex:8}} aria-hidden="true">
 {page.pieces.filter(p=>p.layer==='tokens'&&p.board_character_id&&targets.has(p.board_character_id)).map((p,i)=><rect key={`target-${i}`} x={p.x} y={p.y} width={p.width||g} height={p.height||g} rx={3} fill="none" stroke="white" strokeWidth={stroke}/>)}
 </svg></>;
}
