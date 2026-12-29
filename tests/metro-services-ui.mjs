// Drive search and marking without a live transport feed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const executablePath = process.env.RURAL_CHROME || process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel:'chrome' } : {});
const base = 'http://localhost:19247';

async function run(en) {
  const page = await browser.newPage({ viewport:{ width:320, height:640 }, hasTouch:true });
  const requests = [], errors = [];
  page.setDefaultTimeout(7000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base) return route.abort();
    const path = url.pathname;
    requests.push(path);
    if (path === '/') return route.fulfill({ contentType:'text/html',
      body:'<!doctype html><meta charset="utf-8"><script src="/i18n/i18n.js"></script>' });
    if (!/^\/[\w/-]+\.(?:js|json)$/.test(path)) return route.abort();
    const body = await readFile(new URL('../public' + path, import.meta.url));
    return route.fulfill({ body, contentType:path.endsWith('.js') ? 'text/javascript' : 'application/json' });
  });
  await page.goto(base);
  await page.evaluate(async english => {
    if (english) await window.__i18n.enable();
    const { METRO_DATA } = await import('/journey/metro-data.js');
    const { createMetroCollector } = await import('/journey/metro-core.js');
    const metro = createMetroCollector(METRO_DATA, {});
    const here = metro.stations.find(s => s.name === '부산역');
    const [x,z] = here.ent[0];
    window.saved = metro.saved;
    window.expected = { x,z };
    window.markers = {};
    window.closes = 0;
    window.show = async () => {
      const { openDirectory } = await import('/journey/metro-services/view.js');
      window.controller = new AbortController();
      openDirectory({ metro,x,z,en:english,map:() => window.markers,
        signal:window.controller.signal,done:() => { window.closes++; } });
    };
  }, en);
  assert.equal(requests.some(path => path.includes('/metro-services/')), false);
  const open = () => page.evaluate(() => window.show());
  const dialog = page.getByRole('dialog');
  const button = (ko, title) => dialog.getByRole('button', { name: en ? title : ko, exact:true });
  const input = dialog.getByRole('searchbox');
  const select = dialog.getByRole('combobox');
  const check = async () => {
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (en) assert.doesNotMatch(await dialog.innerText(), /[가-힣]/);
    assert.ok(await dialog.locator('button').evaluateAll(nodes => nodes.every(b => b.offsetHeight >= 44)));
  };
  await open();
  await check();
  await button('다음', 'Next').tap();
  await button('이전', 'Prev').tap();
  await select.selectOption('daegu-1');
  await button('점자설비', 'Tactile aids').tap();
  assert.equal(await dialog.getByText(en ? 'No results.' : '검색 결과가 없어요.', {exact:true}).count(), 1);
  await select.selectOption('busan-1');
  await input.fill('부산역');
  await button('미수집 역','Uncollected').tap();
  const station = dialog.getByRole('button').filter({hasText:/0 m/});
  assert.equal(await station.count(), 1);
  await station.tap();
  await check();
  assert.match(await dialog.innerText(), /15165846/);
  await button('‹ 목록으로','‹ Back to results').tap();
  assert.equal(await input.inputValue(), '부산역');
  assert.equal(await select.inputValue(), 'busan-1');
  assert.equal(await button('점자설비','Tactile aids').getAttribute('aria-pressed'), 'true');
  await station.tap();
  await button('출입구 지도에 표시','Mark entrance').tap();
  await page.waitForFunction(() => window.closes === 1);
  const state = await page.evaluate(() => ({ position: window.markers.dest, expected:window.expected, saved:window.saved }));
  assert.equal(state.position.x, state.expected.x);
  assert.equal(state.position.z, state.expected.z);
  assert.deepEqual(state.saved, {});
  await open();
  await page.evaluate(() => window.controller.abort());
  await page.waitForFunction(() => window.closes === 2);
  assert.equal(await page.locator('dialog').count(), 0);
  assert.equal(requests.filter(p => p.endsWith('/metro-services/facts.js')).length, 1);
  assert.deepEqual(errors, []);
  await page.close();
}

try {
  for (const en of [false, true]) await run(en);
} finally {
  await browser.close();
}
