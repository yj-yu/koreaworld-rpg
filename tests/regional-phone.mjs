// Headless integration check with the actual phone modules, a fixed world
// origin and no external requests. Run separately from rendering benchmarks.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

const fixture = `<!doctype html>
  <meta name="viewport" content="width=device-width">
  <style>
    body{margin:0;background:#202f42;font:14px Arial}
    #ph{position:absolute;inset:0;container-type:inline-size}
    *{box-sizing:border-box}
  </style>
  <div id="ph"></div>`;

async function boot() {
  const { createPhone } = await import('/phone/phone.js');
  window.__god = { s:{ gift:true } };
  const G = window.__game = {
    manifest:{ origin:{ lat:34.316, lon:126.755, kx:90000, kz:111000 } },
    st:{ pos:{ x:0, z:0 }, mode:'walk' },
    map:{}, env:{}, renderer:{ domElement:document.createElement('canvas') },
    clockH: () => 10.5,
    ensureQuests: async () => ({ state:{ won:200 }, stats: () => ({}) }),
  };
  window.phone = await createPhone({
    G, THREE:{}, toast() {},
    safeTeleport: async (x, z) => Object.assign(G.st.pos, { x, z }),
  });
  phone.toggle(true);
}

async function verify(browser, english) {
  const page = await browser.newPage({
    viewport:{ width:english ? 320 : 360, height:680 },
    hasTouch:true, isMobile:true,
  });
  const errors = [], hits = [];
  const capture = async name => {
    if (!english && process.env.REGIONAL_PREVIEW) {
      await page.screenshot({ path:resolve(process.env.REGIONAL_PREVIEW, name + '.png') });
    }
  };
  page.on('pageerror', error => errors.push(error.message));
  let unblock;
  const gate = new Promise(resolve => { unblock = resolve; });
  await page.route('**/*', async route => {
    const { pathname, origin } = new URL(route.request().url());
    if (origin !== 'http://localhost') return route.abort();
    if (pathname === '/') return route.fulfill({ contentType:'text/html', body:fixture });
    const file = resolve('public', '.' + pathname);
    if (!file.startsWith(resolve('public') + sep) || !fs.existsSync(file))
      return route.fulfill({ status:404, body:'' });
    hits.push(pathname);
    if (pathname === '/journey/islands/index.js') await gate;
    return route.fulfill({ path:file });
  });
  await page.goto('http://localhost/');
  if (english) {
    await page.evaluate(async () => {
      const dict = await (await fetch('/i18n/en.json')).json();
      window.__i18n = { on:true, tr:key => dict[key] ?? key };
    });
  }
  await page.evaluate(boot);
  // Finish unrelated phone initialization before measuring a regional visit.
  await page.waitForLoadState('networkidle');
  const cdp = await page.context().newCDPSession(page);
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Runtime.getHeapUsage')).usedSize;
  }
  assert.ok(!hits.some(p => p.includes('/journey/regional/')));
  await page.locator('[data-folder="1"]').click();
  // Initialize Playwright's selector engine and the existing launcher first.
  await page.locator('[data-app="regional"]').waitFor();
  const before = await heap();
  await page.locator('[data-app="regional"]').click();

  async function visit(id) {
    await page.locator('[data-section="' + id + '"]').click();
    const view = page.locator('[data-travel="' + id + '"]:not([aria-busy])');
    await view.waitFor();
    if (id === 'trails') await view.locator('select').first().waitFor();
    if (id !== 'journal') assert.ok(await view.locator('select').count());
    const size = await page.locator('.ph-c').evaluate(el => el.scrollWidth - el.clientWidth);
    assert.ok(size <= 1, id + ' exceeds viewport by ' + size);
  }
  await visit('rural');
  await capture('rural');
  assert.ok(!hits.some(p => /journey\/(islands|trails)\/index|data\/trails/.test(p)));
  const pending = page.waitForRequest(r => r.url().endsWith('/journey/islands/index.js'));
  await page.locator('[data-section="islands"]').click();
  await pending;
  await visit('journal');
  unblock();
  assert.ok(!hits.includes('/journey/regional/planner.js'));
  const journal = page.locator('[data-travel="journal"]');
  const plan = () => journal.locator(':scope > button').click();
  await plan();
  const search = journal.locator('input[type="search"]:visible');
  await search.waitFor();
  assert.ok(!hits.includes('/journey/regional/outings.js'));
  const lang = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const byLabel = label => page.getByRole('button', { name:english ? lang[label] : label, exact:true });
  await byLabel('추천 일정 찾기').click();
  const kinds = journal.locator('select:has(option[value="delivery"])');
  await kinds.selectOption('delivery');
  await search.fill(english ? 'Wando' : '완도');
  const cards = journal.locator('article');
  assert.equal(await cards.count(), 1);
  assert.ok(await journal.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  assert.ok(!hits.some(p => p.includes('/data/trails/pack-')));
  await capture('delivery');
  await cards.first().locator('button').click();
  await journal.locator('svg').waitFor();
  assert.ok((await journal.locator('strong').first().innerText()).includes('3 / 8'));
  // Empty the list, then verify manual search also works after switching modes.
  const remove = journal.locator('button[aria-label^="' + (english ? 'Remove ' : '빼기 ') + '"]');
  for (let i = 0; i < 3; i++) await remove.first().click();
  // Compare a north-south detour without starting the checklist.
  assert.ok(!hits.includes('/journey/regional/shorter.js'));
  const original = ['rural:wando','rural:yanggu','rural:haenam','rural:hongcheon'];
  const storageKey = await page.evaluate(ids => {
    const key = Object.keys(localStorage).find(k => k.startsWith('seoulworld-rpg.journey.plan.v1.'));
    localStorage.setItem(key, JSON.stringify(ids));
    return key;
  }, original);
  const stored = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), storageKey);
  await plan();
  await plan();
  await byLabel('이동이 짧은 순서 찾기').click();
  await byLabel('이 순서로 저장').waitFor();
  assert.deepEqual(await stored(), original);
  assert.ok(await journal.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await byLabel('취소').click();
  assert.deepEqual(await stored(), original);
  await byLabel('이동이 짧은 순서 찾기').click();
  // A second tab starts this exact plan, so the plan key itself has
  // not changed. Saving the stale preview must not retire its progress.
  await byLabel('이 순서로 저장').waitFor();
  const activeKey = storageKey.replace('.plan.', '.active.');
  const checkpoint = {version:1, index:1, stops:original.map(id=>({id,name:id,suffix:''}))};
  await page.evaluate(([key,run])=>localStorage.setItem(key,JSON.stringify(run)),[activeKey,checkpoint]);
  await byLabel('이 순서로 저장').click();
  assert.deepEqual(await stored(), original);
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),activeKey),checkpoint);
  await byLabel('진행 종료').click();
  await byLabel('이동이 짧은 순서 찾기').click();
  await byLabel('이 순서로 저장').click();
  assert.deepEqual(await stored(), [original[0], original[2], original[1], original[3]]);
  for (let i = 0; i < 4; i++) await remove.first().click();
  await search.fill(english ? 'Wando' : '완도');
  const add = journal.locator('button[aria-label^="' + (english ? 'Add ' : '담기 ') + '"]');
  await add.first().click();
  await add.first().click();
  await search.fill(english ? 'Cheong' : '청산도');
  await add.first().click();
  await journal.locator('svg').waitFor();
  assert.ok(await journal.locator('strong').first().innerText().then(label => label.includes('3 / 8')));
  assert.ok(await journal.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await capture('itinerary');
  await plan();
  await plan();
  await journal.locator('svg').waitFor();
  // The saved route references a pier, not the centre of the island.
  // Routing closes the phone without teleporting or advancing a stop.
  await byLabel('길 안내').last().click();
  const pin = await page.evaluate(() => ({
    open: phone.open, pos: __game.st.pos, goal: __game.map.phoneGoal,
    label: document.querySelector('#ph-nav span').textContent,
  }));
  assert.equal(pin.open, false);
  assert.deepEqual(pin.pos, { x:0, z:0 });
  assert.equal(pin.label, english ? lang['청산도 도청항'] : '청산도 도청항');
  assert.equal(pin.goal.name, pin.label);
  assert.ok(Math.abs(pin.goal.x - (126.858309 - 126.755) * 90000) < .01);
  assert.ok(Math.abs(pin.goal.z - (34.316 - 34.180015) * 111000) < .01);
  await page.evaluate(() => phone.toggle(true));
  await plan();
  await journal.locator('svg').waitFor();
  await journal.locator('button[aria-label^="' + (english ? 'Remove ' : '빼기 ') + '"]').first().click();
  await byLabel('일정 시작').click();
  await journal.getByRole('button', { name:english ? lang['열기'] : '열기', exact:true }).click();
  await page.locator('[data-travel="islands"] select').first().waitFor();
  await byLabel('출발 항구로 빠른 이동').click();
  await page.waitForFunction(() => !window.phone.open);
  await page.evaluate(() => phone.toggle(true));
  await byLabel('방문 도장 찍기').click();
  const progress = page.locator('.ph-c > div > button').filter({ hasText:'1/2' });
  await progress.first().waitFor();
  await capture('progress');
  await progress.first().click();
  await byLabel('이어서 진행').click();
  const sailing = english ? lang['승선 후 빠른 이동'] : '승선 후 빠른 이동';
  await page.locator('[data-travel="islands"] button').filter({ hasText:sailing }).first().click();
  await page.waitForFunction(() => !window.phone.open);
  await page.evaluate(() => phone.toggle(true));
  await byLabel('하선하고 방문 기록').click();
  await page.getByRole('button').filter({ hasText:'2/2' }).first().click();
  await byLabel('일정 편집').click();
  await journal.locator('input[type="search"]').waitFor();
  await visit('trails');
  await capture('trails');
  assert.ok(!hits.some(p => /\/journey\/trails\/(?:detail|session|continuation|walk)\.js$/.test(p)));
  assert.ok(!hits.some(p => p.includes('/data/trails/') && !p.endsWith('/catalog.json')));
  await visit('islands');
  await capture('islands');
  await byLabel('항구 출발과 도착 보기').click();
  await byLabel('위치와 시간 새로고침').waitFor();
  await capture('departures');
  await byLabel('배편으로 돌아가기').click();
  await page.evaluate(() => phone.close());
  assert.equal(await page.locator('[data-travel]').count(), 0);
  const first = await heap();
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => phone.toggle(true));
    for (const id of ['trails', 'journal', 'rural', 'islands']) await visit(id);
    await page.evaluate(() => phone.close());
  }
  const last = await heap();
  console.log(english ? 'EN' : 'KO', 'phone heap deltas (bytes), first visit:', first - before,
    'three more visits:', last - first);
  // Start a real survey and walk while the handset is closed. Only the
  // ordinary one-second phone clock should feed this tracker's samples.
  await page.evaluate(() => phone.toggle(true));
  await visit('trails');
  const trails = page.locator('[data-travel="trails"]');
  await trails.locator('input[type="search"]').fill(english ? 'Olle Trail 6' : '올레길6');
  await trails.locator('button').filter({ hasText:english ? 'Olle Trail 6 1-1' : '올레길6 1-1' }).first().click();
  await byLabel('출발점으로 이동').click();
  await page.waitForFunction(() => !phone.open);
  await page.evaluate(async () => {
    const { activeTrip } = await import('/journey/trails/active.js');
    window.walk = activeTrip({ game: __game });
  });
  await page.waitForFunction(() => !!walk.state.last, null, { timeout: 4000 });
  await page.evaluate(() => {
    const p = walk.line.point(4), m = __game.manifest.origin;
    __game.st.pos.x = (p.lon - m.lon) * m.kx;
    __game.st.pos.z = (m.lat - p.lat) * m.kz;
  });
  await page.waitForFunction(() => walk.state.at >= 3, null, { timeout: 4000 });
  assert.equal(await page.evaluate(() => phone.open), false);
  assert.deepEqual(errors, []);
  await page.close();
}

// GitHub's Linux test workers supply Chrome without the Playwright browser cache.
const chrome = process.env.RURAL_CHROME;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  await verify(browser, false);
  await verify(browser, true);
} finally {
  await browser.close();
}
