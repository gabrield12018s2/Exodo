const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const damageNames=['Cortante','Contundente','Perforante','Ácido','Frío','Fuego','Fuerza','Necrótico','Psíquico','Radiante','Relámpago','Trueno','Veneno'];
const damageEN='slashing bludgeoning piercing acid cold fire force necrotic psychic radiant lightning thunder poison'.split(' ');
const damageIndex=(word:string)=>damageNames.findIndex((d,i)=>norm(d)===norm(word)||damageEN[i]===norm(word));
const abilities=[['str','fue'],['dex','des'],['con'],['int'],['wis','sab'],['cha','car']];
export function importStatBlock(source:string){
 if(source.length>30000)throw Error('Pega una sola criatura de hasta 30.000 caracteres.');
 const lines=source.replace(/[−–]/g,'-').split(/\r?\n/).map(s=>s.replace(/^\s*(?:>\s*)+/,'').trim()).filter(s=>s&&!/^[_-]{3,}$/.test(s));
 const clean=lines.map(s=>s.replace(/^[-•]\s+/,'').replace(/^#+\s*/,'').replace(/[*_`]/g,'').trim());
 const name=clean[0];
 if(!name||name.length>100||lines.filter(s=>/^##\s/.test(s)).length>1)throw Error('Pega un bloque con el nombre de una sola criatura.');
 const field=(keys:string)=>{
  const prefix=new RegExp('^(?:'+keys+')(?:\\s*:\\s*|\\s+|$)','i');
  const row=clean.find(s=>prefix.test(norm(s)));
  return row?.slice(norm(row).match(prefix)?.[0].length??0).trim()??'';
 };
 const number=(keys:string,label:string,min:number,max:number)=>{
  const value=field(keys).match(/^\d+/)?.[0];
  if(!value||+value<min||+value>max)throw Error('Revisa el campo '+label+' del bloque.');
  return +value;
 };
 const ac=number('armor class|clase de armadura|ca|ac','CA',0,999);
 const hp=number('hit points|puntos de golpe|pg|hp','PG',1,999999);
 const speed=number('speed|velocidad','Velocidad',0,999);
 const table=clean.find(s=>s.includes('|')&&(s.match(/\d+\s*\(\s*[+-]?\s*\d+\s*\)/g)||[]).length===6);
 const cells=table?.split('|').map(x=>x.trim()).filter(Boolean)??[];
 const values=cells.map(x=>x.match(/^(\d+)\s*\(\s*([+-]?\s*\d+)\s*\)$/));
 if(values.length!==6||values.some(x=>!x||+x[1]<1||+x[1]>30))throw Error('Falta la fila con las seis características y sus modificadores, por ejemplo 15 (+2).');
 const scores=values.map(x=>Number(x![1]));
 const modifiers=values.map(x=>Number(x![2].replace(/\s/g,'')));
 const saves=[...modifiers];
 const saveText=field('saving throws|tiradas de salvacion|salvaciones');
 for(const hit of norm(saveText).matchAll(/\b(str|fue|des|dex|con|int|wis|sab|cha|car)\s*([+-]?\s*\d+)/g)){
  saves[abilities.findIndex(a=>a.includes(hit[1]))]=Number(hit[2].replace(/\s/g,''));
 }
 const cr=field('challenge|desafio|valor de desafio|cr|vd').match(/^\d+(?:\/\d+)?/)?.[0]??'';
 const identity=clean[1]?.split(',')[0]??'';
 const sizes:Record<string,number>={tiny:.5,diminuto:.5,diminuta:.5,small:1,pequeno:1,pequena:1,medium:1,mediano:1,mediana:1,large:2,grande:2,huge:3,enorme:3,gargantuan:4,gargantuesco:4,gargantuesca:4};
 const sizeWords=norm(identity).split(/\s+/).filter(w=>Object.hasOwn(sizes,w));
 const size=sizes[sizeWords[0]]??1;
 const type=identity.split(/\s+/).filter(w=>!Object.hasOwn(sizes,norm(w))&&!['or','o'].includes(norm(w))).join(' ');
 const defense=(keys:string)=>Array.from(new Set(field(keys).split(';')[0].split(',').map(w=>damageIndex(w.trim())).filter(i=>i>=0).map(i=>norm(damageNames[i]))));
 const actions:{id:string;name:string;attack:string;damage:string;description:string}[]=[];
 const notes:string[]=[];
 let section=false;
 for(let i=1;i<lines.length;i++){
  if(lines[i].includes('|'))continue;
  if(/^###\s/.test(lines[i])||/^(actions|acciones|reactions|reacciones)$/i.test(clean[i]))section=true;
  if(!section||!/^\*{2,3}/.test(lines[i])){notes.push(clean[i]);continue}
  const title=lines[i].match(/^\*{2,3}([^*]+)\*{2,3}\s*(.*)$/);
  if(!title){notes.push(clean[i]);continue}
  const label=title[1].trim().replace(/[.:]$/,'');
  let description=title[2].replace(/[*_]/g,'');
  while(i+1<lines.length&&!/^(?:###|\*\*)/.test(lines[i+1]))description+=' '+clean[++i];
  const attack=norm(description).match(/(?:attack(?: roll)?|ataque[^:]{0,70})\s*:\s*([+-]\s*\d{1,4})/)?.[1].replace(/\s/g,'')??'';
  if(!attack){notes.push(label+'. '+description);continue}
  const hit=description.split(/(?:Hit|Impacto|Acierto)\s*:/i)[1]??'';
  const parts:string[]=[];
  let count=0;
  for(const m of hit.matchAll(/\((\d{1,2}d\d{1,3})\s*([+-]\s*\d{1,4})?\)\s*(?:de\s+daño\s+)?([a-záéíóúñ]+)/gi)){
   const [n,sides]=m[1].toLowerCase().split('d').map(Number);
   if(!n||sides<2||sides>100||count+n>50)continue;
   count+=n;
   const tag=damageNames[damageIndex(m[3])];
   parts.push(m[1].toLowerCase()+(tag?'('+norm(tag)+')':'')+(m[2]??'').replace(/\s/g,''));
   if(!/^\s*(?:plus|más|mas|\+)/i.test(hit.slice(m.index!+m[0].length).replace(/^\s*(damage|de daño)/i,'')))break;
  }
  actions.push({id:crypto.randomUUID(),name:label,attack,damage:parts.join('+'),description});
 }
 return {name,type,cr,size,hp,ac,speed,scores,modifiers,saves,actions,notes:notes.join('\n'),
  resistances:defense('damage resistances|resistances|resistencias al dano|resistencias'),
  immunities:defense('damage immunities|immunities|inmunidades al dano|inmunidades'),
  vulnerabilities:defense('damage vulnerabilities|vulnerabilities|vulnerabilidades al dano|vulnerabilidades')};
}
