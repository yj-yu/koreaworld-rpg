// Exercise the actual trail picker, local translation dictionary and game navigation.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const executablePath = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const host = 'http://localhost:19219';
try {
  for (const english of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true });
    const errors = [], files = [];
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    let retry = true, resume;
    const blocked = new Promise(resolve => { resume = resolve; });
    await page.route('**/*', async route => {
      const { pathname } = new URL(route.request().url());
      files.push(pathname);
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body:
        '<meta charset=utf-8><meta name="viewport" content="width=device-width">' +
        '<main style="width:264px"></main><script src="/i18n/i18n.js"></script>' });
      if (!/^\/[\w/-]+\.(js|json)$/.test(pathname)) return route.abort();
      if (pathname === '/data/camp-fields/gg.json') await blocked;
      if (pathname === '/data/camp-fields/gw.json' && retry) {
        retry = false;
        return route.fulfill({ status: 503, body: '' });
      }
      const body = await readFile(new URL('../public' + pathname, import.meta.url));
      await route.fulfill({ contentType: pathname.endsWith('.json') ? 'application/json' : 'text/javascript', body });
    });
    await page.goto(host);
    await page.evaluate(async en => {
      if (en) await window.__i18n.enable();
      const { mount } = await import('/journey/trails/index.js');
      const { journeySession } = await import('/journey/regional/session.js');
      const origin = { lat: 37.5, lon: 127, kx: 88237, kz: 110950 };
      const st = window.player = { mode: 'walk', onGround: true, pos: { x: 0, z: 0 } };
      const session = journeySession({
        G: { st, manifest: { origin }, clockH: () => 10 }, actor: () => 'one',
        t: s => window.__i18n.tr(s), close: () => window.detach(), toast: () => {},
        setNav: p => { window.pin = p; },
      });
      window.reopen = () => { window.detach = mount(document.querySelector('main'), session.context()); };
      window.reopen();
    }, english);
    const tap = async key => {
      const name = await page.evaluate(k => window.__i18n.tr(k), key);
      await page.getByRole('button', { name, exact: true }).first().tap();
    };
    const select = page.locator('select');
    const pages = () => files.filter(p => p.startsWith('/data/camp-fields/'));
    await page.locator('select').first().waitFor();
    assert(!files.some(p => p.includes('/camps/')));
    await tap('사계절 캠핑 도장');
    await page.locator('h3').filter({ hasText: '0 / 4' }).waitFor();
    assert.deepEqual(pages(), []);
    await Promise.all([page.waitForRequest(host + '/data/camp-fields/gg.json'), select.first().selectOption('1')]);
    await tap('시도 선택');
    resume();
    await select.first().selectOption('0');
    await tap('다시 시도');
    await select.nth(3).waitFor();
    const requests = pages().length;
    assert.equal(requests, 3);
    await select.nth(1).selectOption('1');
    await tap('다음');
    await tap('이전');
    assert.equal(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    assert.equal(pages().length, requests);
    await page.locator('button').filter({ hasText: /km$/ }).first().tap();
    const villages = () => files.filter(p => p.startsWith('/data/village-programs/'));
    assert.deepEqual(villages(), []);
    assert.ok(!files.some(path => path.endsWith('/day-trips.js')));
    await tap('주변 체험마을');
    const source = await page.evaluate(() => window.__i18n.tr('공공데이터포털, 2026년 9월 기준입니다. 체험 내용과 운영 여부는 달라질 수 있어요.'));
    await page.getByText(source, { exact: true }).waitFor();
    assert.deepEqual(villages(), ['/data/village-programs/gw.json']);
    assert.equal(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth), true);
    await tap('야영장으로');
    await tap('목록으로');
    await page.locator('button').filter({ hasText: /km$/ }).first().tap();
    await tap('주변 체험마을');
    await page.getByText(source, { exact: true }).waitFor();
    assert.deepEqual(villages(), ['/data/village-programs/gw.json']);
    await tap('야영장으로');
    await tap('지도에 표시');
    await page.evaluate(() => { window.player.pos = window.pin; window.reopen(); });
    await tap('사계절 캠핑 도장');
    await page.locator('button').filter({ hasText: english ? 'View target' : '목표 확인' }).tap();
    await tap('도장 찍기');
    await page.locator('h3').filter({ hasText: '1 / 4' }).waitFor();
    assert.equal(pages().length, requests);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
