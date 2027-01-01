// Offline replay of the same dialogs used by the map.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const origin = 'http://localhost:19227';
try {
  for (const english of [false, true]) {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 320, height: 640 } });
    page.setDefaultTimeout(6000);
    const urls = [], errors = [];
    let fail = true, release;
    const pending = new Promise(resolve => { release = resolve; });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, origin);
      const path = url.pathname;
      urls.push(path);
      if (path === '/') return route.fulfill({
        contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script>',
      });
      if (!/^\/[\w/-]+\.(?:js|css|json)$/.test(path)) return route.abort();
      if (path === '/data/daily-markets/gg.json') await pending;
      if (fail && path === '/data/daily-markets/cn.json') {
        fail = false;
        return route.fulfill({ status: 503, body: '' });
      }
      const mime = path.endsWith('.css') ? 'text/css' : path.endsWith('.json') ? 'application/json' : 'text/javascript';
      return route.fulfill({ contentType: mime, body: await readFile(new URL('../public' + path, import.meta.url)) });
    });
    await page.goto(origin);
    await page.evaluate(async en => {
      if (en) await window.__i18n.enable();
      const { openMarketDirectory } = await import('/journey/market-directory.js');
      window.calls = [];
      const options = {
        position: { x: 127.499057, z: 36.100468 },
        toXZ: (lat, lon) => [lon, lat],
        mark: (...args) => window.calls.push(['mark', ...args]),
        travel: (...args) => window.calls.push(['travel', ...args]),
      };
      window.start = () => openMarketDirectory(options);
      await window.start();
    }, english);
    const button = (ko, en) => page.getByRole('button', { name: english ? en : ko, exact: true });
    const daily = () => button('상설시장 찾기', 'Find permanent markets').tap();
    const dialog = page.locator('#daily-markets[open]');
    const region = dialog.locator('select').first();
    const pages = () => urls.filter(path => path.startsWith('/data/daily-markets/'));
    assert(!urls.some(path => path.includes('/daily-markets/')));
    await daily();
    await region.waitFor();
    assert.deepEqual(pages(), []);
    await Promise.all([page.waitForRequest(origin + '/data/daily-markets/gg.json'), region.selectOption('경기')]);
    await region.selectOption('충남');
    release();
    await button('다시 시도', 'Retry').tap();
    const cards = dialog.locator('article');
    await cards.first().waitFor();
    assert.equal(await cards.count(), 6);
    const target = '/data/daily-markets/cn.json';
    assert.deepEqual(pages(), ['/data/daily-markets/gg.json', target, target]);
    await cards.first().locator('button').first().evaluate(el => { window.detached = el.onclick; });
    const selects = dialog.locator('select');
    await selects.nth(1).selectOption('금산군');
    await selects.nth(2).selectOption('1');
    await selects.nth(3).selectOption('8');
    await cards.first().waitFor();
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await page.evaluate(() => window.detached());
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    await selects.nth(3).selectOption('0');
    await dialog.locator('input').fill(english ? 'Geumsan Fresh Ginseng' : '금산 수삼');
    await cards.first().locator('button').first().tap();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.calls), [['mark', 127.499057, 36.100468, '금산수삼시장']]);
    await page.evaluate(() => window.start());
    await daily();
    await dialog.locator('.md-switch').tap();
    await page.locator('#market-directory[open] article').first().waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 1);
    assert.equal(pages().length, 3);
    // Reopen in the same turn, before the browser dispatches the previous close event.
    await page.evaluate(() => {
      document.querySelector('#market-directory').close();
      return window.start();
    });
    await page.locator('#market-directory[open] article').first().waitFor();
    await daily();
    await region.selectOption('충남');
    await cards.first().locator('button').last().tap();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.calls.at(-1)), ['travel', 127.499057, 36.100468, '금산수삼시장']);
    // A former five-day market's alternate spelling must still open its
    // actual pin from the permanent market directory, in both languages.
    for (const [area, query, pin] of [
      ['제주', '중문５일시장', ['mark', 126.423947, 33.250583, '중문오일시장']],
      ['전남', '완도오일장', ['mark', 126.748019, 34.31617, '완도전통시장(구 완도5일시장)']],
    ]) {
      await page.evaluate(() => window.start());
      await daily();
      await region.selectOption(area);
      await dialog.locator('input').fill(query);
      await cards.first().waitFor();
      assert.equal(await cards.count(), 1);
      await cards.first().locator('button').first().tap();
      await dialog.waitFor({ state: 'detached' });
      assert.deepEqual(await page.evaluate(() => window.calls.at(-1)), pin);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
