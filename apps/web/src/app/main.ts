import '../ui/styles.css';
import { Wardrobe } from '../ui/wardrobe';
import { Wallet } from '../engine/progress';
import { pieceIds } from '../engine/catalog';
import { Shop } from '../ui/shop';
import { Designer } from '../ui/designer';
import { Designs } from '../engine/designs';
import { models } from '../avatar/art';
import { LiveRoom } from '../engine/live-room';
import { Work } from '../ui/work';
import { canOccupy, type Point } from '@pixel-office/contracts';
import { demoMap } from '@pixel-office/contracts/demo';
import { Input } from '../engine/input';
import { LocalWorld } from '../engine/world';
import { AssetCache } from '../rendering/assets';
import { Renderer } from '../rendering/renderer';
import { LocalMedia } from '../media/local-media';
import { AudioMixer } from '../media/audio-mixer';
import { OfficeMenu } from '../ui/office-menu';
import { ScreenShare } from '../media/screen-share';
import { BoardPanel } from '../ui/board-panel';
import { CallPanel } from '../ui/call-panel';

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Elemento de interfaz ausente: ${id}`);
  return node as T;
}
const canvas = element<HTMLCanvasElement>('world');
const status = element('status');
const hint = element('hint');
const controller = new AbortController();
const cache = new AssetCache(demoMap);
const renderer = new Renderer(canvas,demoMap,cache);
const wallet=new Wallet(controller.signal);
const designs=new Designs(()=>wallet.state);
function applyFurniture(){
  const next=wallet.state.furniture;
  if(pieceIds.every(piece=>renderer.furniture[piece]===next[piece]))return;
  renderer.furniture=next;
  wake();
}
wallet.addEventListener('change',applyFurniture,{signal:controller.signal});
const audio = new AudioMixer();
const screenShare = new ScreenShare();
const openPanels = new Set<string>();
const localMedia = new LocalMedia(
  { camera: element<HTMLButtonElement>('camera-toggle'), microphone: element<HTMLButtonElement>('microphone-toggle') },
  element<HTMLVideoElement>('camera-preview'),
  element('camera-placeholder'),
  element('media-status'),
  audio
);
let world = new LocalWorld(demoMap);
world.setLayout(designs.current);
// Developer-only setup for visually checking colliders and input at a valid position.
const debugParams = new URLSearchParams(window.location.search);
if (import.meta.env.DEV && debugParams.get('debug') === 'colliders' && debugParams.has('x') && debugParams.has('y')) {
  const point = { x: Number(debugParams.get('x')), y: Number(debugParams.get('y')) };
  if (canOccupy(demoMap, world.scene, point, world.colliders)) world.position = point;
}
let frame = 0;
let trainTimer = 0;
let lastTime = 0;
let ready = false;
let disposed = false;

function notify(message: string, error = false) { status.textContent = message; status.dataset.error = String(error); }
function updateInterface() {
  canvas.dataset.scene = world.scene.sceneId;
  // Debug/test coordinates retain subpixel precision at collision boundaries.
  canvas.dataset.x = String(world.position.x); canvas.dataset.y = String(world.position.y);
  canvas.dataset.direction = world.desk?'up':world.direction;
  canvas.dataset.board = world.boardDirty ? 'dirty' : 'clean';
  canvas.dataset.playerName = world.displayName;
  const door = world.nearbyDoor();
  const interaction = world.nearbyInteraction();
  work.near(interaction?.label??'');
  const message = door ? `${world.doors[door.doorId] ? 'Cerrar' : 'Abrir'} puerta · E o un toque` : interaction ? `${interaction.label} · E o un toque` : 'Movete con WASD, flechas o arrastrando sobre la oficina.';
  if (hint.textContent !== message) hint.textContent = message;
}
function wake() {
  if (trainTimer) { clearTimeout(trainTimer); trainTimer = 0; }
  if (!frame && ready && !disposed && !document.hidden) frame = requestAnimationFrame(tick);
}
function action(tap?:Point) {
  if (!ready || openPanels.size || !menu.entered || world.transitioning) return;
  const target=tap&&renderer.targetAt(world,tap);
  if(target==='pet'){
    wardrobe.openPet();
    return;
  }
  const message = target==='board'?undefined:world.toggleDoor();
  const interaction=world.nearbyInteraction();
  if (message) notify(message);
  else if (target==='board'||interaction?.kind === 'board') {
    board.open(); notify('Pizarrón abierto.');
  } else if(interaction?.kind==='computer'){
    work.open('files',interaction.label);
    if(live.online)live.send({type:'desk',id:interaction.hotspotId});
    else world.useDesk(interaction);
  } else if(interaction?.kind==='meeting'){
    work.open('scrum',interaction.label);
  } else {
    const result = world.activateInteraction();
    if (result) notify(result);
  }
  wake();
}
canvas.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse'){
    const target=!event.buttons&&renderer.targetAt(world,{x:event.clientX,y:event.clientY});
    canvas.style.cursor=target?'pointer':'';
  }
},{signal:controller.signal});
const input = new Input(canvas,wake,action,{
  r: () => { void resetWorld(); },
  p: () => wardrobe.openPet(),
  b: () => shop.open(),
  o: () => designer.open(),
  t: () => work.open(),
  c: () => { void localMedia.toggle('camera'); },
  m: () => { void localMedia.toggle('microphone'); },
  escape: () => menu.openSettings()
});
function blockControls(panel:string,blocked:boolean){
  if(blocked)openPanels.add(panel);else openPanels.delete(panel);
  input.setEnabled(!disposed && openPanels.size===0 && menu.entered);wake();
}
const board = new BoardPanel(screenShare,{
  blocked: blocked => blockControls('board',blocked),
  changed: dirty => { world.boardDirty=dirty;updateInterface();wake(); }
});
let look=models[0]!.look;
const live:LiveRoom=new LiveRoom({
  world:()=>world,
  personal:()=>designs.current,
  profile:()=>({name:world.displayName,look}),
  redraw:wake,
  media:event=>calls.receive(event),
  update:event=>{
    if(event==='state'&&(live.state==='solo'||live.state==='failed'))world.setLayout(designs.current);
    if(event==='state'||event==='joined'||event==='roster')calls.sync();
    if(event==='preview'){board.preview();return;}
    if(event==='drawing'||event==='joined')board.sync(live);
    if(event==='drawing')return;
    if(event==='state'&&live.state==='retrying')board.sync(live);
    if(event==='state'&&(live.state==='failed'||live.state==='solo'))board.sync();
    renderer.sharing=live.online;
    renderer.peers=live.online?live.data.members.filter(m=>m.online&&m.id!==live.id):[];
    if(event==='state'||event==='joined')world.useDesk();
    if(event==='joined'&&work.atDesk){
      const desk=world.nearbyInteraction();
      if(desk?.kind==='computer')live.send({type:'desk',id:desk.hotspotId});
      else work.clearDesk();
    }
    if(event==='roster'&&work.atDesk){
      const id=live.data.members.find(m=>m.id===live.id)?.desk;
      const desk=world.nearbyInteraction();
      world.useDesk(desk?.kind==='computer'&&desk.hotspotId===id?desk:undefined);
    }
    work.update(event);
    const pending=live.state==='connecting'||live.state==='retrying';
    if(pending!==openPanels.has('connecting'))blockControls('connecting',pending);
  },
  notice:text=>{
    if(board.isOpen)element('board-message').textContent=text;
    else work.notice(text);
  }
});
const calls=new CallPanel(live,localMedia,screenShare,audio,board,controller.signal);
const work:Work=new Work(live,on=>{
  if(!on){
    if(work.atDesk&&live.online)live.send({type:'desk',id:''});
    world.useDesk();
  }
  blockControls('work',on);
},()=>board.open(),()=>action(),controller.signal);
const wardrobe = new Wardrobe(demoMap,{
  select: (model,appearance,custom) => {
    if(look!==appearance){look=appearance;live.setProfile();}
    world.avatar=model;
    renderer.customAtlas=custom;
    canvas.dataset.avatar=custom?'custom':model.avatarId;
    wake();
  },
  pet: (config,action) => {
    if(world.companion?.config.kind!==config.kind)world.setPet(config);
    else world.companion.config=config;
    if(action&&world.companion){
      world.companion.react(action);
      notify(config.name+({pet:' recibe una caricia.',play:' juega con la pelota.',feed:' disfruta su premio.'})[action]);
    }
    wake();
  },
  blocked: blocked=>blockControls('pet',blocked)
},controller.signal,wallet);
applyFurniture();
const shared=()=>live.online||live.state==='retrying';
const designer=new Designer(cache,wallet,designs,{
  block:on=>blockControls('designer',on),shared,
  apply:()=>{
    if(!shared())world.setLayout(designs.current);
    notify(designs.temporary?'Solo se guardó en esta pestaña.':'Oficina guardada.');
    wake();
  }
},controller.signal);
const shop=new Shop(wallet,wardrobe,audio,cache,on=>blockControls('shop',on),controller.signal,
  ()=>!!world.layout||!!designs.current,item=>designer.open(item));
const menu = new OfficeMenu(audio,localMedia,{
  enter:shared=>{element('design-open').hidden=false;shop.enter(true);work.enter(shared);},
  nameChanged: name => { world.displayName = name; canvas.dataset.playerName = name;live.setProfile(); },
  blocked: blocked => blockControls('menu',blocked),
  leave: () => { element('design-open').hidden=true;shop.enter(false);work.exit();board.reset();screenShare.stop();void resetWorld(); },
  present: () => board.open('screen')
});
menu.start();
async function transition() {
  try {
    const changed = await world.transition(scene => cache.prepare(scene),performance.now());
    if (changed && !disposed) { input.reset(); lastTime = 0; notify(`Entraste a ${world.scene.name}.`); updateInterface(); wake(); }
  } catch (error) { if (!disposed) { input.reset(); notify(error instanceof Error ? error.message : 'No se pudo abrir el destino.',true); wake(); } }
}
function tick(time: number) {
  frame = 0;
  if (!ready || disposed || document.hidden) { lastTime = 0; return; }
  if (lastTime && time - lastTime < 1000 / 30) { frame = requestAnimationFrame(tick); return; }
  const seconds = lastTime ? Math.min(0.1,(time - lastTime) / 1000) : 1 / 30;
  lastTime = time;
  const vector = input.vector();
  world.step(vector,seconds);
  live.step(vector,seconds);
  if (!openPanels.size && menu.entered) void transition();
  const nextFrameMs = renderer.draw(world,seconds);
  updateInterface();
  if (vector.x || vector.y || world.companion?.walking || world.companion?.action || (world.desk&&world.sittingTime<0.5)) wake();
  else {
    lastTime = 0;
    const delay=world.companion?Math.min(420,nextFrameMs??420):nextFrameMs;
    if (delay!==null) trainTimer=window.setTimeout(wake,Math.max(1,Math.ceil(delay)));
  }
}
async function resetWorld() {
  if (world.transitioning || !ready) return;
  live.send({type:'reset'});
  const next = new LocalWorld(demoMap);
  next.displayName = world.displayName;
  next.avatar = world.avatar;
  if(world.companion)next.setPet(world.companion.config);
  next.boardDirty = board.dirty;
  ready = false; menu.setReady(false); input.reset();
  try {
    await cache.prepare(next.scene);
    if (disposed) { next.destroy(); return; }
    next.setLayout(world.layout);
    world.destroy(); world = next; lastTime = 0; notify('Volviste a la entrada.');
  } catch (error) { next.destroy(); notify(String(error),true); }
  finally { if (!disposed) { ready = true; menu.setReady(true); wake(); } }
}
const resize = new ResizeObserver(wake); resize.observe(canvas);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',wake,{signal:controller.signal});
document.addEventListener('visibilitychange',() => {
  if (document.hidden) { cancelAnimationFrame(frame); clearTimeout(trainTimer); frame = 0; trainTimer = 0; input.reset(); lastTime = 0; }
  else wake();
},{signal:controller.signal});
function dispose() {
  if (disposed) return;
  disposed = true; ready = false; cancelAnimationFrame(frame); clearTimeout(trainTimer); frame = 0; trainTimer = 0;
  live.destroy();controller.abort(); resize.disconnect(); input.destroy(); menu.destroy(); board.destroy(); screenShare.destroy(); localMedia.destroy(); audio.destroy(); world.destroy(); renderer.destroy(); cache.destroy();
}
window.addEventListener('pagehide',event => {
  if (event.persisted) { cancelAnimationFrame(frame); clearTimeout(trainTimer); frame = 0; trainTimer = 0; input.reset(); screenShare.stop(); localMedia.stopAll(); audio.pauseMusic(); lastTime = 0; }
  else dispose();
},{signal:controller.signal});
window.addEventListener('pageshow',event => { if (event.persisted) wake(); },{signal:controller.signal});
if (import.meta.hot) import.meta.hot.dispose(dispose);
cache.prepare(demoMap.scenes[0]!).then(() => {
  if (disposed) return;
  ready = true; menu.setReady(true); canvas.dataset.ready = 'true'; notify('La oficina está lista para explorar.'); wake();
}).catch(error => { if (!disposed) { const message = `No pudimos cargar la oficina: ${String(error)}`; notify(message,true); menu.setError(message); } });
