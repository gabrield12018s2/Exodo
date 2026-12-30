'use client';
import './tool-rail.css';
import './mobile-board.css';
import {useState,useRef,useEffect, type ReactNode} from 'react';
import {Scaling,ChevronLeft, ChevronRight} from 'lucide-react';

const key = 'exodo.board.sideLabels';
export default function ToolRail({children}:{children:ReactNode}) {
  const [open,setOpen] = useState(()=>{
    if(typeof window==='undefined') return false;
    try {
      const value = window.localStorage.getItem(key);
      if(value!==null) return value==='1';
    } catch {}
    return false;
  });
  const rail=useRef<HTMLElement>(null);
  const [settings,showSettings]=useState(false);
  const [scale,setScale]=useState(0);
  useEffect(()=>{
    try {
      const value=Number(localStorage.getItem('exodo.board.uiScale'));
      if(value>=50&&value<=100)setScale(value);
    } catch {}
  },[]);
  useEffect(()=>{
    const root=rail.current?.closest<HTMLElement>('.xb-full');
    if(scale)root?.style.setProperty('--board-scale',String(scale/100));
    else root?.style.removeProperty('--board-scale');
  },[scale]);
  function change(value:number){
    setScale(value);
    try{localStorage.setItem('exodo.board.uiScale',String(value))}catch{}
  }
  const title = open?'Ocultar nombres':'Mostrar nombres';
  return <nav ref={rail} className="xb-tools" data-version="0.10.27" data-labels={open?'on':'off'} aria-label="Herramientas del tablero">
    <div className="xb-tools-head">
      <button type="button" aria-label={title} title={title} aria-expanded={open} onClick={()=>{
        setOpen(!open);
        try {window.localStorage.setItem(key,open?'0':'1');} catch {}
      }}>
        {open?<ChevronLeft size={17}/>:<ChevronRight size={17}/>}
      </button>
    </div>
    {children}
    <div className="xb-tools-head">
      <button type="button" title="Escala de interfaz" aria-label="Escala de interfaz" aria-expanded={settings} onClick={()=>showSettings(!settings)}><Scaling size={16}/></button>
    </div>
    {settings&&<section className="xb-scale-panel">
      <strong>Escala de interfaz</strong>
      <button onClick={()=>showSettings(false)} aria-label="Cerrar">×</button>
      <label><input type="checkbox" checked={!scale} onChange={()=>change(scale?0:85)}/> Automática</label>
      <label>Manual {scale?scale+'%':''}<input type="range" min={50} max={100} step={5} value={scale||85} onChange={e=>change(Number(e.target.value))}/></label>
    </section>}
  </nav>;
}
