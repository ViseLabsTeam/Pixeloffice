import {
  applyDrawing, blankPaper, invitePattern, maxChat, move, roomPath, TaskBoard, type BoardCommand, type ClientEvent, type Point, type Profile, type Layout,
  type Ink, type RoomData, type ServerEvent, type Step
} from '@pixel-office/contracts';
import { demoMap } from '@pixel-office/contracts/demo';
import type { LocalWorld } from './world';
import { functionPath, type Signal, type MediaView, type IceServer } from '@pixel-office/contracts';

const empty=():RoomData=>({members:[],messages:[],tasks:[],stories:[],files:[],paper:blankPaper()});
const reservationKey='pixel-office.reconnect';
const fromLink=()=>location.hash.startsWith('#sala=')?location.hash.slice(6):'';
type Hooks={
  world:()=>LocalWorld;
  personal:()=>Layout|undefined;
  profile:()=>Profile;
  redraw:()=>void;
  update:(event:string)=>void;
  notice:(text:string)=>void;
  media:(event:MediaView|Signal)=>void;
};
export class LiveRoom {
  data=empty();
  readonly previews=new Map<string,Ink>();
  // The server confirms or rejects each local mark in WebSocket order.
  readonly pendingInk:Ink[]=[];
  private soloBoard=new TaskBoard();
  get tasks(){return this.state==='solo'?this.soloBoard.tasks:this.data.tasks;}
  get stories(){return this.state==='solo'?this.soloBoard.storiesFor('solo'):this.data.stories;}
  resetSoloBoard(){this.soloBoard=new TaskBoard();}
  changeBoard(event:BoardCommand){
    if(this.state!=='solo')return this.send(event);
    const reason=this.soloBoard.apply('solo',event);
    if(reason){this.hooks.notice(reason);return false;}
    this.hooks.update(event.type==='story'?'created':
      event.type==='estimate'&&event.action!=='agree'?'stories':'tasks');
    return true;
  }
  id='';
  invite=fromLink();
  state:'solo'|'connecting'|'online'|'retrying'|'failed'='solo';
  reason='';
  private token='';
  private socket?:WebSocket;
  ice:IceServer[]=[];
  private retry=0;
  private deadline=0;
  private watchdog=0;
  private seq=0;
  private requestId=0;
  private pending:Step[]=[];
  private wasMoving=false;
  constructor(private hooks:Hooks){}
  get online(){return this.state==='online';}
  get link(){return location.origin+location.pathname+'#sala='+this.invite;}
  private remember(){
    try{
      if(this.token)sessionStorage.setItem(reservationKey,JSON.stringify([this.invite,this.token]));
      else sessionStorage.removeItem(reservationKey);
    }catch{/* In-memory reconnection still works with storage disabled. */}
  }
  start(invite:string){
    this.leave();
    this.invite=invite;
    if(invite&&!invitePattern.test(invite)){this.fail('La invitación no es válida.');return;}
    if(invite){
      try{
        const saved=JSON.parse(sessionStorage.getItem(reservationKey)??'null');
        if(saved?.[0]===invite&&typeof saved[1]==='string')this.token=saved[1];
      }catch{/* Ignore a broken or unavailable reservation. */}
    }
    this.connect();
  }
  private connect(){
    this.state=this.deadline?'retrying':'connecting';
    this.hooks.update('state');
    const url=new URL(import.meta.env.OFFICE_FUNCTION?functionPath:roomPath,location.href);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    const socket=this.socket=new WebSocket(url);
    this.watchdog=window.setTimeout(()=>socket.close(),6500);
    socket.onopen=()=>{
      if(this.socket!==socket)return;
      const hello:ClientEvent={type:'enter',invite:this.invite,token:this.token,
        map:demoMap.mapVersion,profile:this.hooks.profile(),layout:this.invite?undefined:this.hooks.personal()};
      socket.send(JSON.stringify(hello));
    };
    socket.onmessage=event=>{
      if(this.socket===socket)this.receive(JSON.parse(event.data) as ServerEvent);
    };
    socket.onclose=()=>{
      if(this.socket!==socket)return;
      clearTimeout(this.watchdog);
      if(!this.token)return this.fail('No se pudo conectar a la sala. Podés reintentar o seguir en solitario.');
      this.deadline||=Date.now()+30_000;
      if(Date.now()>this.deadline)return this.fail('Se perdió la conexión con la sala.');
      this.previews.clear();this.pendingInk.length=0;
      this.state='retrying';this.hooks.update('state');
      this.retry=window.setTimeout(()=>this.connect(),1200);
    };
  }
  send(event:ClientEvent){
    if(!this.online||this.socket?.readyState!==WebSocket.OPEN)return false;
    const packet=['step','leave','preview','media','signal'].includes(event.type)?event:{...event,requestId:++this.requestId};
    this.socket.send(JSON.stringify(packet));
    if(event.type==='ink')this.pendingInk.push(event.ink);
    return true;
  }
  setProfile(){
    if(this.online)this.send({type:'profile',profile:this.hooks.profile()});
  }
  step(vector:Point,dt:number){
    if(!this.online)return;
    const moving=!!(vector.x||vector.y);
    if(!moving&&!this.wasMoving)return;
    this.wasMoving=moving;
    if(this.pending.length>100){this.socket?.close();return;}
    const event:Step={type:'step',x:vector.x,y:vector.y,seq:++this.seq,dt};
    if(this.send(event))this.pending.push(event);
  }
  private place(point:Point){
    const world=this.hooks.world();
    if(Math.hypot(point.x-world.position.x,point.y-world.position.y)<0.01)return;
    world.position={...point};
    if(world.companion)world.setPet(world.companion.config);
  }
  private receive(event:ServerEvent){
    switch(event.type){
      case 'media':case 'signal':this.hooks.media(event);return;
      case 'closed':this.fail(event.message);return;
      case 'error':
        if(event.rejectedInk){this.pendingInk.shift();this.hooks.update('preview');}
        this.hooks.notice(event.message);return;
      case 'joined':{
        clearTimeout(this.watchdog);this.deadline=0;
        this.state='online';this.data=event.data;this.invite=event.invite;
        this.ice=event.ice;
        this.id=event.id;this.token=event.token;this.remember();
        this.requestId=event.requestId;
        history.replaceState(null,'',this.link);
        const me=this.data.members.find(m=>m.id===this.id)!;
        this.pending=[];this.wasMoving=false;this.seq=me.seq;
        this.hooks.world().setLayout(event.data.layout);
        this.place(me.position);this.hooks.world().direction=me.direction;
        break;
      }
      case 'motion':{
        for(const pose of event.poses){
          const member=this.data.members.find(m=>m.id===pose.id);
          if(!member)continue;
          Object.assign(member,pose);
          if(pose.id===this.id){
            this.pending=this.pending.filter(item=>item.seq>pose.seq);
            const world=this.hooks.world();
            // Replay unacknowledged inputs on top of the authoritative footprint.
            let predicted=pose.position;
            for(const step of this.pending)predicted=move(demoMap,world.scene,predicted,step,step.dt,world.colliders);
            this.place(predicted);
          }
        }
        this.hooks.redraw();return;
      }
      case 'preview':
        if(event.ink)this.previews.set(event.author,event.ink);
        else this.previews.delete(event.author);
        this.hooks.update('preview');return;
      case 'drawing':
        if(event.change.action==='append'){
          const author=event.change.line.author;
          if(author===this.id)this.pendingInk.shift();
          else this.previews.delete(author);
        }
        applyDrawing(this.data.paper,event.change);break;
      case 'roster':this.data.members=event.members;break;
      case 'message':
        this.data.messages.push(event.message);
        if(this.data.messages.length>maxChat)this.data.messages.shift();
        break;
      case 'tasks':this.data.tasks=event.tasks;break;
      case 'stories':
        this.data.stories=event.stories;
        this.hooks.update(event.created?'created':'stories');
        return;
      case 'files':this.data.files=event.files;break;
    }
    this.hooks.update(event.type);this.hooks.redraw();
  }
  private disconnect(){
    clearTimeout(this.retry);clearTimeout(this.watchdog);
    this.socket?.close();this.socket=undefined;
    this.deadline=0;this.pending=[];this.wasMoving=false;
    this.token='';this.id='';this.data=empty();
    this.ice=[];
    this.previews.clear();this.pendingInk.length=0;
  }
  private fail(message:string){
    this.disconnect();this.remember();this.state='failed';this.reason=message;
    this.hooks.update('state');this.hooks.redraw();
  }
  leave(){
    if(this.state!=='solo'){
      this.send({type:'leave'});this.disconnect();this.remember();
    }
    this.invite='';this.state='solo';this.reason='';
    if(location.hash.startsWith('#sala='))history.replaceState(null,'',location.pathname+location.search);
    this.hooks.update('state');this.hooks.redraw();
  }
  destroy(){this.disconnect();}
}
