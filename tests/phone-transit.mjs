// Mobile phone, real station list and map. Simulate the wallet and record the game's travel calls.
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
  const at = h => page.clock.setFixedTime(new Date(Date.UTC(2026, 10, 23, h - 9)));
  await at(12);
  const marker = await page.evaluate(async () => {
    const { createPhone } = await import('/phone/phone.js');
    const { stations } = await (await fetch('/data/subway-stations.json')).json();
    const { origin } = await (await fetch('/chunks/manifest.json')).json();
    for (const s of stations) {
      s.x = (s.lon - origin.lon) * origin.kx;
      s.z = (origin.lat - s.lat) * origin.kz;
    }
    const { x, z } = stations.find(s => s.id === 'seoul-stn');
    const cityHall = stations.find(s => s.id === 'city-hall');
    window.moveToCityHall = () => Object.assign(window.__game.st.pos, { x: cityHall.x, z: cityHall.z });
    window.__god = { s: { gift: true } }; // Already received the one-time phone credit.
    const state = { won: 20000 };
    const record = window.record = { state, ridden: [], plans: [], debits: [] };
    const q = { state, stats: () => state, addWon(amount) {
      if (state.won + amount < 0) return false;
      record.debits.push(amount);
      state.won += amount;
      return true;
    } };
    const network = { stations, rideTo: s => record.ridden.push(s.id), openPlanner: arg => record.plans.push(arg) };
    const G = window.__game = { st: { pos: { x, y: 0, z }, mode: 'walk' }, manifest: { origin },
      clockH: () => new Date().getUTCHours() + 9, ensureSubway: async () => network,
      ensureQuests: async () => q, quests: q, renderer: { domElement: document.createElement('canvas') } };
    window.phone = await createPhone({ G, toast: msg => { record.toast = msg; } });
    await Promise.all([import('/lib/kpass.js'), import('/lib/kr-life-economy.js')]);
    window.phone.go('sub');
    const end = stations.find(s => s.id === 'ov-113');
    return `#ph-sm circle[cx="${Math.round(end.x)}"][cy="${Math.round(end.z)}"]`;
  });
  const choose = async () => {
    await page.locator('#ph-q').fill('회현');
    await page.locator('#ph-l .row').filter({ hasText: '회현' }).tap();
  };
  const snapshot = () => page.evaluate(() => ({ ...window.record, kp: JSON.parse(localStorage.getItem('seoulworld-rpg.kpass.v1')) }));
  const ride = page.getByRole('button', { name: t.smRide, exact: true });
  const plan = page.getByRole('button', { name: '대중교통 길찾기', exact: true });
  const reopen = async () => {
    await page.waitForFunction(() => !document.querySelector('#ph.stowing, #ph.pending'));
    await page.evaluate(() => window.phone.go('sub'));
    if (!await ride.isVisible()) await choose();
  };
  // The English timetable is translated after each refresh. The browser
  // must not also anchor the translated rows after we restore scrollTop.
  await page.evaluate(async () => { await import('/i18n/i18n.js'); await window.__i18n.enable(); });
  const board = page.locator('#ph .ph-c');
  const english = page.getByRole('button', { name: 'Transit directions', exact: true }).first();
  await english.waitFor();
  await board.evaluate(c => { c.scrollTop = 300; });
  const y = await board.evaluate(c => c.scrollTop);
  assert.ok(y > 0);
  await page.clock.runFor(2200);
  assert.equal(await board.evaluate(c => c.scrollTop), y, 'English departures scrolled on refresh');
  await page.evaluate(() => window.__i18n.disable());
  await board.evaluate(c => { c.scrollTop = 0; });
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

  // Station list, immediate free transfer, a new paid ride on the map, then insufficient funds.
  for (const [mode, hour, rides, charges] of [['sub', 12, 1, 1], ['smap', 12, 2, 1], ['smap', 13, 3, 2], ['empty', 14, 3, 2]]) {
    await at(hour);
    await page.waitForFunction(() => !document.querySelector('#ph.stowing, #ph.pending'));
    await page.evaluate(mode => {
      if (mode === 'empty') window.record.state.won = 0;
      window.phone.go(mode === 'smap' ? 'smap' : 'sub');
    }, mode);
    if (mode === 'smap') {
      // The map is redrawn when the phone's lazy data arrives.
      await page.locator(marker).tap();
    } else if (!await ride.isVisible()) await choose();
    await ride.tap();
    const result = await snapshot();
    assert.deepEqual(result.ridden, Array(rides).fill('ov-113'));
    assert.deepEqual(result.debits, Array(charges).fill(-1550));
    assert.equal(result.state.won, mode === 'empty' ? 0 : 20000 - 1550 * charges);
    assert.deepEqual(result.kp.trips.map(([paid]) => paid), result.debits.map(d => -d));
    assert.equal(result.kp.won, 1550 * charges);
  }
  // A different origin must retire the focused action, even with the same destination.
  await reopen();
  await plan.focus();
  const previous = await plan.evaluateHandle(button => button);
  await page.evaluate(() => window.moveToCityHall());
  await page.clock.runFor(1100);
  assert.ok(await previous.evaluate(button => !button.isConnected), 'old directions button survived an origin change');
  await previous.dispose();
  await plan.tap();
  assert.deepEqual((await snapshot()).plans.at(-1), { from: 'city-hall', to: 'ov-113' });
  assert.deepEqual(errors, []);
  console.log('[PASS] phone route preview, station list, map, transfer, K-pass and insufficient funds');
} finally { await browser.close(); }
