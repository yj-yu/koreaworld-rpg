// Geometry regression for the chamfer and the five shop walls, using the
// real worker, daylight openings, the two sign budgets and all three LODs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../scripts/lib/node-shim.mjs';
import { decodeTerrainOverview, decodeTerrainTile } from '../src/chunk-format.js';
import { loadWorkerData, shopRows } from '../src/worker-init-data.js';
import { pointInPoly, sampleTri } from '../src/streamer.js';
import { planChunkSigns, setSignBrands, setSignFaces } from '../src/signs.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { CELL, FACE, wallFaces } from '../public/props-ext/facade-relief.js';
import { wallIndex, UPPER_AREAS } from '../public/props-ext/storefronts.js';
import { writer } from '../public/props-ext/storefront-kit.js';
import { obstructions } from '../public/props-ext/upper-clearance.js';

const key = '-15,11', read = p => readFileSync(new URL('../public/' + p, import.meta.url));
const bin = p => new Uint8Array(read('chunks/' + p + '.bin')).buffer;
const { upper } = await UPPER_AREAS.find(a => a.box[0] < -7368 && a.box[1] > -7368).load();
const find = wallIndex([upper]);
const { tables, bldgColors, commSigns, signFaces } = await loadWorkerData(p => p);
const { look, brands } = JSON.parse(read('data/sign-brands.json'));
setSignBrands(brands, look); setSignFaces(true);
let tile;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: m => { tile = m; } };
await import(worker.href);
const demBuf = bin('height_-8_5'), g = decodeTerrainTile(demBuf, 1);
const heightAt = (x, z) => sampleTri(g.heights, g.n, g.n, g.x0, g.z0, g.cell, x, z, g.cover);
await self.onmessage({ data: { type: 'init', tables, bldgColors, overview: decodeTerrainOverview(bin('terrain_overview')) } });
await self.onmessage({ data: { type: 'build', key, lod: 'near', buffer: bin('c_-15_11'), demBuf } });
assert.equal(tile.type, 'built', tile.message);
const { shop, coll, wall, det } = tile;
const gen = wallFaces(wall, det);
let r; do r = gen.next(); while (!r.done);
const F = r.value, found = [];
F.by = new Map();
for (const f of shopFronts(shop.pos, shop.norm, shop.uv, 0, 0, Infinity)) {
  const [x, z, rx, rz, nx, nz] = f, length = f[8] * f[11], mx = x + rx * length / 2, mz = z + rz * length / 2;
  const site = find(mx, mz, nx, nz);
  if (!site) continue;
  const cell = Math.floor(mx / CELL) + ',' + Math.floor(mz / CELL);
  if (!F.by.has(cell)) F.by.set(cell, []);
  for (let i = 0; i < F.length; i += FACE)
    if (Math.hypot(F[i] - x, F[i + 1] - z) < .05) F.by.get(cell).push(i);
  found.push({ site, f, length });
  assert.deepEqual(upper.prepare(site, f, { blades: [mx, mz, 21.2, 22] }).filter(p => p.type === 'light'), []);
}
assert.equal(found.length, 5);
assert.equal(found.reduce((n, e) => n + e.site.n, 0), 16);
// Each shared mitre must meet at the projecting lip as well as at the wall.
for (let i = 0; i < 3; i++) {
  const a = found.find(q => q.site === upper.walls[i]), b = found.find(q => q.site === upper.walls[i + 1]);
  for (const d of [0, .046, .248, .285]) {
    const gap = [0, 1].map(j => a.f[j] + a.f[j + 2] * (a.length + a.site.right * d) + a.f[j + 4] * d
      - b.f[j] + b.f[j + 2] * b.site.left * d - b.f[j + 4] * d);
    assert.ok(Math.hypot(...gap) < .001);
  }
}
const rows = shopRows(commSigns.get(key), JSON.parse(read('chunks/s_-15_11.json')));
for (const maxSigns of [400, 1200]) {
  const plan = planChunkSigns(rows, { shop, blds: coll, heightAt, pip: pointInPoly, signFaces: signFaces.get(key), maxSigns, rooms() {}, plain: () => true });
  const signs = { blades: [], rects: [] };
  for (const [f, t, hw, , lo, hi, fl] of plan) {
    const at = [f[0] + f[8] * t, f[1] + f[9] * t, lo, hi];
    if (fl === 5) signs.blades.push(...at); else signs.rects.push(...at, hw, f[6], f[7]);
  }
  const active = plan.filter(([q, , , , , , fl]) => fl === 1 && found.some(({ f }) => q[18] === f[14]));
  assert.equal(active.length, maxSigns === 400 ? 5 : 7);
  const triangles = [0, 0, 0];
  for (const { site, f, length } of found) {
    const busy = obstructions(f, signs, F), parts = upper.prepare(site, f, signs, F);
    assert.equal(parts.filter(p => p.type === 'light').length, 1);
    assert.deepEqual(upper.prepare(site, f, signs), parts);
    for (const level of [0, 1, 2]) {
      const W = writer();
      W.put({ x: 0, z: 0, rx: 1, rz: 0, nx: 0, nz: 1, y: 0, ky: 1 });
      for (const p of parts) upper.draw(W, p, length, level);
      triangles[level] += W.triangles;
      for (let i = 0; i < W.I.length; i += 3) {
        const tri = W.I.slice(i, i + 3), xs = tri.map(j => W.P[3 * j]), ys = tri.map(j => W.P[3 * j + 1]);
        assert.ok(Math.min(...ys) > f[7] && Math.max(...ys) + f[6] < 22.1);
        assert.ok(!busy.some(([a, b, lo, hi]) => Math.min(...xs) < b && Math.max(...xs) > a && Math.min(...ys) < hi && Math.max(...ys) > lo));
      }
    }
  }
  assert.ok(triangles[0] < 900 && triangles[2] < 2200);
  console.log('Mullae upper windows', { maxSigns, triangles });
}
