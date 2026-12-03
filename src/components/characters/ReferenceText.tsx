import {Fragment,type ReactNode} from 'react';

// Display the supplied reference in readable blocks, without HTML injection or truncation.
function inline(text:string):ReactNode[]{
 return text.split(/(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^\n)]+\))/g).map((s,i)=>{
  if(s.startsWith('***')&&s.endsWith('***')&&s.length>6)return <strong key={i}>{s.slice(3,-3)}</strong>;
  if(s.startsWith('**')&&s.endsWith('**')&&s.length>4)return <strong key={i}>{s.slice(2,-2)}</strong>;
  if(s.startsWith('*')&&s.endsWith('*')&&s.length>2)return <em key={i}>{s.slice(1,-1)}</em>;
  const link=s.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if(link)return <span key={i}>{/^(?:https?:\/\/|[^ ]+\.html)/.test(link[1])?link[2]:link[1]}</span>;
  return <Fragment key={i}>{s}</Fragment>;
 });
}
const tableLine=(s:string)=>s.includes('\t')||(/^\s*\|/.test(s)&&/\|\s*$/.test(s));
const cells=(s:string)=>s.includes('\t')?s.split('\t').map(v=>v.trim()):s.trim().slice(1,-1).split('|').map(v=>v.trim());
export default function ReferenceText({text}:{text:string}){
 const lines=text.split(/\r?\n/), blocks:ReactNode[]=[];
 for(let i=0;i<lines.length;i++){
  const raw=lines[i],line=raw.trim();if(!line)continue;
  if(tableLine(raw)){
   const start=i;const rows=[cells(raw)];while(i+1<lines.length&&tableLine(lines[i+1]))rows.push(cells(lines[++i]));
   const data=rows.filter(r=>!r.every(v=>/^:?-{2,}:?$/.test(v)));
   if(data.length)blocks.push(<div key={start} className="cr-detail-table"><table><thead><tr>{data[0].map((v,j)=><th key={j}>{inline(v)}</th>)}</tr></thead><tbody>{data.slice(1).map((r,j)=><tr key={j}>{r.map((v,k)=><td key={k}>{inline(v)}</td>)}</tr>)}</tbody></table></div>);
   continue;
  }
  if(/^[-_]{3,}$/.test(line)){blocks.push(<hr key={i}/>);continue;}
  if(/^#{1,6}\s/.test(line)){blocks.push(<h4 key={i}>{inline(line.replace(/^#+\s+/,''))}</h4>);continue;}
  if(/^!\[/.test(line)){const alt=line.match(/^!\[([^\]]*)\]/)?.[1];if(alt)blocks.push(<p key={i} className="cr-detail-caption">{inline(alt)}</p>);continue;}
  if(/^[-+]\s/.test(line)){blocks.push(<p key={i} className="cr-detail-bullet">• {inline(line.slice(2))}</p>);continue;}
  if(line.startsWith('>')){blocks.push(<p key={i} className="cr-detail-quote">{inline(line.replace(/^>\s*/,''))}</p>);continue;}
  blocks.push(<p key={i}>{inline(raw)}</p>);
 }
 return <div className="cr-reference-text">{blocks}</div>;
}
