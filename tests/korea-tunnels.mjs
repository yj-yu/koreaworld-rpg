// Road tunnels outside Seoul: the table, where the roads are cut, the floor, and the ride through the shared tunnel module.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { readPacks } from '../scripts/lib/regional-packs.mjs';
import { boreAxis, project } from '../scripts/lib/bore-axis.mjs';
import { encodeTunnels, decodeTunnels, tunnelIndex, cutBores, isBored, boreFloor, floorAt, arcs, along, gradeMouths, overBore } from '../public/structs/korea-tunnels.js';
import { createTunnels } from '../public/structs/tunnels.js';

const { hypot, abs, max, min, floor } = Math;
const file = p => fs.readFileSync(new URL('../' + p, import.meta.url));
const bytes = file('public/data/korea-tunnels.bin'), list = decodeTunnels(bytes), index = tunnelIndex(list);
const { origin: O, chunks } = JSON.parse(file('public/chunks/manifest.json'));

// Negative cells, a single bore, parallel bores and a three-way overlap.
// Adjacent cells must share the bore object (ground heights are filled in
// later) without changing the order or membership of their own arrays.
{
  const roads = [
    { P: [[-740, 50], [-250, 50], [250, 50], [750, 50]] },
    { P: [[-240, 60], [260, 60]] },
    { P: [[230, 70], [280, 70]] },
    { P: [[230, 70 - 16384 * 500], [280, 70 - 16384 * 500]] }
  ];
  const grid = tunnelIndex(roads, 0);
  assert.deepEqual(grid.at(-2, 0), [roads[0]]);
  assert.deepEqual(grid.at(-1, 0), roads.slice(0, 2));
  assert.deepEqual(grid.at(0, 0), roads.slice(0, 3));
  assert.deepEqual(grid.at(0, -16384), [roads[3]]);
  assert.deepEqual(grid.at(1, 0), [roads[0]]);
  assert.equal(grid.at(-1, 0)[0], grid.at(0, 0)[0]);
  assert.equal(grid.at(1, 0)[0], roads[0]);
  assert.deepEqual(roads[0].D, [0, 490, 990, 1490]);
}

// ---- the table ----
assert.deepEqual(Buffer.from(encodeTunnels(list)), Buffer.from(bytes), 'the codec reads back what it wrote');
assert.throws(() => decodeTunnels(bytes.subarray(0, 900)));
assert.throws(() => decodeTunnels(new Uint8Array(16)));
assert.ok(list.length > 2000 && list.filter(t => t.nm).length > 1900);
assert.ok(bytes.length < 90e3, 'one small file for the country');
for (const t of list) {
  assert.ok(t.L >= 24 && t.L < 12000 && t.w >= 3.5 && t.w <= 24, t.nm);
  assert.ok(!chunks[floor(t.P[0][0] / 500) + ',' + floor(t.P[0][1] / 500)], 'Seoul keeps its own tunnels: ' + t.nm);
  assert.ok(!/[\u2013\u2014\u00b7]/.test(t.nm || ''));
}

// ---- against the survey: every bore lies along an outline of the digital topographic map ----
const cells = new Map(), key = (x, z) => floor(x / 1000) + ',' + floor(z / 1000);
for (const { properties: p, geometry: g } of JSON.parse(gunzipSync(file('data/ngii/tunnels-n3a-a0110020.geojson.gz'))).features) {
  if (p.SCLS !== 'A0110020') continue;
  const a = boreAxis(g.coordinates[0].map(([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz]));
  if (!a) continue;
  if (p.LENG > 60) a.leng = p.LENG;
  for (const q of [a.axis[0], a.axis.at(-1)]) (cells.get(key(...q)) || cells.set(key(...q), []).get(key(...q))).push(a);
}
let off = 0, long = [];
for (const t of list) {
  let best = Infinity, hit;
  const [x, z] = t.P[0];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const a of cells.get(key(x + i * 1000, z + j * 1000)) || []) {
    const d = max(...[t.P[0], t.P.at(-1)].map(p => min(...[a.axis[0], a.axis.at(-1)].map(q => hypot(p[0] - q[0], p[1] - q[1])))));
    if (d < best) { best = d; hit = a; }
  }
  if (best > 30) off++; else if (hit.leng) long.push(t.L / hit.leng);
}
assert.ok(off <= 3, `${off} bores with a mouth more than 30 m from the survey`);
long.sort((a, b) => a - b);
assert.ok(abs(long[long.length >> 1] - 1) < .03, 'median length matches the surveyed length');
const named = (nm, n) => assert.ok(list.filter(t => t.nm === nm).length >= n, nm);
named('인제양양터널', 1); named('사천1터널', 2); named('진주제1터널', 2); named('구봉터널', 2);

// ---- cutting ----
const bend = { id: 0, w: 8, P: [[100, 0], [200, 0], [260, 40]] };
Object.assign(bend, { x0: 100, x1: 260, z0: 0, z1: 40 }); tunnelIndex([bend]);
const road = pts => ({ c: 1, w: 8, flags: 0, pts }), length = r => { let s = 0; for (let i = 2; i < r.pts.length; i += 2) s += hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]); return s; };
const whole = road([0, 0, 200, 0, 260, 40, 320, 80]), cut = cutBores([whole], [bend]);
assert.deepEqual(cut.map(r => isBored(r.flags)), [false, true, false]);
assert.ok(abs(cut.reduce((s, r) => s + length(r), 0) - length(whole)) < .3, 'nothing lost, nothing doubled');
assert.ok(abs(length(cut[1]) - bend.L) < .3);
assert.deepEqual(cut[0].pts.slice(-2), cut[1].pts.slice(0, 2)); assert.deepEqual(cut[1].pts.slice(-2), cut[2].pts.slice(0, 2));
const back = road([320, 80, 260, 40, 200, 0, 0, 0]);
assert.deepEqual(cutBores([back], [bend]).map(r => isBored(r.flags)), [false, true, false], 'a road drawn the other way');
for (const pts of [[150, -50, 150, 50], [0, 12, 300, 12], [-90, 0, 90, 0]]) { const r = road(pts); assert.deepEqual(cutBores([r], [bend]), [r], 'a road across, beside or short of the bore stays'); }
assert.equal(cutBores([{ ...whole, flags: 64 }], [bend])[0].flags, 0, 'the approach of a named structure is open road');
assert.ok(cutBores([{ ...whole, flags: 114 }], [bend])[1].flags & 2, 'one way stays one way');

assert.deepEqual(cutBores([{ ...road([80, 0, 200, 0]), flags: 51 }, { ...road([80, 0, 200, 0]), flags: 33 }, { ...road([40, 0, 200, 0]), flags: 51 }], [bend]).filter(r => !isBored(r.flags)).map(r => r.flags), [50, 0, 51],
  'the last few metres of a bridge before a mouth lie on the ground, a real bridge stays');

// The real tiles: the free flag pair is free, and almost all of every bore is found again on the roads of its chunks.
const atlas = JSON.parse(file('public/data/korea-atlas.json')), packs = readPacks(fileURLToPath(new URL('../public/korea', import.meta.url)), atlas.rTiles);
const got = new Float64Array(list.length);
for (const { tx, tz, roads } of packs.values()) {
  assert.ok(!roads.some(r => isBored(r.fl)));
  const T = index.at(tx, tz); if (!T.length) continue;
  const rs = roads.map(r => ({ c: r.c, w: r.w10 / 10, flags: r.fl, pts: r.pts })), out = cutBores(rs, T), sum = a => a.reduce((s, r) => s + length(r), 0);
  assert.ok(abs(sum(out) - sum(rs)) < .2 * out.length + .5, `road length kept in ${tx},${tz}`);
  for (const r of out) if (isBored(r.flags)) {
    const m = [(r.pts[0] + r.pts[2]) / 2, (r.pts[1] + r.pts[3]) / 2]; let b = null, d = 9;
    for (const t of T) { const [s, e] = along(t.P, t.D, ...m); if (e < d && s > -1 && s < t.L + 1) { d = e; b = t; } }
    got[b.id] += length(r);
  }
}
const poor = list.filter(t => got[t.id] < .95 * t.L);
assert.ok(poor.length < list.length * .02, `${poor.length} bores are not cut out of their roads: ${poor.slice(0, 5).map(t => t.nm)}`);

// ---- the floor ----
const T = list.find(t => t.nm === '사천1터널'), [Q, Y] = boreFloor(T, 40, 52, null), D = arcs(Q);
assert.ok(abs(D.at(-1) - T.L) < .5 && Y[0] === 40 && Y.at(-1) === 52);
assert.ok(abs(floorAt(Q, Y, D, ...Q[Q.length >> 1]) - (40 + 12 * D[Q.length >> 1] / T.L)) < .05, 'a straight grade');
const hill = (x, z) => hypot(x - T.P[0][0], z - T.P[0][1]) < 1 ? 43 : null, [Q2, Y2] = boreFloor(T, 40, 52, hill);
assert.deepEqual(Q2, Q); assert.equal(Y2[0], 43); assert.equal(Y2.at(-1), 52, 'the far mouth does not move');
Q.forEach((_, i) => { if (D[i] > 121) assert.ok(abs(Y2[i] - Y[i]) < 1e-6, 'only the first 120 m follow the drawn ground'); });

// ---- the ground at a mouth: level across the road, joined to the hill, the same from both sides of a tile seam ----
const slope = (x, z) => 50 + .08 * x + .12 * z, grid = (ox, oz) => { const h = new Float32Array(105 * 105); for (let j = 0; j < 105; j++) for (let i = 0; i < 105; i++) h[j * 105 + i] = slope(ox + i * 10, oz + j * 10); return h; };
const wide = { id: 0, w: 24, P: [[500, 0], [900, 0]], x0: 500, x1: 900, z0: 0, z1: 0 }; tunnelIndex([wide]);
const south = grid(-20, -20), north = grid(-20, -1020), read = (h, oz) => (x, z) => h[(z - oz) / 10 * 105 + (x + 20) / 10];
assert.ok(gradeMouths(south, 105, 10, -20, -20, [wide], slope) > 20); gradeMouths(north, 105, 10, -20, -1020, [wide], slope);
for (const x of [470, 480, 490, 500]) assert.ok(abs(read(south, -20)(x, 10) - slope(x, 0)) < .01, 'level across the road at ' + x);
assert.ok(abs(read(south, -20)(300, 10) - slope(300, 10)) < 1e-4 && abs(read(south, -20)(700, 0) - slope(700, 0)) < 1e-4 && abs(read(south, -20)(500, 60) - slope(500, 60)) < 1e-4, 'the hill around stays');
for (let x = 380; x <= 1000; x += 10) for (const z of [-20, -10, 0, 10]) assert.ok(abs(read(south, -20)(x, z) - read(north, -1020)(x, z)) < 1e-4, 'both tiles of a seam agree');
assert.equal(gradeMouths(grid(-20, -20), 105, 10, -20, -20, [wide], () => null), 0, 'no ground data, no change');
const clear = overBore([{ ...wide, Y: [50, 50] }], x => 50 + (x - 500) * .2);
assert.deepEqual([[510, 3], [540, -10], [640, 0], [510, 40]].map(p => clear(...p)), [true, true, false, false], 'no tree in the vault, trees on the hill');

// ---- through the shared tunnel module, as a car and across the country ----
const st = { mode: 'drive', car: { pos: { x: 0, y: 0, z: 0 } } }, G = (x, z) => 60 + 25 * Math.sin(x / 900) + 20 * Math.cos(z / 700);
for (const t of list) { t.ya = G(...t.P[0]) + 1.5; t.yb = G(...t.P.at(-1)) - 2; }
let hook;
const before = globalThis.fetch; globalThis.fetch = async p => ({ ok: p.endsWith('road-structures.bin'), arrayBuffer: async () => { const b = file('public/' + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } });
const near = (x, z, r) => { const out = new Set(); for (let a = floor((x - r) / 500); a <= floor((x + r) / 500); a++) for (let b = floor((z - r) / 500); b <= floor((z + r) / 500); b++) index.at(a, b).forEach(t => out.add(t)); return [...out]; };
const said = [], api = createTunnels({ assetUrl: p => p, st, toast: s => said.push(s), streamer: { terrainHeightAt: G, groundReady: () => true, setHeightHook: f => { hook = f; }, korea: { tunnelsNear: near } } });
await new Promise(r => setTimeout(r, 30)); globalThis.fetch = before;
const seoul = api.tunnels.length, C = st.car.pos;
const go = (x, z) => { C.x = x; C.z = z; C.y = hook(x, z, G(x, z)); api.update(1 / 30, C); return C.y; };
let rides = 0;
for (const t of list.filter((_, i) => i % 40 === 0)) for (const P of [t.P, t.P.slice().reverse()]) {
  const L = t.L, a = P[0], u = [P[1][0] - a[0], P[1][1] - a[1]], l = hypot(...u);
  st.mode = 'fly'; for (let i = 0; i < 16; i++) api.update(.05, Object.assign(C, { x: a[0] - 9 * u[0] / l, z: a[1] - 9 * u[1] / l }));
  st.mode = 'drive';
  let last = go(C.x, C.z), DP = arcs(P), steep = 0;
  for (let s = -8; s < L + 6; s += 1) {
    let i = 1; while (i < P.length - 1 && DP[i] < s) i++;
    const f = (s - DP[i - 1]) / (DP[i] - DP[i - 1]), y = go(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f);
    steep = max(steep, abs(y - last)); last = y;
    if (s > 3 && s < L - 3) assert.equal(api.inside?.kr, t.id, `${t.nm}: inside at ${s} of ${L}`);
  }
  assert.ok(steep < .6, `${t.nm}: the floor meets the road (${steep.toFixed(2)} m step)`);
  assert.equal(api.inside, null, t.nm + ': out at the far mouth');
  rides++;
}
assert.ok(said.includes(list[0].nm || '터널'));
assert.ok(api.tunnels.length < seoul + 60, 'tunnels left behind are dropped');
C.x = 0; C.z = 0; for (let i = 0; i < 20; i++) api.update(.05, C);
assert.equal(api.tunnels.length, seoul, 'back in Seoul only its own tunnels are left');
console.log('korea-tunnels', { bores: list.length, km: Math.round(list.reduce((s, t) => s + t.L, 0) / 1000), kB: +(bytes.length / 1e3).toFixed(1), notCut: poor.length, rides });
