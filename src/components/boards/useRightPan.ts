import {useRef,type PointerEvent} from 'react';
type Point={x:number;y:number};
type Event=PointerEvent<HTMLDivElement>;
const HOLD_MS=200;
const DRAG_PX=5;
type Gesture={page?:string;pointer:number;id?:string|null;pressedAt:number;start:Point;origin:Point;moved:boolean};

export function useRightPan(page:string|undefined,pan:Point,setPan:(p:Point)=>void,menu:(id:string|null|undefined,x:number,y:number)=>void){
 const gesture=useRef<Gesture|null>(null);
 function start(e:Event,id?:string|null){
  e.preventDefault();
  gesture.current={page,pressedAt:e.timeStamp,pointer:e.pointerId,id,start:{x:e.clientX,y:e.clientY},origin:pan,moved:false};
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
  const g=gesture.current;
  if(!g||g.pointer!==e.pointerId)return false;
  if(g.page!==page||!(e.buttons&2))gesture.current=null;
  else apply(e,g);
  return true;
 }
 function end(e:Event,cancel=false){
  const g=gesture.current;
  if(!g||g.pointer!==e.pointerId)return false;
  gesture.current=null;
  if(!cancel&&page===g.page){
   apply(e,g);
   if(g.id&&!g.moved&&e.timeStamp-g.pressedAt<HOLD_MS){
    menu(g.id,g.start.x,g.start.y);
   }
  }
  return true;
 }
 return {start,move,end,isPanning:()=>!!gesture.current};
}
