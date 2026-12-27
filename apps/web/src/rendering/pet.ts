import { type Direction } from '@pixel-office/contracts';
import { type Companion, type PetAction, type PetConfig, type PetStyle } from '../engine/companion';

const faces={
  bunny:[
    '..##......##..','.#op#....#po#.','.#op#....#po#.','.#op######po#.',
    '.#oooooooooo#.','#oooooooooooo#','#oowwwwwwwwoo#','#ow#wwwwww#wo#',
    '#ow#wwwwww#wo#','#wppwwrrwwppw#','.#wwww##wwww#.','..#wwwwwwww#..','...########...'
  ],
  panda:[
    '.###......###.','#bbb######bbb#','#bbowwwwwwobb#','#bowwwwwwwwob#',
    '.#wwwwwwwwww#.','#wwbbwwwwbbww#','#wbbbbwwbbbbw#','#wb#bbwwbb#bw#',
    '#wb#bwwwwb#bw#','#wwbww##wwbww#','.#wpwwwwwwpw#.','..#wwwwwwww#..','...########...'
  ],
  cat:[
    '.##........##.','.#o#......#o#.','.#op######po#.','.#ppooccoopp#.',
    '.#oococcocoo#.','#oooccooccooo#','#ooowwwwwwooo#','#oo#wwwwww#oo#',
    '#wo#wwwwww#ow#','#wwwwo##owwww#','.#ppwwrrwwpp#.','..#wwwrrwww#..','...########...'
  ],
  dog:[
    '....######....','..##oooooo##..','.#ccooowwooc#.','#cccoowwwoocc#',
    '#ccboowwwwooc#','#ccboowwwwobc#','#cbowwwwwwobc#','#cb#wwwwww#bc#',
    '.#b#wwwwww#b#.','..#ww####ww#..','..#www##www#..','...#wwppww#...','....##rr##....'
  ]
};
const sideFaces={
  bunny:['..##.##.....','.#op#op#....','.#op#op#....','.#op####....','.#oooooo##..','#oooooowww#.','#ooooowwwww#','#ooowwww#ww#','#ooowwww#ww#','#ooowwppwww#','.#oowwwwwwr#','..#wwwwwww#.','...#######..'],
  panda:['..###.......','.#bbb####...','#bbbowwww#..','#bbowwwwww#.','.#owwwwwww#.','#oowwwbbbw#.','#oowwbbbbbw#','#oowwbbb#bw#','#oowwwbb#bw#','#oowwwwppw##','.#oowwwwww##','..#wwwwwww#.','...#######..'],
  cat:['.#......##..','.#o#...#o#..','.#op###po#..','.#ppoooooo#.','.#oocococo#.','#oooccooooo#','#ooocooowww#','#ooccoww#ww#','#oooowww#ww#','#ooowwwwwww#','.#oowwppwwr#','..#wwwwwww#.','...#######..'],
  dog:['...#####....','..#ooooo#...','.#occcooo#..','.#cccccooo#.','#obccccoow#.','#obccccoow#.','#obcccoowww#','#obbbcoo#ww#','#oobbwoo#ww#','#ooowwwwww##','.#oowwwwww##','..#wwwwppw#.','...####rr#..']
};
const backFaces={
  bunny:['..##......##..','.#oo#....#oo#.','.#oo#....#oo#.','.#oo######oo#.','.#oooooooooo#.','#oooooooooooo#','#oooooooooooo#','#oooooooooooo#','#oooooooooooo#','#cooooooooooc#','.#cooooooooc#.','..#cccccccc#..','...########...'],
  panda:['.###......###.','#bbb######bbb#','#bbowwwwwwobb#','#bowwwwwwwwob#','.#wwwwwwwwww#.','#owwwwwwwwwwo#','#owwwwwwwwwwo#','#owwwwwwwwwwo#','#owwwwwwwwwwo#','#oowwwwwwwwoo#','.#oooooooooo#.','..#bbbbbbbb#..','...########...'],
  cat:['.##........##.','.#o#......#o#.','.#oo######oo#.','.#oooooccooo#.','.#oococcocoo#.','#oooccooccooo#','#ocooooooooco#','#oocoooooocoo#','#ooocoooocooo#','#cooooooooooc#','.#cooooooooc#.','..#cccccccc#..','...########...'],
  dog:['....######....','..##oooooo##..','.#ccoooooocc#.','#cccooooooccc#','#ccboooooobcc#','#ccboooooobcc#','#cboooooooobc#','#cboooooooobc#','.#boooooooob#.','..#cooooooc#..','..#cooooooc#..','...#cccccc#...','....######....']
};

const sprites=new Map<string,HTMLCanvasElement>();
const ink='#29233d';
// Fur, markings, ear shadow, muzzle, collar and trim share the same pixel masks in every pose.
const coats={
  gala: {o:'#494965',c:'#343450',b:'#242136',w:'#fff9ee',t:'#b12e51',a:'#ff6573'},
  snow: {o:'#edf6ff',c:'#a7c7e2',b:'#6c83ab',w:'#ffffff',t:'#2763ad',a:'#52e2f2'},
  bloom:{o:'#ffb3a0',c:'#d96175',b:'#9c405f',w:'#fff2da',t:'#268477',a:'#9deb99'},
  royal:{o:'#b396ed',c:'#7650ac',b:'#513777',w:'#ffeedb',t:'#ad6131',a:'#ffd15e'}
};
function sprite(kind:PetConfig['kind'],style:PetStyle,direction:Direction,phase:number,walk:boolean,happy:boolean,sleeping=false){
  const key=[kind,style,direction,phase,walk,happy,sleeping].join('-');
  const existing=sprites.get(key);
  if(existing)return existing;
  const canvas=document.createElement('canvas');
  canvas.width=24;canvas.height=22;
  const ctx=canvas.getContext('2d')!;
  const colors:Record<string,string>={
    '#':ink,w:'#fff3d4',o:kind==='dog'?'#df9956':'#ffb04e',c:kind==='dog'?'#9a4f3d':'#d76835',
    b:'#673849',p:'#ff937b',r:'#be4857',t:'#297886',a:'#70d7bd',g:'#ffda68',
    ...(kind==='bunny'?{o:'#fff4e6',c:'#e3b6a6'}:{}),
    ...(kind==='panda'?{o:'#485572',c:'#33324c',b:'#45435e',w:'#fff9ed'}:{}),
    ...(style==='classic'?{}:coats[style])
  };
  const paint=(x:number,y:number,rows:string[])=>{
    for(const [j,line] of rows.entries())for(const [i,c] of [...line].entries()){
      if(c==='.')continue;
      ctx.fillStyle=colors[c]!;
      ctx.fillRect(x+i,y+j,1,1);
    }
  };
  if(kind==='none')return canvas;
  const side=direction==='left'||direction==='right';
  const back=direction==='up';
  const bob=walk&&phase%2?1:0;
  const accessory=()=>{
    const headX=sleeping?10:side?11:5,top=sleeping?5:0;
    if(style==='royal'){
      paint(headX+(side?2:3),top,['#..##..#','#g#gg#g#','#ggwwgg#','#agrrga#','.######.']);
    }else if(style==='bloom'){
      paint(headX+(back?8:0),top+1,['..##..','.#ww#.','#wggw#','#wggw#','.#ww#a','..##at']);
    }else if(style==='gala'){
      if(back&&!sleeping)paint(7,14-bob,['atttttttta','##########']);
      else paint(sleeping?5:side?14:8,sleeping?13:13-bob,['##....##','#a####a#','#aattaa#','#t####t#','##....##']);
    }else if(style==='snow'){
      if(sleeping)paint(6,11,['.##.','#aa#','#ta#','#at#','#ta#','.##.']);
      else paint(side?10:6,13-bob,['#aaaaaaaaaa#','#tttaattaat#','.#aa#######.','.#tt#.......','.#aa#.......','..##........']);
    }
  };
  if(sleeping){
    const breath=phase===1||phase===2?1:0;
    paint(0,11-breath,[
      '....#########...','..##ooooocooo##.','.#ocoooocooocoo#','#ocoooocoooocoo#',
      '#ccoooooooowwww#','#cooooooowwwwww#','.#ccoooowwwwwww#','..#############.'
    ]);
    paint(10,6,faces[kind]);
    for(const x of [12,19])paint(x,13,['www','###']);
    paint(1,15,['.####.........','#wwcoo##.....#','#wwcoooo#####o','.##cccccoooooo','...###########']);
    paint(11,17,['.###..###.','#www##www#','##########']);
    accessory();
    sprites.set(key,canvas);
    return canvas;
  }
  if(direction==='left'){ctx.translate(24,0);ctx.scale(-1,1);}
  const tail=()=>{
    const x=side?0:back?11:16;
    if(kind==='bunny'||kind==='panda'){
      paint(x,12-bob,['.###.','#www#','#wwo#','#ooo#','.###.']);return;
    }
    paint(x,11-bob-(phase===1?1:0),side?
      ['.###....','#ww#....','#co#....','.#oo#...','..#co###','...#cooo','....####']:
      ['....###.','....#ww#','....#oc#','...#coo#','###ooc#.','oocc##..','####....']);
  };
  if(!back)tail();
  paint(side?4:6,10-bob,side?
    ['..###########..','.#oocoocoowww#.','#ooocoocoowwt#.', '#ooocoocowwwt#.','#coooooowwwwg#.','#cooooowwwwww#.','.#ccwwwwwww##..','..#########....']:
    ['..########..','.#oooooooo#.','#oooooooooo#','#cttttttttc#','#ctaattaatc#','#ocwwggwwco#','#ocwwwwwwco#','.#wwwwwwww#.','..########..']);
  if(back)paint(7,15-bob,['coocoocooc','#coocoococ','.cccccccc.']);
  const headX=side?11:5,headY=1-bob;
  paint(headX,headY,side?sideFaces[kind]:back?backFaces[kind]:faces[kind]);
  if(!back){
    for(const eye of side?[8]:[3,10]){
      if(happy)paint(headX+eye-1,headY+7,['w#w','#w#']);
      else paint(headX+eye,headY+7,['w#','##']);
    }
  }
  for(const [index,x] of (side?[5,9,13,16]:[7,13]).entries()){
    const raised=walk&&(phase===1&&index%2===0||phase===3&&index%2===1);
    paint(x,raised?15:17,['#oc#','#ww#','####']);
  }
  if(back)tail();
  accessory();
  sprites.set(key,canvas);
  return canvas;
}

export function petPortrait(kind:PetConfig['kind'],style:PetStyle){
  const canvas=document.createElement('canvas');
  canvas.width=24;canvas.height=22;
  canvas.getContext('2d')!.drawImage(sprite(kind,style,'down',0,false,false),0,0);
  return canvas;
}

const effects:Record<PetAction,string[]>={
  pet:['.##..##.','#rr##rr#','#rwwrrr#','#rwrrrr#','.#rrrr#.','..#rr#..','...##...'],
  play:['..####..','.#wwbb#.','#wwbbby#','#wbbyyy#','#bbyyyb#','#byyybb#','.#yybb#.','..####..'],
  feed:['......##','.###.#oo','#gggggo#','#gwwggg#','#gggggo#','.###.#oo','......##']
};
function effect(ctx:CanvasRenderingContext2D,action:PetAction,x:number,y:number){
  const colors:Record<string,string>={'#':ink,r:'#fa5264',w:'#fff8eb',b:'#58cdd3',y:'#f4975d',g:'#ffbe48',o:'#db763e'};
  effects[action].forEach((line,j)=>[...line].forEach((c,i)=>{
    if(c!=='.'){ctx.fillStyle=colors[c]!;ctx.fillRect(x+i*4,y+j*4,4,4);}
  }));
}

export function drawPet(ctx:CanvasRenderingContext2D,pet:Companion) {
  const {position,action,actionTime:t,walking,direction}=pet;
  const x=Math.round(position.x),y=Math.round(position.y);
  const phase=Math.floor(performance.now()/(walking?110:420))%4;
  const jump=action==='play'?Math.round(Math.abs(Math.sin(t*Math.PI*3/1.8))*7)*4:0;
  const nod=action==='feed'?Math.round(Math.sin(t*13))*4:0;
  ctx.save();
  ctx.fillStyle='#35264455';
  ctx.fillRect(x-31,y-6,62,9);ctx.fillRect(x-24,y-9,48,15);
  const sheet=sprite(pet.config.kind,pet.config.style,direction,phase,walking,action==='pet',pet.sleeping);
  ctx.drawImage(sheet,x-48,y-80-jump+nod,96,88);
  if(pet.sleeping){
    const top=y-76-phase*4;
    ctx.fillStyle='#29233d';
    ctx.fillRect(x+17,top-3,26,26);
    ctx.fillStyle='#fff3d4';
    for(let i=0;i<5;i++)ctx.fillRect(x+20+(4-i)*4,top+i*4,4,4);
    ctx.fillRect(x+20,top,20,4);ctx.fillRect(x+20,top+16,20,4);
  }
  if(action){
    const bob=Math.round(Math.sin(t*6)*2)*4;
    if(action==='play')effect(ctx,action,x-16+Math.round(Math.sin(t*5)*9)*4,y-125-jump);
    else if(action==='feed')effect(ctx,action,x-16,y-32+nod);
    else effect(ctx,action,x-16,y-112+bob);
  }
  ctx.restore();
}
