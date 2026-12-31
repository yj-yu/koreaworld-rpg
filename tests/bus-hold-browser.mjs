// Direct exercise of the real lazy panel without world streaming or GPU setup.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { STORE_KEY } from '../public/journey/bus-hold/core.js';

const browser = await chromium.launch({ channel: process.env.UI_BROWSER_CHANNEL });
try {
  for (const [width, height, touch] of [[320, 568, true], [1280, 720, false]]) {
    for (const english of [false, true]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(5000);
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://dispatch.test') return route.abort();
        if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
          '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
          '<link rel="stylesheet" href="/ui/controls.css"><body><button id="launch">Open</button>' });
        if (!/^\/(ui\/controls\.css|journey\/bus-hold\/[a-z-]+\.js)$/.test(url.pathname)) return route.abort();
        return route.fulfill({ path: 'public' + url.pathname });
      });
      await page.goto('https://dispatch.test/');
      await page.evaluate(async en => {
        window.__i18n = { on: en };
        const { showBusHold } = await import('/journey/bus-hold/view.js');
        document.querySelector('#launch').onclick = showBusHold;
      }, english);
      const dialog = page.locator('#bus-hold');
      const press = id => {
        const b = dialog.locator('[data-bus="' + id + '"]');
        return touch ? b.tap() : b.click();
      };
      const snapshot = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORE_KEY);
      async function inspect() {
        const issues = await dialog.evaluate(panel => {
          const bad = [];
          if (!panel.contains(document.activeElement)) bad.push('focus escaped');
          if (panel.lang === 'en' && /[가-힣]/.test(panel.innerText)) bad.push('Korean in English');
          for (const node of panel.querySelectorAll('*')) {
            if (!node.clientWidth) continue;
            if (node.scrollWidth > node.clientWidth + 1) bad.push(node.className + ' overflow');
            if (node.matches('button,summary') && Math.min(node.offsetWidth, node.offsetHeight) < 44)
              bad.push(node.textContent + ' target too small');
          }
          return bad;
        });
        assert.deepEqual(issues, []);
      }
      await page.click('#launch');
      await inspect();
      await press('start-0');
      await inspect();
      await press('hold-30');
      await press('undo');
      await press('hold-15');
      await press('back');
      await press('start-1');
      await press('keep');
      assert.deepEqual((await snapshot()).current.holds, [15]);
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => document.activeElement.id), 'launch');
      await page.click('#launch');
      await press('start-0');
      await press('hold-0');
      await press('hold-30');
      const finished = await snapshot();
      assert.deepEqual(finished.records[finished.current.id].last, [15, 0, 30]);
      await dialog.locator('summary').first().click();
      await dialog.locator('details details summary').first().click();
      await inspect();
      await press('restart');
      await press('hold-0');
      await press('back');
      await press('start-1');
      await press('switch');
      const switched = await snapshot();
      assert.notEqual(switched.current.id, finished.current.id);
      assert.deepEqual(switched.records, finished.records);
      await press('close');
      await dialog.waitFor({ state: 'detached' });
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Bus dispatch passed', width, english ? 'en' : 'ko');
    }
  }
} finally { await browser.close(); }
