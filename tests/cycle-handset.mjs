// Drive the actual course selector and journey session in both languages.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { O } from '../scripts/lib/korea-cells.mjs';

const executablePath = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
const origin = 'http://localhost:19226';

async function exercise(english) {
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, hasTouch: true });
  page.setDefaultTimeout(6000);
  const requests = [], errors = [];
  const pending = Promise.withResolvers();
  let fail = true;
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = url.pathname;
    requests.push(path);
    if (path === '/') return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><meta charset="utf-8"><main style="width:264px"></main><script src="/i18n/i18n.js"></script>' });
    if (!/^\/[\w/-]+\.(?:js|json)$/.test(path)) return route.abort();
    if (path === '/data/cycle-roads/1.json' && fail) {
      fail = false;
      return route.fulfill({ status: 503, body: '' });
    }
    if (path === '/data/cycle-roads/0.json') await pending.promise;
    const body = await readFile(new URL('../public' + path, import.meta.url));
    return route.fulfill({ body, contentType: path.endsWith('.js') ? 'text/javascript' : 'application/json' });
  });
  await page.goto(origin);
  await page.evaluate(async ({ english, origin }) => {
    if (english) await window.__i18n.enable();
    const { mount } = await import('/journey/trails/index.js');
    const { journeySession } = await import('/journey/regional/session.js');
    const main = document.querySelector('main');
    const st = window.player = { mode: 'walk', onGround: true, pos: { x: 131826, z: 42515 } };
    window.actor = 'one';
    window.records = [];
    const session = journeySession({
      G: { st, manifest: { origin } }, actor: () => window.actor, t: s => window.__i18n.tr(s),
      close: () => { window.dispose(); main.replaceChildren(); },
      toast: value => { window.message = value; }, setNav: pin => { window.pin = pin; },
      record: (...args) => { window.records.push(args); return true; },
    });
    window.openTab = () => { window.dispose = mount(main, session.context()); };
    window.openTab();
  }, { english, origin: O });
  const main = page.locator('main');
  const input = main.locator('input');
  const label = s => page.evaluate(value => window.__i18n.tr(value), s);
  const tap = async s => main.getByRole('button', { name: await label(s), exact: true }).first().tap();
  const areas = () => main.locator('button').filter({ hasText: / \/ \d+$/ });
  const enter = async () => {
    await main.locator('select').first().selectOption('endpoints');
    await page.getByPlaceholder(await label('지역 이름 검색')).waitFor();
  };
  const fit = async () => {
    assert.ok(await main.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (english) assert.doesNotMatch(await main.innerText(), /[가-힣]/);
  };
  const reads = () => requests.filter(p => p.startsWith('/data/cycle-roads/'));
  await main.locator('select').first().waitFor();
  assert.ok(!requests.some(p => p.includes('/cycle-roads/')));
  await enter();
  await fit();
  assert.equal(await areas().count(), 5);
  await tap('다음');
  await tap('이전');
  await input.fill('영 월 군');
  assert.equal(await areas().count(), 1);
  assert.deepEqual(reads(), []);
  await areas().first().tap();
  await tap('다시 시도');
  await main.locator('select').selectOption('2');
  await tap('2 km 이하');
  await input.fill('봉래산');
  await fit();
  const row = main.locator('button').filter({ hasText: /590/ });
  assert.equal(await row.count(), 1);
  await row.tap();
  await tap('이 구간 선택');
  await fit();
  const point = async (key, action) => main.getByRole('button', {
    name: await label(key) + ' / ' + await label(action), exact: true,
  }).tap();
  await point('종점', '도착 확인');
  assert.equal(await page.evaluate(() => window.message), await label('거리와 이동 상태를 확인하세요.'));
  await point('기점', '도착 확인');
  await point('종점', '지도에 표시');
  await page.evaluate(() => { window.player.pos = window.pin; window.openTab(); });
  await enter();
  await main.getByRole('button', { name: await label('방문 기록 이어 보기') }).tap();
  await point('종점', '도착 확인');
  assert.equal(await page.evaluate(() => window.records.length), 1);
  await tap('구간 선택 해제');
  await input.fill('동해시');
  const stalled = page.waitForRequest(r => r.url().endsWith('/cycle-roads/0.json'));
  await areas().first().tap();
  await stalled;
  await tap('지역 선택');
  pending.resolve();
  await input.fill('영월군');
  await page.evaluate(() => { window.actor = 'two'; });
  await areas().first().tap();
  await page.waitForLoadState('networkidle');
  assert.equal(await areas().count(), 1);
  assert.deepEqual(reads(), ['/data/cycle-roads/1.json', '/data/cycle-roads/1.json', '/data/cycle-roads/0.json']);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  for (const english of [false, true]) await exercise(english);
} finally {
  await browser.close();
}
