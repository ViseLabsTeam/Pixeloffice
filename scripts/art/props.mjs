import { pixels } from './pixels.mjs';

export const ink = '29243c', dark = '44334a', wood = '874548', grain = 'c06a49';
export const oak = 'e59558', light = 'ffd286', white = 'fff2cc', blue = '21405a';
export const shade = '4a294866', contact = '30223c88';
const teal = ['21445a','276776','439595','75c2ac','b1e3b5'];
const coral = ['69364a','a8494e','d6614d','f89259','ffce76'];

export function details(p) {
  const { box, cut, dot, oval, line, stamp } = p;
  function mug(x,y,color = 'ed6752') {
    oval(x-1,y+3,8,3,shade);
    cut(x+3,y+1,4,4,dark); box(x+5,y+2,1,1,light);
    cut(x,y,5,6,dark); box(x+1,y+1,3,4,color); box(x+1,y+2,1,2,white);
    box(x+1,y,3,1,white); box(x+1,y+1,3,1,wood);
  }
  function book(x,y,color) {
    box(x+1,y+1,10,7,shade); box(x,y,10,7,dark);
    box(x+1,y+5,8,1,white); box(x+1,y+1,8,4,color); box(x+2,y+1,1,4,'ffffff55');
    box(x+4,y+2,4,1,white);
  }
  function fern(x,y,large = true) {
    const greens = { '#':'193849',a:'145650',b:'22805e',c:'4aa555',d:'90cc55',e:'d2e16a' };
    if (large) {
      oval(x-11,y-3,23,6,shade); oval(x-7,y-3,14,4,contact);
      cut(x-6,y-10,12,11,ink,2); cut(x-5,y-9,10,9,grain,1);
      box(x-4,y-8,6,8,'efac6d'); box(x-4,y-8,2,7,light); box(x+3,y-8,2,7,wood);
      cut(x-8,y-12,16,5,dark); box(x-7,y-11,14,3,oak); box(x-6,y-10,8,1,white);
      for (const [dx,dy] of [[-7,-19],[5,-18],[1,-28],[9,-24],[-6,-27]]) line(x,y-11,x+dx,y+dy,greens.a);
      const leaf = [
        '...#######.','..#acdddec#','.#acdddcc#.','.#bcddcbc#.','#abcdbbc#..',
        '#bcccbc#...','#bcbba#....','##aaa#.....','..###......',
      ];
      for (const [dx,dy,flip] of [[-7,-33,0],[-13,-29,1],[2,-29,0],[-3,-25,1],[-15,-21,1],[4,-22,0],[-6,-19,0]]) {
        stamp(x+dx,y+dy,leaf,flip?greens:{...greens,b:'358e56',c:'64b854'},flip);
      }
      stamp(x-10,y-16,['.###...####','#cdd###cddc#','#bccbbcbbcc#','.#bbacbaaab#','..#a#a#..#a#','...#.#....#'],greens);
    } else {
      oval(x-5,y-1,11,3,shade); cut(x-3,y-4,7,6,dark); box(x-2,y-3,5,4,'d9895c'); box(x-2,y-2,3,2,light);
      box(x-4,y-5,9,2,wood); box(x-3,y-5,6,1,white);
      stamp(x-6,y-13,[
        '.....##......','....#dd#..##.','.##.#cd#.#cd#','#dd##bc##bcc#','#ccd#bc#bcc#.',
        '.#bcbbbacc#..','..#aaabbb####','.#ccc#abccdc#','#dcba#a#aabb#','#ba##...####.','.##..........',
      ],greens);
    }
  }
  function chair(x,y,type = 'teal',back = true) {
    const [a,b,c,d,e] = type === 'teal' ? teal : coral;
    oval(x-2,y+21,26,7,shade);
    box(x+9,y+19,4,6,ink); box(x+10,y+20,1,4,'89949b');
    for (const i of [3,10,17]) {
      line(x+10,y+22,x+i+1,y+24,ink); line(x+10,y+23,x+i+1,y+25,ink);
      cut(x+i-1,y+24,4,4,ink); box(x+i,y+25,2,1,'777787');
    }
    cut(x+1,y,20,18,ink,3); cut(x+2,y+1,18,16,a,2); cut(x+2,y+1,18,13,c,2);
    box(x+4,y+1,14,1,e); box(x+3,y+2,16,2,d); box(x+3,y+4,2,8,d);
    box(x+17,y+4,2,9,b); box(x+4,y+13,14,2,b);
    if (back) {
      box(x+8,y+11,6,5,ink); box(x+9,y+12,4,3,b);
      box(x+9,y+14,4,7,ink); box(x+10,y+15,2,4,'6c7182');
      box(x+7,y+7,8,1,b); box(x+7,y+8,8,1,d);
    } else {
      for (const i of [6,14]) { dot(x+i,y+6,b); dot(x+i+1,y+7,d); }
      cut(x+1,y+12,20,9,ink,2); cut(x+2,y+13,18,7,b);
      box(x+3,y+13,16,4,c); box(x+4,y+16,14,1,d);
    }
    for (const i of [0,19]) {
      box(x+i,y+12,3,8,ink); box(x+i,y+12,3,2,'6b6478'); dot(x+i,y+12,'bec1b6');
    }
  }
  function laptop(x,y,reverse = false) {
    cut(x+1,y+4,20,14,shade,2);
    cut(x,y,19,12,ink); box(x+1,y+1,17,10,reverse?'818998':'275771');
    if (!reverse) {
      box(x+2,y+2,15,8,blue); box(x+2,y+2,15,1,'60cee0');
      for (let i=0;i<3;i++) box(x+4+i%2*2,y+4+i*2,7-i,1,['ffad82','ffe576','82ddd7'][i]);
    } else { box(x+8,y+4,3,3,white); box(x+1,y+1,17,1,'ccd7ce'); }
    cut(x-1,y+11,21,6,ink); box(x,y+12,19,4,'adb9be'); box(x+1,y+12,17,2,'58637b'); box(x+7,y+14,5,1,'7b818a');
  }
  return { mug, book, fern, chair, laptop };
}

export function workstation(index) {
  const p = pixels(60,58);
  const { cut, box, oval, line, dot } = p;
  const { fern, book, mug, chair } = details(p);
  cut(1,25,58,19,shade,3); cut(2,31,55,10,contact,2);
  for (const i of [4,51]) { box(i,23,5,17,ink); box(i+1,27,2,12,wood); box(i+1,30,1,8,oak); }
  const drawer = index%2 ? 5 : 40;
  box(drawer,27,15,12,dark);
  for (const y of [28,33]) {
    box(drawer+1,y,13,4,grain); box(drawer+1,y,13,1,oak);
    box(drawer+5,y+1,5,2,wood); box(drawer+5,y+1,5,1,light);
  }
  cut(0,12,58,20,ink); box(1,13,56,18,wood); box(1,13,56,15,oak);
  box(1,13,56,1,'ffce78'); box(1,27,56,1,light); box(1,29,56,1,grain);
  for (let i=0;i<15;i++) box(2+(i*23)%49,15+(i*7)%12,2+i%5,1,'b358423d');
  const x = index%2 ? 21 : 14;
  oval(x-2,15,32,6,shade); box(x+8,17,12,3,ink); box(x+9,17,10,2,'87919e');
  box(x+12,13,4,5,ink); box(x+13,14,2,4,'616b80');
  cut(x,0,28,16,ink); box(x+1,1,26,13,'43485f'); box(x+2,2,24,11,'18314e');
  box(x+2,2,24,1,'5a7797');
  for (let i=0;i<3;i++) dot(x+3+2*i,2,['f27969','ffdb83','67d5c8'][i]);
  const aqua='62ded6', pink='fe8981';
  if (index===1) {
    box(x+3,4,15,8,'79ccda'); oval(x+10,5,4,4,'fff187');
    for (let i=0;i<6;i++) box(x+5+i,11-i,13-i*2,1,'418979');
    for (let i=0;i<3;i++) box(x+11+i,11-i,7-i*2,1,'275375');
    for (let i=0;i<4;i++) box(x+20,4+2*i,4,1,[aqua,pink,white,oak][i]);
  } else if (index===2) {
    for (let i=0;i<5;i++) box(x+4+i*3,11-[3,6,2,4,7][i],2,[3,6,2,4,7][i],i%2?pink:aqua);
    box(x+20,5,4,2,light); box(x+20,8,4,2,'729ac1');
  } else {
    box(x+6,3,1,10,blue); box(x+20,3,1,10,blue);
    for (let r=0;r<5;r++) {
      box(x+8+(r%3)*2,4+2*r,[9,6,7,4,8][r],1,[pink,white,aqua,'97b6d6',light][r]);
      box(x+22,4+2*r,2+r%2,1,'6491aa'); dot(x+4,4+2*r,'6491aa');
    }
  }
  dot(x+24,14,aqua); box(x+1,1,24,1,'687189');
  cut(x+2,21,21,5,ink); box(x+3,21,19,4,'bfd0c7');
  for (let i=0;i<9;i++) { dot(x+4+2*i,22,blue); dot(x+4+2*i,23,blue); }
  box(x+9,24,7,1,'6e8197');
  cut(x+24,21,5,5,dark); box(x+25,21,3,4,white); dot(x+26,21,blue);
  const side = index%2 ? 5 : 44;
  if (index===0 || index===3) fern(side+5,19,false);
  else { book(side,13,'318482'); book(side+1,11,'cf5650'); }
  if (index===3) { line(51,15,53,21,grain); box(48,19,6,5,white); }
  mug(index%2 ? 12 : 5,19,index>1?'67c8c0':'f0754e');
  chair(x+2,29,index%3?'teal':'coral');
  return p;
}

export function board(dirty) {
  const p = pixels(61,57);
  const { box, cut, line, dot, oval } = p;
  if (dirty) {
    for (let i=0;i<4;i++) {
      const x=9+i*11, y=15-i%2*5;
      box(x,y,8,6,['2f8185','e57254','6160a3','328e86'][i]);
      box(x+1,y+1,6,4,'f8f6db');
      if (i<3) line(x+8,y+2,x+11,y+2+(i%2?5:-5),blue);
    }
    for (let i=0;i<4;i++) box(10,24+2*i,16-i%3*5,1,'658293');
    for (let i=0;i<6;i++) box(32+i*3,29-i,2,i+1,i%2?grain:'36878a');
    return p;
  }
  oval(0,50,61,7,shade);
  for (const x of [6,50]) {
    box(x,34,4,20,ink); box(x+1,40,1,13,'849aab'); cut(x-3,51,10,4,ink); box(x-2,52,7,1,'879a9e');
  }
  cut(0,0,61,40,ink,2); cut(1,1,59,37,'91adba');
  box(2,2,57,35,blue); box(3,3,55,33,'f8f6db'); box(3,3,55,2,'cfddd1'); box(3,5,1,31,'dee7ce');
  box(3,37,55,1,'e4efe1'); box(7,35,6,2,'d34f49'); box(14,35,6,2,'305274');
  box(21,35,6,2,'2b9281'); box(43,34,8,3,'776176');
  for (const [x,y,c] of [[50,6,'ffc958'],[46,10,'f48a62'],[7,6,'65cabe']]) {
    box(x+1,y+1,5,4,'bcc1b6'); box(x,y,5,4,c); dot(x+2,y,wood);
  }
  return p;
}

export function plant() {
  const p = pixels(32,38);
  details(p).fern(16,34);
  return p;
}

// A person can stand between the two rows of chairs on either side.
export function sideChairs() {
  const p = pixels(102,28);
  const { chair }=details(p);
  chair(0,0,'coral',false); chair(80,0,'coral',false);
  return p;
}

export function meeting() {
  const p = pixels(102,118);
  const { box, cut, oval, line } = p;
  const { chair, mug, book, laptop } = details(p);
  const walnut = '99504b';
  cut(12,22,78,80,shade,11);
  for (const x of [22,76]) {
    box(x,80,5,19,ink); box(x+1,82,3,16,wood); box(x+1,87,1,10,oak);
  }
  for (const x of [26,54]) chair(x,0,'coral',false);
  cut(15,13,72,80,ink,11); cut(16,14,70,78,wood,11);
  cut(16,13,70,76,grain,11); cut(16,12,70,75,ink,11);
  cut(17,13,68,73,light,11); cut(18,14,66,71,oak,10);
  for (let i=0;i<6;i++) {
    const x = 26+i*10;
    box(x,15,1,69,'9d4e404a'); box(x+1,15,1,69,'ffcf8355');
    for (let j=0;j<8;j++) box(x+2+(j*17+i*7)%7,17+j*8,1,2+(j*5)%7,'b4544033');
  }
  box(31,88,40,1,'e99753');
  for (const x of [34,62]) {
    cut(x,40,6,17,walnut); box(x+1,41,4,14,dark); box(x+1,41,4,1,ink);
    box(x+1,51,4,4,'e6b36d'); box(x+2,52,2,2,walnut);
  }
  laptop(27,20,true); mug(48,24,'82cacf'); book(60,21,'277e83');
  book(25,60,'9a444f'); mug(25,52,white);
  laptop(51,59); mug(73,61,'de5c43');
  // A notebook, a pen and three colored tabs.
  box(63,34,14,13,shade); box(62,33,14,13,white); box(64,33,1,13,'eaab87');
  for (let i=0;i<4;i++) box(66,35+2*i,5+i%3,1,'a3b0b3');
  line(78,36,76,44,dark);
  for (let i=0;i<3;i++) box(41+i*5,67-i%2,4,4,['ffe469','83dfc3','f47a76'][i]);
  oval(42,50,15,5,shade); box(45,50,9,1,light);
  details(p).fern(49,50,false);
  for (const x of [26,54]) chair(x,89,'coral');
  return p;
}

export function sofa() {
  const p=pixels(82,43);
  const { cut, box, dot, stamp } = p;
  cut(0,30,82,13,shade,4);
  for (const x of [6,72]) { box(x,32,5,9,ink); box(x+1,34,2,6,wood); }
  cut(2,1,78,37,ink,4); cut(3,2,76,35,teal[0],3);
  cut(4,2,74,25,teal[1],3);
  for (const x of [6,30,54]) {
    cut(x,2,22,19,teal[2],2); box(x+2,2,18,2,teal[4]); box(x+1,4,20,3,teal[3]);
    box(x+2,7,2,10,teal[3]);
    for (const xx of [7,15]) { dot(x+xx,11,teal[0]); box(x+xx,12,2,1,teal[3]); }
  }
  for (const x of [10,41]) {
    cut(x,21,31,13,teal[2],2); box(x+2,22,27,6,teal[3]);
    box(x+1,28,29,1,teal[4]); box(x+1,32,29,2,teal[1]);
  }
  for (const x of [1,70]) {
    cut(x,13,11,24,ink,2); cut(x+1,14,9,22,teal[1]);
    cut(x+1,14,9,14,teal[3]); box(x+1,26,9,2,teal[4]); box(x+2,29,7,5,teal[2]);
  }
  for (const x of [11,56]) stamp(x,12,[
    '...###.........','..#eed####.....','..#edddddc###..','.#edddcdddddc#.','.#dddcwcdddbc#.',
    '.#ddcwwwcddbc#.', '.#dcwwcwwcbb#..','#cdcwwwwwcbb#..','#cddcwwwcdbb#..','#cdddcwcddbb#..',
    '.##ccdcccbb#...','...###bbbb#....','......####.....',
  ],{'#':dark, b:x===11?grain:coral[1],c:x===11?oak:coral[2],d:x===11?'ffc449':coral[3], e:light,w:white},x>11);
  // Sleeping ginger cat.
  stamp(29,15,[
    '..........######.......','..#...#..#ococoo##.....','.#o###o##oococoooo#....',
    '.#wocow#ooocococooc#...','.#owoow#ooooooocooo#...','#ooowoow#ooooocccoc#...',
    '#o##w##o#wwwwwoooc#....','.#wwoww#ww#cccccco#....','..#####ww#owwwwwwo#....',
    '....#####owococooo#....','.........#########.....',
  ],{'#':dark,o:oak,c:grain,w:white});
  return p;
}

export function coffeeTable() {
  const p=pixels(56,32), { oval,box,cut } = p;
  oval(0,9,56,23,shade);
  for (const x of [8,43]) { box(x,16,5,13,ink); box(x+1,20,2,8,wood); }
  cut(1,2,54,22,ink,6); cut(2,3,52,20,wood,6); cut(2,3,52,18,grain,5);
  cut(2,2,52,17,light,5); cut(3,3,50,15,oak,5);
  box(4,11,48,1,'c97c4e'); box(4,12,48,1,'f7b566');
  const { mug, book, fern }=details(p);
  book(11,9,'38688a'); book(13,6,'d85247'); mug(30,8,white); fern(42,13,false);
  return p;
}

export function island() {
  const p=pixels(86,48), { box, cut, oval }=p;
  cut(0,18,86,19,shade,2); cut(1,10,83,24,ink,2);
  box(2,15,81,17,wood); box(3,16,79,14,grain);
  for (let x=4;x<82;x+=5) { box(x,17,1,13,wood); box(x+1,17,1,13,oak); }
  box(2,15,81,6,shade);
  cut(0,5,85,14,ink); box(1,6,83,12,'946254'); box(1,6,83,9,'ebc899');
  box(1,14,83,1,white); box(1,16,83,1,oak);
  const { mug }=details(p);
  mug(10,6,white); mug(26,7,'399088');
  oval(50,6,18,7,'b48164'); oval(50,5,18,7,white);
  for (const x of [53,59]) {
    cut(x,4,6,6,wood); cut(x+1,4,4,5,oak); box(x+2,4,2,2,light);
  }
  for (const x of [12,36,60]) {
    oval(x-2,39,20,9,shade);
    for (const dx of [2,12]) { box(x+dx,30,3,14,ink); box(x+dx+1,33,1,10,grain); }
    box(x+4,38,9,2,ink); box(x+4,38,9,1,wood);
    oval(x,23,17,12,ink); oval(x+1,24,15,9,coral[1]);
    oval(x+1,23,15,8,ink); oval(x+2,24,13,6,coral[2]); box(x+5,24,7,1,coral[4]);
  }
  return p;
}


export function flowers() {
  const p=pixels(32,38), { oval,cut,box,line,stamp }=p;
  oval(4,31,24,6,shade); oval(8,31,16,5,contact);
  cut(9,24,14,11,ink,2); cut(10,25,12,9,'6c8896',2); cut(10,25,10,8,'c0d5c2',1);
  box(11,26,3,6,white); cut(7,22,18,5,dark); box(8,23,16,3,'89b0b2'); box(9,23,12,2,white);
  for(const [x,y] of [[8,17],[13,14],[21,14],[18,12],[23,18]])line(16,23,x,y,blue);
  const leaf=['...####','..#ddc#','.#dccb#','#bcca#.','#bba#..','.##....'];
  const palette={'#':'17364a',a:'1c5a54',b:'267b57',c:'52ae5c',d:'aadc64'};
  for(const [x,y] of [[5,18],[11,17],[14,19],[20,18],[17,15],[8,14],[21,15]]) stamp(x,y,leaf,palette,x<14);
  for(const [x,y] of [[4,10],[16,5],[20,11],[10,9],[13,14]]) {
    stamp(x,y,['..###..','.#aaa#.','#abcca#','#bcdcb#','#abcca#','.#bab#.','..###..'],
      {'#':'762e4b',a:'c93859',b:'f96469',c:'ffb06e',d:'fff59e'});
  }
  return p;
}
