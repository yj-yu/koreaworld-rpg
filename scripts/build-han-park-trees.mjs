#!/usr/bin/env node
/**
 * build-han-park-trees.mjs: where the trees of the Han River parks (한강공원) stand.
 *
 * Why a data step: the river leaves the far bank in full view from a kilometre away, long before its roads and buildings are loaded, so
 *   the game cannot work the places out by itself there. Close by, public/props-ext/park-planting.js checks each tree against the street
 *   furniture and leaves out the ones that would touch it.
 * Source: the outlines and open places of public/data/han-parks.json (OpenStreetMap), the ways and buildings of the chunks and the terrain
 *   as the game decodes it. The rows, groves, kinds and heights are ESTIMATES from the planter of park-planting.js, not a tree survey.
 * Clearance: 12 m from the waterline and a metre above it, 1.2 m from every way, 3 m from buildings, off pitches, pools and car parks, not under a bridge.
 * Output: public/data/han-park-trees.bin. 'HPTR', u16 tiles; per 250 m tile: i16 i, i16 j, u16 n, then n times
 *   u16 x cm, u16 z cm (from the corner of the tile), i16 y cm, u8 height dm, u8 kind (0 zelkova, 1 pine, 2 ginkgo).
 * Usage: node scripts/build-han-park-trees.mjs [--check]   (rerun after terrain, road or building changes in the parks)
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { bridgeSurfaceAt } from '../src/han-geo.js';
import { dryHanBank } from '../src/streamer.js';
import { local, UP, LOW, FALL } from '../public/nature/mulbit.js';
import { pip } from '../public/props-ext/alley-life.js';
import { edgeD } from '../public/props-ext/small-parks-seoul.js';
import { OUTLINES } from '../public/sights/seoulham-ships.js';
import { PARK_HOUSES } from './lib/park-houses.mjs';
import { planter, wayIndex, TILE } from '../public/props-ext/park-planting.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/han-park-trees.bin');
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const { floor, max, min, round } = Math, O = json('public/chunks/manifest.json').origin;
setHanRiverData(json('public/data/han-river.json'));

const ground = new Map(), chunks = new Map();
const tileAt = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!ground.has(k)) { const f = path.join(CH, `height_${k}.bin`); ground.set(k, fs.existsSync(f) ? dryHanBank(decodeTerrainTile(buf(f), 1)) : null); } return ground.get(k); };
// the two triangles of a terrain cell, split as the game draws them
const heightAt = (x, z) => { const t = tileAt(x, z); if (!t) return NaN; const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * t.n + i, h = t.heights; return a + b <= 1 ? h[q] + (h[q + 1] - h[q]) * a + (h[q + t.n] - h[q]) * b : h[q + t.n + 1] + (h[q + t.n] - h[q + t.n + 1]) * (1 - a) + (h[q + 1] - h[q + t.n + 1]) * (1 - b); };
const coverAt = (x, z) => { const t = tileAt(x, z); return t ? t.cover[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)] : 3; };
const chunkAt = (tx, tz) => { const k = tx + '_' + tz; if (!chunks.has(k)) { const f = path.join(CH, `c_${k}.bin`); chunks.set(k, fs.existsSync(f) ? decodeChunk(buf(f)) : null); } return chunks.get(k); };
const box2 = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let k = 0; k < P.length; k += 2) { x0 = min(x0, P[k]); x1 = max(x1, P[k]); z0 = min(z0, P[k + 1]); z1 = max(z1, P[k + 1]); } return { P, x0, z0, x1, z1 }; };
const world = L => { const o = []; for (let i = 0; i < L.length; i += 2) o.push((L[i + 1] - O.lon) * O.kx, (O.lat - L[i]) * O.kz); return box2(o); };
const DRY = 4.6; // metres, a metre above the water (3.55)
const COVER = { 1: 1, 2: 1, 5: 1 }, over = (p, x0, z0, x1, z1) => p.x1 > x0 && p.x0 < x1 && p.z1 > z0 && p.z0 < z1;
const parks = json('public/data/han-parks.json').parks.flatMap(p => { const holes = p.h.map(world); return p.o.map(o => ({ ...world(o), holes })); });
for (const [, , x, z, yaw, L, W] of json('public/data/nature/han-park.json').courts) { const s = Math.sin(yaw / 1000), c = Math.cos(yaw / 1000), h = box2([[1, 1], [1, -1], [-1, -1], [-1, 1]].flatMap(([a, b]) => [(x + s * L / 2 * a + c * W / 2 * b) / 10, (z + c * L / 2 * a - s * W / 2 * b) / 10])); for (const p of parks) if (over(h, p.x0, p.z0, p.x1, p.z1)) p.holes.push(h); } // courts the map does not have

// The park outline also contains Mulbit Square. In winter the basins
// are empty, but the pavement, viewing slope and deck stay in place.
// Trim the final list to keep the same tree spacing outside these edges.
function mulbitPaving(x, z) {
  const [s, v] = local(x, z);
  if (s >= UP.s0 - 2.4 && s <= UP.s1 + 2 && v >= UP.v0 - 9.5 && v <= UP.v1 + (s < UP.s0 || s > UP.s1 ? 1 : 8)) return true;
  if (s >= LOW.s0 - 2 && s <= FALL.s + FALL.n * FALL.run && v >= LOW.v0 - 1 && v <= LOW.v1 + 1) return true;
  if (s >= -22 && s <= -12) return v >= UP.v0 && v <= UP.v1;
  // The upper steps and the oblique approach between the surveyed rails.
  const side = 12.25 + (-22 - s) / 4;
  return s >= -44 && s < -22 && ((v >= 12 && v <= 20) || (v >= side && v <= side + 5));
}

export function build() {
  const cells = new Set(), out = [];
  for (const p of parks) for (let i = floor(p.x0 / TILE); i <= floor(p.x1 / TILE); i++) for (let j = floor(p.z0 / TILE); j <= floor(p.z1 / TILE); j++) cells.add(i + ',' + j);
  for (const [i, j] of [...cells].map(k => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const x0 = i * TILE, z0 = j * TILE, x1 = x0 + TILE, z1 = z0 + TILE, here = parks.filter(p => over(p, x0, z0, x1, z1)), holes = here.flatMap(p => p.holes).filter(h => over(h, x0 - 5, z0 - 5, x1 + 5, z1 + 5));
    const ways = [], blds = [];
    for (let tx = floor((x0 - 40) / 500); tx <= floor((x1 + 40) / 500); tx++) for (let tz = floor((z0 - 40) / 500); tz <= floor((z1 + 40) / 500); tz++) {
      const c = chunkAt(tx, tz); if (!c) continue;
      for (const r of c.roads) { const pts = []; for (let k = 0; k < r.pts.length; k += 2) pts.push([r.pts[k], r.pts[k + 1]]); if (pts.length > 1) ways.push({ c: r.c, w: r.w, bridge: !!(r.flags & RFLAG_BRIDGE), pts }); }
      for (const b of [...c.buildings, ...[...OUTLINES, ...PARK_HOUSES].map(pts => ({ pts }))]) { const q = box2(b.pts); if (over(q, x0 - 5, z0 - 5, x1 + 5, z1 + 5)) blds.push(q); }
    }
    const wayD = wayIndex(ways), close = (q, x, z, r) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r && (pip(x, z, q.P) || edgeD(x, z, q.P) < r);
    const free = (x, z, r) => {
      if (x < x0 || x >= x1 || z < z0 || z >= z1 || wayD(x, z) < r + .12 || !COVER[coverAt(x, z)] || heightAt(x, z) < DRY) return false;
      if (!here.some(p => pip(x, z, p.P) && edgeD(x, z, p.P) > 3) || holes.some(h => close(h, x, z, r + .5)) || blds.some(b => close(b, x, z, r + 2))) return false;
      for (const [a, b] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) if (coverAt(x + a, z + b) === 3) return false;
      for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) if (bridgeSurfaceAt(x + a, z + b, 1) != null) return false;
      return true;
    };
    const pl = planter({ free, H: heightAt, river: true, only: true });
    for (const r of ways) if ((r.c === 6 || r.c === 7) && !r.bridge) for (const _ of pl.way(r.pts, r.w));
    for (const _ of pl.groves(x0, z0, x1, z1));
    const trees = pl.out.trees.filter(([x, , z]) => !mulbitPaving(x, z));
    if (trees.length) out.push({ i, j, trees });
  }
  return out;
}
export function encode(tiles) {
  const n = tiles.reduce((a, t) => a + t.trees.length, 0), b = Buffer.alloc(6 + tiles.length * 6 + n * 8); let o = b.write('HPTR'); o = b.writeUInt16LE(tiles.length, o);
  for (const { i, j, trees } of tiles) {
    o = b.writeInt16LE(i, o); o = b.writeInt16LE(j, o); o = b.writeUInt16LE(trees.length, o);
    for (const [x, y, z, kind, h] of trees) { o = b.writeUInt16LE(min(24999, round((x - i * TILE) * 100)), o); o = b.writeUInt16LE(min(24999, round((z - j * TILE) * 100)), o); o = b.writeInt16LE(round(y * 100), o); o = b.writeUInt8(round(h * 10), o); o = b.writeUInt8(kind, o); }
  }
  return b;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const tiles = build(), b = encode(tiles), n = tiles.reduce((a, t) => a + t.trees.length, 0), same = fs.existsSync(OUT) && fs.readFileSync(OUT).equals(b);
  console.log(`[han-park-trees] ${n} trees on ${tiles.length} tiles, ${b.length} bytes${same ? ', no change' : ''}`);
  if (process.argv.includes('--check')) process.exit(same ? 0 : 1);
  if (!same) fs.writeFileSync(OUT, b);
}
