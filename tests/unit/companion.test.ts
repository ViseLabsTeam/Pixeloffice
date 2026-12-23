import { describe,expect,it } from 'vitest';
import { overlaps,worldRect,type Point } from '@pixel-office/contracts';
import { demoMap } from '@pixel-office/contracts/demo';
import { LocalWorld } from '../../apps/web/src/engine/world';
import { petFeet, petStyles } from '../../apps/web/src/engine/companion';
import { parseCollection } from '../../apps/web/src/ui/preferences';
import { models } from '../../apps/web/src/avatar/art';

describe('colección local',()=>{
  it('descarta los diseños duplicados o inválidos sin perder los demás',()=>{
    const entry={id:'custom',name:'Sol',look:models[0]!.look};
    const saved=parseCollection({avatarId:'custom',avatars:[null,entry,entry,{...entry,id:'custom-1',look:null},
      {...entry,id:'bruno'},{...entry,id:'custom-2',name:'  Eva  '}],pet:{kind:'invalid'}});
    expect(saved.avatars.map(a=>a.name)).toEqual(['Sol','Eva']);
    expect(saved.pet).toEqual({kind:'cat',name:'Miga',style:'classic'});
  });
  it('conserva los estilos conocidos y recupera el clásico en colecciones anteriores o dañadas',()=>{
    const pet={kind:'dog',name:'Tilo'};
    for(const style of petStyles)expect(parseCollection({pet:{...pet,style}}).pet).toEqual({...pet,style});
    for(const style of [undefined,'toString',null,42])
      expect(parseCollection({pet:{...pet,style}}).pet).toEqual({...pet,style:'classic'});
  });
});

describe('mascota en la oficina',()=>{
  it('descansa a ambos lados de los cuatro puestos sin atravesar los muebles',()=>{
    const world=new LocalWorld(demoMap);
    for(const desk of world.scene.interactions){
      if(desk.kind!=='computer')continue;
      for(const side of [-1,0,1]){
        const start={x:desk.seat.x+side*64,y:desk.seat.y+(side?72:124)};
        world.position=start;
        world.setPet({kind:side===1?'cat':'dog',name:'Sol',style:'snow'});
        const pet=world.companion!;
        world.useDesk(desk);
        for(let i=0;i<50;i++){
          world.step({x:0,y:1},1/30);
          expect(world.position).toEqual(start);
          expect(world.colliders.some(r=>overlaps(r,worldRect(petFeet,pet.position)))).toBe(false);
        }
        expect(pet.sleeping).toBe(true);
        expect(pet.position).toEqual({x:desk.seat.x+(side||1)*100,y:desk.seat.y+120});
        world.useDesk();
        world.step({x:0,y:1},1/30);
        expect(pet.sleeping).toBe(false);
        expect(world.position.y).toBeGreaterThan(start.y);
      }
    }
  });
  it('sigue al dueño sin modificar su movimiento ni cortar esquinas',()=>{
    const player=new LocalWorld(demoMap),reference=new LocalWorld(demoMap);
    player.setPet({kind:'cat',name:'Miga',style:'classic'});
    const pet=player.companion!;
    const path:[Point,number][]=[
      [{x:-1,y:0},90],[{x:0,y:-1},54],[{x:1,y:0},23],[{x:0,y:1},35],
      [{x:1,y:0},168],[{x:0,y:-1},50],[{x:1,y:0},45],[{x:-1,y:1},76],
      [{x:-1,y:0},83],[{x:1,y:0},15],[{x:0,y:1},30],[{x:0,y:0},27]
    ];
    let seed=582;
    for(let n=0;n<240;n++){
      seed=(seed*16807)%2147483647;
      path.push([{x:seed%3-1,y:Math.floor(seed/3)%3-1},seed%25+1]);
    }
    for(const [direction,count] of path)for(let tick=0;tick<count;tick++){
      const dt=[1/30,1/60,0.1][tick%3]!;
      const prev=pet.position;
      player.step(direction,dt);
      reference.step(direction,dt);
      expect(player.position).toEqual(reference.position);
      expect(Math.hypot(pet.position.x-prev.x,pet.position.y-prev.y)).toBeLessThanOrEqual(dt*320+0.01);
      expect(Math.hypot(pet.position.x-player.position.x,pet.position.y-player.position.y)).toBeLessThan(81);
      const paws=worldRect(petFeet,pet.position);
      expect(player.colliders.find(o=>overlaps(paws,o))).toBeUndefined();
    }
  });
  it('reacciona, vuelve al reposo y permite desactivar la compañía',()=>{
    const world=new LocalWorld(demoMap);
    world.setPet({kind:'dog',name:'Tilo',style:'gala'});
    for(const action of ['play','pet','feed'] as const){
      world.companion!.react(action);
      expect(world.companion!.action).toBe(action);
      for(let i=0;i<60;i++)world.step({x:0,y:0},1/30);
      expect(world.companion!.action).toBeUndefined();
    }
    world.setPet({kind:'none',name:'Tilo',style:'gala'});
    expect(world.companion).toBeUndefined();
  });
});
