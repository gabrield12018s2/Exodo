import {rpc} from './market';
export type GoldState={enabled:boolean;balances:Record<string,number>;history:{entry:number;pj:string;amount:number;after_balance:number;created_at:string;reason:string}[]};
export const readGold=(cid:string)=>rpc<GoldState>('exodo_gold_state_129',{p_cid:cid});
export function moveGold(cid:string,request:string,kind:string,source:string|null,targets:string[],amount:number,reason:string){
 return rpc('exodo_gold_move_129',{p_cid:cid,p_request:request,p_kind:kind,p_source:source,p_targets:targets,p_amount:amount,p_reason:reason});
}
