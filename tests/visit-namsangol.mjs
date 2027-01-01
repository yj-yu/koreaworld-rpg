// Games in the yard of Namsangol Hanok Village (public/visit/namsangol-core.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makeKit } from '../public/visit/kit.js';
import * as C from '../public/visit/namsangol-core.js';
import { createJegi } from '../public/journey/jegi-core.js';

assert.ok(C.isOpen(10, 2, 12) && !C.isOpen(10, 1, 12) && !C.isOpen(20.5, 3, 12) && C.isOpen(20.5, 3, 6) && !C.isOpen(8, 0, 6));

// tuho: a throw in the marked part goes in from any distance the yard allows, outside it falls short or long
const pot = { x: 0, y: 0, z: 0, ex: 1, ez: 0 };
for (const d of [2.5, 3, 3.6, 4.2]) for (const y of [1.1, 1.3]) {
  const hand = [.2, y, d], look = [0, -1], at = m => C.toss(hand, look, m, pot);
  assert.equal(at(C.MID).hit, 'mouth', `${d} m`); for (const m of C.SPOT) assert.equal(at(m).hit, 'mouth'); assert.equal(at(.2).hit, null); assert.equal(at(1).hit, null); assert.equal(at(.2).say, '조금 짧았습니다'); assert.equal(at(1).say, '조금 길었습니다');
}
{ const hand = [0, 1.2, 3], turn = a => [Math.sin(a), -Math.cos(a)]; assert.equal(C.toss(hand, turn(.07), C.MID, pot).hit, 'mouth'); assert.equal(C.toss(hand, turn(.3), C.MID, pot).say, '방향이 빗나갔습니다');
  let ears = 0; for (let a = -.2; a <= .2; a += .004) if (C.toss(hand, turn(a), C.MID, pot).hit === 'ear') ears++; assert.ok(ears >= 30, 'the ears can be reached on purpose'); assert.equal(C.toss(hand, turn(.12), C.MID, pot).at[0] > 0, true); assert.equal(C.toss(hand, turn(-.12), C.MID, pot).at[0] < 0, true); assert.equal(C.toss(hand, turn(.12), C.SPOT[0], pot).hit, null, 'an ear forgives less');
  let ms = 0; for (let t = 0; t < C.PERIOD_MS; t += 5) if (C.toss(hand, [0, -1], C.meterAt(t, 0), pot).hit) ms += 5; assert.ok(ms > 300 && ms < 700, `time to let go in: ${ms} ms of ${C.PERIOD_MS}`); }
{ const g = C.round(); let end = false; for (let i = 0; i < C.ARROWS; i++) end = g.add({ pts: i % 5 ? 1 : 0 }); assert.ok(end); assert.equal(g.pts, 8); assert.equal(g.best, 4); }

// jegi: comes back to the foot at the end of the time, never into the ground, and goes up about a metre
for (const P of [1.1, .9, .7]) { assert.ok(Math.abs(C.jegiHeight(P, P) - C.FOOT) < 1e-9); assert.equal(C.jegiHeight(C.UP, P, 1), C.FOOT); assert.ok(C.jegiHeight(P * 1.12, P) >= .05); }
{ const top = Math.max(...Array.from({ length: 99 }, (_, i) => C.jegiHeight(i * .011, 1.1))); assert.ok(top > 1.2 && top < 2, String(top)); }
{ const J = createJegi({}); let now = 1000; J.start('namsangol', now); for (let i = 0; i < 12; i++) { now += J.round.P * 960; assert.ok(J.kick(now).ok); } assert.equal(J.kick(now + 400).why, 'early'); assert.equal(J.best('namsangol'), 12); }

// Play through the yard, including a personal record below the goal and a repeat win.
{
  const old = [globalThis.__game, globalThis.__god, globalThis.document, globalThis.performance];
  const scene = new THREE.Scene(), acts = [], xp = [];
  let now = 1000;
  try {
    globalThis.document = { createElement: () => ({ getContext: () => null }), getElementById: () => null };
    const { create, JEGI } = await import('../public/visit/namsangol.js');
    const pos = new THREE.Vector3(JEGI.x, 0, JEGI.z);
    globalThis.performance = { now: () => now };
    globalThis.__god = { s: {}, sv() {} };
    globalThis.__game = { st: { pos, mode: 'walk' }, heightAt: () => 0, surfaceAt: () => 0, life: { act: k => acts.push(k) },
      streamer: { isChunkLoaded: () => true, collider: { roadAt: () => 0, hasRoad: () => true } } };
    const K = makeKit({ THREE, scene, place: { id: 'namsangol' } }), m = create(K);
    K.kst = () => new Date('2026-03-03T12:00Z'); K.reward = n => xp.push(n);
    m.step(.1);
    for (const [n, wins] of [[3, 0], [10, 1], [12, 2]]) {
      await m.jegi(); m.step(.6);
      for (let i = 0; i < n; i++) { now += m.rules.round.P * 960; m.kick(); }
      assert.equal(m.rules.round.n, n);
      now += 2000; m.step(.1); m.step(.1); m.stop();
      assert.equal(acts.length, wins);
    }
    assert.deepEqual(xp, [5, 40, 10]);
    assert.deepEqual(acts, ['fun', 'fun']);
    m.dispose();
  } finally {
    [globalThis.__game, globalThis.__god, globalThis.document, globalThis.performance] = old;
  }
}

// seesaw: well timed pushes carry over the wall, without any it dies down and ends, heights never jump
function jump(when, sec = 60) {
  const s = C.neol(); let t = 0, worst = 0, y = [...s.y], over = 0; const log = [];
  for (; t < sec && !s.over; t += 1 / 60) {
    if (when != null && s.up === 0 && s.phase === 'air' && s.T - s.t <= when) { const p = s.push(); if (p) log.push(p); }
    const e = s.step(1 / 60); if (e) over++; for (const i of [0, 1]) { worst = Math.max(worst, Math.abs(s.y[i] - y[i])); y[i] = s.y[i]; } assert.ok(s.y.every(v => v > 0 && v < 3) && s.dip.every(v => v >= 0 && v <= 1) && Math.abs(s.tip) <= 1);
  }
  return { s, log, worst, t, over };
}
let r = jump(.05); assert.ok(r.log.every(p => p === 'perfect')); assert.ok(r.s.top > 2, 'as high as it goes'); assert.ok(r.worst < .17, 'no jump in the picture: ' + r.worst); assert.equal(r.s.over, false);
r = jump(.18); assert.ok(r.log.every(p => p === 'good') && r.s.top > C.NEOL.over); r = jump(null); assert.ok(r.s.over && r.t < 20, 'ends by itself'); r = jump(.4); assert.ok(r.log.every(p => p === 'early') && r.s.over);
{ const s = C.neol(); s.quit = true; let t = 0; while (!s.over && t < 5) { s.step(1 / 60); t += 1 / 60; } assert.ok(s.over && t < 3, 'steps off at the next landing'); }

// every sentence has its English
const src = ['namsangol.js', 'namsangol-core.js'].map(f => fs.readFileSync(new URL('../public/visit/' + f, import.meta.url), 'utf8')).join('\n');
assert.ok(!/[\u2013\u2014\u00b7]/.test(src), 'punctuation');
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), norm = s => s.replace(/\{\w+\}/g, '{}'), have = new Set(Object.keys(en).map(norm));
const words = [...src.replace(/^\s*\/\/.*$/gm, '').replace(/ink\([^\n]*/g, '').matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1]), miss = [...new Set(words.filter(w => !have.has(norm(w))))];
assert.deepEqual(miss, [], 'English missing in public/i18n/en.json');
console.log(`visit-namsangol ok (${words.length} sentences)`);
