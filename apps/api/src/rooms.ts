import { randomBytes } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { EventEmitter } from 'node:events';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import {
  MAX_SESSION_PARTICIPANTS, canOccupy, contains, facing, initialDoors, invitePattern, layoutScene, parseLayout,
  applyDrawing, blankPaper, validInk, maxLines, type DrawingChange, type Ink,
  maxChat, maxFiles, TaskBoard, move, resourceLink, roomPath, sceneColliders,
  type ClientEvent, type Member, type Pose, type Profile, type RoomData, type ServerEvent
} from '@pixel-office/contracts';
import { demoMap } from '@pixel-office/contracts/demo';
import { parseAppearance } from '@pixel-office/contracts/appearance';
import { maxSignalBytes } from '@pixel-office/contracts';
import { Calls, iceServers } from './calls';

const studio=demoMap.scenes.find(s=>s.sceneId===demoMap.entry.sceneId)!;
const secret=()=>randomBytes(18).toString('base64url');
const clean=(value:unknown,limit:number)=>{
  if(typeof value!=='string'||value.length>limit)return '';
  return value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
};
const keys=(obj:object,...allowed:string[])=>Object.keys(obj).every(key=>allowed.includes(key));
function profile(input:Profile){
  if(!input||typeof input!=='object'||!keys(input,'name','look'))return;
  const name=clean(input.name,24),look=parseAppearance(input.look);
  if(name.length>=2&&look&&Object.keys(input.look).length===Object.keys(look).length)return {name,look};
}
type Guest={
  actor:Member; token:string; ws?:WebSocket; until:number;
  preview?:Ink;
  credit:number; last:number; dirty:boolean; lastStep:number; requestId:number;
};
type Room=Omit<RoomData,'members'|'tasks'|'stories'>&{
  scene:typeof studio;
  solids:ReturnType<typeof sceneColliders>;
  calls:Calls;
  board:TaskBoard;
  members:Map<string,Guest>; invite:string; expires:number; next:number;
};
const roster=(room:Room)=>Array.from(room.members.values(),g=>g.actor);
function send(ws:WebSocket,event:ServerEvent){
  if(ws.readyState!==WebSocket.OPEN)return;
  if(ws.bufferedAmount>256*1024){ ws.terminate();return; }
  ws.send(JSON.stringify(event));
}
function broadcast(room:Room,event:ServerEvent,skip?:WebSocket){
  for(const {ws} of room.members.values())if(ws&&ws!==skip)send(ws,event);
}
function publishStories(room:Room,creator?:string){
  for(const {actor,ws} of room.members.values())if(ws)
    send(ws,{type:'stories',stories:room.board.storiesFor(actor.id),created:actor.id===creator});
}
function cancelPreview(room:Room,guest:Guest){
  if(!guest.preview)return;
  guest.preview=undefined;
  broadcast(room,{type:'preview',author:guest.actor.id,ink:null},guest.ws);
}
function rejectInk(room:Room,guest:Guest,message:string){
  cancelPreview(room,guest);
  send(guest.ws!,{type:'error',message,rejectedInk:true});
}
function drop(room:Room,guest:Guest){
  cancelPreview(room,guest);
  const id=guest.actor.id;
  room.members.delete(id);
  room.calls.leave(id);
  room.board.leave(id);
  broadcast(room,{type:'tasks',tasks:room.board.tasks});
  publishStories(room);
  broadcast(room,{type:'roster',members:roster(room)});
}
function command(room:Room,guest:Guest,event:ClientEvent){
  const a=guest.actor;
  const {scene,solids}=room;
  const spawn=scene.spawnPoints[demoMap.entry.spawnId]!;
  const error=(message:string)=>send(guest.ws!,{type:'error',message});
  switch(event.type){
    case 'desk':{
      if(!keys(event,'type','id'))break;
      if(event.id!==''){
        const desk=scene.interactions.find(item=>item.kind==='computer'&&item.hotspotId===event.id);
        if(!desk||!contains(desk.area,a.position))return error('Acercate al escritorio para sentarte.');
        if(roster(room).some(other=>other.id!==a.id&&other.desk===event.id))
          return error('Este escritorio está ocupado. Elegí otro puesto.');
      }
      a.desk=event.id;a.moving=false;
      broadcast(room,{type:'roster',members:roster(room)});
      return;
    }
    case 'step':{
      const {x,y,dt,seq}=event;
      if(!keys(event,'type','x','y','dt','seq')||![x,y,dt].every(Number.isFinite)||
        Math.abs(x)>1||Math.abs(y)>1||dt<0||dt>0.1||seq!==a.seq+1)break;
      // The client predicts each input. Only server time can replenish the movement budget.
      const now=performance.now();
      guest.credit=Math.min(.22,guest.credit+(now-guest.last)/1000);
      guest.last=now;
      const time=Math.min(guest.credit,dt);
      guest.credit-=time;
      const next=move(demoMap,scene,a.position,{x,y},time,solids);
      a.moving=next.x!==a.position.x||next.y!==a.position.y;
      a.position=next;a.direction=facing({x,y},a.direction);a.seq=seq;
      if(a.desk&&(x||y)){
        a.desk='';
        broadcast(room,{type:'roster',members:roster(room)});
      }
      guest.dirty=true;guest.lastStep=now;
      return;
    }
    case 'reset':
      if(!keys(event,'type'))break;
      a.position={x:spawn.x,y:spawn.y};a.direction=spawn.direction;a.moving=false;guest.dirty=true;
      if(a.desk){a.desk='';broadcast(room,{type:'roster',members:roster(room)});}
      return;
    case 'profile':{
      const updated=profile(event.profile);
      if(!updated||!keys(event,'type','profile'))break;
      Object.assign(a,updated);
      broadcast(room,{type:'roster',members:roster(room)});
      return;
    }
    case 'preview':{
      if(!keys(event,'type','ink'))break;
      if(event.ink===null)return cancelPreview(room,guest);
      if(!validInk(event.ink))break;
      if(room.paper.lines.length>=maxLines)return;
      guest.preview=event.ink;
      broadcast(room,{type:'preview',author:a.id,ink:event.ink},guest.ws);
      return;
    }
    case 'ink':{
      if(!keys(event,'type','ink')||!validInk(event.ink))return rejectInk(room,guest,'El trazo no es válido.');
      if(room.paper.lines.length>=maxLines)return rejectInk(room,guest,'Lienzo lleno. Descargá el PNG antes de limpiar.');
      // The append replaces this author's preview atomically on every client.
      guest.preview=undefined;
      const change:DrawingChange={action:'append',line:{...event.ink,id:++room.next,author:a.id}};
      applyDrawing(room.paper,change);
      broadcast(room,{type:'drawing',change});return;
    }
    case 'edit':{
      if(!keys(event,'type','action','last')||!['clear','undo','redo'].includes(event.action))break;
      const top=(event.action==='redo'?room.paper.redo:room.paper.lines).at(-1);
      if(!top||top.id!==event.last||(event.action!=='clear'&&top.author!==a.id))return error('El pizarrón cambió. Revisá el último trazo.');
      const change={action:event.action};
      applyDrawing(room.paper,change);
      broadcast(room,{type:'drawing',change});return;
    }
    case 'chat':{
      const text=clean(event.text,350);
      if(!text||!keys(event,'type','text'))break;
      const message={id:++room.next,sender:a.id,author:a.name,text,time:Date.now()};
      room.messages.push(message);
      if(room.messages.length>maxChat)room.messages.shift();
      broadcast(room,{type:'message',message});
      return;
    }
    case 'story':
    case 'estimate':
    case 'add':
    case 'task':{
      const reason=room.board.apply(a.id,event);
      if(reason)return error(reason);
      if(event.type==='story'||event.type==='estimate')publishStories(room,event.type==='story'?a.id:undefined);
      if(event.type==='task'||event.type==='add'||(event.type==='estimate'&&event.action==='agree'))
        broadcast(room,{type:'tasks',tasks:room.board.tasks});
      return;
    }
    case 'share':{
      const title=clean(event.title,70),link=resourceLink(event.url);
      if(!keys(event,'type','title','url')||!title||!link)break;
      if(room.files.length>=maxFiles)return error('La sala ya tiene 20 enlaces.');
      if(room.files.some(f=>f.url===link.url))return error('El enlace ya está en la sala.');
      room.files.unshift({id:++room.next,title,url:link.url,author:a.name});
      broadcast(room,{type:'files',files:room.files});
      return;
    }
    case 'unshare':
      if(!keys(event,'type','id')||!room.files.some(f=>f.id===event.id))break;
      room.files=room.files.filter(f=>f.id!==event.id);
      broadcast(room,{type:'files',files:room.files});
      return;
  }
  error('La acción no es válida.');
}

export function attachRooms(server:EventEmitter,graceMs=30_000,path=roomPath){
  const rooms=new Map<string,Room>();
  const sockets=new WebSocketServer({noServer:true,maxPayload:maxSignalBytes,perMessageDeflate:false});
  const awaiting=new Set<WebSocket>();
  const upgrade=(req:IncomingMessage,socket:Duplex,head:Buffer)=>{
    if(req.url!==path)return;
    const origin=req.headers.origin,host=req.headers.host;
    if(!host||!origin||![`https://${host}`,`http://${host}`].includes(origin)||sockets.clients.size>=256){
      socket.destroy();return;
    }
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws));
  };
  server.on('upgrade',upgrade);
  sockets.on('connection',ws=>{
    let room:Room|undefined,guest:Guest|undefined;
    let windowStart=Date.now(),packets=0,writes=0,previews=0,signals=0,media=0;
    const timeout=setTimeout(()=>ws.terminate(),8000);
    const reject=(message:string)=>{send(ws,{type:'closed',message});ws.close(1008);};
    ws.on('error',()=>ws.terminate());
    ws.on('pong',()=>awaiting.delete(ws));
    ws.on('close',()=>{
      clearTimeout(timeout);awaiting.delete(ws);
      if(!room||guest?.ws!==ws)return;
      cancelPreview(room,guest);
      guest.ws=undefined;guest.until=Date.now()+graceMs;
      guest.actor.online=false;guest.actor.moving=false;guest.actor.desk='';
      room.calls.leave(guest.actor.id);
      broadcast(room,{type:'roster',members:roster(room)});
    });
    ws.on('message',(bytes,binary)=>{
      if(ws.readyState!==WebSocket.OPEN)return;
      if(Date.now()-windowStart>=1000){windowStart=Date.now();packets=0;writes=0;previews=0;signals=0;media=0;}
      if(binary||++packets>210)return reject('Se excedió el límite de mensajes.');
      let event:ClientEvent;
      try{event=JSON.parse(bytes.toString());}catch{return reject('Mensaje ilegible.');}
      if(!event||typeof event!=='object')return reject('Mensaje inválido.');
      const limit=!guest&&event.type==='enter'&&event.layout?8192:4096;
      if(event.type!=='signal'&&(!Buffer.isBuffer(bytes)||bytes.length>limit||packets-signals>90))return reject('Se excedió el límite de mensajes.');
      if(guest&&room){
        if(event.type==='signal'){
          if(++signals>120)return reject('Demasiados mensajes de llamada.');
          room.calls.signal(guest.actor.id,event);return;
        }
        if(event.type==='media'){
          if(++media>15||!keys(event,'type','state'))return reject('Control de llamada inválido.');
          room.calls.change(guest.actor.id,event.state);return;
        }
        if(event.type==='leave'&&keys(event,'type')){
          drop(room,guest);guest=undefined;
          if(!room.members.size)rooms.delete(room.invite);
          ws.close();return;
        }
        if(event.type==='step'){command(room,guest,event);return;}
        // Previews replace each other. They never consume a durable action ID or write quota.
        if(event.type==='preview'){
          if(event.ink===null||++previews<=20)command(room,guest,event);
          return;
        }
        const {requestId,...action}=event as ClientEvent&{requestId:number};
        if(!Number.isSafeInteger(requestId)||requestId<1)return reject('Falta el identificador de acción.');
        if(requestId<=guest.requestId)return;
        if(requestId!==guest.requestId+1)return reject('Se perdió el orden de acciones.');
        guest.requestId=requestId;
        if(++writes>10&&!(action.type==='desk'&&action.id===''&&guest.actor.desk)){
          const message='Esperá un segundo antes de volver a enviar.';
          if(action.type==='ink')return rejectInk(room,guest,message);
          return send(ws,{type:'error',message});
        }
        command(room,guest,action);
        return;
      }
      if(event.type!=='enter'||!keys(event,'type','invite','token','profile','map','layout')||event.map!==demoMap.mapVersion||
        typeof event.invite!=='string'||typeof event.token!=='string')return reject('Entrada inválida. Actualizá la página.');
      const identity=profile(event.profile);
      if(!identity)return reject('Revisá tu nombre y avatar.');
      const layout=parseLayout(event.layout);
      if(event.layout!==undefined&&(!layout||event.invite||event.token))return reject('Plano de oficina inválido.');
      if(!event.invite&&!event.token){
        if(rooms.size>=48)return reject('No quedan salas disponibles. Probá más tarde.');
        const scene=layout?layoutScene(studio,layout):studio;
        const solids=sceneColliders(demoMap,scene,initialDoors(demoMap));
        const members=new Map<string,Guest>();
        const calls=new Calls(scene,()=>Array.from(members.values(),g=>g.actor),(id,event)=>{
          const target=members.get(id)?.ws;
          if(target)send(target,event);
        });
        room={invite:secret(),layout,scene,solids,members,calls,messages:[],board:new TaskBoard(),files:[],paper:blankPaper(),next:0,expires:Date.now()+4*3600_000};
        rooms.set(room.invite,room);
      }else if(invitePattern.test(event.invite))room=rooms.get(event.invite);
      if(!room||room.expires<=Date.now())return reject('Esta sala terminó o el enlace es incorrecto.');
      if(event.token){
        const found=Array.from(room.members.values()).find(g=>g.token===event.token);
        if(!found||found.until<=Date.now())return reject('Venció tu reserva. Volvé a entrar con la invitación.');
        if(found.ws)return reject('Ya estás en la sala en otra pestaña.');
        guest=found;
        Object.assign(guest.actor,identity,{online:true});
      }else{
        if(room.members.size>=MAX_SESSION_PARTICIPANTS)return reject('La sala está llena. Hay diez plazas ocupadas.');
        const peers=roster(room);
        const {scene,solids}=room;
        const spawn=scene.spawnPoints[demoMap.entry.spawnId]!;
        const position=[0,-120,140,-220,240,-320,340,-420,440,-520].map(dx=>({x:spawn.x+dx,y:spawn.y}))
          .find(p=>canOccupy(demoMap,scene,p,solids)&&peers.every(other=>Math.hypot(p.x-other.position.x,p.y-other.position.y)>80))??{x:spawn.x,y:spawn.y};
        const actor:Member={...identity,id:secret(),position,direction:spawn.direction,moving:false,seq:0,online:true,desk:''};
        guest={actor,token:secret(),until:Infinity,credit:.2,last:performance.now(),dirty:false,lastStep:0,requestId:0};
        room.members.set(actor.id,guest);
      }
      clearTimeout(timeout);
      guest.ws=ws;guest.until=Infinity;
      const members=roster(room);
      send(ws,{type:'joined',id:guest.actor.id,token:guest.token,invite:room.invite,requestId:guest.requestId,ice:iceServers(guest.actor.id),
        data:{members,layout:room.layout,messages:room.messages,tasks:room.board.tasks,stories:room.board.storiesFor(guest.actor.id),files:room.files,paper:room.paper}});
      for(const other of room.members.values())if(other.preview)
        send(ws,{type:'preview',author:other.actor.id,ink:other.preview});
      broadcast(room,{type:'roster',members},ws);
      room.calls.joined(guest.actor.id);
    });
  });
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){
      if(awaiting.has(ws))ws.terminate();
      else {awaiting.add(ws);ws.ping();}
    }
  },10_000);
  const tick=setInterval(()=>{
    const now=Date.now();
    for(const room of rooms.values()){
      room.calls.expire(now);
      const poses:Pose[]=[];
      for(const guest of room.members.values()){
        if(room.expires<=now){
          if(guest.ws){send(guest.ws,{type:'closed',message:'Terminó el tiempo de la sala.'});guest.ws.close();}
          continue;
        }
        if(guest.until<=now){drop(room,guest);continue;}
        const actor=guest.actor;
        if(actor.moving&&performance.now()-guest.lastStep>240){actor.moving=false;guest.dirty=true;}
        if(!guest.dirty)continue;
        guest.dirty=false;
        const {id,direction,position,moving,seq}=actor;
        poses.push({id,direction,position,moving,seq});
      }
      if(room.expires<=now||!room.members.size)rooms.delete(room.invite);
      else if(poses.length){room.calls.sync();broadcast(room,{type:'motion',poses});}
    }
  },50);
  tick.unref();heartbeat.unref();
  const close=()=>{
    clearInterval(heartbeat);clearInterval(tick);
    server.off('upgrade',upgrade);
    for(const ws of sockets.clients)ws.terminate();
    rooms.clear();sockets.close();
  };
  server.once('close',close);
  return ()=>{server.off('close',close);close();};
}
