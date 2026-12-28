import { catalog, product, type Furniture } from './catalog';

export const progressKey = 'pixel-office.progress.v1';
export const coinMs = 5 * 60_000;
export interface Progress {
  usedMs:number;
  through:number;
  owned:string[];
  furniture:Furniture;
  rain:boolean;
}

function whole(value:unknown){
  return typeof value==='number' && Number.isSafeInteger(value) && value>0 ? value : 0;
}
export function parseProgress(value:unknown):Progress {
  const saved=(value??{}) as Partial<Progress>;
  const state:Progress={usedMs:whole(saved.usedMs),through:whole(saved.through),owned:[],furniture:{},rain:false};
  if(Array.isArray(saved.owned)){
    const owned=new Set(saved.owned);
    let available=Math.floor(state.usedMs/coinMs);
    for(const item of catalog){
      if(!owned.has(item.id)||item.price>available)continue;
      available-=item.price;
      state.owned.push(item.id);
      if(item.category==='furniture'&&saved.furniture?.[item.piece]===item.family)
        state.furniture[item.piece]=item.family;
    }
  }
  state.rain=state.owned.includes('rain')&&saved.rain===true;
  return state;
}

export function balance(state:Progress){
  return Math.floor(state.usedMs/coinMs)-state.owned.reduce((cost,id)=>cost+product(id)!.price,0);
}
export function buy(state:Progress,id:string){
  const item=product(id);
  if(!item||state.owned.includes(id)||balance(state)<item.price)return false;
  state.owned.push(id);
  return true;
}
export function furnish(state:Progress,id:string){
  const item=product(id);
  if(item?.category!=='furniture'||!state.owned.includes(id))return false;
  if(state.furniture[item.piece]===item.family)delete state.furniture[item.piece];
  else state.furniture[item.piece]=item.family;
  return true;
}

// Each visible tab reports short intervals. Only add the part that another
// tab hasn't reported already. A suspended timer mustn't pay for sleep.
export function recordUse(state:Progress,start:number,end:number){
  if(end<=start||end-start>30_000)return;
  const through=state.through>end+30_000?0:state.through;
  state.usedMs+=Math.max(0,end-Math.max(start,through));
  state.through=Math.max(through,end);
}

export class Wallet extends EventTarget {
  unavailable=false;
  state:Progress=this.load();
  private started?:number;
  private timer=0;
  private entered=false;

  constructor(signal:AbortSignal){
    super();
    window.addEventListener('storage',event=>{
      if(event.key!==progressKey&&event.key!==null)return;
      this.state=this.load();
      this.dispatchEvent(new Event('change'));
    },{signal});
    document.addEventListener('visibilitychange',()=>this.run(this.entered&&!document.hidden),{signal});
    window.addEventListener('pagehide',()=>this.run(false),{signal});
    window.addEventListener('pageshow',()=>this.run(this.entered&&!document.hidden),{signal});
    signal.addEventListener('abort',()=>this.run(false),{once:true});
  }
  enter(on:boolean){
    this.entered=on;
    this.run(on&&!document.hidden);
  }
  private run(on:boolean){
    if(on===(this.started!==undefined))return;
    if(on){
      this.started=Date.now();
      this.timer=window.setInterval(()=>this.flush(),5000);
    }else{
      clearInterval(this.timer);
      this.flush();
      this.started=undefined;
    }
  }
  private flush(){
    const start=this.started,end=Date.now();
    this.started=end;
    if(start!==undefined&&end>start)void this.update(state=>recordUse(state,start,end));
  }
  private load(){
    try {return parseProgress(JSON.parse(localStorage.getItem(progressKey)??'null'));}
    catch(error){
      if(!(error instanceof SyntaxError))this.unavailable=true;
      return this.state??parseProgress(null);
    }
  }

  // Re-read inside the lock so a stale shop cannot spend the same coins twice.
  async update(change:(state:Progress)=>boolean|void){
    const commit=()=>{
      const state=this.unavailable?this.state:this.load();
      const ok=change(state)!==false;
      if(ok&&!this.unavailable){
        try {localStorage.setItem(progressKey,JSON.stringify(state));}
        catch {this.unavailable=true;}
      }
      this.state=state;
      this.dispatchEvent(new Event('change'));
      return ok;
    };
    if(!this.unavailable&&navigator.locks)return navigator.locks.request(progressKey,commit);
    return commit();
  }
}
