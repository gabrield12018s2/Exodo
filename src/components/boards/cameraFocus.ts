type Point={x:number;y:number};
export type CameraFocus=Point & {page:string;dm:string};
export function validFocus(value:unknown,page?:string,dm?:string):value is CameraFocus{
 const p=value as Partial<CameraFocus>|null;
 return !!p&&!!page&&!!dm&&p.page===page&&p.dm===dm&&Number.isFinite(p.x)&&Number.isFinite(p.y);
}
export function centerOn(view:HTMLElement,zoom:number,p:Point){
 return {x:view.clientWidth/2-p.x*zoom,y:view.clientHeight/2-p.y*zoom};
}
