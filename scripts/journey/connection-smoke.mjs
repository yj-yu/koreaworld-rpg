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
    let wait, resume, rejectTour = false, skew = false, tourIndex = 0;
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin!=='https://local.test') return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>'});
      if (/^\/lib\/(?:game-day|kr-holidays|sun-times)\.js$/.test(u.pathname))
        return route.fulfill({path:fileURLToPath(new URL('.'+u.pathname,root))});
      if (!/^\/(journey|data\/connection-(?:local|tours)|i18n)\//.test(u.pathname)) return route.abort();
      if (u.pathname==='/journey/tour-index.js') tourIndex++;
      if (u.pathname.startsWith('/data/')) {
        fetched.push(u.pathname);
        if (skew && u.pathname.startsWith('/data/connection-tours/')) {
          skew = false;
          return route.fulfill({json:{v:2,tour:99}});
        }
        if (rejectTour && u.pathname.startsWith('/data/connection-tours/')) {
          rejectTour = false;
          return route.fulfill({status:503});
        }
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
      window.skews = 0;
      window.addEventListener('koop:skew',()=>window.skews++);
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
    assert.equal(tourIndex,0);
    assert.ok(fetched.every(path=>path.startsWith('/data/connection-local/')));
    const toggle = dialog.locator('button[data-tour]');
    const province = dialog.locator('.md-bar > select').first();
    rejectTour = true;
    await toggle.click();
    const retry = dialog.locator('button').filter({hasText:locale==='en'?/retry|try again/i:'다시 시도'});
    await retry.click();
    await search.fill('봉황마을');
    assert.equal(tourIndex,1);
    assert.equal(fetched.at(-1),'/data/connection-tours/gangwon.json');
    assert.ok(await route.isVisible());
    assert.ok(await dialog.locator('form input[type=checkbox]').last().isDisabled());
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
    const before = await route.locator('strong').innerText();
    await route.locator('.md-bar button').click();
    assert.equal(await route.locator('strong').innerText(),before.split(' → ').reverse().join(' → '));

    // County destinations use the existing search and direction controls.
    skew = true;
    await province.selectOption('gyeonggi');
    await retry.waitFor();
    assert.equal(await page.evaluate(()=>window.skews),1);
    await retry.click();
    await search.fill('전곡전통시장');
    await route.waitFor();
    assert.match(await route.innerText(),locale==='en'?/traditional market/i:/전통시장/);
    await dialog.locator('form select').nth(3).selectOption('1');
    await search.fill('전곡근린공원');
    await route.waitFor();
    assert.match(await route.innerText(),locale==='en'?/park/i:/공원/);
    assert.equal(fetched.at(-1),'/data/connection-tours/gyeonggi.json');
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);

    // Missing provinces must not inherit the last province's results.
    const requests = fetched.length;
    await province.selectOption('jeonbuk');
    await dialog.locator('[role=status]').filter({hasText:locale==='en'?/no verified/i:'확인된'}).waitFor();
    assert.equal(await dialog.locator('article').count(),0);
    assert.equal(fetched.length,requests);
    wait = new Promise(resolve=>{resume=resolve;});
    const requested = page.waitForRequest(req=>req.url().endsWith('/connection-tours/gangwon.json'));
    await province.selectOption('gangwon');
    await requested;
    await toggle.click();
    wait = null;
    resume();
    await search.waitFor();
    assert.equal(fetched.at(-1),'/data/connection-local/gangwon.json');
    assert.equal(await dialog.locator('form input[type=checkbox]').last().isDisabled(),false);
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(failures,[]);
    console.log('[PASS]',locale,'lazy loading, cancellation, search, reverse, berth guard, navigation');
    await page.close();
  }
} finally {
  await browser.close();
}
