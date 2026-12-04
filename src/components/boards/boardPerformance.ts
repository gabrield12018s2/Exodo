// Shared browser-side request cache and non-overlapping, visibility-aware polling.
import type {createClient} from '@/lib/supabase/client';
type DB=ReturnType<typeof createClient>;
type Entry={until:number;value:unknown;pending?:Promise<unknown>};
const caches=new WeakMap<DB,Map<string,Entry>>();
export async function cachedRead<T>(db:DB,key:string,ttl:number,read:()=>PromiseLike<T>,ok:(value:T)=>boolean=()=>true):Promise<T>{
 let cache=caches.get(db);if(!cache){cache=new Map();caches.set(db,cache);const current=cache;let user:string|undefined;db.auth.onAuthStateChange((event,session)=>{const next=session?.user.id;if(event==='SIGNED_OUT'||(user!==undefined&&user!==next))current.clear();user=next;});}
 const old=cache.get(key);if(old?.pending)return old.pending as Promise<T>;if(old&&old.until>Date.now())return old.value as T;
 const entry:Entry={until:0,value:undefined};cache.set(key,entry);
 const request=Promise.resolve().then(read).then(value=>{entry.pending=undefined;if(cache!.get(key)===entry){entry.value=value;entry.until=Date.now()+(ok(value)?ttl:5000);}return value;},error=>{if(cache!.get(key)===entry)cache!.delete(key);throw error});entry.pending=request;
 if(cache.size>1000)for(const [k,v] of cache)if(!v.pending&&v.until<Date.now())cache.delete(k);
 return request;
}
export function signBoardImage(db:DB,path:string,seconds:number){return cachedRead(db,`board-image:${seconds}:${path}`,Math.max(1000,(seconds-(seconds>600?360:30))*1000),()=>db.storage.from('board-maps').createSignedUrl(path,seconds),r=>!!r.data?.signedUrl&&!r.error);}
export function readArt(db:DB,ids:string[]){const sorted=[...new Set(ids)].sort();return cachedRead(db,'board-art:'+JSON.stringify(sorted),25000,()=>db.from('characters').select('id,token_url,image_url').in('id',sorted),r=>!r.error);}
export function invalidateSheet(db:DB,id?:string){const cache=caches.get(db);if(!cache)return;for(const k of cache.keys())if(k.startsWith('board-sheet:')&&(!id||k==='board-sheet:'+id))cache.delete(k);}
export function readSheet(db:DB,id:string){return cachedRead(db,'board-sheet:'+id,25000,async()=>Promise.all([db.from('character_sheets').select('origin,play_overrides').eq('character_id',id).single(),db.from('character_sheet_levels').select('class_key,selections,level_number').eq('character_id',id).order('level_number'),db.rpc('get_character_equipment',{p_character_id:id})]),r=>r.every(x=>!x.error));}
export function pollVisible(task:()=>unknown,ms:number){let stopped=false,running=false,timer:ReturnType<typeof setTimeout>|undefined,failures=0;function schedule(){if(!stopped)timer=setTimeout(tick,failures?Math.max(ms,Math.min(60000,ms*2**failures)):ms);}async function tick(){if(stopped||running)return;if(document.hidden){schedule();return}running=true;try{await task();failures=0}catch{failures=Math.min(4,failures+1)}finally{running=false;schedule()}}function visible(){if(!document.hidden&&!running){clearTimeout(timer);void tick()}}document.addEventListener('visibilitychange',visible);schedule();return()=>{stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',visible)};}
const events=['exodo-roll-refresh','exodo-chat-refresh','exodo-turn-refresh','exodo-creature-sync','exodo-pj-combat','exodo-damage-adjust','exodo-resistance','exodo-attack-refresh','exodo-damage-refresh','exodo-save-refresh','exodo-player-move','exodo-appearance-refresh','exodo-fog-refresh','exodo-annotations','exodo-sheet-updated'] as const;
let remoteEventDepth=0;
export function bridgeBoardEvents(channel:ReturnType<DB['channel']>,ready:()=>boolean){const listeners=events.map(name=>{const listener=()=>{if(!remoteEventDepth&&ready())void channel.send({type:'broadcast',event:'exodo-invalidate',payload:{name}})};window.addEventListener(name,listener);return [name,listener] as const});channel.on('broadcast',{event:'exodo-invalidate'},({payload})=>{if(!events.includes(payload?.name))return;remoteEventDepth++;try{window.dispatchEvent(new Event(payload.name))}finally{remoteEventDepth--}});return()=>{for(const [name,listener] of listeners)window.removeEventListener(name,listener)};}
export function sameData<T>(old:T,next:T):T{return JSON.stringify(old)===JSON.stringify(next)?old:next;}
