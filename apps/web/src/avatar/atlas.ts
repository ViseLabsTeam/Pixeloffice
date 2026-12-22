import { frameWidth, frameHeight, directions, paintAvatar, type Appearance } from './art';

// Compose once per edit. Movement only selects a source rectangle on this sheet.
export function avatarCanvas(look:Appearance, portraitOnly=false) {
  const canvas=document.createElement('canvas');
  canvas.width=portraitOnly?frameWidth:frameWidth*3;
  canvas.height=portraitOnly?frameHeight:frameHeight*directions.length;
  const ctx=canvas.getContext('2d')!;
  paintAvatar(look,(x,y,w,h,color)=>{
    ctx.fillStyle='#'+color;
    ctx.fillRect(x,y,w,h);
  },portraitOnly);
  return canvas;
}

export function paintPreview(target:HTMLCanvasElement, sheet:HTMLCanvasElement, row=0, column=0) {
  target.width=frameWidth;
  target.height=frameHeight;
  target.getContext('2d')!.drawImage(sheet,column*frameWidth,row*frameHeight,
    frameWidth,frameHeight,0,0,frameWidth,frameHeight);
}
