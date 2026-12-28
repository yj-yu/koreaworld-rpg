// Local handset fixture adapted from tests/regional-phone.mjs. Intercept both
// URLs so the review runs without a world stream or external network access.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const before = '5a12dff80b6ceed6738263a121680309968df91c';
const after = '89b567c6e82fbb44f21fed8edb905f5fdf55e39b';
const root = resolve('public');
const phoneCSS = readFileSync('src/ui/ui.css', 'utf8').replaceAll('\r\n','\n');
const position = phoneCSS.slice(phoneCSS.indexOf('#ph {\n  position: fixed'), phoneCSS.indexOf('@media (prefers-reduced-motion: reduce) { #ph'));
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>*{box-sizing:border-box}body{margin:0;background:#18202b;font:14px Arial}${position}</style>
<div id="ph"></div>`;

async function boot(key) {
  const { createPhone } = await import('/phone/phone.js');
  const { piers } = await import('/journey/islands/piers.js');
  const { lines, stateAt } = await import('/harbours/service.js');
  const { PORTS } = await import('/harbours/ports.js');
  window.__god = { s: { gift: true } };
  const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
  const p = piers[key];
  // The phone reads the real game service lines. Stand in for the streamed
  // quays with attached counter transforms, without loading ship geometry.
  const ports = lines.flatMap(l => [l.a, l.b].map((id, e) => {
    const { name, at: [x, z] } = PORTS[id];
    return { id, name, l, e, ok: true, quay: { pl: { x, z, s: 0, c: 1 }, at: { counter: [12, 1, 4] } } };
  }));
  const G = window.__game = {
    manifest: { origin }, map: {}, env: {}, renderer: { domElement: document.createElement('canvas') },
    st: { mode: 'walk', pos: { x: (p.lon-origin.lon)*origin.kx, z: (origin.lat-p.lat)*origin.kz } },
    clockH: () => 10.5, ensureQuests: async () => ({ state: { won: 200 }, stats: () => ({}) }),
    harbours: { ports, goes: () => true, now: l => stateAt(l, l.shift+10) },
  };
  const phone = await createPhone({ G, THREE: {}, toast() {}, safeTeleport: async () => false });
  phone.toggle(true);
}

export async function run({ page, url, side, capture, device }) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const view = '/journey/islands/view.js';
  const revision = side === 'before' ? before : after;
  const code = execFileSync('git', ['-c', 'maintenance.auto=false', 'show', revision + ':public' + view]);
  await page.route('**/*', async route => {
    const request = new URL(route.request().url());
    if (request.origin !== new URL(url).origin) return route.abort();
    if (request.pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (request.pathname === view) return route.fulfill({ contentType: 'text/javascript', body: code });
    const file = resolve(root, '.' + request.pathname);
    if (!file.startsWith(root + sep) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: file });
  });
  await page.clock.setFixedTime(new Date('2026-12-28T10:30:00+09:00'));
  for (const english of [false, true]) for (const key of ['yeosu', 'jeo']) {
    await page.goto(url);
    if (english) {
      await page.addScriptTag({ url: '/i18n/i18n.js' });
      await page.evaluate(() => window.__i18n.enable());
    }
    await page.evaluate(boot, key);
    const press = async selector => {
      const el = page.locator(selector);
      if (device === 'mobile') await el.tap();
      else await el.click();
    };
    await press('[data-folder="1"]');
    await press('[data-app="regional"]');
    await press('[data-section="islands"]');
    const panel = page.locator('[data-travel="islands"]:not([aria-busy])');
    const heading = panel.locator('h3').first();
    await heading.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await heading.evaluate(el => {
      const scroller = el.closest('.ph-c');
      const tabs = scroller.querySelector('nav');
      scroller.scrollTop += el.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom - 8;
    });
    const select = panel.locator('select').first();
    assert.equal(await select.inputValue(), key);
    const gates = panel.locator('p').filter({ hasText: english ? 'In-game ticket booth' : '게임 속 매표소' });
    const count = Number(key === 'jeo') + Number(side === 'after');
    assert.equal(await gates.count(), count);
    const buttons = panel.locator('button').filter({ hasText: english ? 'Directions to ticket booth' : '매표소 길 안내' });
    assert.equal(new Set(await buttons.allTextContents()).size, count);
    assert.ok(await page.locator('.ph-c').evaluate(n => n.scrollWidth <= n.clientWidth + 1));
    assert.ok(await panel.evaluate(n => n.scrollWidth <= n.clientWidth + 1));
    assert.ok(await heading.evaluate(el => {
      const tabs = el.closest('.ph-c').querySelector('nav');
      return el.getBoundingClientRect().top >= tabs.getBoundingClientRect().bottom;
    }));
    assert.ok(await buttons.evaluateAll(els => els.every(el => {
      const panel = el.closest('.ph-c').getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return rect.height >= 44 && rect.top >= panel.top && rect.bottom <= panel.bottom;
    })));
    // The mobile tap highlight is transient and is not part of the review.
    if (device === 'mobile') await page.waitForTimeout(550);
    await capture(key + (english ? '-en' : ''), '#ph');
  }
  assert.deepEqual(errors, []);
}
