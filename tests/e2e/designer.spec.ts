import { test,expect,type Page } from '@playwright/test';
import { enterOffice } from './scene-controls';
import { designKey } from '../../apps/web/src/engine/designs';
import { coinMs, progressKey } from '../../apps/web/src/engine/progress';

async function dragPlan(page:Page){
  const box=(await page.locator('#design-plan').boundingBox())!;
  const point=(x:number,y:number)=>({x:box.x+box.width*x/480,y:box.y+box.height*y/270,id:1});
  const from=point(240,146),to=point(96,178);
  if(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches)){
    const client=await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await client.detach();
  }else{
    await page.mouse.move(from.x,from.y);await page.mouse.down();
    await page.mouse.move(to.x,to.y,{steps:4});await page.mouse.up();
  }
}
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),designKey);

test('crea desde cero, arrastra una compra, duplica y conserva la oficina al cambiar de plano',async({page})=>{
  await page.goto('/');
  await page.evaluate(({key,usedMs})=>localStorage.setItem(key,JSON.stringify({
    usedMs,owned:['sofa-modern','floor-cyber','walls-medieval','lava-rustic']
  })),{key:progressKey,usedMs:10*coinMs});
  await page.reload();
  await enterOffice(page);
  await page.click('#design-open');
  await expect(page.locator('#design-count')).toHaveText('0 / 80');
  await expect(page.locator('[data-part="sofa-rustic"]')).toHaveCount(0);
  await page.fill('#office-name','Mi taller');
  await page.click('[data-part="floor-cyber"]');
  await page.click('[data-part="walls-medieval"]');
  await page.click('[data-part="sofa-modern"]');
  await dragPlan(page);
  await page.click('#design-copy');
  await expect(page.locator('#design-count')).toHaveText('2 / 80');
  await page.click('#design-remove');
  await page.click('#design-undo');
  await expect(page.locator('#design-count')).toHaveText('2 / 80');
  await page.click('#design-redo');
  await page.click('#design-save');
  await expect(page.locator('#world')).toHaveAttribute('data-scene','custom');
  const design=(await saved(page)).designs[0];
  expect(design).toMatchObject({name:'Mi taller',plan:{floor:'cyber',walls:'medieval',items:[{piece:'sofa',family:'modern'}]}});
  expect(Math.abs(design.plan.items[0].x-55)).toBeLessThan(3);
  expect(Math.abs(design.plan.items[0].y-157)).toBeLessThan(3);
  await page.reload();await enterOffice(page);
  await expect(page.locator('#world')).toHaveAttribute('data-scene','custom');
  await page.click('#shop-open');
  await page.click('[data-item="lava-rustic"]');
  await expect(page.locator('#item-use')).toHaveText('Colocar');
  await page.click('#item-use');
  await expect(page.locator('#design-count')).toHaveText('2 / 80');
  await page.click('#design-save');
  await expect(page.locator('#coin-count')).toHaveText('0');
  await page.click('#design-open');
  await page.selectOption('#design-slot','1');
  await page.selectOption('#design-template','lounge');
  await page.click('#design-save');
  expect((await saved(page)).active).toBe(1);
  await page.click('#design-open');
  await page.click('#design-original');
  await expect(page.locator('#world')).toHaveAttribute('data-scene','office');
  await page.keyboard.press('o');
  await expect(page.locator('#office-name')).toHaveValue('Mi taller');
  await expect(page.locator('#design-count')).toHaveText('2 / 80');
});

test('protege la entrada y comparte el plano con invitados sin reemplazar su estudio',async({page,browser})=>{
  await page.goto('/');await enterOffice(page);
  await page.click('#design-open');
  await page.click('[data-part="desk"]');
  const canvas=page.locator('#design-plan');
  const bounds=(await canvas.boundingBox())!;
  await canvas.click({position:{x:bounds.width/2,y:bounds.height*245/270}});
  await expect(page.locator('#design-save')).toBeDisabled();
  await page.click('#design-undo');
  await expect(page.locator('#design-save')).toBeEnabled();
  await page.click('#design-save');
  await page.click('#work-open');
  await page.click('#room-create');
  await expect(page.locator('#work-state')).toHaveText('En línea');
  await page.click('#copy-invite');
  const guest=await browser.newPage();
  try{
    await guest.goto(await page.locator('#invite-url').inputValue());
    await guest.fill('#entry-name','Luz');
    await guest.click('#create-room');
    await expect(guest.locator('#work-state')).toHaveText('En línea');
    await expect(guest.locator('#world')).toHaveAttribute('data-scene','custom');
    expect(await saved(guest)).toBeNull();
    await guest.click('#exit-room');
    await expect(guest.locator('#world')).toHaveAttribute('data-scene','office');
  }finally{await guest.close();}
});
