// Run with Playwright Chromium or CHROMIUM_PATH. Browser traffic stays local.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const read = p => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const { origin } = JSON.parse(read('chunks/manifest.json'));
const data = JSON.parse(read('data/market-directory.json'));
const target = data.rows.find(r => r[0] === '주문진종합시장');
const dict = JSON.parse(read('i18n/en.json'));
for (const [, term] of read('journey/market-calendar-game.js').matchAll(/tr\('([^']+)'\)/g)) {
  assert.ok(dict[term], term);
}
const executablePath = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium']
  .find(path => path && existsSync(path));
const browser = await chromium.launch({ executablePath });
try {
  for (const en of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 680 }, hasTouch: true });
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://market.test') return route.abort();
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html',
        body: '<!doctype html><html><meta charset=utf-8><body></body></html>' });
      const path = url.pathname.slice(1);
      requests.push(path);
      const type = { js: 'text/javascript', css: 'text/css', json: 'application/json' }[path.split('.').pop()];
      if (!type) return route.abort();
      return route.fulfill({ contentType: type, body: read(path) });
    });
    await page.goto('https://market.test/');
    const boot = async () => {
      if (en) {
        await page.evaluate(dict => {
          window.__i18nStrict = false;
          window.__i18nDict = Promise.resolve({ ok: true, json: async () => dict });
        }, dict);
        await page.addScriptTag({ url: '/i18n/i18n.js' });
        await page.evaluate(() => window.__i18n.enable());
      }
      await page.evaluate(async ({ origin: o, target }) => {
        const { createCityDiscovery } = await import('/journey/city-discovery.js');
        const toXZ = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
        const [x, z] = toXZ(target[3], target[4]);
        const position = { x, z };
        const G = window.__game = { st: { mode: 'walk', pos: position }, map: {}, traffic: {} };
        window.cd = createCityDiscovery({ G, toXZ, toast() {}, reward() { throw Error('economic reward'); } });
        window.show = async () => {
          const { openMarketDirectory } = await import('/journey/market-directory.js');
          await openMarketDirectory({ toXZ, position, mark() {}, travel() {} }, cd);
        };
        window.clock = value => { Date.now = () => Date.parse(value); };
        clock('2028-02-29T10:00:00+09:00');
      }, { origin, target });
    };
    const show = () => page.evaluate(() => window.show());
    const close = async () => {
      await page.locator('dialog').evaluate(el => el.close());
      await page.locator('dialog').waitFor({ state: 'detached' });
    };
    const first = page.locator('article').first();
    const game = first.locator(':scope > button:not(.md-switch)'); // not the orchard practice beside it
    const status = first.locator('[role=status]');
    const answer = label => first.getByRole('button', { name: label, exact: true });
    const stamps = () => page.evaluate(() => Object.values(cd.core.saved.marketPassport || {}));
    const checkLayout = async () => {
      assert.ok(await page.locator('dialog').evaluate(d => d.scrollWidth <= d.clientWidth));
      if (en) assert.doesNotMatch(await page.locator('dialog').innerText(), /[가-힣]/);
    };
    await boot();
    assert.ok(!requests.some(p => /market-(directory|passport|calendar-game)/.test(p)));
    await show();
    await page.waitForFunction(() => document.querySelector('dialog link')?.sheet);
    await checkLayout();
    const picker = page.locator('form select').last();
    await picker.selectOption('new');
    await game.tap();
    await checkLayout();
    const wrong = first.locator('.md-actions button').filter({ hasNotText: '03-01' }).first();
    await wrong.tap();
    assert.ok(await status.innerText());
    assert.deepEqual(await stamps(), []);
    // Switching to a vehicle after opening cannot grant a stamp.
    await page.evaluate(() => { __game.traffic.riding = {}; });
    await answer('03-01').tap();
    assert.deepEqual(await stamps(), []);
    await close();
    await page.evaluate(() => { __game.traffic.riding = null; });
    await show();
    await game.tap();
    // A sleeping browser might deliver a tap before its midnight timer.
    await page.evaluate(() => clock('2028-03-01T00:00:00+09:00'));
    await answer('03-01').tap();
    assert.deepEqual(await stamps(), []);
    await close();
    await page.evaluate(() => clock('2028-02-29T12:00:00+09:00'));
    await show();
    await game.tap();
    await answer('03-01').tap();
    assert.deepEqual(await stamps(), [1]);
    await close();
    await page.reload();
    await boot();
    assert.deepEqual(await stamps(), [1]);
    await page.evaluate(() => clock('2028-03-01T00:00:00+09:00'));
    await show();
    await picker.selectOption('today');
    await game.tap();
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('quota'); }; });
    await answer('03-06').tap();
    assert.deepEqual(await stamps(), [1]);
    await close();
    await page.reload();
    await boot();
    await page.evaluate(() => clock('2028-03-01T09:00:00+09:00'));
    await show();
    await game.tap();
    await answer('03-06').tap();
    assert.deepEqual(await stamps(), [2]);
    await close();
    await show();
    await picker.selectOption('done');
    assert.equal(await page.locator('article').count(), 1);
    assert.equal(await game.count(), 0);
    await checkLayout();
    assert.equal(await page.evaluate(() => Object.keys(cd.core.saved.mktv || {}).length), 0);
    await close();
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('[PASS] market calendar touch, Korean and English, midnight, reload, offline save failures');
} finally { await browser.close(); }
