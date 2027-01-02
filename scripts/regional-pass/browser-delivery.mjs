import assert from 'node:assert/strict';
import { market } from './browser-harness.mjs';

const id = 'cargo-extra-gokseong';
const byId = (ui, id) => ui.dialog.locator('[data-route="' + id + '"]');
const retry = ui => ui.btn(ui.tr('다시 시도','Retry'));
const back = ui => ui.btn(ui.tr('‹ 오일장 배송','‹ Market deliveries'));
const chip = ui => ui.dialog.locator('[aria-pressed]');

async function expand(ui) {
  await ui.load.tap();
  await ui.load.waitFor({state:'detached'});
  await ui.dialog.getByRole('status').filter({hasText:await ui.deliveryCount()}).waitFor();
}

async function verifyPaging(ui) {
  const { btn, tr, ids, search, filter, sort, cards } = ui;
  const next = btn(tr('다음', 'Next'));
  const prev = btn(tr('이전', 'Previous'));
  const first = await ids();
  assert.equal(first.length, 6);
  assert.ok(await prev.isDisabled());
  await next.tap();
  const last = await ids();
  assert.equal(last.length, 6);
  assert.equal(new Set(first.concat(last)).size, 12);
  assert.ok(await next.isEnabled());
  await prev.tap();
  assert.deepEqual(await ids(), first);
  await search.fill('no matches 000');
  assert.equal(await cards.count(), 0);
  await btn(tr('검색 조건 초기화', 'Clear filters')).tap();
  assert.equal(await search.inputValue(), '');
  assert.deepEqual(await ids(), first);
  await filter.selectOption('saved');
  assert.deepEqual(await ids(), []);
  await filter.selectOption('');
  await sort.selectOption('shortest');
  const distances = await cards.locator('small').evaluateAll(items => items.map(n => parseFloat(n.textContent)));
  assert.ok(distances.every(Number.isFinite));
  assert.deepEqual(distances, distances.toSorted((a,b) => a-b));
  await sort.selectOption('');
}

async function testCalendar(ui) {
  const { filter, cards, tr, dialog, layout } = ui;
  await filter.selectOption('today');
  assert.equal(await cards.count(), 6);
  for (const text of await cards.allInnerTexts()) assert.ok(text.includes(tr('오늘 장날','Market today')));
  await cards.first().tap();
  const dates = await dialog.locator('time').evaluateAll(list => list.map(n => [n.dateTime,n.textContent]));
  assert.equal(dates.length, 2);
  assert.deepEqual(dates[0], ['2027-01-31','2027-01-31']);
  await layout();
  await back(ui).tap();
  assert.equal(await filter.inputValue(), 'today');
  await filter.selectOption('');
}

async function testBookmarks(ui) {
  const { sort, ids, search, saved, tr, filter, dialog } = ui;
  await sort.selectOption('nearest');
  assert.equal((await ids())[0], id);
  const query = tr('ㄱㅅㄱ 옥과', 'GOK-SEONG okgwa');
  await search.fill(query);
  assert.deepEqual(await ids(), [id]);
  await byId(ui,id).tap();
  assert.deepEqual(await dialog.locator('time').allTextContents(), ['2027-02-04', '2027-02-08']);
  assert.equal(await chip(ui).getAttribute('aria-pressed'), 'false');
  await chip(ui).tap();
  assert.equal(await chip(ui).getAttribute('aria-pressed'), 'true');
  assert.deepEqual((await saved()).passFavorites, [id]);
  await back(ui).tap();
  assert.equal(await search.inputValue(), query);
  assert.equal(await sort.inputValue(), 'nearest');
  assert.ok((await byId(ui,id).innerText()).startsWith('★'));
  assert.ok(await byId(ui,id).evaluate(n => document.activeElement === n));
  await search.fill('');
  await filter.selectOption('saved');
  assert.deepEqual(await ids(), [id]);
}

export async function browseAndStart(ui, measure) {
  const { net, open, section, layout, search, btn, tr, closed, saved, page } = ui;
  await open();
  await layout();
  await section('delivery');
  const original = await ui.ids();
  assert.equal(original.length, 9);
  assert.equal(new Set(original).size,9);
  assert.equal(await search.count(),0);
  await layout();
  const browse = '/journey/regional-pass/browse.js';
  assert.equal(net.count(browse),0);
  assert.equal(net.count(market), 0);
  assert.equal(net.bytes(), 0);
  net.once(market, () => ({status:503, body:'Not available'}));
  await ui.load.tap();
  await retry(ui).waitFor();
  await ui.dialog.getByRole('alert').waitFor();
  assert.deepEqual(await ui.ids(),original.slice(0,6));
  await search.fill('okgwa');
  assert.deepEqual(await ui.ids(),[]);
  await retry(ui).tap();
  await byId(ui,id).waitFor();
  assert.equal(await search.inputValue(),'okgwa');
  await search.fill('');
  await ui.dialog.getByRole('status').filter({hasText:await ui.deliveryCount()}).waitFor();
  assert.equal(net.count(market), 2);
  assert.equal(net.count(browse),1);
  await verifyPaging(ui);
  await search.fill('okgwa');
  assert.deepEqual(await ui.ids(),[id]);
  await search.fill('');
  await layout();
  await measure();
  await testCalendar(ui);
  await testBookmarks(ui);
  await byId(ui,id).tap();
  await btn(tr('지도에 표시하고 출발','Start on map')).tap();
  await closed();
  const first = {category:'delivery', id, index:0};
  assert.deepEqual((await saved()).passTrip, first);
  await page.evaluate(() => passTest.visit(121));
  assert.deepEqual((await saved()).passTrip, first);
  await page.evaluate(() => passTest.visit(120));
  assert.deepEqual((await saved()).passTrip, {...first,index:1});
}

export async function restoreAndFinish(ui) {
  const { page, boot, net, open, layout, saved, btn, tr, closed, section, filter, ids, close } = ui;
  const trip = (await saved()).passTrip;
  const oldTarget = await page.evaluate(() => passTest.G.map.dest);
  net.once(market, () => ({contentType:'application/json',body:'{"version":0}'}));
  await page.reload();
  await boot();
  await open();
  await retry(ui).waitFor();
  assert.deepEqual((await saved()).passTrip,trip);
  assert.ok(!await page.evaluate(() => passTest.G.map.dest));
  await retry(ui).tap();
  const show = btn(/^(다음 목적지 표시|Show next stop)/);
  await show.waitFor();
  await layout();
  assert.deepEqual(await page.evaluate(() => passTest.G.map.dest),oldTarget);
  await show.tap();
  await closed();
  await page.evaluate(() => passTest.visit());
  const state = await saved();
  assert.equal(state.passTrip,undefined);
  assert.deepEqual(state.passStamps,[id]);
  assert.deepEqual(state.passFavorites,[id]);
  await page.reload();
  const before = net.requests.length;
  await boot();
  assert.ok(!net.requests.slice(before).some(path => path.includes('/regional-pass/')));
  await open();
  await section('delivery');
  await expand(ui);
  await filter.selectOption('stamped');
  assert.deepEqual(await ids(),[id]);
  await byId(ui,id).tap();
  assert.equal(await chip(ui).getAttribute('aria-pressed'),'true');
  await chip(ui).tap();
  await back(ui).tap();
  await filter.selectOption('saved');
  assert.deepEqual(await ids(),[]);
  assert.deepEqual((await saved()).passFavorites,[]);
  await btn(tr('검색 조건 초기화','Clear filters')).tap();
  await filter.selectOption('todo');
  assert.match(await ui.dialog.getByRole('status').innerText(), await ui.deliveryCount(1));
  await close();
}
