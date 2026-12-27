import './avatar-editor.css';
import { colorNames, directions, dyes, parts, skinRamps, styles, type Appearance, type Dye, type Part } from '../avatar/art';
import { avatarCanvas, paintPreview } from '../avatar/atlas';

const sections = [
  { name:'Pelo y piel', parts:['hair'], dyes:['hairColor','skin'] },
  { name:'Cara', parts:['eyes','mouth'], dyes:['eyeColor','lipColor'] },
  { name:'Ropa', parts:['top','bottom','shoes'], dyes:['jacket','shirt','accent','trousers','footwear'] },
  { name:'Accesorios', parts:['glasses','ears'], dyes:['frameColor','earColor'] }
] satisfies { name:string; parts:Part[]; dyes:Dye[] }[];

const headings:Record<Part,string> = {
  hair:'Peinado',eyes:'Ojos',mouth:'Boca',top:'Prenda superior',bottom:'Parte de abajo',
  shoes:'Calzado',glasses:'Lentes',ears:'Orejas'
};
const swatches = {
  skin:skinRamps.map(row=>row[2]),
  hairColor:['302c4b','724453','a35632','da5540','e6ac53','d6dfdf','ad71be','309b92'],
  eyeColor:['282337','865434','985032','36836f','3e709b','7463a2','ce8836','72c8c6'],
  lipColor:['783848','9d493e','bf6950','c8675a','d13953','de7399','a34c87','713873']
};
const fabrics=['25273d','fff5db','db4c50','f6a639','2c9a92','41669a','9458af','e07897'];
const palette=(key:Dye)=>Object.hasOwn(swatches,key)?swatches[key as keyof typeof swatches]:fabrics;
const pick=<T>(values:T[]):T=>values[Math.floor(Math.random()*values.length)]!;

function button(title:string) {
  const b=document.createElement('button');
  b.type='button';b.textContent=title;
  return b;
}

export class AvatarEditor {
  private readonly dialog=document.querySelector<HTMLDialogElement>('#avatar-editor')!;
  private readonly preview=this.dialog.querySelector<HTMLCanvasElement>('#editor-sprite')!;
  private readonly tabs=this.dialog.querySelector<HTMLElement>('#editor-tabs')!;
  private readonly panel=this.dialog.querySelector<HTMLElement>('#editor-parts')!;
  private readonly walk=this.dialog.querySelector<HTMLButtonElement>('#walk-preview')!;
  private readonly tabButtons:HTMLButtonElement[]=[];
  private readonly name=this.dialog.querySelector<HTMLInputElement>('#design-name')!;
  private start!:Appearance;
  private originalName='';
  private draft!:Appearance;
  private sheet!:HTMLCanvasElement;
  private row=0;
  private step=0;
  private timer=0;
  private current=0;

  constructor(save:(look:Appearance,name:string,copy:boolean)=>void,remove:()=>void,signal:AbortSignal,
    private allowed:(part:Part,style:string)=>boolean) {
    const click=(id:string,fn:()=>void)=>this.dialog.querySelector('#'+id)!.addEventListener('click',fn,{signal});
    for (const [index,section] of sections.entries()){
      const tab=button(section.name);
      tab.addEventListener('click',()=>this.show(index),{signal});
      this.tabs.append(tab);this.tabButtons.push(tab);
    }
    click('turn-left',()=>this.turn(-1));click('turn-right',()=>this.turn(1));
    click('walk-preview',()=>this.animate(!this.timer));
    click('editor-close',()=>this.dialog.close());
    const commit=(copy:boolean)=>{
      save({...this.draft},this.name.value,copy);
      this.dialog.close();
    };
    click('editor-save',()=>commit(false));
    click('editor-copy',()=>commit(true));
    click('editor-remove',()=>{
      if(window.confirm('¿Eliminar «'+this.originalName+'» de tus avatares guardados?')){
        remove();this.dialog.close();
      }
    });
    click('editor-reset',()=>{this.name.value=this.originalName;this.draft={...this.start};this.show(this.current);});
    click('editor-random',()=>{
      for(const key of parts)this.choose(key,pick(Object.keys(styles[key]).filter(id=>this.allowed(key,id))));
      for(const key of dyes)this.draft[key]=pick(palette(key));
      this.show(this.current);
    });
    this.dialog.addEventListener('close',()=>this.animate(false),{signal});
    signal.addEventListener('abort',()=>{clearInterval(this.timer);this.dialog.close();},{once:true});
  }

  open(look:Appearance,name:string,editing:boolean) {
    this.name.value=this.originalName=name;
    for(const id of ['editor-copy','editor-remove'])this.dialog.querySelector<HTMLButtonElement>('#'+id)!.hidden=!editing;
    this.dialog.querySelector('#editor-save')!.textContent=editing?'Guardar cambios':'Guardar avatar';
    this.start=look;
    this.draft={...look};
    this.row=0;
    this.show(0);
    this.dialog.showModal();
    this.tabButtons[0]!.focus({preventScroll:true});
  }

  private turn(delta:number){
    this.row=(this.row+delta+directions.length)%directions.length;
    this.draw();
  }
  private draw(){
    paintPreview(this.preview,this.sheet,this.row,[0,1,0,2][this.step]);
    this.preview.dataset.direction=directions[this.row];
  }
  private animate(on:boolean){
    clearInterval(this.timer);this.timer=0;this.step=0;
    if(on)this.timer=window.setInterval(()=>{this.step=(this.step+1)%4;this.draw();},125);
    this.walk.setAttribute('aria-pressed',String(on));
    this.walk.textContent=on?'Parar':'Caminar';
    this.draw();
  }
  private choose(part:Part,style:string) {
    if(Object.hasOwn(styles[part],style))this.draft={...this.draft,[part]:style};
  }
  private show(index:number) {
    this.current=index;
    this.tabButtons.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
    this.panel.replaceChildren();
    const section=sections[index]!;
    const full=document.createElement('div');
    full.className='style-options';
    for(const part of section.parts)full.append(this.picker(part));
    const colors=document.createElement('div');
    colors.className='color-options';
    for(const key of section.dyes)colors.append(this.colors(key));
    this.panel.append(full,colors);
    this.panel.scrollTop=0;
    this.refresh();
  }
  private picker(part:Part){
    const group=document.createElement('div');
    group.className='style-group';
    const heading=document.createElement('span');
    heading.textContent=headings[part];
    group.append(heading);
    const options=Object.entries(styles[part]).filter(([id])=>this.allowed(part,id));
    if(part==='bottom'||part==='shoes'){
      const select=document.createElement('select');
      select.setAttribute('aria-label',headings[part]);
      for(const [key,name] of options)select.add(new Option(name,key));
      select.value=this.draft[part];
      select.addEventListener('change',()=>{this.choose(part,select.value);this.refresh();});
      group.classList.add('compact-style');
      group.append(select);
      return group;
    }
    const list=document.createElement('div');
    list.setAttribute('role','group');list.setAttribute('aria-label',headings[part]);
    list.className='pieces pieces-'+part;
    for (const [key,label] of options){
      const item=button(label);
      item.dataset.part=part;item.dataset.style=key;
      item.prepend(document.createElement('canvas'));
      item.addEventListener('click',()=>{this.choose(part,key);this.refresh();});
      list.append(item);
    }
    group.append(list);
    return group;
  }
  private colors(key:Dye){
    const row=document.createElement('div');row.className='dye';
    const label=document.createElement('span');label.textContent=colorNames[key];row.append(label);
    const input=document.createElement('input');
    input.type='color';input.value='#'+this.draft[key];input.dataset.dye=key;
    input.setAttribute('aria-label','Color de '+colorNames[key].toLowerCase());
    const change=()=>{
      this.draft[key]=input.value.slice(1);
      for(const item of row.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item.dataset.color===this.draft[key]));
      input.title='Elegir otro color · '+input.value;
    };
    for(const color of palette(key)){
      const swatch=button('');
      swatch.dataset.color=color;
      swatch.style.backgroundColor='#'+color;
      swatch.setAttribute('aria-label',colorNames[key]+' #'+color);
      swatch.addEventListener('click',()=>{input.value='#'+color;change();this.refresh();});
      row.append(swatch);
    }
    input.addEventListener('input',()=>{change();this.refresh();});
    const custom=document.createElement('label');
    custom.className='custom-dye';custom.append(input);
    row.append(custom);change();
    return row;
  }
  private refresh(){
    this.sheet=avatarCanvas(this.draft);
    this.draw();
    for (const item of this.panel.querySelectorAll<HTMLButtonElement>('[data-part]')){
      const part=item.dataset.part as Part;
      const style=item.dataset.style!;
      item.setAttribute('aria-pressed',String(this.draft[part]===style));
      const look={...this.draft,[part]:style};
      // Show the actual piece even if another layer would conceal it.
      if(part==='eyes'||part==='mouth')look.glasses='none';
      if(part==='hair')look.ears='none';
      const source=avatarCanvas(look,true);
      const icon=item.querySelector('canvas')!;
      const outfit=part==='top', detail=part==='eyes'||part==='mouth';
      icon.width=outfit?18:detail?16:24;icon.height=outfit?16:detail?10:20;
      const sx=(24-icon.width)/2,sy=outfit?18:detail?10:0;
      icon.getContext('2d')!.drawImage(source,sx,sy,icon.width,icon.height,0,0,icon.width,icon.height);
    }
  }
}
