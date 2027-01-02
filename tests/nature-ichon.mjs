// Ichon speed track, both qualities and a return visit. Run with node tests/nature-ichon.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as park from '../public/nature/han-park.js';
import { LOW, sculpt } from '../public/nature/kit.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

const grid = await park.load({ json: async f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url))) });
const sites = park.sites(grid, -407, 5545.3, 10).filter(s => s.kind === 16);
assert.equal(sites.length, 1, 'replace the old flat oval');
const [rink] = sites;
assert.ok(!park.sites(grid, -407, 6000, park.R).includes(rink));
const c = Math.cos(.37), q = Math.sin(.37), L = (200 - 26 * Math.PI) / 4;
const pos = (u, v) => [-407 + c * u - q * v, 5545.3 + q * u + c * v];
const H = (x, z) => 13 - .05 * (x + 407) - .03 * (z - 5545.3);
const reg = createSolids();
for (const low of [false, true, false]) {
  const labels = [], out = { far: sculpt(), near: sculpt(), coll: [], ways: [], text(t) { labels.push(t); } };
  for (const _ of park.build(rink, { H, low }, out));
  assert.ok(labels.some(t => t.includes('이촌')));
  assert.ok((out.far.tris + out.near.tris) * 3 <= LOW);
  for (const g of [out.far.done(), out.near.done()]) {
    assert.ok(g.p.every(Number.isFinite));
    for (let i = 0; i < g.p.length; i += 3) {
      const h = g.p[i + 1] - H(g.p[i], g.p[i + 2]);
      assert.ok(h > -.22 && h < 2, 'inside the track profile');
    }
  }
  const bodies = out.ways.map(([parts, ...at]) => { const b = reg.add(parts); reg.move(b, ...at); return b; });
  for (const rail of out.coll) {
    const [x, z] = [(rail.x0 + rail.x1) / 2 + 407, (rail.z0 + rail.z1) / 2 - 5545.3];
    const u = Math.abs(c * x + q * z), v = Math.abs(c * z - q * x);
    assert.ok(u > 3.8 && Math.abs(Math.hypot(Math.max(0, u - L), v) - 20) < .2, 'clear gates and no fence across the lane');
  }
  assert.ok(out.coll.length > 30);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 90; i++) {
      const angle = Math.PI * (i + .5) / 90;
      const offset = r => {
        const p = pos(k * (L + r * Math.sin(angle)), k * r * Math.cos(angle));
        return reg.top(...p, 100) - H(...p);
      };
      assert.equal(offset(12), -Infinity, 'infield follows the ground');
      assert.ok(offset(17) > 0 && offset(17) < .3, 'continuous crossfall');
      if (i >= 32 && i < 58) assert.ok(offset(19) > .46 && offset(19) < .57, 'bank at the apex');
    }
  }
  for (const b of bodies) reg.remove(b);
  for (const k of [-1, 1]) assert.equal(reg.top(...pos(k * (L + 18), 0), 100), -Infinity);
}
console.log('[PASS] Ichon inline rink, open approaches, supported bends, detached and re-entered');

// Keep every other building in the same near and mid chunks.
{
  const { mk } = await import('../public/structs/road-structs.js');
  const { WORKER_TABLES } = await import('../src/worker-tables.js');
  const { decodeChunk } = await import('../src/chunk-decode.js');
  const data = file => new Uint8Array(readFileSync(new URL('../public/' + file, import.meta.url))).buffer;
  const { buildings } = decodeChunk(data('chunks/c_-1_11.bin'));
  // hide-float-buildings.mjs takes the old hall out of the chunk as well (a footprint of one point). The rule is checked with the footprint of the map.
  buildings[9].pts = Float32Array.of(-395.1, 5552.7, -383, 5557.7, -387.5, 5568.7, -382.1, 5570.9, -374.3, 5552.4, -444.6, 5523.3, -453.3, 5544.1, -394, 5568.6, -391.7, 5563.1, -398.3, 5560.4);
  const save = globalThis.self;
  try {
    globalThis.self = { postMessage() {} };
    const road = mk({ tables: WORKER_TABLES, structs: data('data/road-structures.bin') });
    for (const coll of [[], false]) {
      const skipped = buildings.filter(b => road.pr('-1,11', b.pts, null, null, coll, b));
      assert.deepEqual(skipped.map(b => buildings.indexOf(b)), [9]);
      const [b] = skipped;
      assert.ok(!road.pr('-2,11', b.pts, null, null, coll, b));
    }
  } finally {
    if (save === undefined) delete globalThis.self;
    else globalThis.self = save;
  }
}
