import assert from 'node:assert/strict';

export async function checkShoreArrival({ page, click, first, read }) {
  const last = () => page.evaluate(() => window.visits.at(-1).slice(0, 2));
  // Shore pins also travel through the itinerary snapshot and the actual
  // recent-results button. Neither can depend on the search page staying open.
  const shore = JSON.parse(read('data/places/shore-starts.json'));
  const [name, px, pz, kind, east, south] = shore
    .filter(r => r[3] !== 'island' && Math.hypot(r[4], r[5]) > 0)
    .sort((a, b) => b[0].length - a[0].length)[0];
  const pin = [px, pz], walk = [px + east, pz + south];
  const previousPos = await page.evaluate(([x, z]) => {
    const before = { ...window.state.pos };
    Object.assign(window.state.pos, { x, z });
    window.search.openModal('');
    return before;
  }, pin);
  await click('menu');
  await click(kind);
  const destination = page.locator('#sw-list [data-i]').filter({ hasText: name }).first();
  const index = await destination.getAttribute('data-i');
  await click('access:choose');
  await click('access:start:' + index);
  await click('access:tripkeep');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  await page.evaluate(pos => {
    Object.assign(window.state.pos, pos);
    window.search.close();
    window.search.openModal('');
  }, previousPos);
  await click('access:tripresume');
  await first.filter({ hasText: name }).tap();
  const previewPin = () => page.evaluate(() => [window.preview.x, window.preview.z]);
  assert.deepEqual(await previewPin(), pin);
  const extra = [];
  const track = request => extra.push(request.url());
  page.on('request', track);
  await page.evaluate(() => window.takeTrip());
  assert.deepEqual(await last(), walk);
  const recent = () => page.evaluate(() => window.saved[0]);
  assert.deepEqual((await recent()).slice(3, 5), pin);
  assert.deepEqual((await recent())[6], { shore: [east, south] });
  await page.evaluate(() => window.search.openModal(''));
  await first.filter({ hasText: name }).tap();
  assert.deepEqual(await previewPin(), pin);
  await page.evaluate(() => window.takeTrip());
  assert.deepEqual(await last(), walk);
  await page.evaluate(() => {
    window.state.mode = 'fly';
    return window.search.visit(window.saved[0]);
  });
  assert.deepEqual(await last(), pin);
  await page.evaluate(() => {
    window.state.mode = 'walk';
    return window.search.visit(window.saved[0], 'link');
  });
  assert.deepEqual(await last(), pin);
  await page.evaluate(() => window.search.visit(window.saved[0], 'offline'));
  assert.deepEqual(await last(), walk);
  page.off('request', track);
  assert.deepEqual(extra, []);
}
