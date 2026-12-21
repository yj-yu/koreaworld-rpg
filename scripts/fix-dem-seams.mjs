#!/usr/bin/env node
/**
 * fix-dem-seams.mjs, Repair isolated DEM spikes (data step, runtime JS 0 B).
 *
 * What it fixes: a 10 m DEM vertex that sits more than 20 m below (or above) BOTH of its neighbours on one axis.
 *   The biggest case is the north-south trench at x = 1940 (lon 127.0000°, 649 vertices at 8.0 m, a nodata fill,
 *   up to 609.6 m deep through Bukhansan), plus scattered pits, short lines and one-cell needles (A5ct dem-spikes).
 *   Real 10 m terrain in Seoul has no such vertex: a 20 m step to both sides of one cell is a 63° knife edge or well.
 * Rule (deterministic, integer decimetres as stored):
 *   - One world grid from every height tile (halo vertices are the same world vertex, all copies agree, checked here).
 *   - Detect on the grid: low/high > 20 m against both x neighbours ('x'), both z neighbours ('z'), or both ('pit').
 *     Vertices without all four neighbours (the outer edge of the DEM) are skipped.
 *   - New height = mean of that axis' two neighbours (pit: of all four), rounded to 0.1 m. Cover: if the axis neighbours
 *     agree on one cover class that differs from the vertex's (pit: 3 of 4 agree), take it, the trench also has a
 *     different cover class, which would leave a 10 m coloured stripe.
 *   - Jacobi passes until no vertex is detected (a two-cell trench shows its second cell after the first is filled), at most 10.
 *     A vertex filled in an earlier pass takes the mean of all four neighbours (a saddle, high x neighbours, low z neighbours, would
 *     otherwise flip between the two axis fills forever).
 *   - A second case spans more than one sample on both axes. Retain mountains, cover and protected
 *     props, fitting only tiny high patches completely enclosed by a nearly level urban ring.
 * Writes: only the changed int16 heights (and cover bytes) inside every tile file holding that vertex (halo copies included),
 *   so every other byte stays identical. terrain_overview.bin: an overview vertex that coincides with a changed vertex and
 *   held the same old value is set to the new one (others untouched).
 * Idempotent: after a run nothing is detected, so a second run changes nothing. Run before flatten-school-yards and
 *   before every bake (regen-bldg-derived runs it first).
 * Usage: node scripts/fix-dem-seams.mjs [--check] [--list <out.json>]   (--check: exit 1 if anything would change)
 */
import fs from 'node:fs';
import path from 'node:path';
import { urbanSpikes } from './lib/urban-spikes.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const argv = process.argv.slice(2), CHECK = argv.includes('--check'), LIST = argv.includes('--list') ? argv[argv.indexOf('--list') + 1] : null;
const TH = 200, CELL = 10, MAXP = 10; // 20 m in decimetres
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));

// ── read tiles (raw bytes) into one world grid keyed by (x, z) in metres ──
const files = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort();
const tiles = files.map(f => {
  const b = fs.readFileSync(path.join(DIR, f));
  const tx = b.readInt16LE(6), tz = b.readInt16LE(8), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  if (cell !== CELL) throw new Error(`${f}: cell ${cell} ≠ ${CELL}`);
  return { f, b, n, x0: tx * 1000 - halo * cell, z0: tz * 1000 - halo * cell, dirty: false };
});
const K = (x, z) => x * 65536 + z; // x, z multiples of 10 within ±40 km → unique integer key
const H = new Map(), C = new Map(), at = new Map();
let mismatch = 0;
for (const t of tiles) {
  const { b, n } = t, co = 16 + n * n * 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, k = K(t.x0 + i * CELL, t.z0 + j * CELL), h = b.readInt16LE(16 + q * 2), c = b[co + q];
    if (H.has(k)) { if (H.get(k) !== h || C.get(k) !== c) mismatch++; at.get(k).push([t, q]); }
    else { H.set(k, h); C.set(k, c); at.set(k, [[t, q]]); }
  }
}
if (mismatch) throw new Error(`${mismatch} halo copies disagree, tiles are not one grid; fix that first`);

// ── detect + fill, Jacobi passes ──
const locked = new Set(), props = propTerrainVertices(ROOT);
for (let i = 0; i < props.length; i += 2) locked.add(K(props[i], props[i + 1]));
const old = new Map(), kinds = {};
let passes = 0;
for (; passes < MAXP; passes++) {
  const fix = [];
  for (const [k, h] of H) {
    const x = Math.floor(k / 65536 + 0.5), z = k - x * 65536;
    const l = H.get(K(x - CELL, z)), r = H.get(K(x + CELL, z)), u = H.get(K(x, z - CELL)), d = H.get(K(x, z + CELL));
    if (l === undefined || r === undefined || u === undefined || d === undefined) continue;
    const sx = Math.max(Math.min(l, r) - h, h - Math.max(l, r)), sz = Math.max(Math.min(u, d) - h, h - Math.max(u, d));
    if (sx <= TH && sz <= TH) continue;
    const kind = sx > TH && sz > TH ? 'pit' : sx > TH ? 'x' : 'z', low = Math.max(Math.min(l, r), Math.min(u, d)) > h;
    const nh = Math.round(kind === 'pit' || old.has(k) ? (l + r + u + d) / 4 : kind === 'x' ? (l + r) / 2 : (u + d) / 2);
    const nc = kind === 'pit' ? [-CELL, CELL].flatMap(o => [C.get(K(x + o, z)), C.get(K(x, z + o))]) : kind === 'x' ? [C.get(K(x - CELL, z)), C.get(K(x + CELL, z))] : [C.get(K(x, z - CELL)), C.get(K(x, z + CELL))];
    const cnt = new Map(); for (const c of nc) cnt.set(c, (cnt.get(c) || 0) + 1);
    const [mc, mn] = [...cnt].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0], c0 = C.get(k);
    fix.push([k, nh, mc !== c0 && mn >= (kind === 'pit' ? 3 : 2) ? mc : c0, kind + (low ? '-low' : '-high')]);
  }
  if (process.env.DEBUG) console.log('pass', passes, fix.length, JSON.stringify(fix.slice(0, 4).map(([k, nh, nc, kd]) => { const x = Math.floor(k / 65536 + 0.5); return [x, k - x * 65536, H.get(k) / 10, nh / 10, kd]; })));
  if (!fix.length) fix.push(...urbanSpikes(H, C, K(CELL, 0), K(0, CELL), locked));
  if (!fix.length) break;
  for (const [k, nh, nc, kd] of fix) { if (!old.has(k)) old.set(k, [H.get(k), C.get(k), kd]); H.set(k, nh); C.set(k, nc); }
}
if (passes === MAXP) throw new Error(`still detecting after ${MAXP} passes`);

// ── apply: tile bytes of every copy ──
const list = [];
let coverChanged = 0, maxD = 0;
for (const [k, [h0, c0, kd]] of old) {
  const h = H.get(k), c = C.get(k);
  if (h === h0 && c === c0) continue;
  kinds[kd] = (kinds[kd] || 0) + 1; if (c !== c0) coverChanged++; maxD = Math.max(maxD, Math.abs(h - h0));
  const x = Math.floor(k / 65536 + 0.5), z = k - x * 65536;
  list.push([x, z, h0 / 10, h / 10, c0, c, kd]);
  for (const [t, q] of at.get(k)) { t.b.writeInt16LE(h, 16 + q * 2); t.b[16 + t.n * t.n * 2 + q] = c; t.dirty = true; }
}
const dirty = tiles.filter(t => t.dirty);

// ── overview: vertices that coincide with a changed vertex and held its old value ──
const ovPath = path.join(ROOT, 'public', man.terrain?.overview || 'chunks/terrain_overview.bin'), ov = fs.readFileSync(ovPath);
const ocell = ov.readUInt16LE(6), ox0 = ov.readFloatLE(8), oz0 = ov.readFloatLE(12), onx = ov.readUInt16LE(16), onz = ov.readUInt16LE(18);
let ovChanged = 0, ovSkipped = 0;
for (const [x, z, h0, h1, c0, c1] of list) {
  const fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
  if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
  const q = fj * onx + fi, o = 20 + q * 2;
  if (ov.readInt16LE(o) !== Math.round(h0 * 10)) { ovSkipped++; continue; }
  ov.writeInt16LE(Math.round(h1 * 10), o); if (ov[20 + onx * onz * 2 + q] === c0) ov[20 + onx * onz * 2 + q] = c1; ovChanged++;
}

const byLow = list.reduce((m, r) => (m[r[6].endsWith('low') ? 'low' : 'high']++, m), { low: 0, high: 0 });
const trench = list.filter(r => r[0] === 1940).length;
console.log(`[fix-dem-seams] ${list.length} vertices (${byLow.low} low, ${byLow.high} high; x = 1940 trench ${trench}) in ${passes} pass(es), cover ${coverChanged}, max change ${(maxD / 10).toFixed(1)} m, ${JSON.stringify(kinds)} → tiles ${dirty.length}/${tiles.length}, overview vertices ${ovChanged}${ovSkipped ? ` (${ovSkipped} kept: overview held another value)` : ''}`);
if (LIST) fs.writeFileSync(LIST, JSON.stringify(list));
if (CHECK) {
  if (list.length) { console.error('[fix-dem-seams] --check: DEM spikes present, run node scripts/fix-dem-seams.mjs'); process.exit(1); }
  console.log('[fix-dem-seams] --check: clean');
} else if (list.length) {
  for (const t of dirty) fs.writeFileSync(path.join(DIR, t.f), t.b);
  if (ovChanged) fs.writeFileSync(ovPath, ov);
} else console.log('[fix-dem-seams] no change');
