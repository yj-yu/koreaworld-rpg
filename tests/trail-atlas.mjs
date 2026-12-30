// node tests/trail-atlas.mjs
// Exercise the actual panel and checked-in data, offline. Only the surrounding
// game state, coordinate conversion and teleport are replaced.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchBrowser } from '../scripts/trail-atlas/browser.mjs';

const host = 'https://trails.test';
const html = `<!doctype html><html lang="en"><style>
  body { margin: 0; background: #0b1a2b; }
  #sw-srch { display: grid; place-items: center; height: 100vh; }
</style>
<div id="sw-srch"><div class="sw-card"><button data-trails>Open</button></div></div></html>`;
const browser = await launchBrowser();
async function gate(event, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), 12000);
  });
  try {
    await Promise.race([event.promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 790 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let catalogs = 0, sections = 0;
  const stale = Promise.withResolvers();
  const blocked = Promise.withResolvers();
  const settled = Promise.withResolvers();
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (url.origin !== host) return route.abort();
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    const asset = /^\/trails\/[a-z-]+\.(js|css)$/.exec(path);
    const data = /^\/data\/trails\/(index|[a-f0-9]{16})\.json$/.exec(path);
    if (!asset && !data) return route.fulfill({ status: 404 });
    const body = readFileSync(new URL('../public' + path, import.meta.url));
    if (asset) return route.fulfill({
      contentType: asset[1] === 'css' ? 'text/css' : 'text/javascript', body,
    });
    if (data[1] === 'index') {
      if (++catalogs === 1) return route.fulfill({ status: 503 });
    } else {
      if (++sections === 1) return route.fulfill({ status: 503 });
      if (sections === 3) {
        blocked.resolve();
        await stale.promise;
        try {
          await route.fulfill({ contentType: 'application/json', body });
        } finally {
          settled.resolve();
        }
        return;
      }
    }
    return route.fulfill({ contentType: 'application/json', body });
  });
  await page.goto(host);
  await page.evaluate(async () => {
    const { mount } = await import('/trails/atlas.js');
    const { activeTrip } = await import('/trails/trip.js');
    const root = document.querySelector('#sw-srch');
    const old = { x: 4, z: 7, label: 'Previous pin' };
    const map = { dest: old };
    const xz = (lat, lon) => [(lon - 127) * 90000, (36 - lat) * 111195];
    const ll = (x, z) => [36 - z / 111195, 127 + x / 90000];
    const [x, z] = xz(33.1, 125);
    const st = { pos: { x, z }, tpFrom: null };
    const calls = [], toasts = [];
    const layers = window.__mapLayers = [];
    let dispose, disposals = 0;
    window.state = () => ({
      active: activeTrip(map)?.handle.id || null, restored: map.dest === old,
      layers: layers.length, calls, toasts, disposals,
      inert: root.querySelector('.sw-card').inert,
    });
    root.querySelector('[data-trails]').onclick = () => {
      const close = () => dispose();
      dispose = mount({
        root, map, st, xz, ll, close, romanizeKo: () => 'Route', toChoseong: s => s,
        onDispose() { disposals++; },
        onToast(message) { toasts.push(message); },
        async go(target, reason) {
          const [label, , kind, x, z] = target;
          calls.push({ label, kind, reason, x, z });
          st.tpFrom = st.pos;
          st.pos = { x, z };
          close();
          return { ok: true };
        },
      });
    };
  });
  const state = () => page.evaluate(() => window.state());
  const open = page.locator('[data-trails]');
  const card = page.locator('.tr-card').first();
  const back = page.locator('.tr-top button').first();
  const retry = page.getByRole('button', { name: 'Retry' });
  const panel = page.locator('.tr-panel');
  const detail = page.locator('.tr-detail');
  const focus = locator => locator.evaluate(el => document.activeElement === el);

  assert.equal(catalogs, 0);
  assert.equal(sections, 0);
  await open.click();
  await retry.waitFor();
  assert.equal((await state()).inert, true);
  assert.equal(catalogs, 1);
  await retry.click();
  await card.waitFor();
  assert.equal(catalogs, 2);
  assert.equal(sections, 0, 'Browsing must not prefetch route pages');
  assert.equal(await focus(back), true);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await focus(back), false);
  assert.equal(await panel.evaluate(el => el.contains(document.activeElement)), true);
  await page.keyboard.press('Tab');
  assert.equal(await focus(back), true);
  const search = page.locator('.tr-query');
  const matches = () => panel.locator('.tr-card').evaluateAll(cards => cards.map(c => c.dataset.route));
  await search.fill('연천군 평화누리길');
  const spaced = await matches();
  assert.ok(spaced.length > 0, 'The checked-in index includes Yeoncheon trails');
  await search.fill('연천군평화누리길');
  assert.deepEqual(await matches(), spaced);
  await search.fill('');
  assert.equal(catalogs, 2);
  assert.equal(sections, 0, 'Filtering must not prefetch section pages');
  await card.press('Enter');
  await retry.waitFor();
  assert.equal(sections, 1);
  await retry.click();
  await detail.waitFor();
  assert.equal(sections, 2);
  assert.equal(await page.locator('.tr-depart button').last().isVisible(), false);
  await page.locator('.tr-scrub').press('ArrowRight');
  assert.equal(await page.locator('.tr-scrub').inputValue(), '1');
  await page.evaluate(() => {
    document.activeElement.blur();
    window.gameKey = false;
    window.addEventListener('keydown', e => { if (e.key === 'w') window.gameKey = true; });
  });
  await page.keyboard.press('w');
  assert.equal(await page.evaluate(() => window.gameKey), false);
  await page.keyboard.press('Escape');
  await card.waitFor();
  assert.equal(await focus(card), true);
  assert.equal(await panel.locator('canvas').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await panel.count(), 0);
  assert.equal(await focus(open), true);
  assert.equal((await state()).inert, false);

  await page.keyboard.press('w');
  assert.equal(await page.evaluate(() => window.gameKey), true);

  // Hold a real section response past disposal. A subsequent panel must keep
  // its own view and must not receive the previous request's result or error.
  await open.click();
  await card.click();
  await page.getByText('Loading section', { exact: true }).waitFor();
  await gate(blocked, 'Expected a fresh section request after reopening');
  await page.getByRole('button', { name: 'Close' }).click();
  assert.equal(await panel.count(), 0);
  await open.click();
  await card.waitFor();
  stale.resolve();
  await gate(settled, 'Late response was not released');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  assert.equal(await panel.count(), 1);
  assert.equal(await detail.count(), 0);
  assert.equal(await retry.count(), 0);
  assert.equal(await card.isVisible(), true);
  assert.equal((await state()).disposals, 2);

  // Travel to the selected origin, install one live guide after the dialog
  // closes, then stop it from a fresh panel. The previous map pin must survive.
  const id = await card.getAttribute('data-route');
  await card.click();
  await detail.waitFor();
  const index = await page.locator('.tr-leg-label select').inputValue();
  await page.locator('.tr-depart .tr-start-guide').click();
  await page.waitForFunction(() => !!window.state().active);
  assert.equal(await panel.count(), 0);
  const trip = await state();
  assert.equal(trip.calls.length, 1);
  const [call] = trip.calls;
  assert.equal(call.kind, 'p');
  assert.equal(call.reason, 'trail');
  assert.ok(Number.isFinite(call.x) && Number.isFinite(call.z));
  assert.equal(trip.active, id + '/' + index);
  assert.equal(trip.layers, 1);
  assert.equal(trip.restored, false);
  assert.equal(trip.disposals, 3);
  assert.ok(trip.toasts.length);

  await open.click();
  await card.waitFor();
  const stop = page.getByRole('button', { name: 'Stop guidance' });
  assert.ok(await stop.isVisible());
  assert.match(await page.locator('.tr-active span').textContent(), /Remaining/);
  await stop.press('Enter');
  assert.equal(await stop.count(), 0);
  assert.equal(await focus(back), true);
  const stopped = await state();
  assert.equal(stopped.layers, 0);
  assert.equal(stopped.active, null);
  assert.equal(stopped.restored, true);
  await page.keyboard.press('Escape');
  assert.equal(await focus(open), true);
  assert.equal(await panel.count(), 0);
  assert.equal((await state()).disposals, 4);
  assert.equal(sections, 4);
  assert.deepEqual(errors, []);
  console.log('Atlas retries, keyboard focus, stale close, departure and guidance cleanup passed.');
} finally {
  await browser.close();
}
