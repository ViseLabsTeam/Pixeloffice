import './wardrobe.css';
import { type MapBundle, type AvatarModel } from '@pixel-office/contracts';
import { models, type Appearance } from '../avatar/art';
import { avatarCanvas, paintPreview } from '../avatar/atlas';
import { petStyles, type PetAction, type PetConfig, type PetStyle } from '../engine/companion';
import { petPortrait } from '../rendering/pet';
import { collectionKey, loadCollection, saveCollection, shortName, type SavedAvatar } from './preferences';
import { AvatarEditor } from './avatar-editor';
import { clothes, pets, skins, type Item, type Clothing } from '../engine/catalog';
import type { Wallet } from '../engine/progress';

interface Callbacks {
  select:(model:AvatarModel,look:Appearance,atlas?:HTMLCanvasElement)=>void;
  pet:(config:PetConfig,action?:PetAction)=>void;
  blocked:(on:boolean)=>void;
}
const petLabels={cat:'Gato',dog:'Perro',bunny:'Conejo',panda:'Panda',none:'Sin mascota'};
const styleLabels={classic:'Clásico',gala:'Gala',snow:'Nieve',bloom:'Flor',royal:'Corona'};
function portrait(look:Appearance){
  const canvas=document.createElement('canvas');
  paintPreview(canvas,avatarCanvas(look,true));
  return canvas;
}

export class Wardrobe {
  private readonly saved=loadCollection();
  private readonly petDialog=document.querySelector<HTMLDialogElement>('#pet-dialog')!;
  private readonly petName=document.querySelector<HTMLInputElement>('#pet-name')!;
  private readonly editor:AvatarEditor;
  private editing?:SavedAvatar;
  private petKind:PetConfig['kind']='cat';
  private petStyle:PetStyle='classic';
  private inOffice=false;

  constructor(private map:MapBundle, private callbacks:Callbacks, signal:AbortSignal,private wallet:Wallet) {
    this.editor=new AvatarEditor((look,name,copy)=>{
      const collection=this.saved.data;
      const original=copy?undefined:collection.avatars.find(a=>a.id===this.editing?.id);
      const label=shortName(name,'Avatar '+(collection.avatars.length+1));
      const id=original?.id??(collection.avatars.length?'custom-'+crypto.getRandomValues(new Uint32Array(3)).join('-'):'custom');
      if(original){
        original.name=label;original.look=look;
      }else{
        const copyName=copy && this.editing?.name===label?label.slice(0,10)+' copia':label;
        collection.avatars.unshift({id,name:copyName,look});
      }
      collection.avatarId=id;
      delete collection.outfit;
      this.persist();this.render();
    },()=>{
      const collection=this.saved.data;
      collection.avatars=collection.avatars.filter(a=>a.id!==this.editing?.id);
      collection.avatarId=collection.avatars[0]?.id??models[0]!.id;
      delete collection.outfit;
      this.persist();this.render();
    },signal,(part,id)=>{
      const item=part==='top'?clothes.find(item=>item.top===id):
        part==='ears'?skins.find(item=>item.look.ears===id):undefined;
      return !item||this.owns(item);
    });
    for(const button of document.querySelectorAll('.edit-avatar')){
      button.addEventListener('click',()=>{
        const {avatars,avatarId}=this.saved.data;
        this.editing=avatars.find(a=>a.id===avatarId);
        const look=this.currentLook();
        this.editor.open(look,this.editing?.name??(avatars.length?'Avatar '+(avatars.length+1):'Mío'),!!this.editing);
      },{signal});
    }
    for(const group of document.querySelectorAll('.avatar-picker')){
      group.addEventListener('click',e=>{
        const item=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-avatar]');
        if(!item)return;
        this.saved.data.avatarId=item.dataset.avatar!;
        delete this.saved.data.outfit;
        this.persist();this.select();
      },{signal});
    }
    this.setupPet(signal);
    let inventory=wallet.state.owned.join();
    wallet.addEventListener('change',()=>{
      if(inventory===wallet.state.owned.join())return;
      inventory=wallet.state.owned.join();
      this.render();
      this.callbacks.pet(this.pet);
    },{signal});
    window.addEventListener('storage',event=>{
      if(event.key!==collectionKey&&event.key!==null)return;
      Object.assign(this.saved,loadCollection());
      this.render();
      this.callbacks.pet(this.pet);
    },{signal});
    signal.addEventListener('abort',()=>this.petDialog.close(),{once:true});
    this.render();
    callbacks.pet(this.pet);
  }

  private owns(item:Item){return this.wallet.state.owned.includes(item.id);}
  get pet(){
    const pet=this.saved.data.pet;
    const extra=pets.find(item=>item.kind===pet.kind);
    return extra&&!this.owns(extra)?{...pet,kind:'cat' as const}:pet;
  }
  private get designs(){
    return [...this.saved.data.avatars,...skins.filter(item=>this.owns(item))];
  }
  private currentLook(){
    const {avatarId,outfit}=this.saved.data;
    const base=this.designs.find(a=>a.id===avatarId)??models.find(a=>a.id===avatarId)??models[0]!;
    const piece=clothes.find(item=>item.top===outfit&&this.owns(item));
    return piece?{...base.look,top:piece.top,...piece.colors}:base.look;
  }
  preview(item:Clothing){
    return {...this.currentLook(),top:item.top,...item.colors};
  }
  wearing(item:Item){
    if(item.category==='pet')return item.kind===this.pet.kind;
    if(item.category==='skin')return item.id===this.saved.data.avatarId;
    return item.category==='clothing'&&item.top===this.saved.data.outfit;
  }
  equip(item:Item){
    if(!this.owns(item))return;
    const data=this.saved.data;
    if(item.category==='skin'){
      data.avatarId=item.id;
      delete data.outfit;
    }
    if(item.category==='clothing')data.outfit=this.wearing(item)?undefined:item.top;
    if(item.category==='pet')data.pet={...data.pet,kind:item.kind};
    this.persist();this.render();
    if(item.category==='pet')this.callbacks.pet(this.pet);
  }

  private persist(){
    this.saved.unavailable=!saveCollection(this.saved.data);
    this.warn();
  }
  private warn(){
    for(const note of document.querySelectorAll<HTMLElement>('.save-warning'))note.hidden=!this.saved.unavailable;
  }
  private render(){
    this.warn();
    const pet=this.pet;
    for(const item of pets){
      this.petDialog.querySelector<HTMLButtonElement>('[data-kind="'+item.kind+'"]')!.hidden=!this.owns(item);
    }
    for(const group of document.querySelectorAll<HTMLElement>('.avatar-picker')){
      group.replaceChildren();
      for(const {id,name,look} of [...this.designs,...models.map(m=>({...m,name:m.label}))]){
        const button=document.createElement('button');
        button.type='button';button.dataset.avatar=id;
        const sprite=document.createElement('span');
        const label=document.createElement('strong');
        sprite.append(portrait(look));label.textContent=name;button.title=name;
        button.append(sprite,label);group.append(button);
      }
    }
    for(const button of document.querySelectorAll('.edit-pet')){
      button.replaceChildren();
      if(pet.kind!=='none')button.append(petPortrait(pet.kind,pet.style));
      button.append('Mascota');
    }
    this.select();
  }
  private select(){
    const {avatarId}=this.saved.data;
    const custom=this.designs.find(item=>item.id===avatarId);
    const base=this.map.avatar.models.find(item=>item.avatarId===avatarId)??this.map.avatar.models[0]!;
    const selected=custom?.id??base.avatarId;
    for(const button of document.querySelectorAll<HTMLButtonElement>('.avatar-picker button')){
      button.setAttribute('aria-pressed',String(button.dataset.avatar===selected));
      if(button.dataset.avatar===selected){
        const group=button.parentElement!;
        if(button.offsetTop<group.scrollTop||button.offsetTop+button.offsetHeight>group.scrollTop+group.clientHeight)
          group.scrollTop=button.offsetTop;
      }
    }
    const look=this.currentLook();
    for(const node of document.querySelectorAll('.avatar-preview'))node.replaceChildren(portrait(look));
    document.querySelector('.art-caption')!.textContent=custom?.name??base.label;
    this.callbacks.select(base,look,custom||this.saved.data.outfit?avatarCanvas(look):undefined);
  }

  private setupPet(signal:AbortSignal){
    for(const button of document.querySelectorAll('.edit-pet'))
      button.addEventListener('click',()=>this.openPet(false),{signal});
    const choices=this.petDialog.querySelector('#pet-choices')!;
    for(const kind of Object.keys(petLabels) as PetConfig['kind'][]){
      const button=document.createElement('button');
      button.type='button';button.dataset.kind=kind;button.className='pixel-button';
      button.append(petLabels[kind]);
      button.addEventListener('click',()=>{this.petKind=kind;this.previewPet();},{signal});
      choices.append(button);
    }
    const styles=this.petDialog.querySelector('#pet-styles')!;
    for(const style of petStyles){
      const button=document.createElement('button');
      button.type='button';button.dataset.petStyle=style;button.className='pixel-button';
      button.append(styleLabels[style]);
      button.addEventListener('click',()=>{this.petStyle=style;this.previewPet();},{signal});
      styles.append(button);
    }
    this.petName.addEventListener('input',()=>this.petCaption(),{signal});
    this.petDialog.querySelector('#pet-close')!.addEventListener('click',()=>this.petDialog.close(),{signal});
    this.petDialog.querySelector('#pet-save')!.addEventListener('click',()=>this.applyPet(),{signal});
    for(const item of this.petDialog.querySelectorAll<HTMLButtonElement>('[data-action]'))
      item.addEventListener('click',()=>this.applyPet(item.dataset.action as PetAction),{signal});
    this.petDialog.addEventListener('close',()=>this.callbacks.blocked(false),{signal});
  }
  openPet(inOffice=true){
    if(this.petDialog.open)return;
    this.inOffice=inOffice;
    this.petKind=this.pet.kind;
    this.petStyle=this.saved.data.pet.style;
    this.petName.value=this.saved.data.pet.name;
    this.previewPet();
    this.callbacks.blocked(true);
    this.petDialog.showModal();
  }
  private petCaption(){
    const kind=this.petKind;
    this.petDialog.querySelector('#pet-caption')!.textContent=kind==='none'?petLabels.none:shortName(this.petName.value,petLabels[kind]);
  }
  private previewPet(){
    const kind=this.petKind,style=this.petStyle;
    for(const item of this.petDialog.querySelectorAll<HTMLButtonElement>('[data-kind]')){
      const option=item.dataset.kind as PetConfig['kind'];
      item.setAttribute('aria-pressed',String(option===kind));
      if(option!=='none')item.replaceChildren(petPortrait(option,style),petLabels[option]);
    }
    document.getElementById('pet-style-picker')!.hidden=kind==='none';
    if(kind!=='none')for(const item of this.petDialog.querySelectorAll<HTMLButtonElement>('[data-pet-style]')){
      const option=item.dataset.petStyle as PetStyle;
      item.setAttribute('aria-pressed',String(option===style));
      item.replaceChildren(petPortrait(kind,option),styleLabels[option]);
    }
    this.petDialog.querySelector('#pet-picture')!.replaceChildren(petPortrait(kind,style));
    this.petCaption();
    document.getElementById('pet-label')!.hidden=kind==='none';
    document.getElementById('pet-reactions')!.hidden=kind==='none'||!this.inOffice;
    document.getElementById('pet-tip')!.hidden=this.inOffice||kind==='none';
  }
  private applyPet(action?:PetAction){
    const kind=this.petKind;
    const pet={kind,style:this.petStyle,name:shortName(this.petName.value,this.saved.data.pet.name)};
    this.saved.data.pet=pet;
    this.persist();this.render();
    this.callbacks.pet(pet,action);
    this.petDialog.close();
  }
}
