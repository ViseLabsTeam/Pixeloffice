import { models, type Appearance } from '@pixel-office/contracts/appearance';

export const families = {
  modern: 'Moderna', rustic: 'Rústica', medieval: 'Medieval',
  future: 'Futurista', cyber: 'Ciberpunk'
};
export type Family = keyof typeof families;
export type Piece = 'sofa' | 'coffee-table';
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
const sets:Record<Family,[string,string]> = {
  modern:['Sofá Nube','Mesa Prisma'],rustic:['Banco de pino','Mesa de roble'],
  medieval:['Trono real','Mesa del reino'],future:['Sofá orbital','Mesa lunar'],
  cyber:['Sofá neón','Mesa de pulso']
};
export const familyIds = Object.keys(families) as Family[];
export const furnitureId = (piece:Piece,family:Family)=>piece+'-'+family;
export const track:Item = { id:'rain',category:'music',name:'Lluvia de neón',price:4 };
export const catalog:Item[] = [
  ...familyIds.flatMap<Item>(family => (['sofa','coffee-table'] as const).map((piece,i)=>({
    category:'furniture',family,piece,id:furnitureId(piece,family),
    name:sets[family][i]!,price:piece==='sofa'?2:1
  }))),
  ...skins,...clothes,...pets,track
];
export const product = (id:string)=>catalog.find(item=>item.id===id);
