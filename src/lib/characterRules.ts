import {createClient} from "@/lib/supabase/client";
export const defaults = {"creation_cost":0,"rework_cost":150,"ability_methods": ["points", "standard"], "point_budget": 27, "ability_min": 8, "ability_max": 15, "standard_array": [15, 14, 13, 12, 10, 8], "point_costs": [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 19], "bonuses": ["2+1", "1+1+1"], "bonus_scope": "background", "origin_feat": "background", "extra_feats": 0, "hp_first": "max", "hp_methods": ["average", "roll"], "min_level": 1, "max_level": 20, "multiclass": true, "multiclass_requirements": true, "feat_requirements": true, "manual_overrides": false, "homebrew": false, "dm_approval": false, "level_approval": false, "edit_previous": true};
export type Rules = typeof defaults;
export async function loadRules(id:string,strict=false):Promise<Rules>{
 const {data,error}=await createClient().from("character_rules").select("*").eq("community_id",id).single();
 if(error)throw error;
 const {community_id,...rules}=data;
 if(strict&&(!Number.isInteger(rules.creation_cost)||!Number.isInteger(rules.rework_cost)))throw new Error('Faltan los campos de costos. Ejecuta 01-guardar-costos.sql en Supabase.');
 return {...defaults,...rules} as Rules;
}
export async function saveRules(id:string,rules:Rules,onlyCosts=false,initial?:Rules){
 const db=createClient();
 const {creation_cost,rework_cost,...other}=rules;
 if(![creation_cost,rework_cost].every(n=>Number.isInteger(n)&&n>=0&&n<=2147483647))throw new Error('Ingresa dos cantidades enteras desde 0 PO.');
 const changes=Object.fromEntries(Object.entries(other).filter(([k,v])=>!initial||JSON.stringify(initial[k as keyof Rules])!==JSON.stringify(v)));
 if(!onlyCosts&&Object.keys(changes).length){
   const {error}=await db.from('character_rules').update(changes).eq('community_id',id).select('community_id').single();
   if(error)throw error;
 }
 if(onlyCosts||!initial||creation_cost!==initial.creation_cost||rework_cost!==initial.rework_cost){
   const {error}=await db.rpc('exodo_save_costs_136',{p_id:id,p_creation:creation_cost,p_rework:rework_cost});
   if(error)throw new Error((!onlyCosts&&Object.keys(changes).length?'Se guardaron las demás reglas. ':'')+(error.code==='PGRST202'?'Ejecuta 01-guardar-costos.sql en Supabase.':error.message));
 }
 const saved=await loadRules(id,true);
 if(saved.creation_cost!==creation_cost||saved.rework_cost!==rework_cost)throw new Error(`Supabase devuelve ${saved.creation_cost} PO por crear y ${saved.rework_cost} PO por reconstruir. Recarga antes de volver a guardar.`);
 return saved;
}
export async function createSheet(id:string,level:number){const {error}=await createClient().rpc("create_character_sheet",{p_character_id:id,p_target_level:level});if(error)throw error;}
export async function loadSheet(id:string){const {data,error}=await createClient().from("character_sheets").select("target_level").eq("character_id",id).maybeSingle();if(error)throw error;return data as {target_level:number}|null;}

