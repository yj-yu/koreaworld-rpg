import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { enter, tour } from '../design-principle/shadow-troupe.mjs';

const browser = await chromium.launch(process.env.CHROMIUM_PATH ?
  { executablePath: process.env.CHROMIUM_PATH } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  for (const [width, mobile, en] of [[320, true, false], [1200, false, true]]) {
    const page = await browser.newPage({ viewport: { width, height: 720 }, isMobile: mobile, hasTouch: mobile });
    const errors = [];
    let loaded = false;
    page.on('pageerror', e => errors.push(e.stack || e.message));
    await page.route('**/*', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') return route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
        '<script src="/i18n/i18n.js"></script><body></body>' });
      if (!/^\/[\w/-]+\.(?:css|json|js)$/.test(path)) return route.abort();
      if (path.startsWith('/journey/troupe/')) loaded = true;
      return route.fulfill({
        contentType: path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json',
        body: readFileSync(new URL('../public' + path, import.meta.url)),
      });
    });
    await page.goto('http://localhost:19355/');
    await enter(page, en);
    assert.equal(loaded, false);
    await tour(page, true, async id => {
      const root = page.locator(id === 'calendar' ? '#culture-calendar' : '#shadow-troupe');
      assert.ok(await root.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id);
    });
    assert.ok(loaded);
    await page.locator('#open-shadow-troupe').click();
    const dialog = page.locator('#shadow-troupe');
    await dialog.locator('.st-nav button').nth(2).click();
    // A change may arrive before the browser dispatches the details toggle.
    const route = await dialog.locator('.st-atlas').evaluate(panel => {
      panel.open = true;
      const city = panel.querySelector('select');
      city.value = 'mill';
      city.dispatchEvent(new Event('change', { bubbles: true }));
      const label = panel.querySelector('canvas').getAttribute('aria-label');
      panel.open = false;
      return label;
    });
    assert.deepEqual(errors, []);
    assert.match(route, / → /);
    await dialog.locator('.st-ticket summary').click();
    const saved = dialog.locator('.st-ticket textarea').first();
    const before = await saved.inputValue();
    assert.ok(before.startsWith('STT1|pine|') && before.includes('go:bridge'));
    await dialog.locator('.st-ticket textarea').last().fill(before + '|bad');
    await dialog.locator('.st-ticket > button').first().click();
    assert.equal(await saved.inputValue(), before);
    await dialog.locator('.st-ledger summary').click();
    await dialog.locator('.st-ledger button').click();
    assert.equal(await saved.inputValue(), before.slice(0, before.lastIndexOf('|')));
    await dialog.locator('.st-ticket textarea').last().fill(before);
    await dialog.locator('.st-ticket > button').first().click();
    await dialog.locator('.st-ticket .st-record button').first().click();
    assert.equal(await saved.inputValue(), before);
    await dialog.locator('.st-nav button').nth(1).click();
    const current = dialog.locator('.st-scripts textarea').first();
    assert.equal(await current.inputValue(), 'STC1/pines/-/');
    await dialog.locator('.st-playhouse > select').selectOption('0');
    assert.equal(await current.inputValue(), 'STC1/ferry/0/EENEEEES/');
    await dialog.locator('.st-nav button').first().click();
    const canvas = dialog.locator('.st-rehearsal canvas');
    await canvas.scrollIntoViewIfNeeded();
    const rect = await canvas.boundingBox();
    const move = (x, y) => page.mouse.move(rect.x + x * rect.width / 800, rect.y + y * rect.height / 450, { steps: 4 });
    await move(400, 220);
    await page.mouse.down();
    await move(482, 265);
    await page.mouse.up();
    const status = dialog.locator('.st-rehearsal > output');
    assert.match(await status.innerText(), /★★★/);
    await dialog.locator('.st-replay summary').click();
    const code = dialog.locator('.st-replay textarea').first();
    assert.equal(await code.inputValue(), 'STP1/0/0914');
    await dialog.locator('.st-replay textarea').last().fill('STP1/0/abcd');
    await dialog.locator('.st-replay button').click();
    assert.equal(await code.inputValue(), 'STP1/0/0914');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.ok(await page.locator('#culture-calendar').isVisible());
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally { await browser.close(); }
console.log('Shadow theatre, lazy entry, rehearsal and drag on touch and desktop passed');
