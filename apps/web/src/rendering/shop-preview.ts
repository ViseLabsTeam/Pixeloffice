import { avatarCanvas } from '../avatar/atlas';
import type { Item, Furniture, Piece, Clothing } from '../engine/catalog';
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

export function thumbnail(item:Item,style:PetStyle,look:(item:Clothing)=>Appearance){
  switch(item.category){
    case 'skin': return avatarCanvas(item.look,true);
    case 'clothing': return avatarCanvas(look(item),true);
    case 'pet': return petPortrait(item.kind,style);
    case 'music': return recordPlayer();
    case 'furniture': {
      const source=furnitureSprite(item.piece,item.family);
      const copy=document.createElement('canvas');
      copy.width=source.width;copy.height=source.height;
      copy.getContext('2d')!.drawImage(source,0,0);
      return copy;
    }
  }
}

export function preview(canvas:HTMLCanvasElement,cache:AssetCache,furniture:Furniture,item:Item,icon:HTMLCanvasElement){
  const ctx=canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled=false;
  const bg=cache.get('office-background');
  ctx.drawImage(bg,156,18,168,120,0,0,168,120);
  ctx.drawImage(bg,14,161,115,87,26,51,115,66);
  ctx.drawImage(cache.get('plant'),1,24);
  ctx.drawImage(cache.get('flowers'),135,24);
  if(item.category==='furniture'){
    const piece=(id:Piece)=>{
      const family=furniture[id];
      if(id===item.piece)return icon;
      return family?furnitureSprite(id,family):cache.get(id);
    };
    ctx.drawImage(piece('sofa'),43,32);
    ctx.drawImage(piece('coffee-table'),56,78);
  }else{
    const scale=item.category==='pet'?4:item.category==='music'?2:3;
    const w=icon.width*scale,h=icon.height*scale;
    ctx.drawImage(icon,(168-w)/2,108-h,w,h);
  }
}
