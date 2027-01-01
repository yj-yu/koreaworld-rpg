import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { nextGameDay, savedKey, setGameDay } from '../public/lib/game-day.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { createLife } from '../public/mountains/life.js';
import { PEAKS, byId } from '../public/mountains/peaks.js';
import { next } from '../public/mountains/record.js';

// Exercise the real two-Hz summit scan on flat terrain. Suppress ambient
// hikers as on a low-memory device so no model downloads are needed.
function summit(t) {
  const saved = { __game: globalThis.__game, __god: globalThis.__god };
  const p = byId.get('gaya');
  const pos = new THREE.Vector3(p.x, 900, p.z);
  const st = { mode: 'walk', pos, tpFrom: 1 };
  const body = { uuid: 'first' };
  let saves = 0;
  const game = globalThis.__game = { st, npc: () => ({ life: { n: body } }) };
  const god = globalThis.__god = { s: {}, sv() { saves++; } };
  const env = { H: () => 900, free: () => true, low: true, markers: new Map() };
  const life = createLife({ THREE, env, scene: new THREE.Scene() });
  t.after(() => {
    life.dispose();
    Object.assign(globalThis, saved);
  });
  return {
    game, god, body, st, pos, p,
    get saves() { return saves; },
    scan(count) { for (let i = 0; i < count; i++) life.tick(pos); },
  };
}

for (const [reason, change] of [
  ['a body change', f => { f.body.uuid = 'second'; }],
  ['a teleport back to the same location', f => { f.st.tpFrom++; }],
  ['a transit round trip', f => interruptVisitors(f.st)],
  ['a new game state', f => { f.game.st = { ...f.st }; }],
  ['a change of seat', f => {
    f.st.seat = {};
    f.scan(1);
    f.st.seat = null;
  }],
  ['a brief departure from the summit', f => {
    f.pos.z += 15;
    f.scan(1);
    f.pos.z -= 15;
  }],
]) {
  test('Gayasan needs a fresh stay after ' + reason, t => {
    const f = summit(t);
    f.scan(3);
    change(f);
    f.scan(3);
    assert.equal(f.saves, 0);
    f.scan(1);
    assert.equal(f.saves, 1);
    assert.equal(f.god.s.visit.peaks.done[f.p.id][1], 1);
    f.scan(10);
    assert.equal(f.saves, 1);
  });
}

test('midnight interrupts a partial stay but cannot repeat credit while idle', t => {
  const f = summit(t), key = savedKey();
  t.after(() => setGameDay(key, true));
  f.scan(3);
  nextGameDay();
  f.scan(3);
  assert.equal(f.saves, 0);
  f.scan(1);
  assert.equal(f.saves, 1);
  nextGameDay();
  f.scan(10);
  assert.equal(f.saves, 1);
  f.pos.x += 20;
  f.scan(1);
  f.pos.x -= 20;
  f.scan(4);
  assert.equal(f.saves, 2);
});

test('a new visitor can complete the same summit without leaving the loaded area', t => {
  const f = summit(t);
  f.scan(4);
  const first = f.god.s;
  f.body.uuid = 'second';
  f.god.s = {};
  f.scan(3);
  assert.equal(f.saves, 1);
  f.scan(1);
  assert.equal(f.saves, 2);
  assert.equal(first.visit.peaks.done[f.p.id][1], 1);
  assert.equal(f.god.s.visit.peaks.done[f.p.id][1], 1);
  f.st.tpFrom++;
  f.scan(4);
  assert.equal(f.saves, 2, 'same-day duplicate still refused');
});

test('the next destination agrees with the original distance and catalogue order', () => {
  const done = {}, listed = PEAKS.filter(p => p.listed);
  for (const origin of PEAKS) {
    const d = p => Math.hypot(p.x - origin.x, p.z - origin.z);
    const expected = listed.filter(p => !done[p.id]).sort((a, b) => d(a) - d(b))[0];
    assert.equal(next({ done }, origin.x, origin.z), expected ?? null);
    done[origin.id] = [1, 1, 1];
  }
  assert.equal(next({ done }, 0, 0), null);
  const [a, b] = listed;
  delete done[a.id];
  delete done[b.id];
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
  assert.equal(next({ done }, x, z),
    Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b);
});
