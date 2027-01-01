#!/usr/bin/env node
/**
 * paint-school-yards-seoul.mjs, bare soil of school yards that no map draws, in Seoul's terrain tiles (cover bytes only, runtime JS 0 B).
 *   About a third of the schools have a yard in the satellite picture but none on the map, so they stood on block paving.
 *   --find <land.json> works the yards out and writes data/seoul-school-yards.json. The input is the list of school areas
 *     [[name, [lon, lat, lon, lat, ...]], ...] from Overture Maps base/land_use, class school (OSM, ODbL).
 *     A school counts when no yard of manifest.playgrounds and no soil lies in it yet. Its yard is the largest joined field of 10 m points,
 *     12 at least, that the Sentinel-2 ground classes (public/korea/sg_*.bin) read as soil, 6 m clear of walls, 4 m of roads and 20 m of other soil.
 *     Points that read as something else are taken in when five of their eight neighbours are soil.
 *   Without --find it paints those points with cover 4. Woods, water, squares and car parks keep their cover. Idempotent.
 * Usage: node scripts/paint-school-yards-seoul.mjs [--check | --find land.json], afterwards node scripts/build-playgrounds.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), DATA = path.join(ROOT, 'data/seoul-school-yards.json');
const man = JSON.parse(fs.readFileSync(path.join(PUB, 'chunks/manifest.json'), 'utf8')), { template, tiles } = man.terrain;
const tileFile = (tx, tz) => path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz));
const SOFT = new Set([0, 2, 5, 15]);

const at = process.argv.indexOf('--find');
if (at > 0) find(JSON.parse(fs.readFileSync(process.argv[at + 1], 'utf8')));

const CHECK = process.argv.includes('--check'), want = new Set();
const { yards } = JSON.parse(fs.readFileSync(DATA, 'utf8'));
for (const rows of yards) for (const [z, x, n] of rows) for (let i = 0; i < n; i++) want.add(x + i + ',' + z);
let changed = 0, points = 0;
for (const key of tiles) {
  const [tx, tz] = key.split(',').map(Number), file = tileFile(tx, tz), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), first = 16 + n * n * 2;
  let dirty = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = first + j * n + i;
    if (!SOFT.has(b[q]) || !want.has((tx * 1000 + (i - halo) * step) / 10 + ',' + (tz * 1000 + (j - halo) * step) / 10)) continue;
    b[q] = 4; dirty = true; points++;
  }
  if (dirty) { changed++; if (!CHECK) fs.writeFileSync(file, b); }
}
console.log(`[paint-school-yards-seoul] ${yards.length} yards, ${changed} tiles, ${points} points` + (CHECK ? ' (check)' : ''));
if (CHECK && changed) process.exit(1);

function find(land) {
  const view = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const memo = make => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, make(k)); return m.get(k); }; };
  const box = p => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; };
  const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  const close = (x, z, p, m, ring) => {
    for (let i = ring ? 0 : 2, j = ring ? p.length - 2 : 0; i < p.length; j = i, i += 2) {
      const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = dx * dx + dz * dz, u = l ? Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l)) : 0;
      if (Math.hypot(x - p[i] - u * dx, z - p[i + 1] - u * dz) < m) return true;
    }
    return false;
  };
  const tile = memo(k => { const f = tileFile(...k.split(',')); return fs.existsSync(f) ? decodeTerrainTile(view(f)) : null; });
  const cover = (x, z) => { const t = tile(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / 10) * t.n + Math.round((x - t.x0) / 10)] : -1; };
  const sky = memo(k => { const f = path.join(PUB, `korea/sg_${k}.bin`); return fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null; });
  const seen = (x, z) => { const a = Math.floor(x / 16000), b = Math.floor(z / 16000); return sky(a + '_' + b)?.[8 + (z - b * 16000) / 10 * 1600 + (x - a * 16000) / 10] ?? 0; };
  const chunk = memo(k => man.chunks[k] ? decodeChunk(view(path.join(PUB, 'chunks', man.chunks[k].file))) : null);
  const { origin: O, chunkSize: C } = man, known = Object.values(man.playgrounds).flat(), found = [];
  for (const [, ring] of land) {
    const p = ring.map((v, i) => i % 2 ? (O.lat - v) * O.kz : (v - O.lon) * O.kx), [x0, z0, x1, z1] = box(p);
    if (known.some(r => inside(r[0], r[1], p))) continue;
    const solid = [];
    for (let i = Math.floor(x0 / C) - 1; i <= Math.floor(x1 / C) + 1; i++) for (let j = Math.floor(z0 / C) - 1; j <= Math.floor(z1 / C) + 1; j++) {
      const c = chunk(i + ',' + j), add = (q, m, r) => { const b = box(q); if (b[0] < x1 + m && b[2] > x0 - m && b[1] < z1 + m && b[3] > z0 - m) solid.push([q, m, r]); };
      for (const b of c?.buildings || []) add(b.pts, 6, true);
      for (const r of c?.roads || []) add(r.pts, r.w / 2 + 4, false);
    }
    // Two points clear of soil that is there already, else the new yard would join it and move the goals of the old one
    const beside = (x, z) => { for (let a = -20; a <= 20; a += 10) for (let b = -20; b <= 20; b += 10) if (cover(x + a, z + b) === 4) return true; return false; };
    const open = new Map();
    let had = 0;
    for (let x = Math.ceil(x0 / 10) * 10; x <= x1; x += 10) for (let z = Math.ceil(z0 / 10) * 10; z <= z1; z += 10) {
      if (!inside(x, z, p)) continue;
      const c = cover(x, z);
      if (c === 4) had++;
      if (SOFT.has(c) && !beside(x, z) && !solid.some(([q, m, r]) => r && inside(x, z, q) || close(x, z, q, m, r))) open.set(x / 10 + ',' + z / 10, [x, z]);
    }
    if (had >= 8) continue;
    const soil = new Set();
    for (const [k, [x, z]] of open) {
      let near = 0;
      for (let a = -10; a <= 10; a += 10) for (let b = -10; b <= 10; b += 10) if ((a || b) && seen(x + a, z + b) === 1) near++;
      if (seen(x, z) === 1 || near >= 5) soil.add(k);
    }
    let best = [];
    while (soil.size) {
      const first = soil.values().next().value, field = [first]; soil.delete(first);
      for (const k of field) { const [x, z] = k.split(',').map(Number); for (const n of [`${x + 1},${z}`, `${x - 1},${z}`, `${x},${z + 1}`, `${x},${z - 1}`]) if (soil.delete(n)) field.push(n); }
      if (field.length > best.length) best = field;
    }
    if (best.length < 12) continue;
    const rows = [];
    for (const [z, x] of best.map(k => k.split(',').map(Number).reverse()).sort((a, b) => a[0] - b[0] || a[1] - b[1])) { const r = rows.at(-1); if (r && r[0] === z && r[1] + r[2] === x) r[2]++; else rows.push([z, x, 1]); }
    found.push(rows);
  }
  found.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
  fs.writeFileSync(DATA, JSON.stringify({
    source: 'School areas: Overture Maps base/land_use (OpenStreetMap contributors, ODbL). Soil: ground classes from modified Copernicus Sentinel-2 data.',
    rows: 'one list per yard, runs of 10 m points [z / 10, x / 10, length]', estimated: true, yards: found,
  }).replace(/(\[\[\[|\]\],)/g, m => m === ']],' ? ']],\n' : m) + '\n');
}
