import { describe,expect,it } from 'vitest';
import { canOccupy, parseLayout, clampPosition, maxPieces, sizes, type Layout, type Part } from '@pixel-office/contracts';
import { demoMap } from '@pixel-office/contracts/demo';
import { personalLayout, readLibrary, template } from '../../apps/web/src/engine/designs';
import { catalog, pieceIds } from '../../apps/web/src/engine/catalog';
import { LocalWorld } from '../../apps/web/src/engine/world';

describe('creador de oficinas',()=>{
  it('acepta los cien desbloqueables, sus repeticiones y las tres plantillas',()=>{
    for(const item of catalog){
      if(item.category!=='furniture')continue;
      const {piece,family}=item;
      const layout:Layout={items:[]};
      if(piece==='floor'||piece==='walls')layout[piece]=family;
      else layout.items=[{piece,family,x:100,y:100},{piece,family,x:220,y:100}];
      expect(parseLayout(layout)).toEqual(layout);
      expect(personalLayout(layout,[item.id])).toEqual(layout);
      expect(personalLayout(layout,[])).toEqual({items:[]});
    }
    const installed=Object.fromEntries(pieceIds.map(p=>[p,'rustic']));
    for(const key of ['studio','lounge','empty']){
      const plan=template(key,installed);
      expect(parseLayout(plan)).toEqual(plan);
      expect(plan.items.length===0).toBe(key==='empty');
    }
    for(const piece of Object.keys(sizes) as Part[]){
      const {x,y}=clampPosition(piece,800,900);
      expect([x+sizes[piece][0],y+sizes[piece][1]]).toEqual([470,259]);
    }
  });
  it('descarta geometría inválida, duplicados del pizarrón y muebles que tapan la entrada',()=>{
    const board={piece:'board',x:30,y:22};
    for(const items of [[null],[{}],[{piece:'coffee',x:20,y:30}],[{...board,x:-100}],
      [{...board,y:3.1}],[{...board,piece:'toString'}],[board,board],[{...board,family:'future'}],
      [{...board,piece:'desk',family:'unknown'}],[{piece:'sofa',x:212,y:215}],
      Array(maxPieces+1).fill({piece:'chair',x:100,y:100})]){
      expect(parseLayout({items})).toBeUndefined();
    }
    expect(parseLayout({items:[],floor:'__proto__'})).toBeUndefined();
  });
  it('recupera diseños válidos sin otorgar compras ni aceptar una selección inexistente',()=>{
    const plan={items:[{piece:'desk',x:33,y:78},{piece:'clock',family:'rustic',x:105,y:22}],walls:'future'};
    const designs=[{name:' Casa ',plan},{name:'Otro',plan:{items:false}}];
    const saved=readLibrary({active:1,designs},['clock-rustic']);
    expect(saved.active).toBe(-1);
    expect(saved.designs).toEqual([{name:'Casa',plan:{items:plan.items}},null,null]);
    expect(readLibrary({active:0,designs},[]).designs[0]?.plan.items).toHaveLength(1);
  });
  it('mueve la física, las interacciones y la mascota sin cambiar el mapa original',()=>{
    const world=new LocalWorld(demoMap);
    const base=world.scene;
    world.setPet({kind:'dog',style:'classic',name:'Tom'});
    world.setLayout({items:[]});
    expect(world.scene.interactions).toHaveLength(0);
    const clear=()=>canOccupy(demoMap,world.scene,{x:480,y:540},world.colliders);
    expect(clear()).toBe(true);
    const pet=world.companion;
    world.setLayout({items:[{piece:'desk',x:100,y:100},{piece:'board',x:230,y:100},
      {piece:'meeting',x:350,y:100}]});
    expect(world.companion).not.toBe(pet);
    expect(clear()).toBe(false);
    expect(canOccupy(demoMap,world.scene,world.position,world.colliders)).toBe(true);
    world.position={x:508,y:640};
    expect(world.nearbyInteraction()).toMatchObject({kind:'computer',seat:{x:508,y:516}});
    world.position={x:980,y:640};
    expect(world.nearbyInteraction()?.kind).toBe('board');
    world.position={x:1400,y:640};
    expect(world.nearbyInteraction()?.kind).toBe('meeting');
    world.setLayout();
    expect(world.scene).toBe(base);
    expect(world.position).toEqual({x:960,y:648});
  });
});
