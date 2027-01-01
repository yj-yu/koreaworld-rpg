import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { districtRows, filterRows, practice, kinds, eras } from '../public/journey/local-heritage/catalog.js';
import { districtLoader } from '../public/journey/local-heritage/load.js';
import { agrees, districts } from '../scripts/local-heritage/districts.mjs';

const path = 'public/data/local-heritage/';
const snapshot = JSON.parse(readFileSync('data/places/local-heritage.json'));
const { index } = JSON.parse(readFileSync(path + 'index.json'));
const first = index[0];
const read = entry => JSON.parse(readFileSync(path + entry[1] + '.json'));

test('district and hash integrity, source equality and bounded transfers', () => {
  const seen = new Set();
  const files = new Set(['index.json']);
  for (const entry of index) {
    const [area, hash] = entry;
    assert(!area.startsWith('서울') && !seen.has(area));
    seen.add(area);
    const file = hash + '.json';
    files.add(file);
    const bytes = readFileSync(path + file);
    assert(bytes.length <= 24576);
    assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 16), hash);
    const rows = districtRows(read(entry), entry);
    assert.deepEqual(rows, snapshot.groups[area]);
    for (const [name] of rows) assert.doesNotMatch(name, /[<>@]|(?:\d[\s-]*){8}/);
  }
  assert.deepEqual([...seen], Object.keys(snapshot.groups));
  assert.deepEqual(files, new Set(readdirSync(path)));
  assert(seen.size > 100);
  assert([...seen].filter(k => k.endsWith('군')).length >= 45);
});

test('exclude mismatched and ambiguous registers, keep latest reference deterministically', () => {
  const area = '강원 인제군';
  assert(agrees(area, ['강원도', '인제군']));
  assert(!agrees(area, ['강원도', '양구군']));
  assert(!agrees('전남광주 동구', ['전라남도', '동구']));
  assert(!agrees('경기 수원시 장안구', ['경기도', '수원시', '권선구']));
  const geo = { at: () => 1, names: ['', area] };
  const row = [38, 128, [['강원특별자치도', '인제군']], '테스트', 0, 0, '2000-05-01', '2025-05-01'];
  const other = row.with(4, 1);
  assert.deepEqual(districts([row, other], geo), {});
  const latest = row.with(7, '2026-01-01');
  for (const source of [[latest, row, other], [other, row, latest]]) {
    assert.deepEqual(districts(source, geo), { [area]: [latest.slice(3)] });
  }
  assert.deepEqual(districts([row.with(2, [['강원도', '양구군']])], geo), {});
});

test('invalid source versions, extra fields, unknown categories and stale counts fail', () => {
  const data = read(first);
  assert.throws(() => districtRows({ ...data, v: 2 }, first));
  assert.throws(() => districtRows(data, first.with(2, first[2] + 1)));
  const row = data.groups[first[0]][0];
  for (const bad of [[...row, 37], row.with(1, kinds.length), row.with(2, eras.length), row.with(3, '2099-12-31')]) {
    data.groups[first[0]][0] = bad;
    assert.throws(() => districtRows(data, first));
  }
});

test('zero type, missing periods, English spellings and normalized Hangul remain searchable', () => {
  const rows = [['가 나', 0, 0], ['다라', 1, 4]];
  assert.deepEqual(filterRows(rows, '가나'.normalize('NFD'), '0', '0'), [rows[0]]);
  assert.deepEqual(filterRows(rows, 'GA NA', '', '', name => name === '가 나' ? 'Gana' : ''), [rows[0]]);
  assert.deepEqual(filterRows(rows, '', '0', '4'), []);
});

test('no guessed periods, repeated questions or duplicate answers', () => {
  const rows = [['a', 1, 0], ['b', 1, 1], ['c', 1, 8]];
  assert.equal(practice(rows.slice(0, 1)), null);
  for (const value of [0, 0.4, 0.999]) {
    const { row, choices } = practice(rows, rows[1], () => value);
    assert.equal(row, rows[2]);
    assert.equal(new Set(choices).size, 3);
    assert(choices.includes(8) && !choices.includes(0));
  }
});

test('late results, stale errors and closed sheets cannot replace the selected district', async () => {
  const controller = new AbortController();
  const pending = [];
  const load = districtLoader(controller.signal, (file, signal) => new Promise((resolve, reject) =>
    pending.push({ resolve, reject, signal })));
  const events = [];
  const run = () => load(first, () => events.push('ok'), () => events.push('failed'));
  const requests = [run(), run(), run()];
  assert(pending[0].signal.aborted);
  pending[2].resolve(read(first));
  pending[1].reject(new Error('stale'));
  pending[0].resolve(read(first));
  await Promise.all(requests);
  const last = run();
  controller.abort();
  assert(pending[3].signal.aborted);
  pending[3].resolve(read(first));
  await last;
  assert.deepEqual(events, ['ok']);
});
