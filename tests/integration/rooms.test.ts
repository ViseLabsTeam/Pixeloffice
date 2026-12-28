import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { once } from 'node:events';
import { demoMap } from '@pixel-office/contracts/demo';
import { models } from '@pixel-office/contracts/appearance';
import { quiet, resourceLink, roomPath, type ServerEvent } from '@pixel-office/contracts';
import { audible, Calls } from '../../apps/api/src/calls';
import { buildApp } from '../../apps/api/src/app';

type Of<T extends ServerEvent['type']>=ServerEvent&{type:T};
let app:ReturnType<typeof buildApp>;
let base:string;
const clients:WebSocket[]=[];
beforeEach(async()=>{
  app=buildApp();
  base=await app.listen({host:'127.0.0.1',port:0});
});
afterEach(async()=>{
  for(const ws of clients.splice(0))ws.terminate();
  await app.close();
});

async function connect(invite='',token='',extra={}){
  const socket=new WebSocket(base.replace('http:','ws:')+roomPath,{origin:base});
  clients.push(socket);
  const events:ServerEvent[]=[];
  socket.on('message',data=>events.push(JSON.parse(data.toString())));
  let requestId=0;
  const send=(value:{type:string;[key:string]:unknown})=>{
    const packet=['enter','step','leave','preview','media','signal'].includes(value.type)?value:{requestId:++requestId,...value};
    socket.send(JSON.stringify(packet));
  };
  const take=async<T extends ServerEvent['type']>(type:T):Promise<Of<T>>=>{
    const limit=Date.now()+3500;
    while(Date.now()<limit){
      const index=events.findIndex(e=>e.type===type);
      if(index>=0)return events.splice(index,1)[0] as Of<T>;
      await new Promise(resolve=>setTimeout(resolve,8));
    }
    throw new Error('Evento ausente: '+type);
  };
  await once(socket,'open');
  send({type:'enter',invite,token,map:demoMap.mapVersion,profile:{name:'Luz',look:models[0]!.look},...extra});
  return {socket,send,take,events};
}

describe('salas temporales en el servidor de la API',()=>{
  it('comparte solo el plano inicial, aplica sus puestos y rechaza planos de invitados',async()=>{
    const layout={items:[{piece:'desk',x:213,y:178,family:'future'}],floor:'rustic'};
    const host=await connect('','',{layout:{...layout,owned:['desk-future']}});
    const a=await host.take('joined');
    expect(a.data.layout).toEqual(layout);
    const guest=await connect(a.invite);
    expect((await guest.take('joined')).data.layout).toEqual(layout);
    host.send({type:'desk',id:'workstation-1'});
    await expect.poll(()=>host.events.some(e=>e.type==='roster'&&e.members.some(m=>m.desk==='workstation-1'))).toBe(true);
    const override=await connect(a.invite,'',{layout:{items:[]}});
    expect((await override.take('closed')).message).toContain('Plano');
    const blocked=await connect('','',{layout:{items:[{piece:'chair',x:230,y:229}]}});
    expect((await blocked.take('closed')).message).toContain('Plano');
  });
  it('limita las conversaciones por distancia, postes y tabiques del estudio',()=>{
    const scene=demoMap.scenes[0]!;
    expect(audible(scene,{x:520,y:600},{x:610,y:600})).toBe(true);
    expect(audible(scene,{x:520,y:400},{x:610,y:400})).toBe(false);
    expect(audible(scene,{x:520,y:900},{x:610,y:900})).toBe(false);
    expect(audible(scene,{x:600,y:600},{x:1200,y:600})).toBe(false);
  });
  it('avisa a espectadores sin llamada cuando vence el turno o se retira quien presenta',async()=>{
    const host=await connect(),a=await host.take('joined');
    const guest=await connect(a.invite),b=await guest.take('joined');
    const updates:ServerEvent[]=[];
    const calls=new Calls(demoMap.scenes[0]!,()=>b.data.members,(id,event)=>{if(id===b.id)updates.push(event);});
    calls.change(a.id,{...quiet(),presentation:'reserved'});
    calls.expire(Date.now()+61_000);
    expect(updates.at(-1)).toMatchObject({presenter:'',live:false});
    calls.change(a.id,{...quiet(),presentation:'reserved'});
    calls.change(a.id,{...quiet(),presentation:'live'});
    expect(updates.at(-1)).toMatchObject({presenter:a.id,live:true});
    calls.leave(a.id);
    expect(updates.at(-1)).toMatchObject({presenter:'',live:false});
  });
  it('entrega la señal solo a la pareja autorizada y revoca la clave al salir de la llamada',async()=>{
    const one=await connect(),a=await one.take('joined');
    const two=await connect(a.invite),b=await two.take('joined');
    const other=await connect();await other.take('joined');
    one.send({type:'media',state:{...quiet(),call:true,mic:true}});
    expect((await one.take('media')).links).toEqual([]);
    await two.take('media');
    two.send({type:'media',state:{...quiet(),call:true}});
    const first=(await one.take('media')).links[0]!,second=(await two.take('media')).links[0]!;
    expect(first).toMatchObject({offer:true,peer:b.id});
    expect(second).toMatchObject({offer:false,peer:a.id,key:first.key,audio:true,video:false});
    const signal={type:'signal',kind:'offer',sdp:'v=0\r\n'+'x'.repeat(7000),key:first.key};
    other.send(signal);one.send({...signal,actor:b.id});one.send(signal);
    expect(await two.take('signal')).toEqual(signal);
    two.send({type:'media',state:quiet()});
    expect((await one.take('media')).links).toEqual([]);
    one.send({type:'signal',kind:'ice',mid:'0',candidate:'candidate:1',key:first.key});
    one.send({type:'chat',text:'sigo acá'});await two.take('message');
    expect(two.events.some(e=>e.type==='signal')).toBe(false);
    expect(other.events).toEqual([]);
  });
  it('reserva un solo turno, mantiene la cámara y libera la pantalla en un corte',async()=>{
    const host=await connect(),a=await host.take('joined');
    const guest=await connect(a.invite);await guest.take('joined');
    host.send({type:'media',state:{...quiet(),presentation:'live'}});
    expect((await host.take('media')).error).toMatch(/reservá/);
    await guest.take('media');
    const state={...quiet(),call:true,camera:true,presentation:'reserved'};
    host.send({type:'media',state});
    for(const client of [host,guest])expect((await client.take('media')).presenter).toBe(a.id);
    guest.send({type:'media',state});
    expect((await guest.take('media')).error).toMatch(/turno/);
    host.send({type:'media',state:{...state,presentation:'live'}});
    for(const client of [host,guest])expect((await client.take('media')).live).toBe(true);
    guest.send({type:'media',state:{...quiet(),call:true,watching:a.id}});
    const links=(await guest.take('media')).links;
    expect(links.map(l=>l.screen).sort()).toEqual([false,true]);
    expect(links.every(l=>l.video)).toBe(true);
    host.socket.close();
    expect(await guest.take('media')).toMatchObject({presenter:'',links:[],self:{watching:''}});
    guest.send({type:'media',state});
    expect((await guest.take('media')).self.presentation).toBe('reserved');
  });
  it('distribuye vistas previas simultáneas en la sala y confirma cada trazo una sola vez',async()=>{
    const one=await connect(),a=await one.take('joined');
    const two=await connect(a.invite),b=await two.take('joined');
    const outside=await connect();await outside.take('joined');
    const red={tool:'pen',size:6,color:'#aa0000',filled:false,points:[0,0,45,45]};
    const blue={...red,tool:'line',color:'#0000aa',points:[0,45,45,0]};
    one.send({type:'preview',ink:red});
    two.send({type:'preview',ink:blue});
    expect(await one.take('preview')).toMatchObject({author:b.id,ink:blue});
    expect(await two.take('preview')).toMatchObject({author:a.id,ink:red});
    const late=await connect(a.invite);
    expect((await late.take('joined')).data.paper).toEqual({lines:[],redo:[]});
    expect((await late.take('preview')).author).toBe(a.id);
    expect((await late.take('preview')).author).toBe(b.id);
    two.send({type:'ink',ink:blue});
    one.send({type:'ink',ink:red});
    const versions=await Promise.all([one,two,late].map(async client=>[
      (await client.take('drawing')).change,(await client.take('drawing')).change
    ]));
    expect(versions[0]).toEqual(versions[1]);
    expect(versions[1]).toEqual(versions[2]);
    const reader=await connect(a.invite);
    const {lines}=(await reader.take('joined')).data.paper;
    expect(lines).toHaveLength(2);
    expect(lines).toEqual(expect.arrayContaining([expect.objectContaining({...red,author:a.id}),expect.objectContaining({...blue,author:b.id})]));
    expect(outside.events).toHaveLength(0);
    expect(reader.events).toHaveLength(0);
  });
  it('mantiene los diez trazos en la misma sala y entrega idéntico orden a todas las personas',async()=>{
    const host=await connect(),owner=await host.take('joined');
    const peers=await Promise.all(Array.from({length:9},()=>connect(owner.invite)));
    await Promise.all(peers.map(peer=>peer.take('joined')));
    const people=[host,...peers];
    const ink=(i:number)=>({tool:'line',size:4,color:'#7333bb',filled:false,points:[0,i*20,900,i*20]});
    people.forEach((peer,i)=>peer.send({type:'preview',ink:ink(i)}));
    await Promise.all(people.map(async peer=>{
      const drafts=await Promise.all(peers.map(()=>peer.take('preview')));
      expect(new Set(drafts.map(d=>d.author)).size).toBe(9);
    }));
    people.forEach((peer,i)=>peer.send({type:'ink',ink:ink(i)}));
    const edits=await Promise.all(people.map(async peer=>{
      const changes=[];
      for(let i=0;i<people.length;i++)changes.push(await peer.take('drawing'));
      return changes;
    }));
    for(const version of edits)expect(version).toEqual(edits[0]);
    const confirmed=edits[0]!.map(e=>e.change.action==='append'&&e.change.line.author);
    expect(new Set(confirmed).size).toBe(10);
  });
  it('valida y limita las vistas previas sin consumir escrituras y las retira al cancelar o desconectar',async()=>{
    const one=await connect(),a=await one.take('joined');
    const two=await connect(a.invite);await two.take('joined');
    const ink={tool:'eraser',size:12,color:'#263645',filled:false,points:[10,10,60,80]};
    one.send({type:'preview',ink,author:'otro'});
    one.send({type:'preview',ink:{...ink,points:[0,0,1000,1000]}});
    await one.take('error');await one.take('error');
    expect(two.events).toHaveLength(0);
    for(let i=0;i<30;i++)one.send({type:'preview',ink});
    one.send({type:'preview',ink:null});
    one.send({type:'ink',ink});
    await two.take('drawing');
    const previews=two.events.filter(event=>event.type==='preview');
    expect(previews.length).toBeGreaterThan(1);
    expect(previews.length).toBeLessThanOrEqual(21);
    expect(previews.at(-1)).toEqual({type:'preview',author:a.id,ink:null});
    two.send({type:'preview',ink});
    expect((await one.take('preview')).ink).toEqual(ink);
    two.send({type:'ink',ink:{...ink,points:[]}});
    expect((await two.take('error')).rejectedInk).toBe(true);
    expect((await one.take('preview')).ink).toBeNull();
    two.send({type:'preview',ink});
    expect((await one.take('preview')).ink).toEqual(ink);
    two.socket.close();
    expect((await one.take('preview')).ink).toBeNull();
    const reader=await connect(a.invite);
    expect((await reader.take('joined')).data.paper.lines).toHaveLength(1);
  });
  it('resuelve ingresos concurrentes, cuenta reservas y valida una única presencia por credencial',async()=>{
    const first=await connect(),joined=await first.take('joined');
    const guests=await Promise.all(Array.from({length:10},()=>connect(joined.invite)));
    await expect.poll(()=>guests.flatMap(c=>c.events).filter(m=>m.type==='joined').length).toBe(9);
    await expect.poll(()=>guests.some(c=>c.events.some(m=>m.type==='closed'))).toBe(true);
    const full=guests.find(c=>c.events.some(m=>m.type==='closed'));
    expect(full).toBeDefined();
    expect((await full!.take('closed')).message).toMatch(/llena/);
    const duplicate=await connect(joined.invite,joined.token);
    expect((await duplicate.take('closed')).message).toContain('otra pestaña');
    first.socket.close();await once(first.socket,'close');
    const waiting=await connect(joined.invite);
    expect((await waiting.take('closed')).message).toMatch(/llena/);
    const reconnected=await connect(joined.invite,joined.token);
    const actor=await reconnected.take('joined');
    expect(actor.id).toBe(joined.id);
    expect(actor.data.members).toHaveLength(10);
    expect(JSON.stringify(actor.data)).not.toContain(joined.token);
    reconnected.send({type:'leave'});await once(reconnected.socket,'close');
    const replacement=await connect(joined.invite);
    expect((await replacement.take('joined')).data.members).toHaveLength(10);
  });
  it('separa salas, conserva el historial al entrar y elimina el estado al salir la última persona',async()=>{
    const one=await connect(),a=await one.take('joined');
    const other=await connect(),b=await other.take('joined');
    const wrong=await connect(b.invite,a.token);
    expect((await wrong.take('closed')).message).toContain('reserva');
    const invalid=await connect(a.invite,'',{role:'admin'});
    expect((await invalid.take('closed')).message).toMatch(/inválida/);
    one.send({type:'chat',text:'borrador'});
    one.socket.send(JSON.stringify({type:'chat',text:'borrador',requestId:1}));
    one.send({type:'add',title:'Llamar',source:''});
    one.send({type:'ink',ink:{tool:'pen',size:6,color:'#102030',filled:false,points:[1,1,30,30]}});
    const task=(await one.take('tasks')).tasks[0]!;
    one.send({type:'task',id:task.id,revision:1,action:'claim'});
    const two=await connect(a.invite),joined=await two.take('joined');
    expect(joined.data.messages[0]?.text).toBe('borrador');
    expect(joined.data.messages).toHaveLength(1);
    expect(joined.data.tasks[0]?.owner).toBe(a.id);
    expect(joined.data.paper.lines).toHaveLength(1);
    two.send({type:'task',id:task.id,revision:1,action:'claim'});
    expect((await two.take('error')).message).toMatch(/cambió/);
    two.send({type:'edit',last:joined.data.paper.lines[0]!.id,action:'undo'});
    expect((await two.take('error')).message).toContain('pizarrón');
    expect(other.events).toHaveLength(0);
    one.send({type:'leave'});
    expect((await two.take('tasks')).tasks[0]?.owner).toBe('');
    expect((await two.take('roster')).members).toHaveLength(1);
    two.send({type:'leave'});await once(two.socket,'close');
    const closed=await connect(a.invite);
    expect((await closed.take('closed')).message).toContain('terminó');
  });
  it('evalúa movimiento en el servidor y descarta datos inyectados y trazos inválidos',async()=>{
    const one=await connect(),a=await one.take('joined');
    const two=await connect(a.invite);await two.take('joined');
    one.send({type:'step',x:1,y:0,dt:0.1,seq:1,position:{x:0,y:0}});
    one.send({type:'chat',text:'otro',sender:'alguien'});
    one.send({type:'share',title:'falso',url:'https://example.com'});
    one.send({type:'ink',ink:{tool:'pen',size:6,color:'#ffffff',filled:false,points:[0,0,2000,2000]}});
    for(let i=0;i<4;i++)await one.take('error');
    one.send({type:'step',x:1,y:0,dt:.1,seq:1});
    const motion=await two.take('motion');
    expect(motion.poses[0]?.position.x).toBe(a.data.members[0]!.position.x+24);
    expect(two.events).toHaveLength(0);
  });
  it('valida el puesto y libera la silla al desconectarse',async()=>{
    const one=await connect(),a=await one.take('joined');
    const two=await connect(a.invite);await two.take('joined');
    await one.take('roster');
    one.send({type:'desk',id:'workstation-1'});
    expect((await one.take('error')).message).toContain('Acercate');
    for(let seq=1;seq<=6;seq++){
      one.send({type:'step',x:-1,y:seq>3?-1:0,dt:.1,seq});
      await new Promise(resolve=>setTimeout(resolve,105));
    }
    one.send({type:'desk',id:'workstation-1'});
    expect((await two.take('roster')).members[0]?.desk).toBe('workstation-1');
    for(let seq=1;seq<=2;seq++)two.send({type:'step',x:0,y:-1,dt:.1,seq});
    two.send({type:'desk',id:'workstation-1'});
    expect((await two.take('error')).message).toContain('ocupado');
    one.socket.close();
    expect((await two.take('roster')).members[0]?.desk).toBe('');
    two.send({type:'desk',id:'workstation-1'});
    expect((await two.take('roster')).members[1]?.desk).toBe('workstation-1');
  });
  it('mantiene los votos privados incluso al ingresar y valida la ronda antes de crear la tarea',async()=>{
    const one=await connect(),a=await one.take('joined');
    const story={request:'Reducir ausencias',role:'paciente',goal:'confirmar',benefit:'reservar',criteria:'Recibo un correo\nPuedo confirmar'};
    one.send({type:'story',story:{...story,criteria:'  '}});
    expect((await one.take('error')).message).toContain('campos');
    one.send({type:'story',story});
    const {id,round}=(await one.take('stories')).stories[0]!;
    const estimate={type:'estimate',id,round};
    one.send({...estimate,action:'vote',points:4});
    await one.take('error');
    one.send({...estimate,action:'vote',points:13});
    expect((await one.take('stories')).stories[0]?.mine).toBe(13);
    const two=await connect(a.invite);
    expect((await two.take('joined')).data.stories).toEqual([{id,round,story,count:1}]);
    one.send({...estimate,action:'vote',points:8});
    expect((await two.take('stories')).stories).toEqual([{id,round,story,count:1}]);
    two.send({...estimate,action:'agree',points:5});
    await two.take('error');
    two.send({...estimate,action:'vote',points:3});
    expect((await two.take('stories')).stories[0]?.count).toBe(2);
    two.send({...estimate,action:'reveal'});
    expect((await two.take('stories')).stories[0]?.revealed).toEqual([3,8]);
    two.send({...estimate,action:'restart'});
    expect((await two.take('stories')).stories).toEqual([{id,round:2,story,count:0}]);
    two.send({...estimate,action:'vote',points:5});
    expect((await two.take('error')).message).toContain('cambió');
    one.send({...estimate,round:2,action:'vote',points:5});
    one.send({...estimate,round:2,action:'reveal'});
    one.send({...estimate,round:2,action:'agree',points:5});
    expect((await two.take('tasks')).tasks[0]?.story).toEqual({...story,points:5});
    two.send({...estimate,round:2,action:'agree',points:8});
    expect((await two.take('error')).message).toContain('cambió');
  });
  it('acepta únicamente destinos permitidos y elimina parámetros y fragmentos',()=>{
    expect(resourceLink('https://docs.google.com/document/u/0/d/abcdefghij/edit?foo=123#title')?.url)
      .toBe('https://docs.google.com/document/d/abcdefghij/edit');
    expect(resourceLink('https://github.com/org/project/issues/12')?.kind).toBe('GitHub');
    for(const value of ['http://github.com/org/project','https://github.com.ejemplo.com/org/project',
      'https://someone@github.com/user/repo','javascript:alert(1)','https://docs.google.com/redirect',
      'https://github.com/foo/bar/pull/xxx'])expect(resourceLink(value)).toBeUndefined();
  });
});
