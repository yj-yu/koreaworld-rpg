// Replay the guide through the same rural tab and navigation session as the
// handset. Serve the checked-in files only. The tests never contact the portal.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const chrome = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const origin = 'http://localhost:19217';
try {
  for (const en of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true });
    page.setDefaultTimeout(6000);
    const requests = [], errors = [];
    let fail = true;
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
      if (fail && path.startsWith('/data/village-programs/')) {
        fail = false;
        return route.fulfill({ status: 503, body: '' });
      }
      const body = await readFile(new URL('../public' + path, import.meta.url));
      return route.fulfill({ contentType: path.endsWith('json') ? 'application/json' : 'text/javascript', body });
    });
    await page.goto(origin);
    await page.evaluate(async english => {
      if (english) await window.__i18n.enable();
      const { mount } = await import('/journey/rural/index.js');
      const { journeySession } = await import('/journey/regional/session.js');
      const main = document.querySelector('main');
      const st = window.player = { mode: 'walk', onGround: true, pos: { x: 0, z: 0 } };
      const origin = { lat: 38.447781, lon: 128.464080, kx: 88237, kz: 110950 };
      const G = { st, manifest: { origin }, clockH: () => 10 };
      window.actor = 'first';
      const session = journeySession({
        G, actor: () => window.actor, t: key => window.__i18n.tr(key),
        close: () => window.detach(), setNav: p => { window.pin = p; },
      });
      window.openTab = () => { window.detach = mount(main, session.context()); };
      window.openTab();
    }, en);
    const tap = (ko, english) => page.getByRole('button', { name: en ? english : ko, exact: true }).first().tap();
    const rows = () => page.getByRole('button', { name: en ? 'Check arrival' : '도착 확인' });
    const pages = () => requests.filter(path => path.startsWith('/data/village-programs/'));
    const select = page.locator('select');
    assert(!requests.some(path => path.includes('/villages/') || path.includes('/village-programs/')));
    await tap('체험마을 찾기', 'Find a village experience');
    await page.locator('main section').getByText(en ? 'Find a village experience' : '체험마을 찾기', { exact: true }).waitFor();
    assert.deepEqual(pages(), []);
    await select.first().selectOption('0');
    await tap('다시 시도', 'Retry');
    await rows().first().waitFor();
    assert.equal(await rows().count(), 4);
    await rows().first().evaluate(button => { window.stale = button.previousElementSibling.onclick; });
    await select.nth(1).selectOption('5');
    await select.nth(2).selectOption('9');
    const expected = '/data/village-programs/gw.json';
    assert.deepEqual(pages(), [expected, expected]);
    const main = page.locator('main');
    assert(await main.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.match(await main.innerText(), en ? /Geojin Fishing Village/ : /거진어촌체험휴양마을/);
    assert.match(await main.innerText(), en ? /Fishing village life, Outdoor sports/ : /어촌 생활, 레포츠 체험/);
    await page.evaluate(() => window.stale());
    assert.equal(await page.evaluate(() => window.pin), undefined);
    await rows().first().tap();
    assert.match(await main.innerText(), en ? /near the village marker/ : /근처에 도착/);
    await page.evaluate(() => { window.player.pos.x += 500; });
    await rows().first().tap();
    assert.match(await main.innerText(), /170 m/);
    await tap('길 안내', 'Directions');
    const pin = await page.evaluate(() => window.pin);
    assert.equal(Math.hypot(pin.x, pin.z), 0);
    assert.equal(await main.innerText(), '');
    await page.evaluate(() => window.openTab());
    await tap('체험마을 찾기', 'Find a village experience');
    await rows().first().waitFor();
    assert.equal(pages().length, 3);
    await tap('출하 화면', 'Shipments');
    await page.evaluate(() => { window.detach(); window.actor = 'second'; window.openTab(); });
    await tap('체험마을 찾기', 'Find a village experience');
    await page.locator('main section').getByText(en ? 'Find a village experience' : '체험마을 찾기', { exact: true }).waitFor();
    assert.equal(await select.first().inputValue(), '-1');
    assert.equal(pages().length, 3);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Village guide taps, retry, current location and actor boundaries passed');
