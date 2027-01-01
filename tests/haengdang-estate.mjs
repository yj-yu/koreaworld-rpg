// The estate 라체르보 푸르지오 써밋 on the ground of Haengdang 7: streets, towers, levelled ground, the surfaces (public/data/nature/haengdang-ground.bin) and what stands on them.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { HAENGDANG, onPlot, plotGap } from '../public/lib/imun-range.js';
import { PARKS, estates, scenery } from '../public/lib/park-range.js';
import { sculpt } from '../public/nature/kit.js';
import { arrays, KINDS, planted, read, thingsOf } from '../public/nature/imun-ground.js';
import * as shapes from '../public/nature/haengdang-shapes.js';
import * as M from '../public/nature/haengdang-estate.js';
import { planter } from '../public/props-ext/park-planting.js';
import { height as level, LEVEL, FLOOR } from '../scripts/haengdang-estate/level.mjs';
import { underground } from '../public/props/underground-areas.js';

const height = (x, z) => level(x, z, 24);
assert.ok(LEVEL - FLOOR === 3 && height(5215, 1062) === FLOOR && height(5217, 1095) === LEVEL && height(5000, 1000) === 24, 'the court lies below the platform');
const drain = g => { let r; do r = g.next(); while (!r.done); return r.value; }, file = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(file(p));
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
const middle = P => [0, 1].map(k => P.reduce((v, q, i) => i % 2 === k ? v + q : v, 0) * 2 / P.length);
const gap = (x, z, P, closed = true) => { let d = Infinity; for (let i = 0; i + (closed ? 0 : 3) < P.length; i += 2) { const j = (i + 2) % P.length, ax = P[i], az = P[i + 1], dx = P[j] - ax, dz = P[j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };

// ---- the map: streets, towers, no house of the old alleys
for (const s of ['roads', 'cover', 'level', 'site-vehicles']) execFileSync(process.execPath, [`scripts/haengdang-estate/${s}.mjs`, '--check'], { cwd: new URL('..', import.meta.url) });
const { chunks } = json('public/chunks/manifest.json'), tiles = ['10,1', '10,2'].map(k => decodeChunk(Uint8Array.from(file('public/chunks/' + chunks[k].file)).buffer));
const plan = json('scripts/lib/seoul-new-estates.json'), LOT = plan.lots['10,1'][0], rows = ['10,1', '10,2'].flatMap(k => plan.add[k]).filter(r => r[2].startsWith('haengdang7-'));
const homes = new Set(rows.map(r => r[2].match(/-(10\d)/)?.[1]).filter(Boolean)), houses = tiles.flatMap(t => t.buildings).filter(b => inside(...middle(b.pts), LOT) && gap(...middle(b.pts), LOT) > 1 && b.pts.some((v, i) => Math.abs(v - b.pts[i % 2]) > .5));
assert.equal(homes.size, 7, 'towers'); assert.equal(houses.length, rows.length, 'nothing but the estate stands on its ground');
assert.ok(Math.max(...rows.map(r => r[0])) <= 110, '35 storeys at most');
const streets = tiles.flatMap(t => t.roads).filter(r => r.c <= 4);

// ---- the surfaces
const packed = inflateSync(file('public/data/nature/haengdang-ground.bin')), buf = () => packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length), H = height, { estates: [e, ...more], step } = read(buf());
assert.ok(!more.length && e.box[0] >= HAENGDANG[0][0] && e.box[1] >= HAENGDANG[0][1] && e.box[2] <= HAENGDANG[0][2] && e.box[3] <= HAENGDANG[0][3], 'the ground lies in imun-range.js');
let t = 0, all = 0, soft = 0;
for (const [kind, n] of e.g) {
  assert.ok(KINDS[kind]);
  for (const to = t + n; t < to; t++) {
    const [a, b, c] = [0, 1, 2].map(k => { const i = e.tris[t * 3 + k]; return [e.o[0] + e.corners[i * 2] * step, e.o[1] + e.corners[i * 2 + 1] * step]; }), s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    assert.ok(s < 0, 'triangle turned over'); all -= s / 2; if (kind < 2) soft -= s / 2;
  }
}
assert.ok(all > 35000 && soft / all > .4 && soft / all < .7, 'planted share');
const A = drain(arrays(e, step, H, shapes.season())); assert.ok(A.position.every(Number.isFinite) && A.index.length === e.n[1] * 3 + e.n[2] * 6);
const [covers, open] = drain(planted(e, step)); let on = 0;
for (let i = 0; i < e.trees.length; i += 4) { const x = e.trees[i] / 10, z = e.trees[i + 1] / 10; if (covers(x, z) && open(x, z)) on++; assert.ok(houses.every(b => !inside(x, z, b.pts) && gap(x, z, b.pts) > 2), 'a tree at a wall'); }
assert.ok(on / (e.trees.length / 4) > .97, 'trees stand in planted ground');
const pl = planter({ free: (x, z, r) => open(x, z) && open(x + r, z) && open(x - r, z) && open(x, z + r) && open(x, z - r), H, yard: true, open: null, river: false, trees: null });
drain(pl.beds(e.edges, open)); assert.ok(pl.out.fol.length > 100 && pl.out.fol.every(p => open(p[1], p[3])), 'beds');

// ---- what stands there keeps clear of walls and streets
const [R, , at] = estates['haengdang-estate'], x0 = (at[1] - 126.978) * 88237.38064104556, z0 = (37.5665 - at[0]) * 110950, keys = new Set(); let most = 0;
assert.ok(!PARKS['haengdang-estate'] && !scenery['haengdang-estate'] && Math.hypot(Math.max(x0 - e.box[0], e.box[2] - x0), Math.max(z0 - e.box[1], e.box[3] - z0)) + 700 < R);
for (const s of thingsOf(e, shapes)) {
  assert.ok(shapes.KINDS.includes(s.kind), s.kind); assert.ok(!keys.has(s.k)); keys.add(s.k); assert.ok(plotGap(s.x, s.z, HAENGDANG) < 1);
  if (!['pad', 'wall', 'stones'].includes(s.kind)) { assert.ok(houses.every(b => !inside(s.x, s.z, b.pts) && gap(s.x, s.z, b.pts) > (s.kind === 'bench' || s.kind === 'lamp' ? .3 : 1)), `${s.kind} ${s.x}, ${s.z} in a wall`); assert.ok(streets.every(r => gap(s.x, s.z, r.pts, false) > r.w / 2 + .4), `${s.kind} ${s.x}, ${s.z} in a street`); }
  const out = { far: sculpt(), near: sculpt(), solid(x, z, r, top) { assert.ok([x, z, r, top].every(Number.isFinite)); }, text() {}, crown() {} }; for (const _ of shapes.build(s, { H }, out));
  const n = out.far.tris + out.near.tris; most = Math.max(most, n); assert.ok((n > 0 || s.kind === 'tree') && n < 3200, `${s.kind} ${n} triangles`);
  for (const g of [out.far.done(0, 0), out.near.done(0, 0)]) for (let i = 0; i < g.p.length; i += 3) assert.ok(Number.isFinite(g.p[i + 1]) && Math.hypot(g.p[i] - s.x, g.p[i + 2] - s.z) < s.r + 3.2, s.kind + ' reaches farther than its radius');
}

// ---- coming and going
{
  const scene = new THREE.Scene(); globalThis.__game = { scene, streamer: { groundReady: () => true, mats: {} } };
  const env = { THREE, scene, H, unzip: async p => { assert.equal(p, 'nature/haengdang-ground.bin'); return buf(); } }, pause = () => new Promise(r => setTimeout(r, 5)), stop = new AbortController(), here = M.load({ ...env, signal: stop.signal });
  assert.deepEqual(M.sites(here, 7300, -3700, 200), []); assert.equal(here.busy, null, 'no file for a player elsewhere');
  M.sites(here, 5220, 1050, 200); for (let i = 0; i < 200 && !here.plan; i++) await pause();
  assert.ok(M.sites(here, 5220, 1050, 200).length > 40); for (let i = 0; i < 100 && !here.plan.meshes().length; i++) await pause(); assert.equal(here.plan.meshes().length, 1, 'one draw for all surfaces');
  M.sites(here, 0, 0, 200); assert.ok(!here.plan && !scene.children.length && !scene.userData.yardPlan, 'nothing stays after leaving'); stop.abort();
}
assert.ok(onPlot(5000, 1000, 5250, 1250) && !onPlot(0, 0, 250, 250));
assert.ok([[5220, 1030], [5175, 1080], [5250, 960]].every(p => underground(...p)), 'no poles in the estate');
console.log(`[PASS] haengdang-estate ${homes.size} towers, ${rows.length} buildings, ${Math.round(all)} m2 of ground, ${e.trees.length / 4} trees, ${pl.out.fol.length} shrubs, ${keys.size} things, largest ${most} triangles`);
