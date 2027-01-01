// node scripts/journey/school-smoke.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const source = JSON.parse(readFileSync(new URL('data/school-buses/209.json',root)));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const files = [], errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    let hold,fail;
    await page.route('**/*',async route=>{
      const {origin,pathname:path} = new URL(route.request().url());
      if (origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(?:journey|lib|i18n|data\/(?:school-buses|connection-local))\/[a-z0-9/.-]+$/.test(path)) return route.abort();
      if (path.includes('school-bus')) files.push(path);
      if (path.endsWith('/119.json')) {
        if (fail) return route.fulfill({status:503,body:'Offline'});
        if (hold) await hold;
      }
      return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openConnectionDirectory} = await import('/journey/connection-directory.js');
      window.__game = {weekday:1};
      window.actions = [];
      const record = (...point)=>actions.push(point);
      await openConnectionDirectory({position:{x:138941,z:-7728},mark:record,travel:record});
    });
    assert.deepEqual(files,[]);
    const open = page.locator('[data-schools]');
    assert.equal(await open.innerText(),locale==='en'?'Bus stops near schools':'학교 인근 정류장');
    await open.click();
    const panel = page.locator('#school-bus-directory');
    const area = panel.locator('.md-bar select').first();
    const row = panel.locator('article').first();
    await row.waitFor();
    assert.equal(await area.inputValue(),'강원 평창군');
    assert.deepEqual(files.filter(p=>p.includes('/data/')),['/data/school-buses/209.json']);
    assert.ok(await panel.locator('article').count()<=4);
    const query = panel.locator('input[type=search]');
    await query.fill('진부 고등학교');
    await row.waitFor();
    assert.ok(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    assert.equal(await row.locator('select').last().locator('option').count(),2);
    await query.fill('no matching campus');
    assert.equal(await panel.locator('article').count(),0);
    assert.equal(files.filter(p=>p.includes('/data/')).length,1);
    fail = true;
    await area.selectOption({value:'경기 연천군'});
    await panel.locator(':scope > div:not(.md-bar) > button').waitFor();
    fail = false;
    let release;
    hold = new Promise(done=>{release=done;});
    const pending = page.waitForRequest(request=>request.url().endsWith('/119.json'));
    await panel.locator(':scope > div:not(.md-bar) > button').click();
    await pending;
    await area.selectOption({value:'강원 평창군'});
    await row.waitFor();
    release();
    await query.fill('진부고등학교');
    await row.waitFor();
    assert.equal(await page.locator('dialog').count(),1);
    await row.locator('select').last().selectOption('1');
    await row.locator('.md-actions button').last().click();
    await panel.waitFor({state:'detached'});
    const actions = await page.evaluate(()=>window.actions);
    assert.equal(actions.length,1);
    const [[x,z,name]] = actions;
    assert.ok(source.stops.some(([n,a,b])=>n===name && x===a && z===b));
    assert.ok(!source.sites.some(([,a,b])=>x===a && z===b));
    assert.deepEqual(errors,[]);
    console.log('[PASS]',locale,'school stop travel, cancellation, retry and district selection');
    await page.close();
  }
} finally {
  await browser.close();
}
