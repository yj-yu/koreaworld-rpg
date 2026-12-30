import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Run against the shipped browser modules and provincial files, without a game server.
const root = new URL('../../public/',import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(8000);
    const files = [], errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    let fail = true, hold, rejectHeritage = true, heldHeritage;
    await page.route('**/*',async route=>{
      const {origin,pathname:path} = new URL(route.request().url());
      if (origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(?:journey|lib|i18n|data\/(?:museum-local|heritage-local))\/[a-z0-9/.-]+$/.test(path)) return route.abort();
      if (path.startsWith('/data/')) files.push(path);
      if (path.includes('/heritage-local/')) {
        if (rejectHeritage) return route.fulfill({status:503,body:'Offline'});
        if (heldHeritage) await heldHeritage;
      }
      if (path.endsWith('/gn.json') && fail) return route.fulfill({status:503,body:'Offline'});
      if (path.endsWith('/gb.json') && hold) await hold;
      if (path.endsWith('/jj.json')) {
        const legacy = JSON.parse(readFileSync(new URL('.'+path,root)));
        delete legacy.facts;
        return route.fulfill({json:legacy});
      }
      return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openMuseumDirectory} = await import('/journey/museum-directory.js');
      window.actions = [];
      window.reopen = () => openMuseumDirectory({position:{x:0,z:0},cities:[{id:'충북 증평군',regions:[{x:0,z:0}]}],
        toXZ:(lat,lon)=>[(lon-127.595569)*88237,(36.763889-lat)*110950],
        mark:(...args)=>window.actions.push(args),travel:(...args)=>window.actions.push(args)});
      await window.reopen();
    });
    const dialog = page.locator('#museum-directory');
    const areas = dialog.locator('.md-bar select').first();
    const menus = dialog.locator('form select');
    const first = dialog.locator('article').first();
    await first.waitFor();
    assert.deepEqual(files,['/data/museum-local/cb.json']);
    await menus.nth(0).selectOption('증평군');
    await menus.nth(2).selectOption('1');
    await menus.nth(3).selectOption('2');
    assert.match(await first.innerText(),locale==='ko' ? /수유실/ : /Nursing room/);
    assert.match(await first.innerText(),/2025-08-27/);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    // The secondary directory is opt-in and returns to the same museum.
    const nearby = first.locator(':scope > button');
    const gap = await nearby.evaluate(el => {
      const actions = el.parentElement.querySelector('.md-actions');
      return el.getBoundingClientRect().top - actions.getBoundingClientRect().bottom;
    });
    assert.ok(gap >= 6, 'Keep the heritage action clear of map and travel buttons');
    const panel = page.locator('#museum-heritage');
    const launch = () => nearby.click();
    const close = () => panel.locator('.md-header button').click();
    const pages = () => files.filter(path=>path.startsWith('/data/heritage-local/'));
    assert.deepEqual(pages(), []);
    await launch();
    const retrySite = panel.locator(':scope > div:not(.md-bar) > button');
    await retrySite.waitFor();
    rejectHeritage = false;
    await retrySite.click();
    await panel.locator('article').first().waitFor();
    assert.equal(await panel.locator('article').count(), 1);
    assert.match(await panel.locator('article').innerText(), /KHS \d{13}/);
    assert.deepEqual(pages(), ['/data/heritage-local/cb.json', '/data/heritage-local/cb.json']);
    await close();
    await panel.waitFor({ state:'detached' });
    assert.equal(await menus.nth(0).inputValue(), '증평군');
    await dialog.locator('form button').click();
    assert.deepEqual(await menus.evaluateAll(items=>items.map(item=>item.value)),['','','','']);
    assert.deepEqual(files.filter(path=>path.startsWith('/data/museum-local/')), ['/data/museum-local/cb.json']);
    await areas.selectOption('경남');
    const retry = dialog.locator(':scope > div:not(.md-bar) > button');
    await retry.waitFor();
    fail = false;
    await retry.click();
    await menus.nth(0).selectOption('남해군');
    await menus.nth(3).selectOption('5');
    assert.match(await first.innerText(),locale==='ko' ? /물품 보관/ : /Storage/);
    await menus.nth(0).selectOption('거창군');
    await menus.nth(3).selectOption('');
    await dialog.locator('input[type=search]').fill('거창박물관');
    await launch();
    const kind = panel.locator('select');
    await kind.waitFor();
    const expected = pages().length;
    assert.equal(expected, 3);
    assert.equal(await panel.locator('article').count(), 3);
    await panel.locator('.md-bar:not(.md-header) button').last().click();
    assert.equal(await panel.locator('article').count(), 1);
    await kind.selectOption('school');
    assert.equal(await panel.locator('article').count() > 0, true);
    await kind.selectOption('');
    await panel.locator('input[type=checkbox]').check();
    assert.ok(await panel.locator('article').count() > 0);
    assert.equal(pages().length, expected);
    assert.ok(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await close();
    await panel.waitFor({ state:'detached' });
    let resume;
    heldHeritage = new Promise(done=>{resume=done;});
    const waiting = page.waitForRequest(r=>r.url().endsWith('/heritage-local/gn.json'));
    await launch();
    await waiting;
    await close();
    await panel.waitFor({ state:'detached' });
    resume();
    heldHeritage = null;
    // A metropolitan county keeps navigation and has no heritage page.
    const previous = files.length;
    await areas.selectOption('대구');
    await menus.nth(0).selectOption('군위군');
    assert.equal(await dialog.locator('article').count(),2);
    assert.equal(await dialog.locator('article > button').count(),0);
    assert.equal(await first.locator('.md-actions button').count(),2);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    assert.deepEqual(files.slice(previous),['/data/museum-local/dg.json']);
    await areas.selectOption('제주');
    await first.waitFor();
    assert.equal(await menus.count(),2);
    let release;
    hold = new Promise(done=>{release=done;});
    const pending = page.waitForRequest(r=>r.url().endsWith('/gb.json'));
    await areas.selectOption('경북');
    await pending;
    await areas.selectOption('충북');
    await menus.nth(0).selectOption('증평군');
    release();
    await menus.nth(3).selectOption('2');
    await first.locator('.md-actions button').last().click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(()=>window.actions),[[0,0,'증평민속체험박물관']]);
    await page.evaluate(()=>window.reopen());
    await menus.nth(0).selectOption('증평군');
    await launch();
    await panel.locator('article .md-actions button').first().click();
    await dialog.waitFor({state:'detached'});
    await panel.waitFor({state:'detached'});
    const actions = await page.evaluate(()=>window.actions);
    assert.equal(actions.length, 2);
    assert.equal(actions[1][2], '증평 남하리사지 삼층석탑');
    assert.ok(Math.hypot(...actions[1].slice(0,2)) > 200);
    assert.deepEqual(errors,[]);
    console.log('[PASS]',locale,'museum filters, retry, cancellation, old pages and travel');
    await page.close();
  }
} finally {
  await browser.close();
}
