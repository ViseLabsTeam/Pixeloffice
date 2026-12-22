import { expect, test, type Page } from '@playwright/test';
import { enterOffice } from './scene-controls';

async function createStory(page:Page){
  const form=page.locator('#story-form');
  await form.locator('[name=request]').fill('Evitar turnos perdidos');
  await form.locator('[name=role]').fill('paciente');
  await form.locator('[name=goal]').fill('confirmar mi turno');
  await form.locator('[name=benefit]').fill('asegurar mi lugar');
  await form.locator('[name=criteria]').fill('El correo incluye un botón <confirmar>.');
  await form.getByText('Crear historia').click();
  await expect(page.locator('#stories')).toContainText('Como paciente, quiero confirmar mi turno para asegurar mi lugar.');
  await expect(page.locator('#stories confirmar')).toHaveCount(0);
}

test('la computadora sienta al avatar y la mascota se acuesta hasta cerrar el panel',async({page},info)=>{
  await page.goto('/');
  await enterOffice(page);
  const canvas=page.locator('#world');
  // Walk diagonally into the corner between the desk and its chair. A timed
  // horizontal leg can overshoot the entire workstation on a busy runner.
  await page.keyboard.down('a');
  await page.keyboard.down('w');
  await expect(page.locator('#desk-prompt')).toContainText('Escritorio 1');
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  await page.locator('#desk-prompt').click();
  await expect(canvas).toHaveAttribute('data-desk','workstation-1');
  await expect(canvas).toHaveAttribute('data-direction','up');
  await expect(canvas).toHaveAttribute('data-sleeping','true');
  await expect(canvas).toHaveAttribute('data-pet-y','572');
  const visible=await canvas.evaluate(node=>{
    const world=node as HTMLCanvasElement,data=world.dataset;
    const panel=document.getElementById('work')!.getBoundingClientRect();
    const right=(Number(data.petX)+48-Number(data.cameraX))*Number(data.worldScale)*world.clientWidth/world.width;
    const bottom=(Number(data.petY)+8-Number(data.cameraY))*Number(data.worldScale)*world.clientHeight/world.height;
    return right<panel.left||bottom<panel.top;
  });
  expect(visible).toBe(true);
  await page.screenshot({path:'test-results/desk-'+info.project.name+'.png'});
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveAttribute('data-desk','');
  await expect(canvas).toHaveAttribute('data-sleeping','false');
  await page.keyboard.press('t');
  await expect(page.locator('#work')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-desk','');
});

test('la reunión abre Scrum y conserva las historias individuales separadas del equipo',async({page},info)=>{
  await page.goto('/?debug=colliders&x=1440&y=600');
  await enterOffice(page);
  await expect(page.locator('#desk-prompt')).toContainText('Reunión Scrum');
  await page.keyboard.press('e');
  await expect(page.locator('#pane-scrum')).toBeVisible();
  await createStory(page);
  await page.getByRole('button',{name:'Votar 5 puntos'}).click();
  await page.getByRole('button',{name:'Revelar votos'}).click();
  await expect(page.getByLabel('Puntaje acordado')).toHaveValue('5');
  await page.getByText('Pasar a Tareas').click();
  await page.locator('#scrum-tasks').click();
  await expect(page.locator('#tasks')).toContainText('5 puntos');
  await expect(page.locator('#tasks')).toContainText('Evitar turnos perdidos');
  await page.click('[data-pane=chat]');
  await page.click('#room-create');
  await expect(page.locator('#work-state')).toHaveText('En línea');
  await page.click('[data-pane=tasks]');
  await expect(page.locator('#tasks')).not.toContainText('turno');
  await page.click('[data-pane=chat]');
  await page.click('#exit-room');
  await page.click('[data-pane=tasks]');
  await page.getByRole('button',{name:'Terminar'}).click();
  await page.click('[data-pane=scrum]');
  await expect(page.locator('#scrum-tasks')).toContainText('5 de 5 puntos');
  expect(await page.locator('#work-scroll').evaluate(node=>node.scrollWidth-node.clientWidth)).toBe(0);
  await page.screenshot({path:'test-results/scrum-solo-'+info.project.name+'.png'});
});

test('dos personas estiman en secreto, repiten la ronda y pasan la historia al tablero',async({page,browser},info)=>{
  const guest=await browser.newPage();
  try{
    for(const [member,name] of [[page,'Paz'],[guest,'Ana']] as const){
      await member.goto(member===page?'/':page.url());
      await member.fill('#entry-name',name);
      await member.click('#create-room');
      await expect(member.locator('#work-state')).toHaveText('En línea');
      await member.click('[data-pane=scrum]');
    }
    await createStory(page);
    await page.getByRole('button',{name:'Votar 3 puntos'}).click();
    await expect(guest.locator('#stories')).toContainText('1 voto');
    await expect(guest.locator('#stories [aria-pressed=true]')).toHaveCount(0);
    await guest.getByRole('button',{name:'Votar 8 puntos'}).click();
    await expect(page.locator('#stories')).toContainText('2 votos');
    await page.screenshot({path:'test-results/scrum-'+info.project.name+'.png'});
    await page.getByText('Revelar votos').click();
    await expect(guest.locator('.votes')).toHaveText('3 · 8');
    await expect(guest.getByText('Pasar a Tareas')).toBeDisabled();
    await guest.getByText('Otra ronda').click();
    await expect(page.locator('#stories')).toContainText('Ronda 2');
    for(const member of [guest,page])await member.getByRole('button',{name:'Votar 5 puntos'}).click();
    await expect(page.locator('#stories')).toContainText('2 votos');
    await page.getByText('Revelar votos').click();
    await guest.getByText('Pasar a Tareas').click();
    await page.click('#scrum-tasks');
    await expect(page.locator('#tasks')).toContainText('5 puntos');
    await expect(page.locator('#tasks')).toContainText('botón <confirmar>');
    await page.getByText('Tomar',{exact:true}).click();
    await guest.click('[data-pane=tasks]');
    await expect(guest.locator('#tasks')).toContainText('En curso · Paz');
  }finally{await guest.close();}
});
