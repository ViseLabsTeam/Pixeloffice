import { avatarCanvas } from '../avatar/atlas';
import { animated, type Item, type Furniture, type Piece, type Clothing, type Family } from '../engine/catalog';
import { demoMap } from '@pixel-office/contracts/demo';
import { assetById } from '@pixel-office/contracts';
import { MotionSprite } from './motion';
import { Studio } from './studio';
import { fixture, potSprite } from './decorations';
import { roomSurface, workspaceSprite } from './finishes';
import { surface } from './pixels';
import { furnitureSprite } from './furniture';
import { petPortrait } from './pet';
import type { AssetCache } from './assets';
import type { Appearance } from '../avatar/art';
import type { PetStyle } from '../engine/companion';

function recordPlayer(){
  const canvas=document.createElement('canvas');
  canvas.width=46;canvas.height=32;
  const ctx=canvas.getContext('2d')!;
  function rect(x:number,y:number,w:number,h:number,color:string){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  const ink='#272338';
  rect(1,2,44,28,ink);rect(2,3,42,26,'#904059');rect(2,3,42,22,'#ef8473');
  rect(3,4,40,19,'#ffbd8c');rect(32,5,10,16,'#734060');
  for(let i=-10;i<=10;i++){
    const w=Math.round(Math.sqrt(100-i*i)*1.3);
    rect(17-w,13+i,w*2,1,ink);
  }
  rect(8,8,4,2,'#5d5b85');rect(7,10,3,2,'#5d5b85');rect(22,17,4,2,'#5d5b85');
  rect(12,11,10,5,'#5ed6cf');rect(14,10,6,7,'#5ed6cf');rect(16,13,2,1,ink);
  rect(35,7,4,4,'#ffdf89');rect(35,10,2,6,'#fff7d3');rect(30,15,6,2,'#fff7d3');
  rect(28,14,4,4,'#de4f69');rect(35,19,4,1,'#96ffe0');
  rect(5,30,5,2,ink);rect(36,30,5,2,ink);
  return canvas;
}

function crop(source:HTMLCanvasElement,x:number,y:number,w:number,h:number){
  const ctx=surface(w,h);
  ctx.drawImage(source,x,y,w,h,0,0,w,h);
  return ctx.canvas;
}

export function furnitureIcon(cache:AssetCache,piece:Piece,family:Family){
  if(animated(piece))return new MotionSprite(piece,family).frame(Date.now(),true);
  const selected={[piece]:family};
  switch(piece){
    case 'sofa':case 'coffee-table':{
      const sprite=furnitureSprite(piece,family);
      return crop(sprite,0,0,sprite.width,sprite.height);
    }
    case 'pots': return potSprite(cache.get('flowers'),family);
    case 'chair': return crop(workspaceSprite(cache.get('side-chairs'),'side-chairs',selected),0,0,24,28);
    case 'desk': return workspaceSprite(cache.get('desk-1'),'desk-1',selected);
    case 'meeting': return workspaceSprite(cache.get('meeting'),'meeting',selected);
    case 'floor':case 'walls':case 'rugs':{
      const bg=roomSurface(cache.get('office-background'),selected);
      if(piece==='floor')return crop(bg,192,148,80,44);
      if(piece==='walls')return crop(bg,145,10,70,53);
      return crop(bg,14,161,115,87);
    }
    default: return fixture(piece,family);
  }
}

export function thumbnail(cache:AssetCache,item:Item,style:PetStyle,look:(item:Clothing)=>Appearance){
  switch(item.category){
    case 'skin': return avatarCanvas(item.look,true);
    case 'clothing': return avatarCanvas(look(item),true);
    case 'pet': return petPortrait(item.kind,style);
    case 'music': return recordPlayer();
    case 'furniture':return furnitureIcon(cache,item.piece,item.family);
  }
}

// Camera center in studio pixels, then magnification. Use the map positions
// and the same sprites as the office so combinations preview together.
const cameras:Record<Piece,[number,number,number]>={
  sofa:[74,192,1], 'coffee-table':[73,207,1.25], lava:[59,203,2.5],
  clock:[164,23,2.5],coffee:[31,38,2.5],fan:[386,59,2],aquarium:[69,91,2],
  desk:[186,112,1.5],meeting:[407,151,0.88],chair:[186,126,2],
  pendant:[50,23,2],shelf:[241,43,2],bookcase:[165,56,2],pots:[126,160,2],
  floor:[239,150,0.6],walls:[149,44,1.25],rugs:[239,228,1],
  art:[316,26,3],fridge:[117,52,1.75],tools:[95,26,3]
};
const scene=demoMap.scenes[0]!;
const props=[...scene.objects].sort((a,b)=>assetById(demoMap,a.assetId).renderOrder-assetById(demoMap,b.assetId).renderOrder||a.position.y-b.position.y);

export function preview(canvas:HTMLCanvasElement,cache:AssetCache,furniture:Furniture,item:Item,icon:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  if(item.category==='furniture'){
    const studio=new Studio(cache,{...furniture,[item.piece]:item.family});
    const [cx,cy,zoom]=cameras[item.piece];
    const x=Math.max(0,Math.min(480-168/zoom,cx-84/zoom)),y=Math.max(0,Math.min(270-120/zoom,cy-60/zoom));
    return (now:number,still:boolean)=>{
      ctx.save();
      ctx.scale(zoom,zoom);ctx.translate(-Math.round(x),-Math.round(y));
      ctx.drawImage(studio.sprite('office-background'),0,0);
      const board=scene.board;
      ctx.save();
      ctx.translate(board.position.x/4,board.position.y/4);
      const image=cache.get(board.cleanAssetId);
      if(board.flipX){ctx.translate(image.width,0);ctx.scale(-1,1);}
      ctx.drawImage(image,0,0);ctx.restore();
      for(const {position,assetId} of props){
        const dx=position.x/4,dy=position.y/4;
        ctx.drawImage(studio.sprite(assetId),dx,dy);
        studio.drawExtras(ctx,assetId,dx,dy,1,now,still,true);
      }
      ctx.restore();
    };
  }
  const bg=cache.get('office-background');
  ctx.drawImage(bg,156,18,168,120,0,0,168,120);
  ctx.drawImage(bg,14,161,115,87,26,51,115,66);
  ctx.drawImage(cache.get('plant'),1,24);
  ctx.drawImage(cache.get('flowers'),135,24);
  const scale=item.category==='pet'?4:item.category==='music'?2:3;
  const w=icon.width*scale,h=icon.height*scale;
  ctx.drawImage(icon,(168-w)/2,108-h,w,h);
}
