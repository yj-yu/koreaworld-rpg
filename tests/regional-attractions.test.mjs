import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { addUnique, attractions, attractionRows } from '../scripts/regional-services/attractions.mjs';
import { initialPrefix, initialQuery } from '../public/app-ext/regional/indexing.js';
import { nameSearch } from '../public/app-ext/regional/district/query.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { romanizeKo } from '../src/road-name-roman.js';

const data = JSON.parse(readFileSync(new URL('../data/places/portal-attractions.json', import.meta.url)));

test('regional designation records preserve island and inland destinations', async t => {
  const rows = await Array.fromAsync(attractions());
  assert.ok(rows.length >= 650 && rows.length <= data.rows.length);
  assert.ok(rows.every(r => r.kind === 'attraction' && r.source === 'dataPortal'));
  for (const [label, x, z] of [
    ['서포리관광지', -76113, 38169], // Ongjin
    ['증평인삼문화센터', 53275, 85501],
    ['다덕약수관광지', 163190, 72381], // Bonghwa
  ]) {
    const place = rows.find(r => r.name === label);
    assert.ok(place && Math.hypot(place.x - x, place.z - z) < 250, label);
  }
  t.diagnostic(JSON.stringify({ input: data.inputRows, selected: data.rows.length, unique: rows.length }));
});

test('same name nearby is suppressed but homonyms and distinct neighbours survive', () => {
  const add = addUnique();
  assert.ok(add({ name: '산림 공원', x: 45, z: -70 }));
  assert.ok(!add({ name: '산림공원관광지', x: 60, z: -10 }));
  assert.ok(add({ name: '산림공원관광지', x: 2000, z: -10 }));
  assert.ok(add({ name: '산림공원 안내소', x: 45, z: -70 }));
});

test('new license, invalid coordinates and extraneous fields block a bake', () => {
  for (const update of [
    { license: '' }, { url: '' }, { title: '다른 자료' }, { rows: [] },
    { rows: [['관광지', 128, 36]] }, { rows: [['관광지', 36, 128, 'contact']] },
  ]) assert.throws(() => [...attractionRows({ ...data, ...update })]);
});

test('Boseoksa shares a reference point across names and both category searches', async t => {
  const read = path => JSON.parse(readFileSync(new URL('../public/app-ext/' + path, import.meta.url)));
  const index = read('regional-index.json');
  const keys = read('regional-initials.json');
  const target = { x: 43889, z: 167728 };
  const previous = { x: 42187, z: 159349 };
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));

  function check(rows, kind) {
    const hits = rows.filter(row => row[0] === '보석사');
    assert.equal(hits.length, 1);
    assert.deepEqual(hits[0].slice(1, 4), [target.x, target.z, kind]);
    assert.equal(index.areas[hits[0][4]], '충남 금산군');
  }

  for (const text of ['보석사', 'boseoksa', 'ㅂㅅㅅ']) {
    const query = initialQuery(text), initials = initialPrefix(query);
    for (const pos of [target, previous]) {
      const result = await nameSearch(initials ? keys : index, {
        query, initials, pos, signal: new AbortController().signal, romanize: romanizeKo
      });
      check(result.rows, 'temple');
    }
  }
  for (const kind of ['temple', 'attraction']) {
    const { rows } = await lookup(index, {
      kind, query: '', pos: target, signal: new AbortController().signal
    });
    check(rows, kind);
    if (kind === 'attraction') assert.ok(rows.some(row => row[0] === '보석사 은행나무'));
  }
});
