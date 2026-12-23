import { test, expect, type Page } from '@playwright/test';
import { enterOffice } from './scene-controls';

async function join(page:Page,url:string,name:string){
  await page.goto(url);
  await page.locator('#entry-name').fill(name);
  await page.locator('#create-room').click();
  await expect(page.locator('#work-state')).toHaveText('En línea');
}

test('ambos ven los trazos simultáneos antes de soltar y conservan el mismo dibujo',async({page,browser},info)=>{
  const guest=await browser.newPage();
  try{
    await join(page,'/','Luna');
    await page.click('#copy-invite');
    await join(guest,await page.locator('#invite-url').inputValue(),'Paz');
    const start=async(actor:Page,y:number,color:string,tool:string)=>{
      await actor.click('#room-board');
      await actor.click(`[data-drawing-tool="${tool}"]`);
      await actor.getByRole('button',{name:color,exact:true}).click();
      const bounds=(await actor.locator('#board-canvas').boundingBox())!;
      await actor.mouse.move(bounds.x+bounds.width*.15,bounds.y+bounds.height*y);
      await actor.mouse.down();
      await actor.mouse.move(bounds.x+bounds.width*.85,bounds.y+bounds.height*y,{steps:4});
    };
    const colors=(actor:Page)=>actor.locator('#board-canvas').evaluate(node=>{
      const ctx=(node as HTMLCanvasElement).getContext('2d')!;
      return [135,405].map(y=>{
        const pixels=ctx.getImageData(480,y-6,1,13).data;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]!>200)return pixels[i]!>pixels[i+2]!?'rojo':'azul';
        return 'vacío';
      });
    });
    await start(page,.25,'Rojo','pen');
    await start(guest,.75,'Azul','line');
    for(const actor of [page,guest]){
      await expect.poll(()=>colors(actor)).toEqual(['rojo','azul']);
      await expect(actor.locator('#board-undo')).toBeDisabled();
      await expect(actor.locator('#world')).toHaveAttribute('data-board','clean');
    }
    await expect(page.locator('#board-artists')).toHaveText('Paz dibuja');
    await expect(guest.locator('#board-artists')).toHaveText('Luna dibuja');
    await page.screenshot({path:`test-results/concurrent-board-${info.project.name}.png`,scale:'css'});
    await page.mouse.up();
    await expect(guest.locator('#board-artists')).toHaveText('Pizarrón compartido');
    await expect.poll(()=>colors(guest)).toEqual(['rojo','azul']);
    await guest.mouse.up();
    await expect(guest.locator('#board-undo')).toBeEnabled();
    await expect(page.locator('#board-undo')).toBeDisabled();
    for(const actor of [page,guest])await expect.poll(()=>colors(actor)).toEqual(['rojo','azul']);
    await guest.click('#board-undo');
    for(const actor of [page,guest])await expect.poll(()=>colors(actor)).toEqual(['rojo','vacío']);
  }finally{await guest.close();}
});

test('dos participantes comparten presencia, chat, tablero, documentos y pizarrón',async({page,browser})=>{
  const guest=await browser.newPage();
  try{
    await join(page,'/','Luna');
    await page.locator('#copy-invite').click();
    const link=await page.locator('#invite-url').inputValue();
    expect(link).toMatch(/#sala=[\w-]{24}$/);
    await join(guest,link,'Paz');
    await expect(page.locator('#world')).toHaveAttribute('data-peers','1');
    await expect(page.locator('#members')).toContainText('Paz');
    await guest.fill('#chat-input','<b>Hola</b>');
    await guest.press('#chat-input','Enter');
    await expect(page.locator('#messages')).toContainText('<b>Hola</b>');
    await expect(page.locator('#messages b')).toHaveCount(0);
    await page.click('[data-pane=tasks]');
    await page.fill('#task-input','Revisar mapa');
    await page.press('#task-input','Enter');
    await guest.click('[data-pane=tasks]');
    await guest.getByRole('button',{name:'Tomar'}).click();
    await expect(page.locator('#tasks')).toContainText('En curso · Paz');
    await guest.getByRole('button',{name:'Terminar'}).click();
    await expect(page.locator('#task-total')).toHaveText('1 de 1 listas');
    await guest.click('[data-pane=files]');
    await guest.fill('#file-name','Presupuesto');
    await guest.fill('#file-url','https://docs.google.com/spreadsheets/d/ABC123abcDEF/edit?usp=sharing');
    await guest.press('#file-url','Enter');
    await page.click('[data-pane=files]');
    await expect(page.locator('#resources a')).toHaveAttribute('href','https://docs.google.com/spreadsheets/d/ABC123abcDEF/edit');
    await page.click('[data-pane=chat]');
    await page.click('#room-board');
    await guest.click('[data-pane=chat]');
    await guest.click('#room-board');
    await page.locator('#board-canvas').click();
    await expect(guest.locator('#board-canvas')).toHaveAttribute('data-dirty','true');
    await expect(guest.locator('#board-undo')).toBeDisabled();
    await page.click('#board-undo');
    await expect(guest.locator('#board-canvas')).toHaveAttribute('data-dirty','false');
    await page.click('#board-redo');
    await expect(guest.locator('#board-canvas')).toHaveAttribute('data-dirty','true');
    await guest.click('#board-close');
    await guest.click('#work-open');
    await guest.click('#exit-room');
    await expect(guest.locator('#world')).toHaveAttribute('data-board','clean');
    await expect(page.locator('#world')).toHaveAttribute('data-peers','0');
    await page.click('#board-close');
    await page.click('#work-open');
    await page.click('#exit-room');
    await page.click('#room-create');
    await expect(page.locator('#work-state')).toHaveText('En línea');
    await expect(page.locator('#messages')).not.toContainText('Hola');
    await expect(page.locator('#world')).toHaveAttribute('data-board','clean');
    expect(await page.locator('#work').evaluate(node=>node.scrollWidth-node.clientWidth)).toBe(0);
  }finally{await guest.close();}
});

test('computadoras, destinos HTTPS, importación de GitHub y alternativa ante el límite público',async({page})=>{
  await page.goto('/?debug=colliders&x=636&y=564');
  await enterOffice(page);
  await expect(page.locator('#desk-prompt')).toBeVisible();
  await page.keyboard.press('e');
  await expect(page.locator('#work-context')).toHaveText('ESCRITORIO 1');
  for(const service of ['document','spreadsheets','presentation']){
    const link=page.locator('a[href="https://docs.google.com/'+service+'/create"]');
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
    await expect(link).toHaveAttribute('target','_blank');
  }
  await page.click('[data-pane=chat]');
  await page.click('#room-create');
  await expect(page.locator('#work-state')).toHaveText('En línea');
  let count=0;
  await page.route('https://api.github.com/repos/demo/proyecto/issues?*',route=>route.fulfill({
    status:count++===0?200:403,headers:{'access-control-allow-origin':'*'},
    json:[{number:37,title:'Ajustar la puerta'},{number:42,title:'Sumar pruebas',pull_request:{}}]
  }));
  const lookup=async(value:string)=>{
    await page.fill('#repo-input',value);
    await page.press('#repo-input','Enter');
  };
  await page.click('[data-pane=code]');
  await lookup('demo/proyecto');
  await expect(page.locator('#issues a').last()).toHaveAttribute('href','https://github.com/demo/proyecto/pull/42');
  await page.locator('#issues button').first().click();
  await expect(page.locator('#tasks')).toContainText('#37 Ajustar la puerta');
  await page.click('[data-pane=code]');
  await lookup('demo/proyecto');
  await expect(page.locator('#repo-status')).toContainText('limitó');
  await lookup('https://github.com/demo/proyecto/pull/89');
  await page.locator('#issues button').click();
  await expect(page.locator('#tasks a').first()).toHaveAttribute('href','https://github.com/demo/proyecto/pull/89');
  await page.keyboard.press('Escape');
  await expect(page.locator('#work')).not.toBeVisible();
});
