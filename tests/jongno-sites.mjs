// The hoarding round the three cleared blocks of Jongno 3-ga: closed all round, off the carriageway, clear of every house that stands, cheap.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';
import { PLACES, SITES, build, pieces } from '../public/props-ext/jongno-sites.js';
import { shapes } from '../public/props-ext/site-kit.js';
const { chunks } = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))), houses = [], roads = [];
for (const ck of ['2,-1', '3,-1']) { const b = fs.readFileSync(new URL(`../public/chunks/${chunks[ck].file}`, import.meta.url)), d = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); houses.push(...d.buildings.filter(h => !isHiddenFootprint(h.pts)).map(h => h.pts)); roads.push(...d.roads.filter(r => r.c <= 4)); }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const reach = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t); };
for (const site of SITES) {
  const list = pieces(site), ring = site.ring.flat();
  assert.equal(site.sides.length, site.ring.length - !!site.open, `${site.id}: a style for each side`);
  assert.equal(list.filter(p => p.gate).length, site.gates.length, `${site.id}: every gate has its piece`);
  list.forEach((p, i) => { const q = list[(i + 1) % list.length]; if (i + 1 < list.length || !site.open) assert.ok(Math.hypot(p.b[0] - q.a[0], p.b[1] - q.a[1]) < .01, `${site.id}: gap after piece ${i}`); });
  for (const p of list) {
    assert.ok(!inside(p.c[0] + p.n[0] * 2.5, p.c[1] + p.n[1] * 2.5, ring), `${site.id}: a sheet looks inwards at ${p.c}`);
    for (const [x, z] of [p.a, p.c, p.b]) {
      assert.ok(!houses.some(h => inside(x, z, h)), `${site.id}: a house stands in the hoarding at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) assert.ok(reach(x, z, r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1]) > r.w / 2, `${site.id}: on the carriageway at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
}
let all = 0;
for (const place of PLACES) { const K = shapes(place.x, place.z); for (const _ of place.build(K, { ground: () => 30 })); all += K.tris; assert.ok(K.lists.far.I.length / 3 < 4000, 'far away only plain sheets'); assert.ok(K.solids.length > 20); assert.ok(K.lists.near.P.every(Number.isFinite) && K.lists.far.P.every(Number.isFinite)); }
{ const K = shapes(0, 0); for (const _ of build(K, { ground: () => 0 })); assert.equal(K.tris, all); }
assert.ok(all < 21500, `${all} triangles`);
console.log('jongno sites: ok,', all, 'triangles');
