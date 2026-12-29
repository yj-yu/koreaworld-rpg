import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { districts } from '../public/journey/village-halls/catalog.js';
import { find, project, validate } from '../public/journey/village-halls/core.js';
import { bake, outputs, placeHalls } from '../scripts/regional-services/village-hall-pages.mjs';

const { groups, skipped } = bake();
const { pages, index } = outputs(groups);
const file = new URL('../public/journey/village-halls/catalog.js', import.meta.url);
assert.equal(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), index);
assert.equal(districts.length, groups.size);
const pins = new Set(), towns = new Set();
let counties = 0, halls = 0, shared = 0, max = 0, unknown = 0;
for (const district of districts) {
  const [label, count, url] = district;
  const page = JSON.parse(readFileSync(url));
  const key = url.pathname.split('/').pop().slice(0, -5);
  assert.deepEqual(JSON.parse(pages.get(key)), page);
  max = Math.max(max, gzipSync(readFileSync(url)).length);
  for (const [, town, lat, lon, dual, year] of validate(page, district)) {
    const id = [lat, lon].join();
    assert(!pins.has(id));
    pins.add(id);
    towns.add(label + ' ' + town);
    shared += dual;
    if (!year) unknown++;
  }
  if (label.endsWith('군')) { counties++; halls += count; }
}
assert(pins.size > 3000 && counties >= 10 && halls > 1000);
assert(max <= 11000);
console.log({ districts: districts.length, pins: pins.size, towns: towns.size, shared, unknown, max, counties, halls, skipped });

const label = '충남 홍성군', [district] = districts.filter(row => row[0] === label);
const data = JSON.parse(readFileSync(district[2]));
const rows = project(data, district, (lat, lon) => [lon, lat], x => x);
const first = rows[0];
const origin = { x: first.x, z: first.z };
assert.equal(find(rows, origin, {})[0].row, first);
assert.equal(find(rows, origin, { query: first.name, town: first.town })[0].distance, 0);
assert.equal(find(rows, origin, { query: 'Village HALL' }).length, rows.length);
assert.equal(find(rows, first, {}).length, rows.length - 1);
assert.deepEqual(find(rows, first, { query: 'NoSuchVillage' }), []);
assert(find(rows, origin, { age: 'old' }).every(({ row }) => row.year > 0 && row.year < 2000));
assert(find(rows, origin, { age: 'new' }).every(({ row }) => row.year >= 2000));
assert(find(rows, origin, { use: '0' }).every(({ row }) => !row.shared));
assert.throws(() => validate({ ...data, version: 2 }, district));
assert.throws(() => validate({ ...data, label: '다른 군' }, district));
for (const [i, val] of [[0, '<tag>'], [0, '기타회관'], [1, ''], [2, 0], [3, 40e6], [4, 2], [5, 2050], [6, 'unknown']]) {
  const row = data.rows[0].slice();
  row[i] = val;
  assert.throws(() => validate({ ...data, rows: [row] }, [label, 1]));
}
assert.throws(() => validate({ ...data, rows: [data.rows[0], data.rows[0]] }, [label, 2]));

const pin = ['가상마을회관', '충남', 36555555, 126555555, 0, 1999, '2026-01-01'];
const locate = () => '충남|홍성군|예시면';
const ground = () => [0, 0, 0, 0];
const duplicate = ['예시면 가상마을회관', '충남', 36555554, 126555554, 0, 1999, '2026-01-01'];
assert.equal(placeHalls([pin, duplicate], locate, ground).skipped.ambiguous, 2);
assert.equal(placeHalls([pin, pin], locate, ground).skipped.shared, 2);
assert.equal(placeHalls([pin], locate, () => [13, 0, 0, 0]).skipped.water, 1);
assert.equal(placeHalls([pin], () => null, ground).skipped.outside, 1);
assert.equal(placeHalls([pin], () => '충북|옥천군|가상면', ground).skipped.mismatch, 1);
