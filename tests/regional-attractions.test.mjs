import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { addUnique, attractions, attractionRows } from '../scripts/regional-services/attractions.mjs';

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
