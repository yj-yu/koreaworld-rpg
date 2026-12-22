// Mobile phone with the capital network and the platform departure clock.
// Only the fare gate can issue a ticket, even when viewing directions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('public');
const { t } = JSON.parse(fs.readFileSync(path.join(root, 'data/phone.json'), 'utf8'));
const chrome = '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (fs.existsSync(chrome) ? chrome : undefined) });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route('**/*', route => {
    const u = new URL(route.request().url()), file = path.resolve(root, '.' + u.pathname);
    if (u.origin !== 'http://localhost') return route.abort();
    if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body class="mb-touch mb-port"><div id=where>서울</div>' });
    return file.startsWith(root + path.sep) ? route.fulfill({ path: file }) : route.abort();
  });
  await page.goto('http://localhost/');
  await page.clock.install();
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 10, 23, 3))); // noon KST
  const { marker, exit, count } = await page.evaluate(async () => {
    const { createPhone } = await import('/phone/phone.js');
    const { capitalNetwork } = await import('/metro/capital-network.js');
    const { createMetroWalk } = await import('/metro/metro-walk.js');
    const city = capitalNetwork(await (await fetch('/data/subway-stations.json')).json());
    const { stations, services } = city;
    const { origin } = await (await fetch('/chunks/manifest.json')).json();
    for (const s of stations) {
      s.x = (s.lon - origin.lon) * origin.kx;
      s.z = (origin.lat - s.lat) * origin.kz;
      s.y = 0;
      const [lat, lon] = s.exits?.[0] || [s.lat, s.lon];
      s.exitX = (lon - origin.lon) * origin.kx;
      s.exitZ = (origin.lat - lat) * origin.kz;
    }
    const pos = { x: 0, y: 0, z: 0 };
    window.moveToStation = id => {
      const s = stations.find(s => s.id === id);
      Object.assign(pos, { x: s.exitX, z: s.exitZ });
    };
    window.moveToStation('seoul-stn');
    window.__god = { s: { gift: true } }; // Already received the one-time phone credit.
    const state = { won: 20000 };
    const record = window.record = { state, ridden: [], plans: [], debits: [] };
    const q = { state, stats: () => state, addWon(amount) {
      if (state.won + amount < 0) return false;
      record.debits.push(amount);
      state.won += amount;
      return true;
    } };
    // No scene is rendered. The real timetable still requires each original station object.
    const { departures } = createMetroWalk({ stations, services, origin, ground: () => 0, T: { Vector3: class {} },
      interact: () => ({ metroQuote: () => ({ closed: window.serviceClosed }) }) });
    const network = { ...city, departures, rideTo: s => record.ridden.push(s.id), openPlanner: arg => record.plans.push(arg) };
    const G = window.__game = { st: { pos, mode: 'walk' }, manifest: { origin }, map: {}, traffic: {},
      clockH: () => new Date().getUTCHours() + 9, ensureSubway: async () => network,
      ensureQuests: async () => q, quests: q, renderer: { domElement: document.createElement('canvas') } };
    window.phone = await createPhone({ G, toast: msg => { record.toast = msg; } });
    await Promise.all([import('/lib/kpass.js'), import('/lib/kr-life-economy.js')]);
    window.phone.go('sub');
    const end = stations.find(s => s.id === 'ov-113');
    return { marker: `#ph-sm circle[cx="${Math.round(end.x)}"][cy="${Math.round(end.z)}"]`,
      exit: [end.exitX, end.exitZ], count: stations.length };
  });
  assert.ok(count >= 661, 'the live capital network includes the stations beyond Seoul');
  const choose = async () => {
    await page.locator('#ph-q').fill('회현');
    await page.locator('#ph-l .row').filter({ hasText: '회현' }).tap();
  };
  const snapshot = () => page.evaluate(() => ({ ...window.record, kp: JSON.parse(localStorage.getItem('seoulworld-rpg.kpass.v1')) }));
  const navigate = page.getByRole('button', { name: t.navTo, exact: true });
  const plan = page.getByRole('button', { name: '대중교통 길찾기', exact: true });
  const openApp = async id => {
    await page.waitForFunction(() => !document.querySelector('#ph.stowing, #ph.pending'));
    await page.evaluate(id => window.phone.go(id), id);
  };
  const reopen = async () => {
    await openApp('sub');
    if (!await navigate.isVisible()) await choose();
  };
  // The English timetable is translated after each refresh. The browser
  // must not also anchor the translated rows after we restore scrollTop.
  // Hold the dictionary across a live update. A premature translation used
  // to cache a romanization of the boarding message for the rest of the game.
  const boarding = page.locator('#ph .ph-c').getByText('승차 가능', { exact: true }).first();
  await boarding.waitFor();
  let readable;
  await page.route('**/i18n/en.json', async route => {
    await page.clock.runFor(1100);
    readable = await boarding.isVisible();
    await route.fallback();
  }, { times: 1 });
  await page.evaluate(async () => { await import('/i18n/i18n.js'); await window.__i18n.enable(); });
  assert.equal(readable, true, 'the platform keeps its Korean message until the dictionary arrives');
  const board = page.locator('#ph .ph-c');
  const departures = board.locator('.card').first();
  const english = page.getByRole('button', { name: 'Transit directions', exact: true }).first();
  await english.waitFor();
  await board.getByText('Board now', { exact: true }).first().waitFor();
  // Resolve and read the visible element in one browser task. A handle to
  // the previous second's detached scroll area always reports zero.
  const scroll = top => page.evaluate(value => {
    const area = document.querySelector('#ph .ph-c');
    if (value !== undefined) area.scrollTop = value;
    return area.scrollTop;
  }, top);
  const y = await scroll(300);
  assert.ok(y > 0);
  await page.clock.runFor(2200);
  assert.equal(await scroll(), y, 'English departures scrolled on refresh');
  await page.evaluate(() => window.__i18n.disable());
  await scroll(0);
  await board.getByText(t.subLive, { exact: true }).waitFor();
  assert.ok((await departures.textContent()).includes(t.inStn.split('{f}')[0]), 'payment happens at the gate');
  await choose();
  await plan.tap();
  // The phone rebuilds its departure board every second. Keep the same
  // endpoints through a keyboard pause and a press that crosses a refresh.
  await reopen();
  await plan.focus();
  const focused = await plan.evaluateHandle(button => {
    const state = { button, blurred: false };
    button.addEventListener('blur', () => { state.blurred = true; }, { once: true });
    return state;
  });
  await page.clock.runFor(1100);
  assert.ok(await plan.evaluate(el => el === document.activeElement), 'directions lost focus on refresh');
  assert.ok(await focused.evaluate(({ button, blurred }) =>
    button === document.activeElement && (!button.moveBefore || !blurred)), 'directions button was replaced or blurred');
  await focused.dispose();
  await page.keyboard.press('Enter');
  await reopen();
  await plan.hover();
  await page.mouse.down();
  await page.clock.runFor(1100);
  await page.mouse.up();
  const preview = await snapshot();
  assert.deepEqual(preview.plans, Array(3).fill({ from: 'seoul-stn', to: 'ov-113' }));
  assert.equal(preview.kp, null);
  assert.deepEqual(preview.debits, []);
  assert.deepEqual(preview.ridden, []);

  // Walking directions go to the entrance. Route planning starts with the selected destination.
  await openApp('smap');
  await page.locator(marker).tap();
  await navigate.tap();
  assert.deepEqual(await page.evaluate(() => {
    const { x, z } = window.__game.map.phoneGoal;
    return [x, z];
  }), exit);
  await plan.tap();
  const mapPreview = await snapshot();
  assert.deepEqual(mapPreview.plans.at(-1), { to: 'ov-113' });
  assert.equal(mapPreview.state.won, 20000);

  // A player with an empty wallet can still plan from Yeoncheon, outside the old network.
  await page.evaluate(() => { window.moveToStation('osm-368636150'); window.record.state.won = 0; });
  await openApp('sub');
  await departures.getByText(/전곡/).first().waitFor();
  assert.match(await departures.textContent(), /연천역/);
  await page.evaluate(() => { window.serviceClosed = true; });
  await page.clock.runFor(1100);
  await departures.getByText(t.busOff, { exact: true }).waitFor();
  assert.doesNotMatch(await departures.textContent(), /전곡/);
  await plan.tap();
  assert.deepEqual((await snapshot()).plans.at(-1), { from: 'osm-368636150' });
  await page.evaluate(() => { window.serviceClosed = false; window.moveToStation('seoul-stn'); });
  // A different origin must retire the focused action, even with the same destination.
  await reopen();
  await plan.focus();
  const previous = await plan.evaluateHandle(button => button);
  await page.evaluate(() => window.moveToStation('city-hall'));
  await page.clock.runFor(1100);
  assert.ok(await previous.evaluate(button => !button.isConnected), 'old directions button survived an origin change');
  await previous.dispose();
  await plan.tap();
  assert.deepEqual((await snapshot()).plans.at(-1), { from: 'city-hall', to: 'ov-113' });

  // An active platform clock must not overwrite road arrivals or a regional board.
  await openApp('bus');
  const bus = board.locator('.card').filter({ hasText: t.busModel }).first();
  await bus.locator('.bus-time').first().waitFor();
  await bus.getByRole('button', { name: /노선/ }).tap();
  await page.clock.runFor(1100);
  await bus.getByRole('button', { name: t.busHide }).waitFor();
  await page.evaluate(async () => {
    const { loadRegional } = await import('/journey/transit-panel.js');
    const { lat, lon } = (await loadRegional()).stations.find(s => s.id === 'kr-s2601-119');
    const { origin } = window.__game.manifest;
    Object.assign(window.__game.st.pos, { x: (lon - origin.lon) * origin.kx, z: (origin.lat - lat) * origin.kz });
  });
  await openApp('sub');
  await departures.getByText('서면', { exact: true }).waitFor();
  await page.locator('#ph-q').fill('해운대');
  await page.locator('#ph-l').getByText('해운대역', { exact: true }).tap();
  const result = await snapshot();
  assert.deepEqual(result.plans.at(-1), { from: 'kr-s2601-119', to: 'kr-s2602-203' });
  assert.equal(result.kp, null);
  assert.deepEqual(result.debits, []);
  assert.deepEqual(result.ridden, []);
  assert.equal(result.state.won, 0);
  // Use the real directions module for both the raw and expanded capital
  // network. A route may set navigation only, never move or charge the rider.
  await page.addStyleTag({ path: 'src/subway.css' });
  const panel = await page.evaluate(async () => {
    const { createPanel, loadRegional } = await import('/journey/transit-panel.js');
    const game = window.__game, city = await game.ensureSubway();
    const raw = await (await fetch('/data/subway-stations.json')).json();
    const host = document.createElement('div');
    document.body.append(host);
    const nav = [], moves = [];
    let closed = 0;
    game.phone = async () => ({ setNav: place => nav.push(place) });
    game.safeTeleport = (...args) => { moves.push(args); };
    game.npc = { advClock: time => moves.push(time) };
    const pos = { ...game.st.pos };
    const collect = async (data, paths) => {
      const view = await createPanel(host, data, () => {}, () => { closed++; view.hide(); });
      const records = [];
      for (const [target, current, action] of paths) {
        view.show(target, game.manifest.origin, city.stations, current);
        const fields = host.querySelectorAll('.tp-stops select');
        const buttons = [...host.querySelectorAll('.tp-actions button')];
        records.push({ from: fields[1].value, to: fields[3].value, count: fields[1].length,
          cities: [fields[0].value, fields[2].value],
          info: host.querySelector('.tp-info').textContent, buttons: buttons.map(b => b.textContent) });
        await buttons[action].onclick();
      }
      view.remove();
      return records;
    };
    const [regional, preview, incheon] = await collect(raw, [
      [{ to: 'kr-s2602-203' }, { id: 'busan68' }, 0],
      [{ from: 'kr-i26k6-8001', to: 'kr-i26k6-8005' }, null, 1],
      [{ from: 'kr-s2801-3107', to: 'kr-s2801-3124' }, null, 1],
    ]);
    // A station-to-stop walk has no bus ride. Check both directions of
    // every link, including transfers between opposite sides of a road.
    const region = await loadRegional();
    const paths = region.walks.flatMap(([a, b]) => [[{ from: a, to: b }, null, 1], [{ from: b, to: a }, null, 0]]);
    const walks = await collect(city, paths);
    const ulsan = region.stations.filter(s => s.gu === '울산' && s.region === 'busan');
    const [mixed] = await collect(city, [[{ from: 'kr-i26k6-8018', to: 'USB194019016' }, null, 1]]);
    const view = await createPanel(host, city, () => {}, () => {});
    const show = target => view.show(target, game.manifest.origin, city.stations);
    show({ from: 'kr-i26k6-8023', to: 'kr-i26k6-8001' });
    const [startCity, startStop, endCity, endStop] = host.querySelectorAll('.tp-stops select');
    const shared = ulsan.filter(s => [startStop, endStop].every(field =>
      [...field.options].some(option => option.value === s.id))).length;
    const cities = [startCity.value, endCity.value];
    // Both patterns of Jeju 102 serve this stop. Show each direction once,
    // even when the selected text takes more than one line.
    show({ from: 'JEB406001568', to: 'JEB406001567' });
    const shown = () => [startStop, endStop].map(field => {
      const value = field.parentElement.querySelector('.tp-value');
      const rect = field.getBoundingClientRect(), display = value?.getBoundingClientRect();
      return { text: value?.textContent, option: field.selectedOptions[0].text,
        fits: rect.width > 0 && rect.height >= 44 && value?.getAttribute('aria-hidden') === 'true'
          && value.scrollWidth <= value.clientWidth
          && value.scrollHeight <= value.clientHeight && display.height === rect.height
          && display.width === rect.width && display.top === rect.top && display.left === rect.left
          && getComputedStyle(value).pointerEvents === 'none' };
    });
    const outward = shown();
    host.querySelector('.tp-swap').click();
    const reversed = shown();
    startStop.value = 'JEB405002101';
    startStop.dispatchEvent(new Event('change'));
    const changed = shown()[0];
    const invalid = ['rail-9', { from: 'rail-9' }, { to: 'missing' }].map(target => {
      show({ from: 'seoul-stn', to: 'ov-113' });
      return show(target) === false && host.querySelector('.tp-panel').hidden;
    });
    show({ from: 'seoul-stn', to: 'seoul-stn' });
    const same = host.querySelector('.tp-summary').textContent;
    view.remove();
    await window.__i18n.enable();
    const [capital] = await collect(city, [[{ from: 'seoul-stn', to: 'ov-113' }, null, 1]]);
    const guided = { closed, nav: [...nav], moves: [...moves], pos, after: { ...game.st.pos } };
    // The global translator runs after insertion. Keep the original Korean
    // in a romanised name instead of translating it a second time.
    const english = await createPanel(host, raw, () => {}, () => {});
    english.show({ from: 'JEB406001568', to: 'JEB406001567' }, game.manifest.origin, city.stations);
    await Promise.resolve();
    const bilingual = [...host.querySelectorAll('.tp-stops select')].map(el =>
      [el.selectedOptions[0].text, el.nextElementSibling.textContent]);
    english.remove();
    const [englishWalk] = await collect(city, [[{ from: 'kr-i26k6-8023', to: 'USB193012313' }, null, 1]]);
    // A bus trip starting at the platform still has its travel action.
    const from = 'USB196015416', to = 'USB196040205';
    const { lat, lon } = region.stations.find(s => s.id === from);
    const o = game.manifest.origin;
    Object.assign(game.st.pos, { x: (lon - o.lon) * o.kx, z: (o.lat - lat) * o.kz });
    const [bus] = await collect(city, [[{ from, to }, null, 0]]);
    bus.moves = moves;
    return { labels: { outward, reversed, changed }, regional, preview, incheon, capital, walks, invalid, same,
      bus, shared, cities, mixed, englishWalk, bilingual,
      stopName: nav.at(-1).name, ...guided };
  });
  const { outward, reversed, changed } = panel.labels;
  assert.deepEqual(reversed, [...outward].reverse());
  assert.match(outward[0].text, /무릉리 사장동.*모슬포/);
  assert.match(outward[1].text, /무릉리 사장동.*제주버스터미널/);
  for (const { text, option, fits } of [...outward, changed]) {
    assert.equal(text, option);
    assert.ok(fits);
  }
  for (const { text } of outward) assert.equal(text.match(/제주 102/g)?.length, 1);
  assert.match(changed.text, /제주국제공항/);
  for (const i of [1, 3]) {
    const [option, display] = panel.bilingual[i];
    assert.equal(display, option);
    assert.match(display, /[A-Za-z].*\(무릉리 사장동\)/);
  }
  assert.equal(panel.regional.from, 'kr-s2601-119');
  assert.equal(panel.regional.to, 'kr-s2602-203');
  assert.deepEqual(panel.regional.buttons, ['출발역 길안내', '도착역 길안내']);
  assert.match(panel.regional.info, /탑승과 결제/);
  assert.deepEqual(panel.nav[0], { name: '서면', x: 183648.4, z: 267346.6 });
  assert.match(panel.preview.info, /탑승할 수 없는/);
  assert.equal(panel.incheon.count, 88);
  assert.equal(panel.incheon.to, 'osm-5809225533');
  assert.equal(panel.nav[2].name, '인천시청');
  assert.equal(panel.capital.count, count);
  assert.deepEqual(panel.capital.buttons, ['Guide to origin', 'Guide to destination']);
  assert.deepEqual([panel.nav.at(-1).x, panel.nav.at(-1).z], exit);
  assert.ok(panel.walks.length >= 28);
  for (const link of panel.walks) {
    assert.deepEqual(link.buttons, ['출발지 길안내', '도착지 길안내'], link.from + ' → ' + link.to);
    assert.doesNotMatch(link.info, /탑승과 결제/);
    assert.equal(link.cities[0], link.cities[1], link.from + ' → ' + link.to);
  }
  assert.equal(panel.shared, 6, 'Ulsan stops on the Donghae line appear in both regions');
  assert.deepEqual(panel.cities, ['ulsan', 'busan']);
  assert.deepEqual(panel.mixed.cities, ['ulsan', 'ulsan']);
  assert.deepEqual(panel.mixed.buttons, ['출발역 길안내', '도착지 길안내']);
  assert.equal(panel.nav.length, panel.walks.length + 5);
  assert.deepEqual(panel.invalid, [true, true, true]);
  assert.equal(panel.same, '출발지와 목적지가 같습니다.');
  assert.deepEqual(panel.englishWalk.buttons, ['Guide to origin', 'Guide to destination']);
  assert.equal(panel.stopName, 'Taehwagang, stop 1');
  assert.deepEqual(panel.bus.buttons, ['Travel this route', 'Jump to destination']);
  assert.equal(panel.bus.moves.length, 2);
  assert.ok(Array.isArray(panel.bus.moves[0]) && panel.bus.moves[1] > 0, 'bus ride advances the clock');
  assert.equal(panel.closed, panel.walks.length + 5);
  assert.deepEqual(panel.pos, panel.after);
  assert.deepEqual(panel.moves, []);
  assert.deepEqual((await snapshot()).debits, []);
  assert.deepEqual((await snapshot()).ridden, []);
  assert.deepEqual(errors, []);
  console.log('[PASS] capital platforms, bus arrivals, regional directions, map, focus and no phone fare');
} finally { await browser.close(); }
