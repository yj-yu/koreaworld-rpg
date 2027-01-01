#!/usr/bin/env node
/**
 * fit-seoul-forest.mjs: ground of Seoul Forest (서울숲) as it lies, in the terrain tiles (runtime JS 0 B).
 *
 *   1. The family lawn (가족마당) is one level lawn. The elevation source had a wall of 5 m along its west side, a slope across it, a pit of 8 m
 *      beside it and a slanting mirror pond. All of that is relaid as the smooth surface that joins the untouched ground round it (Laplace).
 *      Heights inside are therefore ESTIMATES; the ground round it is the old source.
 *   2. The mirror pond (거울연못) and the fountain square lie level in it. The pond is no longer a lake of 10 m squares: public/sights/seoulsup.js
 *      lays its water, 53 by 8 m, inside the kerb.
 *   3. What grows: the satellite's vegetation index (data/seoul-forest-canopy.json) tells woods from lawn. Closed woods -> 1, sown densely (what was wood already stays wood
 *      where trees are seen); open trees -> 2, lawn on which scripts/nature/park-woods.mjs plants single trees; lawn -> 32, nothing sown. The lawns had been read as cropland (11) and the
 *      trees stood evenly over woods and lawns. The woods keep about as many trees as the whole park had: places of single trees are ESTIMATES.
 *   4. The fountain square is stone (6): no tree and no hedge stands on it.
 *   5. The four round "ponds" of the Ttukdo Arisu water works are concrete settling tanks (public/nature/seoulsup.js draws them), not a lake.
 *   Water, school yards, car parks and stone stay, and so does everything outside the park outline (seoul-park-boundaries.json).
 *
 * Outlines of lawn, pond, square and tanks: OpenStreetMap through Overture Maps 2026-12-16.0 (ODbL).
 * Usage: node scripts/fit-seoul-forest.mjs [--check]. A second run changes nothing.
 * Afterwards: node scripts/build-playgrounds.mjs --dir public/chunks
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const json = p => JSON.parse(fs.readFileSync(path.join(PUB, p), 'utf8'));
const { origin: O } = json('chunks/manifest.json'), SAT = json('../data/seoul-forest-canopy.json');
// The south west of the park has a survey of 1 m as well (YDM1 and HBM1 in height_5_2, src/survey-surface.js), which hides the 10 m ground: patches of 50 m, and HTM1, the heights
// of the 10 m points at their edge. fine: 'x,z' -> [[byte offset of the patch, index], ...]
const survey = d => { const b = Buffer.from(d.detailBytes), fine = new Map(), y = new Map(), at = [], edge = new Map(); let o = 0; for (const [tag, words] of [[0x59444d31, 0], [0x48424d31, 326]]) { if (o + 4 > b.length || b.readUInt32BE(o) !== tag) continue; const n = b.readUInt16LE(o + 4); o += 6;
  for (let k = 0; k < n; k++, o += 5206 + words * 2) { const x = b.readInt16LE(o) * 50, z = b.readInt16LE(o + 2) * 50, h = new Int16Array(2601); at.push([o + 4, x, z, h]); for (let j = 0; j < 2601; j++) { h[j] = (b[o + 4 + j] | b[o + 2605 + j] << 8) + (j ? h[j % 51 ? j - 1 : j - 51] : 0); y.set((x + j % 51) + ',' + (z + Math.floor(j / 51)), h[j] / 100); } } }
  if (o + 6 <= b.length && b.readUInt32BE(o) === 0x48544d31) for (let k = 0, n = b.readUInt16LE(o + 4); k < n; k++) { const q = b.readUInt16LE(o + 6 + k * 4); edge.set((d.x0 + q % d.n * d.cell) + ',' + (d.z0 + Math.floor(q / d.n) * d.cell), o + 8 + k * 4); }
  return { b, at, y, edge, write() { for (const [o, x, z, h] of at) { for (let j = 0; j < 2601; j++) h[j] = Math.round(y.get((x + j % 51) + ',' + (z + Math.floor(j / 51))) * 100); for (let j = 0; j < 2601; j++) { const v = h[j] - (j ? h[j % 51 ? j - 1 : j - 51] : 0); b[o + j] = v & 255; b[o + 2601 + j] = v >> 8 & 255; } } return new Uint8Array(b); } }; };
export const POND = { x: 5562.3, z: 2468.1, yaw: -.326, a: 26.4, b: 3.95 }, SQUARE = [[5618.8, 2467.5], [5610.4, 2491.4], [5632.1, 2499], [5640.5, 2475]];
export const TANKS = [[5203.8, 2586.7, 17.2], [5238.6, 2603.7, 17.2], [5187.5, 2686.1, 14.8], [5219, 2701.3, 14.8]];
// the family lawn: grass all over, also where feet have worn it
const LAWN = [[5469.7, 2430.5], [5492.2, 2370.1], [5480.3, 2359.6], [5466.3, 2353], [5445.7, 2338.1], [5400.7, 2332.8], [5395.4, 2340.6], [5392.6, 2355.5], [5381.7, 2366.1], [5387.6, 2389.8], [5398.5, 2408.1], [5412.9, 2429.9]];
// resting places with benches and racks by the lake: nothing sown there
const REST = [[5274, 2509, 21], [5305, 2463, 25]];
// sports grounds by the way to the station, OSM outlines (ways 871884985 to 871884991): [level, outline]. The levels are ESTIMATES close to the old ground; 0: ground stays as it is
const PITCH = [[12.6, [[5445.9, 2181.9], [5436.5, 2210.8], [5514.5, 2236], [5523.9, 2207]]], [12.4, [[5435.4, 2214.2], [5427, 2238.8], [5486.4, 2258.9], [5494.8, 2234.2]]], [11.4, [[5526.8, 2208.7], [5509.9, 2259.8], [5539.4, 2269.5], [5556.3, 2218.4]]],
  [10.8, [[5589.3, 2241.9], [5561.6, 2232.2], [5555.4, 2250], [5583.1, 2259.7]]], [11, [[5555, 2261.4], [5544.3, 2293.3], [5568.2, 2301.2], [5578.9, 2269.3]]], [16.2, [[5653.8, 2356.1], [5641.7, 2391.9], [5700.7, 2411.6], [5712.7, 2375.8]]], [0, [[5440.1, 2179.5], [5419.4, 2173], [5403.7, 2222.5], [5424.3, 2229.1]]],
  [16.8, [[5407.8, 2748.5], [5448.4, 2767.9], [5426.4, 2813.9], [5385.8, 2794.5]]]]; // the last: insect house, butterfly garden and the walk of bricks before them, level in the photographs
// the ground it stands on, or the nearest one within so many metres
const onPitch = (x, z, more) => PITCH.map(p => [inRing(p[1], x, z) ? 0 : edge(p[1], x, z), p]).filter(q => q[0] < more).sort((a, b) => a[0] - b[0])[0]?.[1];
// ground that is laid anew: the lawn with its surroundings up to the fountain square, and the yard of the tanks
const RELAY = [[[5425, 2312], [5452, 2312], [5452, 2262], [5605, 2262], [5605, 2440], [5636, 2440], [5636, 2536], [5575, 2536], [5535, 2495], [5425, 2455]], [[5165, 2555], [5272, 2555], [5272, 2645], [5165, 2645]], [[5446, 2178], [5528, 2203], [5602, 2228], [5584, 2312], [5500, 2292], [5418, 2264], [5432, 2212]], [[5622, 2400], [5640, 2336], [5732, 2366], [5716, 2434], [5660, 2424]], [[5384.8, 2713.1], [5470.5, 2754.1], [5429.1, 2840.7], [5343.4, 2799.7]]];
// The family lawn is walled in by trees (photographs parks.seoul.go.kr, mediahub.seoul.go.kr 2019350): what the satellite sees as trees within BELT metres of it is closed wood. TENT: its stage
const BELT = 60, TENT = [5368, 2339.7, 21];
const WOOD = .85, OPEN = .66, GRASS = .45, KEEP = new Set([3, 4, 6, 14, 33]);
const inRing = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const edge = (P, x, z) => { let d = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], u = P[i][0] - a, v = P[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(a + u * t - x, b + v * t - z)); } return d; };
const rings = json('data/seoul-park-boundaries.json').parks.find(p => p.id === 'seoul-forest').rings.map(r => r.map(([la, lo]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz]));
// 12 m in from the outline: the verge belongs to the roads round it (Gangbyeonbuk-ro and the river side have their own steps)
const inPark = (x, z) => rings.some(r => inRing(r, x, z) && edge(r, x, z) > 12);
// the metasequoia walk south of the pond: its rows are placed one by one (public/nature/seoulsup.js), so nothing is sown among them
const onWalk = (x, z) => { const c = Math.cos(POND.yaw), s = Math.sin(POND.yaw), u = (x - POND.x) * c - (z - POND.z) * s, v = (x - POND.x) * s + (z - POND.z) * c; return Math.abs(u) < POND.a + 3 && v >= POND.b && v < 20; };
const onPond = (x, z) => { const c = Math.cos(POND.yaw), s = Math.sin(POND.yaw), u = (x - POND.x) * c - (z - POND.z) * s, v = (x - POND.x) * s + (z - POND.z) * c; return Math.abs(u) < POND.a && Math.abs(v) < POND.b; };
const at = (rows, x, z) => rows[Math.round((z - SAT.z0) / SAT.cell)]?.charCodeAt(Math.round((x - SAT.x0) / SAT.cell));
const ndvi = (x, z) => (at(SAT.ndvi, x, z) - 35) / 60, tree = (x, z) => at(SAT.tree, x, z) === 49;

const tiles = ['4_1', '4_2', '4_3', '5_1', '5_2', '5_3'].map(k => { const f = path.join(PUB, `chunks/height_${k}.bin`), raw = fs.readFileSync(f), [tx, tz] = k.split('_').map(Number); return { k, tx, tz, f, raw, d: decodeTerrainTile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)) }; });
// one grid over the park. A point lies in several tiles (halo): they are written alike
const H = new Map(), C = new Map(), key = (x, z) => x + ',' + z;
for (const { d } of tiles) for (let q = 0; q < d.n * d.n; q++) { const k = key(d.x0 + q % d.n * d.cell, d.z0 + Math.floor(q / d.n) * d.cell); if (!H.has(k)) { H.set(k, d.heights[q]); C.set(k, d.cover[q]); } }
const pts = [...H.keys()].map(k => k.split(',').map(Number)).filter(([x, z]) => x >= 4650 && x <= 5840 && z >= 1690 && z <= 3160);

// The pond and the fountain square lie level (their heights are ESTIMATES between the ground on either side); the rest of the ground passes smoothly between them.
const plate = (x, z) => { const p = onPitch(x, z, 10); if (p?.[0]) return p[0]; const c = Math.cos(POND.yaw), s = Math.sin(POND.yaw), u = (x - POND.x) * c - (z - POND.z) * s, v = (x - POND.x) * s + (z - POND.z) * c; if (Math.abs(u) < POND.a + 9 && Math.abs(v) < POND.b + 11) return 13.2; return inRing(SQUARE, x, z) || edge(SQUARE, x, z) < 10 ? 13.6 : 0; };
for (const [x, z] of pts) { const y = RELAY.some(P => inRing(P, x, z)) && plate(x, z); if (y) H.set(key(x, z), y); if (onPond(x, z) || y === 13.2 && C.get(key(x, z)) === 3) C.set(key(x, z), 2); }
// the hollow of the open air stage: the stage and its court are the lowest place, the seats before it climb westward and the ground behind and beside it is higher too
// (guide map of the park: 분지 형태; photographs mediahub.seoul.go.kr 2007590). Its depth and the pitch of the bank are ESTIMATES
const BOWL = { x: 5565.8, z: 2532.5, yaw: -.333, y: 12.6 };
const bowl = (x, z) => { const c = Math.cos(BOWL.yaw), s = Math.sin(BOWL.yaw), u = (x - BOWL.x) * c - (z - BOWL.z) * s, v = (x - BOWL.x) * s + (z - BOWL.z) * c, a = Math.max(0, -12 - u, u - 13), b = Math.max(0, Math.abs(v) - 14); return BOWL.y + .14 * Math.hypot(a, b); };
const sink = () => { for (const [x, z] of pts) if (Math.hypot(x - BOWL.x, z - BOWL.z) < 45) { const k = key(x, z), y = Math.round(bowl(x, z) * 10) / 10; if (H.get(k) > y) H.set(k, y); } };
sink();
const FT = tiles.find(t => t.k === '5_2').d, FINE = survey(FT), EDGE = new Map([...FINE.edge].map(([k, o]) => [k, FINE.b.readInt16LE(o) / 100]));
{ // all grounds at once: two of them touch
  const free = pts.filter(([x, z]) => RELAY.some(P => inRing(P, x, z)) && !plate(x, z)), Q = new Map(free.map(p => [key(...p), 14]));
  const get = (x, z) => Q.get(key(x, z)) ?? (EDGE.has(key(x, z)) && inRing(RELAY[4], x, z) === false ? EDGE.get(key(x, z)) : H.get(key(x, z)));
  for (let i = 0; i < 6000; i++) { let most = 0; for (const [x, z] of free) { const k = key(x, z), was = Q.get(k), y = was + 1.8 * ((get(x - 10, z) + get(x + 10, z) + get(x, z - 10) + get(x, z + 10)) / 4 - was); Q.set(k, y); most = Math.max(most, Math.abs(y - was)); } if (most < 1e-5) break; }
  for (const [k, y] of Q) H.set(k, Math.round(y * 10) / 10);
}
sink();
{ // the same ground on the survey: level on the plate, along its outer edge as the 10 m ground, smooth between that and what was measured
  const P = RELAY[4], Y = FINE.y, free = [], num = k => k.split(',').map(Number), has = (x, z) => Y.has(x + ',' + z), before = new Map(Y);
  for (const k of Y.keys()) { const [x, z] = num(k); if (!inRing(P, x, z) && edge(P, x, z) > 10) continue; const rim = [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => !has(x + a, z + b));
    if (rim) { const i = Math.floor(x / 10) * 10, j = Math.floor(z / 10) * 10, f = (x - i) / 10 + (z - j) / 10; if (!inRing(P, i, j) && !inRing(P, x === i ? i : i + 10, z === j ? j : j + 10)) continue; const g = (a, b) => inRing(P, a, b) ? H.get(key(a, b)) : EDGE.get(key(a, b)) ?? H.get(key(a, b)); Y.set(k, f ? g(i, j) * (1 - f) + g(x === i ? i : i + 10, z === j ? j : j + 10) * f : g(i, j)); }
    else if (inRing(P, x, z)) { const y = plate(x, z); if (y) Y.set(k, y); else free.push([k, `${x - 1},${z}`, `${x + 1},${z}`, `${x},${z - 1}`, `${x},${z + 1}`]); } }
  for (const [k] of free) Y.set(k, 16.8); // the same start every time, so that the result does not depend on the run before
  for (let i = 0; i < 6000; i++) { let most = 0; for (const [k, a, b, c, d] of free) { const was = Y.get(k), y = was + 1.9 * ((Y.get(a) + Y.get(b) + Y.get(c) + Y.get(d)) / 4 - was); Y.set(k, y); most = Math.max(most, Math.abs(y - was)); } if (most < 1e-6) break; }
  let n = 0; for (const [k, y] of Y) if (Math.round(y * 100) !== Math.round(before.get(k) * 100)) n++; else Y.set(k, before.get(k));
  for (const [k, o] of FINE.edge) { const [x, z] = num(k), y = Math.round((inRing(P, x, z) ? H : EDGE).get(k) * 100); if (y !== Math.round(EDGE.get(k) * 100)) { FINE.b.writeInt16LE(y, o); n++; } }
  if (n) { FT.detailBytes = FINE.write(); FT.surveyed = n; }
}
const count = {};
for (const [x, z] of pts) {
  const k = key(x, z), was = C.get(k); let c = was;
  if (TANKS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 6)) c = 0;
  else if (inRing(RELAY[4], x, z) && was === 6) c = 32; // lone spots of stone in the grass round the insect house
  else if (!inPark(x, z) || KEEP.has(was) || was > 15 && was < 32) continue;
  else if (inRing(SQUARE, x, z) || edge(SQUARE, x, z) < 4 || onPond(x, z)) c = 6;
  else if (inRing(LAWN, x, z) || onPitch(x, z, 8) || onWalk(x, z) || Math.hypot(x - TENT[0], z - TENT[1]) < TENT[2] || REST.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) c = 32;
  else { const v = ndvi(x, z); if (tree(x, z) && v >= (edge(LAWN, x, z) < BELT ? .6 : was === 1 ? OPEN : WOOD)) c = 1; else if (v >= OPEN && tree(x, z)) c = 2; else if (v >= GRASS) c = 32; else if (was) c = v < .3 ? 0 : 32; }
  if (c !== was) { C.set(k, c); const n = was + '>' + c; count[n] = (count[n] || 0) + 1; }
}
let dirty = 0;
for (const { k, tx, tz, f, raw, d } of tiles) {
  const heights = d.heights.slice(), cover = d.cover.slice(); let n = d.surveyed || 0;
  for (let q = 0; q < d.n * d.n; q++) { const p = key(d.x0 + q % d.n * d.cell, d.z0 + Math.floor(q / d.n) * d.cell); if (Math.abs(heights[q] - H.get(p)) > .04) { heights[q] = H.get(p); n++; } if (cover[q] !== C.get(p)) { cover[q] = C.get(p); n++; } }
  const next = Buffer.from(encodeTerrainTile({ ...d, tx, tz, heights, cover })); if (!n || next.equals(raw)) continue;
  dirty++; console.log(`[fit-seoul-forest] height_${k}: ${n} values`); if (!CHECK) fs.writeFileSync(f, next);
}
const SIXTH = [5426.2, 2202.3];
// the few baked props on relaid ground stand on it again (rows [slot, x, y, z, ...]; the sign and the drinking fountain keep their own offset of 0)
const ground = (x, z) => { const f = FINE.y.get(Math.round(x) + ',' + Math.round(z)); if (f != null) return f; const i = Math.floor(x / 10) * 10, j = Math.floor(z / 10) * 10, u = (x - i) / 10, v = (z - j) / 10, h = (a, b) => H.get(key(a, b)); return u + v <= 1 ? h(i, j) + (h(i + 10, j) - h(i, j)) * u + (h(i, j + 10) - h(i, j)) * v : h(i + 10, j + 10) + (h(i, j + 10) - h(i + 10, j + 10)) * (1 - u) + (h(i + 10, j) - h(i + 10, j + 10)) * (1 - v); };
for (const name of ['bake.json', 'bake_5_2.json']) {
  const f = path.join(PUB, 'chunks', name), was = fs.readFileSync(f, 'utf8'); let n = 0;
  const next = was.replace(/\[(\d+),(5[45]\d\d(?:\.\d+)?),(-?[\d.]+),(2[1-8]\d\d(?:\.\d+)?)/g, (m, slot, x, y, z) => { if (!RELAY.some(P => inRing(P, +x, +z)) && Math.hypot(x - BOWL.x, z - BOWL.z) > 45) return m; const to = Math.round(ground(+x, +z) * 10) / 10; if (Math.abs(to - y) < .05) return m; n++; return `[${slot},${x},${to},${z}`; });
  if (n) { dirty++; console.log(`[fit-seoul-forest] ${name}: ${n} props`); if (!CHECK) fs.writeFileSync(f, next); }
  // Badminton slabs (slot 158): the ground north of the basketball court is for jokgu, drawn by public/nature/seoulsup.js; the one at the west end has six courts, not five
  // (seoulforest.or.kr/info/facility). The sixth fills the gap in the two rows. Each lies as high as the highest ground under it.
  const all = JSON.parse(next), rest = all.filter(r => !(r[0] === 158 && inRing(PITCH[3][1], r[1], r[3]))), c = Math.cos(1.26), t = Math.sin(1.26), west = r => r[0] === 158 && inRing(PITCH[6][1], r[1], r[3]);
  if (!rest.some(r => west(r) && Math.hypot(r[1] - SIXTH[0], r[3] - SIXTH[1]) < 1)) rest.splice(rest.findIndex(west), 0, [158, SIXTH[0], 0, SIXTH[1], 1.26, 1.08]);
  for (const [i, r] of rest.entries()) if (west(r)) { let y = 0; for (let u = -8; u <= 8; u += 4) for (let v = -4.5; v <= 4.5; v += 2.25) y = Math.max(y, ground(r[1] + c * u + t * v, r[3] - t * u + c * v)); rest[i] = [158, r[1], Math.ceil(y * 10) / 10, r[3], ...r.slice(4)]; }
  if (JSON.stringify(rest) !== JSON.stringify(all)) { dirty++; console.log(`[fit-seoul-forest] ${name}: badminton courts`); if (!CHECK) fs.writeFileSync(f, JSON.stringify(rest) + (was.endsWith('\n') ? '\n' : '')); }
}
console.log('[fit-seoul-forest]', dirty ? JSON.stringify(count) : 'nothing to change'); if (CHECK && dirty) process.exit(1);
