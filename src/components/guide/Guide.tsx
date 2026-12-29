'use client';
import {useState} from 'react';
import {BookOpen,Check,Search} from 'lucide-react';
import type {CommunityRole} from '@/lib/communities';
import {allowed,bookNames,catalog,useRestrictions,type Restrictions} from '@/lib/contentRestrictions';
import {abilities,backgrounds,classes,magic,newLevel} from '@/lib/dnd2024';
import {featureCatalog,spellCatalog} from '@/lib/dndCatalog';
import {classReference,spellReference} from '@/lib/dndFullReference';
import {featureNameES} from '@/lib/featureNamesES';
import {subclassCatalog} from '@/lib/dndSubclasses';
import {speciesDetails} from '@/lib/speciesDetails';
import {importedFeats} from '@/lib/featBooks';
import {rules,isWowInvocation,label,limit} from '@/lib/invocations';
import {progressionLimits} from '@/lib/spellProgression';
import ClassIcon from '../characters/ClassIcon';
import ReferenceText from '../characters/ReferenceText';
import './guidebook.css';

const tabs=['Clases','Razas','Trasfondos','Dotes','Conjuros','Invocaciones','Libros'] as const;
type Tab=typeof tabs[number];
type Entry={name:string;book?:string;meta?:string;text:string;level?:number;tags?:string[]};
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const source=(s:string)=>bookNames[s]||s;
const classKeys=Object.keys(classes).sort((a,b)=>classes[a].name.localeCompare(classes[b].name,'es'));
const featTypes:Record<string,string>={general:'Dote general',origin:'Dote de origen',fighting:'Estilo de combate',style:'Estilo de combate',epic:'Don épico'};
function entries(tab:Tab,r:Restrictions):Entry[]{
 switch(tab){
 case 'Razas':return catalog.races.filter(x=>allowed(r,'races',x.id,x.book)).map(x=>({name:x.name,book:x.book,text:speciesDetails[x.id]}));
 case 'Trasfondos':return Object.entries(backgrounds).map(([name,b])=>({name,meta:b.skills.join(' · '),text:['**Características** '+b.stats.map(i=>abilities[i]).join(', '),'**Competencias** '+b.skills.join(', '),'**Dote de origen** '+b.feat].join('\n\n')}));
 case 'Dotes':return Object.values(importedFeats).filter(f=>allowed(r,'books',f.book)).map(f=>({name:f.label||f.name,book:f.book,meta:[featTypes[f.category],f.prerequisiteES||f.prerequisite].filter(Boolean).join(' · '),text:f.body,tags:[f.name,featTypes[f.category]]}));
 case 'Conjuros':return spellCatalog.filter(x=>allowed(r,'spells',x.name,x.source)).map(x=>({name:x.name,level:x.level,book:x.source,tags:x.classes,meta:[x.level?'Nivel '+x.level:'Truco',...x.classes.map(k=>classes[k]?.name||k)].join(' · '),text:spellReference[x.name]}));
 case 'Invocaciones':return rules.filter(([id])=>!isWowInvocation(id)||allowed(r,'books','WoW')).map(([id,name,n,text,req])=>({name,book:isWowInvocation(id)?'WoW':undefined,level:n,meta:'Brujo · Nivel '+n+(req?' · Requiere '+label(req):''),text}));
 case 'Libros':return catalog.books.filter(b=>allowed(r,'books',b.id)).map(b=>({name:source(b.id),meta:b.id,text:''}));
 default:return [];
 }
}
function Index({tab,r}:{tab:Tab;r:Restrictions}){
 const [q,Q]=useState(''),[book,B]=useState(''),[level,L]=useState(''),[key,K]=useState(''),[count,C]=useState(36);
 const list=entries(tab,r);
 const books=[...new Set(list.map(v=>v.book).filter((s):s is string=>!!s))].sort();
 const levels=[...new Set(list.flatMap(x=>x.level===undefined?[]:[x.level]))].sort((a,b)=>a-b);
 const shown=list.filter(x=>(!book||book===x.book)&&(!level||level===String(x.level))&&(!key||x.tags?.includes(key))&&norm([x.name,x.meta,x.book&&source(x.book),...(x.tags??[])].join(' ')).includes(norm(q))).sort((a,b)=>a.name.localeCompare(b.name,'es'));
 return <>
 <div className="gd-filters" onChange={()=>C(36)}>
 <label><Search size={16}/><input type="search" value={q} onChange={e=>Q(e.target.value)} placeholder={'Buscar en '+tab.toLowerCase()} aria-label={'Buscar en '+tab}/></label>
 {!!books.length&&<select aria-label="Libro" value={book} onChange={e=>B(e.target.value)}><option value="">Todos los libros</option>{books.map(b=><option key={b} value={b}>{source(b)}</option>)}</select>}
 {tab==='Dotes'&&<select aria-label="Tipo de dote" value={key} onChange={e=>K(e.target.value)}><option value="">Todos los tipos</option>{[...new Set(Object.values(featTypes))].map(t=><option key={t}>{t}</option>)}</select>}
 {tab==='Conjuros'&&<select aria-label="Clase" value={key} onChange={e=>K(e.target.value)}><option value="">Todas las clases</option>{classKeys.map(k=><option key={k} value={k}>{classes[k].name}</option>)}</select>}
 {!!levels.length&&<select aria-label="Nivel" value={level} onChange={e=>L(e.target.value)}><option value="">Todos los niveles</option>{levels.map(n=><option key={n} value={n}>{n?'Nivel '+n:'Trucos'}</option>)}</select>}
 </div>
 <p aria-live="polite">{shown.length?shown.length+' resultados':'No hay opciones permitidas que coincidan con estos filtros.'}</p>
 <div className="gd-index">{shown.slice(0,count).map((x,i)=>{
 const title=<><b>{x.name}</b><small>{[x.book&&source(x.book),x.meta].filter(Boolean).join(' · ')}</small></>;
 return x.text?<details key={x.name+':'+i}><summary>{title}</summary><ReferenceText text={x.text}/></details>:<div key={x.name+':'+i}>{title}</div>
 })}</div>
 {shown.length>count&&<button onClick={()=>C(count+36)}>Ver más</button>}
 </>
}
function options(k:string,r:Restrictions){
 return catalog.subclasses.filter(x=>x.id.startsWith(k+':')&&allowed(r,'subclasses',x.id,x.book)).map(x=>({name:x.id.slice(k.length+1),book:x.book})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
function Trait({name,text}:{name:string;text?:string}){
 return text?<details><summary>{name}</summary><ReferenceText text={text}/></details>:<div>{name}</div>
}
function Progression({id,r}:{id:string;r:Restrictions}){
 const [picked,set]=useState<string[]>([]);
 const cl=classes[id],subs=options(id,r);
 const selected=picked.filter(name=>subs.some(s=>s.name===name));
 const levels=Array.from({length:20},()=>newLevel(id));
 return <>
 <div className="gd-title"><h3>{cl.name}</h3><span>PG · d{cl.die}</span><span>Salvaciones · {cl.saves.map(n=>abilities[n]).join(' y ')}</span></div>
 <div className="gd-title"><b>Subclases permitidas · {subs.length}</b>{!!selected.length&&<button onClick={()=>set([])}>Limpiar selección</button>}</div>
 {subs.length>0&&<p>Elige una o varias para comparar sus rasgos por nivel. Pulsa un rasgo para leerlo.</p>}
 <div className="gd-picks">{subs.map(({name,book})=>{
 const active=selected.includes(name);
 return <button key={name} title={source(book)} aria-pressed={active} onClick={()=>set(active?selected.filter(n=>n!==name):[...selected,name])}>{active&&<Check size={14}/>}{name}<small>{book}</small></button>
 })}</div>
 <div className="gd-scroll" tabIndex={0} aria-label="Progresión de nivel 1 a 20">
 <table style={{minWidth:350+selected.length*220}}>
 <thead><tr><th>Nivel</th><th>{cl.name}</th>{selected.map(n=><th key={n}>{n}</th>)}</tr></thead>
 <tbody>{levels.map((_,i)=>{
 const n=i+1,base=(featureCatalog[id]?.[String(n)]??[]).filter(t=>!/subclass|subclase/i.test(t));
 const cap=progressionLimits(id,n,levels),sp=magic(levels.slice(0,n));
 return <tr key={n}><th scope="row">{n}</th><td>
 {base.map(t=><Trait key={t} name={featureNameES[t]||t} text={classReference[id]?.[String(n)]?.[t]}/>)}
 {n===3&&!selected.length&&<strong>Subclase: sin elegir</strong>}
 {cap&&<small>{cap.tricks?'Trucos '+cap.tricks+' · ':''}Conjuros {cap.spells}</small>}
 {sp.pact?<small>Pacto · {sp.pact.count} espacios de nivel {sp.pact.level}</small>:sp.slots.length>0&&<small>Espacios por nivel · {sp.slots.join(' / ')}</small>}
 {id==='warlock'&&<small>Invocaciones · {limit(n)}</small>}
 {!base.length&&!cap&&n!==3&&'—'}
 </td>{selected.map(name=>{
 const sub=subclassCatalog[id]?.[name],features=sub?.features.filter(f=>f.level===n)??[];
 return <td key={name}>{features.length?features.map((f,j)=><Trait key={j} name={f.title} text={f.body}/>):n===3?<Trait name={name} text={sub?.body}/>: '—'}</td>
 })}</tr>
 })}</tbody></table></div>
 </>
}
function Classes({r}:{r:Restrictions}){
 const [id,set]=useState('fighter');
 return <><div className="gd-picks gd-classes">{classKeys.map(k=><button key={k} aria-pressed={id===k} onClick={()=>set(k)}><ClassIcon classKey={k}/>{classes[k].name}</button>)}</div>
 <Progression key={id} id={id} r={r}/></>
}
export default function Guide({communityId}:{communityId:string;role:CommunityRole}){
 const {ready,value,error}=useRestrictions(communityId);
 const [tab,T]=useState<Tab>('Clases');
 return <section className="module gd-guide">
 <header><BookOpen size={24}/><h2>Guía de la comunidad</h2></header>
 <nav aria-label="Contenido permitido">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>T(t)}>{t}</button>)}</nav>
 <div className="gd-paper">{!ready?<p role="status">{error||'Cargando contenido permitido…'}</p>:tab==='Clases'?<Classes r={value}/>:<Index tab={tab} key={tab} r={value}/>}</div>
 </section>
}
