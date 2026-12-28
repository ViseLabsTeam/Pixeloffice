import { models, type Appearance } from '@pixel-office/contracts/appearance';

export const families = {
  modern: 'Moderna', rustic: 'Rústica', medieval: 'Medieval',
  future: 'Futurista', cyber: 'Ciberpunk'
};
export type Family = keyof typeof families;
// Stable keys double as placement slots, so old purchases still refer to the
// same item even when the shop is sorted or a family gains new pieces.
export const pieces = {
  sofa:           {label:'Sillones',price:2,location:'En el rincón del café.'},
  'coffee-table': {label:'Mesas de centro',price:1,location:'Frente al sillón del café.'},
  lava:           {label:'Lámparas de lava',price:2,location:'La lava sube y baja en la mesa de centro.'},
  clock:          {label:'Relojes',price:3,location:'Sobre la biblioteca. Da la hora de tu dispositivo.'},
  coffee:         {label:'Cafeteras',price:2,location:'En la cocina. Suelta vapor de a ratos.'},
  fan:            {label:'Ventiladores',price:2,location:'Gira al lado del dispensador de agua.'},
  aquarium:       {label:'Acuarios',price:3,location:'Peces y burbujas en la barra del café.'},
  desk:           {label:'Escritorios',price:3,location:'Las cuatro mesas de trabajo del centro.'},
  meeting:        {label:'Mesas de reunión',price:3,location:'En la sala del pizarrón.'},
  chair:          {label:'Sillas',price:2,location:'En los cuatro puestos y la mesa de reunión.'},
  pendant:        {label:'Lámparas de techo',price:1,location:'Dos luces encima de la mesada del café.'},
  shelf:          {label:'Repisas',price:1,location:'En el ventanal del centro.'},
  bookcase:       {label:'Bibliotecas',price:2,location:'Debajo del reloj de pared.'},
  pots:           {label:'Macetas',price:1,location:'En todas las macetas de pie del estudio.'},
  floor:          {label:'Suelos',price:3,location:'En el suelo de toda la oficina.'},
  walls:          {label:'Paredes',price:3,location:'Revestimiento de la pared de los ventanales.'},
  rugs:           {label:'Alfombras',price:2,location:'En la entrada, el café y la sala de reunión.'},
  art:            {label:'Cuadros',price:1,location:'Sobre la impresora, en lugar del corcho.'},
  fridge:         {label:'Heladeras',price:2,location:'En la cocina, junto a la mesada.'},
  tools:          {label:'Herramientas',price:1,location:'Panel de herramientas junto a la heladera.'}
} as const;
export type Piece = keyof typeof pieces;
export const pieceIds=Object.keys(pieces) as Piece[];
export const animatedPieces=['lava','clock','coffee','fan','aquarium'] as const satisfies readonly Piece[];
export type AnimatedPiece=typeof animatedPieces[number];
export const animated=(piece:Piece):piece is AnimatedPiece=>animatedPieces.some(id=>id===piece);
export type Furniture = Partial<Record<Piece,Family>>;
export type Outfit = 'varsity' | 'tunic';
export type ExtraPet = 'bunny' | 'panda';
export const categories = {
  furniture:'Muebles', skin:'Skins', clothing:'Ropa', pet:'Mascotas', music:'Música'
};
export type Category = keyof typeof categories;
type Product = { id:string; name:string; price:number };
export type Skin = Product & { category:'skin'; look:Appearance };
export type Clothing = Product & { category:'clothing'; top:Outfit; colors:Pick<Appearance,'jacket'|'shirt'|'accent'> };
export type Pet = Product & { category:'pet'; kind:ExtraPet };
export type Item = Skin | Clothing | Pet |
  Product & { category:'music' } |
  Product & { category:'furniture'; family:Family; piece:Piece };

export const skins:Skin[] = [
  {id:'luna',category:'skin',name:'Luna',price:5,look:{
    ...models[3]!.look, hair:'bob',hairColor:'aa97ec',eyes:'almond',eyeColor:'6b3678',
    ears:'crown',earColor:'ffd259',jacket:'604589',accent:'ffcb46',shirt:'f4dcf6',trousers:'443561'
  }},
  {id:'volt',category:'skin',name:'Volt',price:5,look:{
    ...models[2]!.look,hair:'quiff',hairColor:'34d6ca',mouth:'smile',glasses:'none',
    ears:'visor',earColor:'67faff',top:'suit',jacket:'3b395a',shirt:'5dfae2',accent:'fd448b',trousers:'292a49'
  }}
];
export const clothes:Clothing[] = [
  {id:'varsity',category:'clothing',name:'Campera retro',price:2,top:'varsity',colors:{jacket:'cb4058',shirt:'fff2cc',accent:'ffcc53'}},
  {id:'tunic',category:'clothing',name:'Túnica del bosque',price:3,top:'tunic',colors:{jacket:'227357',shirt:'6ab578',accent:'fbd16b'}}
];
export const pets:Pet[] = [
  {id:'bunny',category:'pet',kind:'bunny',name:'Conejo',price:3},
  {id:'panda',category:'pet',kind:'panda',name:'Panda',price:4}
];
const specialNames:Partial<Record<Piece,Record<Family,string>>> = {
  sofa:{modern:'Sofá Nube',rustic:'Banco de pino',medieval:'Trono real',future:'Sofá orbital',cyber:'Sofá neón'},
  'coffee-table':{modern:'Mesa Prisma',rustic:'Mesa de roble',medieval:'Mesa del reino',future:'Mesa lunar',cyber:'Mesa de pulso'},
  clock:{modern:'Reloj de pared',rustic:'Reloj cucú',medieval:'Reloj de péndulo',future:'Reloj digital',cyber:'Reloj de neón'},
  art:{modern:'Sol de verano',rustic:'Bosque de pinos',medieval:'El castillo',future:'Saturno',cyber:'Ciudad neón'}
};
const names:Record<Piece,string>={
  sofa:'Sofá','coffee-table':'Mesa',lava:'Lámpara de lava',clock:'Reloj',coffee:'Cafetera',fan:'Ventilador',
  aquarium:'Acuario',desk:'Escritorios',meeting:'Mesa de reunión',chair:'Sillas',pendant:'Lámparas de techo',
  shelf:'Repisa',bookcase:'Biblioteca',pots:'Macetas',floor:'Suelo',walls:'Paredes',rugs:'Alfombras',
  art:'Cuadro',fridge:'Heladera',tools:'Herramientas'
};
export const familyIds = Object.keys(families) as Family[];
export const furnitureId = (piece:Piece,family:Family)=>piece+'-'+family;
export const track:Item = { id:'rain',category:'music',name:'Lluvia de neón',price:4 };
export const catalog:Item[] = [
  ...familyIds.flatMap<Item>(family => pieceIds.map(piece=>({
    category:'furniture',family,piece,id:furnitureId(piece,family),
    name:specialNames[piece]?.[family]??names[piece],price:pieces[piece].price
  }))),
  ...skins,...clothes,...pets,track
];
const products=new Map(catalog.map(item=>[item.id,item]));
export const product = (id:string)=>products.get(id);
