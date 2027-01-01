// node tests/trail-stop-list.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchBrowser } from '../scripts/trail-atlas/browser.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 270, height: 600 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://stops.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0;background:#102137}</style><link rel="stylesheet" href="/stops.css">',
    });
    if (!/^\/[a-z-]+\.(css|js)$/.test(path)) return route.abort();
    return route.fulfill({
      contentType: path.endsWith('.css') ? 'text/css' : 'text/javascript',
      body: readFileSync(new URL('../public/trails' + path, import.meta.url)),
    });
  });
  await page.goto('https://stops.test/');
  await page.evaluate(async () => {
    const { stopList } = await import('./stop-list.js');
    const { language } = await import('./dom.js');
    const stops = Array.from({ length: 9 }, (_, i) => ({
      id: 'n' + i, name: '', en: '', kind: 'bench', alongM: i * 100, distanceM: i,
    }));
    Object.assign(stops[2], { name: '샘터', en: 'Spring', kind: 'drinking_water' });
    Object.assign(stops[3], { name: '전망대', en: '<img>Rock', kind: 'viewpoint' });
    Object.assign(stops[4], { name: '산마루', en: 'A'.repeat(42) });
    window.mount = (reverse, en) => {
      window.seeks = [];
      const ui = language(en, () => 'Peak');
      const range = { loM: 100, hiM: 800, cursorM: 150 };
      const view = stopList({ stops, lengthM: 1000 }, ui, reverse, m => {
        window.seeks.push(m);
        window.refresh({ cursorM: m });
      });
      window.refresh = change => view.update(Object.assign(range, change)).map(row => row.markM);
      view.root.addEventListener('change', () => { window.pins = window.refresh(); });
      document.body.replaceChildren(view.root);
      window.pins = window.refresh();
    };
    window.mount(false, true);
  });

  const rows = page.locator('.tr-stop');
  const more = page.locator('.tr-stop-more');
  const filter = page.locator('select');
  assert.deepEqual(await page.evaluate(() => window.pins), [100, 200, 300, 400, 500, 600, 700, 800]);
  assert.equal(await rows.count(), 5);
  assert.equal(await rows.first().locator('.tr-stop-mark').textContent(), '0 m');
  assert.match(await rows.nth(1).textContent(), /Spring.*quality unverified.*Off route 2 m/);
  assert.equal(await page.locator('img').count(), 0);
  assert.match(await rows.nth(2).textContent(), /<img>Rock/);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 270);
  await more.click();
  assert.equal(await rows.count(), 8);
  assert.equal(await more.isVisible(), false);
  assert.equal(await rows.nth(5).evaluate(el => el === document.activeElement), true);
  await rows.last().click();
  assert.equal(await rows.last().getAttribute('aria-current'), 'location');
  assert.equal(await rows.count(), 8);
  await filter.selectOption('services');
  assert.deepEqual(await page.evaluate(() => window.pins), [200]);
  assert.equal(await rows.count(), 1);
  assert.deepEqual(await page.evaluate(() => window.seeks), [800]);
  assert.deepEqual(await page.evaluate(() => window.refresh({ loM: 250 })), []);
  assert.match(await page.locator('.tr-stop-items').textContent(), /No matching stops/);
  await filter.selectOption('rest');
  assert.equal(await rows.count(), 5);
  assert.equal(await rows.first().locator('.tr-stop-mark').textContent(), '150 m');

  await page.evaluate(() => window.mount(true, false));
  assert.deepEqual(await page.evaluate(() => window.pins), [200, 300, 400, 500, 600, 700, 800]);
  await filter.selectOption('services');
  assert.equal(await rows.first().locator('.tr-stop-mark').textContent(), '700 m');
  assert.match(await rows.first().textContent(), /샘터.*수질 미확인/);
  await rows.first().press('Enter');
  assert.deepEqual(await page.evaluate(() => window.seeks), [800]);
  assert.deepEqual(errors, []);
  console.log('Stop list filtering, focus, range selection and reverse seeking passed.');
} finally {
  await browser.close();
}
