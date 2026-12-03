import {createClient} from '@/lib/supabase/client';
export type Team={id:string;community_id:string;name:string;color:string;member_ids:string[]};
export async function listTeams(communityId:string):Promise<Team[]>{const {data,error}=await createClient().from('community_teams').select('*').eq('community_id',communityId).order('name');if(error)throw error;return (data??[]) as Team[];}
export async function saveTeam(communityId:string,id:string,name:string,memberIds:string[],color:string){const db=createClient(),values={name:name.trim(),color,member_ids:[...new Set(memberIds)]};const q=id?db.from('community_teams').update(values).eq('community_id',communityId).eq('id',id):db.from('community_teams').insert({...values,community_id:communityId});const {error}=await q.select('id').single();if(error)throw error;}
export async function deleteTeam(communityId:string,id:string){const {error}=await createClient().from('community_teams').delete().eq('community_id',communityId).eq('id',id).select('id').single();if(error)throw error;}

export const teamColors=["#64748b","#dc5252","#df923d","#d4b341","#49a66c","#39a6a6","#5086dc","#9465d4","#d269a5"];
export function teamColor(color?:string){return /^#[0-9a-f]{6}$/i.test(color??"")?color!:teamColors[0]}
