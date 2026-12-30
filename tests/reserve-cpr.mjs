// 심폐소생술 실습(public/visit/reserve/cpr*.js): 누르는 깊이와 빠르기의 채점, 한마디, 순서 문제, 자리와 그리는 양.
// CPR practice: grading of depth and pace, the advice, the questions, the places and what the room costs to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPresser, rate, advice, result, neighbour, flipped, STEPS, SAY, DEPTH, RATE, SET } from '../public/visit/reserve/cpr-core.js';
import { CPR, buildCpr, drawScreen } from '../public/visit/reserve/hall-build.js';
import { findPath } from '../public/traffic-ext/emergency-crew.js';
import { inside } from '../public/life/stay-room.js';

const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const page = { createElement: () => ({ getContext: () => pen }) };
/** n번: hold초 누르고 up초 뗀다. fps가 달라도 같은 사람은 같은 점수를 받아야 한다 */
const press = (n, hold, up, fps = 60) => { const p = createPresser(), dt = 1 / fps; let t = 0; for (; p.list.length < n && t < 200; t += dt) p.step(dt, t % (hold + up) < hold); return p.list; };

for (const fps of [30, 60, 120]) {
  const good = press(60, .27, .27, fps), r = result(good); assert.equal(r.n, 60); assert.ok(r.depth >= DEPTH[0] && r.depth <= DEPTH[1], `${r.depth} cm`); assert.ok(r.rate >= RATE[0] && r.rate <= RATE[1], `${r.rate}`); assert.ok(r.pass && r.score > 90, `${fps} fps: ${r.score}`); assert.equal(advice(good), 'good');
}
assert.equal(advice(press(8, .45, .45)), 'hard'); assert.equal(advice(press(8, .27, .6)), 'slow'); assert.equal(advice(press(8, .06, .4)), 'shallow'); assert.equal(advice(press(8, .2, .2)), 'fast'); assert.equal(advice([]), '');
for (const [why, list] of Object.entries({ slow: press(60, .3, .6), hard: press(60, .6, .3), shallow: press(60, .06, .4) })) assert.ok(!result(list).pass, `${why} must not pass`);
assert.equal(result([]).score, 0); assert.ok(!result(press(SET, .27, .27)).pass, '한 번만 하면 합격이 아니다');
{ const l = press(60, .27, .27); assert.equal(result(l).score - result(l, 2).score, 10); assert.ok(rate(l) > 0); }
for (const [k, s] of Object.entries(STEPS)) { assert.equal(s.length, 4, k); assert.equal(new Set(s).size, 4); } for (const k of ['slow', 'fast', 'shallow', 'hard', 'lean', 'good', '']) assert.ok(SAY[k]);
{ const seen = new Set(); for (let i = 0; i < 40; i++) for (const k in STEPS) seen.add(k + flipped(k, i)); assert.equal(seen.size, 10, '맞는 답이 양쪽에 다 온다'); }
for (let i = 0; i < 8; i++) { let on = 0; for (let t = 0; t < 100; t += .1) { const q = neighbour(i, t); assert.ok(q.k >= 0 && q.k <= 1); on += q.on; } assert.ok(on > 500 && on < 1000, '쉬기도 한다'); }

const R = buildCpr(THREE, { D: page }); let triangles = 0; R.group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
assert.ok(triangles < 30000, `${triangles} triangles`); assert.ok(R.group.children.length <= 10, `${R.group.children.length} draws`);
const wall = (x, z) => Math.abs(x) > CPR.W / 2 - .28 || Math.abs(z) > CPR.D / 2 - .28 || inside(R.solid, x, z, .28), me = CPR.places[CPR.mine];
for (const [from, to] of [[CPR.door, [me.x, me.z + .3]], [[me.x, me.z + .5], CPR.door]]) { const p = findPath(from, to, wall, { cell: .2, margin: 4, limit: 20000 })?.at(-1); assert.ok(p && Math.hypot(p[0] - to[0], p[1] - to[1]) < .5, `${from}에서 ${to}까지 길이 없다`); }
assert.equal(R.unit.visible, false); assert.equal(R.pads.visible, false); R.press(CPR.mine, 5.5); R.press(CPR.mine, 0);
drawScreen({ width: 1280, height: 384, getContext: () => pen }, CPR.places.map(() => ({ depth: 3, peak: 5.2, bpm: 110, n: 7 })), 1);
R.dispose(); console.log(`reserve CPR ok: grading, advice, places, ${triangles} triangles`);
