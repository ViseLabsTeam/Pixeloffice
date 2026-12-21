// This module is shared by the offline PNG exporter and the browser. Coordinates
// belong to a 24 × 36 cell. Only the map defines the foot box and the pivot.
export const styles = {
  hair: { quiff:'Jopo', bun:'Rodete', curls:'Rulos', wave:'Ondas', bob:'Flequillo', crop:'Rapado' },
  eyes: { bright:'Brillo', classic:'Clásicos', almond:'Almendrados', happy:'Felices' },
  mouth: { calm:'Seria', smile:'Sonrisa', grin:'Risa', tiny:'Pequeña' },
  glasses: { none:'Sin lentes', square:'Cuadrados', round:'Redondos', sun:'De sol' },
  ears: { none:'Sin extras', studs:'Aros', phones:'Auriculares', hoops:'Argollas' },
  top: { suit:'Traje', blazer:'Saco', hoodie:'Buzo', stripe:'Rayas', shirt:'Camisa' },
  bottom: { pants:'Pantalón', skirt:'Pollera', jeans:'Jeans' },
  shoes: { formal:'Zapatos', casual:'Zapatillas' }
} as const;

export const colorNames = {
  skin:'Piel', hairColor:'Pelo', eyeColor:'Ojos', lipColor:'Boca',
  frameColor:'Lentes', earColor:'Accesorio', jacket:'Prenda', shirt:'Interior',
  accent:'Detalle', trousers:'Parte de abajo', footwear:'Calzado'
};
export type Part = keyof typeof styles;
export type Dye = keyof typeof colorNames;
export type Appearance = { [P in Part]:keyof (typeof styles)[P] } & Record<Dye,string>;
export const parts = Object.keys(styles) as Part[];
export const dyes = Object.keys(colorNames) as Dye[];

export function parseAppearance(value:unknown):Appearance | undefined {
  if (!value || typeof value !== 'object') return;
  const data=value as Record<string,unknown>;
  if (!parts.every(key=>typeof data[key]==='string' && Object.hasOwn(styles[key],data[key]))) return;
  if (!dyes.every(key=>typeof data[key]==='string' && /^[0-9a-f]{6}$/.test(data[key]))) return;
  return Object.fromEntries([...parts,...dyes].map(key=>[key,data[key]])) as Appearance;
}

const standard:Appearance = {
  hair:'quiff', eyes:'bright', mouth:'calm', glasses:'none', ears:'none', top:'suit', bottom:'pants', shoes:'formal',
  skin:'ffc492',hairColor:'724453',eyeColor:'415071',lipColor:'bf6950',frameColor:'191b30',earColor:'ffca4e',
  jacket:'41669a',shirt:'fff5db',accent:'f35350',trousers:'343f5b',footwear:'b35441'
};
export const models:{id:string;label:string;look:Appearance}[] = [
  { id:'bruno', label:'Bruno', look:standard },
  { id:'vera', label:'Vera', look:{...standard,hair:'bun',mouth:'smile',ears:'studs',top:'blazer',skin:'f2a16a',
    hairColor:'484465',lipColor:'9d493e',jacket:'2c9a92',accent:'ffca4e'} },
  { id:'milo', label:'Milo', look:{...standard,hair:'curls',eyes:'classic',glasses:'square',top:'hoodie',shoes:'casual',
    skin:'c87148',hairColor:'633644',lipColor:'743746',jacket:'f6a639',footwear:'fff5db',accent:'ffe075'} },
  { id:'iris', label:'Iris', look:{...standard,hair:'wave',mouth:'smile',ears:'studs',top:'blazer',bottom:'skirt',
    skin:'ffc398',hairColor:'da5540',lipColor:'c8675a',jacket:'a66198',accent:'ffca4e'} }
];

// Preserve the original hand-picked shadow ramps. Other colors get their own
// highlights and shadows, so a dye never replaces the outline or other layers.
type Ramp = [string,string,string,string];
export const skinRamps:Ramp[] = [
  ['bf6950','ed9968','ffc492','ffdfac'], ['9d493e','d5754c','f2a16a','ffca8c'],
  ['743746','a5503c','c87148','eb955c'], ['c8675a','f39874','ffc398','ffe1b5'],
  ['592d36','773d39','9b5641','c77b53'], ['3e2533','563039','763f36','a4573c'],
  ['be7864','edab93','ffddba','fff0d0'], ['864239','ab6043','d78d59','f0bc84']
];
const hairRamps:Ramp[] = [
  ['282034','473248','724453','a96356'], ['201f39','302c4b','484465','756482'],
  ['271f32','402637','633644','955047'], ['68283e','a63740','da5540','ff9253']
];
const coatRamps:Ramp[] = [
  ['1c2a51','294576','41669a','74a4ce'], ['114553','197078','2c9a92','84debb'],
  ['9b442e','d67134','f6a639','ffe075'], ['502959','784277','a66198','ed96ae']
];
function mix(color:string, other:string, ratio:number) {
  return [0,2,4].map(start=>{
    const from=parseInt(color.slice(start,start+2),16), to=parseInt(other.slice(start,start+2),16);
    return Math.round(from+(to-from)*ratio).toString(16).padStart(2,'0');
  }).join('');
}
function ramp(color:string, defaults:Ramp[]):Ramp {
  return defaults.find(row=>row[2]===color) ?? [
    mix(color,'171329',0.62),mix(color,'261a3a',0.32),color,mix(color,'fff1cb',0.37)
  ];
}

const fringe = {
  quiff: [
    '......#######.....',
    '...###bbccbbb##...',
    '.##bccddcccbbba#..',
    '#bbcdcccbbbcbbba#.',
    '#bccbbbbbbaaabba#.',
    '.#bbbaaaaasaaaba#.',
    '.#aasssssssssaab#.',
    '.#ass........saa#.',
    '.#aa..........aa#.',
    '..#a..........a#..',
  ],
  bun: [
    '....#####.........',
    '...#bcccb#........',
    '..#bcbbaaa####....',
    '...#WaaWbbcbbb##..',
    '..##bbccbbaccbba#.',
    '.#bbcccbbaabcbba#.',
    '.#bcbbaasssabbba#.',
    '.#bbaass...ssaba#.',
    '.#baas.......saa#.',
    '.#aas.........aa#.',
    '..#a..........a#..',
  ],
  curls: [
    '.....###..###.....',
    '..###bcb##bcb##...',
    '.#bcbccbcbccbbb#..',
    '.#cbbbbbccbbcbab#.',
    '#bcbccbbcbbcbbba#.',
    '#bbcbabbbaababa#a#',
    '.#bbaaasssaasaaab#',
    '#bcass.......ssba#',
    '.#ab..........aab#',
    '.#aa..........aa#.',
    '..#a..........a#..',
  ],
  wave: [
    '.......#####......',
    '....###ccccb##....',
    '..##cccdcccbcb##..',
    '.#bccddccbbcbbcb#.',
    '.#bcccccbbabccbb#.',
    '#bcccbbbaaasbcbba#',
    '#bcbbbbaassssbbba#',
    '#cbbbaass....saba#',
    '#cbbaas.......aba#',
    '#bbaa.........aba#',
    '#bba..........aba#',
  ],
  bob:[
    '.....########.....',
    '...##cccccccc##...',
    '..#ccddddddcccb#..',
    '.#bcccccccccccb#..',
    '.#bcccbccbccbcbb#.',
    '#bcccbcccbccbcbb#.',
    '#bbbbbbbabbabbbb#.',
    '#bbaaaaassaasaab#.',
    '#bba..........ab#.',
    '#bba..........aa#.',
  ],
  crop:[
    '......######......',
    '....##cccccc##....',
    '...#ccdcdcdccc#...',
    '..#cbccbcbcccbc#..',
    '.#bcbbcbcbcbcbbc#.',
    '.#bbaaaaaaaaaabb#.',
    '.#bas........sab#.',
    '.#aa..........aa#.',
    '..#a..........a#..',
  ]
};

export const frameWidth = 24, frameHeight = 36;
export const directions = ['down','right','up','left'] as const;
export type Paint = (x:number, y:number, w:number, h:number, color:string)=>void;

// Three columns share one anchor. Reuse the neutral pose between strides.
export function paintAvatar(look:Appearance, paint:Paint, portraitOnly=false) {
  const [s,t,f,l]=ramp(look.skin,skinRamps), [a,b,c,d]=ramp(look.hairColor,hairRamps);
  const [j,k,m,n]=ramp(look.jacket,coatRamps);
  const ink='191b30', white=look.shirt, gold=look.accent;
  const shadowShirt=white==='fff5db'?'adcddd':mix(white,'475e84',0.36);
  const trim=gold==='f35350'?'a22848':mix(gold,'322038',0.46);
  const [farLeg,legShade,pants,legLight]=ramp(look.trousers,[['222439','26314b','343f5b','59688a']]);
  const [,shoeShade,shoe,shoeLight]=ramp(look.footwear,[
    ['42233b','673549','b35441','df8557'],['48384f','8296aa','fff5db','fff5db']
  ]);
  const palette:Record<string,string> = {
    '#':ink,s,t,f,l,a,b,c,d,j,k,m,n,g:gold,w:white,v:shadowShirt,r:trim,R:gold,
    i:legShade,p:look.trousers==='343f5b'?'415071':pants,o:look.skin==='ffc492'?'db7850':mix(f,'c44f4e',0.47),
    E:look.eyeColor,M:look.lipColor,G:look.frameColor,A:look.earColor,H:'e4f7f8',W:'fff8dc',
    D:mix(look.earColor,ink,0.5),F:mix(look.frameColor,'ffffff',0.38)
  };
  const long=look.hair==='wave', bobCut=look.hair==='bob', hoodie=look.top==='hoodie';
  const skirt=look.bottom==='skirt', casual=look.shoes==='casual';
  const hair=fringe[look.hair];
  for (const [row, direction] of directions.entries()) for (const [col, step] of [0,1,-1].entries()) {
    if (portraitOnly && (row || col)) continue;
    const side=direction==='left'||direction==='right', back=direction==='up';
    const flip=direction==='left', x0=col*frameWidth, y0=row*frameHeight, bob=Math.abs(step);
    const box:Paint=(x,y,w,h,color)=>paint(x0+(flip?frameWidth-x-w:x),y0+y-bob,w,h,color);
    const stamp=(x:number,y:number,rows:string[])=>{
      for(const [dy,line] of rows.entries()){
        if (y < bob || y+dy-bob>=frameHeight || x<0 || x+line.length>frameWidth || line.length!==rows[0]!.length)
          throw Error('Invalid sprite region: '+look.hair+' '+direction+' '+line);
        for (let dx=0;dx<line.length;dx++){
          const symbol=line[dx]!;
          if(symbol==='.')continue;
          const dye=palette[symbol];
          if(!dye)throw Error('Missing dye '+symbol);
          box(x+dx,y+dy,1,1,dye);
        }
      }
    };
    // Shadow stays on the floor, independent of the walking pose.
    for(const [dy,inset] of [4,1,0,1,4].entries())paint(x0+2+inset,y0+31+dy,20-2*inset,1,'3320424d');
    for(const [dy,inset] of [2,0,2].entries())paint(x0+5+inset,y0+32+dy,14-2*inset,1,'30163159');
    function leg(x:number,lift:number,far:boolean,facing:number) {
      const y=32+bob-lift, darkSkirt=skirt && look.trousers==='343f5b';
      box(x,26,5,y-24,ink);
      box(x+1,26,3,y-26,far?farLeg:darkSkirt?'45334d':pants);
      box(x+1,28,1,y-29,far?pants:darkSkirt?'775574':legLight);
      if(look.bottom==='jeans'){
        box(x+1,y-2,3,1,legLight);
        box(x+2,28,1,2,legShade);
      }
      const toe=x+facing;
      box(Math.min(x,toe),y,6,2,ink);
      box(toe+1,y,3,1,casual?shoe:far?shoeShade:shoe);
      box(x+1,y-1,3,1,shoeShade);
      if(!far)box(x+1,y-1,1,1,casual?shoe:shoeLight);
      if(casual && shoe!=='fff5db')box(toe,y,5,1,shoe);
    }
    if (side) {
      leg(10-step*3,step>0?2:0,true,1);
      leg(10+step*3,step<0?2:0,false,1);
    } else {
      leg(7,step===1?2:0,step===1,-1);
      leg(12,step===-1?2:0,step===-1,1);
    }
    if (long && !side) stamp(4,9,[
      '##bbbbbbbbbbbb##','#bcccccccccccba#','#bcbbbbbbbbbcba#','#bcbbabbbabbcba#',
      '#bcbaabaababbba#','#bcbbaaaaaabbcb#','#bcbaaaaaaabbcb#','#cbbbaaaaaaabbc#',
      '#bcbaaaaaaaabcb#','#bcbbaaaaaabccb#','#bcbbbaaaabbcba#','#abbbaaaaabbbaa#','.####aaaaa#####.',
    ]);
    const sleeve = (x:number, y:number, far:boolean) => {
      box(x,y,4,7,ink); box(x+1,y,2,5,far?j:k); box(x+1,y,1,3,far?k:m);
      box(x+1,y+5,2,1,white); box(x,y+6,4,2,ink); box(x+1,y+6,2,2,t);
      box(x+1,y+6,1,1,l); box(x+1,y+8,2,1,ink);
    };
    if (!side) {
      sleeve(4,20+step,false); sleeve(16,20-step,true);
      stamp(6,18,[
        '..########..','.nmmlfftmmk.','#mmmnwwnmmk#','#mkmkvvkmkk#',
        '#jkmkmmkmkj#','#jkmkmmkmkj#','.jkkkkkkkkj.','.jkkkkkkkkj.',
        '.#jjjjjjjj#.','.##########.',
      ]);
      if (back) {
        box(7,19,10,2,m); box(8,20,8,1,k); box(9,21,6,1,k); box(8,22,1,3,m); box(9,25,6,1,j);
        if (hoodie) stamp(8,19,['nmnnnnmm','jmmmmmkk','.jkkkkj.','..jjjj..']);
      } else if (hoodie) {
        stamp(8,19,['mnkttknm','kmvwwvmk','jmwvvwmj','jnwwwwnj','jnwwwwnj','jnvvvvnj','jmwvvwmj','jmviivmj']);
      } else {
        stamp(8,19,['nkwttwkn','kmvwwvmk','jkmwwmkj','.jkvvkj.','..jwwj..','..jvvj..','...gg...']);
        if (look.top==='suit') stamp(11,20,['RR','rr','Rr','Rr','Rr','r.']);
        if (look.top==='blazer') { box(11,21,2,1,gold); box(9,24,1,1,gold); }
        box(14,23,2,1,white);
      }
    } else {
      sleeve(12+step*3,20,true);
      stamp(7,18,['.########.','#mmmnwwmk#','#mmmmmkmk#','#mkkkkkmk#','#kkkkkkmk#','#jkkkkkmk#','#jkkkkkkj#','#jkkkkkkj#','#jjjjjjjj#','##########']);
      if (hoodie) stamp(6,18,['#nmmmk','#mmnmk','#kmkkj','.jjjj.']);
      sleeve(9-step*3,20,false);
    }
    if (look.top==='stripe' || look.top==='shirt'){
      const left=side?10:7, width=side?6:10;
      box(left,20,width,7,k);
      box(left+1,20,width-2,6,m);
      if(look.top==='stripe'){
        for(const y of [21,24])box(left,y,width,1,white);
        box(left,26,width,1,gold);
      } else if (!back) {
        const seam=side?15:11;
        box(seam,20,1,7,k);
        for(const y of [21,23,25])box(seam,y,1,1,gold);
        if(!side)stamp(9,19,['wwttww','.vwwv.','..vv..']);
      }
      if(side)sleeve(9-step*3,20,false);
    }
    if(hoodie && !back && !side) {
      box(9,22,1,2,gold);box(14,22,1,2,gold);
    }
    if (skirt) stamp(6,25,['..iiiiiiii..','.ipppppppii.','.ipppppppii.','#ipppppppii#','############']);
    // Hair extends across the temples and into the cheek outline.
    box(5,7,13,5,back?a:t);
    if (back) {
      stamp(4,7,[
        '.##############.','#bbbbbbbbbbbbba#','#bccccbbbbbbbba#','#bbbccccbbbbbaa#',
        '#bbbbbbbbbbbaba#','#abbbbbbbbbbbaa#','#abbbabbbabaaab#','#tabbaaaaaaaaat#',
        '.#aaaaaaaaaaaa#.','..#aaabaaaaaa#..','...###aaaa###...','.....######.....',
      ]);
      stamp(3,12-hair.length,hair.slice(0,-4).map(row=>row.replaceAll('s','a')));
      if (long) stamp(4,11,[
        '#bcbcccccbbbcbba','#bcbbbbbbbbbccba','#bcbbbcbbbbbbcba','#bcbbbcbbbbbbbaa',
        '#bcbbbcbbbbbbaba','#bcbbbcbabbbbcba','#bbabbcbabbabcba','#baabbcbabaaabba',
        '.a#abbbbaaaaaba.','...#aaaaaa#aaa#.','....######.###..',
      ]);
      if(bobCut)stamp(3,12,['#bbccbbbbbbbccbaa#','#bcbbbbbbbbbcbbaa#','#bcbabbabbbbabbba#','#bbbbbaaabbbaabba#','#bbaaaaaabaaaaaaa#','.##aaaaaaaaaaaa##.','...############...']);
    } else if (!side) {
      stamp(4,7,[
        '..############..','.#tttttttttttt#.','.#tfffffffffft#.','.#tffllllfffft#.',
        '.#ffssffffssft#.','#tffffffffffffs#','#ltf##ffff##ftt#','#stf##ffff##fts#',
        '.#tfEEffffEEft#.','.#totfffffftot#.','..#tffMMMMfft#..','...#ttfffftt#...','....########....',
      ]);
      stamp(3,12-hair.length,hair);
      box(5,10,1,2,a); box(18,10,1,2,a);
      if(bobCut) {
        stamp(3,11,['#bb#','#cb#','#cb#','#ba#','#ba#','#aa#','.##.']);
        stamp(17,11,['#bb#','#bc#','#bc#','#ab#','#ab#','#aa#','.##.']);
      }
      if(look.mouth==='smile') stamp(10,16,['M..M','fMMf']);
      if(look.mouth==='grin') stamp(10,16,['WWWW','fMMf']);
      if(look.mouth==='tiny') stamp(10,17,['fMMf']);
    } else {
      stamp(4,6,[
        '..############..','.#bbbbbbaaatt#..','#bbbbbbbaaffft#.','#bbbbbbaatffft#.','#bbbbbaaafffft#.',
        '#bbbaaattffssf#.','#bbb#ttatfffff#.','#baa#lftfff##f#.','#aaa#sttfff##ft#',
        '.#aaa#ttfffEEf#.','..#aa#ttfoofft#.','...##sttffffM#..','.....#sttttt#...','......######....',
      ]);
      stamp(2,12-hair.length,hair.slice(0,-4));
      stamp(3,7,['.#bbbbbbbaassss#.','#bccbbbbbaassss#.','#bcbbbbaaa.....#.','#bbbbaaaa......#.','#bbbaaa........#.','#bba#..........#.']);
      if (long) {
        stamp(3,9,['#cbbba.','#bcbba.','#bcba..','#bcba..','#bbba..','#bbba..','#bcba..','#bcba..','#bcba..','#bcbba.','#abcbba','.aabbaa','..####.']);
      }
      if (look.hair==='bun') stamp(2,3,['.####.','#bccb#','#cdbb#','#bbaa#','.###W.']);
      if(bobCut) stamp(3,10,['#cbbba','#bcbaa','#bcbba','#bcbba','#bcbaa','#bbaaa','#baaaa','.####.']);
      if(look.mouth==='grin') stamp(15,17,['WWM']);
      if(look.mouth==='smile') stamp(15,16,['M..','.MM']);
      if(look.mouth==='tiny') box(16,17,1,1,look.lipColor);
    }
    if (!back) {
      for(const x of side?[15]:[8,14]){
        if(look.eyes==='bright')box(x+(side?1:0),13,1,1,'d0e3e4');
        if(look.eyes==='happy')stamp(x-1,13,['fEEf','EffE','ffff']);
        if(look.eyes==='almond')stamp(x-1,13,['f##f','WEEW','ffff']);
      }
      if (look.glasses==='square') {
        if(side)stamp(11,12,['...GGGGGG','GGGGH...G','...G....G','....GGGG.']);
        else stamp(5,12,['GGGGGG..GGGGGG','GH...GGGGH...G','G....G..G....G','.GGGG....GGGG.']);
      }
      if (look.glasses==='round') {
        if(side)stamp(10,12,['.....GGG..','GGGGG...G.','....G...G.','....G...G.','.....GGG..']);
        else stamp(5,12,['..GGG....GGG..','.G...G..G...G.','GG...GGGG...GG','.G...G..G...G.','..GGG....GGG..']);
      }
      if (look.glasses==='sun') {
        if(side)stamp(11,12,['..GGGGGGG','GGG#HF###','...G####G','....GGGG.']);
        else stamp(5,12,['GGGGGGGGGGGGGG','G#HF#GGGG#HF#G','G####G..G####G','.GGGG....GGGG.']);
      }
    }
    for(const x of side?[9]:[4,19]){
      if(look.ears==='studs')box(x,15,1,2,look.earColor);
      if(look.ears==='hoops')stamp(x-1,15,['.A.','A.A','A.A','.A.']);
    }
    if(look.ears==='phones') {
      if(side) {
        stamp(7,4,['..##A.','.##A#.','.DA#..','.DA#..','.DA#..','.DA#..','##AA##','#DAAA#','#DAWA#','#DAAA#','#DDAA#','.####.']);
      } else {
        stamp(3,3,['....##########....','..##AAAAAAAAAA##..','.#AA..........AA#.','#A..............A#']);
        for(const x of [3,20]) {
          box(x,6,1,7,ink); box(x+(x===3?1:-1),6,1,6,look.earColor);
          stamp(x-2,11,['.###.','#AAA#','#AHA#','#ADA#','#DDA#','.###.']);
        }
      }
    }
  }
}
