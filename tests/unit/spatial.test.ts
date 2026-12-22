import { describe, expect, it } from 'vitest';
import { demoMap } from '@pixel-office/contracts/demo';
import { assetById, canOccupy, facing, initialDoors, isBehindObject, move, normalizeInput, objectRect, overlaps, sceneColliders, validateMap, worldRect, type Point } from '@pixel-office/contracts';
import { LocalWorld } from '../../apps/web/src/engine/world';

const scene=demoMap.scenes[0]!;
const colliders=sceneColliders(demoMap,scene,initialDoors(demoMap));
const area=(id:string)=>scene.colliders.find(item=>item.colliderId===id)!.area;

describe('estudio: coordenadas y circulación',()=>{
  it('valida los cuatro modelos, sus atlas y el punto de entrada',()=>{
    expect(scene.logicalSize).toEqual({width:1920,height:1080});
    expect(scene.background.assetId).toBe('office-background');
    expect(demoMap.scenes).toHaveLength(1);
    expect(canOccupy(demoMap,scene,scene.spawnPoints.entry!,colliders)).toBe(true);
    expect(validateMap(structuredClone(demoMap)).mapVersion).toBe('demo-v6');
    expect(demoMap.avatar.models).toHaveLength(4);
    for(const model of demoMap.avatar.models) {
      const ids=[...Object.values(model.views),...Object.values(model.animations).flat().map(frame=>frame.assetId)];
      const regions=[...new Set(ids)].map(id=>assetById(demoMap,id));
      expect(regions).toHaveLength(12);
      expect(new Set(regions.map(asset=>asset.imageUrl)).size).toBe(1);
      for(const asset of regions) {
        expect(asset.variant).toBe(model.avatarId);
        expect(asset.pivot).toEqual({x:12,y:34});
        expect(asset.sourceRect).toMatchObject({width:24,height:36});
      }
    }
    const invalid=structuredClone(demoMap);
    invalid.avatar.models[2]!.views.left='missing-frame';
    expect(()=>validateMap(invalid)).toThrow('Asset desconocido');
  });
  it('bloquea bordes, paredes y tabiques, pero deja sus aberturas',()=>{
    for(const point of [{x:50,y:600},{x:1880,y:600},{x:600,y:150},{x:600,y:1050},
      {x:560,y:350},{x:560,y:900},{x:1360,y:900}])expect(canOccupy(demoMap,scene,point,colliders)).toBe(false);
    for(const point of [{x:560,y:600},{x:755,y:600},{x:880,y:680},{x:1020,y:780},
      {x:960,y:840},{x:1360,y:600},{x:1400,y:600}])expect(canOccupy(demoMap,scene,point,colliders)).toBe(true);
  });
  it('bloquea la biblioteca y cada escritorio separado',()=>{
    const bookshelf=area('center-bookshelf-base');
    expect(bookshelf.y).toBe(area('north-wall').height);
    expect(bookshelf.height).toBe(52);
    expect(canOccupy(demoMap,scene,{x:650,y:300},colliders)).toBe(false);
    expect(canOccupy(demoMap,scene,{x:650,y:350},colliders)).toBe(true);
    for(const id of ['desk-1','desk-2','desk-3','desk-4']){
      const item=scene.objects.find(object=>object.objectId===id)!;
      const asset=assetById(demoMap,item.assetId);
      const table=objectRect(asset.colliders[0]!,asset,item.position);
      expect(table.y+table.height).toBe(item.position.y+160);
      expect(table.width).toBe(224);
      expect(table.height).toBe(68);
      expect(canOccupy(demoMap,scene,{x:table.x+table.width/2,y:table.y+table.height/2},colliders)).toBe(false);
      const starts:[Point,Point][]=[
        [{x:table.x+table.width/2,y:table.y-20},{x:0,y:1}],
        [{x:table.x+table.width/2,y:table.y+table.height+20},{x:0,y:-1}],
        [{x:table.x-30,y:table.y+table.height/2},{x:1,y:0}],
        [{x:table.x+table.width+30,y:table.y+table.height/2},{x:-1,y:0}],
        [{x:table.x-30,y:table.y-30},{x:1,y:1}]
      ];
      for(const [start,input] of starts){
        let position=start;
        for(let tick=0;tick<60;tick++)position=move(demoMap,scene,position,input,1/30,[table]);
        expect(overlaps(worldRect(demoMap.avatar.footCollider,position),table)).toBe(false);
      }
    }
    const desk=scene.objects.find(object=>object.objectId==='desk-1')!;
    const asset=assetById(demoMap,desk.assetId);
    expect(isBehindObject(asset,desk.position,{x:720,y:425})).toBe(true);
    expect(isBehindObject(asset,desk.position,{x:720,y:570})).toBe(false);
  });
  it('mantiene los pies fuera de sillas y macetas por los cuatro lados y diagonales',()=>{
    for(const id of ['desk-1','pot-0','pot-3']){
      const object=scene.objects.find(item=>item.objectId===id)!;
      const asset=assetById(demoMap,object.assetId);
      const solid=objectRect(asset.colliders.at(-1)!,asset,object.position);
      expect(solid.height).toBe(id==='desk-1'?68:36);
      expect(solid.height).toBeLessThan(asset.sourceRect.height*asset.worldScale/2);
      const center={x:solid.x+solid.width/2,y:solid.y+solid.height/2};
      for(const [start,input] of [
        [{x:center.x,y:solid.y-30},{x:0,y:1}],
        [{x:center.x,y:solid.y+solid.height+30},{x:0,y:-1}],
        [{x:solid.x-30,y:center.y},{x:1,y:0}],
        [{x:solid.x+solid.width+30,y:center.y},{x:-1,y:0}],
        [{x:solid.x-30,y:solid.y-30},{x:1,y:1}],
        [{x:solid.x+solid.width+30,y:solid.y+solid.height+30},{x:-1,y:-1}]
      ] as [Point,Point][]){
        let position=start;
        for(let tick=0;tick<60;tick++)position=move(demoMap,scene,position,input,1/30,[solid]);
        expect(overlaps(worldRect(demoMap.avatar.footCollider,position),solid),id).toBe(false);
      }
    }
  });
  it('alcanza las zonas de interacción por los pasillos',()=>{
    const start=scene.spawnPoints.entry!;
    const step=10;
    const key=(x:number,y:number)=>`${x},${y}`;
    const queue:Point[]=[{x:start.x,y:start.y}];
    const visited=new Set([key(start.x,start.y)]);
    for(let index=0;index<queue.length;index++){
      const current=queue[index]!;
      for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]] as [number,number][]){
        const next={x:current.x+dx,y:current.y+dy};
        const id=key(next.x,next.y);
        if(!visited.has(id)&&canOccupy(demoMap,scene,next,colliders)){visited.add(id);queue.push(next);}
      }
    }
    for(const target of ['350,608','960,288','1400,608','1630,948']){
      expect(visited.has(target),target).toBe(true);
    }
    for(const hotspot of scene.interactions){
      expect(queue.some(point=>point.x>=hotspot.area.x&&point.x<=hotspot.area.x+hotspot.area.width&&point.y>=hotspot.area.y&&point.y<=hotspot.area.y+hotspot.area.height),hotspot.hotspotId).toBe(true);
    }
  });
  it('mantiene dirección, intensidad analógica y estado local del pizarrón',()=>{
    expect(normalizeInput({x:0.25,y:0})).toEqual({x:0.25,y:0});
    expect(facing({x:-1,y:0},'down')).toBe('left');
    const world=new LocalWorld(demoMap);
    expect(world.activateInteraction()).toBeUndefined();
    world.position={x:1692,y:352};
    expect(world.activateInteraction()).toBe('Abrir el pizarrón.');
    expect(world.boardDirty).toBe(false);
    world.boardDirty=true; // The editor reports visible ink independently of opening it.
    expect(world.activateInteraction()).toBe('Abrir el pizarrón.');
    expect(world.boardDirty).toBe(true);
  });
});

describe('contacto de los pies en el estudio',()=>{
  const foot=demoMap.avatar.footCollider;
  it('llega al borde exacto por los cuatro lados y se desliza en diagonal',()=>{
    expect(foot).toMatchObject({x:-15,y:-12,width:30,height:12});
    for(const obstacle of colliders){
      const left=obstacle.x-foot.x-foot.width, right=obstacle.x+obstacle.width-foot.x;
      const top=obstacle.y-foot.y-foot.height, bottom=obstacle.y+obstacle.height-foot.y;
      const x=(left+right)/2, y=(top+bottom)/2;
      for(const [edge,normal] of [
        [{x:left,y},{x:1,y:0}],[{x:right,y},{x:-1,y:0}],
        [{x,y:top},{x:0,y:1}],[{x,y:bottom},{x:0,y:-1}]
      ] as [Point,Point][]){
        const start={x:edge.x-normal.x*4.25,y:edge.y-normal.y*4.25};
        if(!canOccupy(demoMap,scene,start,colliders))continue;
        const stop=move(demoMap,scene,start,normal,1,colliders);
        expect(stop).toEqual(edge);
        expect(move(demoMap,scene,stop,normal,0.1,colliders)).toEqual(edge);
        expect(canOccupy(demoMap,scene,stop,colliders)).toBe(true);
      }
    }
    const along=move(demoMap,scene,{x:613,y:445},{x:1,y:1},0.1,colliders);
    expect(along.x).toBe(613);
    expect(along.y).toBeCloseTo(445+24/Math.sqrt(2));
  });

  it('permite entrar y salir entre las sillas de reunión y las banquetas',()=>{
    for(const [start,dir,end] of [
      [{x:1400,y:600},{x:1,y:0},{x:1473,y:600}],
      [{x:1850,y:600},{x:-1,y:0},{x:1783,y:600}],
      [{x:235,y:555},{x:0,y:-1},{x:235,y:504}]
    ] as [Point,Point,Point][]){
      let p=start;
      for(let i=0;i<20;i++)p=move(demoMap,scene,p,dir,1/30,colliders);
      expect(p).toEqual(end);
      const back=move(demoMap,scene,p,{x:-dir.x,y:-dir.y},0.1,colliders);
      expect(canOccupy(demoMap,scene,back,colliders)).toBe(true);
      expect(back).not.toEqual(p);
    }
    expect(canOccupy(demoMap,scene,{x:1440,y:530},colliders)).toBe(false);
    expect(canOccupy(demoMap,scene,{x:1440,y:680},colliders)).toBe(false);
  });

  it('conecta todos los huecos transitables, incluso los más angostos',()=>{
    // Axis-aligned contact lines partition the floor into constant occupancy cells.
    // Test boundaries too, so a gap exactly as wide as the feet is represented.
    const samples=(values:number[])=>[...new Set(values)].sort((a,b)=>a-b)
      .flatMap((v,i,sorted)=>i===0?[v]:[(v+sorted[i-1]!)/2,v]);
    const xs=samples(colliders.flatMap(c=>[c.x-foot.x-foot.width,c.x+c.width-foot.x]));
    const ys=samples(colliders.flatMap(c=>[c.y-foot.y-foot.height,c.y+c.height-foot.y]));
    const open=new Set<number>();
    for(const [i,x] of xs.entries())for(const [j,y] of ys.entries()){
      if(canOccupy(demoMap,scene,{x,y},colliders))open.add(j*xs.length+i);
    }
    const queue=[open.values().next().value!];
    open.delete(queue[0]!);
    for(const index of queue){
      const i=index%xs.length;
      for(const next of [i>0?index-1:-1,i+1<xs.length?index+1:-1,index-xs.length,index+xs.length]){
        if(open.delete(next))queue.push(next);
      }
    }
    expect(open.size).toBe(0);
  });
});
