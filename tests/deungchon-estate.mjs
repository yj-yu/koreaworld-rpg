// The estate 힐스테이트 등촌역 on the ground of Deungchon 1: the new lane, the blocks and their walls, the ground (public/data/nature/deungchon-ground.bin) and what stands on it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { decodeChunk } from '../src/chunk-format.js';
import { DEUNGCHON, onPlot, plotGap } from '../public/lib/imun-range.js';
import { PARKS, estates, scenery } from '../public/lib/park-range.js';
import { sculpt } from '../public/nature/kit.js';
import { arrays, KINDS, planted, read, thingsOf } from '../public/nature/imun-ground.js';
import * as shapes from '../public/nature/deungchon-shapes.js';
import * as W from '../public/nature/deungchon-walls.js';
import * as M from '../public/nature/deungchon-estate.js';
import { planter } from '../public/props-ext/park-planting.js';
import { underground } from '../public/props/underground-areas.js';

const drain = g => { let r; do r = g.next(); while (!r.done); return r.value; }, file = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(file(p));
const inside = (x, z, P) => { let hit = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit; return hit; };
const gap = (x, z, P, closed = true) => { let d = Infinity; for (let i = 0; i + (closed ? 0 : 3) < P.length; i += 2) { const j = (i + 2) % P.length, ax = P[i], az = P[i + 1], dx = P[j] - ax, dz = P[j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };

// ---- the map: the lane, the blocks, no house of the old alleys
execFileSync(process.execPath, ['scripts/deungchon-estate/roads.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
execFileSync(process.execPath, ['scripts/deungchon-estate/cover.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const KEYS = ['-22,3', '-21,3', '-21,4'], { chunks } = json('public/chunks/manifest.json'), tiles = KEYS.map(k => decodeChunk(Uint8Array.from(file('public/chunks/' + chunks[k].file)).buffer));
const plan = json('scripts/lib/seoul-new-estates.json'), LOT = plan.lots['-21,3'][0], rows = KEYS.flatMap(k => plan.add[k]).filter(r => r[2].startsWith('deungchon1-'));
const homes = new Set(rows.filter(r => r[1] === 1).map(r => r[2].match(/\d+(?=[ab]?$)/)[0])), houses = tiles.flatMap(t => t.buildings).filter(b => inside(b.pts[0], b.pts[1], LOT) && b.pts.some((v, i) => Math.abs(v - b.pts[i % 2]) > .5));
assert.equal(homes.size, 12, 'blocks'); assert.equal(houses.length, rows.length, 'nothing but the estate stands on its ground');
assert.ok(Math.max(...rows.map(r => r[0])) <= 50, '15 floors at most');
const streets = tiles.flatMap(t => t.roads).filter(r => r.c <= 5), lane = streets.find(r => r.c === 4 && Math.hypot(r.pts[0] + 10291, r.pts[1] - 1916.3) < .2);
assert.ok(lane && streets.some(r => r.c === 3 && r.pts.some((v, i) => i % 2 === 0 && Math.hypot(v - lane.pts[0], r.pts[i + 1] - lane.pts[1]) < .05)), 'the new lane starts on a corner of the wide street');

// ---- the outer walls: drawn on the very outlines of the towers, inside their triangle allowance
{
  const sites = W.load(); let sum = 0; assert.deepEqual(W.sites(sites, 0, 0, W.R), []); assert.equal(W.sites(sites, -10430, 1950, W.R).length, W.BLOCKS.length);
  for (const s of sites) {
    const b = W.BLOCKS[s.i], row = rows.find(r => r[2] === 'deungchon1-' + b.n); assert.equal(row[0], b.h, b.n);
    for (let i = 0; i < b.p.length; i += 2) assert.ok(gap(b.p[i], b.p[i + 1], row[3]) < 1.1, `${b.n}: corner ${i / 2} off the tower`);
    const out = { far: sculpt(), near: sculpt() }; for (const _ of W.build(s, { H: () => 30 }, out)); sum += out.far.tris;
    const g = out.far.done(0, 0); for (let i = 0; i < g.p.length; i += 3) assert.ok(g.p[i + 1] > 28 && g.p[i + 1] < 30 + b.h + 3 && !(gap(g.p[i], g.p[i + 2], b.p) > .9 && !inside(g.p[i], g.p[i + 2], b.p)), b.n + ' sticks out');
  }
  assert.ok(sum > 3000 && sum < 13000, sum + ' triangles of walls'); console.log(sum, 'triangles of walls');
}

// ---- the surfaces
const packed = inflateSync(file('public/data/nature/deungchon-ground.bin')), buf = () => packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length), H = (x, z) => 31 - .04 * (x + 10430) - .01 * (z - 1955), { estates: [e, ...more], step } = read(buf());
assert.ok(!more.length && e.box[0] >= DEUNGCHON[0][0] && e.box[1] >= DEUNGCHON[0][1] && e.box[2] <= DEUNGCHON[0][2] && e.box[3] <= DEUNGCHON[0][3], 'the ground lies in imun-range.js');
let t = 0, all = 0, soft = 0;
for (const [kind, n] of e.g) {
  assert.ok(KINDS[kind]);
  for (const to = t + n; t < to; t++) {
    const [a, b, c] = [0, 1, 2].map(k => { const i = e.tris[t * 3 + k]; return [e.o[0] + e.corners[i * 2] * step, e.o[1] + e.corners[i * 2 + 1] * step]; }), s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    assert.ok(s < 0, 'triangle turned over'); all -= s / 2; if (kind < 2) soft -= s / 2;
  }
}
assert.ok(all > 20000 && soft / all > .5 && soft / all < .75, 'planted share');
const A = drain(arrays(e, step, H, shapes.season())); assert.ok(A.position.every(Number.isFinite) && A.index.length === e.n[1] * 3 + e.n[2] * 6);
const [covers, open] = drain(planted(e, step)); let on = 0;
for (let i = 0; i < e.trees.length; i += 4) { const x = e.trees[i] / 10, z = e.trees[i + 1] / 10; if (covers(x, z) && open(x, z)) on++; assert.ok(houses.every(b => !inside(x, z, b.pts) && gap(x, z, b.pts) > 2), 'a tree at a wall'); }
assert.ok(on / (e.trees.length / 4) > .97, 'trees stand in planted ground');
const pl = planter({ free: (x, z, r) => open(x, z) && open(x + r, z) && open(x - r, z) && open(x, z + r) && open(x, z - r), H, yard: true, open: null, river: false, trees: null });
drain(pl.beds(e.edges, open)); assert.ok(pl.out.fol.length > 100 && pl.out.fol.every(p => open(p[1], p[3])), 'beds');

// ---- what stands there keeps clear of walls and streets
const [R, , at] = estates['deungchon-estate'], x0 = (at[1] - 126.978) * 88237.38064104556, z0 = (37.5665 - at[0]) * 110950, keys = new Set(); let most = 0;
assert.ok(!PARKS['deungchon-estate'] && !scenery['deungchon-estate'] && Math.hypot(Math.max(x0 - e.box[0], e.box[2] - x0), Math.max(z0 - e.box[1], e.box[3] - z0)) + 700 < R);
for (const s of thingsOf(e, shapes)) {
  assert.ok(shapes.KINDS.includes(s.kind), s.kind); assert.ok(!keys.has(s.k)); keys.add(s.k); assert.ok(plotGap(s.x, s.z, DEUNGCHON) < 1);
  if (!['pad', 'wall', 'stones', 'porch'].includes(s.kind)) { assert.ok(houses.every(b => !inside(s.x, s.z, b.pts) && gap(s.x, s.z, b.pts) > (s.kind === 'bench' || s.kind === 'lamp' ? .3 : 1)), `${s.kind} ${s.x}, ${s.z} in a wall`); assert.ok(streets.every(r => gap(s.x, s.z, r.pts, false) > r.w / 2 + .4), `${s.kind} ${s.x}, ${s.z} in a street`); }
  const out = { far: sculpt(), near: sculpt(), solid(x, z, r, top) { assert.ok([x, z, r, top].every(Number.isFinite)); }, text() {}, crown() {} }; for (const _ of shapes.build(s, { H }, out));
  const n = out.far.tris + out.near.tris; most = Math.max(most, n); assert.ok(n > 0 && n < 2600, `${s.kind} ${n} triangles`);
  for (const g of [out.far.done(0, 0), out.near.done(0, 0)]) for (let i = 0; i < g.p.length; i += 3) assert.ok(Number.isFinite(g.p[i + 1]) && Math.hypot(g.p[i] - s.x, g.p[i + 2] - s.z) < s.r + 3.2, s.kind + ' reaches farther than its radius');
}

// ---- coming and going
{
  const scene = new THREE.Scene(); globalThis.__game = { scene, streamer: { groundReady: () => true, mats: {} } };
  const env = { THREE, scene, H, unzip: async p => { assert.equal(p, 'nature/deungchon-ground.bin'); return buf(); } }, pause = () => new Promise(r => setTimeout(r, 5)), stop = new AbortController(), here = M.load({ ...env, signal: stop.signal });
  assert.deepEqual(M.sites(here, 7300, -3700, 200), []); assert.equal(here.busy, null, 'no file for a player elsewhere');
  M.sites(here, -10430, 1950, 200); for (let i = 0; i < 200 && !here.plan; i++) await pause();
  assert.ok(M.sites(here, -10430, 1950, 200).length > 40); for (let i = 0; i < 100 && !here.plan.meshes().length; i++) await pause(); assert.equal(here.plan.meshes().length, 1, 'one draw for all surfaces');
  M.sites(here, 0, 0, 200); assert.ok(!here.plan && !scene.children.length && !scene.userData.yardPlan, 'nothing stays after leaving'); stop.abort();
}
assert.ok(onPlot(-10500, 1750, -10250, 2000) && !onPlot(0, 0, 250, 250));
assert.ok([[-10430, 1950], [-10540, 1900], [-10330, 2000]].every(p => underground(...p)), 'no poles in the estate');
console.log(`[PASS] deungchon-estate ${homes.size} blocks, ${rows.length} buildings, ${Math.round(all)} m2 of ground, ${e.trees.length / 4} trees, ${pl.out.fol.length} shrubs, ${keys.size} things, largest ${most} triangles`);
