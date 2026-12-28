import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { type MapBundle } from '@pixel-office/contracts';
import { dragScene, enterOffice, sceneSignature, tapScene } from './scene-controls';

const map=JSON.parse(readFileSync('packages/contracts/data/demo-map.json','utf8')) as MapBundle;
const x=async(page:Page)=>Number(await page.locator('#world').getAttribute('data-x'));
async function hold(page:Page,key:string,milliseconds:number){
  await page.keyboard.down(key);await page.waitForTimeout(milliseconds);await page.keyboard.up(key);
}
test('oficina a pantalla completa, cuatro direcciones y cámara al redimensionar',async({page},info)=>{
  await page.goto('/');await expect(page.locator('#world')).toHaveAttribute('data-ready','true');await enterOffice(page);
  await expect(page.locator('#world')).toHaveAttribute('data-scene','office');
  const checkScreen=async()=>{
    const size=await page.locator('#world').evaluate(node=>{
      const canvas=node as HTMLCanvasElement,bounds=canvas.getBoundingClientRect(),scale=Number(canvas.dataset.worldScale);
      return {x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height,viewportWidth:innerWidth,viewportHeight:innerHeight,
        scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,
        cameraX:Number(canvas.dataset.cameraX),cameraY:Number(canvas.dataset.cameraY),viewWidth:canvas.width/scale,viewHeight:canvas.height/scale};
    });
    expect(size.x).toBe(0);expect(size.y).toBe(0);
    expect(size.width).toBe(size.viewportWidth);expect(size.height).toBe(size.viewportHeight);
    expect(size.scrollWidth).toBe(size.viewportWidth);expect(size.scrollHeight).toBe(size.viewportHeight);
    expect(size.cameraX).toBeGreaterThanOrEqual(0);expect(size.cameraY).toBeGreaterThanOrEqual(0);
    expect(size.cameraX+size.viewWidth).toBeLessThanOrEqual(1920.001);
    expect(size.cameraY+size.viewHeight).toBeLessThanOrEqual(1080.001);
  };
  await checkScreen();
  await expect(page.locator('header:visible, aside:visible, footer:visible, dialog[open], button:visible:not(#open-settings,#work-open,#shop-open,#design-open)')).toHaveCount(0);
  await expect(page.locator('#design-open')).toBeVisible();
  await expect(page.locator('#shop-open')).toBeVisible();
  await expect(page.locator('#work-open')).toBeVisible();
  await page.screenshot({path:`test-results/fullscreen-${info.project.name}.png`});
  // Check the entry controls before walking into a desk's interaction area.
  for(const [key,direction] of [['w','up'],['s','down'],['a','left'],['d','right']]){
    await hold(page,key!,110);await expect(page.locator('#world')).toHaveAttribute('data-direction',direction!);
  }
  const bitmapWidth=await page.locator('#world').evaluate(node=>(node as HTMLCanvasElement).width);
  await page.setViewportSize(info.project.name==='desktop'?{width:1100,height:800}:{width:844,height:390});
  await expect.poll(()=>page.locator('#world').evaluate(node=>(node as HTMLCanvasElement).width)).not.toBe(bitmapWidth);
  await checkScreen();
  await page.screenshot({path:`test-results/fullscreen-resized-${info.project.name}.png`});
});
test('pizarrón limpio y sucio mediante interacción',async({page},info)=>{
  await page.goto('/?debug=colliders&x=1692&y=352');
  await expect(page.locator('#world')).toHaveAttribute('data-ready','true');
  await enterOffice(page);
  await expect(page.locator('#world')).toHaveAttribute('data-board','clean');
  await expect(page.locator('#hint')).toContainText('Abrir el pizarrón');
  await expect(page.locator('#desk-prompt')).toContainText('Abrir el pizarrón');
  const panelSignature=()=>sceneSignature(page,{x:1650,y:126,width:170,height:78});
  const clean=await panelSignature();
  await page.keyboard.press('e');
  await expect(page.locator('#board-dialog')).toBeVisible();
  await expect(page.locator('#world')).toHaveAttribute('data-board','clean');
  if(info.project.name==='mobile')await page.locator('#board-canvas').tap();
  else await page.locator('#board-canvas').click();
  await page.locator('#board-close').click();
  await expect(page.locator('#world')).toHaveAttribute('data-board','dirty');
  await expect(page.locator('#hint')).toContainText('Abrir el pizarrón');
  await expect.poll(panelSignature).not.toBe(clean);
  await page.screenshot({path:`test-results/board-dirty-${info.project.name}.png`,fullPage:true});
  await page.locator('#desk-prompt').click();
  await expect(page.locator('#board-canvas')).toHaveAttribute('data-dirty','true');
  await page.locator('#board-clear').click();
  await page.locator('#board-close').click();
  await expect(page.locator('#world')).toHaveAttribute('data-board','clean');
  await expect.poll(panelSignature).toBe(clean);
  await page.screenshot({path:`test-results/board-clean-${info.project.name}.png`,fullPage:true});
  await tapScene(page);
  await expect(page.locator('#board-dialog')).toBeVisible();
  await page.locator('#board-close').click();
  await tapScene(page);
  await expect(page.locator('#board-dialog')).toBeVisible();
  await page.locator('#board-close').click();
  await expect(page.locator('#world')).toHaveAttribute('data-board','clean');
});
test('un toque en el pizarrón abre el lienzo incluso desde la mesa de Scrum',async({page},info)=>{
  await page.goto('/?debug=colliders&x=1812&y=425');
  await enterOffice(page);
  const world=page.locator('#world');
  await expect(page.locator('#desk-prompt')).toContainText('Reunión Scrum');
  const position=await world.evaluate(node=>{
    const canvas=node as HTMLCanvasElement,{cameraX,cameraY,worldScale}=canvas.dataset;
    return {x:(1738-Number(cameraX))*Number(worldScale)*canvas.clientWidth/canvas.width,
      y:(176-Number(cameraY))*Number(worldScale)*canvas.clientHeight/canvas.height};
  });
  if(info.project.name==='mobile')await world.tap({position});
  else {
    await world.hover({position});
    await expect(world).toHaveCSS('cursor','pointer');
    await world.click({position});
  }
  await expect(page.locator('#board-canvas')).toBeVisible();
  await expect(page.locator('#work')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#board-dialog')).toBeHidden();
  await page.keyboard.press('e');
  await expect(page.locator('#pane-scrum')).toBeVisible();
});
test('arrastrar el escenario mueve y se detiene al soltar',async({page})=>{
  await page.goto('/');await expect(page.locator('#world')).toHaveAttribute('data-ready','true');await enterOffice(page);
  const start=await x(page);
  const camera=Number(await page.locator('#world').getAttribute('data-camera-x'));
  await dragScene(page,{x:1,y:0},250);
  expect(await x(page)).toBeGreaterThan(start);
  if(camera>0)expect(Number(await page.locator('#world').getAttribute('data-camera-x'))).toBeGreaterThan(camera);
  await page.waitForTimeout(150);const stopped=await x(page);
  await page.waitForTimeout(150);expect(await x(page)).toBe(stopped);
});
test('el avatar se dibuja encima de la pared del fondo al acercarse',async({page})=>{
  const pixel=()=>sceneSignature(page,{x:960,y:230,width:1,height:1});
  await page.goto('/?debug=colliders&x=960&y=600');
  await expect(page.locator('#world')).toHaveAttribute('data-ready','true');
  await enterOffice(page);
  const wallAlone=await pixel();
  await page.goto('/?debug=colliders&x=960&y=288');
  await expect(page.locator('#world')).toHaveAttribute('data-ready','true');
  await enterOffice(page);
  expect(await pixel()).not.toEqual(wallAlone);
});
test('el escritorio separado permanece opaco delante del avatar',async({page})=>{
  const pixel=()=>sceneSignature(page,{x:705,y:392,width:1,height:1});
  await page.goto('/?debug=colliders&x=705&y=606');
  await expect(page.locator('#world')).toHaveAttribute('data-ready','true');
  await enterOffice(page);
  const deskAlone=await pixel();
  await page.goto('/?debug=colliders&x=705&y=426');
  await expect(page.locator('#world')).toHaveAttribute('data-ready','true');
  await enterOffice(page);
  expect(await pixel()).toEqual(deskAlone);
});
test('el tren se desplaza dentro de las ventanas',async({page})=>{
  expect(map.scenes[0]!.train.assetId).toBe('train');
  await page.goto('/?debug=colliders&x=1692&y=352');await expect(page.locator('#world')).toHaveAttribute('data-ready','true');await enterOffice(page);
  const sample=()=>sceneSignature(page,{x:1492,y:124,width:122,height:40});
  const first=await sample();await expect.poll(sample,{timeout:5000}).not.toBe(first);
});

test('la elección de avatar se refleja en la escena, el perfil y la sesión',async({page})=>{
  await page.goto('/');
  const world=page.locator('#world');
  await expect(world).toHaveAttribute('data-ready','true');
  await page.locator('#welcome-view [data-avatar="iris"]').click();
  await enterOffice(page);
  await expect(world).toHaveAttribute('data-avatar','iris');
  const sample=()=>sceneSignature(page,{x:930,y:530,width:60,height:110});
  const before=await sample();
  await page.locator('#open-settings').click();
  await expect(page.locator('#panel-profile [data-avatar="iris"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#panel-profile [data-avatar="milo"]').click();
  await page.locator('#done-settings').click();
  await expect.poll(sample).not.toBe(before);
  await hold(page,'a',150);
  await page.keyboard.press('r');
  await expect(world).toHaveAttribute('data-x','960');
  await expect.poll(sample).not.toBe(before);
  await page.reload();
  await expect(page.locator('#welcome-view [data-avatar="milo"]')).toHaveAttribute('aria-pressed','true');
  await enterOffice(page);
  await expect(world).toHaveAttribute('data-avatar','milo');
});

test('crea y conserva un avatar por piezas sin cambiar el contacto con el escritorio',async({page},info)=>{
  await page.goto('/?debug=colliders&x=720&y=365');
  const world=page.locator('#world');
  await expect(world).toHaveAttribute('data-ready','true');
  const editor=page.locator('#avatar-editor');
  const edit=async(container:string)=>page.locator(container+' .edit-avatar').click();
  const section=async(name:string)=>editor.getByRole('button',{name,exact:true}).click();
  const choose=async(part:string,value:string)=>editor.locator('[data-part="'+part+'"][data-style="'+value+'"]').click();
  await edit('#welcome-view');
  await choose('hair','bob');
  await editor.locator('[data-dye="hairColor"]').fill('#8246a8');
  await section('Cara');
  await choose('eyes','almond');
  await choose('mouth','smile');
  await section('Ropa');
  await choose('top','stripe');
  await editor.getByLabel('Parte de abajo',{exact:true}).selectOption('jeans');
  await section('Accesorios');
  await choose('glasses','round');
  await choose('ears','phones');
  await editor.locator('#turn-right').click();
  await expect(editor.locator('#editor-sprite')).toHaveAttribute('data-direction','right');
  await section('Caminar');
  await expect(editor.locator('#walk-preview')).toHaveAttribute('aria-pressed','true');
  await section('Guardar avatar');
  await expect(editor).toBeHidden();
  await enterOffice(page);
  await expect(world).toHaveAttribute('data-avatar','custom');
  if(info.project.name==='mobile')await dragScene(page,{x:0,y:1},850);
  else await hold(page,'s',850);
  await expect(world).toHaveAttribute('data-y','428');
  const sample=()=>sceneSignature(page,{x:682,y:305,width:72,height:70});
  const look=await sample();
  await page.locator('#open-settings').click();
  await edit('#panel-profile');
  await choose('hair','curls');
  await page.keyboard.press('Escape');
  await expect(editor).toBeHidden();
  await expect(page.locator('#office-menu')).toBeVisible();
  await page.locator('#done-settings').click();
  await expect.poll(sample).toBe(look);
  await expect(world).toHaveAttribute('data-y','428');
  await page.reload();
  const saved=page.locator('#welcome-view [data-avatar="custom"]');
  await expect(saved).toHaveAttribute('aria-pressed','true');
  await page.locator('#welcome-view [data-avatar="bruno"]').click();
  await saved.click();
  await edit('#welcome-view');
  await expect(editor.locator('[data-style="bob"]')).toHaveAttribute('aria-pressed','true');
  await expect(editor.locator('[data-dye="hairColor"]')).toHaveValue('#8246a8');
  await section('Accesorios');
  await expect(editor.locator('[data-style="round"]')).toHaveAttribute('aria-pressed','true');
  await expect(editor.locator('[data-style="phones"]')).toHaveAttribute('aria-pressed','true');
});
