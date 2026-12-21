import { expect, test } from '@playwright/test';
import { enterOffice } from './scene-controls';

test('guarda varias apariencias, mantiene originales y recuerda la mascota en otra pestaña',async({page,context})=>{
  await page.goto('/');
  const editor=page.locator('#avatar-editor');
  await page.locator('#welcome-view .edit-avatar').click();
  await editor.locator('#design-name').fill('Nico');
  await editor.locator('[data-style="curls"]').click();
  await editor.locator('#editor-save').click();
  await page.locator('#welcome-view .edit-avatar').click();
  await editor.locator('#design-name').fill('Sol');
  await editor.locator('[data-style="bob"]').click();
  await editor.locator('#editor-copy').click();
  await page.locator('#welcome-view .edit-pet').click();
  await page.locator('[data-kind="dog"]').click();
  await page.locator('#pet-name').fill('Tilo');
  await page.locator('#pet-save').click();
  const next=await context.newPage();
  await page.close();
  await next.goto('/');
  const picker=next.locator('#welcome-view .avatar-picker');
  await expect(picker.locator('button')).toHaveCount(6);
  await expect(picker.locator('[aria-pressed="true"]')).toHaveText('Sol');
  await expect(next.locator('#world')).toHaveAttribute('data-pet','dog');
  await picker.getByText('Nico').click();
  await next.locator('#welcome-view .edit-avatar').click();
  await expect(next.locator('[data-style="curls"]')).toHaveAttribute('aria-pressed','true');
  next.once('dialog',dialog=>dialog.accept());
  await next.locator('#editor-remove').click();
  await expect(picker.locator('button')).toHaveCount(5);
  await next.reload();
  await expect(picker.getByText('Sol')).toBeVisible();
  await expect(picker.getByText('Nico')).toHaveCount(0);
  await next.locator('#welcome-view .edit-pet').click();
  await expect(next.locator('#pet-name')).toHaveValue('Tilo');
});

test('la mascota sigue, responde al toque y a P y puede desactivarse',async({page},info)=>{
  await page.goto('/');
  await enterOffice(page);
  const canvas=page.locator('#world');
  await expect(canvas).toHaveAttribute('data-pet','cat');
  const x=Number(await canvas.getAttribute('data-pet-x'));
  await page.keyboard.down('a');
  await expect.poll(async()=>Number(await canvas.getAttribute('data-pet-x'))).toBeLessThan(x-40);
  await page.keyboard.up('a');
  const point=await canvas.evaluate(node=>{
    const canvas=node as HTMLCanvasElement, data=canvas.dataset, box=canvas.getBoundingClientRect();
    return {x:(Number(data.petX)-Number(data.cameraX))*Number(data.worldScale)*box.width/canvas.width,
      y:(Number(data.petY)-36-Number(data.cameraY))*Number(data.worldScale)*box.height/canvas.height};
  });
  if(info.project.name==='mobile')await canvas.tap({position:point});
  else await canvas.click({position:point});
  await expect(page.locator('#pet-dialog')).toBeVisible();
  for(const kind of ['pet','play','feed']){
    await page.locator('[data-action="'+kind+'"]').click();
    await expect(canvas).toHaveAttribute('data-pet-action',kind);
    await page.keyboard.press('p');
  }
  await page.locator('[data-kind="none"]').click();
  await page.locator('#pet-save').click();
  await expect(canvas).toHaveAttribute('data-pet','none');
  await page.reload();
  await expect(canvas).toHaveAttribute('data-pet','none');
});
