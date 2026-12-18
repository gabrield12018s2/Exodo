export const isResilient=(name:string|undefined)=>/^(resilient|resiliente)$/i.test((name??'').trim());
export function hasSavingProficiency(initial:readonly number[]|undefined,levels:readonly {feat?:string;asi?:number[]}[],index:number):boolean {
 return !!initial?.includes(index)||levels.some(l=>isResilient(l.feat)&&l.asi?.[index]===1);
}
export function resetStatOverride(d:Record<string,number>,key:string):Record<string,number>{
 const next={...d};delete next[key];
 if(/^save[0-5]$/.test(key))delete next[`saveprof:${key.slice(4)}`];
 if(key.startsWith('skill:')){const name=key.slice(6);delete next[`skillprof:${name}`];delete next[`expertise:${name}`];}
 return next;
}
