import { regions } from '../../public/app-ext/regional/district/rural-index.js';
import { provinces } from '../../public/app-ext/regional/district/rural-view.js';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { fixture,install } from '../../tests/regional/mobile-fixture.mjs';
const provinceAction = 'province'+provinces.indexOf('전남광주');
const districtAction = 'area'+regions.findIndex(([name])=>name==='전남광주 함평군');

const server = await fixture();
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const lang of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const errors = [], files = [];
    page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/*',route=>{
      const url = new URL(route.request().url());
      if (url.origin!==server.url) return route.abort();
      const p = url.pathname;
      if (p.includes('/rural-')) files.push(p);
      if (/^\/(?:lib\/(?:kr-holidays|sun-times|game-day)\.js|data\/rural-rides\/\d+-\d+\.json|i18n\/[a-z0-9-]+\.(?:js|json))$/.test(p))
        return route.fulfill({path:resolve('public','.'+p)});
      return route.continue();
    });
    await page.goto(server.url);
    await page.evaluate(install,server.srch);
    if (lang==='en') {
      await page.evaluate(()=>{delete window.__i18n;});
      await page.addScriptTag({url:'/i18n/i18n.js'});
      await page.evaluate(()=>window.__i18n.enable());
    }
    await page.evaluate(async()=>{
      window.__game = {weekday:3};
      Object.assign(bench.pos,{x:-32011,z:272205});
      bench.manager.openModal('');
      await bench.click('menu');
      await bench.click('district:open');
    });
    const list = page.locator('#sw-list');
    const click = action=>page.evaluate(a=>bench.click('district:rural:'+a),action);
    const data = ()=>files.filter(x=>x.startsWith('/data/'));
    assert.deepEqual(files,[]);
    await list.locator('[data-region="district:rural:open"]').tap();
    await list.locator('[data-region="district:rural:'+provinceAction+'"]').waitFor({timeout:8000});
    await click(provinceAction);
    await click(districtAction);
    assert.deepEqual(data(),[]);
    await click('town0');
    await click('kind2');
    await click('pairs');
    await click('name2');
    const text = await list.innerText();
    assert.equal(await list.locator('[data-i]').count(),3);
    if (lang==='ko') assert.match(text,/모정마을.*→.*월야시장/);
    else {
      assert.match(text,/Show reverse trip/);
      assert.match(text,/Estimated times or frequency/);
    }
    await click('reverse');
    const back = await list.innerText();
    assert.notEqual(back,text);
    if (lang==='ko') assert.match(back,/월야시장.*→.*모정마을/);
    assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await click('up');
    await click('strict');
    await click('day4');
    await click('up');
    assert.equal(data().length,1);
    assert.deepEqual(errors,[]);
    await page.evaluate(()=>bench.manager.close());
    await page.close();
    console.log('[PASS]',lang,'Hampyeong both directions',data());
  }
} finally {
  await browser.close();
  server.close();
}
