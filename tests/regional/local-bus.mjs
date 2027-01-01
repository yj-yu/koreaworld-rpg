import assert from 'node:assert/strict';

export async function ruralRide({ page, click, inp, first, savedBefore }) {
  await page.locator('[data-region="access:tripkeep"]').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('menu');
  await inp.fill('평창버스터미널');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await click('access:tripkeep');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  await inp.fill('장평시외버스터미널');
  await first.filter({ hasText: '장평시외버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:tripchoose');
  await click('access:tripadd:0');
  await click('access:local');
  await click('access:localleg:0');
  await page.locator('[data-region="access:localride:0"]').filter({ hasText: '316' }).waitFor();
  await click('access:localride:0');
  await page.locator('#sw-list').filter({ hasText: '이미 승하차 위치가 포함된 구간입니다' }).waitFor();
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:back');
  await click('access:tripclear');
  await page.locator('[data-region="access:tripkeep"]').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  assert.equal(await page.evaluate(() => JSON.stringify(window.saved)), savedBefore);
}

// A trip with no through bus. Selecting a connection must leave all
// three saved pins intact and must not persist any of the suggested bays.
export async function ruralTransfer({ page, click, inp, first, savedBefore }) {
  const action = name => page.locator('[data-region="access:' + name + '"]');
  await click('menu');
  for (const [i, name] of ['설악산관리사무소', '관광수산시장사거리', '설악해변'].entries()) {
    await inp.fill(name);
    await first.filter({ hasText: name }).waitFor();
    await click('access:choose');
    if (i) await click('access:tripchoose');
    await click(i ? 'access:tripadd:0' : 'access:start:0');
    if (!i) await click('access:tripkeep');
    await action('tripclear').waitFor();
  }
  await click('access:local');
  await click('access:localvia:0');
  await action('localpair:0').waitFor();
  await click('access:localpair:0');
  await action('localpairs').waitFor();
  await first.filter({ hasText: '설악산관리사무소' }).waitFor();
  const list = page.locator('#sw-list');
  assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.match(await list.innerText(), /환승 정류장 사이 직선거리/);
  await click('access:localpairs');
  await click('access:back');
  await action('tripclear').waitFor();
  for (const name of ['설악산관리사무소', '관광수산시장사거리', '설악해변']) {
    assert.ok((await list.innerText()).includes(name));
  }
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('access:tripresume');
  await click('access:tripclear');
  await action('tripkeep').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  assert.equal(await page.evaluate(() => JSON.stringify(window.saved)), savedBefore);
}
