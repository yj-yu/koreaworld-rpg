// Boat models (public/traffic-ext/boat-models.js): every boat: detailed (boat-details.js), normal and far.
// 1) finite, unit normals, valid indices, inside the footprint the harbour bakes and berths were checked with
// 2) the far model keeps the near model's outline and costs a fraction of it; normal models stay under 16,500 triangles.
//    The detailed model keeps the outline within 0.1 m and stays under 40,000 (design-principle/dynamic-assets: ships 20,000 / 40,000)
// 3) car ferry: nothing stands in the two car lanes or on the ramps above the deck the cars drive on
// 4) the river bus passes under the low bridges: no higher above the water than the boat it replaced plus its thin aerials
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as M from '../public/traffic-ext/boat-models.js';
import * as F from '../public/traffic-ext/boat-details.js';
import { DECK_Y, deckSlot, DECK } from '../public/traffic-ext/ferries.js';

const LIMIT = { fishingBoat: [2.0, 6.0], coastalFerry: [5.7, 23.3], carFerry: [5.9, 23.45], riverBus: [5.0, 18.35], riverCruiser: [7.3, 33.4] }; // half width, half length
const box = G => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < G.p.length; i++) { a[i % 3] = Math.min(a[i % 3], G.p[i]); b[i % 3] = Math.max(b[i % 3], G.p[i]); } return [a, b]; };
const out = [];
for (const [name, [hw, hl]] of Object.entries(LIMIT)) {
  const near = M[name](0), far = M[name](1), fine = F[name]();
  for (const G of [near, far, fine]) {
    const n = G.p.length / 3;
    assert.ok(G.p.every(Number.isFinite) && G.n.every(Number.isFinite) && G.c.every(v => v >= 0 && v <= 1), `${name}: finite`);
    assert.ok(G.n.length === n * 3 && G.c.length === n * 3 && G.s.length === n * 2 && G.i.every(i => i >= 0 && i < n), `${name}: arrays agree`);
    for (let i = 0; i < n; i++) { const l = Math.hypot(G.n[3 * i], G.n[3 * i + 1], G.n[3 * i + 2]); assert.ok(Math.abs(l - 1) < 1e-3, `${name}: normal ${i} length ${l}`); }
    const [a, b] = box(G); assert.ok(Math.max(-a[0], b[0]) <= hw && Math.max(-a[2], b[2]) <= hl && a[1] > -1.3 && a[1] < -0.5, `${name}: footprint ${a} ${b}`);
  }
  const [a, b] = box(near), [c, d] = box(far), [e, f] = box(fine);
  for (const k of [0, 2]) assert.ok(Math.abs(a[k] - e[k]) < 0.1 && Math.abs(b[k] - f[k]) < 0.1, `${name}: detailed outline`);
  assert.ok(fine.i.length > near.i.length * 1.5 && fine.i.length / 3 <= 40000, `${name}: detailed ${fine.i.length / 3}`);
  for (const k of [0, 2]) assert.ok(Math.abs(a[k] - c[k]) < 0.7 && Math.abs(b[k] - d[k]) < 0.7, `${name}: far outline`);
  assert.ok(far.i.length < near.i.length * 0.3, `${name}: far ${far.i.length / 3} of ${near.i.length / 3}`);
  assert.ok(near.i.length / 3 < 16500 && far.i.length / 3 < 1800, `${name}: triangle budget, ${near.i.length / 3} near, ${far.i.length / 3} far`);
  out.push(`${name} ${fine.i.length / 3}/${near.i.length / 3}/${far.i.length / 3}`);
}
for (const G of [M.carFerry(0), M.carFerry(1), F.carFerry()]) {
  // sample every triangle against the box swept by the cars: lanes +-0.95 m, over the whole deck and both ramps, 2 m high
  const X = [...new Set(Array.from({ length: DECK }, (_, k) => deckSlot(k, 'a')[0]))], v = i => G.p.slice(3 * i, 3 * i + 3);
  for (let t = 0; t < G.i.length; t += 3) {
    const [p, q, r] = [v(G.i[t]), v(G.i[t + 1]), v(G.i[t + 2])];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const P = [0, 1, 2].map(k => (p[k] * i + q[k] * j + r[k] * (8 - i - j)) / 8);
      if (P[1] > DECK_Y + 0.03 && P[1] < DECK_Y + 2) for (const x of X) assert.ok(Math.abs(P[0] - x) > 0.95, `car lane blocked at ${P.map(n => n.toFixed(2))}`);
    }
  }
}
for (const G of [M.riverBus(0), F.riverBus()]) { const [a, b] = box(G); assert.ok(b[1] <= 6.6 && Math.abs(b[1] - a[1] - 7.45) < 0.12, `river bus: ${b[1] - a[1]} m from the keel to the top`); }
for (const l of [0, 1]) { const [a, b] = box(M.riverBus(l)), x = l ? b[0] - a[0] : 9.5; assert.ok(Math.abs(x - 9.5) < 0.05 && Math.abs(b[2] - a[2] - 35) < 0.45, 'river bus: 35 x 9.5 m'); }
console.log(`[PASS] boat models, triangles detailed/normal/far: ${out.join(', ')}`);
// every group of Han boats that han-water.js draws has its wake and sound (scene-movers.js) and is put away with the river (han-far.js)
{
  const src = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), names = new Set(src('hanriver/han-water.js').match(/'hangang-(?:boats|cruiser)[\w-]*'/g)), movers = src('app-ext/scene-movers.js'), far = src('hanriver/han-far.js');
  assert.ok(names.size >= 2); for (const n of names) assert.ok(movers.includes(n + ':'), n + ' has no wake'); assert.ok(far.includes("'hangang-boats'"), 'the mesh of the boats is put away with the river');
}

// A bus crossing the edge with no change of model needs a new view,
// not new vertices. Check the two ends of the fleet and a hidden middle.
{
  const T = await import('three'), { createFleetMesh } = await import('../public/hanriver/fleet-mesh.js');
  const saved = globalThis.__game, scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 3000);
  const renderer = { isWebGLRenderer: true, extensions: { has: k => k === 'WEBGL_multi_draw' } };
  globalThis.__game = { renderer };
  try {
    const fleet = createFleetMesh({ THREE: T, scene, name: 'boats', count: 3, shape: (i, l) => l, make: (i, l) => M.riverBus(l) });
    const m = fleet.mesh, per = M.riverBus(1).i.length;
    const draw = () => {
      m.onBeforeRender(renderer, scene, cam);
      const list = Array.from({ length: m._multiDrawCount }, (_, i) => [m._multiDrawStarts[i] / 4, m._multiDrawCounts[i]]);
      m.onAfterRender();
      assert.equal(m._multiDrawCounts[0], m.geometry.index.count);
      return list;
    };
    for (let i = 0; i < 3; i++) fleet.set(i, 1, i === 1 ? 200 : 0, 0, -100, i);
    fleet.update(1);
    assert.deepEqual(draw(), [[0, per], [2 * per, per]]);
    const geo = m.geometry;
    fleet.set(1, 1, 60, 0, -100, 0); // the bow reaches into view
    fleet.update(0);
    assert.equal(m.geometry, geo);
    assert.deepEqual(draw(), [[0, 3 * per]]);
    let freed = 0;
    for (const t of [m._matricesTexture, m._indirectTexture]) t.addEventListener('dispose', () => freed++);
    fleet.set(0, -1, 0, 0, 0, 0); fleet.set(1, 0, 0, 0, 200, 0);
    fleet.update(0);
    assert.equal(freed, 2);
    assert.deepEqual(draw(), [[M.riverBus(0).i.length, per]]);
    fleet.dispose();
    assert.equal(scene.children.length, 0);
  } finally {
    if (saved === undefined) delete globalThis.__game;
    else globalThis.__game = saved;
  }
}
