'use client';
import './tool-rail.css';
import {useState, type ReactNode} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';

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
  const title = open?'Ocultar nombres':'Mostrar nombres';
  return <nav className="xb-tools" data-version="0.10.27" data-labels={open?'on':'off'} aria-label="Herramientas del tablero">
    <div className="xb-tools-head">
      <button type="button" aria-label={title} title={title} aria-expanded={open} onClick={()=>{
        setOpen(!open);
        try {window.localStorage.setItem(key,open?'0':'1');} catch {}
      }}>
        {open?<ChevronLeft size={17}/>:<ChevronRight size={17}/>}
      </button>
    </div>
    {children}
  </nav>;
}
