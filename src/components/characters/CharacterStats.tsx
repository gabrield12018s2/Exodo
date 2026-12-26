import {rpc} from '@/lib/market';
import {po} from '@/lib/economy';
import './character-stats.css';

export type Stats=Record<string,{games:number;gold:number|null}>;
export const readStats=(cid:string)=>rpc<Stats>('exodo_character_stats_133',{p_cid:cid});
export function StatsLine({stats,id}:{stats:Stats;id:string}){
 const row=stats[id];
 return <span className="pj-stats">
  <span>{row?.games??'—'} {row?.games===1?'partida':'partidas'}</span>
  <span>Oro <b>{row?.gold==null?'—':po(row.gold)}</b></span>
 </span>
}
