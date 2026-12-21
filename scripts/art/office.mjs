import { pixels } from './pixels.mjs';
import { details, ink, dark, wood, grain, oak, light, white, blue, shade, contact } from './props.mjs';

export const windows = [[19,79],[187,240],[243,296],[354,405]];
const mint='81b9ae', moss='458382', sea='2b626e', navy='22364d', ivory='f6d79f';

function floor(p,rand) {
  const { box, dot, cut, line } = p;
  const colors=['d48c61','de9667','e19a6a','d78e60','d89466','dc9161','e59b6b'];
  for (let y=56;y<270;y+=9) {
    for (let x=-rand(50);x<480;x+=50) {
      box(x,y,50,9,colors[rand(colors.length)]);
      box(x,y,50,1,'bd7356'); box(x,y,1,9,'bd7356');
      box(x+1,y+1,49,1,'ffc38280'); box(x+1,y+1,1,8,'ffc38260');
      for(let i=0;i<6;i++) box(x+2+rand(34),y+2+rand(6),rand(12)+2,1,i%2?'b6684a40':'ffd68745');
      if (rand(5)===1) {const a=x+8+rand(32); box(a,y+4,5,2,'b0634944');box(a+1,y+4,2,1,'a5534244'); }
    }
  }
  // Afternoon light, broken at the window mullions.
  for (const [start,end] of windows) {
    const w=end-start;
    for (let i=0;i<84;i++) {
      const x=start+Math.floor(i*0.54);
      for (const dx of [0,Math.floor(w/2)+2]) {
        box(x+dx,65+i,Math.floor(w/2)-2,1,i<42?'ffdf8759':i<72?'ffe48742':'ffe48730');
      }
    }
  }
  box(0,61,480,13,'5c354232'); box(0,61,480,7,shade);
  for (const x of [9,144,344]) {
    for(const [y,h] of x===9?[[64,195]]:[[64,60],[176,83]]) {
      box(x,y,4,h,shade); box(x+4,y,5,h,'65364526');
    }

  }
  for (const x of [136,336,470]) {
    box(x-3,64,3,60,shade); box(x-3,177,3,83,shade);
  }
  function rug(x,y,w,h,base,edge,thread) {
    cut(x+1,y+2,w,h,shade,3); cut(x,y,w,h,edge,3);
    cut(x+1,y+1,w-2,h-2,base,2);
    for (let i=0;i<w-6;i+=3) {
      box(x+3+i,y-1,1,2,edge); box(x+3+i,y+h-1,1,2,edge);
    }
    for (let i=0;i<w-10;i++) for (const r of [y+4,y+h-5]) dot(x+5+i,r,thread);
    for (let i=0;i<h-10;i++) for (const c of [x+4,x+w-5]) dot(c,y+5+i,thread);
    for (const c of [x+9,x+w-10]) for (let i=0;i<h-15;i+=9) {
      for (let j=-2;j<=2;j++) {
        const d=2-Math.abs(j);
        dot(c+j,y+9+i+d,thread);dot(c+j,y+9+i-d,thread);
      }
    }
    for (let j=7;j<h-8;j+=4) for(let i=13;i<w-14;i+=7) box(x+i+(j%3),y+j,2,1,'ffebb51a');
  }
  rug(16,163,111,83,'ac4e4f','79374a','ffb668');
  rug(351,100,113,119,'347580','25465d','80ae9a');
  rug(201,235,78,22,'305c68','283950','b2b783');
  for (const x of [231,240,249]) {
    line(x-4,246,x,243,light); line(x,243,x+4,246,light);
    line(x-4,247,x,250,light); line(x,250,x+4,247,light);
  }
}

function wall(p,rand) {
  const { box, cut, oval, dot, line }=p;
  box(0,0,480,65,ink); box(8,6,464,56,'dba77c'); box(9,10,462,36,'ffdfac');
  for(let y=11;y<44;y+=5) for (let i=0;i<30;i++) {
    const x=rand(474); box(x,y,8,1,'e3aa7977'); box(x,y+1,1,3,'e3aa7955');
  }
  box(8,42,464,21,sea);
  for(let x=10;x<470;x+=8) { box(x,43,1,18,blue); box(x+1,43,1,18,moss); }
  box(8,40,464,5,blue); box(8,40,464,1,wood); box(8,41,464,1,light); box(8,42,464,1,grain);
  box(8,59,464,4,blue); box(8,59,464,1,moss); box(8,62,464,1,navy);
  const sky=['839dce','a6aedc','d6bbd4','f5bfd0','ffbeae','ffc495','ffdf94'];
  for (const [x,end] of windows) {
    const w=end-x;
    cut(x-4,10,w+8,45,shade,2); cut(x-3,11,w+6,42,ink);
    box(x-2,12,w+4,40,grain); box(x-1,13,w+2,38,blue);
    for(let i=0;i<sky.length;i++) box(x,14+i*5,w,5,sky[i]);
    if (x===243) { oval(x+13,19,15,15,'ffe79e'); oval(x+14,20,13,13,'fffac4'); }
    for (let i=0;i<7;i++) {
      const cx=x+rand(w-22), cy=16+rand(11);
      box(cx,cy,19,1,'ffe1cb'); box(cx+5,cy-1,8,1,'ffe1cb'); box(cx+8,cy-2,4,1,'ffe1cb');
      box(cx+1,cy+1,17,1,'ecb8cb');
    }
    for (let i=x;i<end;i+=6) {
      const h=rand(11)+5;
      box(i,38-h,Math.min(6,end-i),h+6,'a383a7');
      if(i+4<end) box(i+4,35-h,1,4,'a383a7');
    }
    for (let i=x;i<end;i+=9) {
      const h=rand(9)+8, y=42-h;
      box(i,y,Math.min(9,end-i),h,'72688c'); box(i,y,Math.min(2,end-i),h,'966f90');
      for (let j=i+3;j<Math.min(i+9,end-1);j+=3) for(let k=y+2;k<40;k+=3) box(j,k,2,1,rand(4)?'9cb0c2':light);
    }
    box(x,42,w,7,blue); box(x,44,w,1,'947499');
    for (let i=x;i<end-3;i+=4) box(i,45,2,4,'476083');
    box(x,14,w,2,'42496b4d');
    box(x-4,49,w+8,4,ink); box(x-3,49,w+6,1,white); box(x-3,50,w+6,2,oak);
    // The train passes behind the bars.
    for (const pos of [x+Math.floor(w/2)]) {
      box(pos-1,14,2,35,blue); box(pos,14,1,35,'4e7c8a');
    }
    box(x,23,w,2,blue); box(x,24,w,1,moss);
    for (const i of [0,4,5]) line(x+12+i,15,x+6+i,22,'ffffff42');
  }
  box(240,13,3,36,blue); box(241,14,1,35,moss);
  // Timber frame and cutaway edge.
  box(0,0,480,8,ink); box(2,2,476,4,sea); box(3,2,474,1,mint); box(5,5,470,1,blue);
  box(8,8,464,2,'904e46'); box(9,9,462,1,'ffb962');
  for (const x of [0,136,336,470]) {
    const outer=x===0||x===470, w=outer?10:9;
    for (const [y,h] of outer?[[0,270]]:[[0,124],[176,94]]) {
      box(x,y,w,h,ink); box(x+1,y+2,w-2,h-4,sea); box(x+2,y+2,2,h-4,moss); box(x+2,y+2,1,h-4,mint);
      box(x+w-3,y+2,2,h-4,blue);
      for (const r of [y+1,y+h-9]) {
        cut(x,r,w,8,ink); box(x+1,r+1,w-2,6,wood); box(x+1,r+1,w-2,1,light);
        box(x+2,r+2,w-4,3,grain); box(x+2,r+2,1,3,oak);
      }
    }
  }
  for (const [x,w] of [[0,212],[268,212]]) {
    box(x,259,w,11,ink); box(x+1,260,w-2,7,sea); box(x+1,260,w-2,2,mint);
    box(x+1,263,w-2,1,moss); box(x+1,265,w-2,2,blue);
  }
  for (let y=259;y<270;y+=4) {box(212,y,56,4,wood);box(212,y,56,2,oak);box(212,y,56,1,light);}
}

function kitchen(p) {
  const { box, cut, oval, dot, line, stamp }=p;
  const { mug, fern }=details(p);
  // Chalk menu and refrigerator.
  cut(84,13,22,27,dark); box(85,14,20,25,grain); box(86,15,18,23,'22414a');
  stamp(89,18,['.wwwwwwww..','.w......www','.w......w.w','.w......www','..wwwwww...','wwwwwwwwww.'],{w:white});
  for (let i=0;i<3;i++) {box(89,28+i*3,7+i,1,white);box(100,28+i*3,2,1,light);}
  cut(104,30,29,52,shade,3); cut(105,26,26,52,ink,2); cut(106,27,24,49,'83a4a4',2);
  cut(107,27,20,48,white,2); box(108,29,17,44,'f6e3ba'); box(109,29,2,43,'fff9d9');
  box(106,44,24,2,blue); box(108,44,19,1,'506478'); box(108,46,19,1,'cfba9a');
  for(const y of [36,49]) { box(110,y,3,7,blue); box(110,y,1,6,mint); }
  for(const [x,y,c] of [[118,32,'ffa461'],[114,35,'6bc6ac'],[118,51,'ea9364']]) {
    box(x,y,6,5,c); dot(x+2,y,dark); box(x+1,y+2,4,1,white);
  }
  fern(116,26,false);
  box(14,57,89,26,shade); box(13,54,88,24,ink); box(14,57,86,18,wood);
  for (let i=0;i<4;i++) {
    const x=15+i*21;
    box(x,59,20,15,grain); box(x,60,20,1,oak); box(x+2,63,16,10,wood);
    box(x+3,64,14,9,'ac5746'); box(x+7,61,6,2,dark); box(x+7,61,6,1,light);
  }
  cut(12,47,90,13,ink); box(13,48,88,9,'efbd88'); box(13,56,88,1,white); box(13,57,88,1,grain);
  // Espresso machine, cups, sink and kettle.
  cut(17,34,24,21,ink); box(18,35,22,18,'546177'); box(19,36,20,5,'c1c4b2');
  box(20,42,18,10,navy); box(19,51,20,2,'98afb0');
  for(const x of [22,31]) {
    box(x,41,5,4,ink); box(x+1,43,2,3,'9ca2a6'); mug(x,46,white);
    box(x,37,3,2,'d95a45'); box(x+4,37,2,2,sea);
  }
  cut(21,31,7,4,blue); cut(22,31,5,3,white); cut(28,31,7,4,blue); cut(29,31,5,3,white);
  mug(44,48,'f26b50');
  cut(56,48,20,7,blue); cut(57,49,18,5,'7d9aa5'); cut(58,49,16,3,'486175');
  box(63,42,3,8,blue); box(64,42,6,3,blue); box(68,43,2,4,blue); box(64,43,1,6,white); box(65,43,4,1,white);
  fern(90,52,false);
  for(const x of [35,64]) {
    box(x,7,1,11,ink); cut(x-2,17,5,4,ink); oval(x-6,20,13,8,'ffbf5755'); oval(x-3,20,7,6,'fff594');
    for(let j=0;j<5;j++) {
      box(x-j-2,18+j,5+j*2,1,ink); box(x-j,18+j,2+j,1,sea); dot(x-j,18+j,mint);
    }
    box(x-6,23,13,1,oak);
  }
}

function backOffice(p,rand) {
  const { cut, box, dot, oval, line }=p;
  const { fern, book }=details(p);
  // Clock and bookcase.
  oval(154,12,21,21,shade); oval(153,11,21,21,ink); oval(154,12,19,19,grain); oval(155,13,17,17,white);
  for (const [x,y] of [[163,14],[170,21],[156,21],[163,28]]) dot(x,y,wood);
  line(163,21,159,18,blue); line(163,21,167,16,blue); dot(163,21,grain);
  box(147,38,36,44,shade); box(147,35,35,43,ink); box(148,36,33,40,wood);
  box(148,36,33,1,light); box(149,37,1,38,oak);
  const books=['b54d51','dd8250','e5b563','409687','577697','cf7865'];
  for(const y of [39,51,63]) {
    box(151,y,27,11,dark); box(150,y+10,29,2,grain); box(150,y+10,29,1,oak);
    for(let x=152;x<176;x+=4) {
      const h=6+rand(4);
      box(x,y+10-h,3,h,books[rand(6)]); box(x,y+10-h,1,h,'ffefbc55');
      box(x,y+11-h,3,1,'fff9c5ae'); box(x,y+8,3,1,'ffdfaf60');
    }
  }
  fern(199,49,false); book(274,43,'b65249'); book(276,39,'438594');
  // Corkboard with pinned sketches.
  cut(302,14,30,25,shade); cut(301,13,30,25,wood); box(302,14,28,23,oak); box(303,15,26,21,'ae6448');
  for (const [x,y,w,h,c] of [[305,17,10,12,white],[317,17,6,6,'faca55'],[321,24,6,7,'ff9065'],[313,26,7,8,'90cea8']]) {
    box(x+1,y+1,w,h,shade); box(x,y,w,h,c); dot(x+2,y,'bc4341'); box(x+1,y+2,w-2,1,'56495960');
    if (h>7) box(x+1,y+4,w-4,1,'56495960');
  }
  // Printer and filing drawers.
  cut(301,53,33,27,shade); box(302,54,30,22,ink); box(303,55,28,19,blue);
  for (let j=0;j<2;j++) for(let i=0;i<2;i++) {
    const x=303+14*i,y=56+9*j;
    box(x,y,13,8,moss); box(x,y,13,1,mint); box(x+4,y+2,5,3,blue); box(x+5,y+2,3,1,white);
  }
  box(301,52,32,4,wood); box(301,52,32,1,light);
  cut(305,43,22,11,ink); box(306,44,20,8,'819baa'); box(306,44,20,3,'dae1c9');
  box(310,40,12,6,blue); box(311,40,10,5,white); box(308,48,14,3,navy); box(310,49,10,4,white); dot(324,48,mint);
  // Water cooler.
  cut(351,49,20,30,shade); cut(351,44,18,32,ink); box(352,45,16,29,'97b7b7'); box(353,46,13,26,white);
  box(354,49,11,12,blue); box(355,52,9,7,'506782'); box(355,49,3,3,'59b2de'); box(361,49,3,3,'ef6d52');
  for(let j=0;j<3;j++) box(355,64+2*j,9,1,'96ada9');
  cut(353,29,14,16,blue,3); cut(354,30,12,14,'538cb6',2); cut(355,30,9,12,'79c5d7',2); box(356,32,2,7,'c9f4e1');
  box(354,34,12,1,'579fc4'); box(354,39,12,1,'579fc4'); box(352,43,16,2,navy);
  fern(386,78);
}

export function background() {
  const p=pixels(480,270);
  let seed=178;
  const rand=n=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return Math.floor(seed / 2**32*n); };
  floor(p,rand); wall(p,rand);
  return p;
}

// An independent foreground masks passing trains behind the counter, plants and glassware.
export function wallFurniture() {
  const p=pixels(480,84);
  let seed=77;
  kitchen(p); backOffice(p,n=>{ seed=(seed*137+103)%997; return seed%n; });
  const { stamp, line }=p;
  for(const [x,length] of [[12,3],[18,2],[128,2],[147,2],[180,3],[297,2],[332,3],[348,3],[353,2],[464,2]]) {
    const palette={'#':'1b4148',b:'33785c',c:'63ab60',d:'a5cc60'};
    line(x,7,x,8+length*4,palette['#']);
    for(let i=0;i<length;i++) {
      stamp(x-4,6+i*4,['.###.','#dcb#','#bcb#','#bb#.','###..'],palette);
      stamp(x+1,5+i*4,['.###.','#dcb#','#bcb#','#bb#.','###..'],palette,true);
    }
  }
  return p;
}

export function train() {
  const p=pixels(182,14), { box,cut,dot }=p;
  box(3,10,176,3,ink);
  for (let i=0;i<3;i++) {
    const x=1+60*i;
    cut(x,1,59,12,blue,2); cut(x+1,2,57,10,'ece3c0'); box(x+4,1,51,1,'b5b4b0');
    box(x+1,9,57,2,'dd594a');
    for(let n=0;n<7;n++) {
      const dx=x+3+n*8;
      if(n===1||n===5) { box(dx,3,6,9,'798398');box(dx+1,4,4,5,navy);box(dx+2,5,1,3,'f5ac64'); }
      else { box(dx,4,6,4,'525978'); box(dx+1,4,4,3,n%3?'ffd581':'76adc1'); dot(dx+1,4,white); }
    }
    box(x+11,0,10,1,'5a5270');box(x+42,0,10,1,'5a5270');
  }
  return p;
}
