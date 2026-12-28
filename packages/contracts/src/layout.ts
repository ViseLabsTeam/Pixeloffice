import type { Point, Rect, Scene } from './map';
import { overlaps } from './spatial';

export const families = {
  modern:'Moderna', rustic:'Rústica', medieval:'Medieval', future:'Futurista', cyber:'Ciberpunk'
};
export type Family=keyof typeof families;
export const basics={
  desk:'Escritorio',chair:'Silla',meeting:'Mesa de reunión',board:'Pizarrón',
  sofa:'Sofá', 'coffee-table':'Mesa de centro',island:'Barra de café',pots:'Planta'
};

// Positions are integer pixels in the 480 × 270 studio. Only the shared
// geometry below can create collision areas and interaction targets.
export const sizes={
  sofa:[82,43], 'coffee-table':[56,32], island:[86,48], pots:[32,38],
  desk:[60,58], chair:[24,28], meeting:[102,118], board:[61,57],
  clock:[32,27],coffee:[24,35],fan:[32,39],lava:[20,30],aquarium:[38,26],
  bookcase:[35,43],shelf:[58,17],tools:[22,27],art:[30,25],fridge:[26,52],
  pendant:[21,21], rugs:[111,85]
} as const;
export type Part=keyof typeof sizes;
export type Piece=Exclude<Part,'island'|'board'>|'floor'|'walls';
export type Placement=Point & {piece:Part;family?:Family};
export type Layout={items:Placement[];floor?:Family;walls?:Family};
export const maxPieces=80;
export const entrance={x:240,y:246};
const rect=(x:number,y:number,width:number,height:number):Rect=>({shape:'rect',x,y,width,height});
export const landing=rect(229,237,22,22);

const bases:Partial<Record<Part,Rect[]>>={
  sofa:[rect(2,16,78,24)],'coffee-table':[rect(2,12,52,17)],island:[rect(1,17,83,27)],
  pots:[rect(10,26,12,9)],desk:[rect(1,23,56,17),rect(17,40,20,17)],
  chair:[rect(1,12,20,16)],meeting:[rect(16,22,70,77),rect(26,12,50,10),rect(26,99,50,18)],
  board:[rect(5,41,51,14)],bookcase:[rect(0,30,35,13)],fridge:[rect(0,39,26,13)],
  fan:[rect(6,32,20,6)]
};
export function footprint(item:Placement){
  return (bases[item.piece]??[]).map(r=>rect(item.x+r.x,item.y+r.y,r.width,r.height));
}
const offsets:Partial<Record<Part,number>>={desk:32,sofa:30,'coffee-table':22,island:29,
  meeting:89,chair:20,pots:30,board:49,coffee:56,lava:43,aquarium:46};
export function depth({piece,y}:Placement){
  if(piece==='rugs')return -2;
  if(['clock','pendant','art','tools','shelf'].includes(piece))return -1;
  // Small accessories sit above a worktop, behind people standing in front.
  return y+(offsets[piece]??sizes[piece][1]-4);
}
export function clampPosition(piece:Part,x:number,y:number){
  const [width,height]=sizes[piece];
  const minY=piece==='rugs'?65:bases[piece]?Math.max(8,75-height):8;
  return {x:Math.max(10,Math.min(470-width,Math.round(x))),
    y:Math.max(minY,Math.min(259-height,Math.round(y)))};
}
export const blocksEntry=(item:Placement)=>footprint(item).some(r=>overlaps(r,landing));
const validFamily=(value:unknown):value is Family=>typeof value==='string'&&Object.hasOwn(families,value);

// Accept only known art and bounded positions, never client-supplied geometry.
// The personal inventory is checked locally. Guests only receive scenery.
export function parseLayout(raw:unknown):Layout|undefined{
  if(!raw||typeof raw!=='object')return;
  const source=raw as Layout;
  if(!Array.isArray(source.items)||source.items.length>maxPieces)return;
  const result:Layout={items:[]};
  for(const key of ['floor','walls'] as const){
    if(source[key]===undefined)continue;
    if(!validFamily(source[key]))return;
    result[key]=source[key];
  }
  let board=false;
  for(const record of source.items){
    if(!record||typeof record!=='object')return;
    const {piece,x,y,family}=record;
    if(typeof piece!=='string'||!Object.hasOwn(sizes,piece)||!Number.isInteger(x)||!Number.isInteger(y))return;
    const point=clampPosition(piece,x,y);
    if(point.x!==x||point.y!==y||blocksEntry(record))return;
    if(piece==='board'){
      if(board)return;
      board=true;
    }
    if(family===undefined){
      if(!Object.hasOwn(basics,piece))return;
      result.items.push({piece,x,y});
    }else{
      if(!validFamily(family)||piece==='island'||piece==='board')return;
      result.items.push({piece,x,y,family});
    }
  }
  return result;
}

const world=(r:Rect)=>rect(r.x*4,r.y*4,r.width*4,r.height*4);
export function layoutScene(base:Scene,plan:Layout):Scene{
  const scene:Scene={...base,sceneId:'custom',name:'Mi oficina',objects:[],interactions:[],
    spawnPoints:{entry:{x:entrance.x*4,y:entrance.y*4,direction:'up'}},
    colliders:base.colliders.filter(c=>['north-wall','west-border','east-border','south-border'].includes(c.colliderId))};
  let desk=0;
  plan.items.forEach((item,index)=>{
    for(const [i,r] of footprint(item).entries()){
      scene.colliders.push({colliderId:'item-'+index+'-'+i,area:world(r)});
    }
    const {piece,x,y}=item;
    if(piece==='desk'){
      desk++;
      scene.interactions.push({kind:'computer',hotspotId:'workstation-'+desk,label:'Escritorio '+desk,
        seat:{x:(x+27)*4,y:(y+29)*4},area:world(rect(x-5,y+38,70,31))});
    }else if(piece==='meeting'){
      scene.interactions.push({kind:'meeting',hotspotId:'meeting-'+index,label:'Reunión Scrum',
        area:world(rect(x-5,y+2,112,128))});
    }else if(piece==='board'){
      scene.board={...base.board,position:{x:x*4,y:y*4}};
      scene.interactions.push({kind:'board',hotspotId:'board',label:'Abrir el pizarrón',
        area:world(rect(x-4,y+39,69,35))});
    }
  });
  return scene;
}
