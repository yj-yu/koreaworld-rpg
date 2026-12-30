// Run with node scripts/journey/profile-directories.mjs [cycles]. No game server needed.
// CDP forces collection between samples. This measures retained JS and DOM, not GPU memory.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const cycles = Number(process.argv[2] ?? 101);
assert.ok(Number.isSafeInteger(cycles) && cycles > 0);
const root = new URL('../../public/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const language of ['ko', 'en']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      timezoneId: 'Asia/Seoul', locale: 'ko-KR',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== 'https://local.test') return route.abort();
      if (pathname === '/') return route.fulfill({
        contentType: 'text/html', body: '<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body></body></html>',
      });
      if (!/^\/(?:journey\/|data\/market-directory\.json$|data\/heritage-local\/|i18n\/)/.test(pathname)) return route.abort();
      return route.fulfill({ path: fileURLToPath(new URL('.' + pathname, root)) });
    });
    await page.goto('https://local.test/');
    await page.addScriptTag({ url: '/i18n/i18n.js' });
    if (language === 'en') await page.evaluate(() => window.__i18n.enable());
    await page.evaluate(async () => {
      const { openMarketDirectory } = await import('/journey/market-directory.js');
      const { openHeritageDirectory } = await import('/journey/heritage-directory.js');
      const options = {
        position: { x: 0, z: 0 },
        toXZ: (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950],
        mark() {}, travel() {},
      };
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      async function close(dialog) {
        const done = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));
        dialog.querySelector('button').click();
        await done;
        await frame();
        if (document.querySelector('dialog')) throw Error('Unreleased dialog');
      }
      window.cycle = async () => {
        await openMarketDirectory(options);
        const market = document.querySelector('#market-directory');
        await frame();
        if (market.querySelectorAll('article').length !== 6) throw Error('Market list');
        market.querySelector('.md-bar:not(.md-header) button:last-child').click();
        const query = market.querySelector('input[type=search]');
        query.value = '표선면';
        query.dispatchEvent(new Event('input', { bubbles: true }));
        if (market.querySelectorAll('article').length !== 1) throw Error('Market search');
        await close(market);
        await openHeritageDirectory(options);
        const heritage = document.querySelector('#heritage-directory');
        const select = heritage.querySelector('select');
        if (select.options.length !== 9) throw Error('Provinces missing');
        for (let i = 0; i < select.options.length; i++) {
          if (i) {
            select.selectedIndex = i;
            await select.onchange();
          }
          await frame();
          if (heritage.querySelectorAll('article').length !== 6) throw Error('Heritage list');
          heritage.querySelector('article').getBoundingClientRect();
        }
        await close(heritage);
        return document.body.children.length;
      };
    });
    const cdp = await page.context().newCDPSession(page);
    for (let i = 1; i <= cycles; i++) {
      assert.equal(await page.evaluate(() => window.cycle()), 0);
      assert.deepEqual(errors, []);
      await cdp.send('HeapProfiler.collectGarbage');
      await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
      const counters = await cdp.send('Memory.getDOMCounters');
      console.log(JSON.stringify({ language, cycle: i, usedSize, backingStorageSize, ...counters }));
    }
    await page.close();
  }
} finally {
  await browser.close();
}
