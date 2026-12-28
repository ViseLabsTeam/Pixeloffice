import './designer.css';
import { basics, blocksEntry, clampPosition, families, landing, maxPieces, sizes,
  type Family, type Layout, type Part, type Point } from '@pixel-office/contracts';
import { animated, catalog, familyIds, type Item } from '../engine/catalog';
import { Designs, partName, placeAt, template } from '../engine/designs';
import type { Wallet } from '../engine/progress';
import type { AssetCache } from '../rendering/assets';
import { LayoutArt, layoutDelay, sortedItems } from '../rendering/layout-art';
import { furnitureIcon } from '../rendering/shop-preview';
import { el, node } from './work-elements';

type Product=Extract<Item,{category:'furniture'}>;
type Choice={piece:Part|'walls'|'floor';family?:Family};
type Snapshot={plan:Layout;selected:number};
const select=(id:string)=>el<HTMLSelectElement>('design-'+id);
const button=(id:string)=>el<HTMLButtonElement>('design-'+id);
const arrows:Record<string,Point>={
  ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowRight:{x:1,y:0},ArrowLeft:{x:-1,y:0}
};

export class Designer {
  private dialog=el<HTMLDialogElement>('designer');
  private canvas=el<HTMLCanvasElement>('design-plan');
  private name=el<HTMLInputElement>('office-name');
  private art:LayoutArt;
  private reduced=matchMedia('(prefers-reduced-motion: reduce)');
  private timer=0;
  private plan:Layout={items:[]};
  private selected=-1;
  private past:Snapshot[]=[];
  private future:Snapshot[]=[];
  private drag?:{id:number;dx:number;dy:number;before:Snapshot};
  private fromShelf?:Choice;
  private grid=false;
  private paletteKey='';
  private slot=0;
  private initial='';
  private get current(){return this.plan.items[this.selected];}

  constructor(private cache:AssetCache,private wallet:Wallet,private designs:Designs,
    private hooks:{block:(on:boolean)=>void;shared:()=>boolean;apply:()=>void},signal:AbortSignal){
    this.art=new LayoutArt(cache);
    const click=(id:string,action:()=>void)=>button(id).addEventListener('click',action,{signal});
    click('open',()=>this.open());
    click('save',()=>this.save());
    click('original',()=>{
      if(!this.discard())return;
      designs.save(-1);this.finish();
    });
    click('close',()=>{if(this.discard())this.dialog.close();});
    click('undo',()=>this.travel(this.past,this.future));
    click('redo',()=>this.travel(this.future,this.past));
    click('grid',()=>{this.grid=!this.grid;this.refresh();});
    click('copy',()=>this.copy());
    click('remove',()=>this.remove());
    for(const key of familyIds)select('filter').add(new Option(families[key],key));
    select('filter').addEventListener('change',()=>{el('design-items').scrollTop=0;this.inventory();},{signal});
    select('layers').addEventListener('change',()=>{
      this.selected=Number(select('layers').value);this.refresh();
    },{signal});
    select('template').addEventListener('change',()=>{
      this.record();
      this.plan=template(select('template').value,wallet.state.furniture);
      select('template').value='';
      this.selected=-1;this.refresh();
    },{signal});
    select('slot').addEventListener('change',()=>{
      if(this.discard())this.load(Number(select('slot').value));
      else select('slot').value=String(this.slot);
    },{signal});
    this.dialog.addEventListener('cancel',e=>{if(!this.discard())e.preventDefault();},{signal});
    this.dialog.addEventListener('close',()=>{
      clearTimeout(this.timer);this.drag=undefined;this.fromShelf=undefined;hooks.block(false);
    },{signal});
    this.dialog.addEventListener('keydown',e=>this.key(e),{signal});
    this.canvas.addEventListener('pointerdown',e=>this.begin(e),{signal});
    this.canvas.addEventListener('pointermove',e=>this.move(e),{signal});
    this.canvas.addEventListener('pointerup',e=>this.end(e),{signal});
    this.canvas.addEventListener('lostpointercapture',e=>this.end(e,true),{signal});
    this.canvas.addEventListener('dragover',e=>{if(this.fromShelf)e.preventDefault();},{signal});
    this.canvas.addEventListener('drop',e=>{
      e.preventDefault();
      if(this.fromShelf)this.add(this.fromShelf,this.point(e));
      this.fromShelf=undefined;
    },{signal});
    document.addEventListener('visibilitychange',()=>this.paint(),{signal});
    this.reduced.addEventListener('change',()=>this.paint(),{signal});
    signal.addEventListener('abort',()=>{clearTimeout(this.timer);this.dialog.close();},{once:true});
  }

  open(item?:Product){
    if(this.dialog.open||button('open').hidden)return;
    this.designs.reload();
    this.hooks.block(true);
    this.dialog.showModal();
    select('filter').value='all';
    el('design-items').scrollTop=0;
    this.load(Math.max(0,this.designs.active));
    if(item&&this.wallet.state.owned.includes(item.id))this.add(item);
  }
  private load(slot:number){
    this.slot=slot;
    const design=this.designs.designs[slot];
    this.plan=design?.plan??{items:[]};
    this.name.value=design?.name??'Oficina '+(slot+1);
    this.selected=-1;this.past=[];this.future=[];
    this.initial=this.signature();
    select('slot').replaceChildren(...this.designs.designs.map((entry,i)=>
      new Option((i+1)+' · '+(entry?.name??'Desde cero'),String(i))));
    select('slot').value=String(slot);
    this.refresh();
  }
  private signature(){return JSON.stringify([this.name.value,this.plan]);}
  private discard(){
    return this.initial===this.signature()||window.confirm('¿Descartar los cambios sin guardar de esta oficina?');
  }
  private finish(){
    this.hooks.apply();this.dialog.close();
  }
  private save(){
    if(this.plan.items.some(blocksEntry))return;
    if(this.designs.save(this.slot,{name:this.name.value,plan:this.plan}))this.finish();
    else el('design-help').textContent='Revisá las piezas y tus compras antes de guardar.';
  }
  private snapshot():Snapshot{return {plan:this.plan,selected:this.selected};}
  private record(before=this.snapshot()){
    this.past.push(before);
    if(this.past.length>100)this.past.shift();
    this.future=[];
  }
  private travel(from:Snapshot[],to:Snapshot[]){
    const previous=from.pop();
    if(!previous)return;
    to.push(this.snapshot());
    this.plan=previous.plan;this.selected=previous.selected;this.refresh();
  }
  private add({piece,family}:Choice,where?:Point){
    if(piece==='floor'||piece==='walls'){
      this.record();
      this.plan={...this.plan,[piece]:this.plan[piece]===family?undefined:family};
      this.refresh();
      return;
    }
    if(piece==='board'){
      const index=this.plan.items.findIndex(i=>i.piece==='board');
      if(index!==-1){
        this.selected=index;
        if(where){this.record();this.replace(placeAt(piece,where,this.grid));}
        this.refresh();return;
      }
    }
    if(this.plan.items.length>=maxPieces){
      el('design-help').textContent='Ya hay '+maxPieces+' piezas. Quitá una para hacer lugar.';
      return;
    }
    this.record();
    const wall=['clock','shelf','pendant','tools','art'].includes(piece);
    let center=where??{x:240,y:wall?34:146};
    let pos=placeAt(piece,center,this.grid);
    for(let i=0;!where&&i<40&&this.plan.items.some(p=>p.x===pos.x&&p.y===pos.y);i++){
      center={x:40+(center.x+sizes[piece][0]-32)%400,y:center.x>370?center.y+32:center.y};
      pos=placeAt(piece,center,this.grid);
    }
    this.selected=this.plan.items.length;
    this.plan={...this.plan,items:[...this.plan.items,{piece,family,...pos}]};
    this.refresh();
  }
  private copy(){
    const p=this.current;
    if(!p||p.piece==='board')return;
    const [w,h]=sizes[p.piece];
    this.add(p,{x:p.x+w/2+(p.x+2*w+8<=470?w+8:-w-8),y:p.y+h/2});
  }
  private remove(){
    if(!this.current)return;
    this.record();
    this.plan={...this.plan,items:this.plan.items.filter((_,index)=>index!==this.selected)};
    this.selected=-1;this.refresh();
  }
  private replace(point:Point){
    this.plan={...this.plan,items:this.plan.items.map((item,i)=>i===this.selected?{...item,...point}:item)};
  }
  private key(event:KeyboardEvent){
    if(event.target===this.name||event.target instanceof HTMLSelectElement||this.drag)return;
    const key=event.key;
    if(event.ctrlKey||event.metaKey){
      if(key.toLowerCase()==='z'||key.toLowerCase()==='y'){
        event.preventDefault();
        if(event.shiftKey||key.toLowerCase()==='y')this.travel(this.future,this.past);
        else this.travel(this.past,this.future);
      }
      return;
    }
    const p=this.current,delta=arrows[key];
    if(key==='Delete'||key==='Backspace'){event.preventDefault();this.remove();}
    else if(p&&delta){
      event.preventDefault();this.record();
      const step=this.grid||event.shiftKey?8:1;
      this.replace(clampPosition(p.piece,p.x+delta.x*step,p.y+delta.y*step));this.refresh();
    }
  }
  private point(e:MouseEvent){
    const bounds=this.canvas.getBoundingClientRect();
    return {x:(e.clientX-bounds.left)*480/bounds.width,y:(e.clientY-bounds.top)*270/bounds.height};
  }
  private begin(e:PointerEvent){
    if(e.button!==0||this.drag)return;
    e.preventDefault();
    this.canvas.focus({preventScroll:true});
    const pos=this.point(e);
    const hit=sortedItems(this.plan).reverse().find(item=>{
      if(item.piece==='rugs'&&this.current&&this.current.piece!=='rugs')return false;
      const [w,h]=sizes[item.piece];
      return pos.x>=item.x&&pos.x<item.x+w&&pos.y>=item.y&&pos.y<item.y+h;
    });
    if(hit)this.selected=this.plan.items.indexOf(hit);
    const p=this.current;
    if(!p)return;
    const [w,h]=sizes[p.piece];
    this.drag={id:e.pointerId,dx:hit?pos.x-p.x:w/2,dy:hit?pos.y-p.y:h/2,before:this.snapshot()};
    this.canvas.setPointerCapture(e.pointerId);
    if(!hit)this.move(e);
    this.paint();
  }
  private move(e:PointerEvent){
    if(!this.drag||e.pointerId!==this.drag.id||!this.current)return;
    const {x,y}=this.point(e),{dx,dy}=this.drag;
    const snap=(n:number)=>this.grid?Math.round(n/8)*8:n;
    this.replace(clampPosition(this.current.piece,snap(x-dx),snap(y-dy)));this.paint();
  }
  private end(e:PointerEvent,cancel=false){
    if(!this.drag||e.pointerId!==this.drag.id)return;
    const {before}=this.drag;
    this.drag=undefined;
    if(cancel)this.plan=before.plan;
    else if(this.plan!==before.plan)this.record(before);
    this.refresh();
  }

  private inventory(){
    const list=el('design-items'),scroll=list.scrollTop;
    const filter=select('filter').value;
    const key=JSON.stringify([filter,this.wallet.state.owned,this.plan.floor,this.plan.walls]);
    if(this.paletteKey===key)return;
    this.paletteKey=key;
    list.replaceChildren();
    const card=(choice:Choice,title:string,id:string)=>{
      const {piece,family}=choice;
      const finish=piece==='walls'||piece==='floor';
      const b=node('button');b.type='button';b.dataset.part=id;
      const thumb=node('canvas');thumb.width=104;thumb.height=64;
      const ctx=thumb.getContext('2d')!;
      ctx.imageSmoothingEnabled=false;
      if(finish&&family){
        const image=furnitureIcon(this.cache,piece,family);
        ctx.drawImage(image,0,0,104,64);
        b.setAttribute('aria-pressed',String(this.plan[piece]===family));
      }else if(!finish){
        const [w,h]=sizes[piece],scale=Math.min(96/w,60/h);
        ctx.translate(Math.floor((104-w*scale)/2),Math.floor((64-h*scale)/2));
        this.art.paint(ctx,{piece,family,x:0,y:0},scale,Date.now(),true);
        b.draggable=true;
        b.ondragstart=event=>{this.fromShelf=choice;event.dataTransfer?.setData('text/plain',title);};
        b.ondragend=()=>{this.fromShelf=undefined;};
      }
      b.append(thumb,node('strong',title),node('span',family?families[family]:'Básico'));
      b.onclick=()=>this.add(choice);
      list.append(b);
    };
    const owned=new Set(this.wallet.state.owned);
    for(const item of catalog){
      if(item.category!=='furniture'||!owned.has(item.id))continue;
      const {piece,family}=item;
      if(filter==='all'||filter==='owned'||filter===family||filter==='motion'&&animated(piece)||
        filter==='surface'&&(piece==='floor'||piece==='walls'))card(item,item.name,item.id);
    }
    if(filter==='basic'||filter==='all'){
      for(const piece of Object.keys(basics) as (keyof typeof basics)[])card({piece},basics[piece],piece);
    }
    if(!list.children.length)list.append(node('p','Todavía no hay piezas de este grupo. Desbloquealas en la tienda.'));
    list.scrollTop=scroll;
  }
  private refresh(){
    const {items}=this.plan;
    const blocked=items.some(blocksEntry);
    button('undo').disabled=!this.past.length;
    button('redo').disabled=!this.future.length;
    button('copy').disabled=!this.current||this.current.piece==='board'||items.length>=maxPieces;
    button('remove').disabled=!this.current;
    button('grid').setAttribute('aria-pressed',String(this.grid));
    button('save').disabled=blocked;
    button('save').textContent=this.hooks.shared()?'Guardar para después':'Guardar y usar';
    select('layers').replaceChildren(new Option('Sin selección','-1'),...items.map((p,i)=>new Option((i+1)+' · '+partName(p),String(i))));
    select('layers').value=String(this.selected);
    el('design-count').textContent=items.length+' / '+maxPieces;
    el('design-help').dataset.error=String(blocked);
    el('design-help').textContent=blocked?'Dejá libre la entrada marcada en rojo.':this.current?
      'Arrastrá para mover, tocá un lugar libre o usá las flechas.':'Elegí una pieza del inventario y arrastrala en el plano.';
    el('design-note').textContent=this.hooks.shared()?'El plano de la sala actual se mantiene hasta que salgas.':
      this.designs.temporary?'Sin almacenamiento. Solo se guarda en esta pestaña.':
      'Guardado local. Al crear una sala, el equipo verá esta distribución.';
    this.inventory();
    this.paint();
  }
  private paint(){
    clearTimeout(this.timer);
    if(!this.dialog.open||document.hidden)return;
    const ctx=this.canvas.getContext('2d')!,now=Date.now(),still=this.reduced.matches;
    ctx.setTransform(3,0,0,3,0,0);ctx.imageSmoothingEnabled=false;
    ctx.drawImage(this.art.floor(this.plan),0,0);
    if(this.grid){
      ctx.fillStyle='#27354c40';
      for(let x=16;x<470;x+=8)ctx.fillRect(x,8,0.5,251);
      for(let y=8;y<259;y+=8)ctx.fillRect(10,y,460,0.5);
    }
    const {x,y,width,height}=landing;
    for(const item of sortedItems(this.plan))this.art.paint(ctx,item,1,now,still);
    const blocked=this.plan.items.some(blocksEntry);
    ctx.fillStyle=blocked?'#a51e3ac0':'#1a3d42a8';ctx.fillRect(x,y,width,height);
    ctx.fillStyle=blocked?'#ff9a92':'#afffcb';
    for(let i=0;i<6;i++)ctx.fillRect(x+10-i,y+6+i,2+i*2,1);
    ctx.fillRect(x+9,y+12,4,5);
    const current=this.current;
    if(current){
      const [w,h]=sizes[current.piece];
      ctx.strokeStyle='#183345';ctx.lineWidth=2;
      ctx.strokeRect(current.x-1,current.y-1,w+2,h+2);
      ctx.strokeStyle=blocksEntry(current)?'#ff8273':'#a1ffcb';ctx.lineWidth=1;
      ctx.strokeRect(current.x-1,current.y-1,w+2,h+2);
      ctx.fillStyle=ctx.strokeStyle;
      for(const dx of [-1,w+1])for(const dy of [-1,h+1])ctx.fillRect(current.x+dx-2,current.y+dy-2,4,4);
    }
    this.timer=window.setTimeout(()=>this.paint(),layoutDelay(this.plan,now,still));
  }
}
