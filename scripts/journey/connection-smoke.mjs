// Run with the project Playwright Chromium installation. No game server,
// external requests or local saves are needed.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
    const failures = [], fetched = [];
    let wait, resume;
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin!=='https://local.test') return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>'});
      if (!/^\/(journey|data\/connection-local|i18n)\//.test(u.pathname)) return route.abort();
      if (u.pathname.startsWith('/data/')) {
        fetched.push(u.pathname);
        if (wait) await wait;
      }
      await route.fulfill({path:fileURLToPath(new URL('.'+u.pathname,root))});
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {openConnectionDirectory} = await import('/journey/connection-directory.js');
      window.__game = {weekday:3};
      window.picks = [];
      window.openLinks = ()=>openConnectionDirectory({position:{x:-40867,z:451205},
        mark:(...p)=>window.picks.push(['map',...p]),travel:(...p)=>window.picks.push(['trip',...p])});
    });
    assert.equal(fetched.length,0,'import must not fetch a province');
    wait = new Promise(resolve=>{resume=resolve;});
    const pending = page.evaluate(()=>window.openLinks());
    const dialog = page.locator('dialog');
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    resume();
    wait = null;
    await pending;
    assert.equal(await dialog.count(),0);
    for (const action of ['map','trip']) {
      await page.evaluate(()=>window.openLinks());
      assert.equal(fetched.at(-1),'/data/connection-local/jeju.json');
      const articles = dialog.locator('article');
      assert.equal(await articles.count(),4);
      const first = articles.first();
      const query = dialog.locator('input[type=search]');
      await query.fill('no-matching-terminal');
      assert.equal(await articles.count(),0);
      await query.fill('');
      await dialog.locator('form input[type=checkbox]').first().check();
      const name = first.locator('strong');
      const original = await name.innerText();
      const change = first.locator('.md-bar button');
      await change.click();
      assert.equal(await name.innerText(),original.split(' → ').reverse().join(' → '));
      await change.click();
      assert.equal(await name.innerText(),original);
      if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if (action==='trip') {
        await dialog.locator('form input[type=checkbox]').first().uncheck();
        await dialog.locator('form select').nth(2).selectOption('ferry');
        const target = first.locator('select').last();
        assert.equal(await target.locator('option').count(),3,'no ferry berth teleport');
        await target.selectOption('1');
      }
      await first.locator('.md-actions button').nth(action==='map'?0:1).click();
      await dialog.waitFor({state:'detached'});
      const [kind,x,z,n] = await page.evaluate(()=>window.picks.at(-1));
      assert.ok(kind===action && Number.isFinite(x+z) && n);
    }
    await page.evaluate(()=>window.openLinks());
    await dialog.locator('.md-bar > select').first().selectOption('gangwon');
    const hub = dialog.locator('form select').first();
    await hub.selectOption('station');
    const search = dialog.locator('input[type=search]');
    await search.fill(locale==='en'?'Jeongdongjin':'정동진역');
    const route = dialog.locator('article').first();
    await route.waitFor();
    const heading = await route.locator('strong').innerText();
    assert.match(heading,locale==='en'?/^Jeongdongjin/i:/^정동진역/);
    assert.equal(await dialog.locator('form select').nth(2).locator('option[value=rail]').count(),0);
    await dialog.locator('form button').click();
    assert.equal(await hub.inputValue(),'');
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(failures,[]);
    console.log('[PASS]',locale,'lazy loading, cancellation, search, reverse, berth guard, navigation');
    await page.close();
  }
} finally {
  await browser.close();
}
