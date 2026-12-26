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
      assert.deepEqual(errors,[]);
      console.log(`Apocalypse browser smoke OK (${name})`);
    } finally {await context.close();}
  }
} finally {await browser.close();}
