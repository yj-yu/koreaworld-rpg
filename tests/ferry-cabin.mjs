// The passenger ship you can walk into (public/traffic-ext/coastal-ferry-cabin.js, ./boat-cabin.js).
// 1) model: finite, unit normals, valid indices, same outline as the closed ship, triangle budget, rooms marked as indoor surfaces
// 2) walk: starting at the boarding gate with the walking rules of src/walking.js, every room and deck is reached on foot, nobody is lifted
//    through a deck, and the only way overboard is the gate
// 3) ceilings: from every place inside there is headroom, and a jump cannot reach the deck above
// Run: node tests/ferry-cabin.mjs
import assert from 'node:assert/strict';
import { coastalFerry } from '../public/traffic-ext/boat-models.js';
import * as F from '../public/traffic-ext/boat-details.js';
import { ferryCabin, pack, packed } from '../public/traffic-ext/coastal-ferry-cabin.js';
import { SHAPES, createSolids } from '../public/traffic-ext/moving-solids.js';

// Painted faces can meet at the same rounded position. Only weld corners
// that also agree on the normal, paint and surface parameters.
{
  const p = [0, 0, 0, 0.0001, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const n = [0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0];
  const c = Array(18).fill(0), s = Array(12).fill(0);
  c[10] = 1;
  s[9] = -1;
  const result = pack({ p, n, c, s, i: [0, 2, 3, 1, 4, 5] });
  assert.deepEqual([...result.i], [0, 1, 2, 0, 3, 1]);
  assert.equal(result.p.length, 12);
  assert.equal(result.c[7], 255);
  assert.equal(result.s[7], -32767);
}

const box = P => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { a[i % 3] = Math.min(a[i % 3], P[i]); b[i % 3] = Math.max(b[i % 3], P[i]); } return [a, b]; };
const [lo, hi] = box(coastalFerry(0).p), tris = [], sizes = [];
let parts;
for (const make of [undefined, F.coastalFerry]) {
  const { G, glass, parts: S } = ferryCabin(make), n = G.p.length / 3; parts = S;
  for (const k of ['p', 'n', 'c', 's']) assert.ok(G[k].every(Number.isFinite), 'finite ' + k);
  assert.ok(G.n.length === n * 3 && G.c.length === n * 3 && G.s.length === n * 2 && G.i.every(i => i >= 0 && i < n), 'arrays agree');
  for (let i = 0; i < n; i++) assert.ok(Math.abs(Math.hypot(G.n[3 * i], G.n[3 * i + 1], G.n[3 * i + 2]) - 1) < 1e-3, 'normal ' + i);
  const [a, b] = box(G.p); for (let k = 0; k < 3; k++) assert.ok(Math.abs(a[k] - lo[k]) < .12 && Math.abs(b[k] - hi[k]) < 1.6 && (k === 1 || Math.abs(b[k] - hi[k]) < .12), `outline ${a} ${b}`);
  assert.ok(glass.length > 900 && glass.length % 9 === 0 && G.s.filter((v, i) => i % 2 && v < 0).length > n * .2, 'windows and rooms');
  tris.push(G.i.length / 3);
  const Q = packed(make), mb = [Q.p, Q.n, Q.c, Q.s, Q.i, Q.glass].reduce((v, q) => v + q.byteLength, 0) / 1e6; assert.ok(Q.i.length === G.i.length && mb < 2, `packed ${mb.toFixed(2)} MB`); sizes.push(mb.toFixed(2));
  for (let k = 0; k < G.i.length; k += 97) for (let e = 0; e < 3; e++) assert.ok(Math.abs(Q.p[3 * Q.i[k] + e] - G.p[3 * G.i[k] + e]) < 1e-3, 'packed corner');
}
assert.ok(tris[0] < 40000 && tris[1] < 55000, 'triangles ' + tris);
assert.ok(parts.every(p => p.top > p.low && p.pts.length > 2), 'parts');

const S = createSolids(), b = S.add(parts), out = {}; S.move(b, 0, 0, 0, 0, 1);
const D = SHAPES.coastalFerry.doors[0], CELL = .35, HOP = .117, pops = [], falls = [];
// one stride: the same order as updateWalk (push at knee height, then the highest floor within 1.2 m)
const stride = (p, x, z) => { const q = { x: p.x + x, y: p.y, z: p.z + z }; for (let i = 0; i < 3 && S.push(q, .35, q.y + .5, q.y + .5, out); i++); q.y = S.top(q.x, q.z, p.y + 1.2); return q; };
const key = p => Math.round(p.x / CELL) + ',' + Math.round(p.y / .4) + ',' + Math.round(p.z / CELL), start = { x: D.x - .5, y: 3, z: D.z }, seen = new Map([[key(start), start]]), todo = [start];
while (todo.length) {
  const p = todo.pop();
  for (let k = 0; k < 8; k++) {
    let q = p, ok = true; const a = k * Math.PI / 4;
    for (let j = 0; ok && j < 3; j++) { const o = q; q = stride(q, Math.sin(a) * HOP, Math.cos(a) * HOP); if (q.y === -Infinity) { falls.push(o); ok = false; } else if (q.y > o.y + .55) { pops.push([o, q]); ok = false; } }
    if (ok && !seen.has(key(q))) { seen.set(key(q), q); todo.push(q); }
  }
}
const V = [...seen.values()], at = (y, x0, x1, z0, z1) => V.filter(p => Math.abs(p.y - y) < .3 && Math.abs(p.x) >= x0 && Math.abs(p.x) <= x1 && p.z >= z0 && p.z <= z1).length;
const rooms = { 'forward saloon': at(3, 0, 4.4, 5, 12), 'aft saloon': at(3, 0, 4.4, -12.5, -3), toilets: at(3, 2.7, 4.4, -17, -13.2), foredeck: at(3, 0, 4, 14, 20), 'stern deck': at(3, 0, 5, -22.5, -18), 'side passage': at(3, 4.6, 5.4, -16, 10),
  'upper saloon': at(5.83, 0, 3.8, 2, 10), 'floor room': at(5.93, 0, 3.8, -9.8, -3.2), promenade: at(5.83, 4.1, 5.3, -9, 9), 'sun deck': at(8.33, 0, 4.3, -10, 5.5), wheelhouse: at(8.33, 0, 3.5, 6.2, 9), 'lower cabin': at(.7, 0, 4.5, 2, 8.8), 'engine room': at(.6, 0, 4.5, -17, -8.4) };
for (const [k, n] of Object.entries(rooms)) assert.ok(n > 20, `${k} is reached on foot (${n})`);
assert.deepEqual(pops.slice(0, 3), [], 'nobody is lifted through a deck');
const over = falls.filter(p => Math.abs(p.z - D.z) > D.w / 2 + .3 || Math.abs(p.x) < 4.5); assert.deepEqual(over.slice(0, 3), [], 'rails hold everywhere but at the gate'); assert.ok(falls.length, 'the gate is open');
// 1.75 m people fit; the jump of src/walking.js rises 1.2 m, less under a ceiling
for (const p of V) { const c = S.ceil(p.x, p.z, p.y + .5, p.y + 4) - p.y; assert.ok(c > 1.75, `headroom ${c.toFixed(2)} at ${[p.x, p.y, p.z].map(v => v.toFixed(2))}`); if (c < 2.9) assert.ok(S.top(p.x, p.z, p.y + Math.min(1.2, c - 1.7) + 1.2) < p.y + c, 'a jump stays below the ceiling'); }
console.log(`[PASS] passenger ship rooms: ${tris.join('/')} triangles, ${sizes.join('/')} MB, ${parts.length} solid parts, ${V.length} places, ${Object.entries(rooms).map(e => e.join(' ')).join(', ')}`);
