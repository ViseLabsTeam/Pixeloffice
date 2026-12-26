import './call.css';
import { quiet, type MediaView, type Signal } from '@pixel-office/contracts';
import type { LiveRoom } from '../engine/live-room';
import type { AudioMixer } from '../media/audio-mixer';
import type { LocalMedia } from '../media/local-media';
import type { ScreenShare } from '../media/screen-share';
import { Peer } from '../media/peer';
import type { BoardPanel } from './board-panel';
import { el, node } from './work-elements';

const empty=():MediaView=>({type:'media',self:quiet(),presenter:'',live:false,links:[],error:''});
const supported=typeof RTCPeerConnection!=='undefined';

export class CallPanel {
  private peers=new Map<string,Peer>();
  private tiles=new Map<string,HTMLElement>();
  private view=empty();
  private desired=quiet();
  private online=false;
  private meter=0;
  private work=el<HTMLDialogElement>('work');
  private notice='';
  private choosing=false;

  constructor(private room:LiveRoom,private local:LocalMedia,private screen:ScreenShare,
    private audio:AudioMixer,private board:BoardPanel,signal:AbortSignal){
    const click=(id:string,fn:()=>void)=>el(id).addEventListener('click',fn,{signal});
    click('call-toggle',()=>{
      const joining=!this.desired.call;
      // A local preview must never become a broadcast by joining or reconnecting.
      this.local.inCall=this.desired.call=joining;
      this.local.stopAll();
      if(joining)this.enableAudio();
      this.publish();
    });
    click('call-mic',()=>{void local.toggle('microphone');});
    click('call-camera',()=>{void local.toggle('camera');});
    click('see-screen',()=>{
      this.work.close();
      this.board.open('screen');
      if(!this.desired.watching)this.screenAction();
    });
    local.addEventListener('change',()=>{
      if(!this.desired.call)return;
      const status=el('media-status');
      this.notice=status.dataset.error==='true'?status.textContent??'':'';
      if(this.desired.camera!==!!local.camera||this.desired.mic!==!!local.mic)this.publish();
      this.render();
    },{signal});
    screen.addEventListener('change',()=>{
      if(!this.online)return;
      if(screen.pending){this.choosing=true;return;}
      if(this.choosing||this.desired.presentation==='live'){
        this.choosing=false;
        this.desired.presentation=screen.active?'live':'off';
        this.publish();
      }
    },{signal});
    const observer=new MutationObserver(()=>this.render());
    observer.observe(this.work,{attributes:true,attributeFilter:['open']});
    signal.addEventListener('abort',()=>{observer.disconnect();this.reset();},{once:true});
  }
  private enableAudio(){
    void this.audio.enable().catch(()=>{this.notice='Revisá el permiso de audio del navegador.';this.render();});
  }
  private screenAction(){
    if(this.view.presenter&&this.view.presenter!==this.room.id){
      if(this.desired.watching){this.cancel();return;}
      if(!this.view.live)return;
      this.enableAudio();
      this.desired.watching=this.view.presenter;
    }else this.desired.presentation='reserved';
    this.publish();
  }
  private cancel(){
    this.desired.presentation='off';this.desired.watching='';
    this.publish();
  }
  private publish(){
    if(!this.online)return;
    this.notice='';
    const state=this.desired;
    state.mic=state.call&&!!this.local.mic;
    state.camera=state.call&&!!this.local.camera;
    state.sound=state.presentation==='live'&&this.screen.hasAudio;
    this.room.send({type:'media',state});
    this.render();
  }
  private reset(){
    this.online=false;this.choosing=false;
    this.local.inCall=false;
    this.view=empty();this.desired=quiet();this.notice='';
    for(const peer of this.peers.values())peer.close();
    this.peers.clear();
    clearInterval(this.meter);this.meter=0;
    this.local.stopAll();this.screen.stop();
    this.render();
  }
  sync(){
    if(this.room.online!==this.online){
      this.reset();
      this.online=this.room.online;
    }
    this.render();
  }
  receive(event:MediaView|Signal){
    if(event.type==='signal'){this.peers.get(event.key)?.signal(event);return;}
    this.view=event;
    if(event.error){
      this.notice=event.error;
      this.desired={...event.self};
      this.local.inCall=event.self.call;
      if(event.self.presentation==='off'&&(this.screen.active||this.screen.pending)){
        this.choosing=false;this.screen.stop(event.error);
      }
    }
    if(this.desired.watching&&(!event.live||this.desired.watching!==event.presenter))this.desired.watching='';
    for(const [key,peer] of this.peers){
      if(!event.links.some(link=>link.key===key)){peer.close();this.peers.delete(key);}
    }
    for(const link of event.links){
      const peer=this.peers.get(link.key);
      if(peer){peer.update(link);continue;}
      if(!supported)continue;
      try{
        this.peers.set(link.key,new Peer(link,this.room.ice,{
          audio:this.audio,send:e=>this.room.send(e),render:()=>this.render(),
          tracks:()=>link.screen?{
            video:this.screen.stream?.getVideoTracks()[0],audio:this.screen.stream?.getAudioTracks()[0]
          }:this.desired.call?{video:this.local.camera,audio:this.local.mic}:{}
        }));
      }catch{this.notice='No se pudo abrir la llamada en este navegador.';}
    }
    this.render();
  }
  private name(id:string){return this.room.data.members.find(m=>m.id===id)?.name??'Participante';}
  private tile(peer:Peer){
    const {key,peer:id,audio,video}=peer.link;
    let item=this.tiles.get(key);
    if(!item){
      item=node('article');
      const camera=node('video');
      camera.autoplay=camera.playsInline=camera.muted=true;
      item.append(camera,node('strong'),node('span'));
      el('call-peers').append(item);this.tiles.set(key,item);
    }
    const camera=item.querySelector('video')!;
    camera.hidden=!peer.video;
    if(camera.srcObject!==(peer.video??null)){
      camera.srcObject=peer.video??null;
      if(peer.video)void camera.play().catch(()=>{camera.controls=true;});
    }
    const name=this.name(id),title=item.querySelector('strong')!;
    if(title.textContent!==name){
      title.textContent=name;
      camera.setAttribute('aria-label','Cámara de '+name);
    }
    const talking=audio&&this.audio.speaking(key);
    item.classList.toggle('talking',talking);
    const label=peer.failed?'Sin conexión':!peer.connected?'Conectando…':talking?'Hablando':audio?'Con micrófono':video?'En cámara':'Escuchando';
    const status=item.querySelector('span')!;
    if(status.textContent!==label)status.textContent=label;
  }
  private render(){
    const {presenter,live,self}=this.view;
    const other=presenter&&presenter!==this.room.id?this.name(presenter):'';
    const watching=this.desired.watching;
    const peers=Array.from(this.peers.values());
    const receiver=peers.find(p=>p.link.screen&&!p.link.offer);
    const calls=peers.filter(p=>!p.link.screen);
    const failed=peers.some(p=>p.failed);
    const error=!supported?'Tu navegador no admite llamadas.':failed?'No se pudo conectar. Volvé a unirte o probá otra red.':this.notice;
    const joined=this.desired.call;
    const panel=el('call'),hud=el('call-hud');
    const floating=!this.work.open;
    const parent=floating?hud:el('call-slot');
    if(panel.parentElement!==parent)parent.append(panel);
    panel.hidden=!this.online;
    hud.hidden=!this.online||!floating||!(joined||other&&live);
    el('call-state').textContent=!supported?'Sin soporte':!joined?'Por proximidad':
      calls.length?calls.filter(p=>p.connected).length+' en línea':'Buscando cerca';
    const toggle=el<HTMLButtonElement>('call-toggle');
    toggle.disabled=!supported;
    toggle.textContent=joined?'Salir de llamada':'Unirme a la llamada';
    toggle.setAttribute('aria-pressed',String(joined));
    for(const [id,label,on] of [['call-mic','Micrófono',this.local.mic],['call-camera','Cámara',this.local.camera]] as const){
      const button=el(id);
      button.hidden=!joined;
      button.textContent=label+(on?' ✓':' ×');
      button.setAttribute('aria-label',(on?'Apagar ':'Activar ')+label.toLowerCase());
      button.setAttribute('aria-pressed',String(!!on));
    }
    el('call-info').textContent=error||(joined?'Solo te escuchan y ven quienes estén cerca, sin tabiques de por medio.':
      'Hablá con quienes estén cerca. Entrás con la cámara y el micrófono apagados.');
    el('call-info').classList.toggle('call-error',!!error);
    el('see-screen').hidden=!other||!live||!supported;
    el('see-screen').textContent='Ver pantalla de '+other;
    for(const [key,item] of this.tiles)if(!this.peers.has(key)){
      item.querySelector('video')!.srcObject=null;item.remove();this.tiles.delete(key);
    }
    for(const peer of calls)this.tile(peer);
    if(!this.meter&&calls.length)this.meter=window.setInterval(()=>{
      if(!document.hidden)for(const peer of this.peers.values())if(!peer.link.screen)this.tile(peer);
    },250);
    if(this.meter&&!calls.length){clearInterval(this.meter);this.meter=0;}
    this.board.sharing(this.online?{
      reserved:self.presentation==='reserved'&&this.desired.presentation==='reserved',
      waiting:self.presentation==='off'&&this.desired.presentation==='reserved',
      presenter:other,live,watching:!!watching,remote:receiver?.video,error:receiver?.failed?error:this.notice,
      available:supported,action:()=>this.screenAction(),cancel:()=>this.cancel()
    }:undefined);
  }
}
