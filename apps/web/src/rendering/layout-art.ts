import { depth, sizes, type Layout, type Placement } from '@pixel-office/contracts';
import { animated, animatedPieces } from '../engine/catalog';
import type { AssetCache } from './assets';
import { roomSurface, singleRug } from './finishes';
import { MotionSprite } from './motion';
import { furnitureIcon } from './shop-preview';

export function sortedItems(plan:Layout){
  return [...plan.items].sort((a,b)=>depth(a)-depth(b));
}
export function layoutDelay(plan:Layout,now:number,still:boolean){
  if(!still&&plan.items.some(p=>animatedPieces.some(key=>key===p.piece)))return 80;
  return 60000-now%60000;
}

// The preview and playable space use the same sprites, coordinates and z order.
export class LayoutArt {
  private sprites=new Map<string,HTMLImageElement|HTMLCanvasElement|MotionSprite>();
  private background?:HTMLCanvasElement;
  private finish='';
  constructor(private cache:AssetCache){}
  floor(plan:Layout){
    const key=plan.floor+'-'+plan.walls;
    if(!this.background||this.finish!==key){
      this.background=roomSurface(this.cache.get('office-background'),plan,true);
      this.finish=key;
    }
    return this.background;
  }
  private create({piece,family}:Placement){
    if(piece==='board')return this.cache.get('board-clean');
    if(piece==='island')return this.cache.get('island');
    if(!family){
      const basic={desk:'desk-1',chair:'side-chairs',pots:'plant'} as const;
      return this.cache.get(Object.hasOwn(basic,piece)?basic[piece as keyof typeof basic]:piece);
    }
    if(animated(piece))return new MotionSprite(piece,family);
    if(piece==='rugs')return singleRug(family);
    return furnitureIcon(this.cache,piece,family);
  }
  paint(ctx:CanvasRenderingContext2D,item:Placement,scale:number,now:number,still:boolean,dirty=false){
    const {piece,x,y}=item;
    const key=piece+'-'+item.family;
    let sprite=this.sprites.get(key);
    if(!sprite){
      sprite=this.create(item);
      this.sprites.set(key,sprite);
    }
    const image=sprite instanceof MotionSprite?sprite.frame(now,still):sprite;
    const [w,h]=sizes[piece];
    ctx.drawImage(image,0,0,w,h,x*scale,y*scale,w*scale,h*scale);
    if(piece==='board'&&dirty)ctx.drawImage(this.cache.get('board-dirty'),x*scale,y*scale,w*scale,h*scale);
  }
}
