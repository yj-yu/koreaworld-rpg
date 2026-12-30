// node tests/trail-detail.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { launchBrowser } from '../scripts/trail-atlas/browser.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1050, height: 660 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  await page.route('https://detail.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0;background:#15293c}</style>' +
        ['panel', 'stops', 'detail'].map(key => '<link rel="stylesheet" href="/' + key + '.css">').join('') +
        '<section class="tr-panel"><main class="tr-body"></main></section>',
    });
    if (!/^\/[a-z-]+\.(css|js)$/.test(path)) return route.abort();
    return route.fulfill({
      contentType: path.endsWith('.css') ? 'text/css' : 'text/javascript',
      body: readFileSync(new URL('../public/trails' + path, import.meta.url)),
    });
  });
  await page.goto('https://detail.test/');
  await page.evaluate(async () => {
    const { detail } = await import('./detail.js');
    const { language } = await import('./dom.js');
    const { chain } = await import('./line.js');
    const { freshRange, savedPlans } = await import('./plan.js');
    const points = [[127, 36], [127.003, 36.002], [127.006, 36.001], [127.01, 36]];
    const lengthM = 1000;
    const section = {
      points, lengthM, ...chain(points, lengthM), gainM: 40, lossM: 60,
      profile: [100, 140, 110, 80], pavedM: 550, unpavedM: 100, stepsM: 40,
      stops: [{ id: 'n1', kind: 'shelter', name: '쉼터', en: 'Shelter',
        lat: 36.002, lon: 127.003, distanceM: 0, alongM: 350 }],
    };
    const leg = [lengthM, 0, 0, [0], 1, 0];
    const route = { id: 'r1', name: '둘레길', en: 'Coastal Trail', kind: 'hiking',
      legs: [leg, leg], pages: ['1234567890abcdef'] };
    window.mount = en => {
      window.panel?.destroy();
      const plans = savedPlans([route]);
      window.panel = detail({
        ui: language(en, s => s), plans, here: () => window.player || points[0],
        catalog: { regions: [['Province', 'County']] },
        choose: index => { window.choice = index; },
        depart(range, plan, here) {
          window.lastTrip = { range, lengthM: plan.lengthM, here };
        },
      }, { route }, 0, section, plans[0] || freshRange(lengthM));
      document.querySelector('.tr-body').replaceChildren(window.panel.root);
    };
    window.mount(true);
  });
  const range = page.locator('.tr-scrub');
  const edges = page.locator('.tr-edges button');
  const pace = page.locator('.tr-speed select');
  const save = page.locator('.tr-save');
  const go = page.locator('.tr-depart button');
  const selection = page.locator('.tr-estimate');
  const canvas = page.locator('.tr-plot canvas');
  await page.waitForFunction(() => document.querySelector('canvas').width > 300);
  assert.match(await selection.textContent(), /15 min/);
  await pace.selectOption('2');
  assert.match(await selection.textContent(), /30 min/);
  await range.press('ArrowRight');
  assert.equal(await range.inputValue(), '1');
  await page.locator('.tr-stop').click();
  assert.equal(await range.inputValue(), '350');
  await edges.first().click();
  assert.match(await selection.textContent(), /650 m/);
  await edges.nth(1).click();
  assert.match(await page.locator('.tr-plan [role=status]').textContent(), /50 m/);
  await page.locator('.tr-stops select').selectOption('rest');
  await edges.nth(2).click();
  assert.equal(await page.locator('.tr-stops select').inputValue(), 'rest');
  assert.equal(await canvas.count(), 1);
  assert.equal(await range.inputValue(), '650');
  await save.click();
  await page.evaluate(() => window.mount(true));
  assert.equal(await edges.nth(2).getAttribute('aria-pressed'), 'true');
  assert.match(await selection.textContent(), /650 m/);
  assert.equal(await save.textContent(), 'Remove saved');
  await save.click();
  assert.equal(await save.textContent(), 'Save route');
  await go.first().click();
  assert.deepEqual(await page.evaluate(() => [window.lastTrip.lengthM, window.lastTrip.here]), [650, false]);
  await go.last().click();
  assert.equal(await page.evaluate(() => window.lastTrip.here), true);
  await edges.last().click();
  assert.match(await selection.textContent(), /1.0 km/);
  await page.locator('.tr-leg-label select').selectOption('1');
  assert.equal(await page.evaluate(() => window.choice), 1);
  await page.evaluate(() => { window.player = [127, 36.02]; window.mount(true); });
  assert.equal(await go.last().isVisible(), false);
  assert.equal(await go.first().isVisible(), true);
  // The first vertex is within 1 km. Trimming the selection removes it.
  await page.evaluate(() => { window.player = [126.99, 36]; window.mount(true); });
  assert.equal(await go.last().isVisible(), true);
  await page.locator('.tr-stop').click();
  await edges.first().click();
  assert.equal(await go.last().isVisible(), false);
  await edges.last().click();
  assert.equal(await go.last().isVisible(), true);
  await page.evaluate(() => { window.player = [127, 38]; window.lastTrip = null; });
  await go.last().click();
  assert.equal(await page.evaluate(() => window.lastTrip), null);
  assert.equal(await go.last().isVisible(), false);
  await page.evaluate(() => { window.player = null; });
  for (const width of [1030, 766, 390, 320, 282]) {
    await page.setViewportSize({ width, height: 620 });
    for (const en of [false, true]) {
      await page.evaluate(en => window.mount(en), en);
      await page.waitForFunction(() => document.querySelector('canvas')?.clientHeight > 200);
      const overflow = await page.locator('.tr-body').evaluate(el => el.scrollWidth - el.clientWidth);
      assert.equal(overflow, 0, 'Horizontal overflow at ' + width);
    }
  }
  await page.evaluate(() => window.panel.destroy());
  assert.equal(await canvas.count(), 0);
  assert.deepEqual(errors, []);
  console.log('Section planning, save/reload, guidance and responsive layout passed.');
} finally {
  await browser.close();
}
