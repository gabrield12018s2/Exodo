import {useRef,type PointerEvent} from 'react';
type Point={x:number;y:number};
type Event=PointerEvent<HTMLDivElement>;
const HOLD_MS=200;
const DRAG_PX=5;
type Gesture={page?:string;pointer:number;pressedAt:number;start:Point;origin:Point;moved:boolean};

export function useRightPan(page:string|undefined,pan:Point,setPan:(p:Point)=>void,zoom:number,setZoom:(z:number)=>void){
 const gesture=useRef<Gesture|null>(null);
 const fingers=useRef(new Map<number,Point>());
 const touchPage=useRef(page);
 const frame=useRef({pan,zoom});
 function local(e:Event){
  const r=e.currentTarget.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 function touch(e:Event){
  if(touchPage.current!==page)fingers.current.clear();
  if(gesture.current||fingers.current.size>=2)return;
  touchPage.current=page;
  if(!fingers.current.size)frame.current={pan,zoom};
  fingers.current.set(e.pointerId,local(e));
  e.currentTarget.setPointerCapture(e.pointerId);
  e.preventDefault();
 }
 function moveTouch(e:Event){
  const points=fingers.current,prev=points.get(e.pointerId);
  if(!prev)return false;
  if(touchPage.current!==page){points.clear();return true}
  const now=local(e);
  points.set(e.pointerId,now);
  const other=[...points.values()].find(p=>p!==now);
  const old=frame.current;
  const center=(p:Point)=>other?{x:(other.x+p.x)/2,y:(other.y+p.y)/2}:p;
  const a=center(prev),b=center(now);
  const distance=(p:Point)=>other?Math.max(12,Math.hypot(p.x-other.x,p.y-other.y)):1;
  const z=Math.min(4,Math.max(.15,old.zoom*distance(now)/distance(prev)));
  const next={x:b.x-(a.x-old.pan.x)*z/old.zoom,y:b.y-(a.y-old.pan.y)*z/old.zoom};
  frame.current={pan:next,zoom:z};
  if(z!==old.zoom)setZoom(z);
  setPan(next);
  return true;
 }
 function start(e:Event){
  e.preventDefault();
  gesture.current={page,pressedAt:e.timeStamp,pointer:e.pointerId,start:{x:e.clientX,y:e.clientY},origin:pan,moved:false};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function apply(e:Event,g:Gesture){
  const dx=e.clientX-g.start.x,dy=e.clientY-g.start.y;
  if(e.timeStamp-g.pressedAt<HOLD_MS)return;
  if(!g.moved&&Math.hypot(dx,dy)<DRAG_PX)return;
  g.moved=true;
  setPan({x:g.origin.x+dx,y:g.origin.y+dy});
 }
 function move(e:Event){
  if(moveTouch(e))return true;
  const g=gesture.current;
  if(!g||g.pointer!==e.pointerId)return false;
  if(g.page!==page||!(e.buttons&2))gesture.current=null;
  else apply(e,g);
  return true;
 }
 function end(e:Event,cancel=false){
  if(fingers.current.delete(e.pointerId))return true;
  const g=gesture.current;
  if(!g||g.pointer!==e.pointerId)return false;
  gesture.current=null;
  if(!cancel&&page===g.page){
   apply(e,g);
  }
  return true;
 }
 return {start,touch,move,end,isPanning:()=>!!gesture.current||fingers.current.size>0};
}
