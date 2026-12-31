import { playDelivery } from './reading-delivery.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Run against the shipped browser modules and provincial files, without a game server.
export const traces = [];
// Run the same browser path against build output with --dist. Versioned
// styles and data URLs carry a query string in production.
const root = new URL(process.argv.includes('--dist') ? '../../dist/' : '../../public/',import.meta.url);
// GitHub's Linux runners provide Chrome without a bundled Playwright browser.
const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath: process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const files = [], errors = [];
    const loaded = new Set();
    page.on('response', response=>{
      if (response.ok()) loaded.add('public'+new URL(response.url()).pathname);
    });
    page.on('pageerror',error=>errors.push(error.message));
    let fail = true, hold;
    await page.route('**/*',async route=>{
      const {origin,pathname:path} = new URL(route.request().url());
      if (origin!=='https://local.test') return route.abort();
      if (path==='/') return route.fulfill({contentType:'text/html',body:
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body>'});
      if (!/^\/(?:journey|lib|i18n|data\/library-local)\/[a-z0-9/.-]+$/.test(path)) return route.abort();
      if (path.startsWith('/data/')) files.push(path);
      if (path.endsWith('/gn.json') && fail) return route.fulfill({status:503,body:'Offline'});
      if (path.endsWith('/gb.json') && hold) await hold;
      if (path.endsWith('/jj.json')) {
        const legacy = JSON.parse(readFileSync(new URL('.'+path,root)));
        legacy.v = 3;
        return route.fulfill({json:legacy});
      }
      return route.fulfill({path:fileURLToPath(new URL('.'+path,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openReadingDirectory} = await import('/journey/reading-directory.js');
      window.actions = [];
      await openReadingDirectory({position:{x:45887,z:60658},cities:[{id:'충북 음성군',regions:[{x:45887,z:60658}]}],
        mark:(...args)=>window.actions.push(args),travel:(...args)=>window.actions.push(args)});
    });
    const dialog = page.locator('#reading-directory');
    const areas = dialog.locator('.md-bar select').first();
    const menus = dialog.locator('form select');
    const first = dialog.locator('article').first();
    await first.waitFor();
    assert.deepEqual(files,['/data/library-local/cb.json']);
    await page.waitForFunction(()=>Array.from(document.styleSheets).some(sheet=>sheet.href && new URL(sheet.href).pathname.endsWith('/library-relay/relay.css')));
    const initial = new Set(loaded);
    await menus.nth(0).selectOption('음성군');
    await menus.nth(1).selectOption('seats');
    await menus.nth(2).selectOption('200');
    await menus.nth(3).selectOption('50000');
    assert.match(await first.innerText(),/73,572/);
    assert.equal(await dialog.locator('article').count(),1);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await dialog.locator('form button').last().click();
    assert.deepEqual(await menus.evaluateAll(items=>items.map(item=>item.value)),['','near','0','0']);
    assert.equal(files.length,1);
    await areas.selectOption('경남');
    const retry = dialog.locator('.reading-retry');
    await retry.waitFor();
    fail = false;
    await retry.click();
    await first.waitFor();
    await dialog.locator('input').fill('경상남도교육청 거창도서관');
    assert.equal(await dialog.locator('article').count(),1);
    assert.equal(await first.locator('.md-actions button').count(),2);
    await areas.selectOption('강원');
    await menus.nth(0).selectOption('평창군');
    await dialog.locator('input').fill('평창군립대화도서관');
    const detail = await first.innerText();
    assert.match(detail,/50,969/);
    assert.match(detail,/2026-01-01/);
    if (locale==='en') assert.doesNotMatch(detail,/[가-힣]/);
    assert.equal(await first.locator('button').count(),0);
    assert.ok(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await areas.selectOption('제주');
    await retry.waitFor();
    let release;
    hold = new Promise(done=>{release=done;});
    const pending = page.waitForRequest(r=>new URL(r.url()).pathname.endsWith('/gb.json'));
    await areas.selectOption('경북');
    await pending;
    await areas.selectOption('충북');
    await menus.nth(0).selectOption('음성군');
    release();
    await dialog.locator('input').fill('ㅅㅅㄷㅅㄱ');
    assert.match(await first.innerText(),/13,817/);
    assert.equal(await dialog.locator('article').count(),1);
    await first.locator('.md-actions button').last().click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(()=>window.actions),[[45887,60658,'삼성도서관']]);
    const events = { locale, initial };
    await playDelivery(page, locale, step=>{ events[step] = new Set(loaded); });
    traces.push({ ...events, end:loaded });
    assert.deepEqual(errors,[]);
    console.log('[PASS]',locale,'reading room filters, retry, skew, cancellation and travel');
    await page.close();
  }
} finally {
  await browser.close();
}
