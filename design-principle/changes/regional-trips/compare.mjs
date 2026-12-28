import assert from 'node:assert/strict';
import { fixture, revisionReader } from '../regional-market/compare.mjs';

const before = revisionReader('76849f9b457a993c359a817e8c8077e12c14fac3');
const after = revisionReader('4a836b79dce881256651e927f8a0fb72e5378281');

export async function run({ page, side, device, url, capture }) {
  const read = path => (side === 'before' ? before : after)(path).replace(/\r\n/g, '\n');
  const { html, script } = fixture(read, device === 'mobile', true);
  const packs = [], errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/quests/fixture.js') return route.fulfill({ contentType: 'text/javascript', body: script });
    if (!/^\/[a-z0-9-]+\/[a-z\d_./-]+\.(js|json|css)$/i.test(path) || path.includes('..')) return route.abort();
    if (/^\/data\/(tree|connection|heritage)-local\//.test(path)) packs.push(path);
    const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'application/json';
    return route.fulfill({ contentType: type, body: read('public' + path) });
  });
  await page.clock.setFixedTime(new Date('2026-12-12T10:00:00+09:00'));
  await page.goto(url, { timeout: 90000 });
  await page.evaluate(() => window.mount(true));
  await page.locator('[data-qtab=cities]').evaluate(el =>
    el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }));
  assert.deepEqual(packs, []);
  await capture('quest', '#quest-modal');
  for (const [name, label] of [
    ['itinerary', '당일 여행 짜기'], ['tree', '보호수 탐방'],
    ['connection', '기차역과 터미널 연계 버스'], ['album', '사진 명소 찾기'],
  ]) {
    const selector = '#' + name + '-directory';
    if (side === 'after') {
      const prior = packs.length;
      await page.getByText(label, { exact: true }).click();
      await page.locator(selector + ' article').first().waitFor({ timeout: 15000 });
      assert.equal(packs.length - prior, ['tree', 'connection'].includes(name) ? 1 : 0);
      const overflow = await page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth);
      assert.ok(overflow <= 1, name + ' overflow ' + overflow);
    }
    await capture(name, '#quest-modal, ' + selector);
    if (side === 'after') {
      await page.locator(selector + ' .md-header button').click();
      await page.locator(selector).waitFor({ state: 'detached' });
    }
  }
  assert.deepEqual(errors, []);
}
