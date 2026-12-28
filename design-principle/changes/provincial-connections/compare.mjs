import assert from 'node:assert/strict';
import { fixture, revisionReader } from '../regional-market/compare.mjs';

const before = revisionReader('80b320f14acca58bdf2a4462835b27591e6fa4cc');
const after = revisionReader('bb2c36f4dcde27c01c03082afd2d8f1a8a3f0f66');

export async function run({ page, side, device, url, capture }) {
  const read = path => (side === 'before' ? before : after)(path).replace(/\r\n/g, '\n');
  const { html, script: src } = fixture(read, device === 'mobile');
  const js = read('public/quests/quests.js');
  const start = js.indexOf('const directoryOptions =');
  const end = js.indexOf('      }).catch(() => {});', js.indexOf('appendCities(0);', start));
  assert.ok(start > 0 && end > start);
  const script = src.split('const directoryOptions =')[0] +
    'G.st={pos:P,mode:"walk"}; const sm=cd.summary();\n' + js.slice(start, end);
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
  const count = await page.locator('#q-body .qcard').count();
  console.log('City cards', count, side);
  assert.ok(side === 'before' ? count > 70 : count === 2);
  await capture('overview', '#quest-modal');
  for (const [name, label] of [
    ['itinerary', '당일 여행 짜기'], ['district-tour', '시군 순환 코스'],
    ['rail-transfer', '철도 환승 길찾기'],
  ]) {
    const selector = '#' + name + '-directory';
    if (side === 'after' || name === 'itinerary') {
      await page.getByText(label, { exact: true }).click();
      if (name === 'rail-transfer') {
        const search = page.locator(selector + ' input[type=search]');
        await search.fill('벌교역');
        await search.press('Enter');
      }
      await page.locator(selector + ' article').first().waitFor({ timeout: 15000 });
      const overflow = await page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth);
      assert.ok(overflow <= 1, name + ' overflow ' + overflow);
    }
    await capture(name, '#quest-modal, ' + selector);
    if (side === 'after' || name === 'itinerary') {
      await page.locator(selector + ' .md-header button').click();
      await page.locator(selector).waitFor({ state: 'detached' });
    }
  }
  assert.deepEqual(errors, []);
}
