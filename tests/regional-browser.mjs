// Exercise the production search manager and the real DOM at phone width.
// The 3D renderer, outside map providers and device GPS are not needed.
import { launchRegionalBrowser } from './regional/browser.mjs';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

const root = resolve('public');
const read = file => readFileSync(file, 'utf8');
const html = read('index.html');
const modal = html.slice(html.indexOf('<div id="sw-srch"'), html.indexOf('<div id="oss-modal"'));
const srch = JSON.parse(read('public/data/streamer-shaders.json')).ui.srch;
const css = read('src/search/search.css');
const browser = await launchRegionalBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true });
  page.setDefaultTimeout(8000);
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  let offline = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'https://regional.test') return route.abort();
    const path = url.pathname;
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<meta charset="utf-8"><style>*{box-sizing:border-box}body{--tap:44px;--ink:white;--ink-2:white;--hint:lightblue;--muted:silver;background:#111;color:white}' +
        css + '</style><div id="where"></div>' + modal
    });
    if (path.includes('/energy/') || path.includes('/journey/')) return route.abort();
    if (path.includes('regional')) requests.push(path);
    if (offline && path.includes('regional-pages')) return route.fulfill({ status: 503 });
    if (path === '/src/road-name-roman.js') return route.fulfill({ path: path.slice(1) });
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + sep)) return route.abort();
    await route.fulfill({ path: file });
  });
  await page.goto('https://regional.test/');
  await page.evaluate(async srch => {
    const { default: make } = await import('/app-ext/search.js');
    const { romanizeKo } = await import('/src/road-name-roman.js');
    window.__i18n = { on: false };
    const { createSearchManager } = make({
      getSh: () => ({ ui: { srch } }), romanizeKo, ldJ: () => [], svJ() {},
      fmt: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''),
      matchTok: () => false, toChoseong: s => s, parseExternalMapInput: () => null, rankSearchMatch: () => 0,
      QUICK_JUMPS: [], KOREA_QUICK_JUMPS: [], NORTH_JUMPS: []
    });
    document.querySelector('#sw-srch').dataset.f = '';
    const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
    window.visits = [];
    const manager = createSearchManager({
      manifest: { origin, zones: [] }, st: { pos: { x: -157557, z: 319651 } },
      bridges: [], map: { pool: [], ext: () => ['', ''], preview: p => { window.preview = p; } },
      teleport: (...args) => window.visits.push(args)
    });
    manager.openModal();
  }, srch);
  const click = action => page.locator('[data-region="' + action + '"]').click();
  const first = page.locator('#sw-list [data-i="0"]');
  const inp = page.locator('#sw-inp');
  assert.equal(requests.length, 0);
  await click('menu');
  await page.locator('[data-region=school]').waitFor();
  assert.ok(requests.every(path => path.endsWith('.js')));
  await click('school');
  await first.waitFor();
  assert.match(await first.innerText(), /홍도분교장/);
  // Keep the menu and every result button alive across keyboard moves,
  // including both wrap directions. No guide reload or duplicate selection.
  const mark = requests.length;
  const results = page.locator('#sw-list [data-i]');
  const size = await results.count();
  assert.ok(size > 1);
  const stable = await page.locator('#sw-list').evaluateHandle(list => [...list.querySelectorAll('button')]);
  for (const [key, index] of [['ArrowUp', size - 1], ['ArrowDown', 0], ['ArrowDown', 1], ['ArrowUp', 0]]) {
    await inp.press(key);
    assert.deepEqual(await page.locator('#sw-list [data-i].a').evaluateAll(nodes =>
      nodes.map(node => Number(node.dataset.i))), [index]);
    assert.ok(await stable.evaluate(nodes => nodes.every(node => node.isConnected)));
  }
  await stable.dispose();
  assert.equal(requests.length, mark);
  assert.ok(requests.filter(p => p.includes('regional-pages')).length <= 3);
  await first.click();
  assert.match(await page.evaluate(() => window.preview.label), /홍도분교장/);
  await click('menu');
  await click('district:open');
  await page.locator('[data-region^="district:"]').filter({ hasText: '경북' }).click();
  await page.locator('[data-region^="district:"]').filter({ hasText: '울릉군' }).click();
  const directoryReads = requests.length;
  await page.locator('[data-region$=":museum"]').click();
  await first.waitFor();
  assert.match(await page.locator('#sw-list').innerText(), /독도박물관/);
  assert.match(await first.innerText(), /울릉군/);
  assert.ok(requests.length <= directoryReads + 3);
  await inp.fill('독도박물관');
  await first.filter({ hasText: '독도박물관' }).waitFor();

  assert.ok(!requests.some(path => path.includes('/access/')));
  const beforeAccess = requests.filter(p => p.includes('regional-pages')).length;
  await click('access:choose');
  await click('access:start:0');
  await first.filter({ hasText: '독도박물관' }).waitFor();
  await click('access:types');
  assert.equal(requests.filter(p => p.includes('regional-pages')).length, beforeAccess);
  await click('access:find:bus');
  await page.locator('[data-region="access:add:0"]').waitFor();
  const afterLookup = requests.filter(p => p.includes('regional-pages')).length;
  assert.ok(afterLookup > beforeAccess && afterLookup <= beforeAccess + 3);
  await click('access:radius:10000');
  await click('access:add:0');
  const second = page.locator('#sw-list [data-i="1"]');
  await second.waitFor();
  assert.match(await second.innerText(), /정류장/);
  await second.click();
  assert.ok(await page.evaluate(() => window.preview.x > 300000));
  await click('access:undo');
  await click('access:results');
  await first.filter({ hasText: '독도박물관' }).waitFor();
  assert.equal(requests.filter(p => p.includes('regional-pages')).length, afterLookup);
  await inp.fill('고성 약국');
  for (const region of ['강원 고성군', '경남 고성군']) {
    const choice = page.locator('[data-region^="scope:"]').filter({ hasText: region });
    await choice.tap();
    await first.filter({ hasText: region }).waitFor();
    assert.equal(await choice.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  }
  for (const text of ['경북 울릉군 독도박물관', '제주도/중앙약국', 'Ulleung / Dokdo']) {
    const label = text.startsWith('제주') ? '중앙약국' : '독도박물관';
    const before = requests.filter(p => p.includes('regional-pages')).length;
    await inp.fill(text);
    await first.filter({ hasText: label }).waitFor();
    assert.equal(requests.filter(p => p.includes('regional-pages')).length - before, 1);
    await first.tap();
    assert.ok((await page.evaluate(() => window.preview.label)).includes(label));
  }
  await inp.fill('Busan park');
  await first.filter({ hasText: '부산' }).waitFor();
  assert.match(await first.innerText(), /공원/);
  await inp.fill('Ulleung');
  await first.waitFor();
  assert.match(await first.innerText(), /울릉/);
  // A pause longer than the normal typing delay is common halfway
  // through a syllable. Only the final committed value should be read.
  const regionalReads = () => requests.filter(path => path.endsWith('regional-index.json')).length;
  const start = regionalReads();
  await inp.evaluate(el => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    for (const value of ['동', '동대', '동대ㄱ', '동대구']) {
      el.value = value;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
      const status = document.querySelector('#sw-list [role=status]');
      if (!status || (window.loading && status !== window.loading)) throw Error('Replaced pending controls');
      window.loading = status;
    }
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
  });
  await page.waitForTimeout(320);
  assert.equal(regionalReads(), start);
  await inp.evaluate(el => {
    el.value = '동대구역';
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    delete window.loading;
  });
  await first.filter({ hasText: '동대구역' }).waitFor();
  assert.equal(regionalReads(), start + 1);
  await inp.evaluate(el => {
    el.value = '한라산';
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
  });
  await first.filter({ hasText: '한라산' }).waitFor();
  await inp.evaluate(el => {
    el.value = '독도박물관';
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
  });
  await first.filter({ hasText: '독도박물관' }).waitFor();
  await page.waitForTimeout(300);
  assert.equal(regionalReads(), start + 3);
  assert.deepEqual(await page.evaluate(() => window.visits), []);

  await click('menu');
  offline = true;
  await click('bus');
  await page.locator('[data-region=retry]').waitFor();
  offline = false;
  await click('retry');
  await first.waitFor();
  assert.match(await first.innerText(), /추정 위치/);
  assert.equal(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  // A train timetable is local to the selected origin. Paging, switching
  // service days and going back must reuse this single bounded response.
  const stationRequests = [];
  let stationOffline = true;
  await page.route('**/korea/rail-links/*.json', route => {
    stationRequests.push(route.request().url());
    return stationOffline ? route.fulfill({ status: 503 }) : route.fallback();
  });
  await inp.fill('동대구역');
  await first.filter({ hasText: '동대구역' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await page.locator('[data-region="access:rail"]').waitFor();
  assert.equal(stationRequests.length, 0);
  await click('access:rail');
  await page.locator('#sw-list [role=alert]').waitFor();
  stationOffline = false;
  await click('access:rail');
  const targets = page.locator('[data-region^="access:railto:"]');
  await targets.first().waitFor();
  assert.equal(await targets.count(), 8);
  await click('access:railday:6');
  await page.locator('[data-region="access:railday:6"][aria-pressed=true]').waitFor();
  await click('access:railpage:1');
  await page.locator('[data-region="access:railpage:0"]').waitFor();
  const target = (await targets.first().innerText()).split(' (')[0];
  await targets.first().tap();
  await page.locator('[data-region="access:railadd"]').waitFor();
  assert.match(await page.locator('#sw-list').innerText(), /\d\d:\d\d → \d\d:\d\d/);
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:raillist');
  await page.locator('[data-region="access:railpage:0"]').waitFor();
  assert.ok((await targets.first().innerText()).startsWith(target));
  await targets.first().tap();
  await click('access:railadd');
  await second.filter({ hasText: target }).waitFor();
  await second.tap();
  assert.ok((await page.evaluate(() => window.preview.label)).includes(target));
  assert.equal(stationRequests.length, 2);
  assert.equal(stationRequests[0], stationRequests[1]);
  await click('access:results');
  await click('access:choose');
  await click('access:start:0');
  await click('access:rail');
  const changes = [];
  await page.route('**/korea/rail-inbound/*.json', route => {
    changes.push(route.request().url());
    return changes.length === 2 ? route.fulfill({ status: 503 }) : route.fallback();
  });
  await click('access:railx');
  await click('access:railxgroup:0');
  await page.locator('[data-region="access:railxdest:0"]').filter({ hasText: '가남역' }).tap();
  await page.locator('#sw-list [role=alert]').waitFor();
  await click('access:railxdest:0');
  const connection = page.locator('[data-region="access:railxadd:0"]');
  await connection.waitFor();
  assert.match(await connection.innerText(), /충주역.*05:37.*09:37.*10:52.*11:18/s);
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await connection.tap();
  await page.locator('#sw-list [data-i="2"]').filter({ hasText: '가남역' }).waitFor();
  assert.equal(changes.length, 3);
  assert.equal(changes[1], changes[2]);
  await click('access:results');
  await first.filter({ hasText: '동대구역' }).waitFor();
  await inp.fill('독도박물관');
  await click('close');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('[data-region=close]').count(), 0);
  assert.deepEqual(await page.evaluate(() => window.visits), []);
  assert.deepEqual(errors, []);
  console.log('Regional search, phone layout, preview, cancellation and retry passed');
} finally {
  await browser.close();
}
