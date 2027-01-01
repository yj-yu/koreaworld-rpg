// 실내사격장(public/visit/reserve/range*.js, shoot-core.js): 점수와 탄착군, 손 떨림과 숨, 사로의 자리와 그리는 양.
// The indoor range: points and groups, sway and breath, the places of the lanes and what the room costs to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as C from '../public/visit/reserve/shoot-core.js';
import { RANGE, buildRange, laneX } from '../public/visit/reserve/range-build.js';
import { findPath } from '../public/traffic-ext/emergency-crew.js';
import { inside } from '../public/life/stay-room.js';

assert.equal(C.ring(0, 0), 10); assert.equal(C.ring(.03, 0), 9); assert.equal(C.ring(0, -.139), 5); assert.equal(C.ring(.2, 0), 0);
const same = (x, y, n = 10) => Array.from({ length: n }, () => ({ x, y }));
assert.deepEqual(C.judge(same(0, 0)), { score: 100, pass: true, on: 10, group: 0 }); assert.equal(C.judge(same(.3, 0)).score, 0); assert.ok(!C.judge(same(0, 0, 5)).pass, 'five rounds are not enough');
assert.ok(Math.abs(C.spread([{ x: 0, y: 0 }, { x: .03, y: .04 }]) - .05) < 1e-9); assert.ok(Math.abs(C.middle([{ x: 0, y: 2 }, { x: 4, y: 4 }]).y - 3) < 1e-9);
// held breath steadies, and does not last
let loose = 0, calm = 0; for (let t = 0; t < 30; t += .05) { loose = Math.max(loose, Math.hypot(...C.sway(t))); calm = Math.max(calm, Math.hypot(...C.sway(t, 1))); } assert.ok(calm < loose * .3); assert.ok(loose * C.DIST < .14 && calm * C.DIST < .05, `${loose * C.DIST} m, ${calm * C.DIST} m`);
{ const b = { air: 1 }; assert.equal(C.breathe(b, .1, true), 1); for (let i = 0; i < 80; i++) C.breathe(b, .1, true); assert.equal(C.breathe(b, .1, true), 0); for (let i = 0; i < 40; i++) C.breathe(b, .1, false); assert.equal(b.air, 1); }
for (let s = 0; s < 400; s++) { const o = C.offset(s), d = Math.hypot(o.x, o.y); assert.ok(d >= .045 - 1e-9 && d < .09, 'off, but on the paper'); }

const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const R = buildRange(THREE, { D: { createElement: () => ({ getContext: () => pen }) } }); let tris = 0; R.group.traverse(o => { if (o.isMesh) tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.count ?? 1); });
assert.ok(tris < 45000, `${tris} triangles`); assert.ok(R.group.children.length <= 13, `${R.group.children.length} draws`);
assert.ok(laneX(0) > -RANGE.W / 2 + .6 && laneX(C.LANES - 1) < RANGE.W / 2 - .6); assert.ok(Math.abs(RANGE.line - .3 - RANGE.far - C.DIST) < 1e-9 && RANGE.far > -RANGE.D / 2 + 1);
const wall = (x, z) => Math.abs(x) > RANGE.W / 2 - .28 || Math.abs(z) > RANGE.D / 2 - .28 || inside(R.solid, x, z, .28), to = [laneX(RANGE.mine), RANGE.stand + .3], p = findPath(RANGE.door, to, wall, { cell: .2, margin: 4, limit: 40000 })?.at(-1); assert.ok(p && Math.hypot(p[0] - to[0], p[1] - to[1]) < .5, 'a way to the lane');
R.paint([{ x: 0, y: 0 }], '10'); R.target(RANGE.mine, 0); R.dispose(); console.log(`reserve range ok: points, breath, lanes, ${Math.round(tris)} triangles, ${13} draws at most`);
