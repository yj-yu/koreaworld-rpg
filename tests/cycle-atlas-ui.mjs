import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const executablePath = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const origin = 'http://localhost:19513';

async function run(en) {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true });
  const errors = [], requests = [];
  let reads = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  page.setDefaultTimeout(6500);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (url.origin !== origin) return route.abort();
    requests.push(path);
    if (path === '/') return route.fulfill({ contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><main style="width:270px"></main><script src="/i18n/i18n.js"></script>' });
    if (!/^\/[\w/-]+\.(?:js|json)$/.test(path)) return route.abort();
    if (path === '/data/cycle-atlas/sites.json') {
      reads++;
      if (reads === 1) return route.fulfill({ status: 503, body: '' });
      if (reads === 3) await gate;
    }
    const body = await readFile(new URL('../public' + path, import.meta.url));
    return route.fulfill({ contentType: path.endsWith('json') ? 'application/json' : 'text/javascript', body });
  });
  await page.goto(origin);
  await page.evaluate(async english => {
    if (english) await window.__i18n.enable();
    const { mount } = await import('/journey/trails/index.js');
    const ctx = {
      game: {}, current: () => true, active: () => 'rider',
      position: () => ({ lat: 33.206698, lon: 126.289424 }),
      t: key => window.__i18n.tr(key),
      navigate(lat, lon, name) { window.destination = { lat, lon, name }; return true; }
    };
    window.releaseList = mount(document.querySelector('main'), ctx);
  }, en);
  const button = ko => page.getByRole('button', { name: en ? dictionary[ko] : ko, exact: true });
  const dictionary = await page.evaluate(() => Object.fromEntries([
    '국토종주 자전거길 편의시설', '다시 시도', '코스 목록', '다음', '이전', '인증센터', '공기주입기',
  ].map(k => [k, window.__i18n.tr(k)])));
  const open = button('국토종주 자전거길 편의시설');
  await open.waitFor();
  assert(!requests.some(path => path.includes('/cycle-atlas/')));
  const oldFilters = await page.locator('select').elementHandles();
  await open.tap();
  await button('다시 시도').tap();
  for (const control of oldFilters) {
    assert(await control.evaluate(el => !el.isConnected && !el.onchange && !el.length));
    await control.dispose();
  }
  await page.locator('output').filter({ hasText: '1 - 5 / 729' }).waitFor();
  await button('다음').tap();
  assert.match(await page.locator('output').innerText(), /^6 - 10/);
  await button('이전').tap();
  await page.locator('select').selectOption('13');
  const search = page.locator('input[type=search]');
  await search.fill('송악산');
  await button('인증센터').tap();
  await button('공기주입기').tap();
  assert.equal(await page.locator('article').count(), 1);
  assert.equal(reads, 2);
  assert(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await page.locator('article button').tap();
  const pin = await page.evaluate(() => window.destination);
  assert(Math.abs(pin.lat - 33.206698) < 1e-7 && Math.abs(pin.lon - 126.289424) < 1e-7);
  const oldRoad = await page.locator('select').elementHandle();
  await button('코스 목록').tap();
  assert(await oldRoad.evaluate(el => !el.isConnected && !el.onchange && !el.length));
  await oldRoad.dispose();
  const pending = page.waitForRequest('**/data/cycle-atlas/sites.json');
  await open.tap();
  await pending;
  await button('코스 목록').tap();
  release();
  await open.waitFor();
  await page.evaluate(() => window.releaseList());
  assert.equal(await page.locator('article').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  await run(false);
  await run(true);
  console.log('Cycleway directory passed in Korean and English');
} finally {
  await browser.close();
}
