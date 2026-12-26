import { createHmac, randomBytes } from 'node:crypto';
import {
  contains, invitePattern, quiet, type IceServer, type MediaLink, type MediaState,
  type MediaView, type Member, type Point, type Rect, type Scene, type ServerEvent, type Signal
} from '@pixel-office/contracts';

// TURN REST credentials expire with the longest possible room. Never send the shared secret.
export function iceServers(id:string):IceServer[]{
  const {OFFICE_TURN_SECRET:secret, OFFICE_TURN_URL:urls, OFFICE_STUN_URL:stun}=process.env;
  const servers:IceServer[]=[];
  if(stun && /^stuns?:[^\s@]+$/.test(stun))servers.push({urls:stun});
  else if(!stun && process.env.VERCEL==='1')servers.push({urls:'stun:stun.cloudflare.com:3478'});
  if(secret && urls && /^turns?:[^\s@]+$/.test(urls)){
    const username=String(Math.floor(Date.now()/1000)+4*3600+60)+':'+id;
    servers.push({urls,username,credential:createHmac('sha1',secret).update(username).digest('base64')});
  }
  return servers;
}

function intersects(a:Point,b:Point,rect:Rect){
  let start=0,end=1;
  for(const axis of ['x','y'] as const){
    const min=rect[axis],max=min+(axis==='x'?rect.width:rect.height),delta=b[axis]-a[axis];
    if(!delta){
      if(a[axis]<min||a[axis]>max)return false;
      continue;
    }
    const u=(min-a[axis])/delta,v=(max-a[axis])/delta;
    start=Math.max(start,Math.min(u,v));
    end=Math.min(end,Math.max(u,v));
    if(start>end)return false;
  }
  return true;
}
export function audible(scene:Scene,a:Point,b:Point){
  const zone=scene.environments.find(z=>contains(z.area,a));
  if(!zone||!contains(zone.area,b))return false;
  if(zone.communicationMode==='AMBIENT')return true;
  return Math.hypot(a.x-b.x,a.y-b.y)<=480 &&
    !scene.colliders.some(c=>/^(east|west)-(post|divider)$/.test(c.colliderId)&&intersects(a,b,c.area));
}

const exact=(value:object,keys:string[])=>Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
function validState(s:MediaState){
  return s&&typeof s==='object'&&exact(s,Object.keys(quiet()))&&
    [s.call,s.mic,s.camera,s.sound].every(v=>typeof v==='boolean')&&
    (s.call||(!s.mic&&!s.camera))&&['off','reserved','live'].includes(s.presentation)&&
    (s.presentation==='live'||!s.sound)&&typeof s.watching==='string'&&(!s.watching||invitePattern.test(s.watching));
}
type Pair={key:string;source:string;target:string;screen:boolean;stage:'offer'|'answer'|'ready'};
type Send=(id:string,event:ServerEvent)=>void;

export class Calls {
  private readonly states=new Map<string,MediaState>();
  private readonly pairs=new Map<string,Pair>();
  private readonly previous=new Map<string,string>();
  private presenter='';
  private deadline=0;
  constructor(private scene:Scene,private members:()=>Member[],private send:Send){}

  private release(){
    this.presenter='';this.deadline=0;
    for(const state of this.states.values())state.watching='';
  }
  leave(id:string){
    this.previous.delete(id);
    if(!this.states.delete(id))return;
    if(this.presenter===id)this.release();
    this.sync();
  }
  expire(now:number){
    if(!this.deadline||now<this.deadline)return;
    const id=this.presenter;
    this.states.get(id)!.presentation='off';
    this.release();
    this.sync(id,'La reserva venció. Volvé a solicitar el turno.');
  }
  change(id:string,state:MediaState){
    if(!validState(state))return this.sync(id,'Estado de llamada inválido.');
    if(state.presentation!=='off'){
      if(this.presenter&&this.presenter!==id)return this.sync(id,'Otra persona tiene el turno de presentación.');
      if(state.presentation==='live'&&this.presenter!==id)return this.sync(id,'Primero reservá el pizarrón.');
      if(state.watching)return this.sync(id,'No podés ver y presentar al mismo tiempo.');
      if(!this.presenter){this.presenter=id;this.deadline=Date.now()+60_000;}
      if(state.presentation==='live')this.deadline=0;
      else if(!this.deadline)return this.sync(id,'Ya estás presentando.');
    }else{
      if(state.watching&&(state.watching===id||state.watching!==this.presenter||this.states.get(this.presenter)?.presentation!=='live'))
        return this.sync(id,'Esa presentación terminó.');
      if(this.presenter===id)this.release();
    }
    this.states.set(id,{...state});
    this.sync(id);
  }
  joined(id:string){
    if(this.presenter)this.sync(id);
  }
  // A fresh key identifies exactly one connection, even after re-entering range.
  sync(force='',error=''){
    if(!this.states.size&&!this.pairs.size&&!this.previous.size&&!force)return;
    const people=this.members().filter(m=>m.online);
    const views=new Map<string,MediaLink[]>(),keep=new Set<string>();
    const connect=(a:string,b:string,screen:boolean)=>{
      const name=(screen?'screen':'call')+':'+a+':'+b;
      const pair:Pair=this.pairs.get(name)??{key:randomBytes(16).toString('hex'),source:a,target:b,screen,stage:'offer'};
      this.pairs.set(name,pair);keep.add(name);
      for(const [id,peer] of [[a,b],[b,a]] as const){
        const state=this.states.get(peer)!;
        const links=views.get(id)??[];
        links.push({key:pair.key,peer,offer:id===a,screen,
          audio:screen?peer===a&&state.sound:state.mic,video:screen?peer===a:state.camera});
        views.set(id,links);
      }
    };
    for(const [index,a] of people.entries()){
      const local=this.states.get(a.id);
      if(!local)continue;
      if(local.watching&&local.watching===this.presenter)connect(this.presenter,a.id,true);
      if(!local.call)continue;
      for(const b of people.slice(index+1)){
        const remote=this.states.get(b.id);
        if(remote?.call&&(local.camera||local.mic||remote.camera||remote.mic)&&audible(this.scene,a.position,b.position))
          connect(a.id,b.id,false);
      }
    }
    for(const name of this.pairs.keys())if(!keep.has(name))this.pairs.delete(name);
    for(const {id} of people){
      const view:MediaView={type:'media',self:this.states.get(id)??quiet(),links:views.get(id)??[],
        presenter:this.presenter,live:this.states.get(this.presenter)?.presentation==='live',error:''};
      const fingerprint=JSON.stringify(view);
      if(force===id||this.previous.get(id)!==fingerprint){
        this.previous.set(id,fingerprint);
        if(force===id)view.error=error;
        this.send(id,view);
      }
    }
  }
  signal(id:string,event:Signal){
    if(typeof event.key!=='string'||event.key.length!==32)return;
    const pair=Array.from(this.pairs.values()).find(p=>p.key===event.key);
    if(!pair||(id!==pair.source&&id!==pair.target))return;
    const common=['type','kind','key'];
    if(event.kind==='ice'){
      if(!exact(event,[...common,'mid','candidate'])||typeof event.mid!=='string'||!/^\d{1,3}$/.test(event.mid)||
        typeof event.candidate!=='string'||!event.candidate.startsWith('candidate:')||event.candidate.length>1024)return;
    }else{
      if(pair.stage==='ready'||event.kind!==pair.stage||(event.kind==='offer')!==(id===pair.source)||
        !exact(event,[...common,'sdp'])||typeof event.sdp!=='string'||!event.sdp.startsWith('v=0\r\n')||event.sdp.length>30000)return;
      pair.stage=event.kind==='offer'?'answer':'ready';
    }
    this.send(id===pair.source?pair.target:pair.source,event);
  }
}
