import { facing, overlaps, worldRect, type Direction, type Point, type Rect } from '@pixel-office/contracts';

export interface PetConfig { kind:'cat'|'dog'|'none'; name:string }
export type PetAction='pet'|'play'|'feed';
export const petFeet:Rect={shape:'rect',x:-9,y:-7,width:18,height:7};
const gap=78;
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.y-a.y);
const offset=(p:Point,x:number,y:number)=>({x:p.x+x,y:p.y+y});

// Reuse the path actually walked by the player. The pet's feet fit inside the
// player's footprint, including on bends. It is never a solid for the player.
export class Companion {
  position:Point;
  direction:Direction='down';
  walking=false;
  action?:PetAction;
  actionTime=0;
  private path:Point[]=[];
  private length=0;
  private rest?:Point;
  private last:Point;
  constructor(public config:PetConfig, owner:Point, private readonly solids:Rect[]){
    this.position=this.beside(owner);
    this.last=this.position;
    this.record(owner);
  }

  private clear(a:Point,b:Point){
    const steps=Math.ceil(distance(a,b)/3);
    for(let i=0;i<=steps;i++){
      const t=i/(steps||1);
      const foot=worldRect(petFeet,offset(a,(b.x-a.x)*t,(b.y-a.y)*t));
      if(this.solids.some(s=>overlaps(foot,s)))return false;
    }
    return true;
  }
  private beside(owner:Point,from?:Point){
    const offsets=[[gap,0],[-gap,0],[0,gap],[54,36],[-54,36],[0,-gap]] as const;
    for(const [x,y] of offsets){
      const point=offset(owner,x,y);
      if(this.clear(owner,point)&&(!from||this.clear(from,point)))return point;
    }
    return from??{...owner};
  }

  // Called for the solver's short substeps. Discard insignificant extra samples.
  readonly record=(point:Point)=>{
    if(this.config.kind==='none')return;
    const size=distance(this.last,point);
    if(size<2)return;
    this.last={...point};
    this.path.push(this.last);
    this.length+=size;
  };

  react(action:PetAction){
    this.action=action;
    this.actionTime=0;
    this.direction='down';
  }

  private advance(to:Point,budget:number){
    const d=distance(this.position,to);
    if(!d)return 0;
    const amount=Math.min(budget,d);
    const delta={x:to.x-this.position.x,y:to.y-this.position.y};
    this.direction=facing(delta,this.direction);
    this.position=amount===d?to:offset(this.position,delta.x*amount/d,delta.y*amount/d);
    return amount;
  }

  step(owner:Point,moving:boolean,seconds:number){
    if(this.config.kind==='none')return;
    if(this.action){
      this.actionTime+=seconds;
      if(this.actionTime>=1.8)this.action=undefined;
    }
    const before=this.position;
    if(moving)this.rest=undefined;
    let budget=Math.min(seconds,0.1)*320;
    while(this.path.length&&this.length>gap+0.001&&budget>0){
      const target=this.path[0]!;
      const used=this.advance(target,Math.min(budget,this.length-gap));
      this.length-=used;
      budget-=used;
      if(this.position===target||!used)this.path.shift();
    }
    // After a U-turn or walking south the avatar may cover the pet. Move it
    // into view only when both the approach and the return path are free.
    if(!moving && this.length<=gap+0.001){
      if(!this.rest && Math.abs(owner.x-this.position.x)<52 && this.position.y<owner.y+35)
        this.rest=this.beside(owner,this.position);
      if(this.rest && distance(this.position,this.rest)>0.01){
        this.advance(this.rest,budget);
        this.path=[];this.length=0;this.last=this.position;
        this.record(owner);
      }
    }
    this.walking=distance(before,this.position)>0.001;
    if(!this.walking)this.direction='down';
  }
}
