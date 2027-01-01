// Gongsanseong: the days and hours of the change of the guard, steps without jumps, chestnuts that burst, burn or turn golden.
import assert from 'node:assert/strict';
import { game, landmark, mapped, open, sound } from './visit-west-kit.mjs';
import { interruptVisitors } from '../public/lib/visitor.js';
import * as R from '../public/visit/west/gongsan/rules.js';
import { BOARD, CART, DRUM, world } from '../public/visit/west/gongsan/build.js';
import { create } from '../public/visit/west/gongsan/index.js';

const day = (year, month, d, rest = true) => R.ceremonyDay({ year, month, day: d }, rest); assert.ok(day(2025, 4, 26) && !day(2025, 4, 20) && day(2026, 4, 25) && day(2026, 5, 31) && !day(2026, 7, 4) && day(2026, 9, 5) && day(2026, 11, 1) && !day(2026, 11, 7) && !day(2026, 5, 12, false) && !day(2026, 12, 26));
assert.equal(R.program(10.9).part, null); assert.equal(R.program(11.01).part, 'form'); assert.equal(R.program(13.1).part, 'move'); assert.equal(R.program(15.3).part, 'show'); assert.equal(R.program(15.8).part, 'photo'); assert.equal(R.program(12.5).part, null); assert.equal(R.program(11.2, true).part, null, 'not in the rain');
// nobody jumps, within a part or from one to the next, and nobody stands in another
let fast = 0, close = 9; const all = []; for (const [part, len] of [['form', 300], ['move', 300], ['show', 900], ['photo', 60]]) for (let s = 0; s < len; s += .5) all.push(Array.from({ length: R.GUARDS }, (_, i) => R.stand(part, s, i)));
all.forEach((row, t) => row.forEach((p, i) => { if (t && Math.hypot(p.x - all[t - 1][i].x, p.z - all[t - 1][i].z) > .01) fast = Math.max(fast, Math.hypot(p.x - all[t - 1][i].x, p.z - all[t - 1][i].z) / .5); if (t > 80) for (let j = 0; j < i; j++) close = Math.min(close, Math.hypot(p.x - row[j].x, p.z - row[j].z)); })); assert.ok(fast < 1.6, `${fast} m/s`); assert.ok(close > .55, `${close} m apart`);
// chestnuts
const roast = (cut, every) => { let n = 7; const P = R.createPan(() => (n = n * 16807 % 2147483647) / 2147483647); if (cut) while (!P.cut()); let bangs = 0; for (let t = 0, last = 0; P.seconds < R.FULL && t < 60; t += .05) { if (every && t - last >= every) { P.shake(); last = t; } bangs += P.step(.05); if (P.count().burst === R.MANY) break; } return { ...P.count(), bangs }; };
assert.equal(roast(false, 1).good, 0); assert.ok(roast(false, 1).bangs > 0); assert.ok(roast(true, 1).good >= 8, JSON.stringify(roast(true, 1))); assert.equal(roast(true, 0).burnt, R.MANY); assert.ok(R.cartOpen(12, 11) && !R.cartOpen(6, 11) && !R.cartOpen(1, 19));

const e = landmark('gongju-gongsanseong-geumseoru', 30); for (const p of [BOARD, CART, DRUM]) { const m = await mapped(...world(e, ...p)); assert.ok(m.clear > 1.5, `${p}: ${m.clear} m from a house`); assert.ok(m.road > .6, `${p}: ${m.road} m from a road`); }
const real = Date.now, at = iso => { Date.now = () => Date.parse(iso + '+09:00'); }; let triangles = 0;
{ at('2026-12-26T14:00:00'); const g = game({ x: e.x, z: e.z, ground: () => 30, hour: 14, landmarks: [e] }), v = await open('gongsan', create); assert.equal(v.it.people.list.length, 3); v.go(v.it.c.spots.buyer.x, v.it.c.spots.buyer.z); const was = g.purse.won; await v.press('직접 굽기'); assert.equal(g.purse.won, was - R.PRICE); for (let i = 0; i < R.CUTS; i++) await v.press('칼집'); for (let t = 0; t < 40 && !/알/.test(g.said.at(-1)); t++) { v.run(1); if (v.offers().some(o => o.label.includes('흔들기'))) await v.press('흔들기'); } assert.match(g.said.at(-1), /군밤/); await v.wait(5); assert.ok(g.purse.xp >= 60); v.go(v.it.c.spots.board.x, v.it.c.spots.board.z + .5); await v.press('시간'); assert.ok(g.said.at(-1).includes('4월 마지막')); triangles = v.triangles; sound(v, 'gongsan'); }
{ at('2026-05-09T11:20:00'); const g = game({ x: e.x, z: e.z, ground: () => 30, hour: 11 + 12 / 60, landmarks: [e] }), v = await open('gongsan', create); assert.equal(v.it.people.list.length, R.GUARDS); const x = v.it.people.list[2].x; g.hour += 4 / 3600; v.run(4); assert.notEqual(v.it.people.list[2].x, x, 'they march'); g.hour = 11.6; v.run(1); const q = v.it.people.list[0]; v.go(q.x + .5, q.z); const perform = g.hands.do;
  assert.match(v.destination().label, /수문병과 사진/);
  g.hands.do = async () => false;
  const before = g.said.length;
  await v.press('사진');
  assert.equal(g.said.length, before, 'a cancelled pose is not a photograph');
  g.hands.do = perform;
  await v.press('사진'); assert.ok(g.said.at(-1).includes('찰칵')); g.hour = 12.5; v.run(1); assert.equal(v.it.people.list.length, 0); triangles = Math.max(triangles, v.triangles); v.it.dispose(); }
// Play the original five beats on a controlled clock. Changing maps can
// interrupt a performance before the visit owner gets its next scan.
for (const mode of ['complete', 'leave', 'map', 'trip', 'afterBeats']) {
  at('2026-05-09T12:30:00');
  const settings = { x: e.x, z: e.z, ground: () => 30, hour: 12.5, landmarks: [e] };
  const g = game(settings), v = await open('gongsan', create);
  const { drum } = v.it.c.spots;
  v.go(drum.x, drum.z);
  const timers = new Map(), beats = [], before = g.said.length;
  const schedule = globalThis.setTimeout, cancel = globalThis.clearTimeout;
  globalThis.setTimeout = (run, ms) => { timers.set(ms, run); return ms; };
  globalThis.clearTimeout = id => timers.delete(id);
  v.it.c.sounds.drum = (...args) => beats.push(args);
  try {
    const action = v.press('북 쳐 보기');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual([...timers.keys()], [0, 450, 900, 1120, 1340, 1600]);
    timers.get(0)();
    timers.delete(0);
    if (mode === 'leave') {
      v.it.dispose();
      assert.equal(timers.size, 0, 'leaving clears all pending beats and the finish timer');
    }
    const other = mode === 'map' ? game(settings) : null;
    if (mode === 'trip') interruptVisitors(g.st);
    for (const [ms, run] of timers) {
      timers.delete(ms);
      if (mode === 'afterBeats' && ms === 1600) interruptVisitors(g.st);
      run();
    }
    await action;
    assert.equal(timers.size, 0);
    assert.equal(v.it.c.acts.busy, false);
    const rates = mode === 'complete' || mode === 'afterBeats' ? [1, 1, 1.12, 1.12, 1.12] : [1];
    assert.deepEqual(beats, rates.map(rate => [drum.x, drum.z, .5, rate]));
    assert.equal(g.purse.xp, mode === 'complete' ? 30 : 0);
    assert.equal(g.said.length - before, mode === 'complete' ? 1 : 0);
    if (other) assert.deepEqual([other.purse.xp, other.said.length], [0, 0]);
  } finally {
    globalThis.setTimeout = schedule;
    globalThis.clearTimeout = cancel;
    v.it.dispose();
  }
}
Date.now = real; console.log(`visit-west-gongsan ok: ${triangles} triangles`);
