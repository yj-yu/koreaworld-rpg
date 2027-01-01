import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const host = 'http://localhost:19508';
const chrome = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath:chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
try {
  for (const english of [false, true]) {
    const page = await browser.newPage({ viewport:{ width:320, height:640 }, hasTouch:true });
    const errors = [], pages = [];
    let fail = true, release;
    const barrier = new Promise(done => { release = done; });
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const { origin, pathname } = new URL(route.request().url());
      assert.equal(origin, host);
      if (pathname === '/') return route.fulfill({
        contentType:'text/html',
        body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><script src="/i18n/i18n.js"></script>',
      });
      if (!/^\/[\w/-]+\.(?:css|js|json)$/.test(pathname)) return route.abort();
      if (pathname.startsWith('/data/community-decades/')) {
        pages.push(pathname);
        if (fail) {
          fail = false;
          return route.fulfill({ status:503, body:'' });
        }
        if (pathname.endsWith('/jb.json')) await barrier;
      }
      const contentType = pathname.endsWith('.js') ? 'text/javascript' : pathname.endsWith('.css') ? 'text/css' : 'application/json';
      await route.fulfill({ contentType, body:readFileSync(new URL('../public' + pathname, import.meta.url)) });
    });
    await page.goto(host);
    await page.evaluate(async en => {
      if (en) await window.__i18n.enable();
      const { openVillageHalls } = await import('/journey/village-halls/view.js');
      openVillageHalls({});
    }, english);
    const halls = page.locator('#village-halls');
    const open = halls.getByRole('button', { name:english ? 'Township history quiz' : '읍면 건립 연대 퀴즈' });
    const game = page.locator('#community-decades[open]');
    const province = game.locator('select').first();
    const start = game.locator('section button').first();
    const fits = async () => assert.ok(await game.evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await open.tap();
    await province.waitFor();
    assert.deepEqual(pages, []);
    await province.selectOption('경남');
    await start.tap(); // retry
    await game.locator('select').nth(2).selectOption('거창읍');
    await start.tap();
    for (let i = 1; i <= 3; i++) {
      const choices = game.locator('.history-choices button');
      assert.equal(await choices.count(), 3);
      await fits();
      const first = choices.first();
      if (i === 1) await first.evaluate(button => { window.lateAnswer = button.onclick; });
      await first.tap();
      await game.locator('.history-stats').waitFor();
      await fits();
      const score = await game.locator('[role=status]').textContent();
      assert.ok(score.endsWith('/' + i));
      await page.evaluate(() => window.lateAnswer());
      assert.equal(await game.locator('[role=status]').textContent(), score);
      await start.tap();
    }
    assert.equal(await game.locator('select').last().inputValue(), '거창읍');
    await Promise.all([page.waitForRequest(host + '/data/community-decades/jb.json'), province.selectOption('전북')]);
    await game.locator('.md-header button').tap();
    await open.tap();
    await province.selectOption('부산');
    release();
    await game.locator('select').last().selectOption('기장읍');
    assert.equal(await game.locator('select').nth(1).inputValue(), '기장군');
    await halls.evaluate(d => d.close());
    await game.waitFor({ state:'detached' });
    assert.equal(pages.length, 4);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(english ? 'EN' : 'KO', 'retry, touch, three questions and stale actions passed');
  }
} finally {
  await browser.close();
}
