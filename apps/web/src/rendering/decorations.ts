import type { Family, Furniture } from '../engine/catalog';
import { brush, gold, ink, shade, surface, white } from './pixels';

export const fixtures={
  bookcase:[147,35,35,43],shelf:[212,39,58,17],tools:[84,13,22,27],
  art:[301,13,30,25],fridge:[105,26,26,52],pendant:[25,7,21,21]
} as const;
type Fixture=keyof typeof fixtures;

export function fixture(id:Fixture,family:Family){
  const [,,w,h]=fixtures[id];
  const ctx=surface(w,h);
  const {box,panel,line,disk,base,light,dark,frame,accent,trim,tech}=brush(ctx,family);
  const regal=family==='medieval';
  switch(id){
    case 'bookcase':{
      panel(0,0,w,h);
      const colors=[trim,'#51ab97',accent,'#cd515d','#7199be',gold];
      for(const y of [4,16,28]){
        box(3,y,29,11,frame);box(2,y+10,31,2,dark);box(2,y+10,31,1,tech?accent:light);
        for(let i=0;i<7;i++){
          const x=4+i*4,height=5+(i*3+y/4)%5;
          box(x,y+10-height,3,height,colors[(i+y/2)%6]!);box(x,y+11-height,3,1,white);
          box(x,y+9,3,1,shade);
        }
        if(regal)for(const x of [2,31])box(x,y,2,10,trim);
      }
      if(tech)box(16,40,4,1,accent);
      else if(family==='rustic')for(const x of [1,32])box(x,4,1,34,frame);
      break;
    }
    case 'shelf':{
      panel(0,10,w,5);
      for(const x of [5,49]){
        box(x,14,4,3,frame);box(x,14,2,2,trim);
        box(x-1,6,6,4,accent);disk(x+2,4,3,'#327461');disk(x,3,2,'#9bc95d');
      }
      for(let i=0;i<4;i++){
        const y=2+(i%3);
        box(13+i*3,y,3,10-y,[dark,trim,light,accent][i]!);
        box(13+i*3,y+1,3,1,white);
      }
      panel(28,0,12,11,frame);disk(34,5,3,accent);box(30,8,8,1,trim);
      if(tech)box(4,13,w-8,1,accent);
      break;
    }
    case 'tools':{
      panel(0,0,w,h,frame);
      for(let x=3;x<w-2;x+=3)for(let y=3;y<h-2;y+=3)box(x,y,1,1,dark);
      box(5,7,2,12,trim);box(3,5,7,4,light);box(2,4,3,6,accent);
      line(16,7,11,18,white);line(17,7,12,18,light);
      disk(16,7,3,light);box(16,4,3,3,frame);disk(11,18,2,light);box(11,18,1,1,ink);
      box(3,21,16,2,trim);box(3,20,8,3,accent);box(14,21,5,1,white);
      break;
    }
    case 'art':{
      panel(0,0,w,h,trim);
      box(2,2,26,21,family==='modern'?'#85c5d5':frame);
      disk(20,8,4,tech?accent:gold);
      if(family==='future'){
        disk(14,13,7,'#6b7dbd');disk(13,12,6,base);
        for(let i=0;i<2;i++)line(4,17+i,24,9+i,accent);
        for(const [x,y] of [[6,6],[23,18],[8,19]] as const)box(x,y,1,1,white);
      }else if(family==='cyber'){
        for(let x=3;x<27;x+=4){
          const y=8+x%9;box(x,y,4,23-y,ink);
          for(let j=y+1;j<22;j+=3)box(x+1,j,2,1,j%2?trim:accent);
        }
      }else{
        for(let y=0;y<11;y++)box(Math.max(2,9-y),12+y,Math.min(24,3+y*2),1,regal?dark:'#37636c');
        box(2,19,26,4,regal?frame:'#508c79');
        if(regal){
          box(8,12,14,8,light);box(13,16,4,4,frame);
          for(const x of [6,19]){
            box(x,9,5,11,base);box(x+2,11,1,3,ink);
            for(const i of [0,2,4])box(x+i,7,1,3,trim);
          }
        }else if(family==='rustic'){
          for(const x of [6,11,18,23]){
            box(x,12,1,10,ink);
            for(let i=0;i<5;i++)box(x-i,7+x%5+2*i,i*2+1,2,i%2?'#366957':'#81ac5b');
          }
        }else for(let i=0;i<3;i++)box(14+i*2,16+i*2,9,1,white);
      }
      break;
    }
    case 'fridge':{
      panel(0,0,w,h);box(2,3,2,45,light);box(2,18,w-4,2,frame);
      for(const y of [9,22]){box(5,y,3,7,frame);box(5,y,1,6,trim);}
      if(tech){
        panel(10,24,12,16,frame);box(12,27,8,2,accent);
        for(let i=0;i<3;i++)box(12,32+i*2,5+i,1,light);
      }else{
        for(const [x,y,c] of [[12,6,accent],[16,10,trim],[13,26,white]] as const){
          box(x,y,6,5,c);box(x+2,y,2,1,ink);box(x+1,y+2,4,1,dark);
        }
      }
      for(let i=0;i<3;i++)box(12,43+i*2,10,1,dark);
      break;
    }
    case 'pendant':{
      box(10,0,1,12,ink);disk(10,14,6,accent+'44');disk(10,15,4,tech?accent:gold);
      disk(10,15,2,white);
      if(regal){
        for(const x of [5,15])box(x,9,1,10,ink);
        box(4,18,13,2,trim);
      }
      for(let i=0;i<6;i++){
        const r=tech?8:2+i;
        box(10-r,9+i,2*r+1,1,ink);box(11-r,9+i,2*r-1,1,i===5?trim:base);
        box(11-r,9+i,2,1,light);
      }
      break;
    }
  }
  return ctx.canvas;
}

export function wallSprite(source:HTMLImageElement,selected:Furniture){
  const ctx=surface(480,84);
  ctx.drawImage(source,0,0);
  for(const id of Object.keys(fixtures) as Fixture[]){
    const family=selected[id];
    if(!family)continue;
    const [x,y,w,h]=fixtures[id];
    const sprite=fixture(id,family);
    for(const left of id==='pendant'?[x,x+29]:[x]){
      if(id!=='shelf')ctx.clearRect(left,y,w,h);
      ctx.drawImage(sprite,left,y);
    }
  }
  if(selected.clock)ctx.clearRect(153,11,22,23);
  if(selected.fan)ctx.clearRect(371,43,32,40);
  if(selected.coffee)ctx.clearRect(17,31,24,16);
  return ctx.canvas;
}

export function potSprite(source:HTMLImageElement,family:Family){
  const ctx=surface(32,38);
  ctx.drawImage(source,0,0);
  const {panel,box,line,trim,accent,frame,tech}=brush(ctx,family);
  ctx.clearRect(7,22,18,12);
  panel(8,23,16,12);
  panel(6,21,20,5,trim);
  if(tech){
    box(10,29,12,2,accent);box(14,27,4,6,frame);box(15,29,2,2,white);
  }else for(const i of [-1,1]){
    line(12,29,16,29+i*3,trim);line(16,29+i*3,20,29,trim);
  }
  return ctx.canvas;
}
