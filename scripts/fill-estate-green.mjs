#!/usr/bin/env node
// Tops up the planted ground of the new estates (data/new-estate-walls.json) in public/data/seoul-estate-green.bin and
// data/regional-estate-lawn.bin. scripts/build-estate-green.py read them from one satellite picture of October 2026, when the young
// trees of an estate finished a year or two before were still thin, so they came out at 6 to 20 % green.
//   How much: 28 % of the lot, 추정 (estimated). Published shares of new estates: 23 % (Daemyung Xi Grand City, dt.co.kr 11604360),
//   31 % and 37 % (two estates in Busan, hankyung.com 202512179076i). Estates that already have 28 % stay as measured.
//   A row of the list may ask for another share (green), where pictures show how much is planted.
//   Where: 추정. Points of the 10 m grid beside ground that is green already come first, off buildings, ways and porches.
//   New ground is lawn (data/regional-estate-lawn.bin). About an eighth of it also gets beds and trees (seoul-estate-green.bin): each
//   planted yard tree costs about 1,000 triangles in the picture and in the shadow map, so all of it came to 100,000 more in one view.
//   Outside Seoul it stays lawn only.
//   node scripts/fill-estate-green.mjs [--check] [--list]
// Afterwards: node scripts/paint-estate-green.mjs && node scripts/build-playgrounds.mjs --dir public/chunks
import { onPlot } from '../public/lib/imun-range.js';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-format.js';
import { TILE } from '../public/props-ext/park-planting.js';
import { doorSpots } from '../public/props-ext/estate-gates.js';

const at = path => new URL('../' + path, import.meta.url), read = path => readFileSync(at(path)), json = path => JSON.parse(read(path));
const LISTS = ['public/data/seoul-estate-green.bin', 'data/regional-estate-lawn.bin'], TARGET = .28, PLANTED = .12, SIDE = 25, STEP = 10;
const { hypot, max, min, floor, round, ceil, atan2, PI } = Math;
const { chunks, terrain } = json('public/chunks/manifest.json'), regional = json('scripts/lib/regional-new-estates.json').add, { estates } = json('data/new-estate-walls.json');
const show = process.argv.includes('--list');

const lists = LISTS.map(path => {
  const b = read(path), out = new Map();
  for (let t = b.readUInt16LE(0), o = 2; t--; o += 84) out.set(b.readInt16LE(o) + ',' + b.readInt16LE(o + 2), { yaw: b[o + 4], bits: Buffer.from(b.subarray(o + 5, o + 84)) });
  return out;
});
// A point belongs to the tile north west of it, so the south and east edges stay with their own tile
const spot = (i, j) => { const a = floor(i / SIDE), b = floor(j / SIDE), k = (j - b * SIDE) * SIDE + i - a * SIDE; return [a + ',' + b, k >> 3, 1 << (k & 7)]; };
const isGreen = (list, i, j) => { const [key, byte, bit] = spot(i, j); return !!(list.get(key)?.bits[byte] & bit); };

const inside = (x, z, P) => {
  let hit = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
    if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) hit = !hit;
  return hit;
};
const toLine = (x, z, P, closed) => {
  let d = Infinity;
  for (let i = 0; i < P.length - (closed ? 0 : 2); i += 2) {
    const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], t = max(0, min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    d = min(d, hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z));
  }
  return d;
};
const tiles = new Map();
const tile = key => {
  if (!tiles.has(key)) {
    const c = chunks[key] ? decodeChunk(read('public/chunks/' + chunks[key].file)) : { roads: [], buildings: [] };
    tiles.set(key, { roads: c.roads, buildings: [...c.buildings.map(b => b.pts), ...(regional[key] || []).map(b => b[3])] });
  }
  return tiles.get(key);
};
const around = (x, z, r, what) => {
  const out = new Set(), t = v => floor(v / CHUNK_SIZE);
  for (let tx = t(x - r); tx <= t(x + r); tx++) for (let tz = t(z - r); tz <= t(z + r); tz++) for (const it of tile(tx + ',' + tz)[what]) out.add(it);
  return [...out];
};
const grounds = new Map();
function coverAt(x, z) {
  const a = floor(x / 1000), b = floor(z / 1000), key = a + ',' + b;
  if (!grounds.has(key)) { const path = 'public/' + terrain.template.replace('{tx}', a).replace('{tz}', b); grounds.set(key, existsSync(at(path)) ? read(path) : null); }
  const g = grounds.get(key); if (!g) return -1;
  const cell = g.readUInt16LE(10), n = g.readUInt16LE(12), halo = g.readUInt16LE(14);
  return g[16 + n * n * 2 + (round((z - b * 1000) / cell) + halo) * n + round((x - a * 1000) / cell) + halo];
}
const noise = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s); };

let added = 0;
for (const e of estates) {
  if (e.site) continue; // bare earth while it is being built
  const points = [];
  for (const P of e.areas) {
    const X = P.filter((_, i) => i % 2 === 0), Z = P.filter((_, i) => i % 2);
    for (let i = ceil(min(...X) / STEP); i * STEP <= max(...X); i++) for (let j = ceil(min(...Z) / STEP); j * STEP <= max(...Z); j++) if (inside(i * STEP, j * STEP, P)) points.push({ i, j, x: i * STEP, z: j * STEP });
  }
  if (!points.length || points.filter(p => onPlot(p.x, p.z, p.x, p.z)).length > points.length * .8) continue; // the ground of these has a plan of its own (public/nature/imun-ground.js)
  const seoul = !points.some(p => regional[floor(p.x / CHUNK_SIZE) + ',' + floor(p.z / CHUNK_SIZE)]);
  let have = 0; const open = new Map(), lots = new Set();
  for (const p of points) {
    p.cover = coverAt(p.x, p.z);
    if (lists.some(l => isGreen(l, p.i, p.j)) || p.cover > 0) { p.green = 1; have++; continue; }
    const near = around(p.x, p.z, 12, 'buildings'); for (const b of near) lots.add(b);
    if (p.cover !== 0 || near.some(b => inside(p.x, p.z, b) || toLine(p.x, p.z, b, true) < 3)) continue;
    if (around(p.x, p.z, 25, 'roads').some(r => toLine(p.x, p.z, r.pts) < r.w / 2 + 2)) continue;
    open.set(p.i + ',' + p.j, p);
  }
  // keep the ground in front of the porches open
  for (const b of lots) for (const d of doorSpots(b, () => true)) for (const [k, p] of open) if (hypot(d.x + d.nx * 4 - p.x, d.z + d.nz * 4 - p.z) < 7) open.delete(k);
  const want = round(points.length * (e.green ?? TARGET)) - have, green = new Set(points.filter(p => p.green).map(p => p.i + ',' + p.j)), before = have;
  for (let n = 0; n < want && open.size; n++) {
    let best = null, top = -1;
    for (const [k, p] of open) {
      let s = noise(floor(p.i / 3), floor(p.j / 3)) * 1.5 + noise(p.i, p.j) * .5;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (green.has(p.i + a + ',' + (p.j + b))) s += .6;
      if (s > top) { top = s; best = k; }
    }
    const p = open.get(best); open.delete(best); green.add(best); have++; added++;
    // whole groups of 30 m, or single trees would stand about
    const list = lists[seoul && noise(floor(p.i / 3) + 57, floor(p.j / 3)) < PLANTED ? 0 : 1], [key, byte, bit] = spot(p.i, p.j);
    if (!list.has(key)) {
      // a tile without a list yet: the direction of its longest walls, as in build-estate-green.py
      const sum = new Float64Array(90);
      for (const b of around(p.x, p.z, 150, 'buildings')) for (let i = 0; i < b.length; i += 2) { const j = (i + 2) % b.length, dx = b[j] - b[i], dz = b[j + 1] - b[i + 1]; sum[(floor(atan2(dz, dx) * 180 / PI) + 360) % 90] += hypot(dx, dz); }
      list.set(key, { yaw: round(sum.indexOf(max(...sum)) / 90 * 255), bits: Buffer.alloc(79) });
    }
    list.get(key).bits[byte] |= bit;
  }
  if (show && have > before) console.log(`${e.n}: ${(before / points.length * 100).toFixed(0)} -> ${(have / points.length * 100).toFixed(0)} % of ${points.length} points${have - before < want ? ', no more open ground' : ''}`);
}
console.log(`[fill-estate-green] ${added} points ${process.argv.includes('--check') ? 'missing' : 'added'}`);
if (process.argv.includes('--check')) { if (added) process.exit(1); } else if (added) lists.forEach((list, n) => {
  const rows = [...list], out = Buffer.alloc(2 + rows.length * 84);
  out.writeUInt16LE(rows.length, 0);
  rows.forEach(([key, t], i) => { const o = 2 + i * 84, [a, b] = key.split(',').map(Number); out.writeInt16LE(a, o); out.writeInt16LE(b, o + 2); out[o + 4] = t.yaw; t.bits.copy(out, o + 5); });
  writeFileSync(at(LISTS[n]), out);
});
