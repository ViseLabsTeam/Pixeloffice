import { expect, test } from '@playwright/test';
import { enterOffice } from './scene-controls';

const track='/assets/music/cafe-junto-al-tren.mp3';

test('la música cozy arranca con el ingreso y comparte controles con las demás pistas',async({page},info)=>{
  let requested=false;
  page.on('request',request=>{if(request.url().endsWith(track))requested=true;});
  await page.goto('/');
  await page.locator('#enter-office').click();
  await expect(page.locator('#entry-error')).not.toBeEmpty();
  expect(requested).toBe(false);
  await enterOffice(page);
  await page.locator('#open-settings').click();
  await page.locator('#tab-music').click();
  const title=page.locator('#music-title'),state=page.locator('#music-state'),play=page.locator('#music-play');
  await expect(title).toHaveText('Café junto al tren');
  await expect(state).toHaveText('Café cozy · Reproduciendo');
  expect(requested).toBe(true);
  await expect(page.locator('#music-loop')).toBeChecked();
  await expect(page.locator('#music-volume')).toHaveValue('35');
  await page.screenshot({path:`test-results/music-${info.project.name}.png`});
  await play.click();
  await expect(state).toContainText('En pausa');
  await page.locator('#music-loop').uncheck();
  await play.click();
  await expect(state).toContainText('Reproduciendo');
  await page.locator('#music-ambient').click();
  await expect(state).toHaveText('Ambiente 8 bit · En pausa');
  await play.click();
  await expect(state).toContainText('Reproduciendo');
  await page.locator('#music-file').setInputFiles('apps/web/public'+track);
  await expect(title).toHaveText('cafe-junto-al-tren.mp3');
  await play.click();
  await expect(state).toHaveText('Archivo local · Reproduciendo');
  await page.locator('#music-cozy').click();
  await play.click();
  await expect(state).toHaveText('Café cozy · Reproduciendo');
  await page.locator('#tab-profile').click();
  await page.locator('#leave-office').click();
  await expect(state).toContainText('En pausa');
});

test('la preferencia de entrar en silencio se conserva al recargar',async({page})=>{
  await page.goto('/');
  await page.locator('#welcome-settings').click();
  await page.locator('#tab-music').click();
  await page.locator('#music-on-entry').uncheck();
  await page.reload();
  await enterOffice(page);
  await page.locator('#open-settings').click();
  await page.locator('#tab-music').click();
  await expect(page.locator('#music-on-entry')).not.toBeChecked();
  await expect(page.locator('#music-state')).toContainText('En pausa');
  await page.locator('#music-play').click();
  await expect(page.locator('#music-state')).toContainText('Reproduciendo');
  await page.locator('#music-stop').click();
  await expect(page.locator('#music-state')).toContainText('En pausa');
});

test('si falla la pista cozy se puede seguir jugando y reintentar',async({page})=>{
  await page.route('**'+track,route=>route.abort());
  await page.goto('/');
  await enterOffice(page);
  await page.locator('#open-settings').click();
  await page.locator('#tab-music').click();
  await expect(page.locator('#music-error')).toContainText('No se pudo cargar la música');
  await page.unroute('**'+track);
  await page.locator('#music-play').click();
  await expect(page.locator('#music-state')).toContainText('Reproduciendo');
  await expect(page.locator('#music-error')).toBeEmpty();
});
