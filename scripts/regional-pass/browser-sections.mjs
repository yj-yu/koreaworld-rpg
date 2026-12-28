import assert from 'node:assert/strict';
import { market } from './browser-harness.mjs';

// The detail and plan share the expanded catalogue while the sheet is
// open. A fresh visit must still download the current version.
export async function onward(ui) {
  const {net,open,section,load,dialog,btn,tr,close} = ui;
  for (const [key,file,prefix] of [
    ['tourism','heritage-tourism','heritage-tourism-'],
    ['trails','heritage-trails','heritage-trails-'],
    ['bus','transit-bus','transit-extra-'],
    ['ferry','port-yeosu','port-extra-'],
    ['delivery','market-circuits','cargo-extra-']
  ]) {
    const url = '/data/regional-pass/'+file+'.json';
    const before = net.count(url);
    await open();
    await section(key);
    await load.tap();
    await ui.search.waitFor();
    await btn(tr('불러오는 중','Loading')).waitFor({state:'detached'});
    const extra = dialog.locator('[data-route^="'+prefix+'"]').first();
    for (let n=0;n<2 && !await extra.count();n++) await btn(tr('다음','Next')).tap();
    await extra.tap();
    await btn(tr('연결 코스 추천','Plan onward')).tap();
    await dialog.locator('select').first().waitFor();
    assert.equal(net.count(url),before+1,key+' reloaded on planning');
    await btn(/^1\. /).tap();
    await btn(tr('연결 코스 추천','Plan onward')).tap();
    await dialog.locator('select').first().waitFor();
    assert.equal(net.count(url),before+1,key+' reloaded on replanning');
    await close();
    await open();
    await section(key);
    await load.tap();
    await ui.search.waitFor();
    await btn(tr('불러오는 중','Loading')).waitFor({state:'detached'});
    assert.equal(net.count(url),before+2,key+' reused a previous session');
    await close();
  }
}

export async function abandonDownload(ui) {
  const { net, open, section, load, close, layout, page, btn, tr, search } = ui;
  await open();
  await section('delivery');
  const gate = net.pause(market);
  try {
    await load.tap();
    await btn(tr('불러오는 중','Loading')).waitFor();
    assert.ok(await load.or(btn(tr('불러오는 중','Loading'))).isDisabled());
    const request = page.waitForEvent('requestfailed', req => new URL(req.url()).pathname === market);
    await Promise.race([gate.started, page.waitForTimeout(5000).then(() => { throw Error('Pack did not start'); })]);
    await btn(/^‹ /).tap();
    await request;
    await ui.cards.first().waitFor();
    assert.equal(await ui.cards.count(),9);
    await btn(/^‹ /).tap();
    await section('bus');
  } finally {
    gate.release();
  }
  await layout();
  assert.equal(await search.count(),0);
  assert.equal(await ui.dialog.locator('[data-route^="cargo-"]').count(), 0);
  assert.equal(await ui.dialog.getByRole('alert').count(), 0);
  await close();
}

export async function sections(ui) {
  const { net, open, section, load, layout, cards, filter, ids, page, closed, saved, tr, btn } = ui;
  const initial = (await saved()).passStamps;
  const completed = [...initial];
  const deliveries = net.count(market);
  for (const key of ['tourism','trails','bus','ferry']) {
    await open();
    await section(key);
    const baseCount = await cards.count();
    assert.ok(baseCount > 0 && baseCount <= 12);
    await layout();
    const packs = {
      tourism:['heritage-tourism','heritage-tourism-'],
      trails:['heritage-trails','heritage-trails-'],
      bus:['transit-bus','transit-extra-'],
      ferry:['port-yeosu','port-extra-'],
    };
    const [name,prefix] = packs[key];
    const asset = '/data/regional-pass/' + name + '.json';
    assert.equal(net.count(asset),0);
    await load.tap();
    await ui.search.waitFor();
    const summary = ui.dialog.getByRole('status');
    const oldCount = new RegExp('\\b' + baseCount + '$');
    await summary.filter({hasNotText:oldCount}).waitFor();
    assert.ok(Number((await summary.innerText()).match(/\d+$/)[0]) > baseCount);
    assert.equal(net.count(asset),1);
    assert.equal(await filter.locator('[value="today"]').count(),0);
    const next = btn(tr('다음','Next'));
    for (let turn=0;turn<2 && !(await ids()).some(id => id.startsWith(prefix));turn++) {
      assert.ok(await cards.count() <= 6);
      await next.tap();
    }
    await layout();
    const target = ui.dialog.locator('[data-route^="' + prefix + '"]').first();
    const id = await target.getAttribute('data-route');
    assert.ok(id.startsWith(prefix));
    await target.tap();
    await layout();
    assert.equal(await ui.dialog.locator('time').count(), 0);
    await btn(tr('지도에 표시하고 출발','Start on map')).tap();
    await closed();
    const hits = await page.evaluate(() => {
      let n = 0;
      while (passTest.G.map.dest && n < 40) {
        passTest.visit();
        n++;
      }
      return n;
    });
    assert.ok(hits >= 2 && hits < 40);
    completed.push(id);
    assert.deepEqual((await saved()).passStamps,completed);
    assert.equal(net.count(market),deliveries);
  }
}

export async function invalidSave(ui) {
  const { page, boot, saved, open, section, close, cards, btn, tr } = ui;
  const previous = (await saved()).passStamps;
  const favorites = Array.from({length:100}, (_,i) => 'legacy-route-' + i);
  await page.evaluate(favorites => {
    const state = passTest.saved();
    state.passTrip = {category:'delivery',id:'cargo-removed',index:99};
    state.passFavorites = favorites;
    localStorage.setItem(passTest.STORE_KEY, JSON.stringify(state));
  }, favorites);
  await page.reload();
  await boot();
  await open();
  assert.equal((await saved()).passTrip,undefined);
  assert.deepEqual((await saved()).passStamps,previous);
  await section('delivery');
  await cards.first().tap();
  const toggle = ui.dialog.locator('[aria-pressed]');
  await toggle.tap();
  assert.ok(await toggle.isDisabled());
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.deepEqual((await saved()).passFavorites,favorites);
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await ui.closed();
  const chosen = {x:2345,z:8382,label:'custom'};
  await page.evaluate(marker => { passTest.G.map.dest = marker; },chosen);
  await open();
  await btn(tr('여행 그만두기','End journey')).tap();
  assert.deepEqual(await page.evaluate(() => passTest.G.map.dest),chosen);
  assert.equal((await saved()).passTrip,undefined);
  await close();
}
