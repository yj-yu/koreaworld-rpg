// Park planting (public/props-ext/park-planting.js): season switch, stretches along a path, placement rules, one geometry for every plant
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BIG, T, plantSeason, sampler, stretches, treatOf, wayIndex, groveAt, planter, plantGeometry, readTrees, RIVER, TILE } from '../public/props-ext/park-planting.js';
import { bench, bins, board, BENCH_BOXES } from '../public/props-ext/park-furniture.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ids = JSON.parse(read('public/data/seoul-park-boundaries.json')).parks.map(p => p.id);
for (const id of BIG) assert.ok(ids.includes(id), 'outline of ' + id);
// season by date in Seoul, and the ?season= override
const at = md => plantSeason(Date.parse('2026-' + md + 'T03:00:00Z'), null);
assert.equal(at('01-15').k, 'bare'); assert.equal(at('07-15').k, 'summer'); assert.equal(at('04-22').k, 'spring'); assert.equal(at('11-10').k, 'autumn');
assert.equal(at('04-22').bloom, 1, 'azalea in full flower in late April'); assert.equal(at('04-05').bloom, 0); assert.equal(at('05-20').bloom, 0); assert.ok(at('04-15').bloom > 0 && at('04-15').bloom < 1);
for (const d of ['11-05', '12-22', '01-31', '03-05']) assert.equal(at(d).straw, true, 'straw wraps on ' + d);
for (const d of ['10-20', '03-20', '07-01']) assert.equal(at(d).straw, false, 'no straw on ' + d);
assert.equal(plantSeason(0, 'spring').bloom, 1); assert.equal(plantSeason(0, 'summer').bloom, 0); assert.equal(plantSeason(0, 'bare').straw, true);
for (const k of ['spring', 'summer', 'autumn', 'bare']) {
  const s = plantSeason(0, k); assert.equal(s.tones.length, 7);
  for (const t of [T.hedge, T.yew, T.ball, T.liriope]) assert.ok(s.tones[t][1] > s.tones[t][0] && s.tones[t][1] > s.tones[t][2], k + ': evergreens stay green');
}
const az = plantSeason(0, 'bare').tones[T.azalea]; assert.ok(az[0] > az[1], 'azalea bronze in winter');
const az2 = plantSeason(0, 'summer').tones[T.azalea]; assert.ok(az2[1] > az2[0], 'azalea green in summer');
// stretches never overlap, stay on the way and leave openings
for (let seed = 0; seed < 60; seed++) { const L = stretches(140, seed); assert.ok(L.length >= 4); L.forEach(([a, b], i) => { assert.ok(a >= 2.5 && b <= 137.5 && b > a); if (i) assert.ok(a - L[i - 1][1] >= 3, 'opening'); }); }
const n = {}; for (let i = 0; i < 2000; i++) { const k = treatOf((i + .5) / 2000); n[k] = (n[k] || 0) + 1; } assert.ok(n.hedge > 400 && n.azalea > 300 && n.lawn > 150, JSON.stringify(n));
// a bent 2.6 m path crossed by a 6 m road, water south of z = 14, a gentle slope
const path = { c: 7, w: 2.6, pts: [[0, 0], [60, 4], [120, -6], [200, 0]] }, road = { c: 5, w: 6, pts: [[90, -40], [90, 40]] }, wayD = wayIndex([path, road]);
assert.ok(Math.abs(wayD(30, 2)  + 1.3) < .05); assert.ok(Math.abs(sampler(path.pts).at(0)[2] - 1) < .01);
const H = (x, z) => x * .03 + z * .02, free = (x, z, r) => wayD(x, z) >= r + .12 && z < 14 && !(x > 20 && x < 30 && z > 0);
const plan = () => { const p = planter({ free, H }); for (const _ of p.way(path.pts, path.w)); for (const _ of p.groves(0, -60, 200, 14)); return p.out; };
const A = plan(), B = plan(); assert.deepEqual(A, B, 'the same place gets the same planting');
assert.ok(A.fol.length > 150 && A.trees.length > 10 && A.lamps.length >= 4 && A.box.length > 60, [A.fol.length, A.trees.length, A.lamps.length, A.box.length].join());
for (const [t, x, y, z, , sx, sy, sz] of A.fol) { assert.ok(t >= 0 && t <= 6); assert.ok(wayD(x, z) > .1, 'off the ways'); assert.ok(z < 14); assert.ok(Math.abs(y - H(x, z)) < .25, 'on the ground'); assert.ok(sx > .3 && sx < 1.7 && sz < 1.7); if (t < 2) assert.ok(sy >= .5 && sy <= .95, 'clipped hedge 0.5 to 0.9 m: ' + sy); }
for (const [x, , z, , h] of A.trees) { assert.ok(wayD(x, z) > 1.1); assert.ok(h > 6 && h < 13); }
for (const [x, , z] of A.lamps) assert.ok(wayD(x, z) >= .25);
for (let i = 0; i < A.trees.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(A.trees[i][0] - A.trees[j][0], A.trees[i][2] - A.trees[j][2]) > 2.5, 'trees apart');
// small park edge: inside the outline
const Q = [0, 0, 60, 0, 60, 40, 0, 40], e = planter({ free: (x, z) => x > 0 && x < 60 && z > 0 && z < 40, H }); for (const _ of e.edge(Q)); assert.ok(e.out.fol.length > 40 && e.out.lamps.length >= 1); for (const f of e.out.fol) assert.ok(f[1] > 0 && f[1] < 60 && f[3] > 0 && f[3] < 40 && Math.min(f[1], 60 - f[1], f[3], 40 - f[3]) < 4);
let g = 0; for (let i = 0; i < 4000; i++) g += groveAt(i * 13.7, i * 7.9) > .59; assert.ok(g > 700 && g < 1900, 'open lawn between groves ' + g);
// geometry: light enough to repeat, every vertex has its three places
const G = plantGeometry(THREE), tri = G.index.count / 3; assert.ok(tri <= 120, tri + ' triangles'); for (const k of ['aP1', 'aP2', 'uv', 'aUv2', 'aCard', 'normal']) assert.equal(G.attributes[k].count, G.attributes.position.count);
for (const k of ['position', 'aP1', 'aP2']) for (const v of G.attributes[k].array) assert.ok(Number.isFinite(v) && Math.abs(v) < 1.6);
let c = 0; const box = (x, y, z, s) => { c++; assert.ok(y > -.02 && y < 2.2 && s.every(v => v > 0)); }; bench(box); assert.equal(c, BENCH_BOXES); bins(box); board(box);
assert.ok(read('public/props-ext/sign-extras.js').includes('ppl?.dispose()'));
// Han River parks: the stored trees are what the script makes from today's roads, buildings and terrain, on their tile and apart
const { build, encode } = await import('../scripts/build-han-park-trees.mjs'), made = build(), file = fs.readFileSync(new URL('../public/data/han-park-trees.bin', import.meta.url));
assert.ok(encode(made).equals(file), 'rerun scripts/build-han-park-trees.mjs');
const stands = readTrees(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)); let nt = 0; assert.equal(stands.size, made.length);
for (const { i, j, trees } of made) {
  const L = stands.get('t' + i + ',' + j); assert.equal(L.length, trees.length);
  L.forEach(([x, y, z, k, h], n) => { nt++; assert.ok(Math.hypot(x - trees[n][0], z - trees[n][2]) < .02 && Math.abs(y - trees[n][1]) < .02 && y > 3.6 && y < 40 && k < 3 && h > 6 && h < 13 && Math.floor(x / TILE) === i && Math.floor(z / TILE) === j, [x, y, z].join()); });
}
assert.ok(nt > 8000 && nt < 25000, nt + ' trees');
// close by the given trees are checked against what stands there, and no other tree is planted
const given = [[10, 0, -8, 1, 8, 0], [25, 0, 5, 0, 8, 0], [40, 0, -9, 0, 9, 0]], rv = planter({ free, H, river: true, trees: given }); for (const _ of rv.way(path.pts, path.w)); for (const _ of rv.groves(0, -60, 200, 14));
assert.deepEqual(rv.out.trees, [given[0], given[2]], 'only the given trees that stand free'); assert.ok(rv.out.fol.length > 60 && !rv.out.fol.some(f => f[0] === T.hedge || f[0] === T.ball), 'no clipped beds by the river'); assert.ok(RIVER.hedge);
console.log('park-planting: PASS (' + tri + ' triangles a plant, ' + A.fol.length + ' plants and ' + A.trees.length + ' trees on 200 m of path, ' + nt + ' trees in the Han River parks)');
