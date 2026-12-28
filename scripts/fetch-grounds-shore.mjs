#!/usr/bin/env node
// Ground and water of the running game under and beside the mapped piers, breakwaters and marinas -> data/grounds/shore.json.gz, so that their bake can tell a mole that the
//   game draws as land from one that stands in open water without the network. The terrain is built by the code of the game itself (scripts/lib/render-terrain.mjs:
//   coast and water of OpenStreetMap through OpenFreeMap, heights of the Terrarium tiles, ESA WorldCover), on its own grid of 10 m.
//   { source, step, tiles: { 'tx_tz' of 1 km: { at: [gap, count, ...] runs of cells, h: heights in decimetres as differences, c: [cover, count, ...] } } }
//   cell = j * 100 + i, its corner at x = tx * 1000 + i * 10, z = tz * 1000 + j * 10. Reader: scripts/lib/grounds/shore/water.mjs
// Run: node --max-old-space-size=2500 scripts/fetch-grounds-shore.mjs     needs the network; the tiles it has read stay in raw/
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readGrounds } from './lib/grounds/source.mjs';
import { renderTerrain } from './lib/render-terrain.mjs';

const STEP = 10;
const SIDE = 100;    // cells of a tile
const BESIDE = 40;   // metres round a line or an edge of an outline
const EVERY = 5;     // metres between two looks along it

const tiles = new Map();
function need(x, z) {
  const [i, j] = [Math.round(x / STEP), Math.round(z / STEP)];
  const [tx, tz] = [Math.floor(i / SIDE), Math.floor(j / SIDE)];
  const k = tx + '_' + tz;
  if (!tiles.has(k)) tiles.set(k, new Set());
  tiles.get(k).add((j - tz * SIDE) * SIDE + i - tx * SIDE);
}
for (const { tags, points } of [...readGrounds('piers').items, ...readGrounds('marinas').items]) {
  const line = tags.shape ? [...points, points[0]] : points;
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i], line[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / EVERY));
    for (let k = 0; k <= n; k++) {
      const [x, z] = [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
      for (let u = -BESIDE; u <= BESIDE; u += STEP) for (let v = -BESIDE; v <= BESIDE; v += STEP) if (Math.hypot(u, v) <= BESIDE) need(x + u, z + v);
    }
  }
}

const terrain = await renderTerrain();
const out = {};
let cells = 0;
let done = 0;
for (const k of [...tiles.keys()].sort()) {
  const [tx, tz] = k.split('_').map(Number);
  const list = [...tiles.get(k)].sort((a, b) => a - b);
  const t = await terrain.fullTile(tx, tz);
  // a tile begins 20 m before its corner
  const own = q => (Math.floor(q / SIDE) + 2) * t.n + q % SIDE + 2;
  const [at, h, c] = [[], [], []];
  let [end, last] = [0, 0];
  for (const q of list) {
    if (at.length && q === end) at[at.length - 1]++;
    else at.push(q - end, 1);
    end = q + 1;
    const high = Math.round(t.heights[own(q)] * 10);
    h.push(high - last);
    last = high;
    const cover = t.cover[own(q)];
    if (c.length && c.at(-2) === cover) c[c.length - 1]++;
    else c.push(cover, 1);
  }
  out[k] = { at, h, c };
  cells += list.length;
  if (++done % 50 === 0) console.log(done, 'of', tiles.size);
}
const source = 'Terrain of the game: OpenStreetMap contributors (ODbL 1.0) through OpenFreeMap, Terrain Tiles on AWS Open Data (Mapzen; SRTM and others), ESA WorldCover 2021 (CC BY 4.0)';
const bytes = gzipSync(JSON.stringify({ source, step: STEP, tiles: out }), { level: 9, mtime: 0 });
writeFileSync(new URL('../data/grounds/shore.json.gz', import.meta.url), bytes);
console.log(done, 'tiles,', cells, 'cells,', bytes.length, 'bytes');
process.exit(0);
