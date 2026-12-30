import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { nearest } from '../public/countryside/town/yard-records.js';
const data = JSON.parse(readFileSync('public/data/country/yard-records.json'));
const [x,z] = data.rows[1];
const host = 'http://localhost:19306';
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false,true]) {
    const page = await browser.newPage({ hasTouch:true, viewport:{ width:320, height:640 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let fail = true, count = 0, release;
    const delay = new Promise(r => { release = r; });
    const path = '/data/country/yard-records.json';
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin, host);
      if (pathname === '/') return route.fulfill({ contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script><button id="enter">E</button>' });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname === path) {
        count++;
        if (count === 1) await delay;
        else if (fail) {
          fail = false;
          return route.fulfill({ status:503, body:'' });
        }
      }
      const type = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : 'application/json';
      return route.fulfill({ contentType:type, body:readFileSync(new URL('../public'+pathname, import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async ({ x,z, english }) => {
      if (english) await window.__i18n.enable();
      const { openYard } = await import('/countryside/town/yard-guide.js');
      window.current = true;
      window.released = 0;
      window.map = {};
      window.point = { x,z };
      document.getElementById('enter').onclick = () => {
        window.visit = new AbortController();
        return openYard({ active:() => window.current, signal:window.visit.signal, map:window.map, place:window.point, release:() => window.released++ });
      };
    }, { x,z,english });
    assert.equal(count,0);
    const open = page.locator('#enter');
    const dialog = page.locator('#yard-guide[open]');
    const click = (ko,en) => page.getByRole('button', { name:english ? en : ko, exact:true }).tap();
    await Promise.all([page.waitForRequest(host+path), open.tap()]);
    await page.evaluate(() => window.visit.abort());
    release();
    await dialog.waitFor({ state:'hidden' });
    await open.tap();
    await click('다시 시도','Retry');
    await dialog.locator('section button').first().waitFor();
    const status = await page.locator('#yard-guide [role=status]').innerText();
    assert(status.includes(english ? 'Reported' : '농기계 자료 기준일'));
    await click('농작업 퀴즈','Farm quiz');
    const answers = page.locator('section .md-filters button');
    await answers.nth(1).tap();
    const feedback = await page.locator('section output').innerText();
    assert(feedback.includes(english ? 'Correct' : '정답이에요'));
    await click('다음 문제','Next question');
    assert.equal(await answers.count(),3);
    await click('다른 임대소','Other yards');
    await page.locator('select').selectOption('4');
    const mapPin = page.locator('article button').first();
    await page.evaluate(() => { window.current = false; });
    await mapPin.tap();
    assert.equal(await page.evaluate(() => window.map.dest), undefined);
    assert(await page.evaluate(() => {
      const box = document.querySelector('dialog');
      return box.scrollWidth <= box.clientWidth + 1 && box.getBoundingClientRect().right <= innerWidth &&
        [...box.querySelectorAll('button,select')].every(b => b.getBoundingClientRect().height >= 44);
    }));
    await page.evaluate(() => { window.current = true; });
    await mapPin.tap();
    const dest = await page.evaluate(() => window.map.dest);
    const expected = nearest(data.rows, {x,z}, 4)[0];
    assert.deepEqual([dest.x,dest.z], [expected.x,expected.z]);
    await page.evaluate(() => { window.point = { x:0,z:0 }; });
    await open.tap();
    await page.locator('article').first().waitFor();
    assert.equal(await page.locator('section .md-bar').count(),0);
    await click('닫기','Close');
    await page.waitForFunction(() => window.released === 3);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Yard guide: touch, canceled fetch, retry, quiz, stale pins, unlinked yard in both languages');
