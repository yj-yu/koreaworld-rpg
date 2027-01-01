// Banpo Hangang Park, Dalbit Square. Run with node tests/nature-dalbit.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../public/nature/banpo.js';
import * as P from '../public/nature/han-park.js';
import { LOW, sculpt } from '../public/nature/kit.js';
import { strip } from '../public/nature/index.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

const { x, z, r } = B.DISC;
const park = await P.load({ json: async f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url))) });
const square = P.sites(park, x, z, 10).find(s => s.kind === 16);
const places = B.sites(await B.load(), x, z, 42).filter(s => s.kind === 'disc' || s.kind === 'canopy');
assert.deepEqual(places.filter(s => s.kind === 'canopy').map(s => s.count).sort(), [2, 3]);
assert.equal(B.sites(places, x + 500, z, B.R).length, 0);

// The entrance should fit beside the chairs and bike rack even if every
// planting spot is free. The local terrain here is five metres high.
{
  const gate = (await B.load()).find(s => s.kind === 'gate');
  const out = { far: sculpt(), near: sculpt(), coll: [], solid() {}, text() {} };
  const env = { low: true, H: () => 5, free: () => true };
  for (const _ of B.build(gate, env, out));
  assert.ok(out.far.tris > 0 && out.far.tris <= 280, 'wall, banners, planters and lights at a distance');
  assert.ok(out.near.tris > out.far.tris && out.coll.length > 0);
  const far = out.far.done(gate.x, gate.z);
  const y = far.p.filter((_, i) => i % 3 === 1);
  assert.ok(Math.max(...y) > 11, 'six metre banners in the distance');
}

// The bowed cloth must cover the same plan from the path and the bridge.
// Match opposite faces by position, independent of subdivisions and frame details.
function cloth({ p }, count) {
  const faces = new Map();
  let area = 0;
  for (let i = 0; i < p.length; i += 9) {
    const key = [i, i + 3, i + 6].map(j => p.subarray(j, j + 3).join(',')).sort().join('|');
    const y = (p[i + 5] - p[i + 2]) * (p[i + 6] - p[i]) - (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]);
    if (faces.has(key)) {
      assert.ok(Math.abs(y + faces.get(key)) < 1e-5, 'opposite fabric winding');
      area += Math.abs(y) / 2;
    } else faces.set(key, y);
  }
  assert.ok(Math.abs(area / count - 13.4205) < .002, 'shade footprint per canopy');
}

for (const low of [false, true]) {
  // The ground on the west side is higher. The old platform cleared the lower approach by
  // over half a metre and its crossed rectangles missed the edge along several radii.
  const H = (a, b) => 4.45 - .01 * (a - x) + .005 * (b - z);
  const reg = createSolids(), bodies = [], poles = [];
  let tris = 0, approach = 0;
  for (const s of [square, ...places]) {
    const out = {
      far: sculpt(), near: sculpt(), coll: [], ways: [], text() {},
      solid(a, b, radius, top) { poles.push([a, b, radius, top]); },
      path(a, b, y, angle, profile, w) {
        const c = Math.cos(angle), d = -Math.sin(angle);
        for (const { t, parts } of strip(profile, w)) this.ways.push([parts, a + t * c, y, b + t * d, c, d]);
      },
    };
    for (const _ of (s === square ? P : B).build(s, { H, low, road: () => null }, out));
    const far = out.far.done(s.x, s.z), near = out.near.done(s.x, s.z);
    if (s.kind === 'canopy') cloth(far, s.count);
    for (const g of [far, near]) {
      assert.ok(g.p.every(Number.isFinite)); tris += g.n / 3;
      // View from the bank. Leave room for the entrance on low and bridge fittings on high.
      const d = Math.hypot(s.x - 1626, s.z - 6050) - s.r;
      if (s !== square && d < (g === far ? B.R : B.FINE) * (low ? .55 : 1)) approach += g.n / 3;
    }
    if (s === square) assert.equal(out.coll.length, 0, 'treads replace all of the old individual seat walls');
    for (const [parts, ...at] of out.ways) {
      const b = reg.add(parts); reg.move(b, ...at); bodies.push(b);
    }
  }
  assert.ok(approach <= (low ? 1160 : 2280), 'stage and shades in the shared pool');
  assert.equal(poles.length, 10);
  assert.ok(poles.every(([a, b, , y]) => y - H(a, b) >= 2.5 && reg.top(a, b, Infinity) < H(a, b) + .1));
  assert.ok(tris > 0 && tris * 3 <= LOW, 'the entire group fits the low-spec mesh');
  const y = reg.top(x, z, Infinity);
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24, c = Math.cos(angle), d = Math.sin(angle);
    const a = x + (r + .4) * c, b = z + (r + .4) * d;
    assert.ok(y > H(a, b) && y < H(a, b) + .48);
    assert.equal(reg.top(x + (r - .12) * c, z + (r - .12) * d, Infinity), y);
    assert.equal(reg.push({ x: a, z: b }, .4, H(a, b) + .5, H(a, b) + .5, {}), null);
  }
  const rows = bodies.filter(b => b.parts.length === 8);
  assert.ok(rows.length >= 20);
  for (const bay of rows) {
    let prev;
    for (const { pts } of bay.parts) {
      const p = reg.place(bay, [0, 0, 0]);
      for (const [u, v] of pts) { p.x += (bay.fz * u + bay.fx * v) / pts.length; p.z += (bay.fz * v - bay.fx * u) / pts.length; }
      const h = reg.topOf(bay, p.x, p.z, Infinity);
      assert.ok(Number.isFinite(h) && h < H(p.x, p.z) + 1);
      if (prev !== undefined) assert.ok(h - prev < .18, 'no tall step onto the next tread');
      prev = h;
    }
  }
  // The shoulder ends 79 mm above the terrain. Test at the two
  // corners as well as the middle where the original ramp was fitted.
  const world = (bay, i, corner) => {
    const [s, a] = bay.parts[i].pts[corner];
    const p = reg.place(bay, [s, 0, a]);
    return [p.x, p.z];
  };
  const blend = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  for (const [j, bay] of rows.entries()) {
    for (const t of [.01, .5, .99]) {
      const edge = blend(world(bay, 7, 3), world(bay, 7, 2), t);
      const start = blend(world(bay, 7, 0), world(bay, 7, 1), t);
      const p = blend(edge, start, .001);
      assert.ok(Math.abs(reg.topOf(bay, ...p, Infinity) - H(...p) - .079) < .045, 'back of shoulder');
    }
    if (!j) continue;
    for (let i = 0; i < 8; i++) {
      const seam = k => blend(world(bay, i, 3 * k), world(rows[j - 1], i, 1 + k), .5);
      const a = seam(0), b = seam(1);
      for (const t of [.1, .5, .9]) assert.ok(Number.isFinite(reg.top(...blend(a, b, t), Infinity)), 'shared edge');
    }
  }
  for (const b of bodies) reg.remove(b);
  assert.equal(reg.top(x, z, Infinity), -Infinity);
  console.log('[PASS] Dalbit Square', { low, tris, bays: rows.length, poles: poles.length });
}
