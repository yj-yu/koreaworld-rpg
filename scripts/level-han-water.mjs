#!/usr/bin/env node
/**
 * level-han-water.mjs, the bed of the Han River below its water (terrain data only, runtime JS 0 B).
 *
 * The elevation model carries the river banks out into the river. In long strips beside the shore the land cover is water, yet
 * the ground stood up to 20 m high, and the game drew them as grey dikes and ledges in the middle of the river.
 *   - Water (cover 3) of the river itself goes down to the bed level of the rest of the river, 3.2 m. The river is where a square
 *     of water 130 m wide fits, within the reach of the drawn river (data/hangang-water.json). Streams and ponds are narrower or further off.
 *   - From there the bed of a stream that joins the river rises by at most 0.4 m every 10 m, so that no step is left at its mouth.
 *   - Under paths that run along the very edge (data/han-edge-paths.json) the cover becomes lawn: the game slopes natural ground down to the
 *     water, and those paths went up and down with it.
 *   - The ground that carries a road or path at the edge of the bank stays, or the path would dip into the river (bridges do not lie on it).
 * The rest of the land and its cover stay as they are. Idempotent.
 * Usage: node scripts/level-han-water.mjs [--check], afterwards node scripts/raise-han-levee.mjs, fix-dem-seams.mjs --check and build-playgrounds.mjs --dir public/chunks
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';

const PUB = path.resolve(import.meta.dirname, '../public'), CHECK = process.argv.includes('--check');
const WATER = 3, BED = 32, RISE = 4, LAWN = 32, HALF = 6, REACH = 80; // heights in 0.1 m; half side of the square in cells; how far the drawn river runs on past its edge (shoreReach in src/hanriver.js), m
const read = f => JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8'));
const { terrain, grid: { x0, z0, nx, nz, cell } } = read('chunks/manifest.json'), { spine: drawn } = read('data/hangang-water.json');
// At Mapo the drawn river is wider than the river: the 1 m survey (NGII, KOGL Type 1) finds a bank 8 to 13 m high where the land cover says water.
// So the reach there is the narrower one of the map, and that bank stays.
const MAPO = [[-4941.3, 3306.3, 920], [-3441.3, 3861.1, 1120], [-2779.5, 4460.2, 1220]], first = drawn.findIndex(p => p[0] > -5790), last = drawn.findIndex(p => p[0] > -2200);
const spine = [...drawn.slice(0, first), ...MAPO, ...drawn.slice(last)];

const wet = new Uint8Array(nx * nz), high = new Int16Array(nx * nz), tiles = [];
for (const key of terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, terrain.template.replace('{tx}', tx).replace('{tz}', tz)), buf = fs.readFileSync(file);
  const t = decodeTerrainTile(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length)), i0 = Math.round((t.x0 - x0) / cell), j0 = Math.round((t.z0 - z0) / cell);
  tiles.push({ file, buf, n: t.n, i0, j0 });
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
    const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= nx || b >= nz || t.cover[j * t.n + i] !== WATER) continue;
    wet[b * nx + a] = 1; high[b * nx + a] = buf.readInt16LE(16 + (j * t.n + i) * 2);
  }
}
// cells near the river line
const near = new Uint8Array(nx * nz);
for (let k = 0; k + 1 < spine.length; k++) {
  const [ax, az, aw] = spine[k], [bx, bz, bw] = spine[k + 1], r = Math.max(aw, bw) / 2 + REACH, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  for (let j = Math.max(0, Math.floor((Math.min(az, bz) - r - z0) / cell)); j <= Math.min(nz - 1, (Math.max(az, bz) + r - z0) / cell); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - r - x0) / cell)); i <= Math.min(nx - 1, (Math.max(ax, bx) + r - x0) / cell); i++) {
    const x = x0 + i * cell, z = z0 + j * cell, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < (aw + (bw - aw) * t) / 2 + REACH) near[j * nx + i] = 1;
  }
}
// squares of water: count through a summed table, then every cell under a full square
const sum = src => { const S = new Int32Array((nx + 1) * (nz + 1)); for (let j = 0; j < nz; j++) { let row = 0; for (let i = 0; i < nx; i++) { row += src[j * nx + i]; S[(j + 1) * (nx + 1) + i + 1] = S[j * (nx + 1) + i + 1] + row; } } return (i, j, r) => { const a = Math.max(0, i - r), b = Math.max(0, j - r), c = Math.min(nx, i + r + 1), d = Math.min(nz, j + r + 1), w = nx + 1; return S[d * w + c] - S[b * w + c] - S[d * w + a] + S[b * w + a]; }; };
const full = new Uint8Array(nx * nz), side = (2 * HALF + 1) ** 2, inWet = sum(wet);
for (let j = HALF; j < nz - HALF; j++) for (let i = HALF; i < nx - HALF; i++) if (near[j * nx + i] && inWet(i, j, HALF) === side) full[j * nx + i] = 1;
const inFull = sum(full), cap = new Int16Array(nx * nz).fill(32767); let edge = [];
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; if (wet[q] && near[q] && inFull(i, j, HALF)) { cap[q] = BED; edge.push(q); } }
// up the streams and into the narrow corners of the bank
for (let c = BED + RISE; edge.length && c < 260; c += RISE) {
  const next = []; for (const q of edge) for (const p of [q - 1, q + 1, q - nx, q + nx]) if (wet[p] && cap[p] > c) { cap[p] = c; next.push(p); }
  edge = next;
}
// ground under roads and paths that lie on it
const held = new Uint8Array(nx * nz), CH = path.join(PUB, 'chunks'), ground = [];
const { places, low } = JSON.parse(fs.readFileSync(path.join(PUB, '../data/han-edge-paths.json'), 'utf8')); // low: paths that lie on the bank though the map calls them bridges
const along = (ax, az, bx, bz, r, fn) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - r - z0) / cell)); j <= Math.min(nz - 1, (Math.max(az, bz) + r - z0) / cell); j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx) - r - x0) / cell)); i <= Math.min(nx - 1, (Math.max(ax, bx) + r - x0) / cell); i++) {
    const x = x0 + i * cell, z = z0 + j * cell, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r) fn(j * nx + i, x, z);
  }
};
for (const f of fs.readdirSync(CH)) if (/^c_-?\d+_-?\d+\.bin$/.test(f)) for (const r of decodeChunk(fs.readFileSync(path.join(CH, f))).roads) if (!(r.flags & 1) || r.c === 7 && low.some(([x, z]) => r.pts.some((v, k) => !(k & 1) && Math.hypot(v - x, r.pts[k + 1] - z) < 20))) ground.push(r);
for (const { w, pts } of ground) for (let k = 2; k < pts.length; k += 2) along(pts[k - 2], pts[k - 1], pts[k], pts[k + 1], cell * 1.45 + w / 2, q => { held[q] = 1; });
// paths along the very edge: the game slopes natural ground (2, 6, 8) down to the water and leaves lawn (32) level, so the ground under these is lawn
const lawn = new Uint8Array(nx * nz);
for (const { w, pts } of ground) for (let k = 2; k < pts.length; k += 2) if (places.some(([x, z]) => Math.hypot(x - (pts[k] + pts[k - 2]) / 2, z - (pts[k + 1] + pts[k - 1]) / 2) < 60 + Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]) / 2))
  along(pts[k - 2], pts[k - 1], pts[k], pts[k + 1], cell * 1.45 + w / 2, (q, x, z) => { if (places.some(p => Math.hypot(p[0] - x, p[1] - z) < 75)) lawn[q] = 1; });
let changed = 0; const green = new Set(); const points = new Set(); let most = 0;
for (const { file, buf, n, i0, j0 } of tiles) {
  let any = false;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = i0 + i, b = j0 + j, q = b * nx + a, c = 16 + n * n * 2 + j * n + i, at = 16 + (j * n + i) * 2; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
    const h = buf.readInt16LE(at); if (lawn[q] && ([2, 6, 8].includes(buf[c]) || buf[c] === WATER && h >= 58)) { buf[c] = LAWN; green.add(q); any = true; }
    if (buf[c] !== WATER || held[q] || h <= cap[q]) continue;
    most = Math.max(most, h - cap[q]); buf.writeInt16LE(cap[q], at); points.add(q); any = true;
  }
  if (any) { changed++; if (!CHECK) fs.writeFileSync(file, buf); }
}
console.log(`[level-han-water] ${changed} tiles, ${points.size} points of river bed lowered, by up to ${(most / 10).toFixed(1)} m, ${green.size} points under paths to lawn` + (CHECK ? ' (check)' : ''));
if (CHECK && points.size + green.size) process.exit(1);
