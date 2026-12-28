import './shop.css';
import { animated,categories,catalog,families,familyIds,pieces,pieceIds,type Item,type Category } from '../engine/catalog';
import { balance,buy,coinMs,furnish,type Wallet } from '../engine/progress';
import { preview,thumbnail } from '../rendering/shop-preview';
import type { AssetCache } from '../rendering/assets';
import type { Wardrobe } from './wardrobe';
import type { AudioMixer } from '../media/audio-mixer';
import { collectionKey } from './preferences';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const coins=(n:number)=>n===1?'1 moneda':n+' monedas';
const label=(item:Item)=>item.category==='furniture'?families[item.family]:categories[item.category];

export class Shop {
  private dialog=el<HTMLDialogElement>('shop');
  private filter=el<HTMLSelectElement>('shop-family');
  private piece=el<HTMLSelectElement>('shop-piece');
  private motionOnly=false;
  private previewTimer=0;
  private thumbnails=new Map<string,HTMLCanvasElement>();
  private reduced=matchMedia('(prefers-reduced-motion: reduce)');
  private button=el<HTMLButtonElement>('item-use');
  private category:Category='furniture';
  private ownedOnly=false;
  private selection?:Item;
  private inventory='';

  constructor(private wallet:Wallet,private wardrobe:Wardrobe,private audio:AudioMixer,
    private cache:AssetCache,private block:(open:boolean)=>void,signal:AbortSignal,
    private custom:()=>boolean,private place:(item:Extract<Item,{category:'furniture'}>)=>void){
    const options={signal};
    for(const family of familyIds)this.filter.add(new Option(families[family],family));
    for(const id of pieceIds)this.piece.add(new Option(pieces[id].label,id));
    for(const key of Object.keys(categories) as Category[]){
      const category=document.createElement('button');
      category.type='button';category.textContent=categories[key];category.dataset.category=key;
      category.addEventListener('click',()=>{
        this.category=key;
        this.list();
      },options);
      el('shop-categories').append(category);
    }
    this.filter.addEventListener('change',()=>this.list(),options);
    this.piece.addEventListener('change',()=>{
      if(this.piece.value)this.motionOnly=false;
      this.list();
    },options);
    el('shop-motion').addEventListener('click',()=>{
      this.motionOnly=!this.motionOnly;
      this.piece.value='';
      this.list();
    },options);
    el('shop-owned').addEventListener('click',()=>{
      this.ownedOnly=!this.ownedOnly;
      this.list(this.selection);
    },options);
    el('shop-open').addEventListener('click',()=>this.open(),options);
    el('shop-close').addEventListener('click',()=>this.dialog.close(),options);
    this.dialog.addEventListener('close',()=>{clearTimeout(this.previewTimer);this.block(false);},options);
    const resume=()=>{
      clearTimeout(this.previewTimer);
      if(this.dialog.open&&!document.hidden)this.select(this.selection);
    };
    document.addEventListener('visibilitychange',resume,options);
    this.reduced.addEventListener('change',resume,options);
    this.button.addEventListener('click',()=>void this.use(),options);
    signal.addEventListener('abort',()=>{clearTimeout(this.previewTimer);this.dialog.close();},{once:true});
    if(wallet.state.rain)audio.selectTrack('rain');
    let rain=wallet.state.rain;
    audio.addEventListener('change',()=>{
      const selected=audio.musicKind==='rain';
      if(selected!==rain){
        rain=selected;
        void wallet.update(state=>{state.rain=selected&&state.owned.includes('rain');});
      }
      if(this.dialog.open&&this.selection?.category==='music')this.details();
    },options);
    wallet.addEventListener('change',()=>this.refresh(),options);
    window.addEventListener('storage',event=>{
      if(this.dialog.open&&event.key===collectionKey)this.list(this.selection);
    },options);
    this.refresh();
  }

  enter(on:boolean){
    el('shop-open').hidden=!on;
    this.wallet.enter(on);
  }
  open(){
    if(this.dialog.open||el('shop-open').hidden)return;
    this.block(true);
    this.dialog.showModal();
    this.list(this.selection);
  }
  private refresh(){
    const {state,unavailable}=this.wallet;
    const total=balance(state);
    const minutes=Math.floor(state.usedMs/60_000);
    const left=Math.ceil((coinMs-state.usedMs%coinMs)/60_000);
    el('coin-count').textContent=String(total);
    el('shop-balance').textContent=String(total);
    el('shop-time').textContent=Math.floor(minutes/60)+' h '+minutes%60+' min';
    el('shop-next').textContent='Próxima en '+left+' min';
    const progress=el<HTMLProgressElement>('coin-progress');
    progress.max=coinMs;progress.value=state.usedMs%coinMs;
    el('shop-save').textContent=unavailable?'Sin almacenamiento. Solo se guarda en esta pestaña.':'Guardado en este navegador.';
    el('music-rain').hidden=!state.owned.includes('rain');
    const inventory=JSON.stringify([state.owned,state.furniture]);
    if(this.dialog.open){
      if(inventory!==this.inventory)this.list(this.selection);
      else this.details();
    }
    this.inventory=inventory;
  }
  private active(item:Item){
    if(item.category==='furniture')return !this.custom()&&this.wallet.state.furniture[item.piece]===item.family;
    if(item.category==='music')return this.audio.musicKind==='rain';
    return this.wardrobe.wearing(item);
  }
  private list(preferred?:Item){
    const grid=el('shop-items');
    const scroll=preferred?grid.scrollTop:0;
    const focused=document.activeElement instanceof HTMLElement?document.activeElement.dataset.item:undefined;
    this.filter.hidden=this.piece.hidden=el('shop-motion').hidden=this.category!=='furniture';
    el('shop-motion').setAttribute('aria-pressed',String(this.motionOnly));
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-category]'))
      button.setAttribute('aria-pressed',String(button.dataset.category===this.category));
    el('shop-owned').setAttribute('aria-pressed',String(this.ownedOnly));
    const visibleItems=catalog.filter(item=>item.category===this.category&&
      (item.category!=='furniture'||(
        (!this.filter.value||item.family===this.filter.value)&&
        (!this.piece.value||item.piece===this.piece.value)&&
        (!this.motionOnly||animated(item.piece))))&&
      (!this.ownedOnly||this.wallet.state.owned.includes(item.id)));
    el('shop-total').textContent=visibleItems.length===1?'1 artículo':visibleItems.length+' artículos';
    grid.replaceChildren();
    for(const item of visibleItems){
      const button=document.createElement('button');
      button.type='button';button.dataset.item=item.id;
      const name=document.createElement('strong');
      name.textContent=item.name;
      const info=document.createElement('span');
      const owned=this.wallet.state.owned.includes(item.id);
      info.textContent=(item.category==='furniture'?label(item)+' · ':'')+
        (this.active(item)?'En uso':owned?'Comprado':coins(item.price));
      if(item.category==='furniture'&&animated(item.piece))button.dataset.motion='';
      const image=this.thumbnails.get(item.id)??thumbnail(this.cache,item,this.wardrobe.pet.style,garment=>this.wardrobe.preview(garment));
      if(item.category==='furniture')this.thumbnails.set(item.id,image);
      image.setAttribute('aria-hidden','true');
      button.append(image,name,info);
      button.addEventListener('click',()=>this.select(item));
      grid.append(button);
      if(focused===item.id)button.focus({preventScroll:true});
    }
    if(!visibleItems.length)grid.textContent='Todavía no compraste artículos de este grupo. Desactivá «Mis compras» para ver el catálogo.';
    this.select(preferred&&visibleItems.includes(preferred)?preferred:visibleItems[0]);
    grid.scrollTop=scroll;
  }
  private select(item?:Item){
    clearTimeout(this.previewTimer);
    this.selection=item;
    const scene=el<HTMLCanvasElement>('shop-scene');
    scene.hidden=this.button.hidden=!item;
    if(!item){
      el('item-name').textContent='Sin compras';
      el('item-note').textContent=el('item-type').textContent='';
      return;
    }
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-item]')){
      const chosen=button.dataset.item===item.id;
      button.setAttribute('aria-pressed',String(chosen));
      if(!chosen)continue;
      const paint=preview(scene,this.cache,this.wallet.state.furniture,item,button.querySelector('canvas')!);
      if(paint){
        const tick=()=>{
          if(!this.dialog.open||document.hidden)return;
          const now=Date.now();
          paint(now,this.reduced.matches);
          this.previewTimer=window.setTimeout(tick,this.reduced.matches?60000-now%60000:100);
        };
        tick();
      }
    }
    el('item-type').textContent=item.category==='furniture'?'Familia '+label(item):label(item);
    el('item-name').textContent=item.name;
    this.details();
  }
  private details(){
    const item=this.selection;
    if(!item)return;
    const {state}=this.wallet;
    const active=this.active(item);
    const playing=this.audio.musicPlaying||this.audio.musicLoading;
    const notes={
      furniture:item.category==='furniture'?(this.custom()?'Agregalo a tu diseño desde el creador de oficinas.':pieces[item.piece].location):'',
      skin:'También podés elegir esta skin en Perfil.',
      clothing:'Combiná la prenda con tu avatar y cambiá sus colores en el editor.',
      pet:'Usá P en la oficina para elegir su nombre y estilo.',
      music:'Lo-fi instrumental · 1:04. Ajustá el volumen en Música.'
    };
    let note=notes[item.category];
    this.button.disabled=false;
    if(!state.owned.includes(item.id)){
      const missing=item.price-balance(state);
      this.button.textContent='Comprar · '+item.price;
      this.button.disabled=missing>0;
      if(missing>0)note=(missing===1?'Te falta ':'Te faltan ')+coins(missing)+'. '+note;
    }else if(item.category==='furniture'&&this.custom()){
      this.button.textContent='Colocar';
    }else if(item.category==='music'){
      this.button.textContent=active&&playing?'Pausar':'Reproducir';
      if(active&&this.audio.musicError)note=this.audio.musicError;
    }else if(active){
      const removable=item.category==='furniture'||item.category==='clothing';
      this.button.textContent=removable?'Quitar':'En uso';
      this.button.disabled=!removable;
    }else this.button.textContent='Usar';
    if(el('item-note').textContent!==note)el('item-note').textContent=note;
  }
  private async use(){
    const item=this.selection;
    if(!item||this.button.disabled)return;
    const {wallet,audio}=this;
    if(!wallet.state.owned.includes(item.id)){
      this.button.disabled=true;
      const ok=await wallet.update(state=>buy(state,item.id));
      if(ok&&this.selection===item)el('item-note').textContent='¡Ya es tuyo! Podés usarlo cuando quieras.';
      return;
    }
    if(item.category==='furniture'){
      if(this.custom()){
        this.dialog.close();
        this.place(item);
        return;
      }
      await wallet.update(state=>furnish(state,item.id));
      return;
    }else if(item.category==='music'){
      audio.selectTrack('rain');
      if(audio.musicPlaying||audio.musicLoading)audio.pauseMusic();
      else void audio.playMusic();
    }else this.wardrobe.equip(item);
    this.list(item);
  }
}
