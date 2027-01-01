// Isolated handset replay. Intercept every request, including the first
// page, so this checks only the on-demand graph and never contacts a server.
import { chromium } from 'playwright';
import { MARKET_DATA } from '../public/journey/market-data.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const origin = 'http://localhost:19207';
// GitHub's Linux test workers supply Chrome without the Playwright browser cache.
const chrome = process.env.RURAL_CHROME;
const browser = await chromium.launch(chrome ? { executablePath: chrome } :
  process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux' ? { channel: 'chrome' } : {});
try {
  const page = await browser.newPage({ viewport: { width: 300, height: 560 }, hasTouch: true });
  page.setDefaultTimeout(4000);
  const errors = [], farmRequests = [];
  page.on('pageerror', e => errors.push(e.message));
  const radioRequests = [];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    assert.equal(url.origin, origin);
    if (url.pathname.startsWith('/journey/rural/farm/')) farmRequests.push(url.pathname);
    if (url.pathname === '/') return route.fulfill({
      contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><main style="width:260px"></main>',
    });
    if (!/^\/[\w/-]+\.js$/.test(url.pathname)) return route.abort();
    if (url.pathname === '/journey/rural/radio/panel.js') {
      radioRequests.push(url.search);
      if (radioRequests.length === 1) return route.abort();
    }
    const code = await readFile(new URL('../public' + url.pathname, import.meta.url));
    return route.fulfill({ contentType: 'text/javascript', body: code });
  });
  const en = JSON.parse(await readFile(new URL('../public/i18n/en.json', import.meta.url)));
  const open = async (position, lang) => {
    await page.goto(origin);
    await page.evaluate(async ({ position, lang, en }) => {
      const { mount } = await import('/journey/rural/index.js');
      const root = document.querySelector('main');
      const ctx = {
        game: {},
        position: () => position, now: () => new Date(2026, 10, 14, 10, 15),
        t: key => lang === 'en' ? en[key] || key : key,
        active: () => 'fixture', mode: () => 'foot',
        notify: message => { window.last = message; },
        stamp: (kind, region) => { window.receipt = [kind, region]; },
        arrived: (kind, id) => { window.itinerary = [kind, id]; },
        openSection: (id, intent) => { window.transfer = { id, intent }; },
      };
      window.detach = mount(root, ctx);
      window.move = (lat, lon, intent) => {
        window.detach();
        position = { lat, lon };
        window.detach = mount(root, { ...ctx, intent });
      };
      ctx.go = async (lat, lon) => {
        window.move(lat, lon);
        return true;
      };
    }, { position, lang, en: lang === 'en' ? en : {} });
  };

  const tap = label => page.getByRole('button', { name: label, exact: true }).tap();
  const noOverflow = async () => assert.equal(await page.locator('main').evaluate(el =>
    el.scrollWidth <= el.clientWidth), true);
  const source = { lat: 36.432, lon: 129.058 };
  await open(source, 'ko');
  // A failed module stays cached for this document. Reopening the studio
  // must issue one fresh request, then reuse the recovered module.
  await tap('우리 고장 방송국');
  await page.getByText('방송국을 열지 못했습니다. 다시 시도해 주세요.').waitFor();
  await tap('우리 고장 방송국');
  await tap('출하 화면');
  await tap('우리 고장 방송국');
  await tap('출하 화면');
  assert.deepEqual(radioRequests, ['', '?retry=1']);
  const fairs = page.locator('details').filter({ hasText: '주변 오일장 비교' });
  await fairs.locator('summary').tap();
  const search = fairs.getByRole('searchbox');
  await search.waitFor();
  assert.equal(await fairs.locator('section').count(), 5);
  await noOverflow();
  await tap('다음');
  await tap('이전');
  await search.fill('없는장터');
  await fairs.getByText('조건에 맞는 장터가 없어요.').waitFor();
  await search.fill('');
  await tap('가까운 순');
  await tap('장 열림');
  await fairs.getByRole('button', { name: '판매처로 선택' }).nth(1).tap();
  assert.match(await page.locator('select').nth(2).inputValue(), /^fair:/);
  await noOverflow();
  await page.locator('select').nth(2).selectOption('wholesale');
  await page.getByText('주간 출하 계획', { exact: true }).tap();
  const pickup = page.locator('details label').filter({ hasText: '계획 시각' }).locator('select');
  const picker = await pickup.elementHandle();
  assert.equal(await pickup.locator('option').count(), 96);
  await pickup.focus();
  await pickup.selectOption('40');
  assert.equal(await picker.evaluate(el => document.activeElement === el && el.isConnected), true);
  const week = page.locator('details details summary');
  assert.equal(await week.count(), 7);
  assert.match(await week.first().textContent(), /×$/);
  await pickup.selectOption('42');
  assert.ok(await picker.evaluate(el => el.isConnected));
  assert.doesNotMatch(await week.first().textContent(), /×$/);
  await page.getByText('주간 출하 계획', { exact: true }).tap();
  await pickup.waitFor({ state: 'detached' });
  await page.getByText('주간 출하 계획', { exact: true }).tap();
  assert.equal(await pickup.inputValue(), '42');
  await week.first().tap();
  await tap('계획 저장');
  await page.getByText('출하 계획을 저장했어요.', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('seoulworld-rpg.rural.v1')).players['id/fixture'].plan.slot), 42);
  await open(source, 'ko');
  await tap('계획 열기');
  await noOverflow();
  await tap('계획 삭제');
  await page.getByText('출하 계획을 지웠어요.', { exact: true }).waitFor();
  const breakdown = page.locator('details').filter({ hasText:'납품일별 예상 보상' });
  assert.equal(await breakdown.locator(':scope > *').count(), 1);
  await breakdown.locator('summary').tap();
  await breakdown.getByText(/현재 화물을 보관할 때/).waitFor();
  const rendered = await breakdown.locator(':scope > *').count();
  assert.ok(rendered > 2);
  await breakdown.locator('summary').tap();
  await breakdown.locator('summary').tap();
  assert.equal(await breakdown.locator(':scope > *').count(), rendered);
  await noOverflow();
  await tap('지역 통계');
  await noOverflow();
  await tap('출하 화면');
  await tap('산지 비교');
  await noOverflow();
  await page.locator('select').nth(1).selectOption('rate');
  await page.locator('select').nth(2).selectOption('fair');
  await page.getByRole('button', { name: /의뢰 선택/ }).first().tap();
  assert.equal(await page.locator('select').nth(2).inputValue(), 'fair');
  assert.equal(await page.locator('select').nth(3).inputValue(), '2');
  await tap('수확하고 출하');
  await page.getByText('출하 접수 완료', { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.itinerary), ['rural', 'cheongsong']);
  assert.equal(await page.getByRole('button', { name: '납품하고 정산' }).isDisabled(), true);

  // Reopening the panel after travel restores the consignment.
  // The former marker is outside the delivery radius. The published market
  // pin must work even after a reload, independently of the rural route code.
  await open({ lat: 36.4359, lon: 129.0571 }, 'ko');
  assert.equal(await page.getByRole('button', { name: '납품하고 정산' }).isDisabled(), true);
  const [, , lat, lon] = MARKET_DATA.markets.find(([name]) => name === '청송시장');
  const market = { lat, lon };
  await open(market, 'ko');
  await tap('납품하고 정산');
  await page.waitForFunction(() => window.receipt);
  assert.deepEqual(await page.evaluate(() => window.receipt), ['rural', '청송']);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('seoulworld-rpg.rural.v1')).players['id/fixture']);
  const record = await read();
  assert.equal(record.stats.cheongsong.loads, 1);
  assert.ok(record.points > 2);
  await tap('영수증');
  await page.getByText('지급 완료 +' + record.points + ' P', { exact: true }).waitFor();
  await noOverflow();
  await tap('이 경로 다시 보기');
  assert.equal(await page.locator('select').nth(2).inputValue(), 'fair');
  assert.deepEqual(await read(), record);
  await open(market, 'en');
  assert.deepEqual(await read(), record);
  assert.doesNotMatch(await page.locator('main').innerText(), /[가-힣]/);
  await noOverflow();
  await tap('Receipts');
  await noOverflow();
  assert.doesNotMatch(await page.locator('main').innerText(), /[가-힣]/);
  await tap('Regional statistics');
  await noOverflow();
  assert.match(await page.locator('main').innerText(), /My deliveries 10 kg/);
  assert.doesNotMatch(await page.locator('main').innerText(), /[가-힣]/);
  await tap('Shipments');
  await page.locator('select').first().selectOption('jeju');
  await noOverflow();
  assert.doesNotMatch(await page.locator('main').innerText(), /[가-힣]/);
  await tap('Compare');
  await noOverflow();
  assert.doesNotMatch(await page.locator('main').innerText(), /[가-힣]/);
  // Travel away and reopen at a non-default APC. The linked island app must
  // receive the exact pair of pier IDs after departure check-in.
  await page.evaluate(() => window.move(35, 127, { region: 'jeju' }));
  const fields = page.locator('select');
  assert.equal(await fields.first().inputValue(), 'jeju');
  await fields.nth(2).selectOption('35');
  await fields.nth(3).selectOption('island');
  await tap('Fast travel');
  assert.equal(await fields.nth(2).inputValue(), '35');
  assert.equal(await fields.nth(3).inputValue(), 'island');
  await page.getByRole('button', { name: /and ship/ }).tap();
  await page.waitForFunction(() => window.last === 'Shipment accepted');
  await tap('Fast travel');
  await tap('Check in at port');
  await tap('Find ferry');
  assert.deepEqual(await page.evaluate(() => window.transfer),
    { id: 'islands', intent: { from: 'jeju', to: 'chuja', cargo: true } });
  await page.evaluate(() => window.detach());
  assert.equal(await page.locator('main').innerText(), '');
  assert.deepEqual(farmRequests, [], 'ordinary shipments must not load optional farm modules');
  // On a fresh save an ordinary visit still loads no farm view. A later
  // refresh must preserve scroll and rebuild the loaded panel synchronously.
  await page.evaluate(() => localStorage.removeItem('seoulworld-rpg.rural.v1'));
  await open({ lat: 37.4918, lon: 127.985 }, 'ko');
  assert.deepEqual(farmRequests, []);
  await tap('내 농장 열기');
  await page.getByText('한우 사육', { exact: true }).waitFor();
  assert.deepEqual(farmRequests, ['/journey/rural/farm/panel.js']);
  await noOverflow();
  assert.deepEqual(await page.locator('main').evaluate(root => {
    root.style.height = '320px';
    root.style.overflow = 'auto';
    root.scrollTop = 180;
    window.dispatchEvent(new Event('koop:gameday'));
    return [root.scrollTop, root.textContent.includes('한우 사육'), root.textContent.includes('불러오는 중')];
  }), [180, true, false]);
  await page.getByRole('button', { name: /축사 청소/ }).tap();
  await page.getByText('농장 작업을 마쳤어요.', { exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: /한 상자 급여/ }).isDisabled(), true);
  await page.evaluate(() => window.detach());
  assert.equal(await page.locator('main').innerText(), '');
  assert.deepEqual(errors, []);
  console.log('Rural handset: 260 px, harvest, market settlement, reload, KO/EN, teardown passed.');
} finally {
  await browser.close();
}
