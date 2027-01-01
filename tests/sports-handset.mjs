// Replay the real trail menu with local snapshots and the handset session.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const chrome = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const origin = 'http://localhost:19218';
try {
  for (const en of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true });
    page.setDefaultTimeout(6000);
    const requests = [], errors = [];
    let fail = true, unblock;
    const gate = new Promise(resolve => { unblock = resolve; });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      assert.equal(url.origin, origin);
      const path = url.pathname;
      requests.push(path);
      if (path === '/') return route.fulfill({
        contentType: 'text/html', body: '<!doctype html><meta charset="utf-8">' +
          '<main style="width:264px"></main><script src="/i18n/i18n.js"></script>',
      });
      if (!/^\/[\w/-]+\.(?:js|json)$/.test(path)) return route.abort();
      if (path === '/data/regional-sports/gg.json') await gate;
      if (fail && path === '/data/regional-sports/gw.json') {
        fail = false;
        return route.fulfill({ status: 503, body: '' });
      }
      const body = await readFile(new URL('../public' + path, import.meta.url));
      return route.fulfill({ contentType: path.endsWith('json') ? 'application/json' : 'text/javascript', body });
    });
    await page.goto(origin);
    await page.evaluate(async english => {
      if (english) await window.__i18n.enable();
      const { mount } = await import('/journey/trails/index.js');
      const { journeySession } = await import('/journey/regional/session.js');
      const main = document.querySelector('main');
      const st = window.player = { mode: 'walk', onGround: true, pos: { x: 0, z: 0 } };
      const origin = { lat: 38.447781, lon: 128.464080, kx: 88237, kz: 110950 };
      const G = { st, manifest: { origin }, clockH: () => 10 };
      window.actor = 'first';
      const session = window.session = journeySession({
        G, actor: () => window.actor, t: key => window.__i18n.tr(key),
        close: () => window.detach(), toast: () => {}, setNav: p => { window.pin = p; },
      });
      window.openTab = () => { window.detach = mount(main, session.context()); };
      window.openTab();
    }, en);
    const button = (ko, english) => page.getByRole('button', { name: en ? english : ko, exact: true }).first();
    const tour = () => button('운동장 세 곳 돌기', 'Three-stop sports tour').tap();
    const pages = () => requests.filter(path => path.startsWith('/data/regional-sports/'));
    const select = page.locator('select');
    await button('운동장 세 곳 돌기', 'Three-stop sports tour').waitFor();
    assert(!requests.some(path => path.includes('/sports/')));
    await tour();
    await select.first().waitFor();
    assert.deepEqual(pages(), []);
    await Promise.all([
      page.waitForRequest(origin + '/data/regional-sports/gg.json'),
      select.first().selectOption('1'),
    ]);
    await button('시도 선택', 'Select province').tap();
    unblock();
    await select.first().selectOption('0');
    await button('다시 시도', 'Retry').tap();
    const free = button('무료로 등록된 종목만', 'Only sports listed as free');
    await free.waitFor();
    assert.equal(await select.count(), 2);
    const expected = '/data/regional-sports/gw.json';
    assert.deepEqual(pages(), ['/data/regional-sports/gg.json', expected, expected]);
    await free.tap();
    assert.equal(await free.getAttribute('aria-pressed'), 'true');
    await free.tap();
    const first = page.locator('main button').filter({ has: page.locator('div') }).first();
    await first.tap();
    const arrive = button('운동장 도착 확인', 'Check in at this venue');
    await arrive.evaluate(b => { window.oldTap = b.onclick; });
    await button('지도에 표시', 'Mark on the map').tap();
    await page.evaluate(() => {
      window.player.pos = window.pin;
      window.oldTap();
      window.openTab();
    });
    await tour();
    await page.getByRole('button', { name: en ? /View target/ : /목표 확인/ }).tap();
    assert.equal(pages().length, 3);
    await page.evaluate(() => { window.player.mode = 'drive'; });
    await arrive.tap();
    await page.evaluate(() => { window.player.mode = 'walk'; });
    await arrive.tap();
    await page.getByText(/1 \/ 3/).waitFor();
    assert(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.evaluate(() => { window.detach(); window.session.reset(); window.openTab(); });
    await tour();
    await page.getByText(/0 \/ 3/).waitFor();
    // Reuse the handset session after the sports tour. A storage pin must
    // not count as a sport visit or change the current travel mode.
    await page.evaluate(() => { window.detach(); window.openTab(); });
    const packs = () => requests.filter(path => path.startsWith('/data/cycle-storage/'));
    const storage = button('자전거 보관소 찾기', 'Find bike parking');
    await storage.waitFor();
    assert.deepEqual(packs(), []);
    await storage.tap();
    const area = page.getByRole('searchbox', { name: en ? 'Search districts' : '시군구 검색' });
    await area.fill('거창군');
    assert.deepEqual(packs(), ['/data/cycle-storage/index.json']);
    await page.locator('main button').filter({ hasText: / \/ \d+$/ }).first().tap();
    await button('공기 주입기', 'Air pump').tap();
    await button('버스', 'Bus').tap();
    assert.equal(await page.locator('article').count(), 5);
    assert.equal(packs().length, 2);
    assert(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await button('시군구 목록', 'Districts').tap();
    assert.equal(await area.inputValue(), '거창군');
    await page.locator('main button').filter({ hasText: / \/ \d+$/ }).first().tap();
    await button('지도에 표시', 'Mark on the map').tap();
    assert(await page.evaluate(() => Number.isFinite(window.pin?.x + window.pin?.z) && window.player.mode === 'walk'));
    await page.evaluate(() => window.openTab());
    await tour();
    await page.getByText(/0 \/ 3/).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
