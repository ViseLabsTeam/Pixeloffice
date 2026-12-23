import { maxPoints, type DrawingTool, type Ink, type Point } from '@pixel-office/contracts';
import type { LiveRoom } from '../engine/live-room';
export type { DrawingTool } from '@pixel-office/contracts';
type Brush=Omit<Ink,'points'>&{start:Point;last:Point};
type Stroke=Brush&{pointer:number;before:ImageData;samples:Point[]};
const HISTORY_LIMIT=8;
const PREVIEW_MS=70;

// Use the same bounded path for a live preview and its final, undoable mark.
function inkOf({tool,color,size,filled,samples,start,last}:Stroke):Ink{
  const path=samples.length>1?[...samples,last]:[start,last];
  const count=Math.min(path.length,maxPoints),points:number[]=[];
  for(let i=0;i<count;i++){
    const p=path[Math.round(i*(path.length-1)/(count-1))]!;
    points.push(Math.round(p.x),Math.round(p.y));
  }
  return {tool,color,size,filled,points};
}

/** A fixed logical bitmap: CSS resizing never clears or resamples the document. */
export class DrawingSurface {
  private readonly context:CanvasRenderingContext2D;
  private readonly controller=new AbortController();
  private readonly undoStack:ImageData[]=[];
  private readonly redoStack:ImageData[]=[];
  private stroke:Stroke|undefined;
  private room?:LiveRoom;
  private privateSheet?:ImageData;
  private committed?:ImageData;
  private previewTimer=0;
  private previewFrame=0;
  tool:DrawingTool='pen';
  color='#263645';
  size=6;
  filled=false;
  dirty=false;

  constructor(readonly canvas:HTMLCanvasElement,private readonly onChange:()=>void){
    canvas.width=960;canvas.height=540;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context)throw new Error('El navegador no pudo abrir el lienzo.');
    this.context=context;
    const options={signal:this.controller.signal};
    canvas.addEventListener('pointerdown',event=>{
      if(this.stroke||event.button!==0||!event.isPrimary||(this.room&&!this.room.online))return;
      event.preventDefault();canvas.focus({preventScroll:true});
      const point=this.point(event);
      this.stroke={pointer:event.pointerId,before:this.committed??this.snapshot(),start:point,last:point,samples:[],tool:this.tool,color:this.color,size:this.size,filled:this.filled};
      canvas.setPointerCapture(event.pointerId);this.draw(point);
    },options);
    canvas.addEventListener('pointermove',event=>{
      if(event.pointerId!==this.stroke?.pointer)return;
      const samples=event.getCoalescedEvents?.()||[];
      for(const sample of samples.length?samples:[event])this.draw(this.point(sample));
    },options);
    canvas.addEventListener('pointerup',event=>{
      if(event.pointerId!==this.stroke?.pointer)return;
      this.draw(this.point(event));this.finishStroke();
    },options);
    canvas.addEventListener('pointercancel',event=>{if(event.pointerId===this.stroke?.pointer)this.finishStroke(false);},options);
    canvas.addEventListener('lostpointercapture',event=>{if(event.pointerId===this.stroke?.pointer)this.finishStroke(false);},options);
    window.addEventListener('blur',()=>this.finishStroke(),options);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.finishStroke();},options);
  }
  get canUndo(){return this.room?this.room.data.paper.lines.at(-1)?.author===this.room.id:this.undoStack.length>0;}
  get canRedo(){return this.room?this.room.data.paper.redo.at(-1)?.author===this.room.id:this.redoStack.length>0;}
  get canClear(){return this.room?this.room.data.paper.lines.length>0:this.dirty;}
  get artists(){
    const room=this.room;
    return room?.data.members.filter(member=>room.previews.has(member.id)).map(member=>member.name);
  }
  sync(room?:LiveRoom){
    cancelAnimationFrame(this.previewFrame);this.previewFrame=0;
    if(room&&!this.room){this.finishStroke();this.privateSheet=this.snapshot();}
    if(!room&&this.room){
      this.finishStroke(false);
      this.context.putImageData(this.privateSheet!,0,0);
      this.privateSheet=undefined;this.committed=undefined;this.room=undefined;this.changed();return;
    }
    this.room=room;
    if(!room)return;
    if(!room.online)this.finishStroke(false);
    this.context.clearRect(0,0,this.canvas.width,this.canvas.height);
    for(const line of room.data.paper.lines)this.replay(line);
    this.committed=this.snapshot();
    this.changed(this.committed);
    if(room.previews.size||room.pendingInk.length||this.stroke)this.compose();
  }
  private replay(line:Ink){
    const start={x:line.points[0]!,y:line.points[1]!};
    const brush={...line,start,last:start};
    for(let i=2;i<line.points.length;i+=2)this.paint(brush,{x:line.points[i]!,y:line.points[i+1]!});
  }
  preview(){
    if(!this.room||this.previewFrame)return;
    this.previewFrame=requestAnimationFrame(()=>{
      this.previewFrame=0;this.compose();
    });
  }
  // Only confirmed ink changes the document, history and map. Repaint the
  // active local gesture last, including when a remote mark just committed.
  private compose(){
    if(!this.room||!this.committed)return;
    this.context.putImageData(this.committed,0,0);
    for(const ink of this.room.pendingInk)this.replay(ink);
    for(const ink of this.room.previews.values())this.replay(ink);
    if(this.stroke)this.replay(inkOf(this.stroke));
  }
  private edit(action:'undo'|'redo'|'clear'){
    if(!this.room)return false;
    const page=this.room.data.paper;
    const last=(action==='redo'?page.redo:page.lines).at(-1)?.id;
    if(last&&(action!=='clear'||window.confirm('¿Limpiar el pizarrón para toda la sala? Esta acción no se puede deshacer.'))){
      this.room.send({type:'edit',action,last});
    }
    return true;
  }
  private point(event:PointerEvent):Point{
    const rect=this.canvas.getBoundingClientRect();
    return {x:Math.max(0,Math.min(this.canvas.width,(event.clientX-rect.left)*this.canvas.width/rect.width)),
      y:Math.max(0,Math.min(this.canvas.height,(event.clientY-rect.top)*this.canvas.height/rect.height))};
  }
  private snapshot(){return this.context.getImageData(0,0,this.canvas.width,this.canvas.height);}
  private draw(point:Point){
    const stroke=this.stroke;if(!stroke)return;
    const shape=stroke.tool!=='pen'&&stroke.tool!=='eraser';
    if(this.room){
      if(!this.previewTimer)this.previewTimer=window.setTimeout(()=>{
        this.previewTimer=0;
        if(this.stroke)this.room?.send({type:'preview',ink:inkOf(this.stroke)});
      },PREVIEW_MS);
      if(shape){stroke.last=point;this.compose();return;}
      stroke.samples.push(point);
      if(stroke.samples.length>maxPoints*2)stroke.samples=stroke.samples.filter((_,i)=>i%2===0);
    }else if(shape)this.context.putImageData(stroke.before,0,0);
    this.paint(stroke,point);
  }
  private paint(stroke:Brush,point:Point){
    const ctx=this.context,shape=stroke.tool!=='pen'&&stroke.tool!=='eraser';
    ctx.save();ctx.globalCompositeOperation=stroke.tool==='eraser'?'destination-out':'source-over';
    ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.size;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    if(stroke.tool==='rectangle'){
      ctx.rect(stroke.start.x,stroke.start.y,point.x-stroke.start.x,point.y-stroke.start.y);
      if(stroke.filled)ctx.fill();else ctx.stroke();
    }else if(stroke.tool==='ellipse'){
      ctx.ellipse((stroke.start.x+point.x)/2,(stroke.start.y+point.y)/2,Math.abs(point.x-stroke.start.x)/2,Math.abs(point.y-stroke.start.y)/2,0,0,Math.PI*2);
      if(stroke.filled)ctx.fill();else ctx.stroke();
    }else{
      const start=shape?stroke.start:stroke.last;
      if(start.x===point.x&&start.y===point.y){ctx.arc(point.x,point.y,stroke.size/2,0,Math.PI*2);ctx.fill();}
      else{ctx.moveTo(start.x,start.y);ctx.lineTo(point.x,point.y);ctx.stroke();}
    }
    ctx.restore();stroke.last=point;
  }
  private pushUndo(before:ImageData){
    this.undoStack.push(before);if(this.undoStack.length>HISTORY_LIMIT)this.undoStack.shift();this.redoStack.length=0;
  }
  private changed(pixels=this.snapshot()){
    this.dirty=false;
    for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]){this.dirty=true;break;}
    this.canvas.dataset.dirty=String(this.dirty);this.onChange();
  }
  finishStroke(commit=true){
    const stroke=this.stroke;if(!stroke)return;
    this.stroke=undefined;
    clearTimeout(this.previewTimer);this.previewTimer=0;
    if(this.canvas.hasPointerCapture(stroke.pointer))this.canvas.releasePointerCapture(stroke.pointer);
    if(this.room){
      if(commit)this.room.send({type:'ink',ink:inkOf(stroke)});
      else this.room.send({type:'preview',ink:null});
      this.compose();return;
    }
    if(!commit){this.context.putImageData(stroke.before,0,0);return;}
    const after=this.snapshot();
    if(after.data.some((value,index)=>value!==stroke.before.data[index]))this.pushUndo(stroke.before);
    this.changed(after);
  }
  undo(){
    this.finishStroke();if(this.edit('undo'))return;
    const previous=this.undoStack.pop();if(!previous)return;
    this.redoStack.push(this.snapshot());this.context.putImageData(previous,0,0);this.changed(previous);
  }
  redo(){
    this.finishStroke();if(this.edit('redo'))return;
    const next=this.redoStack.pop();if(!next)return;
    this.undoStack.push(this.snapshot());this.context.putImageData(next,0,0);this.changed(next);
  }
  clear(){
    this.finishStroke();if(this.edit('clear')||!this.dirty)return;
    this.pushUndo(this.snapshot());this.context.clearRect(0,0,this.canvas.width,this.canvas.height);this.changed();
  }
  reset(){
    this.finishStroke(false);this.undoStack.length=0;this.redoStack.length=0;
    this.context.clearRect(0,0,this.canvas.width,this.canvas.height);this.changed();
  }
  png():Promise<Blob>{
    this.finishStroke();
    const output=document.createElement('canvas');output.width=this.canvas.width;output.height=this.canvas.height;
    const ctx=output.getContext('2d');
    if(!ctx)return Promise.reject(new Error('No se pudo preparar el archivo.'));
    if(this.committed)ctx.putImageData(this.committed,0,0);
    else ctx.drawImage(this.canvas,0,0);
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,output.width,output.height);
    return new Promise((resolve,reject)=>output.toBlob(blob=>blob?resolve(blob):reject(new Error('No se pudo generar el PNG.')),'image/png'));
  }
  destroy(){this.controller.abort();cancelAnimationFrame(this.previewFrame);this.finishStroke(false);this.undoStack.length=0;this.redoStack.length=0;}
}
