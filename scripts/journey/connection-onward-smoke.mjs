// Exercise the real modal handoff without live endpoints or game saves.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = new URL('../../public/',import.meta.url);
const subset = '/data/connection-rail/jeonnam.json';
const pack = JSON.parse(readFileSync(new URL('.'+subset,root)));
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
try {
  for (const locale of ['ko','en']) {
    const page = await browser.newPage({viewport:{width:320,height:760},isMobile:true,hasTouch:true});
    let expected = subset;
    const failures = [], fetched = [];
    let response='delay', resume;
    const wait = new Promise(resolve=>{resume=resolve;});
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin!=='https://local.test') return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>'});
      if (/^\/lib\/(?:game-day|kr-holidays|sun-times)\.js$/.test(u.pathname))
        return route.fulfill({path:fileURLToPath(new URL('.'+u.pathname,root))});
      if (u.pathname.startsWith('/data/')) {
        fetched.push(u.pathname);
        if (u.pathname!==expected) return route.abort();
        switch (response) {
          case 'delay': await wait; break;
          case 'wrong': return route.fulfill({json:{...pack,v:0}});
          case 'missing': return route.fulfill({json:{...pack,terms:pack.terms.map(row=>[...row.slice(0,4),0])}});
          case 'offline': return route.fulfill({status:503});
        }
      } else if (!/^\/(journey|i18n)\//.test(u.pathname)) return route.abort();
      await route.fulfill({path:fileURLToPath(new URL('.'+u.pathname,root))});
    });

    await page.goto('https://local.test/');
    await page.addScriptTag({url:'/i18n/i18n.js'});
    if (locale==='en') await page.evaluate(()=>window.__i18n.enable());
    await page.evaluate(async()=>{
      const {createRailCore} = await import('/journey/rail-core.js');
      const {RAIL_DATA} = await import('/journey/rail-data.js');
      const {openRailPlanner} = await import('/journey/rail-transfer-directory.js');
      const {savePlan} = await import('/journey/rail-transfer-pin.js');
      const {planTransfer} = await import('/journey/rail-transfer-core.js');
      const rail = window.rail = createRailCore(RAIL_DATA,(a,b)=>[(b-126.978)*88237.38,(37.5665-a)*110950],{});
      const find = name=>rail.stations.find(s=>s.name===name);
      const start = find('문경'), end = find('나주');
      const route = planTransfer(rail,start,end,false);
      window.__game = {weekday:3};
      window.calls = [];
      window.skews = 0;
      window.addEventListener('koop:skew',()=>window.skews++);
      window.show = arrival=>{
        savePlan(route,arrival?route.legs.length:0);
        openRailPlanner({position:arrival?end:start,
          mark:(...p)=>window.calls.push(['map',...p]),travel:(...p)=>window.calls.push(['trip',...p])},{rail});
      };
      window.show(false);
    });
    const planner = page.locator('#rail-transfer-directory'), guide = page.locator('#connection-directory');
    const launch = planner.locator('.rail-onward'), close = guide.locator('.md-header button');
    const first = guide.locator('article').first();
    await launch.waitFor();
    assert.deepEqual(fetched,[],'no prefetch before opt-in');
    const requested = page.waitForRequest(r=>r.url().endsWith(expected));
    await launch.click();
    await requested;
    await close.click();
    await guide.waitFor({state:'detached'});
    resume();
    assert.ok(await planner.isVisible());

    response='wrong';
    await launch.click();
    const retry = guide.getByRole('button',{name:locale==='ko'?'다시 시도':'Retry'});
    await retry.waitFor();
    assert.equal(await page.evaluate(()=>window.skews),1);
    response='missing';
    await retry.click();
    await guide.getByText(locale==='ko'?'이 역에 맞는 버스 자료가 없습니다.':'No matching bus data for this station.').waitFor();
    response='offline';
    await retry.click();
    await retry.waitFor();
    assert.equal(await guide.locator('article').count(),0);
    response='ok';
    await retry.click();
    await first.waitFor();

    for (const mode of ['map','trip']) {
      if (mode==='trip') {
        // The final stop has already been reached. Onward planning persists.
        await page.evaluate(()=>window.show(true));
        await launch.click();
        await first.waitFor();
      }
      assert.equal(fetched.at(-1),expected);
      assert.equal(await guide.locator('.md-filters select').count(),3);
      assert.ok(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if (locale==='en') assert.doesNotMatch(await guide.innerText(),/[가-힣]/);
      await guide.locator('input[type=checkbox]').first().check();
      await first.locator('.md-bar button').click();
      const endpoint = first.locator('select').last();
      await endpoint.selectOption({index:2});
      await first.locator('.md-actions button').nth(mode==='map'?0:1).click();
      await page.locator('dialog').first().waitFor({state:'detached'});
      const result = await page.evaluate(()=>{
        const exit = window.rail.stations.find(s=>s.name==='나주');
        return {call:window.calls.at(-1),exit:[exit.x,exit.z],got:window.rail.progress().got};
      });
      assert.deepEqual(result.call,[mode,...result.exit,'나주역']);
      assert.equal(result.got,0,'the guide never grants a rail stamp');
    }
    assert.ok(fetched.every(p=>p===expected));
    expected = '/data/connection-local/jeonnam.json';
    // Ordinary quest launchers pass the city API in the second argument.
    await page.evaluate(async()=>{
      const {openConnectionDirectory} = await import('/journey/connection-directory.js');
      const position = window.rail.stations.find(s=>s.name==='나주');
      await openConnectionDirectory({position},{rail:window.rail});
    });
    assert.equal(fetched.at(-1),expected);
    assert.equal(await guide.locator('.md-filters select').count(),5);
    await close.click();
    assert.deepEqual(failures,[]);
    await page.close();
    console.log('[PASS]',locale,'rail exit, deferred bus pack, cancellation, stale data, retry, map and travel');
  }
} finally { await browser.close(); }
