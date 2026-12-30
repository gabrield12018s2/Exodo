import {Settings} from 'lucide-react';

type Point={x:number;y:number};
type Props={
 piece?:Point & {id:string;width?:number|null;height?:number|null};
 position?:Point;
 cell:number;
 zoom:number;
 mapWidth:number;
 dm:boolean;
 open:(id:string,x:number,y:number)=>void;
};

export default function PieceMenuButton({piece,position,cell,zoom,mapWidth,dm,open}:Props){
 if(!piece)return null;
 const {x,y}=position??piece;
 const right=x+(piece.width||cell);
 const left=right+32/zoom>mapWidth && x>=32/zoom ? x-32/zoom : right+6/zoom;
 return <button type="button" aria-label="Abrir menú de ficha" title="Menú de ficha (clic central)"
  data-piece={dm?piece.id:undefined} data-vital-piece={dm?undefined:piece.id}
  style={{position:'absolute',left,top:y+(piece.height||cell)/2,zIndex:90,
   transform:'translateY(-50%) scale('+1/zoom+')',transformOrigin:'left center',
   display:'grid',placeItems:'center',width:26,height:26,minWidth:0,minHeight:0,padding:0,
   borderRadius:'50%',border:'1px solid var(--n-line,#ffffff70)',background:'var(--n-ink,#101012ef)',
   color:'var(--n-light,#fff)',boxShadow:'0 2px 5px #0008',cursor:'pointer',pointerEvents:'auto'}}
  onPointerDown={e=>{if(e.button===0)e.stopPropagation()}}
  onDoubleClick={e=>e.stopPropagation()}
  onClick={e=>{
   e.stopPropagation();
   const rect=e.currentTarget.getBoundingClientRect();
   open(piece.id,rect.right+4,rect.top);
  }}>
  <Settings size={16} aria-hidden/>
 </button>;
}
