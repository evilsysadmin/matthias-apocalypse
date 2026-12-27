import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';
import {project} from '../apocalypse/iso-layout.js';

const url=process.env.APOCALYPSE_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),
});
try {
  for(const [name,options] of [
    ['desktop',{viewport:{width:1280,height:800}}],
    ['mobile',devices['Pixel 7']],
  ]){
    const context=await browser.newContext(options);
    try {
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(String(error)));
      await page.goto(url);
      const click=label=>page.getByRole('button',{name:label,exact:true}).click();
      const host=page.locator('#iso-host');
      const waitIso=async()=>{await page.waitForFunction(()=>document.querySelector('#iso-host').dataset.status==='ready');await host.locator('canvas').waitFor({state:'visible'});
        await page.waitForFunction(()=>{
          const c=document.querySelector('#iso-host canvas'),ctx=c?.getContext('2d');
          if(!ctx||c.width<200||c.height<200)return false;
          const {data}=ctx.getImageData(0,0,c.width,c.height);let distinct=0;
          for(let i=0;i<data.length;i+=400){if(data[i]>70&&data[i+1]>45)distinct++;}
          return distinct>20;
        });
      };
      const useGrid=async()=>{await page.waitForFunction(()=>['ready','error'].includes(document.querySelector('#iso-host').dataset.status));if(!await page.locator('#map').isVisible())await click('Tablero táctico');};
      const useIso=async()=>{if(!await host.isVisible())await click('Vista isométrica');await waitIso();};
      const move=async(x,y)=>{await useGrid();await page.locator(`#map button[aria-label$=" ${x+1},${y+1}"]`).click();};
      const canvasTile=async(x,y,lift=0)=>{
        await useIso();
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const {zoom,cx,cy,width,height,rows}=JSON.parse(await host.getAttribute('data-camera'));
        const p=project(x,y,rows),rect=await host.locator('canvas').boundingBox();
        const position={x:((p.x-cx)*zoom+width/2)*rect.width/width,y:((p.y-lift-cy)*zoom+height/2)*rect.height/height};
        if(name==='mobile')await host.locator('canvas').tap({position});else await host.locator('canvas').click({position});
      };
      const status=()=>page.locator('#message').textContent();
      const stats=()=>page.locator('#stats').textContent();
      assert.match(await page.locator('#chapter').textContent(),/Capítulo I/);
      assert.equal(await page.locator('#map button').count(),96);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
      await waitIso();
      assert.equal(await host.getAttribute('data-environment'),'atlas');
      const shelterBuilds=await host.getAttribute('data-environment-builds');
      assert.equal(await page.locator('#map').isVisible(),false);
      await click('Acercar a Matthias');
      assert.equal(await page.locator('#camera-toggle').getAttribute('aria-pressed'),'true');
      await click('Vista general');
      await canvasTile(3,1);
      assert.equal(await host.getAttribute('data-player'),'3,1');
      assert.equal(await host.getAttribute('data-environment-builds'),shelterBuilds);
      if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/shelter-'+name+'.png',fullPage:true});
      await click('Registrar suministros');
      await move(3,3);
      await click('Reparar generador');
      assert.match(await status(),/compuerta se abre/);
      await page.reload();
      assert.match(await stats(),/Repuestos 1/);
      await move(9,6);
      await click('Salir al yermo');
      await click('Continuar al yermo');
      assert.match(await page.locator('#chapter').textContent(),/Capítulo II/);
      await move(5,3);
      assert.match(await stats(),/PA 6/);
      await useIso();
      assert.equal(await host.getAttribute('data-region'),'field');
      assert.equal(await host.getAttribute('data-environment'),'atlas');
      assert.equal(await host.getAttribute('data-environment-builds'),'2');
      if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/field-'+name+'.png',fullPage:true});
      await move(7,3);
      await click('Atacar · 2 PA');
      await click('Atacar · 2 PA');
      await click('Terminar turno');
      await click('Atacar · 2 PA');
      assert.match(await status(),/criatura cae/);
      await move(10,6);
      await click('Llegar a Colonia 17');
      assert.match(await status(),/Fin del segundo capítulo/);
      await page.reload();
      assert.match(await status(),/Fin del segundo capítulo/);
      await click('Entrar en Colonia 17');
      assert.match(await page.locator('#chapter').textContent(),/Capítulo III/);
      assert.equal(await page.locator('#map button').count(),120);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
      await useIso();
      assert.equal(await host.getAttribute('data-region'),'colony');
      assert.equal(await host.getAttribute('data-environment'),'atlas');
      if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/colony-before-'+name+'.png',fullPage:true});
      await canvasTile(1,8,35);
      assert.equal(await page.locator('#dialogue-name').textContent(),'Vega');
      await click('¿Qué pasa con el agua?');
      assert.match(await page.locator('#dialogue-text').textContent(),/Iria lleva/);
      await click('Terminar conversación');
      await click('Beber');
      await move(2,1);
      await click('Hablar con Iria');
      await click('Buscaré ese regulador.');
      assert.match(await page.locator('#journal-status').textContent(),/En curso/);
      assert.equal(await page.getByRole('button',{name:/Improvisemos un puente/}).isDisabled(),true);
      await click('Terminar conversación');
      await move(8,3);
      await click('Registrar taller');
      assert.match(await page.locator('#journal-text').textContent(),/regulador funciona/);
      if(name==='desktop'){
        await move(2,1);
        await click('Hablar con Iria');
        await useIso();
        if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/colony-desktop.png',fullPage:true});
        await click('Instala el regulador. El agua es para todos.');
        assert.match(await page.locator('#journal-title').textContent(),/Agua para todos/);
        assert.match(await stats(),/Fichas 25/);
      }else{
        await move(2,6);
        await click('Hablar con Bruno');
        await useIso();
        if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/colony-mobile.png',fullPage:true});
        await click('Vender regulador por 40 fichas.');
        assert.match(await page.locator('#journal-title').textContent(),/El precio del agua/);
        await click('Comprar agua · 3 fichas');
        assert.match(await stats(),/Fichas 37/);
      }
      const result=await page.locator('#journal-title').textContent();
      await page.reload();
      await waitIso();
      assert.equal(await host.getAttribute('data-region'),'colony');
      assert.equal(await page.locator('#journal-title').textContent(),result);
      assert.match(await page.locator('#journal-status').textContent(),/Resuelta/);
      assert.deepEqual(errors,[]);
      console.log(`Apocalypse browser smoke OK (${name})`);
    } finally {await context.close();}
  }
  // A missing cosmetic atlas must not stop isometric exploration.
  const fallback=await browser.newContext();
  try{
    const page=await fallback.newPage();
    let blocked=0;
    await page.route('**/terrain-*.webp',route=>{blocked++;return route.abort();});
    await page.goto(url);
    await page.waitForFunction(()=>document.querySelector('#iso-host').dataset.status==='ready');
    await page.waitForFunction(()=>document.querySelector('#iso-host').dataset.environment==='fallback');
    assert.ok(blocked>0);
    assert.equal(await page.locator('#iso-host canvas').isVisible(),true);
    await page.getByRole('button',{name:'Tablero táctico',exact:true}).click();
    await page.locator('#map button[aria-label$=" 4,2"]').click();
    assert.equal(await page.getByRole('button',{name:'Registrar suministros',exact:true}).isEnabled(),true);
    console.log('Apocalypse missing terrain atlas fallback OK');
  } finally {await fallback.close();}
} finally {await browser.close();}
