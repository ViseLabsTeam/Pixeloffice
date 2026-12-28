import { type Piece, type Family, furnitureId } from '../engine/catalog';

export const palettes = {
  // Frame, shade, upholstery, highlight, trim, motif.
  modern:   ['#485675','#7791a7','#bcced2','#fff3de','#925d53','#f99970'],
  rustic:   ['#653845','#80513e','#bd7345','#efa85c','#ffcf82','#79ab68'],
  medieval: ['#4c2941','#701f48','#aa3552','#e4595e','#e89b43','#ffe794'],
  future:   ['#334875','#5385b0','#bce2ed','#f6ffff','#20bfdf','#86ffff'],
  cyber:    ['#301e50','#473874','#624099','#9a5dcc','#ff4186','#4affe6']
} as const;
const sprites=new Map<string,HTMLCanvasElement>();

// Same source rectangles as the studio. The renderer keeps the original feet,
// depth rules and colliders, even when two people choose different furniture.
export function furnitureSprite(piece:Extract<Piece,'sofa'|'coffee-table'>,family:Family){
  const id=furnitureId(piece,family);
  const cached=sprites.get(id);
  if(cached)return cached;
  const sofa=piece==='sofa';
  const canvas=document.createElement('canvas');
  canvas.width=sofa?82:56;
  canvas.height=sofa?43:32;
  const ctx=canvas.getContext('2d')!;
  const ink='#282339',shadow='#43233a55';
  const [frame,dark,main,light,trim,accent]=palettes[family];
  const rustic=family==='rustic',royal=family==='medieval',tech=family==='future'||family==='cyber';
  function box(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function cut(x:number,y:number,w:number,h:number,r:number,color:string){
    box(x,y+r,w,h-r*2,color);
    for(let i=0;i<r;i++){
      const pad=r-i;
      box(x+pad,y+i,w-pad*2,1,color);
      box(x+pad,y+h-i-1,w-pad*2,1,color);
    }
  }
  function panel(x:number,y:number,w:number,h:number,r:number){
    cut(x,y,w,h,r,ink);
    cut(x+1,y+1,w-2,h-2,r,frame);
    cut(x+1,y+1,w-2,h-4,r,main);
    box(x+r+1,y+1,w-r*2-2,2,light);
    box(x+r+1,y+h-4,w-r*2-2,1,dark);
  }
  function diamond(x:number,y:number){
    for(let i=-3;i<=3;i++)box(x-3+Math.abs(i),y+i,7-Math.abs(i)*2,1,trim);
    box(x-1,y-1,3,3,accent);box(x,y-1,1,1,'#fff5dc');
  }
  function grain(x:number,y:number,w:number){
    box(x,y,w,1,dark);box(x+1,y+1,w-2,1,light);box(x+4,y-1,2,1,dark);
  }
  const radius=rustic?1:royal?2:family==='cyber'?3:5;
  cut(0,canvas.height-11,canvas.width,11,4,shadow);
  for(const x of sofa?[6,70]:[7,43]){
    const y=sofa?31:18;
    box(x,y,6,11,ink);box(x+1,y,4,10,frame);box(x+1,y,2,9,tech?accent:trim);
  }
  if(sofa){
    panel(3,royal?6:2,76,35,radius);
    if(royal){
      for(const x of [6,72]){
        box(x,3,4,23,ink);box(x+1,4,2,21,trim);diamond(x+2,4);
      }
      panel(23,0,36,23,4);box(28,1,26,2,trim);diamond(41,6);
    }
    if(rustic){
      for(let y=5;y<19;y+=7){
        box(5,y+5,72,1,frame);
        for(const x of [10,32,58])grain(x+y%3,y+2,12);
      }
    }else{
      for(const x of [9,42]){
        const y=royal?10:5;
        cut(x,y,31,23-y,2,dark);cut(x+1,y,29,21-y,2,main);
        box(x+3,y,25,1,tech?accent:light);
        for(const dx of [9,21]){
          box(x+dx,14,2,2,frame);box(x+dx,16,2,1,light);
        }
      }
    }
    for(const x of [9,41])panel(x,21,32,14,2);
    for(const x of [1,69]){
      panel(x,15,12,22,2);
      if(tech){box(x+2,20,8,1,trim);box(x+3,22,6,3,frame);box(x+4,23,4,1,accent);}
      if(royal)diamond(x+6,23);
      if(rustic)box(x+2,24,8,4,dark);
    }
    for(const x of [14,55]){
      cut(x,14,13,12,2,frame);cut(x+1,13,11,11,2,accent);
      box(x+3,13,7,1,'#fff1cb');
      if(royal||rustic)diamond(x+6,19);
      else box(x+1,20,11,2,trim);
    }
    if(tech){
      box(14,35,54,2,trim);box(30,35,22,2,accent);
      box(36,6,10,2,frame);box(38,6,6,1,trim);
    }
  }else{
    panel(1,3,54,22,radius);
    if(rustic){
      for(const y of [8,14]){
        box(2,y,52,1,dark);box(2,y+1,52,1,light);
        grain(y+4,y+3,10);grain(34,y+3,14);
      }
    }else if(royal){
      box(5,6,46,13,trim);box(6,7,44,11,frame);box(20,5,16,16,main);
      diamond(28,13);
      for(const x of [5,49])box(x,21,2,2,accent);
    }else if(tech){
      cut(5,6,46,13,3,trim);cut(6,7,44,11,3,frame);
      for(const x of [9,13,17,21,25])box(x,13-x%3,2,x%3+3,accent);
      box(12,22,32,1,accent);
    }
    // A stack of books and a little coffee cup.
    if(!tech)for(const [x,y,color] of [[11,12,'#377a7f'],[9,9,'#cd574d']] as const){
      box(x,y,9,5,ink);box(x+1,y+3,7,1,'#ffe2a1');box(x,y,9,3,color);
    }
    cut(36,11,10,5,2,shadow);box(42,9,3,3,ink);box(36,7,7,7,ink);
    box(37,7,5,6,'#fff5cf');box(38,7,3,2,tech?accent:'#6c3844');
  }
  sprites.set(id,canvas);
  return canvas;
}
