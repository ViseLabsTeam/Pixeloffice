import './board.css';
import type { LiveRoom } from '../engine/live-room';
import { type ScreenShare } from '../media/screen-share';
import { DrawingSurface, type DrawingTool } from './drawing-surface';

function element<T extends HTMLElement>(id:string):T{
  const node=document.getElementById(id);if(!node)throw new Error(`Elemento de pizarrón ausente: ${id}`);return node as T;
}
type Tab='draw'|'screen';
interface BoardCallbacks{blocked:(blocked:boolean)=>void;changed:(dirty:boolean)=>void;}
export type SharedScreen={
  reserved:boolean; waiting:boolean; presenter:string; live:boolean; watching:boolean; remote?:MediaStream;
  error:string; available:boolean; action:()=>void; cancel:()=>void;
};

export class BoardPanel {
  private readonly controller=new AbortController();
  private readonly dialog=element<HTMLDialogElement>('board-dialog');
  private readonly video=element<HTMLVideoElement>('screen-preview');
  private readonly drawing:DrawingSurface;
  private readonly canvasResize:ResizeObserver;
  private tab:Tab='draw';
  private shared?:SharedScreen;
  sharing(shared?:SharedScreen){
    this.shared=shared;
    this.renderScreen();
  }
  private previousFocus:HTMLElement|undefined;
  private destroyed=false;
  private readonly downloads=new Map<string,number>();

  constructor(private readonly screen:ScreenShare,private readonly callbacks:BoardCallbacks){
    const options={signal:this.controller.signal};
    const click=(id:string,fn:()=>void)=>element(id).addEventListener('click',fn,options);
    this.drawing=new DrawingSurface(element<HTMLCanvasElement>('board-canvas'),()=>{
      this.renderDrawing();this.callbacks.changed(this.drawing.dirty);
    });
    // Enlarge the visible sheet to fit the right pane, without changing the bitmap or its history.
    this.canvasResize=new ResizeObserver(entries=>{
      const bounds=entries[0]?.contentRect;if(!bounds||bounds.width<=0||bounds.height<=0)return;
      const canvas=this.drawing.canvas,scale=Math.min(bounds.width/canvas.width,bounds.height/canvas.height);
      canvas.style.width=`${canvas.width*scale}px`;canvas.style.height=`${canvas.height*scale}px`;
    });
    this.canvasResize.observe(element('board-stage'));
    click('board-close',()=>this.close());
    this.dialog.addEventListener('cancel',event=>{
      event.preventDefault();
      if(this.dialog.classList.contains('expanded'))this.expand(false);
      else this.close();
    },options);
    const sizeButton=document.createElement('button');
    sizeButton.type='button';sizeButton.id='screen-size';sizeButton.className='pixel-button';
    this.video.after(sizeButton);this.expand(false);
    click('screen-size',()=>this.expand(!this.dialog.classList.contains('expanded')));
    for(const tab of ['draw','screen'] as const){
      const button=element(`board-tab-${tab}`);
      button.addEventListener('click',()=>this.selectTab(tab),options);
      button.addEventListener('keydown',event=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
        event.preventDefault();const next=event.key==='Home'?'draw':event.key==='End'?'screen':tab==='draw'?'screen':'draw';
        this.selectTab(next);element(`board-tab-${next}`).focus();
      },options);
    }
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-drawing-tool]')){
      button.addEventListener('click',()=>{this.drawing.finishStroke();this.drawing.tool=button.dataset.drawingTool as DrawingTool;this.renderDrawing();},options);
    }
    const color=element<HTMLInputElement>('board-color');
    color.addEventListener('input',()=>{this.drawing.color=color.value;this.renderDrawing();},options);
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-drawing-color]')){
      button.addEventListener('click',()=>{color.value=button.dataset.drawingColor!;this.drawing.color=color.value;this.renderDrawing();},options);
    }
    const size=element<HTMLInputElement>('board-size');
    size.addEventListener('input',()=>{
      this.drawing.size=Number(size.value);element<HTMLOutputElement>('board-size-value').value=`${size.value} px`;
    },options);
    element<HTMLInputElement>('board-fill').addEventListener('change',event=>{this.drawing.filled=(event.target as HTMLInputElement).checked;},options);
    click('board-undo',()=>this.drawing.undo());click('board-redo',()=>this.drawing.redo());click('board-clear',()=>this.drawing.clear());
    click('board-download',()=>{void this.download();});
    click('screen-toggle',()=>{
      if(screen.active||screen.pending)screen.stop();
      else if(this.shared&&!this.shared.reserved)this.shared.action();
      else void screen.start(element<HTMLInputElement>('screen-audio').checked);
    });
    click('board-stop-presentation',()=>{
      if(screen.active||screen.pending)screen.stop();
      else this.shared?.cancel();
    });
    screen.addEventListener('change',()=>this.renderScreen(),options);
    this.dialog.addEventListener('keydown',event=>{
      if(this.tab!=='draw'||event.altKey||event.target instanceof Element&&event.target.closest('input,textarea,select'))return;
      const key=event.key.toLowerCase();
      if(event.ctrlKey||event.metaKey){
        if(key==='z'){event.preventDefault();if(event.shiftKey)this.drawing.redo();else this.drawing.undo();}
        else if(key==='y'){event.preventDefault();this.drawing.redo();}
        return;
      }
      const tool:DrawingTool|undefined=({b:'pen',e:'eraser',l:'line',r:'rectangle',o:'ellipse'} as const)[key as 'b'|'e'|'l'|'r'|'o'];
      if(tool){event.preventDefault();this.drawing.finishStroke();this.drawing.tool=tool;this.renderDrawing();}
    },options);
    this.renderDrawing();this.renderScreen();
  }
  get isOpen(){return this.dialog.open;}
  private expand(active:boolean){
    this.dialog.classList.toggle('expanded',active);
    element('screen-size').textContent=active?'Reducir':'Ampliar';
  }
  get dirty(){return this.drawing.dirty;}
  private showArtists(){
    const names=this.drawing.artists,label=element('board-artists');
    label.hidden=!names;
    if(!names)return;
    const text=!names.length?'Pizarrón compartido':names.length===1?`${names[0]} dibuja`:`${names.length} personas dibujan`;
    if(label.textContent!==text)label.textContent=text;
    const title=names.join(', ');
    if(label.title!==title)label.title=title;
  }
  preview(){
    if(!this.isOpen)return;
    this.showArtists();
    this.drawing.preview();
  }
  sync(room?:LiveRoom){
    this.drawing.sync(room);
    this.showArtists();
    element('board-description').textContent=!room?'Tu dibujo es individual y se conserva al cerrar este panel.':
      room.online?'Dibujen juntos en tiempo real. Podés deshacer el último trazo si es tuyo.':
      'Reconectando con la sala. Esperá para seguir dibujando.';
  }
  open(tab:Tab='draw'){
    if(this.destroyed)return;
    if(!this.isOpen){this.previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:undefined;this.callbacks.blocked(true);this.dialog.showModal();}
    this.selectTab(tab);this.preview();this.dialog.scrollTop=0;element(`board-tab-${tab}`).focus();
  }
  private selectTab(tab:Tab){
    if(tab==='draw'&&this.shared?.watching)this.shared.cancel();
    this.drawing.finishStroke();this.tab=tab;
    for(const name of ['draw','screen'] as const){
      const active=name===tab;const button=element(`board-tab-${name}`);
      button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;element(`board-panel-${name}`).hidden=!active;
      element(`board-tools-${name}`).hidden=!active;
    }
    this.renderScreen();
  }
  close(){
    this.expand(false);
    this.drawing.finishStroke();
    if(this.screen.active||this.screen.pending)this.screen.stop();
    else if(this.shared?.reserved||this.shared?.waiting||this.shared?.watching)this.shared.cancel();
    this.video.pause();this.video.srcObject=null;
    if(!this.isOpen)return;
    this.dialog.close();this.callbacks.blocked(false);
    if(!this.destroyed){
      const focus=this.previousFocus?.isConnected?this.previousFocus:element('world');focus.focus({preventScroll:true});
    }
  }
  private renderDrawing(){
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-drawing-tool]'))button.setAttribute('aria-pressed',String(button.dataset.drawingTool===this.drawing.tool));
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-drawing-color]'))button.setAttribute('aria-pressed',String(button.dataset.drawingColor===this.drawing.color));
    element<HTMLButtonElement>('board-undo').disabled=!this.drawing.canUndo;
    element<HTMLButtonElement>('board-redo').disabled=!this.drawing.canRedo;
    element<HTMLButtonElement>('board-clear').disabled=!this.drawing.canClear;
    element<HTMLInputElement>('board-fill').disabled=!['rectangle','ellipse'].includes(this.drawing.tool);
    element('board-canvas').dataset.tool=this.drawing.tool;
    element('board-document-state').textContent=this.drawing.dirty?'Con dibujos':'Lienzo limpio';
  }
  private renderScreen(){
    const active=this.screen.active,pending=this.screen.pending,s=this.shared;
    const other=s?.presenter,watching=!!s?.watching;
    const button=element<HTMLButtonElement>('screen-toggle');
    button.disabled=this.destroyed||!!s&&(!s.available||s.waiting)||(other?!s.live:!this.screen.supported);
    button.textContent=other?(watching?'Dejar de ver':'Ver presentación'):active?'Dejar de presentar':pending?'Cancelar solicitud':
      s?.reserved?'Elegir pantalla':s?.waiting?'Reservando…':s?'Reservar turno':'Presentar pantalla';
    button.setAttribute('aria-pressed',String(active||watching));
    element<HTMLInputElement>('screen-audio').disabled=active||pending||!!other;
    element('screen-audio').closest('label')!.hidden=!!other;
    element('board-stop-presentation').hidden=!active&&!pending&&!s?.reserved;
    element('board-stop-presentation').textContent=active?'Detener presentación':pending?'Cancelar presentación':'Liberar turno';
    element('screen-privacy').textContent=s?'Toda la sala puede ver la presentación y escuchar el audio que incluyas. Al cerrar, solo se detiene tu propia captura.':
      'A solas, la vista es local. Cerrar el pizarrón detiene tu captura.';
    element('screen-status').textContent=s?.error||(other?(watching?(s.remote?'Viendo en directo.':'Conectando con la presentación…'):'Podés mirar sin activar cámara ni micrófono.'):
      !this.screen.supported?'La captura requiere un navegador compatible en HTTPS o localhost.':
      s?.reserved&&!pending?'Turno reservado por un minuto. Elegí qué compartir.':this.screen.message);
    element('screen-status').dataset.error=String(!!s?.error||!other&&(this.screen.error||!this.screen.supported));
    element('screen-source').textContent=other?other+(s.live?' está presentando':' reservó el turno'):active?`${this.screen.label} · ${this.screen.hasAudio?'Con audio de la fuente':'Sin audio de la fuente'}`:'Sin presentación activa';
    const stream=this.isOpen&&this.tab==='screen'?(s?.remote??this.screen.stream):null;
    if(!stream)this.expand(false);
    element('screen-size').hidden=!stream;
    element('screen-placeholder').hidden=!!stream;this.video.hidden=!stream;
    if(this.video.srcObject!==stream){
      this.video.pause();this.video.srcObject=stream??null;
      if(stream)void this.video.play().catch(()=>{
        if(this.video.srcObject===stream)element('screen-status').textContent='La captura está activa, pero la vista previa no pudo reproducirse. Cerrá y volvé a presentar.';
      });
    }
  }
  private async download(){
    const button=element<HTMLButtonElement>('board-download');button.disabled=true;
    try{
      const blob=await this.drawing.png();if(this.destroyed)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='pixel-office-pizarron.png';
      document.body.append(link);link.click();link.remove();
      const timer=window.setTimeout(()=>{URL.revokeObjectURL(url);this.downloads.delete(url);},1000);this.downloads.set(url,timer);
      element('board-message').textContent='PNG preparado para descargar.';
    }catch(error){element('board-message').textContent=error instanceof Error?error.message:'No se pudo descargar el dibujo.';}
    finally{if(!this.destroyed)button.disabled=false;}
  }
  reset(){this.close();this.drawing.reset();element('board-message').textContent='';}
  destroy(){
    this.destroyed=true;this.controller.abort();this.canvasResize.disconnect();this.close();this.drawing.destroy();
    for(const [url,timer] of this.downloads){clearTimeout(timer);URL.revokeObjectURL(url);}this.downloads.clear();
  }
}
