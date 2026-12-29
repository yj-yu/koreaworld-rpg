import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { districts } from '../public/journey/village-halls/catalog.js';

const host = 'http://localhost:19251';
const [chosen, delayed] = ['충남 홍성군', '충남 태안군'].map(n => districts.find(([label]) => label === n));
const [name, town, lat, lon] = JSON.parse(readFileSync(chosen[2])).rows[0];
const urlOf = d => '/data/village-halls/' + d[2].pathname.split('/').pop();
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  for (const english of [false, true]) {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 320, height: 640 } });
    page.setDefaultTimeout(6000);
    const errors = [], requests = [];
    let fail = true, release;
    const delay = new Promise(resolve => { release = resolve; });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin, host);
      if (pathname === '/') return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script>',
      });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname.startsWith('/data/village-halls/')) requests.push(pathname);
      if (pathname === urlOf(delayed)) await delay;
      if (pathname === urlOf(chosen) && fail) {
        fail = false;
        return route.fulfill({ status: 503, body: '' });
      }
      const mime = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({ contentType: mime, body: readFileSync(new URL('../public' + pathname, import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async ({ english, lat, lon }) => {
      if (english) await window.__i18n.enable();
      const { openVillageHalls } = await import('/journey/village-halls/view.js');
      window.calls = [];
      window.openHalls = () => openVillageHalls({
        toXZ: (y, x) => [x, y], position: { x: lon / 1e6, z: lat / 1e6 },
        mark: (...args) => window.calls.push(['mark', ...args]),
        travel: (...args) => window.calls.push(['travel', ...args]),
      });
      window.openHalls();
    }, { english, lat, lon });
    const dialog = page.locator('#village-halls[open]');
    const district = dialog.locator('select').first(), cards = dialog.locator('article');
    const press = (ko, en) => dialog.getByRole('button', { name: english ? en : ko, exact: true }).tap();
    assert.deepEqual(requests, []);
    await Promise.all([page.waitForRequest(host + urlOf(delayed)), district.selectOption(delayed[0])]);
    await district.selectOption(chosen[0]);
    release();
    await press('다시 시도', 'Retry');
    await cards.first().waitFor();
    assert.equal(await cards.count(), 4);
    assert.deepEqual(requests, [urlOf(delayed), urlOf(chosen), urlOf(chosen)]);
    assert(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    const nearest = cards.first();
    const initial = await nearest.locator('strong').innerText();
    await nearest.locator('button').first().evaluate(b => { window.stale = b.onclick; });
    await nearest.locator('button').last().tap();
    await page.evaluate(() => window.stale());
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    assert.notEqual(await nearest.locator('strong').innerText(), initial);
    await press('내 위치 기준', 'Use my location');
    await dialog.locator('select').nth(1).selectOption(town);
    await dialog.locator('input').fill(english ? 'Village Hall' : name);
    await nearest.locator('button').first().tap();
    await page.locator('#village-halls').waitFor({ state: 'detached' });
    await page.evaluate(() => window.openHalls());
    await district.selectOption(chosen[0]);
    await nearest.locator('.md-actions button').last().tap();
    await page.locator('#village-halls').waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.calls), ['mark', 'travel'].map(f => [f, lon / 1e6, lat / 1e6, name]));
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
