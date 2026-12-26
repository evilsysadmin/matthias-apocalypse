import assert from 'node:assert/strict';
import {chromium, devices} from 'playwright';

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
      const move=(x,y)=>page.locator(`#map button[aria-label$=" ${x+1},${y+1}"]`).click();
      const status=()=>page.locator('#message').textContent();
      const stats=()=>page.locator('#stats').textContent();
      assert.match(await page.locator('#chapter').textContent(),/Capítulo I/);
      assert.equal(await page.locator('#map button').count(),96);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
      await move(3,1);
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
      await click('Hablar con Vega');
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
        if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/colony-desktop.png',fullPage:true});
        await click('Instala el regulador. El agua es para todos.');
        assert.match(await page.locator('#journal-title').textContent(),/Agua para todos/);
        assert.match(await stats(),/Fichas 25/);
      }else{
        await move(2,6);
        await click('Hablar con Bruno');
        if(process.env.APOCALYPSE_SCREENSHOTS)await page.screenshot({path:process.env.APOCALYPSE_SCREENSHOTS+'/colony-mobile.png',fullPage:true});
        await click('Vender regulador por 40 fichas.');
        assert.match(await page.locator('#journal-title').textContent(),/El precio del agua/);
        await click('Comprar agua · 3 fichas');
        assert.match(await stats(),/Fichas 37/);
      }
      const result=await page.locator('#journal-title').textContent();
      await page.reload();
      assert.equal(await page.locator('#journal-title').textContent(),result);
      assert.match(await page.locator('#journal-status').textContent(),/Resuelta/);
      assert.deepEqual(errors,[]);
      console.log(`Apocalypse browser smoke OK (${name})`);
    } finally {await context.close();}
  }
} finally {await browser.close();}
