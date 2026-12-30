import assert from 'node:assert/strict';
import { fixture, revisionReader } from '../regional-market/compare.mjs';

const before = revisionReader('fc637ab328fe55bb361a2b53f6b78ead022cc334');
const after = revisionReader('7d314f3fe92161c0d6a433392fcdceb7b29028a7');

export async function run({ page, side, device, url, capture }) {
  page.setDefaultTimeout(60000);
  const read = path => (side === 'before' ? before : after)(path).replace(/\r\n/g, '\n');
  const { html, script: src } = fixture(read, device === 'mobile');
  const js = read('public/quests/quests.js');
  const start = js.indexOf('const directoryOptions =');
  const end = js.indexOf('      }).catch(() => {});', js.indexOf('appendCities(0);', start));
  assert.ok(start > 0 && end > start);
  const script = src.split('const directoryOptions =')[0] +
    'window.cd=cd; G.st={pos:P,mode:"walk"}; const station=cd.rail.stations.find(s=>s.name==="문경"); Object.assign(P,{x:station.x,z:station.z}); window.toMarket=()=>{const [x,z]=toXZ(37.89144,128.82691);Object.assign(P,{x,z});}; const sm=cd.summary();\n' + js.slice(start, end);
  const packs = [], errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/quests/fixture.js') return route.fulfill({ contentType: 'text/javascript', body: script });
    if (!/^\/[a-z0-9-]+\/[a-z\d_./-]+\.(js|json|css)$/i.test(path) || path.includes('..')) return route.abort();
    if (/district-tour-|rail-transfer-/.test(path)) packs.push(path);
    const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
    return route.fulfill({ contentType: type, body: read('public' + path) });
  });
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00+09:00'));
  await page.goto(url, { timeout: 90000 });

  await page.locator('[data-qtab=cities]').evaluate(el =>
    el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }));
  assert.deepEqual(packs, []);

  await transitCapture(page, side, capture);
  await walksCapture(page, side, capture);
  await page.evaluate(() => window.toMarket());
  await marketCapture(page, side, capture);
  assert.equal(await page.locator('dialog').count(), 0);
  assert.deepEqual(errors, []);
}

async function transitCapture(page, side, capture) {
  const rail = page.locator('#rail-transfer-directory');
  const bus = page.locator('#connection-directory');
  const close = async dialog => {
    await dialog.locator('.md-header button').click();
    await dialog.waitFor({ state: 'detached' });
  };
  await page.getByText('철도 환승 길찾기', { exact: true }).click();
  const search = rail.locator('input[type=search]');
  await search.fill('나주역');
  await search.press('Enter');
  await rail.locator('article strong').filter({ hasText: /→ 나주역$/ }).waitFor();
  await rail.evaluate(el => { el.scrollTop = 0; });
  await capture('rail-arrival', '#quest-modal, #rail-transfer-directory');

  if (side === 'after') {
    await rail.locator('.rail-onward').click();
    await bus.locator('article strong').filter({ hasText: /^나주역 →/ }).first().waitFor();
    await bus.evaluate(el => { el.scrollTop = 0; });
  }
  await capture('rail-onward', '#quest-modal, #rail-transfer-directory, #connection-directory');
  if (side === 'after') await close(bus);
  await close(rail);
}

// Both snapshots use the same completed Mungyeong circuit and location.
async function walksCapture(page, side, capture) {
  await page.evaluate(() => {
    window.cd.tour.saved.done['district:경북 문경시'] = Date.now() - 60000;
  });
  await page.getByText('시군 순환 코스', { exact: true }).click();
  const first = page.locator('#district-tour-directory');
  await first.locator('article').first().waitFor();
  await first.locator('select').first().selectOption('경북');
  const extra = first.getByRole('button', { name: '숨은 산책 코스' });
  if (side === 'after') {
    await extra.click();
    await first.waitFor({ state: 'detached' });
  } else assert.equal(await extra.count(), 0);
  const selector = side === 'after' ? '#district-walk-directory' : '#district-tour-directory';
  const directory = page.locator(selector);
  await directory.locator('input[type=search]').fill('문경시');
  await directory.locator('article').first().waitFor({ timeout: 15000 });
  assert.equal(await directory.locator('article').count(), 1);
  if (side === 'after') {
    await directory.getByRole('button', { name: '산책 시작 경북 문경시' }).waitFor();
  } else assert.match(await directory.locator('article strong').innerText(), /✅/);
  const overflow = await directory.evaluate(el => el.scrollWidth - el.clientWidth);
  assert.ok(overflow <= 1, 'walk directory overflow ' + overflow);
  await capture('walks', '#quest-modal, ' + selector);
  await directory.locator('.md-header button').click();
  await directory.waitFor({ state: 'detached' });
}

async function marketCapture(page, side, capture) {
  const dialog = page.locator('#market-directory');
  await page.getByText('지역 장날 찾기', { exact: true }).first().click();
  await dialog.locator('article').first().waitFor({ timeout: 15000 });
  await dialog.locator('input[type=search]').fill('주문진종합시장');
  const market = dialog.locator('article');
  assert.equal(await market.count(), 1);
  assert.match(await market.innerText(), /주문진종합시장/);
  assert.match(await market.innerText(), /0\.0 km/);
  if (side === 'after') {
    await market.getByText('장날 퀴즈 풀기', { exact: true }).click();
    const options = market.locator('.md-actions button');
    assert.equal(await options.count(), 3);
    assert.ok((await options.allTextContents()).includes('12-16'));
  }
  await market.evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await capture('market-calendar', '#quest-modal, #market-directory');
  await dialog.locator('.md-header button').click();
  await dialog.waitFor({ state: 'detached' });
}
