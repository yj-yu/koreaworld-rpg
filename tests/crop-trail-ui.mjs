import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const data = JSON.parse(readFileSync('public/data/country/crop-trail.json'));
const [,,x,z] = data.rows.find(row => row[0] === '경북 의성군');
const host = 'http://localhost:19312';
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let fail = true, count = 0, release;
    const delay = new Promise(r => { release = r; });
    const path = '/data/country/crop-trail.json';
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin, host);
      if (pathname === '/') return route.fulfill({ contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="enter">E</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname === path) {
        count++;
        if (count === 1) await delay;
        else if (fail) {
          fail = false;
          return route.fulfill({ status:503, body:'' });
        }
      }
      const type = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({ contentType:type, body:readFileSync(new URL('../public'+pathname, import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async ({ x,z, english }) => {
      if (english) await window.__i18n.enable();
      const { openCropTrail } = await import('/journey/crops/view.js');
      const st = { pos:{ x,z }, mode:'walk' };
      window.__game = { st };
      document.getElementById('enter').onclick = () => openCropTrail({
        position:st.pos,
        mark:(x,z,name) => { window.destination = { x,z,name }; },
        travel:(x,z) => { st.pos = { x,z }; st.tpFrom = {}; },
      });
    }, { x,z,english });
    assert.equal(count,0);
    const open = page.locator('#enter');
    const dialog = page.locator('#crop-trail[open]');
    const click = (ko,en) => dialog.getByRole('button',{ name:english ? en : ko, exact:true }).tap();
    const search = dialog.locator('input');
    const check = dialog.locator('article .md-switch');
    const first = dialog.locator('article').first();
    const status = dialog.locator('p[role=status]');
    await Promise.all([page.waitForRequest(host+path),open.tap()]);
    await dialog.locator('.md-header button').tap();
    release();
    await open.tap();
    await click('다시 시도','Retry');
    await search.waitFor();
    assert.equal(count,3);
    const options = dialog.locator('.md-filters button');
    assert.equal(await options.count(),6);
    await options.first().evaluate(el => { window.old = el; });
    await search.fill('zero_results');
    assert.equal(await options.count(),0);
    await page.evaluate(() => window.old.click());
    await search.fill('의성');
    assert.equal(await options.count(),4);
    await search.fill(english ? 'Apples' : '사과');
    await options.filter({ hasText:english ? /^Apples / : /^사과 / }).tap();
    await check.waitFor();
    assert.equal(await dialog.locator('article').count(),3);
    assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert((await first.innerText()).includes('26'));
    await first.locator('.md-actions button').first().tap();
    const dest = await page.evaluate(() => window.destination);
    assert.deepEqual([dest.x,dest.z],[x,z]);
    await open.tap();
    await check.evaluate(el => {
      window.__game.st.pos.x += 100;
      el.click();
      window.__game.st.pos.x -= 100;
    });
    assert((await status.innerText()).endsWith('0 / 3'));
    assert.equal(await check.count(),0);
    await dialog.locator('.md-header button').tap();
    await open.tap();
    for (let n=1; n<=3; n++) {
      await check.evaluate(el => { window.old = el; });
      await check.tap();
      await page.evaluate(() => window.old.click());
      assert((await status.innerText()).endsWith(n+' / 3'));
      if (n < 3) {
        await first.locator('.md-actions button').last().tap();
        await open.tap();
      }
    }
    assert((await status.innerText()).includes(english ? 'Trail complete' : '탐방 완료'));
    assert.equal(await check.count(),0);
    await dialog.locator('section > .md-switch').tap();
    await search.fill('Pears');
    await options.first().tap();
    assert((await status.innerText()).startsWith(english ? 'Pears' : '배'));
    await page.evaluate(() => { window.__game.st.tpFrom = {}; window.destination = null; });
    await first.locator('.md-actions button').first().tap();
    assert.equal(await page.evaluate(() => window.destination),null);
    await page.locator('#crop-trail').waitFor({ state:'detached' });
    // Resume the existing pears trail at a non-primary island board. The
    // country scene already owns its one town table, including this pin.
    const before = count;
    await page.evaluate(async () => {
      const { load } = await import('/countryside/town/index.js');
      const visit = new AbortController();
      window.leave = () => visit.abort();
      await load({ signal:visit.signal, json:path => fetch('/data/'+path).then(r => r.json()) });
      window.__game.st.pos = { x:-136802,z:319747 };
    });
    await open.tap();
    await check.waitFor();
    assert((await status.innerText()).startsWith(english ? 'Pears' : '배'));
    assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await first.locator('.md-actions button').first().tap();
    assert.deepEqual(await page.evaluate(() => [window.destination.x, window.destination.z]),[-136802,319747]);
    await open.tap();
    await check.tap();
    assert((await status.innerText()).endsWith('1 / 3'));
    await dialog.locator('.md-header button').tap();
    // Same district on a different island, no new credit.
    await page.evaluate(() => { window.__game.st.pos = { x:-99319,z:326974 }; });
    await open.tap();
    await first.waitFor();
    assert.equal(await check.count(),0);
    assert((await status.innerText()).endsWith('1 / 3'));
    assert.equal(count,before+3);
    await page.evaluate(() => window.leave());
    assert.deepEqual(errors,[]);
    console.log('Crop touch, cancel, retry, stale guard, navigation and completion',english ? 'EN' : 'KO');
    await page.close();
  }
} finally {
  await browser.close();
}
