import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stopGroups, stopKinds, visibleStops } from '../public/trails/stops.js';

const stop = (kind, alongM, distanceM = 0) => Object.freeze({
  kind, alongM, distanceM, id: 'n' + alongM, name: '', en: '', lon: 127, lat: 36,
});
const pins = Object.freeze([
  stop('shelter', 900),
  stop('guidepost', 100),
  stop('toilets', 200, 12),
  stop('drinking_water', 200, 4),
  stop('viewpoint', 750),
]);
const list = (options = {}) => visibleStops(pins, { lengthM: 1000, ...options });
const kinds = rows => rows.map(row => row.kind);

test('lists positions from chosen start, keeping lateral distance separate', () => {
  const rows = list({ atM: 250 });
  assert.deepEqual(rows.map(row => row.aheadM), [-150, -50, -50, 500, 650]);
  assert.deepEqual(rows.map(row => row.markM), [100, 200, 200, 750, 900]);
  assert.deepEqual(rows.map(row => row.distanceM), [0, 4, 12, 0, 0]);
  assert.equal(rows[0].id, 'n100');
  assert.equal(pins[0].markM, undefined);
});

test('reversing preserves original stored position and honors cursor direction', () => {
  const rows = list({ reverse: true, atM: 250 });
  assert.deepEqual(rows.map(row => row.alongM), [900, 750, 200, 200, 100]);
  assert.deepEqual(rows.map(row => row.markM), [100, 250, 800, 800, 900]);
  assert.deepEqual(rows.map(row => row.aheadM), [-150, 0, 550, 550, 650]);
  assert.deepEqual(kinds(list({ reverse: true, atM: 250, aheadOnly: true, limit: 1 })), ['viewpoint']);
  assert.deepEqual(list({ atM: 901, aheadOnly: true }), []);
});

test('filter before pagination with no gaps, ties ordered by proximity', () => {
  const options = { group: 'services', atM: 120, aheadOnly: true, limit: 1 };
  assert.deepEqual(kinds(list(options)), ['drinking_water']);
  assert.deepEqual(kinds(list({ ...options, offset: 1 })), ['toilets']);
  assert.deepEqual(list({ ...options, offset: 2 }), []);
  assert.deepEqual(kinds(list({ group: 'rest' })), ['shelter']);
  assert.deepEqual(kinds(list({ group: 'sights' })), ['guidepost', 'viewpoint']);
});

test('all stop types belong to exactly one group and carry bilingual labels', () => {
  const all = Object.keys(stopKinds).map((kind, i) => stop(kind, i));
  const options = { lengthM: 1000, limit: Infinity };
  const groups = Object.keys(stopGroups).filter(group => group !== 'all');
  const split = groups.flatMap(group => kinds(visibleStops(all, { ...options, group })));
  assert.deepEqual(split.sort(), Object.keys(stopKinds).sort());
  assert.equal(visibleStops(all, { lengthM: 1000 }).length, 8);
  assert.equal(visibleStops(all, options).length, all.length);
  for (const [ko, en] of Object.values({ ...stopKinds, ...stopGroups })) {
    assert.match(ko, /[가-힣]/);
    assert.match(en, /[a-zA-Z]/);
    assert.doesNotMatch(en, /[가-힣]/);
  }
  assert.match(stopKinds.drinking_water[1], /unverified/i);
});

test('reject unusable inputs, unknown types and inherited keys', () => {
  assert.deepEqual(visibleStops(null), []);
  for (const options of [
    { group: 'constructor' }, { group: 'missing' }, { offset: -1 },
    { limit: 0 }, { limit: 2.5 }, { atM: NaN }, { lengthM: Infinity }, { lengthM: 0 },
  ]) assert.deepEqual(list(options), []);
  const bad = [null, stop('toString', 12), stop('bench', -3), stop('bench', NaN)];
  assert.deepEqual(visibleStops(bad, { lengthM: 90 }), []);
});

test('rounding cannot put a pin beyond an endpoint', () => {
  const rows = visibleStops([stop('bench', 101)], { lengthM: 100.8, reverse: true });
  assert.equal(rows[0].markM, 0);
  assert.equal(rows[0].aheadM, 0);
});
