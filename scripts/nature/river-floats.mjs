#!/usr/bin/env node
// Hulls and gangways of the floating buildings on the Han river -> public/data/nature/river-floats.json
// Source: data/hangang/float-houses.json (buildings with a shape of their own, public/hanriver/float-shapes.js) and the outlines still in the chunks
//   (Overture / OpenStreetMap, ODbL) whose corners stand in the river as the game draws it. Restaurants,
//   marinas, rescue stations and boathouses there float on a pontoon; satellite pictures show one or two gangways from the long side to the bank.
//   Which side the gangways leave from, their number and the 2 m of open deck round the walls are ESTIMATES.
//   The river bus piers (hangang-water.json) have pontoons of their own, the Sebitseom islands a model.
// Output: houses for public/hanriver/float-houses.js: [x, z, ux, uz, half length, half width, side of the river, kind, storeys], by x. floats: [x, z, ux, uz, half length, half width, [[s, t, x of the bank, z of the bank], ...]], metres; (ux, uz) along the hull, s along it, t across.
// Usage: node scripts/nature/river-floats.mjs [--check]
import fs from 'node:fs';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-format.js';
import { setHanRiverData } from '../../src/hanriver.js';
import { dryHanBank } from '../../src/streamer.js';
import { isHiddenFootprint } from '../lib/carriageway-buildings.mjs';

const P = new URL('../../public/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, P))), { round, floor, hypot, min, max, abs, atan2, cos, sin } = Math;
const EDGE = 2, REACH = 60, DECK = 4.3, OUT = new URL('data/nature/river-floats.json', P), O = J('chunks/manifest.json').origin;
setHanRiverData(J('data/han-river.json'));
const water = J('data/hangang-water.json'), tiles = new Map();
const buf = u => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
const tile = (a, b) => { const k = a + '_' + b; if (!tiles.has(k)) { const f = new URL(`chunks/height_${k}.bin`, P); tiles.set(k, fs.existsSync(f) ? dryHanBank(decodeTerrainTile(buf(fs.readFileSync(f)))) : null); } return tiles.get(k); };
const cell = (x, z) => { const t = tile(floor(x / 1000), floor(z / 1000)); if (!t) return null; const q = round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell); return { wet: t.cover[q] === 3, h: t.heights[q] }; };
const wet = (x, z) => !!cell(x, z)?.wet;
const inHan = (x, z) => water.spine.some(([sx, sz, w]) => hypot(x - sx, z - sz) < w * .75 + 350);
const SEBIT = [37.5117, 126.9958, 170].map((v, i) => i === 0 ? -(v - O.lat) * O.kz : i === 1 ? (v - O.lon) * O.kx : v);

// 1. outlines that stand in the river
const HOUSES = JSON.parse(fs.readFileSync(new URL('../../data/hangang/float-houses.json', import.meta.url))).houses, seen = new Set(), found = [];
const HANGING = [12012, 2441]; // the glass rooms under Gwangjin bridge hang from its deck and do not float
const onPier = (x, z) => water.piers.some(p => abs((x - p.c[0]) * p.u[0] + (z - p.c[1]) * p.u[1]) < p.hl + 4 && abs(-(x - p.c[0]) * p.u[1] + (z - p.c[1]) * p.u[0]) < p.hw + 4);
for (const { x, z, u, a, b } of HOUSES) if (!onPier(x, z)) found.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + u[0] * a * s - u[1] * b * t, z + u[1] * a * s + u[0] * b * t]));
for (const f of fs.readdirSync(new URL('chunks/', P)).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [tx, tz] = f.match(/-?\d+/g).map(Number); if (!inHan(tx * 500 + 250, tz * 500 + 250)) continue;
  for (const b of decodeChunk(buf(fs.readFileSync(new URL('chunks/' + f, P)))).buildings) {
    if (isHiddenFootprint(b.pts)) continue; const L = []; let x = 0, z = 0; for (let i = 0; i < b.pts.length; i += 2) { L.push([b.pts[i], b.pts[i + 1]]); x += b.pts[i]; z += b.pts[i + 1]; } x /= L.length; z /= L.length;
    const k = round(x) + ',' + round(z); if (seen.has(k) || !wet(x, z) || !inHan(x, z) || L.filter(p => wet(...p)).length < L.length * .7) continue; seen.add(k);
    if (hypot(x - SEBIT[1], z - SEBIT[0]) < SEBIT[2]) continue;
    if (onPier(x, z) || hypot(x - HANGING[0], z - HANGING[1]) < 15 || HOUSES.some(h => h.at && hypot(h.at[0] - x, h.at[1] - z) < 1)) continue;
    found.push(L);
  }
}
// 2. outlines within 5 m of each other share a hull
const near = (A, B) => A.some((a, i) => { const b = A[(i + 1) % A.length], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n; if (B.some((p, m) => { const q = B[(m + 1) % B.length], dx = q[0] - p[0], dz = q[1] - p[1], t = max(0, min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(p[0] + dx * t - x, p[1] + dz * t - z) < 5; })) return true; } return false; });
const groups = []; for (const L of found) { const hit = groups.filter(g => g.some(q => near(L, q) || near(q, L))); for (const g of hit) groups.splice(groups.indexOf(g), 1); groups.push([L, ...hit.flat()]); }
// 3. the smallest box round each, with open deck round it
const hulls = groups.map(g => {
  let best = null; const pts = g.flat();
  for (const L of g) for (let i = 0; i < L.length; i++) { const q = L[(i + 1) % L.length], l = hypot(q[0] - L[i][0], q[1] - L[i][1]); if (l < 2) continue; const u = [(q[0] - L[i][0]) / l, (q[1] - L[i][1]) / l], S = pts.map(p => p[0] * u[0] + p[1] * u[1]), T = pts.map(p => -p[0] * u[1] + p[1] * u[0]), s0 = min(...S), s1 = max(...S), t0 = min(...T), t1 = max(...T), A = (s1 - s0) * (t1 - t0); if (!best || A < best.A - .01) best = { A, u, s0, s1, t0, t1 }; }
  let { u, s0, s1, t0, t1 } = best; const s = (s0 + s1) / 2, t = (t0 + t1) / 2, x = s * u[0] - t * u[1], z = s * u[1] + t * u[0]; let a = (s1 - s0) / 2, b = (t1 - t0) / 2; if (b > a) { [a, b] = [b, a]; u = [-u[1], u[0]]; } if (u[0] < 0) u = [-u[0], -u[1]];
  return { x, z, u, a: a + EDGE, b: b + EDGE };
}).filter(h => h.a > 4 && h.b > 3).sort((p, q) => p.x - q.x || p.z - q.z);
const inside = (h, x, z) => abs((x - h.x) * h.u[0] + (z - h.z) * h.u[1]) < h.a + 1 && abs(-(x - h.x) * h.u[1] + (z - h.z) * h.u[0]) < h.b + 1;
// 4. gangways straight out from the side that has the bank nearest
for (const h of hulls) {
  const at = (s, t) => [h.x + h.u[0] * s - h.u[1] * t, h.z + h.u[1] * s + h.u[0] * t];
  const go = (s, t, ds, dt) => { for (let q = 1; q < REACH; q++) { const p = at(s + ds * q, t + dt * q); if (hulls.some(o => o !== h && inside(o, ...p))) return null; if (!wet(...p)) { for (let e = 2; e < 14; e++) { const r = at(s + ds * (q + e), t + dt * (q + e)), c = cell(...r); if (!c || c.wet) return null; if (c.h > DECK - .4) return { q: q + e, p: r }; } return null; } } return null; };
  let best = null;
  for (const [ds, dt] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const w = ds ? h.b : h.a, off = w > 9 ? [-w * .45, w * .45] : [0], R = off.map(o => { const s = ds ? ds * h.a : o, t = ds ? o : dt * h.b, g = go(s, t, ds, dt); return g && [s, t, ...g.p, g.q]; }).filter(Boolean); if (!R.length) continue; const q = min(...R.map(r => r[4])) + (ds ? 8 : 0); if (!best || q < best.q) best = { q, R }; }
  h.ways = best ? best.R.map(r => r.slice(0, 4)) : [];
}
const r1 = v => round(v * 10) / 10, text = '{"source":"building outlines: Overture Maps / OpenStreetMap contributors, ODbL; hulls and gangways estimated (scripts/nature/river-floats.mjs)","houses":[\n' + HOUSES.filter(h => h.style !== 'none').sort((p, q) => p.x - q.x).map(h => JSON.stringify([h.x, h.z, ...h.u, h.a, h.b, h.r, h.style, h.floors])).join(',\n') + '\n],"floats":[\n' + hulls.map(h => JSON.stringify([r1(h.x), r1(h.z), +h.u[0].toFixed(4), +h.u[1].toFixed(4), r1(h.a), r1(h.b), h.ways.map(w => w.map(r1))])).join(',\n') + '\n]}\n';
if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('river-floats.json is out of date: node scripts/nature/river-floats.mjs'); process.exit(1); } console.log(`[PASS] river-floats.json, ${hulls.length} hulls`); }
else { fs.writeFileSync(OUT, text); console.log(`${hulls.length} hulls, ${hulls.filter(h => h.ways.length).length} with a gangway`); }
if (process.argv.includes('--list')) for (const h of hulls) console.log((O.lat - h.z / O.kz).toFixed(5), (O.lon + h.x / O.kx).toFixed(5), r1(h.a), r1(h.b), h.ways.length, h.ways.map(w => round(hypot(w[2] - h.x, w[3] - h.z))).join());
