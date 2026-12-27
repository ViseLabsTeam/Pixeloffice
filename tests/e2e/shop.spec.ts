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
  await expect(dialog.locator('[data-item]')).toHaveCount(10);
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.screenshot({path:'test-results/shop-'+info.project.name+'.png',scale:'css'});
  await page.locator('#shop-family').selectOption('cyber');
  await expect(dialog.locator('[data-item]')).toHaveCount(2);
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
