export const styles = {
  hair: { quiff:'Jopo', bun:'Rodete', curls:'Rulos', wave:'Ondas', bob:'Flequillo', crop:'Rapado' },
  eyes: { bright:'Brillo', classic:'Clásicos', almond:'Almendrados', happy:'Felices' },
  mouth: { calm:'Seria', smile:'Sonrisa', grin:'Risa', tiny:'Pequeña' },
  glasses: { none:'Sin lentes', square:'Cuadrados', round:'Redondos', sun:'De sol' },
  ears: { none:'Sin extras', studs:'Aros', phones:'Auriculares', hoops:'Argollas', crown:'Diadema', visor:'Visor' },
  top: { suit:'Traje', blazer:'Saco', hoodie:'Buzo', stripe:'Rayas', shirt:'Camisa', varsity:'Campera', tunic:'Túnica' },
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
