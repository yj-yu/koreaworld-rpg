import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { attachShoreStarts } from '../scripts/regional-services/attach-shore.mjs';
import { toRow } from '../public/app-ext/regional/place.js';
import { copyStop, matches } from '../public/app-ext/regional/access/plan.js';

const sources = { park: 'wikidata', bus: 'busStops' };
const pin = ['해변공원', -127, 184, 'park'];
const offset = [-3, 6];
const make = () => new Map([['park', [[...pin, 1], ['해변공원', -129, 184, 'park', 2]]]]);
const record = [...pin, ...offset];

test('a shore start is joined only by exact identity and requires a district', () => {
  const groups = make();
  attachShoreStarts(groups, [record]);
  const [wet, dry] = groups.get('park');
  assert.deepEqual(wet, [...pin, 1, { shore: offset }]);
  assert.equal(dry.length, 5);
  assert.throws(() => attachShoreStarts(groups, [record]), /Invalid shore pin/);
  for (const invalid of [
    [record, record], [[...pin, -3, 5]], [[...pin, 47, 26]], [[...pin, -3.5, 6]],
    [['해변공원', -128, 184, 'park', -2, 6]], [['다른공원', -127, 184, 'park', -3, 6]]
  ]) assert.throws(() => attachShoreStarts(make(), invalid));
  const outside = make();
  outside.get('park')[0][4] = 0;
  assert.throws(() => attachShoreStarts(outside, [record]));
});

test('a walking hint cannot be mistaken for an island, a stop or a different itinerary', () => {
  const row = toRow([...pin, 1, { shore: offset }], sources);
  assert.match(row[1], /도보 도착점 약 7 m/);
  assert.deepEqual(row.slice(3, 5), pin.slice(1, 3));
  const copy = copyStop(row);
  assert.ok(matches([row], [copy]));
  copy[6].shore[0] = 7;
  assert.deepEqual(row[6], { shore: offset });
  assert.ok(!matches([row], [copy]));
  assert.ok(!matches([row], [row.slice(0, 5)]));
  for (const value of [0, offset, { shore: [47, 26] }, { shore: [-3, 5] }, { island: offset }]) {
    assert.equal(toRow([...pin, 1, value], sources).length, 5);
  }
  assert.equal(toRow([...pin.slice(0, 3), 'bus', 1, { shore: offset }], sources).length, 5);
});

test('all four catalogs preserve exactly the audited original pins and offsets', () => {
  const read = name => JSON.parse(readFileSync(name, 'utf8'));
  const index = read('public/app-ext/regional-index.json');
  const initial = read('public/app-ext/regional-initials.json');
  const expected = read('data/places/shore-starts.json').map(row => JSON.stringify(row)).sort();
  assert.ok(expected.length);
  for (const table of [Object.values(index.nearby).flat(), index.ko, index.en, initial.initials]) {
    const seen = [];
    for (const entry of table) {
      const text = readFileSync('public/korea/regional-pages/' + entry.at(-1) + '.json', 'utf8');
      if (!text.includes('"shore"')) continue;
      for (const row of JSON.parse(text)) {
        if (!row[5]?.shore) continue;
        const result = toRow(row, index.sources, index.areas);
        seen.push(JSON.stringify([...row.slice(0, 4), ...result[6].shore]));
      }
    }
    assert.deepEqual(seen.sort(), expected);
  }
});
