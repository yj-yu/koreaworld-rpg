#!/usr/bin/env node
/**
 * build-han-bank.mjs, the waterline of the Han in Seoul with the width and kind of the revetment (호안) behind it.
 *
 * Source: the terrain tiles as the game decodes them (dryHanBank), the road ribbons and building footprints of the chunks.
 *   The line is the contour "half of the 40 m circle is water" of the same decode, so it lies on the drawn waterline (3.55 m).
 * Estimates, not surveys: the width (5 to 12 m), the kind of each stretch (STEP and NATURAL boxes below, read off general
 *   descriptions of the riverside parks) and where one kind changes into the next.
 * Clearance: the strip stops 0.5 m before the edge of any ground road or path, and 0.5 m before a building. Where less than
 *   2 m is left there is no strip at all (width 0), so ramps, piers and paths down to the water stay open.
 * Output: public/data/han-bank.bin, read by public/hanriver/banks.js. Heights are not stored, the module drapes the strip.
 *   'HBNK' u32, u32 runs; per run: i32 x*10, i32 z*10, u16 n, then n times i8 dx*10, i8 dz*10, u8 width*10, u8 kind.
 *   Land is on the left hand side (tz, -tx) of the direction of travel. Kinds: 0 sloped blocks, 1 steps, 2 natural.
 * Usage: node scripts/build-han-bank.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeTerrainTile, decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { setHanRiverData } from '../src/hanriver.js';
import { inSeoraeChannel } from './lib/seorae-grade.mjs';
import { dryHanBank } from '../src/streamer.js';

const ROOT = path.resolve(import.meta.dirname, '..'), CH = path.join(ROOT, 'public/chunks'), OUT = path.join(ROOT, 'public/data/han-bank.bin');
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const O = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8')).origin;
const { hypot, round, floor, min, max } = Math;
const STEP_M = 5, W0 = [9, 9, 7], GAP = 0.5, MIN_W = 2;

// [west, east, south, north]. Estimated extents of the stepped banks at the plazas and of the natural banks (물억새, 갈대, 버드나무).
const STEPS = [[126.915, 126.945, 37.522, 37.5345], [126.984, 127.004, 37.507, 37.5145], [127.058, 127.082, 37.5265, 37.534], [127.068, 127.103, 37.515, 37.5235], [126.888, 126.91, 37.5455, 37.5565]];
const NATURAL = [
  // Wooded banks south of Seorae. Leave the footbridge approaches open.
  [126.98644, 126.98656, 37.50670, 37.50678], [126.98838, 126.98843, 37.50654, 37.50663],
  [126.7835, 126.7882, 37.6085, 37.6115], [126.912, 126.938, 37.5355, 37.5435], [127.112, 127.137, 37.549, 37.566], [127.138, 127.182, 37.564, 37.582], [126.858, 126.884, 37.5605, 37.578], [126.952, 126.982, 37.513, 37.5215], [126.8, 126.835, 37.58, 37.6]];
const inBox = (b, lon, lat) => lon >= b[0] && lon <= b[1] && lat >= b[2] && lat <= b[3];
const kindAt = (x, z) => { const lon = O.lon + x / O.kx, lat = O.lat - z / O.kz; return NATURAL.some(b => inBox(b, lon, lat)) ? 2 : STEPS.some(b => inBox(b, lon, lat)) ? 1 : 0; };

export function contour() {
  setHanRiverData(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8')));
  // edge id -> next edge id, with land on the left
  const next = new Map(), at = new Map();
  for (const f of fs.readdirSync(CH).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
    const d = dryHanBank(decodeTerrainTile(buf(path.join(CH, f)), 1)); if (!d.wf) continue;
    const { n, halo: h, cell, x0, z0, wf } = d, m = 1000 / cell;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const q = (j + h) * n + i + h, v = [wf[q], wf[q + 1], wf[q + n + 1], wf[q + n]]; // clockwise seen from above (x right, z down)
      const s = v.map(a => a >= .5); if (s.every(a => a === s[0])) continue;
      const X = x0 + (i + h) * cell, Z = z0 + (j + h) * cell, C = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const cut = k => {
        const a = C[k], b = C[(k + 1) & 3], t = (.5 - v[k]) / (v[(k + 1) & 3] - v[k]);
        const p = [X + (a[0] + (b[0] - a[0]) * t) * cell, Z + (a[1] + (b[1] - a[1]) * t) * cell];
        const id = (X + (a[0] + b[0]) / 2 * cell) + ',' + (Z + (a[1] + b[1]) / 2 * cell); at.set(id, p); return id;
      };
      // leave the cell where the walk round it goes from land into water, enter where it goes from water to land
      const out = [], inn = [];
      for (let k = 0; k < 4; k++) if (s[k] !== s[(k + 1) & 3]) (s[k] ? inn : out).push(cut(k));
      for (let k = 0; k < out.length; k++) next.set(inn[k], out[k]);
    }
  }
  const ends = new Set(next.values()), used = new Set(), runs = [];
  const walk = s => { const r = []; let k = s; while (k !== undefined && !used.has(k)) { used.add(k); r.push(at.get(k)); k = next.get(k); } return k === s ? [...r, r[0]] : r; };
  const keys = [...next.keys()].sort();
  for (const k of keys) if (!ends.has(k)) runs.push(walk(k));
  for (const k of keys) if (!used.has(k)) runs.push(walk(k));
  return runs.filter(r => r.length > 8);
}

function resample(r) {
  const L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  const n = max(2, round(L.at(-1) / STEP_M)); let k = 1, p = [];
  for (let i = 0; i <= n; i++) {
    const s = L.at(-1) * i / n; while (k < L.length - 1 && L[k] < s) k++;
    const t = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); p.push([r[k - 1][0] + (r[k][0] - r[k - 1][0]) * t, r[k - 1][1] + (r[k][1] - r[k - 1][1]) * t]);
  }
  for (let q = 0; q < 6; q++) p = p.map((a, i) => i && i < p.length - 1 ? [(p[i - 1][0] + 2 * a[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * a[1] + p[i + 1][1]) / 4] : a);
  return p;
}

// Ground obstacles on a 25 m grid: road and path segments with their half width, building walls as zero width segments.
export function obstacles(lines) {
  const need = new Set(), G = new Map();
  for (const r of lines) for (const [x, z] of r) for (const a of [-20, 20]) for (const b of [-20, 20]) need.add(floor((x + a) / 500) + '_' + floor((z + b) / 500));
  const add = (ax, az, bx, bz, hw) => {
    for (let i = floor((min(ax, bx) - 14) / 25); i <= floor((max(ax, bx) + 14) / 25); i++) for (let j = floor((min(az, bz) - 14) / 25); j <= floor((max(az, bz) + 14) / 25); j++) {
      const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push([ax, az, bx, bz, hw]);
    }
  };
  const near = new Set(); for (const k of need) { const [i, j] = k.split('_').map(Number); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) near.add((i + a) + '_' + (j + b)); }
  for (const k of [...near].sort()) {
    const f = path.join(CH, `c_${k}.bin`); if (!fs.existsSync(f)) continue; const d = decodeChunk(buf(f));
    for (const r of d.roads) if (r.c < 8 && !(r.flags & RFLAG_BRIDGE)) for (let i = 2; i < r.pts.length; i += 2) add(r.pts[i - 2], r.pts[i - 1], r.pts[i], r.pts[i + 1], r.w / 2);
    for (const { pts: p } of d.buildings) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) add(p[j], p[j + 1], p[i], p[i + 1], 0);
  }
  return (x, z) => {
    let best = 1e9;
    for (const [ax, az, bx, bz, hw] of G.get(floor(x / 25) + ',' + floor(z / 25)) || []) {
      const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = min(best, hypot(x - ax - dx * t, z - az - dz * t) - hw);
    }
    return best;
  };
}

export function build() {
  const lines = contour().map(resample).filter(r => r.length > 12), clear = obstacles(lines), runs = [];
  for (const p of lines) {
    const n = p.length, tan = i => { const a = p[max(0, i - 2)], b = p[min(n - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const kind = p.map(([x, z]) => kindAt(x, z));
    const free = (x, z, i, j) => {
      if (inSeoraeChannel(x, z)) return 0;
      const a = tan(i), b = tan(j), l = hypot(a[0] + b[0], a[1] + b[1]) || 1, nx = (a[1] + b[1]) / l, nz = -(a[0] + b[0]) / l, W = W0[kind[i]];
      for (let d = -2.5; d <= W; d += .25) if (clear(x + nx * d, z + nz * d) < GAP) return d - .25;
      return W;
    };
    let w = p.map(([x, z], i) => { // the station and the points a quarter, half and three quarters of the way to the next one
      const j = min(n - 1, i + 1), q = p[j]; return min(...[0, .25, .5, .75].map(t => free(x + (q[0] - x) * t, z + (q[1] - z) * t, t > .5 ? j : i, t ? j : i)));
    });
    // The strip is straight between stations, so take the narrower neighbour, then ease the wide side.
    w = w.map((a, i) => min(a, w[max(0, i - 1)], w[min(n - 1, i + 1)]));
    for (let q = 0; q < 4; q++) for (let i = 1; i < n; i++) { w[i] = min(w[i], w[i - 1] < MIN_W ? 99 : w[i - 1] + 1.5); const j = n - 1 - i; w[j] = min(w[j], w[j + 1] < MIN_W ? 99 : w[j + 1] + 1.5); }
    // A tight inside bend would fold the strip over itself.
    for (let i = 2; i < n - 2; i++) { const a = tan(i - 1), b = tan(i + 1), turn = a[0] * b[1] - a[1] * b[0]; if (turn < 0) w[i] = min(w[i], .8 * 2 * STEP_M / -turn); }
    runs.push({ p, w: w.map(a => a < MIN_W ? 0 : a), kind });
  }
  return runs;
}

export function encode(runs) {
  const b = Buffer.alloc(8 + runs.reduce((s, r) => s + 10 + r.p.length * 4, 0)); b.writeUInt32LE(0x4b4e4248, 0); b.writeUInt32LE(runs.length, 4); let o = 8;
  for (const { p, w, kind } of runs) {
    let x = round(p[0][0] * 10), z = round(p[0][1] * 10); b.writeInt32LE(x, o); b.writeInt32LE(z, o + 4); b.writeUInt16LE(p.length, o + 8); o += 10;
    p.forEach((a, i) => { const X = round(a[0] * 10), Z = round(a[1] * 10); b.writeInt8(X - x, o); b.writeInt8(Z - z, o + 1); b[o + 2] = floor(w[i] * 10); b[o + 3] = kind[i]; x = X; z = Z; o += 4; });
  }
  return b;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const runs = build(), b = encode(runs), n = runs.reduce((s, r) => s + r.p.length, 0), open = runs.reduce((s, r) => s + r.w.filter(a => !a).length, 0);
  console.log(`han-bank: ${runs.length} runs, ${(n * STEP_M / 1000).toFixed(1)} km, ${(open / n * 100).toFixed(1)}% open, ${b.length} bytes`);
  if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || !b.equals(fs.readFileSync(OUT))) { console.error('han-bank.bin is stale: node scripts/build-han-bank.mjs'); process.exit(1); } }
  else fs.writeFileSync(OUT, b);
}
