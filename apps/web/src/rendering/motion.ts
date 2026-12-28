import type { AnimatedPiece, Family } from '../engine/catalog';
import { brush, gold, ink, shade, surface, white } from './pixels';

type Pen=ReturnType<typeof brush>;
const turn=Math.PI*2;
const sizes={clock:[32,27],coffee:[24,35],fan:[32,39],lava:[20,30],aquarium:[38,26]} as const;
export function clockAngles(date:Date){
  const minute=date.getMinutes()+date.getSeconds()/60;
  return {hour:(date.getHours()%12+minute/60)*turn/12,minute:minute*turn/60,second:date.getSeconds()*turn/60};
}

function clock(p:Pen,family:Family|undefined,now:number,still:boolean,preview:boolean){
  const {box,disk,line,panel,frame,dark,base,light,trim,accent}=p;
  const date=new Date(now);
  const swing=still?0:Math.sin(now*turn/1800);
  const antique=family==='medieval',cuckoo=family==='rustic';
  if(family==='future'){
    panel(0,4,32,18);box(2,7,28,11,ink);box(5,19,22,1,accent);
    const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
    const time=String(date.getHours()).padStart(2,'0')+String(date.getMinutes()).padStart(2,'0');
    for(let i=0;i<4;i++){
      const rows=digits[Number(time[i])]!;
      for(let y=0;y<5;y++)for(let x=0;x<3;x++){
        if(Number(rows[y])&(4>>x))box(5+i*5+(i>=2?4:0)+x,8+y*2,1,2,accent);
      }
    }
    if(still||date.getSeconds()%2===0){box(15,10,2,2,white);box(15,14,2,2,white);}
    return;
  }
  let x=16,y=13,r=9;
  if(antique){
    y=8;r=6;
    panel(7,1,18,25);panel(5,1,22,4,trim);panel(5,23,22,4,trim);
    box(10,11,12,12,ink);box(9,5,1,18,trim);box(22,5,1,18,trim);
    const tip=x+3*swing;
    line(x,12,tip,20-swing*swing,gold);
    disk(tip,20-swing*swing,2,trim);disk(tip,19-swing*swing,1,gold);
  }else if(cuckoo){
    y=14;r=5;
    for(const i of [-1,1]){
      const bottom=24+Math.round(swing*i);
      line(x+i*4,18,x+i*4,bottom,frame);disk(x+i*4,bottom,1,trim);
    }
    panel(6,6,21,15);
    for(let i=0;i<10;i++){
      box(15-i,1+i,3+2*i,1,dark);
      for(const side of [-1,1])box(x+i*side,1+i,2,2,ink);
    }
    for(const side of [-1,1]){
      line(x,0,x+13*side,9,ink);line(x,1,x+13*side,10,trim);
    }
    box(14,4,5,5,ink);
    const phase=now%(preview?6000:60000);
    if(!still&&phase<3800){
      const birdX=16+Math.round(2*Math.sin(phase*turn/950));
      disk(birdX,6,2,gold);box(birdX,5,1,1,ink);box(birdX+2,6,2,1,'#fe6940');
      box(birdX-3,6,2,2,'#ef854e');
      if(phase%950<480){box(23,3,1,4,white);box(21,6,2,2,white);box(24,3,2,1,white);}
    }else box(15,5,3,4,base);
  }else if(family){
    disk(x,y,12,ink);disk(x,y,11,trim);disk(x,y,10,base);
  }else{
    x=15;r=8;
  }
  const neon=family==='cyber';
  const hand=neon?accent:ink;
  disk(x,y,r,neon?frame:white);
  for(let i=0;i<12;i+=r<7?3:1){
    box(x+Math.sin(i*turn/12)*(r-1),y-Math.cos(i*turn/12)*(r-1),1,1,i%3?dark:hand);
  }
  const angles=clockAngles(date);
  function needle(angle:number,length:number,color:string){
    line(x,y,x+Math.sin(angle)*length,y-Math.cos(angle)*length,color);
  }
  needle(angles.hour,r*0.5,hand);
  needle(angles.minute,r*0.8,neon?light:hand);
  if(!still&&r>=8)needle(angles.second,r-1,'#f05568');
  box(x,y,1,1,neon?trim:'#ba5350');
}

function coffee(p:Pen,custom:boolean,ms:number,preview:boolean){
  const {box,disk,panel,light,trim,accent,frame}=p;
  if(custom){
    panel(0,12,24,23);box(2,16,20,3,frame);box(2,20,20,12,ink);
    for(const x of [4,13]){
      box(x,17,2,1,accent);box(x+4,17,2,1,gold);
      box(x,20,6,2,light);box(x+2,22,2,2,trim);
      box(x+4,26,3,3,white);box(x,25,5,5,white);box(x+1,25,3,1,'#895043');
      box(x,30,5,1,trim);box(x+1,26,1,3,light);
    }
    box(3,32,18,1,accent);
  }
  const t=ms%(preview?4200:16000);
  if(t>=3600)return;
  for(let i=0;i<3;i++){
    const f=(t-i*530)/2400;
    if(f<0||f>=1)continue;
    const x=5+i*5+Math.sin(f*7+i)*2,y=14-12*f;
    disk(x,y,1,white+'99');box(x+1,y+2,1,2,white+'bb');
    if(f>0.4)box(x-2,y,1,2,white+'88');
  }
}

function fan(p:Pen,ms:number){
  const {box,line,disk,panel,frame,base,light,trim,accent}=p;
  box(5,35,22,3,shade);panel(7,32,18,5);panel(13,22,6,12);
  disk(16,14,14,ink);disk(16,14,13,base);disk(16,14,12,frame);
  for(let i=0;i<4;i++){
    const a=turn*(ms/1290+i/4);
    for(let r=2;r<=9;r++){
      const x=16+r*Math.sin(a+r*0.055),y=14+r*Math.cos(a+r*0.055);
      disk(x,y,r>6?2:1,light);box(x,y,1,2,accent);
    }
  }
  for(let i=0;i<8;i++)line(16,14,16+12*Math.sin(i*turn/8),14+12*Math.cos(i*turn/8),ink+'99');
  disk(16,14,3,ink);disk(16,14,2,trim);box(15,13,2,1,white);
}

function lava(p:Pen,ms:number){
  const {box,disk,panel,frame,light,trim,accent,tech}=p;
  const wax=tech?accent:'#ff8554';
  disk(10,14,10,wax+'29');box(3,27,15,3,shade);
  for(let y=3;y<24;y++){
    const half=3+Math.floor(y/6);
    box(10-half,y,2*half+1,1,ink);box(11-half,y,2*half-1,1,tech?frame:'#9e315f');
    box(11-half,y,1,1,light+'bb');
  }
  for(let i=0;i<3;i++){
    const a=ms*turn/7300+i*turn/3;
    const y=14+7*Math.sin(a),x=10+Math.sin(2*a+i)*(y>12?2:1);
    disk(x,y,y>12?3:2,wax);disk(x,y-1,1,white);
    box(x+1,y+3,1,1,wax);
  }
  panel(5,0,11,5);panel(3,23,15,6);box(6,25,9,2,trim);box(9,25,3,1,white);
}

function aquarium(p:Pen,ms:number){
  const {box,line,panel,disk,accent}=p;
  panel(0,0,38,26);box(2,4,34,18,'#205577');box(2,5,34,7,'#287aa3');
  box(2,4,34,1,'#9deded');box(3,5,1,15,'#b7fcff70');
  for(let i=0;i<6;i++){
    box(3+i*5,20+i%2,6,2,'#dfae78');
    const x=i<3?5+2*i:21+2*i;
    line(x,20,x+Math.sin(ms/740+i)*2,15+i%3,'#6cd991');
    const t=(ms/3400+i/6)%1;
    box(12+i*4+Math.cos(t*10+i),20-t*15,1,1,'#acfaff');
  }
  for(let i=0;i<2;i++){
    const a=ms*turn/(i?8000:6200)+i*2;
    const x=19+10*Math.sin(a),y=9+6*i+Math.sin(3*a);
    const dir=Math.cos(a)>0?1:-1;
    disk(x,y,2,i?gold:'#ff856c');box(x+dir,y-1,1,1,ink);
    box(x-dir*3,y-1,1,3,i?accent:white);box(x-dir*4,y-2,1,5,i?gold:'#ff856c');
  }
}

// Reuse a tiny offscreen canvas per active object. No frame history, sprite
// downloads, or individual timers. The shop can show a shorter demo cycle.
export class MotionSprite {
  private ctx:CanvasRenderingContext2D;
  private pen:Pen;
  private previous=-1;
  constructor(readonly piece:AnimatedPiece,readonly family?:Family){
    const [w,h]=sizes[piece];
    this.ctx=surface(w,h);
    this.pen=brush(this.ctx,family??'modern');
  }
  frame(now:number,still=false,preview=false){
    const {piece,ctx,pen}=this;
    const seconds=piece==='clock'&&this.family!=='medieval'&&this.family!=='rustic';
    const key=still?Math.floor(now/60000):Math.floor(now/(seconds?1000:80));
    if(key===this.previous)return ctx.canvas;
    this.previous=key;
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    const ms=still?5800:now;
    switch(piece){
      case 'clock': clock(pen,this.family,now,still,preview);break;
      case 'coffee': coffee(pen,!!this.family,ms,preview);break;
      case 'fan': fan(pen,ms);break;
      case 'lava': lava(pen,ms);break;
      case 'aquarium': aquarium(pen,ms);break;
    }
    return ctx.canvas;
  }
}
