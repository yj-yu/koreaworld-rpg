import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bestRides } from '../public/app-ext/regional/access/local-rides.js';
import { findTransfer } from '../public/app-ext/regional/access/local-transfer.js';
import { separation } from '../public/app-ext/regional/access/plan.js';

const pin = ([x, z]) => ['Pin', '', 'p', x, z];

// The pin can be closer than the actual interchange. A walk back to it
// would erase the benefit of one leg, but neither bus requires that walk.
for (const [region, a, b, c, incoming, outgoing, bay] of [
  ['Goseong', [134084, -85440], [135871, -85455], [135386, -86100], '11', '1', '오호리'],
  ['Geoje', [154647, 298874], [153630, 300382], [153041, 299896], '61-1', '20', '옥림아파트교차로'],
  ['Gangwon', [107931, 31616], [107911, 30566], [107755, 30227], '주천~운학', '24', '계야강'],
  ['North Gyeonggi', [-5380, -42896], [-6782, -41633], [-6586, -41142], '92', '30', '마지2리'],
  ['South Gyeonggi', [-2219, 26313], [-2570, 27171], [-3217, 24292], '100-1', '55', '부곡2단지아파트후문'],
  ['Chungcheong', [-6104, 136264], [-5665, 136637], [-3794, 142784], '601', '203', '대흥2리'],
  ['Gyeongbuk', [85281, 135473], [85823, 135499], [86129, 130728], '930', '711', '모서'],
  ['Gyeongnam', [100981, 292616], [97790, 291506], [97266, 291312], '190', '100', '삼천포시외버스터미널'],
  ['Jeolla', [-4068, 165561], [-1838, 164130], [-1551, 163212], '5471', '5333', '함열환승장'],
  ['Jeju', [-14296, 469963], [-15747, 464075], [-15534, 464646], '732-1', '221', '성읍환승정류장(성읍1리사무소)']
]) test(region + ' connects at ' + bay + ' without walking to the search pin', async t => {
  const urls = new Set();
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(!urls.has(url.href));
    urls.add(url.href);
    return new Response(readFileSync(url));
  });
  const [start, via, end] = [a, b, c].map(pin);
  const { pairs } = await findTransfer(start, via, end, { signal: new AbortController().signal });
  const match = pairs.find(p => p.first.no === incoming && p.second.no === outgoing);
  assert.ok(match);
  const { first, second, gap, days } = match;
  assert.equal(first.to[0], bay);
  assert.equal(second.from[0], bay);
  assert.equal(gap, 0);
  assert.equal(separation(first.to, second.from), 0);
  assert.ok(first.access >= separation(start, via) || second.access >= separation(via, end));
  assert.ok(first.start < separation(start, first.to));
  assert.ok(second.end < separation(second.from, end));
  assert.ok(first.start + second.end < separation(start, end));
  assert.ok(first.end <= 1200 && second.start <= 1200);
  assert.ok(days.some(Boolean));
});

test('a late ordinary service replaces the entire fallback without stale call indices', () => {
  const a = pin([0, 0]), b = pin([1000, 0]);
  const point = xy => ({ stop: pin(xy), start: separation(pin(xy), a), end: separation(pin(xy), b) });
  const service = (no, from, to) => ({
    no, turn: 0, counts: [1, 0, 0], estimate: 0,
    calls: [{ index: 3, point: point(from) }, { index: 4, point: point(to) }]
  });
  const extras = Array.from({ length: 14 }, (_, i) => service(String(i), [0, 600], [1000, 600]));
  assert.deepEqual(bestRides(extras, a, b), [], 'direct searches still require a shorter walk');
  const selected = [];
  assert.equal(bestRides(extras, a, b, selected).length, 13);
  assert.equal(selected.length, 12);
  const normal = service('regular', [0, 0], [1000, 0]);
  for (const routes of [[normal, ...extras], [...extras, normal]]) {
    const choices = [];
    assert.deepEqual(bestRides(routes, a, b, choices), bestRides([normal], a, b));
    assert.deepEqual(choices, [{ route: normal, startIndex: 3 }]);
  }
  for (const bad of [service('back', [1000, 0], [0, 0]), service('loop', [500, 0], [500, 0])]) {
    assert.deepEqual(bestRides([bad], a, b, []), []);
  }
});
