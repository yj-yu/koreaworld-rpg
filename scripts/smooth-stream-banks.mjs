#!/usr/bin/env node
/**
 * smooth-stream-banks.mjs, Smooth the banks of Seoul's small streams (data step, runtime JS 0 B).
 *
 * Problem: water is a 10 m raster mask (cover 3) and the land vertex next to it keeps its full DEM height, so every
 *   stream bank is a one-cell cliff (4 to 12 m drop in 10 m). Where a stream runs diagonally to the grid the cliff
 *   follows the mask's staircase and the terrain triangles turn it into a sawtooth (불광천, 홍제천, 도림천 ...).
 * Rule (deterministic, idempotent, integer decimetres as stored):
 *   - One world grid from every height tile (halo copies are the same world vertex).
 *   - Water level of a water vertex = its rendered height (runtime whOf: below 5.8 m it is drawn at min(h, 3.2 m)).
 *   - For each land vertex within 60 m of water: S = distance to the nearest water vertex centre minus half a cell
 *     (distance to the mask edge), smoothed with a 3x3 binomial filter over a signed field (water side negative) so the
 *     staircase of the mask does not come back as bumps. Wl = water level of the nearest water vertex.
 *   - Bank profile g(s) above the water level: a gentle toe (0.25 m + 0.05 per metre) up to 6 m from the edge, then a 0.45 slope
 *     (about 24 degrees). Toe vertices (s <= 6 m) are set to the profile (raised at most 2 m); farther vertices are only lowered
 *     (min with the profile), so ground already below it is untouched.
 *   - Runtime (src/streamer.js buildStreamWater) draws the stream surface 0.25 m above the water vertices, so the drawn shoreline is
 *     where that surface meets this profile: the smoothed edge distance S = 0, not the 10 m raster staircase.
 *   - Kept as is: the Han levee of raise-han-levee.mjs (crest line + half width + 54 m, ramp roads near it + 20 m),
 *     vehicle road corridors (class <= 4, not bridges, half width + 5 m) and building footprints (+3 m), so streets
 *     along a stream stay where they are; bridge ends (every bridge road end + 15 m, Han bridge ends + 80 m) and the stream props
 *     of seoul-streams.json (+15 m, they store their heights); community park props of seoul-community-props.json (+12 m); the Han River and other wide water (vertices within 300 m of water that is more
 *     than 150 m from any shore) so the Han riverside parks and the river water mesh are not touched.
 *   - Also kept: land more than 30 m above the water (a mountain valley whose water mask does not match the DEM).
 *   - Water vertices and cover bytes are never changed, so S and Wl depend only on unchanged data and a second run changes nothing.
 * Writes: only changed int16 heights in every tile file that holds the vertex (halo copies included). terrain_overview.bin:
 *   an overview vertex that coincides with a changed vertex and held the same old value gets the new one.
 * Order: after fix-dem-seams, before every bake that reads terrain heights (regen-bldg-derived DEPS).
 * Usage: node scripts/smooth-stream-banks.mjs [--check]   (--check: exit 1 if anything would change)
 */
import fs from 'node:fs';
import path from 'node:path';
import { RFLAG_BRIDGE, decodeChunk } from '../src/chunk-format.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const CHECK = process.argv.includes('--check');
const CELL = 10, R = 6, DELTA = 0.25, TOE_K = 0.05, TOE_W = 6, SLOPE = 0.45, RAISE = 20, DEEP = 15, WIDE = 30, RELIEF = 300;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));

// ── world grid ──
const files = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort();
const tiles = files.map(f => {
  const b = fs.readFileSync(path.join(DIR, f));
  const tx = b.readInt16LE(6), tz = b.readInt16LE(8), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  if (cell !== CELL) throw new Error(`${f}: cell ${cell} is not ${CELL}`);
  return { f, b, n, x0: tx * 1000 - halo * cell, z0: tz * 1000 - halo * cell, dirty: false };
});
let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity;
for (const t of tiles) { gx0 = Math.min(gx0, t.x0); gz0 = Math.min(gz0, t.z0); gx1 = Math.max(gx1, t.x0 + (t.n - 1) * CELL); gz1 = Math.max(gz1, t.z0 + (t.n - 1) * CELL); }
const nx = (gx1 - gx0) / CELL + 1, nz = (gz1 - gz0) / CELL + 1, N = nx * nz;
const H = new Int16Array(N), C = new Uint8Array(N), V = new Uint8Array(N);
for (const t of tiles) {
  const { b, n } = t, co = 16 + n * n * 2, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, g = (oj + j) * nx + oi + i;
    if (!V[g]) { H[g] = b.readInt16LE(16 + q * 2); C[g] = b[co + q]; V[g] = 1; }
  }
}
const W = new Uint8Array(N);
for (let g = 0; g < N; g++) W[g] = V[g] && C[g] === 3 ? 1 : 0;
const wl = g => H[g] < 58 ? Math.min(H[g], 32) : H[g]; // decimetres, same as runtime whOf

// ── chamfer distance (cells, 3-4 weights / 3) from a seed mask ──
function chamfer(seed) {
  const D = new Float32Array(N).fill(1e9);
  for (let g = 0; g < N; g++) if (seed(g)) D[g] = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const g = j * nx + i; let d = D[g];
    if (i > 0) d = Math.min(d, D[g - 1] + 1);
    if (j > 0) { d = Math.min(d, D[g - nx] + 1); if (i > 0) d = Math.min(d, D[g - nx - 1] + 4 / 3); if (i < nx - 1) d = Math.min(d, D[g - nx + 1] + 4 / 3); }
    D[g] = d;
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const g = j * nx + i; let d = D[g];
    if (i < nx - 1) d = Math.min(d, D[g + 1] + 1);
    if (j < nz - 1) { d = Math.min(d, D[g + nx] + 1); if (i < nx - 1) d = Math.min(d, D[g + nx + 1] + 4 / 3); if (i > 0) d = Math.min(d, D[g + nx - 1] + 4 / 3); }
    D[g] = d;
  }
  return D;
}
const inner = chamfer(g => !W[g]);
const nearDeep = chamfer(g => W[g] && inner[g] >= DEEP);

// ── protected cells: vehicle roads and buildings ──
const P = new Uint8Array(N);
const markSeg = (ax, az, bx, bz, pad) => {
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - gx0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + pad - gx0) / CELL));
  const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - gz0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + pad - gz0) / CELL));
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = gx0 + i * CELL, z = gz0 + j * CELL, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= pad) P[j * nx + i] = 1;
  }
};
const pip = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};
const near = new Uint8Array(N); // land within R of water, the only cells worth checking
{
  const nw = chamfer(g => W[g]);
  for (let g = 0; g < N; g++) near[g] = V[g] && !W[g] && nw[g] <= R + 0.5 ? 1 : 0;
}
const nearAt = (x, z) => { const i = Math.round((x - gx0) / CELL), j = Math.round((z - gz0) / CELL); return i >= 0 && j >= 0 && i < nx && j < nz && near[j * nx + i]; };
let nRoads = 0, nBld = 0;
// bridge abutments (Han bridges from han-river.json, every bridge road end) and the stream props of seoul-streams.json (stored heights)
const O = man.origin, toX = lon => (lon - O.lon) * O.kx, toZ = lat => -(lat - O.lat) * O.kz;
const markDisk = (x, z, r) => markSeg(x, z, x, z, r);
const han = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
for (const [, la1, lo1, la2, lo2] of han.bridges) { markDisk(toX(lo1), toZ(la1), 80); markDisk(toX(lo2), toZ(la2), 80); }
setHanBridgePacked(han.packed);
for (const b of HAN_BRIDGE_PROFILES) for (const d of b.decks) for (const se of [d.sA, d.sB]) markSeg(b.x1 + b.ux * (se - 40), b.z1 + b.uz * (se - 40), b.x1 + b.ux * (se + 40), b.z1 + b.uz * (se + 40), b.w * 0.5 + 30);
for (const st of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-streams.json'), 'utf8'))) for (const [la, lo] of [...st.s, ...st.l]) markDisk(toX(lo), toZ(la), 15);
// community park props (seoul-community-props.json) are placed on the ground slope they were audited on: keep their ground (+12 m)
for (const site of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-community-props.json'), 'utf8')))
  for (const v of Object.values(site)) if (Array.isArray(v)) for (const e of v) if (Array.isArray(e) && typeof e[0] === 'number' && typeof e[1] === 'number' && e[0] > 30 && e[0] < 40) markDisk(toX(e[1]), toZ(e[0]), 12);
// Han levee (raise-han-levee.mjs, data/hangang/han-levee.json): crest band and slopes, and the ramp roads that climb it (+20 m)
const LEV = fs.existsSync(path.join(ROOT, 'data/hangang/han-levee.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee.json'), 'utf8')).lines : [];
const levCell = new Set(), lck = (x, z) => Math.floor(x / 150) + ',' + Math.floor(z / 150);
for (const a of LEV) for (let i = 4; i < a.length; i += 3) {
  markSeg(a[i - 3], a[i - 2], a[i], a[i + 1], a[0] + 14 + 40);
  for (const [x, z] of [[a[i - 3], a[i - 2]], [a[i], a[i + 1]]]) for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) levCell.add(lck(x + di * 150, z + dj * 150));
}
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = fs.readFileSync(path.join(DIR, f)), ch = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  for (const r of ch.roads) {
    if (r.flags & RFLAG_BRIDGE) { const p = r.pts, n = p.length; markDisk(p[0], p[1], r.w * 0.5 + 15); markDisk(p[n - 2], p[n - 1], r.w * 0.5 + 15); continue; }
    if (r.c > 5) continue;
    const p = r.pts, ramp = p.some((v, k) => !(k & 1) && levCell.has(lck(v, p[k + 1])));
    if (r.c > 4 && !ramp) continue;
    const pad = r.w * 0.5 + (ramp ? 20 : 5); let hit = false;
    for (let k = 0; k < p.length && !hit; k += 2) hit = nearAt(p[k], p[k + 1]) || nearAt(p[k] + 20, p[k + 1]) || nearAt(p[k] - 20, p[k + 1]) || nearAt(p[k], p[k + 1] + 20) || nearAt(p[k], p[k + 1] - 20);
    if (!hit && p.length > 4) { /* long segments can cross the band without a vertex near it */
      for (let k = 0; k + 3 < p.length && !hit; k += 2) { const L = Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]); for (let s = 0; s < L && !hit; s += CELL) hit = nearAt(p[k] + (p[k + 2] - p[k]) * s / L, p[k + 1] + (p[k + 3] - p[k + 1]) * s / L); }
    } else if (!hit) { const L = Math.hypot(p[2] - p[0], p[3] - p[1]); for (let s = 0; s < L && !hit; s += CELL) hit = nearAt(p[0] + (p[2] - p[0]) * s / L, p[1] + (p[3] - p[1]) * s / L); }
    if (!hit) continue;
    nRoads++;
    for (let k = 0; k + 3 < p.length; k += 2) markSeg(p[k], p[k + 1], p[k + 2], p[k + 3], pad);
  }
  for (const bl of ch.buildings) {
    const p = bl.pts; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let k = 0; k < p.length; k += 2) { x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]); }
    const i0 = Math.max(0, Math.floor((x0 - 3 - gx0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((x1 + 3 - gx0) / CELL));
    const j0 = Math.max(0, Math.floor((z0 - 3 - gz0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((z1 + 3 - gz0) / CELL));
    let any = false;
    for (let j = j0; j <= j1 && !any; j++) for (let i = i0; i <= i1 && !any; i++) any = near[j * nx + i] === 1;
    if (!any) continue;
    nBld++;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = gx0 + i * CELL, z = gz0 + j * CELL;
      let hit = pip(x, z, p);
      for (let k = 0, m = p.length; !hit && k < m; k += 2) {
        const ax = p[k], az = p[k + 1], bx = p[(k + 2) % m], bz = p[(k + 3) % m], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
        hit = Math.hypot(x - ax - t * dx, z - az - t * dz) <= 3;
      }
      if (hit) P[j * nx + i] = 1;
    }
  }
}

// ── signed edge distance S (m) and water level, band only ──
const S = new Float32Array(N).fill(NaN), WL = new Int16Array(N);
const offs = [];
for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) if (di || dj) offs.push([di, dj, Math.hypot(di, dj) * CELL]);
offs.sort((a, b) => a[2] - b[2]);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const g = j * nx + i; if (!V[g]) continue;
  const land = !W[g];
  if (land ? !near[g] : inner[g] > R + 0.5) continue;
  let best = -1, bd = 0, bw = 0;
  for (const [di, dj, d] of offs) {
    if (best >= 0 && d > bd) break;
    const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
    const h = jj * nx + ii; if (!V[h] || (W[h] === 1) !== land) continue;
    if (best < 0 || (land && wl(h) < bw)) { best = h; bd = d; bw = land ? wl(h) : 0; }
  }
  if (best < 0) continue;
  S[g] = land ? bd - CELL / 2 : -(bd - CELL / 2); if (land) WL[g] = bw;
}
const SS = new Float32Array(N).fill(NaN), BIN = [1, 2, 1];
for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
  const g = j * nx + i; if (W[g] || Number.isNaN(S[g])) continue;
  let s = 0, w = 0;
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const v = S[g + dj * nx + di], k = BIN[di + 1] * BIN[dj + 1];
    if (!Number.isNaN(v)) { s += v * k; w += k; }
  }
  SS[g] = s / w;
}

// ── apply the bank profile ──
// g(s): height above the water level at edge distance s. A gentle toe (0.05 per metre from DELTA, the stream surface height
//   the runtime draws above the water vertices) up to TOE_W, then the embankment slope. The runtime water surface (streamer.js
//   buildStreamWater) cuts this smooth profile, so the drawn shoreline follows the smoothed edge distance, not the raster.
const prof = s => s <= TOE_W ? DELTA + TOE_K * s : DELTA + TOE_K * TOE_W + SLOPE * (s - TOE_W);
const list = [];
let maxD = 0, kept = { road: 0, wide: 0, cliff: 0 };
for (let g = 0; g < N; g++) {
  if (W[g] || Number.isNaN(SS[g])) continue;
  const s = SS[g], t = Math.round(WL[g] + prof(Math.max(0, s)) * 10);
  const nh = s <= TOE_W ? (H[g] >= t - RAISE ? t : H[g]) : Math.min(H[g], t);
  if (nh === H[g]) continue;
  if (nearDeep[g] <= WIDE) { kept.wide++; continue; }
  if (H[g] - WL[g] > RELIEF) { kept.cliff++; continue; }
  if (P[g]) { kept.road++; continue; }
  list.push([g, H[g], nh]); maxD = Math.max(maxD, Math.abs(H[g] - nh));
}
for (const [g, , h] of list) H[g] = h;
const changed = new Map(list.map(([g, h0, h1]) => [g, [h0, h1]]));
for (const t of tiles) {
  const { b, n } = t, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = changed.get((oj + j) * nx + oi + i); if (!c) continue;
    b.writeInt16LE(c[1], 16 + (j * n + i) * 2); t.dirty = true;
  }
}
const dirty = tiles.filter(t => t.dirty);

// ── overview: coinciding vertices that held the old value ──
const ovPath = path.join(ROOT, 'public', man.terrain?.overview || 'chunks/terrain_overview.bin'), ov = fs.readFileSync(ovPath);
const ocell = ov.readUInt16LE(6), ox0 = ov.readFloatLE(8), oz0 = ov.readFloatLE(12), onx = ov.readUInt16LE(16), onz = ov.readUInt16LE(18);
let ovChanged = 0;
for (const [g, [h0, h1]] of changed) {
  const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL, fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
  if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
  const o = 20 + (fj * onx + fi) * 2;
  if (ov.readInt16LE(o) !== h0) continue;
  ov.writeInt16LE(h1, o); ovChanged++;
}

console.log(`[smooth-stream-banks] ${list.length} bank vertices reshaped (max change ${(maxD / 10).toFixed(1)} m), kept ${kept.road} under roads or buildings near water (${nRoads} roads, ${nBld} buildings), ${kept.wide} beside the Han or other wide water, ${kept.cliff} on cliffs over 30 m (water mask in a valley), tiles ${dirty.length}/${tiles.length}, overview vertices ${ovChanged}`);
if (process.env.DEBUG_AT) {
  const [x, z] = process.env.DEBUG_AT.split(',').map(Number), ci = Math.round((x - gx0) / CELL), cj = Math.round((z - gz0) / CELL);
  for (let j = cj - 6; j <= cj + 6; j++) { let r = ''; for (let i = ci - 8; i <= ci + 8; i++) { const g = j * nx + i; r += W[g] ? '  ~~ ' : (P[g] ? 'P' : nearDeep[g] <= WIDE ? 'D' : ' ') + String(H[g] / 10 | 0).padStart(3) + (changed.has(g) ? '*' : ' '); } console.log(r); }
}
if (process.env.DEBUG) {
  const hist = {}; for (const [, a, b] of list) { const k = Math.min(20, Math.floor((a - b) / 20) * 2); hist[k] = (hist[k] || 0) + 1; }
  console.log(hist);
  const O = man.origin;
  for (const [g, a, b] of list.filter(r => r[1] - r[2] > 300).slice(0, 4000).filter((_, i) => i % 300 === 0)) { const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL; console.log((O.lat - z / O.kz).toFixed(5), (O.lon + x / O.kx).toFixed(5), a / 10, b / 10, WL[g] / 10); }
}
if (CHECK) {
  if (list.length) { console.error('[smooth-stream-banks] --check: stream banks not smoothed, run node scripts/smooth-stream-banks.mjs'); process.exit(1); }
  console.log('[smooth-stream-banks] --check: clean');
} else if (list.length) {
  for (const t of dirty) fs.writeFileSync(path.join(DIR, t.f), t.b);
  if (ovChanged) fs.writeFileSync(ovPath, ov);
} else console.log('[smooth-stream-banks] no change');
