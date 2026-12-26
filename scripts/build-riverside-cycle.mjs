#!/usr/bin/env node
// The paved cycle path from Gosanja Bridge to Ttukseom as drawn: public/data/riverside-cycle.json, and its riders, a river of
// public/traffic-ext/bike-paths-seoul.json. The line is the mapped one (data/cheonggye-ttukseom-cycle.json). Where the carriageway of the
// game lies over it, the path moves sideways onto the pavement beside the kerb. It stops at crossings, on Salgoji Bridge (old stone, no
// marking) and at the levee of Gangbyeonbuk-ro, where the passage (뚝섬나들목) is not built yet. Widths and markings are estimates.
// Run after grade-cheonggye-lower.mjs and any change to the roads nearby.
// Usage: node scripts/build-riverside-cycle.mjs [--check]
import fs from 'node:fs';
import { roadTiles } from './lib/road-tiles.mjs';
import { manifest, terrainY } from './lib/seoul-road-worker.mjs';
import { decodeTerrainOverview, decodeChunk } from '../src/chunk-format.js';
import { getWorkerBridges } from '../src/han-geo.js';
import { ChunkCollider } from '../src/streamer.js';
import { lowerLine } from './lib/cheonggye-lower.mjs';

const R = new URL('../public/', import.meta.url), raw = f => Uint8Array.from(fs.readFileSync(new URL(f, R))).buffer;
const OUT = new URL('data/riverside-cycle.json', R), BIKES = new URL('traffic-ext/bike-paths-seoul.json', R), CHECK = process.argv.includes('--check');
const STEP = 4, WIDE = 3, NARROW = 2, SHIFT = 6, BRIDGE = [3096, 3292], END = 7588, MIN = 7;
const line = lowerLine(STEP).filter(p => p[2] <= END), coll = new ChunkCollider(), cars = [], drives = [];
const tile = await roadTiles(manifest, decodeTerrainOverview(raw(manifest.terrain.overview)), getWorkerBridges());
for (const k of new Set(line.flatMap(p => [-20, 20].flatMap(a => [-20, 20].map(b => Math.floor((p[0] + a) / 500) + ',' + Math.floor((p[1] + b) / 500)))))) {
  const [a, b] = k.split(',').map(Number), t = await tile(a, b); if (!t) continue;
  coll.setRoad(k, t.road, t.roadSegs); if (t.coll) coll.setChunk(k, t.coll);
  for (const r of decodeChunk(raw(`chunks/c_${a}_${b}.bin`)).roads) if (r.c <= 5 && !(r.flags & 1)) for (let i = 0; i + 3 < r.pts.length; i += 2) cars.push([r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], r.w / 2]);
}
const toCar = (x, z) => { let best = 99; for (const [a, b, c, d, w] of cars) { if (Math.min(a, c) - 30 > x || Math.max(a, c) + 30 < x || Math.min(b, d) - 30 > z || Math.max(b, d) + 30 < z) continue; const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t) - w); } return best; };
// a deck of a road bridge so low that the path would run into it
const top = (x, z) => { const g = terrainY(x, z), r = coll.roadAt(x, z, g + .7, g); return Math.max(g, r > -1e8 ? r : g); };
const low = (x, z) => { const g = terrainY(x, z), r = coll.roadAt(x, z, g + 2.2, g + 2.2); return r > g + .7; };
const free = (x, z, w) => toCar(x, z) >= w / 2 + .25 && !coll.hits({ x, z }, w / 2 - .1) && !low(x, z);
const N = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
// beside a street the strip is narrow, on the riverside it has its full width
const street = line.map(([x, z]) => toCar(x, z) < 5 ? 1 : 0), wide = line.map((_, i) => { let n = 0, c = 0; for (let k = -6; k <= 6; k++) if (street[i + k] !== undefined) { n++; c += street[i + k]; } return c * 2 < n ? WIDE : NARROW; });
// the cheapest way sideways: near the mapped line, off the tactile guide line 1.6 m from the kerb, and moving over gently
const TRY = Array.from({ length: 2 * SHIFT * 4 + 1 }, (_, k) => k / 4 - SHIFT), GUIDE = 1.6, fit = line.map(() => null), runs = [];
const spots = line.map(([x, z, s], i) => s >= BRIDGE[0] && s <= BRIDGE[1] ? [] : TRY.map((o, k) => { const X = x + N[i][0] * o, Z = z + N[i][1] * o, w = wide[i]; if ((w === WIDE && Math.abs(o) > 1.5) || !free(X, Z, w)) return null; return { k, o, c: Math.abs(o) * .15 + (Math.abs(toCar(X, Z) - GUIDE) < w / 2 + .2 ? 1 : 0) }; }).filter(Boolean));
for (let i = 0; i < line.length;) {
  if (!spots[i].length) { i++; continue; }
  const way = [spots[i].map(q => ({ ...q, t: q.c, from: -1 }))]; let j = i + 1;
  for (; j < line.length && spots[j].length; j++) { const row = []; for (const q of spots[j]) { let t = Infinity, from = -1; way.at(-1).forEach((p, m) => { const d = Math.abs(p.o - q.o); if (d <= 1 && p.t + d * 2 < t) { t = p.t + d * 2; from = m; } }); if (from >= 0) row.push({ ...q, t: t + q.c, from }); } if (!row.length) break; way.push(row); }
  let m = way.at(-1).reduce((b, q, k, a) => q.t < a[b].t ? k : b, 0); for (let r = way.length - 1; r >= 0; r--) { const q = way[r][m]; fit[i + r] = [q.o, wide[i + r]]; m = q.from; }
  runs.push(way.map((_, r) => [i + r, fit[i + r]])); i = j;
}
const kept = runs.filter(r => r.length >= MIN);
for (const r of kept) for (let n = 0; n < 6; n++) for (let k = 1; k + 1 < r.length; k++) { const i = r[k][0], o = (r[k - 1][1][0] + r[k][1][0] * 2 + r[k + 1][1][0]) / 4; if (free(line[i][0] + N[i][0] * o, line[i][1] + N[i][1] * o, r[k][1][1])) r[k][1] = [o, r[k][1][1]]; }

const strips = kept.map(r => {
  const C = r.map(([i, [o]]) => [line[i][0] + N[i][0] * o, line[i][1] + N[i][1] * o]);
  return r.map(([, [, w]], k) => {
    const a = C[Math.max(0, k - 1)], b = C[Math.min(C.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, [x, z] = C[k], at = o => top(x + nx * o, z + nz * o), m = at(0);
    // a side never sinks under the middle of a level ribbon, nor bends away from it
    return [x * 100, z * 100, w * 10, Math.max(at(-w / 2), m - .12) * 100, m * 100, Math.max(at(w / 2), m - .12) * 100].map(Math.round);
  });
});
const flat = strips.map(S => S.flatMap((p, i) => i ? p.map((v, k) => v - S[i - 1][k]) : p));
const len = strips.reduce((t, S) => t + (S.length - 1) * STEP, 0);
const out = JSON.stringify({ v: 1, source: 'data/cheonggye-ttukseom-cycle.json (OpenStreetMap through Overture Maps, ODbL). Width and markings estimated', unit: 'cm, differences along each strip: x, z, width in dm, height of the left side, middle and right side', step: STEP, strips: flat }) + '\n';
// riders: the middle of the strips, each third sample, straight on over a crossing
const bikes = JSON.parse(fs.readFileSync(BIKES, 'utf8')); bikes.rivers = bikes.rivers.filter(r => r.id !== 'cheonggye-ttukseom');
const decks = [];
for (const S of strips) {
  const q = S.filter((_, i) => i % 3 === 0 || i === S.length - 1), p = q.flatMap(p => [p[0] / 100, p[1] / 100].map(v => Math.round(v * 10) / 10)), y = q.map(p => p[4] / 100), last = decks.at(-1);
  if (last && Math.hypot(last.p.at(-2) - p[0], last.p.at(-1) - p[1]) < 60) { last.p.push(...p); last.y.push(...y); } else decks.push({ p, y });
}
bikes.rivers.push({ id: 'cheonggye-ttukseom', name: '청계천, 중랑천', city: '서울', paths: [], decks });
const ride = JSON.stringify(bikes) + '\n';
console.log(`[riverside-cycle] ${strips.length} strips, ${len} of ${END} m, ${strips.flat().filter(p => p[2] < WIDE * 10).length * STEP} m narrowed beside a street, ${out.length} B`);
if (process.env.LIST) for (let i = 1; i < kept.length; i++) console.log('gap', line[kept[i - 1].at(-1)[0]][2], line[kept[i][0][0]][2], line[kept[i][0][0]].slice(0, 2).map(Math.round).join());
if (CHECK) { if (fs.readFileSync(OUT, 'utf8') !== out || fs.readFileSync(BIKES, 'utf8') !== ride) { console.error('Run node scripts/build-riverside-cycle.mjs'); process.exit(1); } }
else { fs.writeFileSync(OUT, out); fs.writeFileSync(BIKES, ride); }
