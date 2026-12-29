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
    let villageModules = 0;
    let wait, resume, rejectHub = true, modules = 0;
    page.on('pageerror',e=>failures.push(e.message));
    await page.route('**/*',async route=>{
      const u = new URL(route.request().url());
      if (u.origin!=='https://local.test') return route.abort();
      if (u.pathname==='/') return route.fulfill({contentType:'text/html',body:
        '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>'});
      if (!/^\/(journey|lib|data\/(?:connection-local|township-buses|village-buses)|i18n)\//.test(u.pathname)) return route.abort();
      if (u.pathname.startsWith('/journey/township-')) modules++;
      if (u.pathname==='/journey/township-villages.js') villageModules++;
      if (u.pathname.startsWith('/data/township-buses/') || u.pathname.startsWith('/data/village-buses/')) {
        fetched.push(u.pathname);
        if (rejectHub) {
          rejectHub = false;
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
      Date.now = ()=>Date.parse('2026-05-04T03:00:00Z');
      (await import('/lib/game-day.js')).setGameDay('2026-05-05');
      window.picks = [];
      window.openLinks = ()=>openConnectionDirectory({position:{x:-40140,z:277863},
        mark:(...p)=>window.picks.push(['map',...p]),travel:(...p)=>window.picks.push(['trip',...p])});
    });
    const dialog = page.locator('#connection-directory');
    const toggle = dialog.locator('[data-townships]');
    const hub = dialog.locator('[data-township-hub]');
    const cards = dialog.locator('article'), first = cards.first();
    page.setDefaultTimeout(4000);
    await page.evaluate(()=>window.openLinks());
    assert.equal(modules,0);
    await toggle.click();
    await hub.waitFor();
    assert.equal(fetched.length,0);
    assert.equal(await cards.count(),0);
    await hub.selectOption('0');
    await dialog.getByRole('button',{name:locale==='en'?'Retry':'다시 시도'}).click();
    await first.waitFor();
    assert.equal(fetched.length,2);
    assert.equal(fetched[0],fetched[1]);
    assert.equal(await dialog.locator('form select').last().inputValue(),'4');
    assert.ok(await cards.count()<=4);
    await dialog.locator('form input[type=checkbox]').first().check();
    const name = first.locator('strong');
    const prior = await name.innerText();
    // Reversing a route replaces both its boarding target and its actions.
    const priorActions = await first.locator('.md-actions').elementHandle();
    await first.locator('.md-bar button').click();
    assert.equal(await name.innerText(),prior.split(' → ').reverse().join(' → '));
    await priorActions.evaluate(node=>node.querySelectorAll('button').forEach(b=>b.click()));
    assert.deepEqual(await page.evaluate(()=>picks),[]);
    assert.ok(await dialog.isVisible());
    await priorActions.dispose();
    await dialog.locator('form input[type=checkbox]').last().check();
    assert.equal(await cards.count(),0);
    await page.evaluate(async()=>{ (await import('/lib/game-day.js')).setGameDay('2026-05-09'); });
    await dialog.locator('form button').click();
    assert.equal(await dialog.locator('form select').last().inputValue(),'2');
    const query = dialog.locator('input[type=search]');
    await query.fill('unmatched');
    assert.equal(await cards.count(),0);
    await query.fill('79');
    await first.waitFor();
    if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal(fetched.length,2);
    wait = new Promise(resolve=>{resume=resolve;});
    const previousHub = await hub.elementHandle();
    await hub.selectOption('1');
    await dialog.locator('.md-bar > select').first().selectOption('jeju');
    await dialog.locator('[data-township-hub]').waitFor();
    const summary = await dialog.innerText();
    await previousHub.evaluate(node=>node.onchange());
    assert.equal(await dialog.innerText(),summary);
    await previousHub.dispose();
    resume();
    wait = null;
    assert.equal(await cards.count(),0);
    assert.equal(fetched.length,3);
    await toggle.click();
    await first.waitFor();
    assert.equal(await hub.count(),0);
    await toggle.click();
    await hub.waitFor();
    assert.equal(fetched.length,3);
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    // A currently displayed action still targets the selected boarding stop.
    await page.evaluate(()=>window.openLinks());
    await toggle.click();
    await hub.selectOption('0');
    await first.locator('.md-actions button').last().click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(()=>picks),[['trip',-40118,277887,'함평터미널']]);
    // The second catalog must not load just because a player visits a shop.
    assert.equal(villageModules,0);
    const before = fetched.length;
    await page.evaluate(()=>window.openLinks());
    await toggle.click();
    const switcher = dialog.locator('[data-village-buses]');
    await switcher.click();
    await hub.waitFor();
    assert.equal(villageModules,1);
    assert.equal(fetched.length,before);
    await hub.selectOption('0');
    await first.waitFor();
    assert.match(fetched.at(-1),/^\/data\/village-buses\/jeonnam-/);
    assert.equal(fetched.length,before+1);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if (locale==='en') assert.doesNotMatch(await dialog.innerText(),/[가-힣]/);
    const stale = await first.locator('.md-actions').elementHandle();
    await switcher.click();
    await hub.waitFor();
    assert.equal(await cards.count(),0);
    await stale.evaluate(el=>el.querySelectorAll('button').forEach(b=>b.click()));
    await stale.dispose();
    assert.equal(await page.evaluate(()=>picks.length),1);
    assert.equal(await dialog.isVisible(),true);
    await switcher.click();
    await hub.selectOption('1');
    await first.waitFor();
    assert.equal(fetched.length,before+2);
    assert.equal(villageModules,1);
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({state:'detached'});
    assert.deepEqual(failures,[]);
    console.log(locale,'Township hub selection, retries, holiday calendar, return, filters and close passed');
    await page.close();
  }
} finally {
  await browser.close();
}
