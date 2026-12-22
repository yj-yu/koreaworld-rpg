// Boat models (public/traffic-ext/boat-models.js): every boat, near and far.
// 1) finite, unit normals, valid indices, inside the footprint the harbour bakes and berths were checked with
// 2) the far model keeps the near model's outline and costs a fraction of it; near models stay under 16,500 triangles
// 3) car ferry: nothing stands in the two car lanes or on the ramps above the deck the cars drive on
// 4) the river bus passes under the low bridges: no higher above the water than the boat it replaced plus its thin aerials
import assert from 'node:assert/strict';
import * as M from '../public/traffic-ext/boat-models.js';
import { DECK_Y, deckSlot, DECK } from '../public/traffic-ext/ferries.js';

const LIMIT = { fishingBoat: [2.0, 6.0], coastalFerry: [5.7, 23.3], carFerry: [5.9, 23.45], riverBus: [5.2, 17.6], riverCruiser: [7.0, 24.3] }; // half width, half length
const box = G => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < G.p.length; i++) { a[i % 3] = Math.min(a[i % 3], G.p[i]); b[i % 3] = Math.max(b[i % 3], G.p[i]); } return [a, b]; };
const out = [];
for (const [name, [hw, hl]] of Object.entries(LIMIT)) {
  const near = M[name](0), far = M[name](1);
  for (const G of [near, far]) {
    const n = G.p.length / 3;
    assert.ok(G.p.every(Number.isFinite) && G.n.every(Number.isFinite) && G.c.every(v => v >= 0 && v <= 1), `${name}: finite`);
    assert.ok(G.n.length === n * 3 && G.c.length === n * 3 && G.s.length === n * 2 && G.i.every(i => i >= 0 && i < n), `${name}: arrays agree`);
    for (let i = 0; i < n; i++) { const l = Math.hypot(G.n[3 * i], G.n[3 * i + 1], G.n[3 * i + 2]); assert.ok(Math.abs(l - 1) < 1e-3, `${name}: normal ${i} length ${l}`); }
    const [a, b] = box(G); assert.ok(Math.max(-a[0], b[0]) <= hw && Math.max(-a[2], b[2]) <= hl && a[1] > -1.3 && a[1] < -0.5, `${name}: footprint ${a} ${b}`);
  }
  const [a, b] = box(near), [c, d] = box(far);
  for (const k of [0, 2]) assert.ok(Math.abs(a[k] - c[k]) < 0.7 && Math.abs(b[k] - d[k]) < 0.7, `${name}: far outline`);
  assert.ok(far.i.length < near.i.length * 0.3, `${name}: far ${far.i.length / 3} of ${near.i.length / 3}`);
  assert.ok(near.i.length / 3 < 16500 && far.i.length / 3 < 1800, `${name}: triangle budget, ${near.i.length / 3} near, ${far.i.length / 3} far`);
  out.push(`${name} ${near.i.length / 3}/${far.i.length / 3}`);
}
for (const lod of [0, 1]) {
  // sample every triangle against the box swept by the cars: lanes +-0.95 m, over the whole deck and both ramps, 2 m high
  const G = M.carFerry(lod), X = [...new Set(Array.from({ length: DECK }, (_, k) => deckSlot(k, 'a')[0]))], v = i => G.p.slice(3 * i, 3 * i + 3);
  for (let t = 0; t < G.i.length; t += 3) {
    const [p, q, r] = [v(G.i[t]), v(G.i[t + 1]), v(G.i[t + 2])];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const P = [0, 1, 2].map(k => (p[k] * i + q[k] * j + r[k] * (8 - i - j)) / 8);
      if (P[1] > DECK_Y + 0.03 && P[1] < DECK_Y + 2) for (const x of X) assert.ok(Math.abs(P[0] - x) > 0.95, `car lane blocked at ${P.map(n => n.toFixed(2))}`);
    }
  }
}
assert.ok(box(M.riverBus(0))[1][1] <= 6.85, 'river bus air draught');
console.log(`[PASS] boat models, triangles near/far: ${out.join(', ')}`);
