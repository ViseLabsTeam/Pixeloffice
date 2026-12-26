import type { IceServer, MediaLink, Signal } from '@pixel-office/contracts';
import type { AudioMixer } from './audio-mixer';

type Tracks={audio?:MediaStreamTrack;video?:MediaStreamTrack};
type Hooks={
  send:(event:Signal)=>void;
  tracks:()=>Tracks;
  render:()=>void;
  audio:AudioMixer;
};

// The server fixes the initiator and the lifetime of each pair. Camera and
// presentation use separate connections so walking away cannot expose a mic.
export class Peer {
  private pc:RTCPeerConnection;
  private queue=Promise.resolve();
  private candidates:RTCIceCandidateInit[]=[];
  private voice?:AbortController;
  private closed=false;
  private timeout=0;
  private ready=false;
  private remote:Tracks={};
  video?:MediaStream;
  failed=false;
  get connected(){return this.pc.connectionState==='connected';}
  constructor(public link:MediaLink,iceServers:IceServer[],private hooks:Hooks){
    const pc=this.pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'});
    pc.onconnectionstatechange=()=>{
      if(this.closed)return;
      if(pc.connectionState==='failed')return this.fail();
      if(this.connected)clearTimeout(this.timeout);
      hooks.render();
    };
    this.timeout=window.setTimeout(()=>{if(!this.connected)this.fail();},20000);
    pc.onicecandidate=({candidate})=>{
      if(candidate?.sdpMid&&!this.closed)
        hooks.send({type:'signal',key:link.key,kind:'ice',candidate:candidate.candidate,mid:candidate.sdpMid});
    };
    pc.ontrack=({track})=>{
      if(this.closed||link.screen&&link.offer)return;
      if(track.kind==='video')this.remote.video=track;
      else this.remote.audio=track;
      track.onunmute=track.onmute=track.onended=()=>this.receive();
      this.receive();
    };
    if(link.offer)this.run(async()=>{
      const direction=link.screen?'sendonly':'sendrecv';
      pc.addTransceiver('audio',{direction});
      pc.addTransceiver('video',{direction});
      this.ready=true;
      await this.publish();
      await this.describe('offer');
    });
  }
  private run(task:()=>Promise<void>){
    this.queue=this.queue.then(()=>{if(!this.closed)return task();}).catch(()=>this.fail());
  }
  private async describe(kind:'offer'|'answer'){
    const pc=this.pc;
    await pc.setLocalDescription(kind==='offer'?await pc.createOffer():await pc.createAnswer());
    if(!this.closed)this.hooks.send({type:'signal',kind,key:this.link.key,sdp:pc.localDescription!.sdp});
  }
  signal(event:Signal){
    this.run(async()=>{
      const pc=this.pc;
      if(event.kind==='ice'){
        const ice={candidate:event.candidate,sdpMid:event.mid};
        if(!pc.remoteDescription)this.candidates.push(ice);
        else await pc.addIceCandidate(ice);
        return;
      }
      if((event.kind==='offer')===this.link.offer)return;
      await pc.setRemoteDescription({type:event.kind,sdp:event.sdp});
      if(event.kind==='offer'){
        const slots=pc.getTransceivers();
        if(slots.length!==2||slots[0]!.receiver.track.kind!=='audio'||slots[1]!.receiver.track.kind!=='video')
          throw new Error('Canales de llamada inválidos');
        for(const slot of slots)slot.direction=this.link.screen?'recvonly':'sendrecv';
        this.ready=true;
        await this.publish();
        await this.describe('answer');
      }
      for(const ice of this.candidates.splice(0))await pc.addIceCandidate(ice);
    });
  }
  private async publish(){
    if(!this.ready||this.link.screen&&!this.link.offer)return;
    const tracks=this.hooks.tracks();
    await Promise.all(this.pc.getTransceivers().map(async slot=>{
      const track=slot.receiver.track.kind==='audio'?tracks.audio:tracks.video;
      const next=track?.readyState==='live'?track:null;
      if(slot.sender.track!==next)await slot.sender.replaceTrack(next);
    }));
  }
  update(link:MediaLink){
    this.link=link;
    this.run(()=>this.publish());
    this.receive();
  }
  private receive(){
    if(this.closed)return;
    const {audio,video}=this.remote;
    if(this.link.audio&&audio?.readyState==='live'&&!audio.muted){
      if(!this.voice){
        this.voice=new AbortController();
        void this.hooks.audio.connectParticipant(this.link.key,new MediaStream([audio]),this.voice.signal)
          .catch(()=>this.fail());
      }
    }else{this.voice?.abort();this.voice=undefined;}
    if(this.link.video&&video?.readyState==='live'&&!video.muted){
      if(this.video?.getVideoTracks()[0]!==video)this.video=new MediaStream([video]);
    }else this.video=undefined;
    this.hooks.render();
  }
  private fail(){
    if(this.closed)return;
    this.failed=true;this.close();this.hooks.render();
  }
  close(){
    if(this.closed)return;
    this.closed=true;clearTimeout(this.timeout);
    this.voice?.abort();this.video=undefined;
    this.pc.ontrack=this.pc.onicecandidate=this.pc.onconnectionstatechange=null;
    for(const receiver of this.pc.getReceivers()){
      receiver.track.onmute=receiver.track.onunmute=receiver.track.onended=null;
      receiver.track.stop();
    }
    this.pc.close();
  }
}
