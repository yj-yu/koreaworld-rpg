// node tests/trail-catalog.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchable } from '../public/trails/catalog.js';
import { chain } from '../public/trails/line.js';
import { changeRange, estimateMinutes, freshRange, savedPlans, segmentPlan, storePlan }
  from '../public/trails/plan.js';
import { romanizeKo } from '../src/road-name-roman.js';

// Synthetic midpoints control distance ties independently of administrative labels.
const regions = [
  ['강원특별자치도', '고성군'], ['경상남도', '고성군'], ['경상남도', '통영시'],
  ['전북특별자치도', '임실군'], ['세종특별자치시', ''],
];
const routes = [
  { id: 'r10', name: '바다길', en: 'Coastal Trail', from: '항구', to: '등대', kind: 'hiking',
    pages: ['1a00000000000001', '1a00000000000002'],
    legs: [[3000, 12701000, 3600000, [0], 0, 0, null, null],
      [10000, 12708000, 3600000, [1, 2], 2, 1, 80, 100]] },
  { id: 'r20', name: '바다길 순환', en: 'Coastal Trail Loop', kind: 'bicycle',
    pages: ['2a00000000000001'], legs: [[3001, 12700000, 3600000, [1], 1, 0, 0, 0]] },
  { id: 'r30', name: '강변길', en: 'Riverside', kind: 'foot',
    pages: ['3a00000000000001'], legs: [[1400, 12702000, 3600000, [3], 3, 0, 15, 5]] },
];
const initials = s => ({ 바다길: 'ㅂㄷㄱ', 고성군: 'ㄱㅅㄱ', 강변길: 'ㄱㅂㄱ' })[s] || '';
const catalog = searchable({ routes, regions }, romanizeKo, initials);
const here = [127, 36];
const ids = (options, plans) => catalog.results(options, here, plans).map(hit => hit.route.id);

test('exact name precedes nearby substring and unqualified search uses midpoint distance', () => {
  assert.deepEqual(ids({}), ['r20', 'r10', 'r30']);
  assert.deepEqual(ids({ query: '바다길' }), ['r10', 'r20']);
  assert.deepEqual(ids({ query: '  COÁSTAL   Trail  ' }), ['r10', 'r20']);
  assert.deepEqual(ids({ query: 'Coastal-Trail' }), ['r10', 'r20']);
  assert.deepEqual(ids({ query: 'ㅂㄷㄱ ㄱㅅㄱ' }), ['r10']);
  assert.deepEqual(ids({ query: 'hanggu 등대' }), ['r10']);
});

test('province aliases disambiguate homonymous counties without crossing section boundaries', () => {
  assert.deepEqual(ids({ query: 'Gangwon 고성군' }), ['r10']);
  assert.deepEqual(ids({ query: '경남 고성군' }), ['r20', 'r10']);
  assert.deepEqual(ids({ query: '전라북도 임실군' }), ['r30']);
  assert.deepEqual(ids({ query: 'JEONBUK ㄱㅂㄱ' }), ['r30']);
  assert.deepEqual(ids({ query: '강원도', district: '통영시' }), []);
  assert.deepEqual(ids({ query: '고성군 통영시' }), []);
  assert.deepEqual(ids({ query: '통영시', province: '경상남도' }), ['r10']);
  const hit = catalog.results({ query: '통영시' }, here)[0];
  assert.equal(hit.best.area, 2);
  assert.deepEqual(hit.choices.map(c => c.index), [1]);
  assert.deepEqual(catalog.counties('경상남도'), ['고성군', '통영시']);
  assert.deepEqual(catalog.counties('세종특별자치시'), []);
  assert.equal(catalog.provinces.length, 4);
});

test('distance bands, mode and stops apply before choosing the best section', () => {
  assert.deepEqual(ids({ mode: 'bike' }), ['r20']);
  assert.deepEqual(ids({ mode: 'walk' }), ['r10', 'r30']);
  assert.deepEqual(ids({ maxM: 3000 }), ['r10', 'r30']);
  assert.deepEqual(ids({ minM: 3001, maxM: 10000 }), ['r20', 'r10']);
  assert.deepEqual(ids({ minM: 10001 }), []);
  assert.deepEqual(ids({ withStops: true, mode: 'walk' }), ['r30', 'r10']);
  assert.deepEqual(ids({ order: 'short' }), ['r30', 'r10', 'r20']);
  assert.deepEqual(ids({ order: 'long' }), ['r10', 'r20', 'r30']);
  // Unknown elevation should not count as a flat walk.
  assert.deepEqual(ids({ order: 'climb' }), ['r20', 'r30', 'r10']);
  const route = catalog.results({ order: 'climb' }, here).at(-1);
  assert.deepEqual(route.choices.map(c => c.index), [1, 0]);
});

test('only saved chooses the stored section, including when a different one is closer', () => {
  const plans = [{ id: 'r10', index: 1 }];
  assert.deepEqual(ids({ onlySaved: true }, []), []);
  assert.deepEqual(ids({ onlySaved: true, maxM: 3000 }, plans), []);
  const [match] = catalog.results({ onlySaved: true }, here, plans);
  assert.equal(match.best.index, 1);
  assert.equal(match.plan, plans[0]);
  assert.equal(catalog.results({}, here, plans)[1].best.index, 0);
});

test('scrubber clamps, prevents inverted or tiny ranges and mirrors the same selection', () => {
  const start = freshRange(1000);
  const change = (s, action, n) => changeRange(s, 1000, action, n);
  assert.equal(change(start, 'seek', NaN), start);
  assert.equal(change(start, 'seek', -1).cursorM, 0);
  assert.equal(change(start, 'seek', 1500).cursorM, 1000);
  const from = change(change(start, 'seek', 124.7), 'start');
  assert.equal(from.loM, 125);
  const invalid = change(from, 'seek', 174);
  assert.equal(change(invalid, 'end'), invalid);
  const selected = change(change(from, 'seek', 175), 'end');
  assert.equal(selected.hiM, 175);
  const reversed = change(selected, 'reverse');
  assert.deepEqual(reversed, { loM: 825, hiM: 875, cursorM: 825, reverse: true });
  assert.deepEqual(change(reversed, 'reverse'), selected);
  assert.deepEqual(change(reversed, 'reset'), freshRange(1000, true));
  const short = changeRange(freshRange(25), 25, 'seek', 15);
  assert.equal(changeRange(short, 25, 'start'), short);
  assert.equal(changeRange(short, 25, 'end'), short);
});

test('reversing the same physical segment flips endpoints and net height exactly once', () => {
  const points = [[127, 35], [127, 35.0045], [127, 35.009]];
  const section = { ...chain(points, 1000), lengthM: 1000, profile: [10, 30, 100, 50, 90] };
  const range = { loM: 125, hiM: 750, cursorM: 300, reverse: false };
  const forward = segmentPlan(section, range);
  const reverse = segmentPlan(section, changeRange(range, 1000, 'reverse'));
  assert.equal(forward.lengthM, 625);
  assert.deepEqual(forward.relief, { min: 20, max: 100, delta: 30 });
  assert.deepEqual(reverse.relief, { min: 20, max: 100, delta: -30 });
  assert.deepEqual(reverse.origin, forward.end);
  assert.deepEqual(reverse.end, forward.origin);
  // The progress tracker handles reversal. The origin data stays in source order.
  assert.deepEqual(reverse.points, forward.points);
  assert.deepEqual(forward.points[1], points[1]);
  assert.equal(segmentPlan({ ...section, profile: null }, range).relief, null);
});

test('time estimate rounds travel up and includes a single rest allowance', () => {
  assert.equal(estimateMinutes(1000, 4, 5), 20);
  assert.equal(estimateMinutes(1001, 4, 5), 21);
  for (const args of [[0, 4], [-1, 4], [1000, 0], [200, NaN], [1, Infinity], [100, 3, -1]]) {
    assert.throws(() => estimateMinutes(...args), RangeError);
  }
});

function memory(raw) {
  return {
    getItem(key) { assert.equal(key, 'seoulworld.trail-plans.v1'); return raw; },
    setItem(key, next) { assert.equal(key, 'seoulworld.trail-plans.v1'); raw = next; },
  };
}

test('storage failures, malformed entries and stale page digests cannot select a wrong section', () => {
  for (const raw of [null, '', '{', '123', '{}', '[null,false,{}]', ' '.repeat(8200) + '[]']) {
    assert.deepEqual(savedPlans(routes, memory(raw)), []);
  }
  const denied = { getItem() { throw Error('denied'); }, setItem() { throw Error('full'); } };
  assert.deepEqual(savedPlans(routes, denied), []);
  assert.throws(() => storePlan([], routes[0], 0, freshRange(3000), denied), /full/);
  const good = { id: 'r10', index: 1, key: routes[0].pages[1], reverse: true, loM: 400, hiM: 620 };
  const invalid = [
    { id: 'r666' }, { index: -1 }, { index: 0 }, { index: 1.5 }, { index: 2 },
    { key: 'stale' }, { reverse: 'true' }, { hiM: 10001 }, { loM: -1 },
    { hiM: 449 }, { loM: 500.5 }, { hiM: 600.2 }, { loM: 900 },
  ].map(patch => ({ ...good, ...patch }));
  const raw = JSON.stringify([...invalid, good, { ...good, hiM: 700 }]);
  assert.deepEqual(savedPlans(routes, memory(raw)), [good]);
  assert.deepEqual(savedPlans(routes, memory(' '.repeat(8192) + raw)), []);
});

test('saving replaces one route without storing location, caps recency and supports removal', () => {
  const storage = memory();
  const all = Array.from({ length: 22 }, (_, i) => ({ ...routes[0], id: 'r' + (100 + i) }));
  let plans = [];
  for (const route of all) plans = storePlan(plans, route, 0, freshRange(3000), storage);
  assert.deepEqual(savedPlans(all, storage).map(p => p.id), all.slice(-20).reverse().map(r => r.id));
  const range = { ...freshRange(10000, true), cursorM: 125, x: 888, z: 123 };
  plans = storePlan(plans, all[5], 1, range, storage);
  assert.equal(plans.length, 20);
  assert.deepEqual(savedPlans(all, storage)[0], {
    id: all[5].id, index: 1, key: all[5].pages[1], reverse: true, loM: 0, hiM: 10000,
  });
  storePlan(plans, all[5], 1, null, storage);
  const after = savedPlans(all, storage);
  assert.equal(after.length, 19);
  assert.ok(after.every(p => p.id !== all[5].id));
});

test('joined province, district and trail terms resolve on one section', () => {
  for (const query of ['고성군바다길', '고성군 바다길', '고성군-바다길', 'Goseong-gunCoastalTrail']) {
    assert.deepEqual(ids({query}), ['r20', 'r10'], query);
  }
  for (const query of ['강원고성군바다길', '강원도고성군 바다길', '강원특별자치도고성군', 'gangwonGoseong-gunCoastalTrail']) {
    const result = catalog.results({query}, here);
    assert.deepEqual(result.map(r => r.route.id), ['r10'], query);
    assert.deepEqual(result[0].choices.map(c => [c.index, c.area]), [[0, 0]], query);
  }
  assert.deepEqual(ids({query:'ㄱㅅㄱㅂㄷㄱ'}), ['r10']);
  assert.deepEqual(ids({query:'경남고성군바다길',mode:'bike'}), ['r20']);
  assert.deepEqual(ids({query:'강원고성군바다길',province:'경상남도'}), []);
  assert.deepEqual(ids({query:'강원고성군바다길',district:'통영시'}), []);
  assert.deepEqual(ids({query:'강원도통영시바다길'}), []);
  assert.deepEqual(ids({query:'전북전라북도'}), [], 'separate aliases never form a longer name');
  assert.deepEqual(ids({query:'고성바다길'}), [], 'a stem alone is not a delimiter');
  assert.deepEqual(ids({query:'통영시바다길 고성군'}), [], 'two areas sharing a leg cannot satisfy one query');
  assert.deepEqual(ids({query:'강원고성군바다길',onlySaved:true},[{id:'r10',index:1}]), []);
  assert.deepEqual(ids({query:'강원고성군바다길',withStops:true}), []);
  assert.deepEqual(ids({query:'고성군항구 등대',maxM:3000}), ['r10']);
});

test('a matching name fragment does not waive the joined county requirement', () => {
  const route = {...routes[0], name: '강원 고성군 바다길 연장'};
  const local = searchable({routes:[route], regions}, romanizeKo, initials);
  const [hit] = local.results({query:'강원고성군바다길'}, here);
  assert.deepEqual(hit.choices.map(c => c.index), [0]);
});

test('a place word within an official title is preserved after a separate district filter', () => {
  const route = {...routes[0], name: '국토종주 통영시자전거길'};
  const local = searchable({routes:[route], regions}, romanizeKo, initials);
  const [hit] = local.results({query:'강원 고성군 국토종주 통영시자전거길'}, here);
  assert.deepEqual(hit.choices.map(c => c.index), [0]);
});
