import { basics, clampPosition, parseLayout, sizes, type Layout, type Part, type Placement, type Point } from '@pixel-office/contracts';
import { furnitureId, product, type Furniture } from './catalog';
import type { Progress } from './progress';

export const designKey='pixel-office.designs.v1';
export const slots=3;
interface Design {name:string;plan:Layout}
interface Library {active:number;designs:(Design|null)[]}

export function partName({piece,family}:Placement){
  if(piece==='board'||piece==='island')return basics[piece];
  if(family)return product(furnitureId(piece,family))!.name;
  return basics[piece as keyof typeof basics];
}
export function personalLayout(plan:Layout,owned:string[]){
  const ids=new Set(owned);
  const result:Layout={items:plan.items.filter(({piece,family})=>!family||ids.has(piece+'-'+family))};
  if(plan.floor&&ids.has(furnitureId('floor',plan.floor)))result.floor=plan.floor;
  if(plan.walls&&ids.has(furnitureId('walls',plan.walls)))result.walls=plan.walls;
  return result;
}

export function readLibrary(raw:unknown,owned:string[]):Library{
  const {active,designs}=(raw??{}) as Library;
  const result:Library={active:-1,designs:[]};
  for(let i=0;i<slots;i++){
    const saved=Array.isArray(designs)?designs[i]:null;
    const plan=parseLayout(saved?.plan);
    const name=typeof saved?.name==='string'?saved.name.trim().slice(0,24):'';
    result.designs.push(plan?{name:name||'Oficina '+(i+1),plan:personalLayout(plan,owned)}:null);
  }
  if(Number.isInteger(active)&&result.designs[active])result.active=active;
  return result;
}

export class Designs {
  private library:Library;
  temporary=false;
  constructor(private progress:()=>Progress){
    this.library=readLibrary(null,[]);
    this.reload();
  }
  reload(){
    if(this.temporary)return;
    try{
      this.library=readLibrary(JSON.parse(localStorage.getItem(designKey)??'null'),this.progress().owned);
    }catch(error){
      if(!(error instanceof SyntaxError))this.temporary=true;
    }
  }
  get active(){return this.library.active;}
  get designs(){return this.library.designs;}
  get current(){return this.designs[this.active]?.plan;}
  save(index:number,design?:Design){
    const plan=design&&parseLayout(design.plan);
    if(design&&(!plan||!Number.isInteger(index)||index<0||index>=slots))return false;
    this.reload();
    if(design&&plan){
      const checked=personalLayout(plan,this.progress().owned);
      if(checked.items.length!==plan.items.length||checked.floor!==plan.floor||checked.walls!==plan.walls)return false;
      this.library.designs[index]={name:design.name.trim().slice(0,24)||'Oficina '+(index+1),plan:checked};
    }
    this.library.active=design?index:-1;
    if(!this.temporary){
      try{localStorage.setItem(designKey,JSON.stringify(this.library));}
      catch{this.temporary=true;}
    }
    return true;
  }
}

type Position=[Part,number,number];
const studio:Position[]=[
  ['board',404,25],['desk',156,84],['desk',264,84],['desk',156,166],['desk',264,166],
  ['island',26,89],['sofa',31,155],['coffee-table',43,203],['meeting',356,91],
  ['chair',356,114],['chair',436,114],['chair',356,150],['chair',436,150],
  ['pots',111,94],['pots',323,94],['pots',10,214],['pots',102,214],['pots',436,218]
];
const lounge:Position[]=[
  ['board',210,23],['sofa',49,88],['coffee-table',62,139],['pots',14,91],
  ['island',337,80],['desk',175,122],['desk',254,122],['pots',309,138],
  ['pots',99,208],['pots',345,208],['chair',73,185],['chair',383,155]
];
const extras:Position[]=[
  ['rugs',16,162],['rugs',349,112],['clock',148,8],['coffee',31,66],['fridge',105,26],
  ['shelf',212,39],['bookcase',147,35],['fan',371,42],['aquarium',66,77],['lava',48,190],
  ['art',301,13],['tools',84,13],['pendant',25,7],['pendant',54,7]
];
export function template(key:string,furniture:Furniture):Layout{
  if(key==='empty')return {items:[]};
  const plan:Layout={items:[],floor:furniture.floor,walls:furniture.walls};
  for(const [piece,x,y] of key==='lounge'?lounge:[...studio,...extras]){
    const family=piece==='island'||piece==='board'?undefined:furniture[piece];
    if(family||Object.hasOwn(basics,piece))plan.items.push({piece,family,...clampPosition(piece,x,y)});
  }
  return plan;
}

export function placeAt(piece:Part,center:Point,grid:boolean){
  const [w,h]=sizes[piece];
  const snap=(v:number)=>grid?Math.round(v/8)*8:v;
  return clampPosition(piece,snap(center.x-w/2),snap(center.y-h/2));
}
