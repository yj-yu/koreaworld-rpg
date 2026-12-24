// The Hyundai Seoul: plan of the room, ways through it, hours, lift and crowd rules, and the forecourt. Run: node tests/sights-hyundai-seoul.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../public/sights/hyundai-seoul.js';
import * as P from '../public/sights/hyundai-seoul-room.js';
import { sculpt } from '../public/nature/kit.js';
import * as N from '../public/nature/hyundai-seoul.js';

// hours: 10:30 to 20:00, Friday to Sunday to 20:30, shut on the two festivals
assert.equal(M.state(10.4, 3, false), 'early'); assert.equal(M.state(10.5, 3, false), 'open'); assert.equal(M.state(20, 4, false), 'late');
for (const d of [5, 6, 0]) assert.equal(M.state(20.4, d, false), 'open'); assert.equal(M.state(20.5, 0, false), 'late'); assert.equal(M.state(14, 2, true), 'closed');
assert.ok(P.xmasAt(12, 24) && P.xmasAt(11, 10) && !P.xmasAt(11, 9) && !P.xmasAt(1, 2) && !P.xmasAt(7, 1));
// lift: starts and ends on a floor, never outside the shaft, soft at the ends, back and forth
for (const [a, b] of [[0, 24], [24, 0], [6, 24]]) { let last = a, t = 0, y, end = false; assert.equal(M.liftY(a, b, 0)[0], a); while (!end) { [y, end] = M.liftY(a, b, t += .05); assert.ok(y >= Math.min(a, b) && y <= Math.max(a, b)); assert.ok(Math.abs(y - last) < .3); last = y; assert.ok(t < 20); } assert.equal(y, b); }
assert.equal(M.liftTo(0), 4); assert.equal(M.liftTo(1), 4); assert.equal(M.liftTo(4), 0); assert.ok(M.crowd(15, 6, false) <= 16 && M.crowd(15, 6, true) <= 6 && M.crowd(11, 2, false) >= 1);

for (const xmas of [true, false]) {
  const list = P.solids(xmas);
  // one can walk from the arrival point of a floor to everything on it
  const walk = (l, from) => { const C = .25, key = (i, j) => i * 1000 + j, seen = new Set(), q = [[Math.round(from[0] / C), Math.round(from[1] / C)]]; assert.ok(P.free(list, l, ...from), `floor ${l}: arrival is blocked`); seen.add(key(...q[0])); while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && P.free(list, l, (i + a) * C, (j + b) * C)) { seen.add(k); q.push([i + a, j + b]); } } } return (x, z, r) => { for (const k of seen) { const j = ((k % 1000) + 1500) % 1000 - 500, i = (k - j) / 1000; if (Math.hypot(i * C - x, j * C - z) < r) return true; } return false; }; };
  const f1 = walk(0, [0, P.D - 2.6]), f2 = walk(1, [P.ESC.x1 + 1.5, P.ESC.z[0]]), f5 = walk(4, [P.LIFT.x - 2.3, 0]);
  assert.ok(f1(...P.DOOR, 3.2), 'door'); assert.ok(f1(P.LIFT.x - 2.3, 0, .4) && f2(P.LIFT.x - 2.3, 0, .4), 'lift'); assert.ok(f1(P.ESC.x0 - .8, P.ESC.z[0], .4) && f1(P.ESC.x0 - 1.5, P.ESC.z[1], .4), 'foot of the escalators'); assert.ok(f2(P.ESC.x1 + 1.2, P.ESC.z[1], .4), 'head of the escalators');
  assert.ok(f5(P.PHOTO.x, P.PHOTO.z, .4), 'photo'); assert.ok(f5(P.CAFE.x + P.CAFE.w / 2 + .6, P.CAFE.z, .5), 'cafe');
  for (const s of P.SEATS) assert.ok({ 0: f1, 1: f2, 4: f5 }[s.l](s.x, s.z, 1.1), `seat ${s.l} ${s.x} ${s.z}`);
  // nobody walks into the void or a wall; standing up again never ends inside something
  for (let l = 1; l < 5; l++) for (let t = 0; t < 6.28; t += .05) { const r = P.voidR(l, t) - .1; assert.ok(!P.free(list, l, Math.cos(t) * r, Math.sin(t) * r)); }
  assert.ok(!P.free(list, 0, P.W, 0) && !P.free(list, 0, 0, P.D));
  const it = P.model({ xmas, month: 6 }); let r; do r = it.next(); while (!r.done); const m = r.value, [a, b, c] = m.part.map(v => v / 3), g = m.G.length / 9;
  assert.equal(a + b + c, m.S.triangles); assert.equal(m.order.length, m.S.idx.length); assert.equal(m.uv.length / 2, m.S.pos.length / 3, 'a place in the picture for each corner'); assert.equal(m.lights.length, m.uv.length);
  for (const A of [m.S.pos, m.lights, m.uv, m.G, m.Gc]) assert.ok(A.every(Number.isFinite)); assert.ok(a + b + g < 50000 && b + c + g < 57000, `${a} ${b} ${c} ${g} triangles`); assert.equal(m.bulbs.length > 100, xmas);
  console.log(`[PASS] room ${xmas ? 'in December' : 'in summer'}: ${a + b + g} triangles on 1F and 2F, ${b + c + g} on 5F`);
}

// forecourt: stable sites, steady budget, the ways to both doors stay open
const D = JSON.parse(fs.readFileSync(new URL('../public/data/nature/hyundai-seoul.json', import.meta.url))), solid = [];
const env = { H: () => 17, road: () => null, free: () => true, bare: true, xz: (la, lo) => [(lo - 126.9284) * 88237.38, (37.5259 - la) * 110950] }, S = N.sites(D, 0, 0, 200, env); assert.equal(S.length, D.sites.length); assert.deepEqual(S.map(s => s.k), N.sites(D, 0, 0, 200, env).map(s => s.k));
for (const s of S) { const out = { far: sculpt(), near: sculpt(), text() {}, path() {}, solid(...q) { solid.push(q); } }; for (const _ of N.build(s, env, out)); assert.ok(out.far.tris + out.near.tris < 2800, `${s.k}: ${out.far.tris + out.near.tris}`); }
for (const [x, z] of M.DOORS) for (let d = 0; d < 21; d += .2) for (const e of [-.6, 0, .6]) { const X = x + M.OUT[0] * d - M.OUT[1] * e, Z = z + M.OUT[1] * d + M.OUT[0] * e; assert.ok(!solid.some(([a, b, r]) => Math.abs(a - X) < r + .3 && Math.abs(b - Z) < r + .3), `way to the door blocked ${d}`); }
console.log(`[PASS] forecourt: ${S.length} sites, ${solid.length} solids, both doors free; hours, lift and crowd rules`);
