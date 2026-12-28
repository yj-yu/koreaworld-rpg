import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reviewedVenues } from '../scripts/regional-services/festival-venues.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { initialKey, MAX_PAGES, PAGE_BYTES } from '../public/app-ext/regional/indexing.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = path => JSON.parse(readFileSync(path));
const data = read('data/places/festival-venues.json');
const areas = loadAreas();
const collect = (snapshot, groups = new Map(), terrain) =>
  [...reviewedVenues(snapshot, groups, areas, terrain)];

test('the projected festival archive matches each reviewed game point and its district', () => {
  const approved = read('data/places/festival-venues-reviewed.json');
  const points = collect(data);
  assert.ok(points.length && points.length === approved.length);
  const actual = points.map(({ name, x, z, kind }) =>
    ({ district: areas.names[areas.at(x,z)], name, x, z, kind }));
  assert.deepEqual(new Set(actual), new Set(approved));
});

test('fail closed on changed terms, unreviewed fields, district drift and unsuitable terrain', () => {
  const row = data.rows[0];
  assert.throws(() => collect({ ...data, license: '' }), /source/);
  assert.throws(() => collect({ ...data, rows: [[...row, 'email']] }), /fields/);
  for (const [i, value] of [[1,row[1] + ' 오류'], [2,'<venue>'], [3,null], [5,'2026-02-30'], [7,'market']]) {
    assert.throws(() => collect({ ...data, rows: [row.with(i,value)] }), /venue/);
  }
  for (const cover of [13,255]) {
    assert.throws(() => collect(data, new Map(), () => [0,0,cover,0]), /coordinates/);
  }
});

test('a later register takes precedence without suppressing a distant namesake', () => {
  const [first] = collect(data);
  const prior = offset => new Map([[first.kind, [[first.name,first.x + offset,first.z]]]]);
  assert.equal(collect(data, prior(80)).length, data.rows.length - 1);
  assert.equal(collect(data, prior(1200)).length, data.rows.length);
});

test('each reviewed venue is reachable by name, initials, romanization and proximity', async () => {
  const index = read('public/app-ext/regional-index.json');
  const initials = read('public/app-ext/regional-initials.json');
  const signal = new AbortController().signal;
  for (const { name, x, z, kind } of collect(data)) {
    for (const request of [{ kind }, { query:name }, { query:romanizeKo(name) }, { initials:initialKey(name) }]) {
      let pages = 0;
      const result = await lookup(request.initials ? initials : index,
        { query:'', pos:{ x,z }, signal, romanize:romanizeKo, ...request }, hash => {
          pages++;
          const content = readFileSync('public/korea/regional-pages/' + hash + '.json','utf8');
          assert.ok(Buffer.byteLength(content.trimEnd()) + 1 <= PAGE_BYTES);
          return JSON.parse(content);
        });
      assert.ok(pages <= MAX_PAGES);
      assert.ok(result.rows.some(([n,a,b,k]) => n === name && a === x && b === z && k === kind),
        name + ' ' + JSON.stringify(request));
    }
  }
});
