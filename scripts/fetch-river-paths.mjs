#!/usr/bin/env node
/**
 * fetch-river-paths.mjs: cycle paths and footpaths beside the rivers and streams of Seoul, from OpenStreetMap (ODbL) as served by OpenFreeMap (zoom 14).
 *
 * Output: data/roads/river-paths.json { source, release, ways: [[kind, x, z, dx, dz, ...]] } in 0.1 m of the game's metres, kind 1 cycle path, 0 footpath.
 *   Kept: lines of class path without bridges, tunnels, steps and platforms, within NEAR metres of a water body longer than 900 m on the terrain tiles.
 *   Read by scripts/add-river-paths.mjs.
 * Usage: node scripts/fetch-river-paths.mjs [folder that keeps the tiles]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeMVT } from '../src/korea-stream.js';
import { riverGrid } from './lib/river-water.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'data/roads/river-paths.json'), KEEP = process.argv[2];
const NEAR = 80, Z = 14, N = 2 ** Z, { floor, PI, tan, cos, log, atan, exp, round } = Math;
const { origin: O } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), water = riverGrid(ROOT);
const tx = lon => (lon + 180) / 360 * N, ty = lat => { const r = lat * PI / 180; return (1 - log(tan(r) + 1 / cos(r)) / PI) / 2 * N; };
const lonOf = x => x / N * 360 - 180, latOf = y => { const n = PI - 2 * PI * y / N; return 180 / PI * atan((exp(n) - exp(-n)) / 2); };
const X0 = floor(tx(126.76)), X1 = floor(tx(127.19)), Y0 = floor(ty(37.7)), Y1 = floor(ty(37.43));

const template = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0], jobs = [], got = new Map();
for (let x = X0; x <= X1; x++) for (let y = Y0; y <= Y1; y++) jobs.push([x, y]);
if (KEEP) fs.mkdirSync(KEEP, { recursive: true });
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let j; j = jobs.shift();) {
    const [x, y] = j, file = KEEP && path.join(KEEP, `${x}_${y}.pbf`); let b = file && fs.existsSync(file) ? fs.readFileSync(file) : null;
    for (let t = 0; !b && t < 4; t++) { const r = await fetch(template.replace('{z}', Z).replace('{x}', x).replace('{y}', y)).catch(() => null); if (r?.ok) b = Buffer.from(await r.arrayBuffer()); }
    if (!b) throw new Error(`no map tile ${x},${y}`);
    if (file) fs.writeFileSync(file, b); got.set(x + ',' + y, b);
  }
}));
// part of a line inside the tile: tiles overlap by a margin
const clip = (P, E) => {
  const out = []; let run = null;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const [ax, ay, bx, by] = [P[i], P[i + 1], P[i + 2], P[i + 3]], dx = bx - ax, dy = by - ay; let a = 0, b = 1;
    for (const [p, q] of [[-dx, ax], [dx, E - ax], [-dy, ay], [dy, E - ay]]) if (p) { const t = q / p; if (p < 0) a = Math.max(a, t); else b = Math.min(b, t); } else if (q < 0) b = -1;
    if (a >= b) { run = null; continue; }
    if (!run || a > 0) out.push(run = [ax + dx * a, ay + dy * a]);
    run.push(ax + dx * b, ay + dy * b); if (b < 1) run = null;
  }
  return out;
};
const ways = [];
for (const [key, b] of [...got].sort(([a], [c]) => a < c ? -1 : 1)) {
  const [x, y] = key.split(',').map(Number), layer = decodeMVT(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))('transportation') || [];
  for (const { type, props: p, rings, extent } of layer) {
    if (type !== 2 || p.class !== 'path' || p.brunnel || /steps|platform|corridor/.test(p.subclass)) continue;
    for (const ring of rings) for (const part of clip(ring, extent)) {
      const w = part.map((v, i) => i % 2 ? round(-(latOf(y + v / extent) - O.lat) * O.kz * 10) : round((lonOf(x + v / extent) - O.lon) * O.kx * 10));
      let near = false; for (let i = 0; i < w.length && !near; i += 2) near = water.distance(w[i] / 10, w[i + 1] / 10) <= NEAR;
      if (near) ways.push([p.subclass === 'cycleway' ? 1 : 0, w[0], w[1], ...w.slice(2).map((v, i) => v - w[i])]);
    }
  }
}
fs.writeFileSync(OUT, `{"source":"OpenStreetMap contributors (ODbL), paths near rivers from the OpenFreeMap vector tiles","release":"${template.match(/planet\/([^/]+)/)?.[1]}","ways":[\n${ways.map(w => JSON.stringify(w)).join(',\n')}\n]}\n`);
console.log(`${ways.length} ways, ${ways.filter(w => w[0]).length} of them cycle paths, ${fs.statSync(OUT).size} bytes`);
