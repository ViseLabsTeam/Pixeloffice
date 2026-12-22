import './wardrobe.css';
import { type MapBundle, type AvatarModel } from '@pixel-office/contracts';
import { models, type Appearance } from '../avatar/art';
import { avatarCanvas, paintPreview } from '../avatar/atlas';
import { type PetAction, type PetConfig } from '../engine/companion';
import { petPortrait } from '../rendering/pet';
import { collectionKey, loadCollection, saveCollection, shortName, type SavedAvatar } from './preferences';
import { AvatarEditor } from './avatar-editor';

interface Callbacks {
  select:(model:AvatarModel,look:Appearance,atlas?:HTMLCanvasElement)=>void;
  pet:(config:PetConfig,action?:PetAction)=>void;
  blocked:(on:boolean)=>void;
}
const petLabels={cat:'Gato',dog:'Perro',none:'Sin mascota'};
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
  private inOffice=false;

  constructor(private map:MapBundle, private callbacks:Callbacks, signal:AbortSignal) {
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
      this.persist();this.render();
    },()=>{
      const collection=this.saved.data;
      collection.avatars=collection.avatars.filter(a=>a.id!==this.editing?.id);
      collection.avatarId=collection.avatars[0]?.id??models[0]!.id;
      this.persist();this.render();
    },signal);
    for(const button of document.querySelectorAll('.edit-avatar')){
      button.addEventListener('click',()=>{
        const {avatars,avatarId}=this.saved.data;
        this.editing=avatars.find(a=>a.id===avatarId);
        const look=this.editing?.look??models.find(m=>m.id===avatarId)?.look??models[0]!.look;
        this.editor.open(look,this.editing?.name??(avatars.length?'Avatar '+(avatars.length+1):'Mío'),!!this.editing);
      },{signal});
    }
    for(const group of document.querySelectorAll('.avatar-picker')){
      group.addEventListener('click',e=>{
        const item=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-avatar]');
        if(!item)return;
        this.saved.data.avatarId=item.dataset.avatar!;
        this.persist();this.select();
      },{signal});
    }
    this.setupPet(signal);
    window.addEventListener('storage',event=>{
      if(event.key!==collectionKey&&event.key!==null)return;
      Object.assign(this.saved,loadCollection());
      this.render();
      this.callbacks.pet(this.saved.data.pet);
    },{signal});
    signal.addEventListener('abort',()=>this.petDialog.close(),{once:true});
    this.render();
    callbacks.pet(this.saved.data.pet);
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
    const {avatars,pet}=this.saved.data;
    for(const group of document.querySelectorAll<HTMLElement>('.avatar-picker')){
      group.replaceChildren();
      for(const {id,name,look} of [...avatars,...models.map(m=>({...m,name:m.label}))]){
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
      if(pet.kind!=='none')button.append(petPortrait(pet.kind));
      button.append('Mascota');
    }
    this.select();
  }
  private select(){
    const {avatarId,avatars}=this.saved.data;
    const custom=avatars.find(item=>item.id===avatarId);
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
    const look=custom?.look??models.find(m=>m.id===base.avatarId)!.look;
    for(const node of document.querySelectorAll('.avatar-preview'))node.replaceChildren(portrait(look));
    document.querySelector('.art-caption')!.textContent=custom?.name??base.label;
    this.callbacks.select(base,look,custom?avatarCanvas(look):undefined);
  }

  private setupPet(signal:AbortSignal){
    for(const button of document.querySelectorAll('.edit-pet'))
      button.addEventListener('click',()=>this.openPet(false),{signal});
    const choices=this.petDialog.querySelector('#pet-choices')!;
    for(const kind of Object.keys(petLabels) as PetConfig['kind'][]){
      const button=document.createElement('button');
      button.type='button';button.dataset.kind=kind;button.className='pixel-button';
      if(kind!=='none')button.append(petPortrait(kind));
      button.append(petLabels[kind]);
      button.addEventListener('click',()=>{this.petKind=kind;this.previewPet();},{signal});
      choices.append(button);
    }
    this.petName.addEventListener('input',()=>this.previewPet(),{signal});
    this.petDialog.querySelector('#pet-close')!.addEventListener('click',()=>this.petDialog.close(),{signal});
    this.petDialog.querySelector('#pet-save')!.addEventListener('click',()=>this.applyPet(),{signal});
    for(const item of this.petDialog.querySelectorAll<HTMLButtonElement>('[data-action]'))
      item.addEventListener('click',()=>this.applyPet(item.dataset.action as PetAction),{signal});
    this.petDialog.addEventListener('close',()=>this.callbacks.blocked(false),{signal});
  }
  openPet(inOffice=true){
    if(this.petDialog.open)return;
    this.inOffice=inOffice;
    this.petKind=this.saved.data.pet.kind;
    this.petName.value=this.saved.data.pet.name;
    this.previewPet();
    this.callbacks.blocked(true);
    this.petDialog.showModal();
  }
  private previewPet(){
    const kind=this.petKind;
    for(const item of this.petDialog.querySelectorAll<HTMLButtonElement>('[data-kind]'))
      item.setAttribute('aria-pressed',String(item.dataset.kind===kind));
    this.petDialog.querySelector('#pet-picture')!.replaceChildren(petPortrait(kind));
    this.petDialog.querySelector('#pet-caption')!.textContent=kind==='none'?petLabels.none:shortName(this.petName.value,petLabels[kind]);
    document.getElementById('pet-label')!.hidden=kind==='none';
    document.getElementById('pet-reactions')!.hidden=kind==='none'||!this.inOffice;
    document.getElementById('pet-tip')!.hidden=this.inOffice||kind==='none';
  }
  private applyPet(action?:PetAction){
    const kind=this.petKind;
    const pet={kind,name:shortName(this.petName.value,this.saved.data.pet.name)};
    this.saved.data.pet=pet;
    this.persist();this.render();
    this.callbacks.pet(pet,action);
    this.petDialog.close();
  }
}
