// Offline fixture for the real search manager, modal, controls and mobile CSS.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { fixture, install } from '../../tests/regional/mobile-fixture.mjs';

const server = await fixture();
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const lang of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(6000);
    const files = [], failures = [];
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin!==server.url) return route.abort();
      const path = u.pathname;
      if (path.includes('park-bus')) files.push(path);
      // The park timetable uses the game calendar, outside the fixture's app directory.
      if (/^\/lib\/(?:kr-holidays|sun-times|game-day)\.js$/.test(path))
        return route.fulfill({path:resolve('public','.'+path)});
      if (/^\/(?:data\/park-buses\/\d+\.json|i18n\/[a-z0-9-]+\.(?:js|json))$/.test(path)) {
        return route.fulfill({path:resolve('public','.'+path)});
      }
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
      Object.assign(bench.pos,{x:45446,z:8929});
      bench.manager.openModal('');
      for (const action of ['menu','district:open','district:7','district:7:121','district:7:121:park']) {
        await bench.click(action);
      }
    });
    const list = page.locator('#sw-list');
    const button = action=>list.locator('[data-region="district:parkbus:'+action+'"]');
    const click = action=>page.evaluate(a=>bench.click('district:parkbus:'+a),action);
    assert.deepEqual(files,[]);
    const before = await list.locator('[data-i]').count();
    await button('open').tap();
    await button('pick2').waitFor().catch(async error=>{
      console.log(lang,files,failures,(await list.innerText()).slice(0,250));
      throw error;
    });
    await click('pick2');
    assert.equal(await list.locator('[data-i]').count(),4);
    const original = await list.innerText();
    if (lang==='ko') {
      assert.ok(original.includes('대신터미널'));
      assert.ok(original.includes('양평읍사무소'));
    } else {
      assert.match(original,/Galsan Park/);
      assert.match(original,/Boarding stop/);
      assert.doesNotMatch(original.replace(/(?<=[a-z0-9]) \([^()]*\)/gi,''),/[가-힣]/);
    }
    await click('later');
    assert.notEqual(await list.innerText(),original);
    await click('earlier');
    await click('strict');
    await click('back');
    await click('day4');
    assert.equal(await list.locator('[data-i]').count(),4);
    await click('list');
    await click('return');
    assert.equal(await list.locator('[data-i]').count(),before);
    assert.deepEqual(files.filter(f=>f.startsWith('/data/')),['/data/park-buses/121.json']);
    await page.evaluate(()=>bench.manager.close());
    assert.deepEqual(failures,[]);
    console.log('[PASS]',lang,'district park connections',files);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
