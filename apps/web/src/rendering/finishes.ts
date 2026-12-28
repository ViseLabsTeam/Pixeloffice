import type { Family,Furniture } from '../engine/catalog';
import { brush,shade,surface,white } from './pixels';

const rugs=[[16,163,111,83],[351,100,113,119],[201,235,78,22]] as const;
const finishes:Record<Family,[string,string,string,string]>={
  modern:['#afaca2','#cbc7b5','#e1dcc6','#dbdace'],
  rustic:['#835142','#a76549','#cb8558','#ebbf85'],
  medieval:['#696078','#807792','#9f94a0','#ae8d82'],
  future:['#7892a9','#99b6cb','#b6d5df','#cfe7ee'],
  cyber:['#302a50','#403960','#534875','#574671']
};

function floor(ctx:CanvasRenderingContext2D,family:Family,open=false,original=false){
  const {box,line,tech,accent}=brush(ctx,family);
  const [edge,base,light]=original?['#b66a4f','#de9667','#ffbd7d'] as const:finishes[family];
  const plank=family==='rustic',stone=family==='medieval';
  const w=plank?44:stone?24:32,h=plank?8:stone?13:21;
  ctx.save();
  // The pillars and three original rugs are baked into the background.
  ctx.beginPath();ctx.rect(10,65,460,194);
  if(!open){
    for(const x of [136,336]){ctx.rect(x,65,9,59);ctx.rect(x,176,9,83);}
    for(const [x,y,w,h] of rugs)ctx.rect(x,y-1,w+1,h+3);
  }
  ctx.clip('evenodd');
  box(10,65,460,194,edge);
  for(let row=0;row*h<194;row++){
    for(let x=10-(plank||stone?row%2*w/2:0);x<470;x+=w){
      const y=65+row*h;
      box(x+1,y+1,w-1,h-1,base);
      box(x+2,y+1,w-3,1,light);box(x+1,y+2,1,h-3,light);
      if(plank){
        for(let k=1;k<4;k++)box(x+4+(k*9+row*7)%23,y+2+k,5+k,1,k===2?edge:light);
      }else if(stone){
        box(x+2,y+h-2,w-3,1,edge+'aa');box(x+w-4,y+3,2,2,light);
        box(x+4,y+5,3,1,edge+'66');
      }else if(tech){
        line(x+1,y+6,x+6,y+1,edge);line(x+w-6,y+h-1,x+w-1,y+h-6,edge);
        box(x+w-10,y+h-2,5,1,accent+'99');box(x+6,y+2,2,1,light);
      }else{
        box(x+4,y+3,4,1,white+'55');box(x+3,y+4,2,1,white+'55');
      }
    }
  }
  for(const [x,width] of [[19,60],[187,53],[243,53],[354,51]] as const){
    for(let i=0;i<84;i++)for(const dx of [0,Math.floor(width/2)+2])
      box(x+Math.floor(i*0.54)+dx,65+i,Math.floor(width/2)-2,1,i<42?'#ffe49744':'#ffe49724');
  }
  box(10,65,460,8,shade);
  if(!open){
    for(const x of [10,145,345])box(x,65,6,60,shade);
    for(const x of [136,336])box(x+8,176,6,83,shade);
  }
  ctx.restore();
}
function walls(ctx:CanvasRenderingContext2D,family:Family){
  const {box,frame,dark,light,tech,accent,trim}=brush(ctx,family);
  // Leave the train windows and the structural posts untouched.
  for(const [x,w] of [[10,126],[145,191],[345,125]] as const){
    ctx.save();ctx.beginPath();ctx.rect(x,10,w,53);ctx.clip();
    box(x,10,w,53,finishes[family][3]);
    if(family==='medieval'||family==='rustic'){
      for(let y=10;y<40;y+=6){
        box(x,y,w,1,frame+'88');box(x,y+1,w,1,light+'aa');
        for(let a=x+y%12;a<x+w;a+=family==='rustic'?38:13)box(a,y,1,6,dark+'88');
      }
    }else for(let i=x+4;i<x+w;i+=10)box(i,11,1,29,frame+'44');
    box(x,40,w,23,frame);box(x,41,w,2,tech?accent:trim);
    for(let i=x;i<x+w;i+=9){box(i,44,8,15,dark);box(i,44,1,15,light+'66');}
    box(x,60,w,1,trim);ctx.restore();
  }
}
function carpets(ctx:CanvasRenderingContext2D,family:Family,areas:readonly (readonly [number,number,number,number])[]=rugs){
  const {box,line,frame,dark,base,light,trim,accent,tech}=brush(ctx,family);
  for(const [x,y,w,h] of areas){
    box(x,y,w,h,frame);box(x+1,y+1,w-2,h-2,dark);
    for(let i=0;i<w-6;i+=3){
      box(x+i+3,y-1,1,2,frame);box(x+i+3,y+h-1,1,2,frame);
    }
    for(const pad of [3,6]){
      const c=pad===3?trim:base;
      for(const j of [pad,w-1-pad])box(x+j,y+pad,1,h-2*pad,c);
      for(const j of [pad,h-1-pad])box(x+pad,y+j,w-2*pad,1,c);
    }
    for(let i=10;i<w-8;i+=9)for(let j=10;j<h-8;j+=9){
      const u=x+i,v=y+j;
      if(tech){box(u,v,4,1,base);box(u,v,1,3,base);box(u+3,v+3,1,1,accent);}
      else if(family==='modern')box(u,v,4,4,base);
      else for(const s of [-1,1]){
        line(u-3,v,u,v+3*s,trim);line(u,v+3*s,u+3,v,trim);box(u,v,1,1,light);
      }
    }
  }
}

export function singleRug(family:Family){
  const ctx=surface(111,85);
  carpets(ctx,family,[[0,1,111,83]]);
  return ctx.canvas;
}

export function roomSurface(source:HTMLImageElement,selected:Furniture,open=false){
  const ctx=surface(480,270);
  ctx.drawImage(source,0,0);
  if(open)floor(ctx,selected.floor??'rustic',true,!selected.floor);
  else if(selected.floor)floor(ctx,selected.floor);
  if(selected.walls){
    walls(ctx,selected.walls);
    for(const [x,w] of [[15,68],[183,117],[350,59]] as const)
      ctx.drawImage(source,x,10,w,45,x,10,w,45);
  }
  if(selected.rugs)carpets(ctx,selected.rugs);
  return ctx.canvas;
}

// Isolate the existing upholstery and timber ramps from scripts/art/props.
// The monitors, papers, laptop screens and wheels keep their original colors.
const upholstery=new Map([
  [0x21445a,0],[0x276776,1],[0x439595,2],[0x75c2ac,3],[0xb1e3b5,5],
  [0x69364a,0],[0xa8494e,1],[0xd6614d,2],[0xf89259,3],[0xffce76,5]
]);
const timber=new Map([
  [0x874548,0],[0xc06a49,1],[0xe59558,2],[0xffd286,3],[0xffce78,3],
  [0x99504b,4],[0xe99753,5],
  // Blended grain, plank seams and contact shadows on the desktop.
  [0xd98653,6],[0xdb8853,6],[0xd08051,6],[0xeea866,7],
  [0xa76a52,8],[0x9a5d4d,8],[0xa0614f,8],[0xa1624f,8],[0xac755a,8]
]);
export function workspaceSprite(source:HTMLImageElement,id:string,selected:Furniture){
  const meeting=id==='meeting',side=id==='side-chairs';
  const table=side?undefined:meeting?selected.meeting:selected.desk;
  const chair=selected.chair;
  const ctx=surface(source.naturalWidth,source.naturalHeight);
  ctx.drawImage(source,0,0);
  const {width,height}=ctx.canvas;
  const image=ctx.getImageData(0,0,width,height),pixels=image.data;
  for(const [family,ramp] of [[table,timber],[chair,upholstery]] as const){
    if(!family)continue;
    const {frame,dark,base,light,trim,accent}=brush(ctx,family);
    const colors=[frame,dark,base,light,trim,accent].map(hex=>Number.parseInt(hex.slice(1),16));
    function blend(target:number,ratio:number){
      const source=colors[2]!;
      return [16,8,0].reduce((rgb,shift)=>{
        const a=source>>shift&255,b=target>>shift&255;
        return rgb|(Math.round(a+(b-a)*ratio)<<shift);
      },0);
    }
    colors.push(blend(colors[0]!,0.2),blend(colors[3]!,0.33),blend(0x301e44,0.4));
    for(let i=0;i<pixels.length;i+=4){
      const y=Math.floor(i/(width*4)),x=(i/4)%width;
      if(ramp===upholstery&&!side&&(meeting?y>13&&y<89:y<29))continue;
      if(ramp===timber&&(meeting?(y<13||y>98||x<15||x>86):y<12))continue;
      const index=ramp.get(pixels[i]!<<16|pixels[i+1]!<<8|pixels[i+2]!);
      if(index===undefined)continue;
      const color=colors[index]!;
      pixels[i]=color>>16;pixels[i+1]=(color>>8)&255;pixels[i+2]=color&255;
    }
  }
  ctx.putImageData(image,0,0);
  if(table){
    const {box,accent,trim,tech}=brush(ctx,table);
    const x=meeting?26:3,y=meeting?86:27,w=meeting?50:52;
    box(x,y,w,1,trim);
    if(tech)box(x+5,y,w-10,1,accent);
    else for(let i=x+2;i<x+w;i+=8)box(i,y,2,1,accent);
  }
  if(chair){
    const {box,line,trim,accent,tech}=brush(ctx,chair);
    const backs=side?[11,91]:meeting?[37,65]:[id==='desk-1'||id==='desk-3'?27:34];
    for(const x of backs){
      const y=side?6:meeting?95:35;
      if(tech){box(x-6,y,12,2,trim);box(x-3,y,6,1,accent);}
      else if(chair==='medieval'){
        for(const s of [-1,1]){line(x-4,y,x,y+s*3,trim);line(x,y+s*3,x+4,y,trim);}
        box(x-1,y-1,3,3,accent);
      }else for(const i of [-4,0,4])box(x+i,y-2,2,4,trim);
    }
  }
  return ctx.canvas;
}
