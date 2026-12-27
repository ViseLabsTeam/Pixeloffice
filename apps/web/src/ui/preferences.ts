import { parseAppearance, type Appearance } from '../avatar/art';
import { petStyles, type PetConfig } from '../engine/companion';
import { clothes, pets, type Outfit } from '../engine/catalog';

export interface Preferences {
  displayName: string;
  microphoneVolume: number;
  voicesVolume: number;
  musicVolume: number;
  musicLoop: boolean;
  musicOnEntry: boolean;
}
export interface SavedAvatar {
  id:string;
  name:string;
  look:Appearance;
}
export interface Collection {
  avatarId:string;
  outfit?:Outfit;
  avatars:SavedAvatar[];
  pet:PetConfig;
}

const key='pixel-office.preferences.v1';
export const collectionKey='pixel-office.collection.v1';
const defaults:Preferences={displayName:'',microphoneVolume:100,voicesVolume:80,musicVolume:35,musicLoop:true,musicOnEntry:true};
const level=(value:unknown,fallback:number,max=100)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(max,value)):fallback;
export const cleanName=(value:string)=>value.replace(/[\u0000-\u001f\u007f]/g,'').trim().replace(/\s+/g,' ').slice(0,24);
export const shortName=(value:unknown,fallback:string)=>(typeof value==='string'?cleanName(value).slice(0,16):'')||fallback;

export function loadPreferences():Preferences {
  try {
    const saved=JSON.parse(sessionStorage.getItem(key)||'{}') as Partial<Preferences>;
    return {displayName:typeof saved.displayName==='string'?cleanName(saved.displayName):'',
      microphoneVolume:level(saved.microphoneVolume,100,200),voicesVolume:level(saved.voicesVolume,80),
      musicVolume:level(saved.musicVolume,35),musicLoop:typeof saved.musicLoop==='boolean'?saved.musicLoop:true,
      musicOnEntry:typeof saved.musicOnEntry==='boolean'?saved.musicOnEntry:defaults.musicOnEntry};
  } catch { return {...defaults}; }
}
export function savePreferences(value:Preferences){
  // Keep the participant name and sound preferences scoped to a single tab.
  try { sessionStorage.setItem(key,JSON.stringify(value)); } catch { /* Storage can be unavailable. */ }
}

export function parseCollection(value:unknown):Collection {
  const saved=(value??{}) as Partial<Collection>;
  const avatars:SavedAvatar[]=[];
  const ids=new Set<string>();
  if(Array.isArray(saved.avatars))for(const entry of saved.avatars){
    if(typeof entry?.id!=='string'||!/^custom(-[a-z0-9-]+)?$/.test(entry.id)||ids.has(entry.id))continue;
    const look=parseAppearance(entry.look);
    if(!look)continue;
    ids.add(entry.id);
    avatars.push({id:entry.id,name:shortName(entry.name,'Avatar '+(avatars.length+1)),look});
  }
  const kind=saved.pet?.kind;
  const style=petStyles.find(id=>id===saved.pet?.style)??'classic';
  return {
    avatarId:typeof saved.avatarId==='string'?saved.avatarId:'',
    outfit:clothes.find(item=>item.top===saved.outfit)?.top,
    avatars,
    pet:{kind:kind==='dog'||kind==='none'?kind:pets.find(item=>item.kind===kind)?.kind??'cat',name:shortName(saved.pet?.name,'Miga'),style}
  };
}

export function saveCollection(collection:Collection):boolean {
  try {localStorage.setItem(collectionKey,JSON.stringify(collection));return true;}
  catch {return false;}
}

export function loadCollection():{data:Collection;unavailable:boolean} {
  let unavailable=false;
  try {
    const raw=localStorage.getItem(collectionKey);
    if(raw!==null)return {data:parseCollection(JSON.parse(raw)),unavailable:false};
  } catch {unavailable=true;}
  const data=parseCollection({});
  // Upgrade the single design from the previous tab-only editor, if present.
  try {
    const legacy=JSON.parse(sessionStorage.getItem(key)||'{}');
    const look=parseAppearance(legacy?.customAvatar);
    if(look)data.avatars.push({id:'custom',name:'Mío',look});
    if(typeof legacy?.avatarId==='string')data.avatarId=legacy.avatarId;
    if(look||data.avatarId)unavailable=!saveCollection(data);
  } catch { /* Anonymous sessions work without browser storage. */ }
  return {data,unavailable};
}
