import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findLinks, verifySharedStops } from '../tools/regional-transit/links.mjs';
import { platformX, platformZ } from '../public/app-ext/regional-transit/planner-walk.js';

const pack = id => JSON.parse(readFileSync(new URL('../public/data/regional-transit/' + id + '.json', import.meta.url)));
const stop = (area, code) => {
  const point = pack(area).stops.find(s => s.id.endsWith('-' + code));
  assert(point, area + ' ' + code);
  return point;
};

// Reduce each pair to one alighting event and one boarding event. Keep the
// delivered coordinates and shelters. The remote endpoints cannot connect.
function fixture(id, point, exit) {
  const other = { ...point, id: 'other', lat: point.lat + (exit ? -0.1 : 0.1) };
  return { id, stops: [point, other], routes: [{ stops: exit ? [1, 0] : [0, 1] }] };
}

const source = 'kr-jeolla-jeonju', dest = 'kr-jeolla-wanju';
const code = 'GGB312500010';
const a = stop(source, code), b = stop(dest, code);
const pair = (from, to) => findLinks([fixture(source, from, true), fixture(dest, to, false)]).get(source);
const same = [{ id: dest, same: 1, walk: 0 }], walk = [{ id: dest, same: 0, walk: 1 }];
assert.equal(a.name, '삼례시외버스터미널');
assert.notEqual(a.id, b.id);
assert.deepEqual(pair(a, b), same);
assert.deepEqual(pair(a, { ...b, lat: b.lat + 0.00001 }), walk);
assert.deepEqual(pair(a, { ...b, name: b.name + ' opposite' }), walk);
assert.deepEqual(pair(a, { ...b, id: a.id }), walk, 'wrong municipal prefix');
assert.deepEqual(pair({ ...a, id: 'jeonju-HS82' }, { ...b, id: 'wanju-HS82' }), walk);
const shelter = [platformX(a) + 5, platformZ(a)];
assert.deepEqual(pair(a, { ...b, shelter }), walk);
assert.deepEqual(pair({ ...a, shelter }, { ...b, shelter }), same);

// A disagreeing third feed must leave the two agreeing bays intact.
const first = fixture('kr-jeolla-iksan', { ...a, id: 'iksan-' + code, shelter }, false);
const stations = [first, fixture(source, a, true), fixture(dest, b, false)];
const three = [...same, { id: first.id, same: 0, walk: 1 }];
assert.deepEqual(findLinks(stations).get(source), three);
assert.deepEqual(findLinks(stations.reverse()).get(source), three);

// Two identical exports may share the same mistake. The compiler checks
// the national file even when the local exports agree with one another.
assert.throws(() => pair({ ...a, id: 'jeonju-ZZB9999999999' }, { ...b, id: 'wanju-ZZB9999999999' }),
  /Unknown national stop/);
assert.throws(() => pair({ ...a, name: 'Wrong bay' }, { ...b, name: 'Wrong bay' }),
  /Conflicting national stop/);
const shared = new Map([[code, new Set([a])]]);
const official = { ...a, id: code };
assert.throws(() => verifySharedStops(shared, [official, official]), /Ambiguous national stop/);
assert.throws(() => verifySharedStops(shared, [{ ...official, lon: a.lon + 0.00001 }]), /Conflicting national stop/);

// A short local-looking code and a single-letter prefix are both present
// in the national register. Each accepted type must survive the build.
for (const [left, right, key] of [
  ['kr-gyeongbuk-chilgok', 'kr-gyeongbuk-gumi', 'GMB4'],
  ['kr-chungcheong-buyeo', 'kr-chungcheong-cheongyang', 'K296000034'],
  ['kr-chungcheong-seocheon', 'kr-jeolla-gunsan', 'GUB2615440']
]) {
  const links = findLinks([fixture(left, stop(left, key), true), fixture(right, stop(right, key), false)]);
  assert.deepEqual(links.get(left), [{ id: right, same: 1, walk: 0 }], key);
  assert.deepEqual(links.get(right), []);
}
console.log('PASS cross-municipal transfer identity and official registry checks');
