import type { AnimatedPiece, Furniture } from '../engine/catalog';
import type { AssetCache } from './assets';
import { potSprite, wallSprite } from './decorations';
import { roomSurface, workspaceSprite } from './finishes';
import { furnitureSprite } from './furniture';
import { MotionSprite } from './motion';

// Local pixel offsets relative to the object that owns the depth band.
// A lamp or tank can extend above its host without changing its footprint.
const attachments={
  'wall-furniture':[['clock',148,8],['coffee',17,20],['fan',371,42]],
  'coffee-table':[['lava',5,-13]],
  island:[['aquarium',24,-12]]
} as const satisfies Record<string,readonly [AnimatedPiece,number,number][]>;

export class Studio {
  private sprites=new Map<string,HTMLCanvasElement|HTMLImageElement>();
  private motion=new Map<AnimatedPiece,MotionSprite>();
  constructor(private cache:AssetCache,readonly selected:Furniture){}

  sprite(id:string){
    const cached=this.sprites.get(id);
    if(cached)return cached;
    const choice=this.selected;
    let image:HTMLCanvasElement|HTMLImageElement=this.cache.get(id);
    if(id==='office-background'&&(choice.floor||choice.walls||choice.rugs)){
      image=roomSurface(image,choice);
    }else if(id==='wall-furniture'){
      image=wallSprite(image,choice);
    }else if(id==='sofa'||id==='coffee-table'){
      const family=choice[id];
      if(family)image=furnitureSprite(id,family);
    }else if((id==='plant'||id==='flowers')&&choice.pots){
      image=potSprite(image,choice.pots);
    }else if((id.startsWith('desk-')&&(choice.desk||choice.chair))||
      (id==='meeting'&&(choice.meeting||choice.chair))||(id==='side-chairs'&&choice.chair)){
      image=workspaceSprite(image,id,choice);
    }
    this.sprites.set(id,image);
    return image;
  }
  drawExtras(ctx:CanvasRenderingContext2D,id:string,x:number,y:number,scale:number,now:number,still:boolean,preview=false){
    if(!still&&id.startsWith('desk-')){
      // The chart shifts one sample at a time. Code screens blink out of sync.
      const tick=Math.floor(now/500);
      if(id==='desk-2'){
        ctx.fillStyle='#18314e';
        ctx.fillRect(x+25*scale,y+4*scale,14*scale,8*scale);
        const levels=[3,5,4,7,3,4,2,5];
        for(let i=0;i<5;i++){
          const height=levels[(tick+i)%levels.length]!;
          ctx.fillStyle=i%2?'#fe8981':'#62ded6';
          ctx.fillRect(x+(25+i*3)*scale,y+(12-height)*scale,2*scale,height*scale);
        }
      }else if((id==='desk-3'&&tick%2===0)||(id==='desk-4'&&tick%2===1)){
        ctx.fillStyle='#93ffe8';
        ctx.fillRect(x+(id==='desk-3'?32:39)*scale,y+10*scale,scale,2*scale);
      }
    }
    if(!Object.hasOwn(attachments,id))return;
    for(const [piece,dx,dy] of attachments[id as keyof typeof attachments]){
      const family=this.selected[piece];
      if(!family&&piece!=='clock'&&piece!=='coffee')continue;
      let sprite=this.motion.get(piece);
      if(!sprite){
        sprite=new MotionSprite(piece,family);
        this.motion.set(piece,sprite);
      }
      const canvas=sprite.frame(now,still,preview);
      ctx.drawImage(canvas,x+scale*dx,y+scale*dy,scale*canvas.width,scale*canvas.height);
    }
  }
  delay(now:number,still:boolean){
    if(still)return 60000-now%60000;
    const {clock,fan,lava,aquarium}=this.selected;
    if(fan||lava||aquarium||clock==='medieval'||clock==='rustic'||now%16000<3600)return 80;
    return 500-now%500;
  }
}
