#!/usr/bin/env node
/**
 * smooth-road-ground.mjs, even ground under main roads of Seoul that lie on the terrain (heights only, runtime JS 0 B).
 *   The game lays a ground road on the 10 m elevation grid. Where an embankment or a cutting runs across the grid at an angle, the
 *   grid points beside the carriageway jump between the crest and the slope, and the road waves up and down by a metre every
 *   30 m or so. A real carriageway is graded: an even line along it, level across it.
 *   Rule: the ground heights along all joined ground roads of class 0 to 3 are smoothed together, so roads that meet share one
 *   height. Where a road has a kink, the grid points that carry its carriageway move onto that line.
 *   The bank of an expressway may rise up to BANK to carry both edges of the road, ground under raised roads only falls, UNDER at most.
 *   Beside a street it rises less, down to STREET halfway between the two kerbs, so the street does not tilt.
 *   Never moved: points at buildings, water, railway ballast, landmarks, placed props, tunnel portals, the old city wall, at the ends of decks
 *   and Han bridges, places fitted by hand (settled-decks.mjs). Points of the Han levee only rise. A point farther than FAR from the line stays (real walls and cliffs).
 *   estimated: road levels are not published, the line comes from the elevation data around it.
 * Usage: node scripts/smooth-road-ground.mjs [--dry] [--near=lat,lon,r]
 * Order: after raise-han-levee, restore-hills and build-deck-ends, before build-deck-profiles and grade-road-terrain --decks.
 *   Then resnap-baked-ground --from=<rev before> and the other steps that read the ground.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { isIn, settledGround } from './lib/settled-decks.mjs';
import { sites } from './lib/approach-grade.mjs';
import { banpoGrade } from './lib/banpo-grade.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';
import { groundPins } from './lib/ground-pins.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), DIR = path.join(PUB, 'chunks');
const DS = 5, ROUNDS = 40, KINK = .012, SPREAD = 8, SHOULDER = 14.2, FAR = 4, MOVE = 2.5, BANK = 6, UNDER = 2, STREET = .6, NEAR = 7, PASSES = 6, FOOT = 2, WATER = 3, BALLAST = 33;
const { hypot, min, max, floor, ceil, round, abs } = Math;
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), DRY = process.argv.includes('--dry');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const man = read('public/chunks/manifest.json'), { origin: O, grid: { x0, z0, nx, nz, cell }, terrain: { template, tiles, overview } } = man;
const near = arg('near')?.split(',').map(Number), at = near && [(near[1] - O.lon) * O.kx, (O.lat - near[0]) * O.kz, near[2]];
const wanted = (x, z) => !at || hypot(x - at[0], z - at[1]) < at[2];

const H = new Float32Array(nx * nz).fill(NaN), cover = new Uint8Array(nx * nz), keep = new Uint8Array(nx * nz), crest = new Uint8Array(nx * nz), under = new Uint8Array(nx * nz), street = new Float32Array(nx * nz).fill(Infinity);
const files = tiles.map(key => {
  const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  return { file, b, tx, tz, step: b.readUInt16LE(10), n: b.readUInt16LE(12), halo: b.readUInt16LE(14) };
});
const eachPoint = f => {
  for (const t of files) for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) {
    const gi = round((t.tx * 1000 + (i - t.halo) * t.step - x0) / cell), gj = round((t.tz * 1000 + (j - t.halo) * t.step - z0) / cell);
    if (gi >= 0 && gj >= 0 && gi < nx && gj < nz) f(t, 16 + 2 * (j * t.n + i), gj * nx + gi, 16 + 2 * t.n * t.n + j * t.n + i);
  }
};
eachPoint((t, o, k, c) => { H[k] = t.b.readInt16LE(o) / 10; cover[k] = t.b[c]; });
const H0 = H.slice();
const ground = (x, z) => {
  const fx = (x - x0) / cell, fz = (z - z0) / cell, i = floor(fx), j = floor(fz), u = fx - i, v = fz - j, q = j * nx + i;
  return (H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + nx] * (1 - u) + H[q + nx + 1] * u) * v;
};
// calls f(grid index, distance, share along the segment) for the grid points within r of a segment
function around(ax, az, bx, bz, r, f) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
  for (let j = max(0, ceil((min(az, bz) - r - z0) / cell)); j <= min(nz - 1, (max(az, bz) + r - z0) / cell); j++)
    for (let i = max(0, ceil((min(ax, bx) - r - x0) / cell)); i <= min(nx - 1, (max(ax, bx) + r - x0) / cell); i++) {
      const x = x0 + i * cell - ax, z = z0 + j * cell - az, t = max(0, min(1, (x * dx + z * dz) / l)), d = hypot(x - t * dx, z - t * dz);
      if (d <= r) f(j * nx + i, d, t);
    }
}
const circle = (x, z, r) => around(x, z, x, z, r, k => { keep[k] = 1; });

// stations along the roads, one for all roads that meet in a point
const X = [], Z = [], Y = [], next = [], pins = [], byPoint = new Map(), segs = [], raised = [];
const station = (x, z, end) => {
  const key = round(x * 2) + ',' + round(z * 2);
  if (end && byPoint.has(key)) return byPoint.get(key);
  X.push(x); Z.push(z); next.push([]);
  if (end) byPoint.set(key, X.length - 1);
  return X.length - 1;
};
const inRing = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; return s; };
for (const { file } of Object.values(man.chunks)) {
  const b = fs.readFileSync(path.join(DIR, file)), { roads, buildings } = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (const { pts: p, w, c, flags } of roads) {
    if (c > 5 || p.length < 4) continue;
    if (flags & RFLAG_BRIDGE) { raised.push([p, w]); continue; }
    if (c) for (let k = 0; k + 3 < p.length; k += 2) around(p[k], p[k + 1], p[k + 2], p[k + 3], w / 2 + NEAR, (q, d) => { street[q] = min(street[q], max(0, d - w / 2)); });
    if (c > 3) continue;
    let last = station(p[0], p[1], true);
    for (let k = 2; k < p.length; k += 2) {
      const n = max(1, round(hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]) / DS));
      for (let m = 1; m <= n; m++) {
        const s = station(p[k - 2] + (p[k] - p[k - 2]) * m / n, p[k - 1] + (p[k + 1] - p[k - 1]) * m / n, k === p.length - 2 && m === n);
        if (s !== last) { next[s].push(last); next[last].push(s); segs.push([last, s, w / 2, c]); }
        last = s;
      }
    }
  }
  for (const { pts: p } of buildings) for (let k = 0; k < p.length; k += 2) {
    const m = (k + 2) % p.length; around(p[k], p[k + 1], p[m], p[m + 1], FOOT, q => { keep[q] = 1; });
    if (!k) { let a = Infinity, c = Infinity, d = -Infinity, e = -Infinity; for (let i = 0; i < p.length; i += 2) { a = min(a, p[i]); d = max(d, p[i]); c = min(c, p[i + 1]); e = max(e, p[i + 1]); }
      for (let j = ceil((c - z0) / cell); j <= (e - z0) / cell; j++) for (let i = ceil((a - x0) / cell); i <= (d - x0) / cell; i++) if (inRing(x0 + i * cell, z0 + j * cell, p)) keep[j * nx + i] = 1; }
  }
}
// raised roads take their level from the ground below and beside them
const held = new Uint8Array(X.length), cells = new Map(), cellOf = (x, z) => floor(x / 50) * 100003 + floor(z / 50);
X.forEach((x, s) => { const k = cellOf(x, Z[s]); (cells.get(k) || cells.set(k, []).get(k)).push(s); });
const hold = (x, z, r) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of cells.get(cellOf(x + i * 50, z + j * 50)) || []) if (hypot(X[s] - x, Z[s] - z) < r) held[s] = 1; };
for (const [p, w] of raised) {
  for (let k = 0; k + 3 < p.length; k += 2) around(p[k], p[k + 1], p[k + 2], p[k + 3], w / 2 + 6, q => { under[q] = 1; });
  for (const k of [0, p.length - 2]) { hold(p[k], p[k + 1], 8); circle(p[k], p[k + 1], w / 2 + 12); }
}
// The Seoul National University campus: its paving and buildings (public/zones/snu.json) are models cut to this ground.
const snu = read('public/zones/snu.json'), ring = [], onCampus = (x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) hit = !hit;
  }
  return hit;
};
for (let i = 0; i < snu.poly.length; i += 2) ring.push([(snu.origin[0] - O.lon) * O.kx + snu.poly[i] * 111320 * Math.cos(snu.origin[1] * Math.PI / 180) / O.kx, (O.lat - snu.origin[1]) * O.kz + snu.poly[i + 1] * 111327.28 / O.kz]);
const snuAt = snu.relief.slice(1, 5), campus = (x, z) => x >= snuAt[2] - 20 && x <= snuAt[2] + snuAt[0] * 10 + 20 && z >= snuAt[3] - 20 && z <= snuAt[3] + snuAt[1] * 10 + 20 &&
  [0, 20, -20].some(a => [0, 20, -20].some(b => onCampus(x + a, z + b)));
for (let k = 0; k < H.length; k++) if (cover[k] === WATER || cover[k] === BALLAST || Number.isNaN(H[k]) || campus(x0 + k % nx * cell, z0 + floor(k / nx) * cell) || isIn(settledGround, x0 + k % nx * cell, z0 + floor(k / nx) * cell)) keep[k] = 1;
// Tiles whose riverside lanes were graded from the survey (grade-river-lanes.mjs), with their borders and a crest's reach around them.
for (const { tile } of sites) {
  const [tx, tz] = tile.split('_').map(v => v * 1000);
  for (let k = 0; k < H.length; k++) { const x = x0 + k % nx * cell, z = z0 + floor(k / nx) * cell; if (x > tx - 90 && x < tx + 1090 && z > tz - 90 && z < tz + 1090) keep[k] = 1; }
}
for (const [x, z, ...row] of banpoGrade) for (let i = -3; i < row.length + 3; i++) for (let j = -3; j <= 3; j++) keep[round((z - z0) / cell + j) * nx + round((x - x0) / cell + i)] = 1; // grade-banpo.mjs
setHanBridgePacked(read('public/data/han-river.json').packed);
// The riverside roads keep their headroom below the Han bridges.
for (const b of HAN_BRIDGE_PROFILES) for (const d of b.decks) around(b.x1 + b.ux * d.sA, b.z1 + b.uz * d.sA, b.x1 + b.ux * d.sB, b.z1 + b.uz * d.sB, d.w / 2 + 12, k => { under[k] = 1; });
for (const b of HAN_BRIDGE_PROFILES) for (const d of b.decks) for (const s of [d.sA, d.sB]) for (let a = -30; a <= 30; a += 10) {
  const x = b.x1 + b.ux * (s + a), z = b.z1 + b.uz * (s + a), o = d.w / 2 + 10;
  around(x - b.uz * o, z + b.ux * o, x + b.uz * o, z - b.ux * o, 8, k => { keep[k] = 1; });
}
const meta = read('public/data/landmarks-meta.json').meta, size = new Map(meta.map(m => [m.id, m.r]));
for (const m of [...meta, ...read('public/data/world-static.json').heroLandmarks]) if (Number.isFinite(m.lat)) circle((m.lon - O.lon) * O.kx, (O.lat - m.lat) * O.kz, max(30, min(size.get(m.id) || 0, 180)));
for (const [x, z, r] of await groundPins(ROOT)) { circle(x, z, r); hold(x, z, r); }
const index = (x, z) => round((z - z0) / cell) * nx + round((x - x0) / cell);
{ const v = propTerrainVertices(ROOT); for (let i = 0; i < v.length; i += 2) keep[index(v[i], v[i + 1])] = 1; }
{ // the levee step puts its points back whenever it runs, so they may only rise
  const out = path.join(os.tmpdir(), 'levee-crest.json');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${out}`], { stdio: 'ignore' });
  const v = JSON.parse(fs.readFileSync(out, 'utf8')); for (let i = 0; i < v.length; i += 2) crest[index(v[i], v[i + 1])] = 1;
}

const n = X.length, moved = new Set(), off = new Uint8Array(n);
let kinks = 0;
for (let pass = 0; pass < PASSES; pass++) {
  let y = Float32Array.from(X, (x, s) => ground(x, Z[s])); const was = y.slice();
  // where the elevation data ends there is no ground to follow: the road keeps its last height
  if (!pass) for (let s = 0; s < n; s++) if (Number.isNaN(y[s])) { off[s] = 1; for (const q of next[s]) held[q] = 1; }
  // on the levee the line follows the crest, not the notches between
  const onCrest = Uint8Array.from(X, (x, s) => crest[index(x, Z[s])]);
  for (let r = 0; r < 3; r++) { const u = y.slice(); for (let s = 0; s < n; s++) if (onCrest[s] && !held[s]) for (const q of next[s]) u[s] = max(u[s], y[q]); y = u; }
  for (let r = 0; r < ROUNDS; r++) {
    const u = y.slice();
    for (let s = 0; s < n; s++) if (!held[s] && next[s].length > 1) { let m = 0; for (const q of next[s]) m += y[q]; u[s] = (y[s] + m / next[s].length) / 2; }
    y = u;
  }
  let rough = new Uint8Array(n), found = 0;
  for (let s = 0; s < n; s++) if (next[s].length === 2 && wanted(X[s], Z[s]) && abs(was[next[s][0]] + was[next[s][1]] - 2 * was[s]) / (DS * DS) > KINK) { rough[s] = 1; found++; }
  if (!pass) kinks = found;
  for (let r = 0; r < SPREAD; r++) { const u = rough.slice(); for (let s = 0; s < n; s++) if (rough[s]) for (const q of next[s]) u[q] = 1; rough = u; }
  const sum = new Map();
  for (const [a, b, hw, c] of segs) if (!off[a] && !off[b]) around(X[a], Z[a], X[b], Z[b], hw + SHOULDER, (k, d, t) => {
    if (keep[k]) return;
    const w = 1 / (max(0, d - hw) + 2) ** 4, e = sum.get(k) || sum.set(k, [0, 0, 0, Infinity]).get(k);
    e[0] += w; e[1] += w * (y[a] + (y[b] - y[a]) * t); if (rough[a] || rough[b]) e[2] += w; if (!c) e[3] = min(e[3], max(0, d - hw));
  });
  let changed = 0;
  for (const [k, [w, h, r, edge]] of sum) {
    const to = H[k] + (h / w - H[k]) * r / w;
    const rise = under[k] ? 0 : edge === Infinity ? MOVE : STREET + (BANK - STREET) * max(0, min(1, (street[k] - edge) / NEAR)), fall = under[k] ? UNDER : MOVE;
    if (to - H0[k] > max(FAR, rise) || H0[k] - to > FAR) continue;
    let v = max(H0[k] - fall, min(H0[k] + rise, to)); if (crest[k]) v = max(v, H0[k]);
    if (!Number.isFinite(v)) throw Error('no height at ' + [x0 + k % nx * cell, z0 + floor(k / nx) * cell]);
    if (abs(v - H[k]) < .05) continue;
    H[k] = v; moved.add(k); changed++;
  }
  console.log(`[smooth-road-ground] pass ${pass + 1}: ${found} kinks, ${changed} points moved`);
  if (!changed) break;
}
if (DRY || !moved.size) process.exit(0);
const dirty = new Set();
eachPoint((t, o, k) => { if (moved.has(k)) { const v = round(H[k] * 10); if (v !== t.b.readInt16LE(o)) { t.b.writeInt16LE(v, o); dirty.add(t); } } });
for (const t of dirty) fs.writeFileSync(t.file, t.b);
{ // the far view keeps every so many points of the same ground
  const file = path.join(PUB, overview), b = fs.readFileSync(file), c = b.readUInt16LE(6), ox = b.readFloatLE(8), oz = b.readFloatLE(12), w = b.readUInt16LE(16), h = b.readUInt16LE(18);
  let far = 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = ox + i * c, z = oz + j * c; if ((x - x0) % cell || (z - z0) % cell) continue; const k = index(x, z); if (moved.has(k)) { b.writeInt16LE(round(H[k] * 10), 20 + 2 * (j * w + i)); far++; } }
  fs.writeFileSync(file, b); console.log(`[smooth-road-ground] ${kinks} kinks at the start, ${moved.size} points in ${dirty.size} tiles, ${far} of the far view`);
}
