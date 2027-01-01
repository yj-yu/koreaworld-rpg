import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WAIT, distance, stage, seal, nearbyPeople, commitCapsule, readCapsule } from '../public/journey/capsule-core.js';
import { encode, decode, merge, validate, importDraft, applyInPlace } from '../public/journey/save-code.js';

const base = Date.UTC(2026, 11, 31, 23, 58);
const pos = { x: 12, z: -20 };
const gift = '강원 강릉시';
const souvenirs = [{ id: gift, got: true }, { id: '강원 속초시', got: false }];
const original = { pos, gift, note: '오늘 여기서 바다를 봤다.', people: [], now: base, souvenirs };
const capsule = seal(original);
const unlock = base + WAIT;

test('thirty elapsed days, rounded metres and the return boundary are independent', () => {
  assert.equal(WAIT, 2592000000);
  assert.equal(stage(null, pos, base), 'empty');
  assert.equal(stage(capsule, pos, base - 1), 'waiting');
  assert.equal(stage(capsule, pos, unlock - 1), 'waiting');
  assert.equal(stage(capsule, pos, Number.NaN), 'waiting');
  assert.equal(stage(capsule, { x: 24, z: -4 }, unlock), 'ready');
  assert.equal(stage(capsule, { x: 24, z: -3.999 }, unlock), 'away');
  assert.equal(stage(capsule, undefined, unlock), 'away');
  assert.equal(distance(capsule, { x: null, z: 2 }), Infinity);
  assert.equal(stage({ ...capsule, opened: unlock }, null, base), 'open');
  const spot = seal({ ...original, pos: { x: 11.7, z: -20.25 } });
  assert.deepEqual(spot, capsule);
});

test('no gift is spent, missing collections and blank or multiline letters cannot seal', () => {
  assert.equal(seal({ ...original, gift: '강원 속초시' }), null);
  assert.equal(seal({ ...original, pos: { x: NaN, z: 100 } }), null);
  assert.equal(seal({ ...original, pos: undefined }), null);
  for (const note of ['', '   ', '한 줄\n다음 줄', 'a'.repeat(121), 'a\0b']) {
    assert.equal(seal({ ...original, note }), null);
  }
  assert.equal(seal({ ...original, note: '  바다  ' }).note, '바다');
  assert.equal(souvenirs[0].got, true);
});

test('closest three distinct citizens within sixty metres, excluding the player and private details', () => {
  const actor = (uuid, x) => ({ x, z: 0, npc: { uuid, displayName: '가람',
    anchors: { home: { lat: 37, lon: 127, label: 'home' } }, plan: [[0, 8, 'sleep']] } });
  const active = [actor('me', 0), actor('a', 8), actor('b', 5), actor('c', 3),
    actor('d', 70), actor('a', 1), actor('census:7', 2), actor('offline', NaN)];
  const people = nearbyPeople({ active, life: { n: { uuid: 'me' } } }, { x: 0, z: 0 }, () => '-2_1');
  assert.deepEqual(people, [
    { u: 'a', name: '가람' }, { u: 'census:7', name: '가람', cell: '-2_1' }, { u: 'c', name: '가람' }
  ]);
  assert.equal(nearbyPeople({ active: [actor('a', 60), actor('b', 60.1)] }, { x: 0, z: 0 }).length, 1);
  assert.deepEqual(nearbyPeople(null, pos), []);
  assert.deepEqual(nearbyPeople({ active }, undefined), []);
});

test('both SWJ1 encodings preserve the complete letter without interpreting markup', async () => {
  const letter = { ...capsule, note: '<img src=x> & 🌊', people: [{ u: 'census:42', name: '지수', cell: '2_-3' }] };
  for (const compress of [false, true]) {
    const result = await decode(await encode({ capsule: letter }, { compress }));
    assert.deepEqual(result, { data: { capsule: letter }, dropped: [], version: 1 });
    const target = {};
    applyInPlace(target, result.data);
    assert.deepEqual(target.capsule, letter);
    assert.notEqual(target.capsule.people[0], letter.people[0]);
  }
});

test('reject invalid imported capsules before applying a save', () => {
  const p = { u: 'sim:1', name: 'A' };
  for (const patch of [
    { sealed: 0 }, { sealed: Infinity }, { opened: unlock - 1 }, { x: 1e9 }, { z: null },
    { unlock: base }, { people: [p, p] }, { people: [null] }, { people: [1, 2, 3, 4] },
    { people: [{ ...p, cell: '../../' }] }, { people: [{ ...p, u: 'census:9', cell: '../-4_8' }] },
    { people: [{ ...p, plan: [] }] }, { people: [{ ...p, name: 'x'.repeat(65) }] },
    { people: [{ ...p, u: 'https://example.org' }] }
  ]) {
    const raw = { ...capsule, ...patch };
    assert.equal(readCapsule(raw), null);
    assert.throws(() => validate({ capsule: raw }), { code: 'schema' });
  }
});

test('another save cannot unlock this letter or replace it with a hybrid record', () => {
  const same = { ...capsule, opened: unlock };
  const other = { ...same, note: '다른 장소에서' };
  const local = { capsule };
  assert.deepEqual(merge(local, { capsule: same }).capsule, same);
  assert.deepEqual(merge({ capsule: same }, local).capsule, same);
  assert.deepEqual(merge(local, { capsule: other }).capsule, capsule);
  assert.deepEqual(merge(local, { capsule: { ...same, x: 0 } }).capsule, capsule);
  assert.deepEqual(importDraft(local, { cities: {} }).capsule, capsule);
  assert.deepEqual(importDraft(local, { capsule: other }).capsule, other);
  assert.equal(local.capsule.opened, undefined);
});

test('failed writes, stale tabs and unrelated progress survive sealing, opening and deletion', () => {
  let raw = '{"cities":{"A":1}}';
  const storage = { getItem: () => raw, setItem: (_, text) => { raw = text; } };
  const first = {}, second = {};
  const write = (saved, next) => commitCapsule(storage, 'journey', saved, saved.capsule, next);
  assert.ok(write(first, capsule));
  assert.equal(write(second, { ...capsule, note: 'new' }), false);
  const open = { ...capsule, opened: unlock };
  const full = { ...storage, setItem() { throw Error('quota'); } };
  assert.equal(commitCapsule(full, 'journey', first, capsule, open), false);
  assert.deepEqual(first.capsule, capsule);
  assert.ok(write(first, open));
  assert.deepEqual(JSON.parse(raw), { cities: { A: 1 }, capsule: open });
  assert.ok(write(first, undefined));
  assert.deepEqual(JSON.parse(raw), { cities: { A: 1 } });
  assert.equal(first.capsule, undefined);
  raw = '{';
  assert.equal(write(first, capsule), false);
  assert.equal(raw, '{');
});
