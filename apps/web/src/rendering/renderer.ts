import { petFeet } from '../engine/companion';
import { drawPet } from './pet';
import { Studio } from './studio';
import { LayoutArt, layoutDelay, sortedItems } from './layout-art';
import { depth, type Layout, type Placement } from '@pixel-office/contracts';
import type { Furniture } from '../engine/catalog';
import { avatarCanvas } from '../avatar/atlas';
import { directions, frameWidth, frameHeight } from '../avatar/art';
import type { Member } from '@pixel-office/contracts';
import { type Point, assetById, contains, isBehindObject, objectRect, spriteRect, worldRect, type Direction, type MapBundle, type Scene, type SceneObject } from '@pixel-office/contracts';
import { type LocalWorld } from '../engine/world';
import { type AssetCache } from './assets';

export class Renderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly floor=document.createElement('canvas');
  private readonly debugColliders=import.meta.env.DEV && new URLSearchParams(window.location.search).get('debug')==='colliders';
  private sceneId='';
  private animationDirection: Direction | undefined;
  private animationTime=0;
  customAtlas?: HTMLCanvasElement;
  private studio:Studio;
  private art:LayoutArt;
  private layout?:Layout;
  private placed:Placement[]=[];
  private decorTime=0;
  get furniture(){return this.studio.selected;}
  set furniture(next:Furniture){
    const prev=this.studio.selected;
    if(prev.floor!==next.floor||prev.walls!==next.walls||prev.rugs!==next.rugs)this.sceneId='';
    this.studio=new Studio(this.cache,{...next});
  }
  peers:Member[]=[];
  sharing=false;
  private sheets=new Map<string,{signature:string;canvas:HTMLCanvasElement}>();
  private readonly reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  private drawSeated(sheet:CanvasImageSource,seat:Point,elapsed=1){
    const ctx=this.context,unit=4;
    const back=frameHeight*directions.indexOf('up');
    const beat=this.reducedMotion.matches?0:Math.floor(performance.now()/180)%8;
    const drop=this.reducedMotion.matches?0:Math.max(0,Math.round((0.45-elapsed)*20));
    ctx.save();
    ctx.translate(seat.x,seat.y);ctx.scale(unit,unit);
    // The backrest hides the lap. Reuse the avatar's hair, accessories and
    // jacket, then bend the two sleeves forwards over the keyboard.
    const height=25+drop+(beat===6?1:0);
    ctx.drawImage(sheet,0,back,frameWidth,height,-12,-height,frameWidth,height);
    for(const side of [-1,1]){
      ctx.save();
      ctx.scale(side,-1);
      const lift=beat<5&&beat%2===(side===1?0:1)?1:0;
      ctx.drawImage(sheet,side===1?16:4,back+20,4,9,6,0,4,7+lift);
      ctx.restore();
    }
    ctx.restore();
  }
  private tag(name:string,feet:Point,self=false){
    const ctx=this.context;
    ctx.save();
    ctx.font='bold 17px monospace';ctx.textAlign='center';
    const width=Math.min(224,Math.ceil(ctx.measureText(name).width)+22);
    const x=Math.round(feet.x-width/2),y=Math.round(feet.y-168);
    ctx.fillStyle='#10222dea';ctx.fillRect(x,y,width,29);
    ctx.fillStyle=self?'#f4bc7c':'#a1dfb8';ctx.fillRect(x,y+27,width,3);
    ctx.fillText(name,x+width/2,y+20,width-12);
    ctx.restore();
  }
  private drawPeer(member:Member,seat?:Point){
    const signature=JSON.stringify(member.look);
    let sheet=this.sheets.get(member.id);
    if(sheet?.signature!==signature){
      sheet={signature,canvas:avatarCanvas(member.look)};
      this.sheets.set(member.id,sheet);
    }
    if(seat)return this.drawSeated(sheet.canvas,seat);
    const frame=member.moving?1+Math.floor(performance.now()/145)%2:0;
    const area=spriteRect(this.map,this.map.avatar.models[0]!.views[member.direction],member.position);
    this.context.drawImage(sheet.canvas,frameWidth*frame,frameHeight*directions.indexOf(member.direction),
      frameWidth,frameHeight,Math.round(area.x),Math.round(area.y),area.width,area.height);
  }
  private trainEpoch: number | undefined;
  constructor(private readonly canvas:HTMLCanvasElement,private readonly map:MapBundle,private readonly cache:AssetCache){
    this.studio=new Studio(cache,{});
    this.art=new LayoutArt(cache);
    const context=canvas.getContext('2d');
    if(!context)throw new Error('El navegador no permite dibujar la oficina.');
    this.context=context;
  }
  private prepareFloor(scene:Scene){
    this.sceneId=scene.sceneId;
    this.floor.width=scene.logicalSize.width;this.floor.height=scene.logicalSize.height;
    const context=this.floor.getContext('2d');
    if(!context)throw new Error('No se pudo preparar la oficina');
    context.imageSmoothingEnabled=false;
    const asset=assetById(this.map,scene.background.assetId);
    const source=asset.sourceRect;
    context.fillStyle=scene.background.color;
    context.fillRect(0,0,this.floor.width,this.floor.height);
    const ground=this.layout?this.art.floor(this.layout):this.studio.sprite(asset.assetId);
    context.drawImage(ground,source.x,source.y,source.width,source.height,0,0,this.floor.width,this.floor.height);
  }
  private drawTrain(scene:Scene):number|null{
    if(!scene.windows.length)return null;
    const {assetId,travelMs,pauseMs}=scene.train;
    const asset=assetById(this.map,assetId);
    const {x,y,width,height}=asset.sourceRect;
    const left=Math.min(...scene.windows.map(w=>w.x));
    const right=Math.max(...scene.windows.map(w=>w.x+w.width));
    const now=performance.now();
    this.trainEpoch??=now;
    const elapsed=(now-this.trainEpoch)%(travelMs+pauseMs);
    if(elapsed>=travelMs)return travelMs+pauseMs-elapsed;
    const distance=right-left+width*asset.worldScale;
    const trainX=right-Math.round(distance*elapsed/travelMs/asset.worldScale)*asset.worldScale;
    const context=this.context;
    context.save();
    context.beginPath();
    for(const w of scene.windows)context.rect(w.x,w.y,w.width,w.height);
    context.clip();
    context.drawImage(this.cache.get(assetId),x,y,width,height,trainX,scene.windows[0]!.y,
      width*asset.worldScale,height*asset.worldScale);
    context.restore();
    return 1000/30;
  }
  private drawBoard(scene:Scene,dirty:boolean){
    const context=this.context,board=scene.board;
    const clean=assetById(this.map,board.cleanAssetId);
    context.save();
    context.translate(board.position.x+(board.flipX?clean.sourceRect.width*board.scale:0),board.position.y);
    context.scale((board.flipX?-1:1)*board.scale,board.scale);
    // Dirty contains only the panel. Keep the clean frame/legs underneath it.
    for(const id of dirty?[board.cleanAssetId,board.dirtyAssetId]:[board.cleanAssetId]){
      const asset=assetById(this.map,id),source=asset.sourceRect;
      context.drawImage(this.cache.get(id),source.x,source.y,source.width,source.height,0,0,source.width,source.height);
    }
    context.restore();
  }
  private avatarAsset(world:LocalWorld,seconds:number){
    const {direction}=world;
    if(!world.moving){this.animationDirection=undefined;this.animationTime=0;return world.avatar.views[direction];}
    if(this.animationDirection!==direction){this.animationDirection=direction;this.animationTime=0;}
    const frames=world.avatar.animations[direction];
    const duration=frames.reduce((sum,frame)=>sum+frame.durationMs,0);
    this.animationTime=(this.animationTime+seconds*1000)%duration;
    let elapsed=this.animationTime;
    for(const frame of frames){if(elapsed<frame.durationMs)return frame.assetId;elapsed-=frame.durationMs;}
    return frames[0]!.assetId;
  }
  targetAt({scene,companion}:LocalWorld,tap:Point){
    const {left,top,width,height}=this.canvas.getBoundingClientRect();
    const scale=Number(this.canvas.dataset.worldScale);
    const x=(tap.x-left)*this.canvas.width/width/scale+Number(this.canvas.dataset.cameraX);
    const y=(tap.y-top)*this.canvas.height/height/scale+Number(this.canvas.dataset.cameraY);
    if(companion&&Math.abs(x-companion.position.x)<=48&&y>=companion.position.y-84&&y<=companion.position.y+12)return 'pet';
    // The sprite is on the wall, above the walkable area used by the E key.
    const board=scene.board,source=assetById(this.map,board.cleanAssetId).sourceRect;
    const bounds=worldRect({...source,x:0,y:0},board.position,board.scale);
    if(scene.interactions.some(i=>i.kind==='board')&&contains(bounds,{x,y}))return 'board';
  }
  private drawObject(object:SceneObject){
    const asset=assetById(this.map,object.assetId),source=asset.sourceRect;
    const area=spriteRect(this.map,asset.assetId,object.position);
    const id=asset.assetId;
    const x=Math.round(area.x),y=Math.round(area.y);
    this.context.drawImage(this.studio.sprite(id),source.x,source.y,source.width,source.height,x,y,area.width,area.height);
    this.studio.drawExtras(this.context,id,x,y,asset.worldScale,this.decorTime,this.reducedMotion.matches);
  }
  private drawDebugGeometry(scene:Scene,world:LocalWorld){
    if(!this.debugColliders)return;
    const context=this.context;
    context.save();context.lineWidth=2;
    for(const item of scene.colliders){
      const area=item.area;
      context.fillStyle='#00d4e644';context.fillRect(area.x,area.y,area.width,area.height);
      context.strokeStyle='#00edff';context.strokeRect(area.x,area.y,area.width,area.height);
      context.fillStyle='#fff';context.font='14px system-ui';context.fillText(item.colliderId,area.x+3,area.y+17);
    }
    for(const object of scene.objects){
      const asset=assetById(this.map,object.assetId);
      context.strokeStyle='#00edff';context.setLineDash([]);
      for(const local of asset.colliders){const area=objectRect(local,asset,object.position);
        context.fillStyle='#00d4e644';context.fillRect(area.x,area.y,area.width,area.height);
        context.strokeRect(area.x,area.y,area.width,area.height);
        context.fillStyle='#fff';context.font='15px system-ui';context.fillText(object.objectId,area.x+2,area.y+16);
      }
      if(asset.depth){const area=spriteRect(this.map,asset.assetId,object.position);
        context.strokeStyle='#ffa54d';context.setLineDash([4,4]);context.beginPath();
        for(const rule of [asset.depth,asset.depth.secondary].filter(item=>item!==undefined)){
          const value=object.position[rule.axis]+rule.offset*asset.worldScale;
          if(rule.axis==='x'){context.moveTo(value,area.y);context.lineTo(value,area.y+area.height);}
          else {context.moveTo(area.x,value);context.lineTo(area.x+area.width,value);}
        }
        context.stroke();
      }
    }
    context.strokeStyle='#ffe376';
    for(const item of scene.interactions){const area=item.area;context.strokeRect(area.x,area.y,area.width,area.height);}
    context.strokeStyle='#76baff';
    for(const area of scene.windows)context.strokeRect(area.x,area.y,area.width,area.height);
    context.setLineDash([]);
    if(world.companion){
      const paws=worldRect(petFeet,world.companion.position);
      context.strokeStyle='#ffaad6';context.strokeRect(paws.x,paws.y,paws.width,paws.height);
    }
    const foot=worldRect(this.map.avatar.footCollider,world.position);
    context.fillStyle='#aaff76aa';context.fillRect(foot.x,foot.y,foot.width,foot.height);
    context.strokeStyle='#aaff76';context.strokeRect(foot.x,foot.y,foot.width,foot.height);
    context.beginPath();context.arc(world.position.x,world.position.y,5,0,Math.PI*2);context.fillStyle='#f43f5e';context.fill();
    context.fillStyle='#15212bd9';context.fillRect(1000,475,885,31);
    context.fillStyle='#f1f4f4';context.font='19px system-ui';context.textAlign='left';
    context.fillText('Cian: collider · Naranja: profundidad · Verde: pies · Rojo: punto de pies',1008,497);
    context.restore();
  }
  draw(world:LocalWorld,seconds:number):number|null{
    const {scene,position}=world;
    if(this.layout!==world.layout){
      this.layout=world.layout;
      this.placed=this.layout?sortedItems(this.layout):[];
      this.sceneId='';
    }
    if(scene.sceneId!==this.sceneId)this.prepareFloor(scene);
    const bounds=this.canvas.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);
    const width=Math.max(1,Math.round(bounds.width*dpr)),height=Math.max(1,Math.round(bounds.height*dpr));
    if(width!==this.canvas.width||height!==this.canvas.height){this.canvas.width=width;this.canvas.height=height;}
    const context=this.context;
    context.setTransform(1,0,0,1,0,0);context.imageSmoothingEnabled=false;
    context.fillStyle='#182936';context.fillRect(0,0,width,height);
    const avatarId=this.avatarAsset(world,seconds);
    const asset=assetById(this.map,avatarId),source=asset.sourceRect;
    const avatarRect=spriteRect(this.map,avatarId,position);
    const seat=world.desk?.seat;
    const progress=seat&&!this.reducedMotion.matches?Math.min(1,world.sittingTime/0.3):1;
    const compact=bounds.width<=710&&bounds.height>500;
    const scale=Math.max(width/scene.logicalSize.width,height/scene.logicalSize.height,
      seat?(compact?Math.min(width/480,height/840):Math.min(width/1020,height/520)):0);
    const viewWidth=width/scale,viewHeight=height/scale;
    const focusX=seat?seat.x-viewWidth*(compact?0.5:0.25):position.x-viewWidth/2;
    const focusY=seat?seat.y-viewHeight*(compact?0.17:0.5):avatarRect.y+avatarRect.height/2-viewHeight/2;
    const cameraX=Math.max(0,Math.min(scene.logicalSize.width-viewWidth,focusX));
    // In portrait the bottom sheet covers 64% of the canvas. Keep even the
    // lower desks in the visible strip instead of centring them under it.
    const visibleHeight=seat&&compact?viewHeight*0.36:viewHeight;
    const cameraY=Math.max(0,Math.min(scene.logicalSize.height-visibleHeight,focusY));
    this.canvas.dataset.cameraX=String(cameraX);this.canvas.dataset.cameraY=String(cameraY);
    this.canvas.dataset.worldScale=String(scale);
    context.setTransform(scale,0,0,scale,-cameraX*scale,-cameraY*scale);
    context.drawImage(this.floor,0,0);
    this.decorTime=Date.now();
    const still=this.reducedMotion.matches;
    const delay=this.layout?layoutDelay(this.layout,this.decorTime,still):this.studio.delay(this.decorTime,still);
    const nextFrameMs=Math.min(this.drawTrain(scene)??Infinity,delay);
    if(!this.layout)this.drawBoard(scene,world.boardDirty);
    const objects=[...scene.objects].sort((a,b)=>assetById(this.map,a.assetId).renderOrder-assetById(this.map,b.assetId).renderOrder || a.position.y-b.position.y);
    const pet=world.companion;
    const seatedFeet=(seat:Point)=>({x:seat.x,y:seat.y+84});
    const feet=seat?seatedFeet(seat):position;
    const actors=[{feet,paint:()=>{
      const sheet=this.customAtlas??this.cache.get(avatarId);
      if(seat){
        if(progress===1)return this.drawSeated(sheet,seat,world.sittingTime);
        const x=position.x+(feet.x-position.x)*progress,y=position.y+(feet.y-position.y)*progress;
        const direction=progress>0.65?'up':position.x<feet.x?'right':'left';
        context.drawImage(sheet,frameWidth*(progress<0.5?1:2),frameHeight*directions.indexOf(direction),
          frameWidth,frameHeight,Math.round(x)-48,Math.round(y)-136,96,144);
        return;
      }
      context.drawImage(sheet,source.x,source.y,source.width,source.height,Math.round(avatarRect.x),Math.round(avatarRect.y),avatarRect.width,avatarRect.height);
    }}];
    if(pet){
      actors.push({feet:pet.position,paint:()=>drawPet(context,pet)});
    }
    for(const key of this.sheets.keys())if(!this.peers.some(m=>m.id===key))this.sheets.delete(key);
    const peers=this.peers.map(peer=>{
      const desk=peer.desk&&scene.interactions.find(i=>i.hotspotId===peer.desk);
      const seat=desk&&desk.kind==='computer'?desk.seat:undefined;
      const feet=seat?seatedFeet(seat):peer.position;
      actors.push({feet,paint:()=>this.drawPeer(peer,seat)});
      return {peer,feet,seat};
    });
    actors.sort((a,b)=>a.feet.y-b.feet.y);
    this.canvas.dataset.peers=String(this.peers.length);
    this.canvas.dataset.pet=pet?.config.kind??'none';
    this.canvas.dataset.petStyle=pet?.config.style??'';
    this.canvas.dataset.petAction=pet?.action??'';
    this.canvas.dataset.desk=world.desk?.hotspotId??'';
    this.canvas.dataset.sleeping=String(!!pet?.sleeping);
    this.canvas.dataset.petX=pet?String(pet.position.x):'';
    this.canvas.dataset.petY=pet?String(pet.position.y):'';
    // Preserve furniture order within each band, even if only one actor is behind it.
    let remaining=objects;
    let index=0;
    const paintThrough=(y:number)=>{
      while(index<this.placed.length&&depth(this.placed[index]!)*4<=y){
        this.art.paint(context,this.placed[index++]!,4,this.decorTime,still,world.boardDirty);
      }
    };
    for(const actor of actors){
      paintThrough(actor.feet.y);
      remaining=remaining.filter(object=>{
        if(isBehindObject(assetById(this.map,object.assetId),object.position,actor.feet))return true;
        this.drawObject(object);
        return false;
      });
      actor.paint();
    }
    for(const object of remaining)this.drawObject(object);
    paintThrough(Infinity);
    const tagPosition=(feet:Point,seat?:Point)=>seat?{x:seat.x,y:seat.y+16}:feet;
    for(const {peer,feet,seat} of peers)this.tag(peer.name,tagPosition(feet,seat));
    if(this.sharing)this.tag(world.displayName+' · vos',tagPosition(feet,seat),true);
    this.drawDebugGeometry(scene,world);
    if(!this.reducedMotion.matches&&(seat||peers.some(p=>p.seat)))return Math.min(nextFrameMs,180);
    return nextFrameMs;
  }
  destroy(){this.floor.width=0;this.floor.height=0;this.canvas.width=0;this.canvas.height=0;}
}
