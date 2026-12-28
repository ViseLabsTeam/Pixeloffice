import { test,expect,type Page } from '@playwright/test';
import { enterOffice,sceneSignature } from './scene-controls';
import { progressKey,coinMs } from '../../apps/web/src/engine/progress';

async function start(page:Page,coins:number){
  await page.goto('/');
  await page.evaluate(({key,usedMs})=>localStorage.setItem(key,JSON.stringify({usedMs})),
    {key:progressKey,usedMs:coins*coinMs});
  await page.goto('/?debug=colliders&x=278&y=604');
  await enterOffice(page);
}
test('gana por tiempo visible en la oficina y pausa al salir',async({page})=>{
  await page.clock.install();
  await page.goto('/');
  await expect(page.locator('#shop-open')).toBeHidden();
  await page.clock.fastForward(60_000);
  await enterOffice(page);
  await page.keyboard.press('b');
  const count=page.locator('#shop-balance');
  await expect(count).toHaveText('0');
  await expect(page.locator('#item-use')).toBeDisabled();
  for(let i=0;i<12;i++)await page.clock.fastForward(25_000);
  await expect(count).toHaveText('1');
  await page.locator('[data-item="coffee-table-modern"]').click();
  await expect(page.locator('#item-use')).toBeEnabled();
  await page.keyboard.press('Escape');
  await page.locator('#open-settings').click();
  await page.locator('#leave-office').click();
  await expect(page.locator('#shop-open')).toBeHidden();
  await page.clock.fastForward(60_000);
  await enterOffice(page);
  await page.locator('#shop-open').click();
  await expect(page.locator('#shop-time')).toHaveText('0 h 5 min');
});

test('combina muebles con el estudio, conserva el saldo y recupera el original',async({page},info)=>{
  await start(page,2);
  const signature=()=>sceneSignature(page,{x:221,y:640,width:90,height:70});
  await expect(page.locator('#world')).toHaveAttribute('data-x','278');
  const before=await signature();
  await page.locator('#shop-open').click();
  const dialog=page.locator('#shop');
  await expect(dialog.locator('[data-item]')).toHaveCount(100);
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.screenshot({path:'test-results/shop-'+info.project.name+'.png',scale:'css'});
  await page.locator('#shop-family').selectOption('cyber');
  await expect(dialog.locator('[data-item]')).toHaveCount(20);
  const use=page.locator('#item-use');
  await use.click();
  await expect(page.locator('#shop-balance')).toHaveText('0');
  await expect(use).toHaveText('Usar');
  await use.click();
  await expect(use).toHaveText('Quitar');
  await page.locator('#shop-close').click();
  await expect.poll(signature).not.toBe(before);
  await page.reload();
  await enterOffice(page);
  await expect(page.locator('#coin-count')).toHaveText('0');
  await expect.poll(signature).not.toBe(before);
  await page.locator('#shop-open').click();
  await page.locator('#shop-owned').click();
  await expect(dialog.locator('[data-item]')).toHaveCount(1);
  await expect(use).toHaveText('Quitar');
  await use.click();
  await expect(use).toHaveText('Usar');
  await page.locator('#shop-close').click();
  await expect.poll(signature).toBe(before);
});

test('desbloquea las opciones de perfil, mascota y música y las conserva',async({page})=>{
  await start(page,14);
  const world=page.locator('#world');
  await expect(page.locator('[data-kind="bunny"]')).toBeHidden();
  await expect(page.locator('#music-rain')).toBeHidden();
  await page.locator('#shop-open').click();
  for(const category of ['skin','clothing','pet','music']){
    await page.locator('[data-category="'+category+'"]').click();
    const use=page.locator('#item-use');
    await use.click();
    await expect(use).toHaveText(category==='music'?'Reproducir':'Usar');
    await use.click();
  }
  await expect(page.locator('#shop-balance')).toHaveText('0');
  await expect(world).toHaveAttribute('data-pet','bunny');
  await expect(world).toHaveAttribute('data-avatar','custom');
  await page.locator('#shop-close').click();
  await page.reload();
  await expect(page.locator('#welcome-view [data-avatar="luna"]')).toHaveAttribute('aria-pressed','true');
  await expect(world).toHaveAttribute('data-pet','bunny');
  await page.locator('#welcome-view .edit-avatar').click();
  await page.locator('#editor-tabs').getByText('Ropa').click();
  await expect(page.locator('[data-style="varsity"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-style="tunic"]')).toHaveCount(0);
  await page.locator('#editor-close').click();
  await enterOffice(page);
  await page.locator('#open-settings').click();
  await page.locator('#tab-music').click();
  await expect(page.locator('#music-rain')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#music-state')).toContainText('Reproduciendo');
});

test('dos pestañas no pueden gastar la misma moneda',async({page,context})=>{
  await start(page,1);
  const next=await context.newPage();
  await next.goto('/');
  await enterOffice(next);
  for(const [tab,family] of [[page,'modern'],[next,'rustic']] as const){
    await tab.locator('#shop-open').click();
    await tab.locator('[data-item="coffee-table-'+family+'"]').click();
  }
  await Promise.all([page,next].map(tab=>tab.locator('#item-use').evaluate(button=>(button as HTMLButtonElement).click())));
  for(const tab of [page,next]){
    await expect(tab.locator('#shop-balance')).toHaveText('0');
    await tab.locator('#shop-owned').click();
    await expect(tab.locator('#shop-items button')).toHaveCount(1);
  }
  expect(await page.locator('#item-name').textContent()).toBe(await next.locator('#item-name').textContent());
});

test('filtra piezas animadas, combina familias y respeta movimiento reducido',async({page})=>{
  await start(page,6);
  await page.locator('#shop-open').click();
  await page.locator('#shop-motion').click();
  await expect(page.locator('[data-motion]')).toHaveCount(25);
  await page.locator('#shop-family').selectOption('medieval');
  await expect(page.locator('[data-item]')).toHaveCount(5);
  await page.locator('[data-item="clock-medieval"]').click();
  await expect(page.locator('#item-name')).toHaveText('Reloj de péndulo');
  const preview=()=>page.locator('#shop-scene').evaluate(el=>(el as HTMLCanvasElement).toDataURL());
  const first=await preview();
  await expect.poll(preview).not.toEqual(first);
  const use=page.locator('#item-use');
  await use.click();
  await expect(use).toHaveText('Usar');
  await use.click();
  await expect(use).toHaveText('Quitar');
  await page.locator('#shop-family').selectOption('');
  await page.locator('#shop-piece').selectOption('aquarium');
  await expect(page.locator('[data-item]')).toHaveCount(5);
  await page.locator('[data-item="aquarium-cyber"]').click();
  await use.click();
  await expect(use).toHaveText('Usar');
  await use.click();
  await expect(use).toHaveText('Quitar');
  await page.locator('#shop-close').click();
  const water=()=>sceneSignature(page,{x:212,y:328,width:124,height:56});
  const fish=await water();
  await expect.poll(water).not.toBe(fish);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await enterOffice(page);
  await expect(page.locator('#coin-count')).toHaveText('0');
  const quiet=await water();
  await page.waitForTimeout(480);
  expect(await water()).toBe(quiet);
  await page.locator('#shop-open').click();
  await page.locator('#shop-owned').click();
  await expect(page.locator('[data-item]')).toHaveCount(2);
  await expect(page.locator('[data-item="aquarium-cyber"]')).toContainText('En uso');
  await expect(page.locator('[data-item="clock-medieval"]')).toContainText('En uso');
});

test('el café sale por intervalos y los relojes responden al tiempo real en la vista previa',async({page})=>{
  // Install the clock before the shop schedules its first preview. Replacing
  // timers later can leave the previous selection painting over the next one.
  const now=Date.UTC(2026,0,1,12,0,1);
  await page.clock.setFixedTime(now);
  await start(page,0);
  await page.locator('#shop-open').click();
  const scene=page.locator('#shop-scene');
  const snapshot=()=>scene.evaluate(node=>(node as HTMLCanvasElement).toDataURL());
  for(const [piece,offset] of [['coffee-modern',6000],['clock-rustic',4000],['clock-future',60000],
    ['lava-cyber',1800],['fan-modern',220]] as const){
    // Use the same wall time for the first frame on every device.
    await page.clock.setFixedTime(now);
    const item=page.locator('[data-item="'+piece+'"]');
    await item.click();
    await expect(item).toHaveAttribute('aria-pressed','true');
    const initial=await snapshot();
    await page.clock.setFixedTime(now+offset);
    await expect.poll(async()=>await snapshot()!==initial,{message:piece+' debe cambiar de cuadro'}).toBe(true);
  }
});
