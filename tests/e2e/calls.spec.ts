import { test, expect, type Page } from '@playwright/test';

// Synthetic sources only. The WebSockets, RTCPeerConnections, codecs, audio
// analyser, decoded pixels and all application controls are real.
async function enter(page:Page,url:string,name:string){
  await page.addInitScript(()=>{
    function source(color:string){
      const canvas=document.createElement('canvas');
      canvas.width=320;canvas.height=180;
      const ctx=canvas.getContext('2d')!;
      const timer=setInterval(()=>{
        ctx.fillStyle=color;ctx.fillRect(0,0,320,180);
        ctx.fillStyle='white';ctx.fillRect(Date.now()%300,0,4,8);
      },80);
      const stream=canvas.captureStream(12);
      const track=stream.getVideoTracks()[0]!;
      const stop=track.stop.bind(track);
      track.stop=()=>{clearInterval(timer);stop();};
      return stream;
    }
    navigator.mediaDevices.getUserMedia=async constraints=>{
      if(constraints?.video)return source('#009aef');
      const audio=new AudioContext(),signal=audio.createOscillator(),dest=audio.createMediaStreamDestination();
      signal.connect(dest);signal.start();
      const mic=dest.stream.getAudioTracks()[0]!,stop=mic.stop.bind(mic);
      mic.stop=()=>{signal.stop();void audio.close();stop();};
      return dest.stream;
    };
    navigator.mediaDevices.getDisplayMedia=async()=>source('#f23420');
  });
  await page.goto(url);
  await page.fill('#entry-name',name);
  await page.click('#create-room');
  await expect(page.locator('#work-state')).toHaveText('En línea');
}

async function pixel(page:Page,selector:string){
  return page.locator(selector).evaluate(node=>{
    const video=node as HTMLVideoElement;
    if(!video.videoWidth)return 'vacío';
    const ctx=document.createElement('canvas').getContext('2d')!;
    ctx.drawImage(video,0,0,1,1);
    const [r,,b]=ctx.getImageData(0,0,1,1).data;
    return r!>160?'rojo':b!>160?'azul':'vacío';
  });
}

test('voz y cámara por proximidad, pantalla independiente y cierre desde ambos extremos',async({page,browser},info)=>{
  const guest=await browser.newPage({viewport:page.viewportSize()});
  const errors:string[]=[];
  for(const actor of [page,guest])actor.on('pageerror',e=>errors.push(e.message));
  try{
    await enter(page,'/','Luna');
    await page.click('#copy-invite');
    await enter(guest,await page.inputValue('#invite-url'),'Paz');
    for(const actor of [page,guest]){
      await actor.click('#call-toggle');
      await expect(actor.locator('#call-mic')).toHaveAttribute('aria-pressed','false');
      await expect(actor.locator('#call-camera')).toHaveAttribute('aria-pressed','false');
    }
    await page.click('#call-camera');
    await page.click('#call-mic');
    await expect(guest.locator('#call-peers')).toContainText('Hablando',{timeout:15000});
    await expect.poll(()=>pixel(guest,'#call-peers video')).toBe('azul');
    await guest.click('#call-camera');
    await expect.poll(()=>pixel(page,'#call-peers video')).toBe('azul');
    await page.click('#call-mic');
    await expect(guest.locator('#call-peers')).toContainText('En cámara');
    await guest.screenshot({path:'test-results/llamada-'+info.project.name+'.png',scale:'css'});
    await page.click('#room-board');
    await page.click('#board-tab-screen');
    await page.click('#screen-toggle');
    await expect(page.locator('#screen-toggle')).toHaveText('Elegir pantalla');
    await page.click('#screen-toggle');
    await guest.click('#see-screen');
    await expect.poll(()=>pixel(guest,'#screen-preview'),{timeout:15000}).toBe('rojo');
    await expect.poll(()=>pixel(guest,'#call-peers video')).toBe('azul');
    await guest.click('#screen-size');
    await expect(guest.locator('#screen-size')).toHaveText('Reducir');
    await guest.screenshot({path:'test-results/pantalla-'+info.project.name+'.png',scale:'css'});
    await guest.keyboard.press('Escape');
    await expect(guest.locator('#screen-size')).toHaveText('Ampliar');
    await guest.click('#board-close');
    await expect(page.locator('#screen-toggle')).toHaveText('Dejar de presentar');
    await guest.click('#see-screen');
    await expect.poll(()=>pixel(guest,'#screen-preview'),{timeout:15000}).toBe('rojo');
    await page.click('#board-close');
    await expect(guest.locator('#screen-toggle')).toHaveText('Reservar turno');
    await expect(guest.locator('#screen-preview')).toBeHidden();
    await guest.evaluate(()=>{
      navigator.mediaDevices.getDisplayMedia=async()=>{throw new DOMException('Cancelado','NotAllowedError');};
    });
    await guest.click('#screen-toggle');
    await expect(guest.locator('#screen-toggle')).toHaveText('Elegir pantalla');
    await guest.click('#screen-toggle');
    await expect(guest.locator('#screen-toggle')).toHaveText('Reservar turno');
    await expect(guest.locator('#screen-status')).toContainText('canceló');
    await guest.click('#board-close');
    await page.click('#call-toggle');
    await expect(guest.locator('#call-peers article')).toHaveCount(0);
    await expect(page.locator('#camera-toggle')).toHaveAttribute('aria-pressed','false');
    await guest.click('#work-open');
    await guest.click('#exit-room');
    await expect(guest.locator('#camera-toggle')).toHaveAttribute('aria-pressed','false');
    expect(errors).toEqual([]);
  }finally{await guest.close();}
});
