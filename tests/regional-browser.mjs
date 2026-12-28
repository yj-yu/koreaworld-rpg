import { checkCurrentRadius } from './regional/current-radius.mjs';
import { islandTrip } from './regional/island-trip.mjs';
import { checkShoreArrival } from './regional/shore-arrival.mjs';
import { ruralRide, ruralTransfer } from './regional/local-bus.mjs';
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
      getSh: () => ({ ui: { srch } }), romanizeKo, ldJ: () => window.saved || [], svJ(k, rows) { window.saved = rows; },
      fmt: (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''),
      matchTok: () => false, toChoseong: s => s, parseExternalMapInput: () => null, rankSearchMatch: () => 0,
      QUICK_JUMPS: [], KOREA_QUICK_JUMPS: [], NORTH_JUMPS: []
    });
    document.querySelector('#sw-srch').dataset.f = '';
    const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
    window.visits = [];
    const manager = window.search = createSearchManager({
      manifest: { origin, zones: [] }, st: window.state = { mode: 'walk', pos: { x: -157557, z: 319651 } },
      bridges: [], map: { pool: [], ext: () => ['', ''], preview: (p, close, trip) => { window.preview = p; window.takeTrip = trip; } },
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
  const firstPark = await first.innerText();
  await click('scope:0:next');
  await page.locator('[data-region="scope:0:prev"]').waitFor();
  assert.notEqual(await first.innerText(), firstPark);
  assert.match(await first.innerText(), /부산/);
  await click('scope:0:prev');
  await first.filter({ hasText: firstPark.split('\n')[0] }).waitFor();
  assert.equal(await first.innerText(), firstPark);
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
  await inp.fill('');
  await click('menu');
  assert.ok(!requests.some(p => p.includes('regional-initials')));
  // The same short prefix has thousands of destinations. Moving while
  // browsing must not reorder the previous page or keep a stale cursor.
  await inp.fill('ㅈㅇ');
  const nextName = page.locator('[data-region="names:next"]');
  await nextName.waitFor();
  const nameRows = page.locator('#sw-list [data-i]');
  const originalNames = await nameRows.allInnerTexts();
  assert.equal(originalNames.length, 14);
  await click('names:next');
  await page.locator('[data-region="names:prev"]').waitFor();
  assert.notDeepEqual(await nameRows.allInnerTexts(), originalNames);
  await click('names:prev');
  await nextName.waitFor();
  assert.deepEqual(await nameRows.allInnerTexts(), originalNames);
  assert.equal(await page.locator('[data-region="names:prev"]').count(), 0);
  const beforeInitials = requests.length;
  await inp.fill('울릉군 / ㄷㄷㅂㅁㄱ');
  await first.filter({ hasText: '독도박물관' }).waitFor();
  const initials = requests.slice(beforeInitials);
  assert.equal(initials.filter(p => p.includes('regional-initials')).length, 1);
  assert.ok(!initials.some(p => p.includes('regional-index')));
  assert.ok(initials.filter(p => p.includes('regional-pages')).length <= 3);
  const boards = [];
  await page.route('**/korea/bus-links/*.json', route => {
    boards.push(route.request().url());
    return boards.length === 1 ? route.fulfill({ status: 503 }) : route.fallback();
  });
  await inp.fill('평창버스터미널');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await page.locator('[data-region="access:bus"]').waitFor();
  assert.equal(boards.length, 0);
  await click('access:bus');
  await page.locator('#sw-list [role=alert]').waitFor();
  await click('access:bus');
  const nextStop = page.locator('[data-region^="access:busnext:"]').filter({ hasText: '하2리' });
  await nextStop.tap();
  await page.locator('[data-region="access:busadd"]').waitFor();
  assert.match(await page.locator('#sw-list').innerText(), /333/);
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:buspage:0');
  await nextStop.tap();
  await click('access:busadd');
  await second.filter({ hasText: '하2리' }).waitFor();
  assert.equal(boards.length, 2);
  assert.equal(boards[0], boards[1]);
  const coaches = [];
  await page.route('**/korea/coach-links/*.json', route => {
    coaches.push(route.request().url());
    return coaches.length === 2 ? route.fulfill({ status: 503 }) : route.fallback();
  });
  await click('access:undo');
  await click('access:coach');
  await page.locator('[data-region="access:coachfrom:0"]').filter({ hasText: '평창' }).tap();
  await page.locator('#sw-list [role=alert]').waitFor();
  await click('access:coachfrom:0');
  await click('access:coachto:3');
  await page.locator('[data-region="access:coachadd"]').waitFor();
  const details = await page.locator('#sw-list').innerText();
  assert.match(details, /평창 → 영월/);
  assert.match(details, /영월삼거리/);
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:coachpage:0');
  await click('access:coachto:3');
  await click('access:coachadd');
  await page.locator('#sw-list [data-i="2"]').filter({ hasText: '영월' }).waitFor();
  assert.equal(coaches.length, 3);
  assert.equal(coaches[1], coaches[2]);
  await click('access:results');
  await inp.fill('남해군 체육시설');
  await page.locator('#sw-list [data-i]').filter({ hasText: '남해스포츠파크' }).first().waitFor();
  await inp.fill('남해군 문화시설');
  await first.filter({ hasText: '남해문화센터' }).waitFor();
  assert.match(await first.innerText(), /경남 남해군/);
  assert.equal(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  await click('close');
  // Explicitly keep one route across a real trip. A new region query
  // can then add a distant destination without persisting the result list.
  await inp.fill('');
  assert.equal(await page.locator('[data-region="access:tripresume"]').count(), 0);
  await click('menu');
  await inp.fill('평창버스터미널');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await click('access:tripkeep');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  await first.tap();
  await page.evaluate(() => window.takeTrip());
  assert.equal(await page.evaluate(() => window.search.open), false);
  const savedBefore = await page.evaluate(() => JSON.stringify(window.saved));
  await page.evaluate(() => window.search.openModal(''));
  const resumedReads = requests.filter(path => path.endsWith('.json')).length;
  await click('access:tripresume');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  assert.equal(requests.filter(path => path.endsWith('.json')).length, resumedReads);
  await inp.fill('독도박물관');
  await first.filter({ hasText: '독도박물관' }).waitFor();
  await click('access:choose');
  await click('access:tripchoose');
  await click('access:tripadd:0');
  await second.filter({ hasText: '독도박물관' }).waitFor();
  await click('access:link');
  await click('access:linkleg:0');
  await page.locator('#sw-list').filter({ hasText: '직행버스를 찾지 못했습니다' }).waitFor();
  await click('access:back');
  await click('access:tripedit');
  await click('access:tripup:1');
  await click('access:tripapply');
  await first.filter({ hasText: '독도박물관' }).waitFor();
  await click('access:tripkeep');
  await click('access:tripreplace');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('access:tripresume');
  await second.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:tripclear');
  await page.locator('[data-region="access:tripkeep"]').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  assert.equal(await page.locator('[data-region="access:tripresume"]').count(), 0);
  assert.equal(await page.evaluate(() => JSON.stringify(window.saved)), savedBefore);
  await click('menu');
  await inp.fill('평창버스터미널');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await click('access:tripkeep');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  await inp.fill('강릉역');
  await first.filter({ hasText: '강릉역' }).waitFor();
  await click('access:choose');
  await click('access:tripchoose');
  await click('access:tripadd:0');
  const beforeTrain = stationRequests.length;
  await click('access:train');
  await click('access:trainleg:0');
  await page.locator('[data-region="access:trainpair:0"]').filter({ hasText: '평창역 → 강릉역' }).waitFor();
  await click('access:trainday:6');
  await click('access:trainpair:0');
  await page.locator('[data-region="access:trainadd"]').waitFor();
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:trainhour:7');
  await page.locator('#sw-list').filter({ hasText: '선택 시각 이후 출발하는 열차가 없습니다' }).waitFor();
  await click('access:trainhour:0');
  await click('access:trainadd');
  await second.filter({ hasText: '평창역' }).waitFor();
  assert.equal(stationRequests.length, beforeTrain + 2);
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('access:tripresume');
  await click('access:link');
  await click('access:linkleg:0');
  await page.locator('[data-region="access:linkpair:0"]').filter({ hasText: '강릉' }).waitFor();
  await click('access:linkpair:0');
  await page.locator('[data-region="access:linkadd:0"]').waitFor();
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:linkadd:0');
  await second.filter({ hasText: '평창' }).waitFor();
  assert.equal(await page.evaluate(() => JSON.stringify(window.saved)), savedBefore);
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('access:tripresume');
  await click('access:tripclear');
  await ruralRide({ page, click, inp, first, savedBefore });
  await ruralTransfer({ page, click, inp, first, savedBefore });
  await islandTrip({ page, inp, click, first });
  await checkShoreArrival({ page, click, first, read });
  await page.evaluate(() => window.search.openModal(''));
  // A walking start must not change the preview, flight, links or recent pin.
  const starts = JSON.parse(read('data/places/island-starts.json'));
  const [isle, x, z, [dx, dz]] = starts.filter(r => Array.isArray(r[3]))
    .sort((a, b) => b[0].length - a[0].length)[0];
  await inp.fill('');
  await click('menu');
  await inp.fill(isle);
  const landing = page.locator('#sw-list [data-i]').filter({ hasText: isle }).filter({ hasText: '도보 도착점' }).first();
  await landing.tap();
  assert.deepEqual(await page.evaluate(() => [window.preview.x, window.preview.z]), [x, z]);
  const reads = requests.length;
  const last = () => page.evaluate(() => window.visits.at(-1).slice(0, 2));
  await page.evaluate(() => window.takeTrip());
  assert.deepEqual(await last(), [x + dx, z + dz]);
  assert.deepEqual(await page.evaluate(() => window.saved[0].slice(3, 5)), [x, z]);
  await page.evaluate(() => window.search.visit(window.saved[0], 'offline'));
  assert.deepEqual(await last(), [x + dx, z + dz]);
  await page.evaluate(() => {
    window.state.mode = 'fly';
    return window.search.visit(window.saved[0]);
  });
  assert.deepEqual(await last(), [x, z]);
  await page.evaluate(() => {
    window.state.mode = 'walk';
    return window.search.visit(window.saved[0], 'link');
  });
  assert.deepEqual(await last(), [x, z]);
  assert.equal(requests.length, reads);
  await checkCurrentRadius(page, click, requests);
  // Reload the same destination with the real dictionary and observer.
  // The search label opts out of global DOM translation.
  await page.evaluate(() => { delete window.__i18n; });
  await page.addScriptTag({ url: '/i18n/i18n.js' });
  await page.evaluate(async () => {
    await window.__i18n.enable();
    window.search.openModal('');
  });
  await click('menu');
  await inp.fill(isle);
  const message = 'Walking arrival point is about ' + Math.round(Math.hypot(dx, dz)) + ' m from the pin';
  const translated = page.locator('#sw-list [data-i] [translate=no]').filter({ hasText: message }).first();
  await translated.waitFor();
  assert.equal(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  assert.deepEqual(errors, []);
  console.log('Regional search, phone layout, preview, cancellation and retry passed');
} finally {
  await browser.close();
}
