import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { directory } from '../public/app-ext/regional/access/coach-data.js';
import { linkGuide } from '../public/app-ext/regional/access/link-guide.js';
import { segmentGuide } from '../public/app-ext/regional/access/train-change.js';
import { trainStop } from '../public/app-ext/regional/access/rail-data.js';
import { regions, urls } from '../public/app-ext/regional/district/rural-index.js';
import { validate, journeys } from '../public/app-ext/regional/district/rural-service.js';
import { render } from '../public/app-ext/regional/district/rural-view.js';

const asset = file => new URL('../public/' + file, import.meta.url);
const json = url => JSON.parse(readFileSync(url));
const window = { __i18nDict: Response.json(json(asset('i18n/en.json'))) };
runInNewContext(readFileSync(asset('i18n/i18n.js'), 'utf8'), {
  window, document: { documentElement: { nodeType: 0 } }, MutationObserver: class { observe() {} }
});
const i18n = window.__i18n;
await i18n.enable();

test('a departure station is not the transfer station during destination selection', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const data = json(asset('korea/rail-links/direct.json'));
  const stops = ['평창역', '강구역'].map(name => trainStop(data.places.find(p => p[0] === name)));
  const state = { stops, leg: 0, data, day: 1 };
  for (const en of [false, true]) {
    // Search protects place names, so the two surrounding text nodes translate separately.
    const enN = name => en ? '<span translate="no">' + i18n.name(name, 'place') + '</span>' : name;
    const ctx = { signal: new AbortController().signal, enN };
    const page = await segmentGuide('trainxfrom', '0', state, ctx);
    assert.equal(page.access.from[0], '평창역');
    if (en) {
      const parts = page.head.match(/<b>([^<]*)<span translate="no">(Pyeongchang Station)<\/span>([^<]*)<\/b>/);
      assert.ok(parts, page.head);
      assert.equal(i18n.tr(parts[1]) + parts[2] + i18n.tr(parts[3]), 'Departure Pyeongchang Station (one transfer)');
    } else assert.ok(page.head.includes('<b>출발역 평창역 (환승 1회)</b>'));
    const route = await segmentGuide('trainxto', '0', page.access, ctx);
    assert.equal(route.access.to[0], '강구역');
    assert.equal(route.access.options[0].via[0], '동해역');
    assert.ok(route.head.includes(ctx.enN('동해역')));
  }
});

test('village bus instructions and both stop pins distinguish boarding and alighting', t => {
  const region = regions.find(([area]) => area === '강원 평창군');
  const [town, file] = region[1].find(([name]) => name === '대화면');
  const pack = validate(json(urls[file]), region[0], town);
  const index = pack.names.findIndex(([name]) => name === '대화3리');
  const state = { province: '강원', region, town, pack, index, kind: null, day: 1, pairs: false };
  const list = journeys(state);
  state.at = list.findIndex(({ out, leg }) => out && pack.lines[leg[2]][0] === '316');
  assert.ok(state.at >= 0);
  const [, , , a, b] = list[state.at].leg;
  const ko = render(state);
  const [start, end] = [a, b].map(i => pack.stops[i]);
  assert.ok(ko.head.includes('승차 정류장 ' + start[0] + ' → 하차 정류장 ' + end[0]));
  assert.deepEqual(ko.rows.slice(0, 2), [start, end].map(([name, x, z], i) =>
    [name, i ? '하차 정류장' : '승차 정류장', 'p', x, z]));
  assert.ok(!('__i18n' in globalThis));
  globalThis.__i18n = i18n;
  t.after(() => { delete globalThis.__i18n; });
  const en = render(state, name => i18n.place(name));
  assert.ok(en.head.includes('Boarding stop ' + i18n.place(start[0]) + ' → Alighting stop ' + i18n.place(end[0])));
  assert.deepEqual(en.rows, ko.rows);
  assert.deepEqual(en.rows.slice(0, 2).map(row => i18n.name(row[1], 'place')), ['Boarding stop', 'Alighting stop']);
});

test('weekday in parentheses follows the selected service day in an English itinerary', async t => {
  const data = json(asset('korea/rail-links/direct.json'));
  const stops = ['평창역', '강구역'].map(name => trainStop(data.places.find(p => p[0] === name)));
  const enN = name => '<span translate="no">' + i18n.name(name, 'place') + '</span>';
  const ctx = { signal: new AbortController().signal, enN };
  globalThis.__i18n = i18n;
  t.after(() => { delete globalThis.__i18n; });
  for (const [day, label] of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].entries()) {
    const { head } = await segmentGuide('trainx', '', { stops, leg: 0, data, day }, ctx);
    assert.ok(head.includes(enN('강구역') + ' (' + label + ')'));
  }
});

test('the Goyang transfer keeps the measured gap between coach bays', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const data = directory(json(asset('korea/coach-links/index.json')));
  const id = name => data.places.findIndex(p => p[0] === name);
  const changes = [{ from: id('주문진'), via: id('고양'), to: id('포천') }];
  const stops = [['주문진', '', 'p', 162988, -35351], ['포천', '', 'p', 19908, -36714]];
  const state = { data, stops, changes, leg: 0 };
  const signal = new AbortController().signal;
  const ko = await linkGuide('linkvia', '0', state, { signal, enN: s => s });
  const { gap } = ko.access.detail;
  assert.ok(gap > 0 && gap < 1000);
  const value = Math.round(gap) + ' m';
  assert.ok(ko.head.includes('고양 / 환승 승강장 간 추정 직선거리 ' + value));
  globalThis.__i18n = i18n;
  t.after(() => { delete globalThis.__i18n; });
  const enN = name => '<span translate="no">' + i18n.name(name, 'place') + '</span>';
  const en = await linkGuide('linkvia', '0', state, { signal, enN });
  assert.equal(en.access.detail.gap, gap);
  assert.ok(en.head.includes(enN('고양') + ' / Estimated straight-line distance between transfer bays ' + value));
});
