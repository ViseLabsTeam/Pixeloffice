import type { Family } from '../engine/catalog';
import { palettes } from './furniture';

export const ink='#26243c',white='#fff0cc',gold='#ffcd65',shade='#311d414d';

export function surface(width:number,height:number){
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  return ctx;
}

// All primitives snap to the same 4-world-unit grid as the studio sprites.
export function brush(ctx:CanvasRenderingContext2D,family:Family){
  const [frame,dark,base,light,trim,accent]=palettes[family];
  const tech=family==='cyber'||family==='future';
  function box(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x:number,y:number,u:number,v:number,color:string){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
    for(let i=0;i<=steps;i++)box(x+(u-x)*i/steps,y+(v-y)*i/steps,1,1,color);
  }
  function disk(x:number,y:number,r:number,color:string){
    for(let i=-r;i<=r;i++){
      const half=Math.round(Math.sqrt(r*r-i*i));
      box(x-half,y+i,2*half+1,1,color);
    }
  }
  function panel(x:number,y:number,w:number,h:number,color:string=base){
    box(x+1,y,w-2,h,ink);box(x,y+1,w,h-2,ink);
    box(x+1,y+1,w-2,h-2,color);
    box(x+2,y+1,w-4,1,light);box(x+1,y+h-2,w-2,1,frame);
  }
  return {box,line,disk,panel,frame,dark,base,light,trim,accent,tech};
}
