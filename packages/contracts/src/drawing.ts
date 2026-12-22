export type DrawingTool='pen'|'eraser'|'line'|'rectangle'|'ellipse';
export type Ink={tool:DrawingTool;color:string;size:number;filled:boolean;points:number[]};
export type Mark=Ink&{author:string;id:number};
export type Paper={lines:Mark[];redo:Mark[]};
export type DrawingChange={action:'append';line:Mark}|{action:'undo'|'redo'|'clear'};
export const blankPaper=():Paper=>({lines:[],redo:[]});
export const maxLines=160;
export const maxPoints=120;

export function validInk(ink:Ink){
  return !!ink&&typeof ink==='object'&&Object.keys(ink).length===5&&
    ['pen','eraser','line','rectangle','ellipse'].includes(ink.tool)&&
    typeof ink.color==='string'&&/^#[a-f0-9]{6}$/i.test(ink.color)&&
    typeof ink.filled==='boolean'&&Number.isInteger(ink.size)&&ink.size>=1&&ink.size<=48&&
    Array.isArray(ink.points)&&ink.points.length>=4&&ink.points.length<=maxPoints*2&&ink.points.length%2===0&&
    ink.points.every((p,i)=>Number.isInteger(p)&&p>=0&&p<=(i%2?540:960));
}
// Apply commands in server order. A new mark discards the redo branch.
export function applyDrawing(paper:Paper,change:DrawingChange){
  switch(change.action){
    case 'append':paper.lines.push(change.line);paper.redo.length=0;break;
    case 'undo':paper.redo.push(paper.lines.pop()!);if(paper.redo.length>8)paper.redo.shift();break;
    case 'redo':paper.lines.push(paper.redo.pop()!);break;
    case 'clear':paper.lines.length=0;paper.redo.length=0;break;
  }
}
