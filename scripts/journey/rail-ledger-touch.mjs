// Browser integration with real line order and station stamp logic.
// The map boundary is captured locally. No travel or player saves leave this test.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const base = new URL('../../public/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const en of [false,true]) {
    const page = await browser.newPage({ viewport:{ width:320, height:650 }, isMobile:true, hasTouch:true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let reads = 0;
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== 'https://rail.test') return route.abort();
      if (pathname === '/') return route.fulfill({ contentType:'text/html', body:
        '<meta charset=utf-8><meta name="viewport" content="width=device-width"><body></body>' });
      if (!/^\/(?:journey|app-ext\/regional|i18n|lib|chunks)\/[a-z0-9./-]+$/.test(pathname)) return route.abort();
      if (pathname === '/journey/rail-ledger.json') {
        if (++reads === 1) return route.fulfill({ status:503, body:'offline' });
        if (reads === 3) return route.fulfill({ json:{ version:3, year:2025, rows:[] } });
      }
      return route.fulfill({ path:fileURLToPath(new URL('.' + pathname,base)) });
    });
    await page.goto('https://rail.test/');
    await page.addScriptTag({ url:'/i18n/i18n.js' });
    if (en) await page.evaluate(() => window.__i18n.enable());
    await page.evaluate(async () => {
      const { RAIL_DATA } = await import('/journey/rail-data.js');
      const { createRailCore } = await import('/journey/rail-core.js');
      const { openRailLedger } = await import('/journey/rail-ledger.js');
      const { origin:o } = await (await fetch('/chunks/manifest.json')).json();
      const toXZ = (a,b) => [(b-o.lon)*o.kx,(o.lat-a)*o.kz];
      const rail = window.demo = createRailCore(RAIL_DATA, toXZ, {});
      const position = rail.stations.find(s => s.name === '곡성');
      rail.stamp(position.x,position.z,1);
      window.actions = [];
      window.showBook = () => openRailLedger({
        position, mark:(...args) => actions.push(args), travel:() => { throw Error('unexpected travel'); }
      }, { rail });
    });
    assert.equal(reads,0);
    await page.evaluate(() => window.showBook());
    const panel = page.locator('#rail-ledger');
    const ticket = panel.locator('.ledger-ticket');
    const retry = () => panel.getByRole('button',{name:en?'Retry':'다시 시도'}).tap();
    await retry();
    await ticket.waitFor();
    assert.match(await panel.innerText(), /1 \/ 209/);
    assert.match(await ticket.innerText(), /119,345/);
    assert.match(await ticket.innerText(), /1933-10-15/);
    assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
    await panel.locator('article button').tap();
    assert.doesNotMatch(await ticket.innerText(), /119,345/);
    const choose = async value => {
      await panel.getByRole('button',{ name: en ? 'Find a station' : '역 찾기', exact:true }).tap();
      const search = panel.locator('input[type=search]');
      await search.fill(value);
      await panel.locator('.md-filters button').first().tap();
    };
    await choose(en ? 'Cheoram' : '철암역');
    assert.equal(await ticket.locator('time').count(),0);
    await choose(en ? 'Danyang' : '단양역');
    assert.match(await ticket.innerText(), /1942-04-01/);
    if (en) assert.doesNotMatch(await panel.innerText(), /[가-힣]/);
    assert.equal(reads,2);
    await panel.locator('.md-actions button').first().tap();
    await panel.waitFor({state:'detached'});
    assert.deepEqual(await page.evaluate(() => {
      const [x,z,name] = actions[0];
      const s = demo.stations.find(row => row.name === '단양');
      return [x===s.x,z===s.z,name,Object.keys(demo.saved).length];
    }), [true,true,'단양',1]);
    await page.evaluate(() => window.showBook());
    await retry();
    await ticket.waitFor();
    await panel.locator('.md-header button').tap();
    await panel.waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    assert.equal(reads,4);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('[PASS] Rail stamp book, bilingual search, stale responses and map selection at 320 px');
