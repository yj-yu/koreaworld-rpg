#!/usr/bin/env node
/**
 * smooth-road-profiles.mjs, grade the ground under ground roads to a smooth profile (data step, runtime JS 0 B).
 *
 * Problem: the worker drapes every road on the 10 m terrain, so a road rolls with every DEM bump (embankment toes, building pads,
 *   survey noise) and leans sideways where the ground does. Real roads are graded: the long profile changes slowly and the cross
 *   section is level apart from a small crossfall (user report 2026-12-12, Noryangjin near Nodeul station: lanes under the
 *   Olympic-daero ramps waved up and down and leaned up to 47 %).
 * Rule:
 *   1. Collinear same-class ground roads (c <= MAXC, not bridges, not explicit low bridges) are chained and sampled every STEP m.
 *      Target elevation uses centerline height (or levee-safe bilinear floor on Han levees, or min(c,l,r) on low streets beside levees),
 *      smoothed along the chain with a 1st-order local linear Gaussian (LOESS, estimated sigmas SIG[c]) to preserve straight grades at ends.
 *   2. Terrain vertices within half width + innerPad (6.5 m for c0..c2, 5.5 m for c3..c4) or supporting the 10 m carriageway cell corners
 *      take that smoothed profile with class-priority weights CLASS_W; past that the ground keeps its cross shape smoothed along the road,
 *      fading out over BAND m. Crest-enclosed false low vertices are filtered, and a 2-cell Han ramp-join collar is locked.
 *   3. Kept: ground under road structures (+12 m), stream props (+15 m), community park props (+12 m) and propTerrainVertices squares.
 *      Never below a Han levee or ramp profile (raise-han-levee --protect-out --protect-h), never above Hangang underpass ceilings
 *      (crossingCeiling). Under building footprints + 1 m changes are clamped to CAP_BLD (skipping > BLD_SKIP); free vertices clamp to
 *      CAP_IN / CAP_OUT (skipping > CLIFF_SKIP). Hero landmark and campus zones and water cells stay unchanged.
 *   4. Passes (default 4, junction heights settle), each pass from the ground the previous one left.
 * Writes int16 heights in all tile copies and coinciding terrain_overview.bin vertices.
 * Afterwards: grade-han-crossing, raise-han-levee --check, grade-road-terrain, resnap-baked-ground (--from commit before),
 *   build-han-bridges (if bridge landings moved), build-playgrounds, fix-stream-crossings --check, audits.
 * Bumpiness metric (printed before and after, and the --check limits): per km of ground road, centreline samples more than BUMP m
 *   off the 45 m running mean (bumpPerKm, intBumpPerKm, linear-detrended curvBumpPerKm), and samples whose cross slope over the road
 *   width exceeds XS (xsPerKm overall, artXsPerKm for c1..c3).
 * Usage: node scripts/smooth-road-profiles.mjs [--check] [--lim-bump=N] [--lim-xs=N] [--lim-curv=N] [--lim-art-xs=N] [--near=lat,lon,r] [--passes=N] [--audit]
 * Use local NGII A2 grade estimates instead of Gaussian smoothing with --hd=raw/ngii-hdmap.
 * The input is the four Seoul seoul-links-0N.geojson.gz files, in WGS84.
 * --near clips HD edits to the disk while still reading fixed neighbours.
 * Example: --hd=raw/ngii-hdmap --near=37.549646,126.885636,25 --preview
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import './lib/world-static.mjs';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_EXPLICIT } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';
import { crossingCeiling } from './lib/han-crossing.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const A = process.argv, arg = k => A.find(a => a.startsWith(`--${k}=`))?.split('=')[1], CHECK = A.includes('--check'), AUDIT = CHECK || A.includes('--audit');
const hd = arg('hd');
// Estimated civil-grading parameters on the 10 m DEM grid (model approximations, not field surveys)
const CELL = 10, MAXC = 4, STEP = 4, BAND = 8, PASSES = +(arg('passes') ?? 4);
const CAP_IN = 3.5, CAP_OUT = 1.8, CAP_LOW = 9, CAP_BLD = 1.0, CLIFF_SKIP = 5.5, BLD_SKIP = 3.5;
const SIG = [32, 28, 22, 18, 16]; // Estimated Gaussian sigma (m) by road class c0..c4
const CLASS_W = [16, 8, 4, 2, 1]; // Estimated class-priority weights so arterials govern junctions over side alleys
const BUMP = .25, XS = .08;
const LIM_BUMP = +(arg('lim-bump') ?? 12), LIM_XS = +(arg('lim-xs') ?? 30);
const LIM_CURV = arg('lim-curv') != null ? +arg('lim-curv') : Infinity;
const LIM_ART_XS = arg('lim-art-xs') != null ? +arg('lim-art-xs') : Infinity;
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
let area = null;
if (arg('near')) { const [la, lo, r = 600] = arg('near').split(',').map(Number); area = [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r]; }

// ── world vertex grid (decimetres), like grade-road-terrain ──
const files = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort();
const tiles = new Map();
for (const f of files) {
  const b = fs.readFileSync(path.join(DIR, f));
  const tx = b.readInt16LE(6), tz = b.readInt16LE(8), cell = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  if (cell !== CELL) throw new Error(`${f}: cell ${cell} is not ${CELL}`);
  tiles.set(tx + ',' + tz, { f, b, n, x0: tx * 1000 - halo * cell, z0: tz * 1000 - halo * cell, dirty: false });
}
let gx0 = Infinity, gz0 = Infinity, gx1 = -Infinity, gz1 = -Infinity;
for (const t of tiles.values()) { gx0 = Math.min(gx0, t.x0); gz0 = Math.min(gz0, t.z0); gx1 = Math.max(gx1, t.x0 + (t.n - 1) * CELL); gz1 = Math.max(gz1, t.z0 + (t.n - 1) * CELL); }
const nx = (gx1 - gx0) / CELL + 1, nz = (gz1 - gz0) / CELL + 1, N = nx * nz;
const H = new Int16Array(N), C = new Uint8Array(N).fill(255), V = new Uint8Array(N);
for (const t of tiles.values()) {
  const { b, n } = t, co = 16 + n * n * 2, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, g = (oj + j) * nx + oi + i;
    if (!V[g]) { H[g] = b.readInt16LE(16 + q * 2); C[g] = b[co + q]; V[g] = 1; }
  }
}
const H0 = H.slice();
const gIdx = (x, z) => { const i = Math.round((x - gx0) / CELL), j = Math.round((z - gz0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
// ground height (m), bilinear on the vertex grid
const hAt = (x, z) => {
  const fx = (x - gx0) / CELL, fz = (z - gz0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return NaN;
  const u = fx - i, v = fz - j, o = j * nx + i;
  if (!V[o] || !V[o + 1] || !V[o + nx] || !V[o + nx + 1]) return NaN;
  return (H[o] * (1 - u) * (1 - v) + H[o + 1] * u * (1 - v) + H[o + nx] * (1 - u) * v + H[o + nx + 1] * u * v) / 10;
};

// ── roads and buildings ──
const pip = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) s = !s; } return s; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return [Math.hypot(x - ax - t * dx, z - az - t * dz), t]; };
const keep = new Uint8Array(N), bld = new Uint8Array(N), roads = [], seen = new Set(), decks = [];
let nB = 0;
for (const ck of Object.keys(man.chunks)) {
  const p = path.join(DIR, `c_${ck.replace(',', '_')}.bin`);
  if (!fs.existsSync(p)) continue;
  const c = decodeChunk(ab(fs.readFileSync(p)));
  for (const r of c.roads) {
    if (r.flags & (RFLAG_BRIDGE | RFLAG_EXPLICIT)) decks.push(r);
    if (r.c > MAXC || (r.flags & (RFLAG_BRIDGE | RFLAG_EXPLICIT)) || r.pts.length < 4) continue;
    const sig = r.c + ':' + r.w + ':' + Array.from(r.pts, v => Math.round(v * 2)).join(',');
    if (seen.has(sig)) continue;
    seen.add(sig); roads.push(r);
  }
  for (const b of c.buildings) {
    const p = b.pts; if (p.length < 6) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    for (let j = Math.max(0, Math.floor((z0 - 1 - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z1 + 1 - gz0) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((x0 - 1 - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x1 + 1 - gx0) / CELL)); i++) {
        const x = gx0 + i * CELL, z = gz0 + j * CELL;
        let hit = pip(x, z, p);
        for (let k = 0, n = p.length; !hit && k < n; k += 2) hit = segD(x, z, p[k], p[k + 1], p[(k + 2) % n], p[(k + 3) % n])[0] <= 1;
        if (hit) bld[j * nx + i] = 1;
      }
    nB++;
  }
}
const inArea = r => !area || r.pts.some((v, i) => !(i & 1) && Math.hypot(v - area[0], r.pts[i + 1] - area[1]) < area[2]);
// A long link can cross a small HD target disk with both ends outside.
// Include adjacent fixed anchors, then clip the movable vertices below.
const work = hd && area ? roads.filter(r => {
  for (let i=2, p=r.pts; i<p.length; i+=2)
    if (segD(area[0],area[1],p[i-2],p[i-1],p[i],p[i+1])[0] <= area[2]+r.w/2+20) return true;
  return false;
}) : roads.filter(inArea);

// centreline samples every STEP m: [x, z, s, ux, uz]
function samples(r, step) {
  const P = r.pts, S = [];
  let s = 0;
  for (let i = 2; i < P.length; i += 2) {
    const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (L < 1e-3) continue;
    const m = Math.max(1, Math.ceil(L / step)), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let q = S.length ? 1 : 0; q <= m; q++) S.push([ax + (bx - ax) * q / m, az + (bz - az) * q / m, s + L * q / m, ux, uz]);
    s += L;
  }
  return S;
}

// ── bumpiness metric ──
function audit(list) {
  let km = 0, bump = 0, intBump = 0, curvBump = 0, xs = 0;
  const cls = Array.from({ length: MAXC + 1 }, () => ({ km: 0, bump: 0, intBump: 0, curvBump: 0, xs: 0 }));
  for (const r of list) {
    const S = samples(r, 3);
    if (S.length < 3) continue;
    const h = S.map(([x, z]) => hAt(x, z));
    if (h.some(Number.isNaN)) continue;
    const rkm = S.at(-1)[2] / 1000;
    km += rkm;
    const bc = cls[r.c];
    if (bc) bc.km += rkm;
    for (let i = 0; i < S.length; i++) {
      let s = 0, c = 0, s1 = 0, s2 = 0, y1 = 0;
      const si = S[i][2];
      for (let j = Math.max(0, i - 7); j <= Math.min(S.length - 1, i + 7); j++) {
        const dx = S[j][2] - si, hj = h[j];
        s += hj; c++; s1 += dx; s2 += dx * dx; y1 += dx * hj;
      }
      if (c >= 8) {
        if (Math.abs(h[i] - s / c) > BUMP) {
          bump++;
          if (bc) bc.bump++;
          if (i >= 7 && i <= S.length - 8) { intBump++; if (bc) bc.intBump++; }
        }
        const det = c * s2 - s1 * s1;
        const pred = det > 1e-4 ? (s2 * s - s1 * y1) / det : s / c;
        if (Math.abs(h[i] - pred) > BUMP) { curvBump++; if (bc) bc.curvBump++; }
      }
      const [x, z, , ux, uz] = S[i], hw = r.w / 2, l = hAt(x - uz * hw, z + ux * hw), rr = hAt(x + uz * hw, z - ux * hw);
      if (Math.abs(l - rr) / r.w > XS) { xs++; if (bc) bc.xs++; }
    }
  }
  const artKm = cls[1].km + cls[2].km + cls[3].km;
  const artXs = cls[1].xs + cls[2].xs + cls[3].xs;
  const byClass = {};
  for (let c = 0; c <= MAXC; c++) {
    const o = cls[c];
    if (o.km <= 0) continue;
    byClass[`c${c}`] = {
      km: +o.km.toFixed(1),
      bumpPerKm: +(o.bump / o.km).toFixed(2),
      intBumpPerKm: +(o.intBump / o.km).toFixed(2),
      curvBumpPerKm: +(o.curvBump / o.km).toFixed(2),
      xsPerKm: +(o.xs / o.km).toFixed(2),
    };
  }
  return {
    km: +km.toFixed(1),
    bumpSamples: bump,
    xsSamples: xs,
    bumpPerKm: +(bump / km).toFixed(2),
    xsPerKm: +(xs / km).toFixed(2),
    intBumpPerKm: +(intBump / km).toFixed(2),
    curvBumpPerKm: +(curvBump / km).toFixed(2),
    artXsPerKm: artKm > 0 ? +(artXs / artKm).toFixed(2) : 0,
    byClass,
  };
}
const fmtAudit = a => { const { byClass, ...rest } = a; return { summary: JSON.stringify(rest), classes: JSON.stringify(byClass) }; };
const before = audit(work), bf = fmtAudit(before);
console.log(`[smooth-road-profiles] classes before: ${bf.classes}`);
console.log(`[smooth-road-profiles] ${work.length} ground roads (c<=${MAXC}), ${nB} buildings; before: ${bf.summary}`);
if (AUDIT) {
  if (CHECK && (before.bumpPerKm > LIM_BUMP || before.xsPerKm > LIM_XS || before.curvBumpPerKm > LIM_CURV || before.artXsPerKm > LIM_ART_XS)) {
    console.error(`[smooth-road-profiles] --check: bumpy roads (limits bump ${LIM_BUMP}, xs ${LIM_XS}, curv ${LIM_CURV}, artXs ${LIM_ART_XS} per km), run node scripts/smooth-road-profiles.mjs`);
    process.exit(1);
  }
  process.exit(0);
}

// levee and ramp vertices never go below the levee profile (raise-han-levee would raise them back); hero landmarks and campus zones keep their own ground
const floorArr = new Int16Array(N).fill(-32768);
{
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-protect-h.json');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`, '--protect-h'], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --protect-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  for (let i = 0; i < P.length; i += 3) { const g = gIdx(P[i], P[i + 1]); if (g >= 0 && P[i + 2] > floorArr[g]) floorArr[g] = P[i + 2]; }
}
// street vertices the levee profile had raised beside a street that does not climb it (raise-han-levee --low-out): levelled with the street
const lowArr = new Uint8Array(N);
if (!hd) {
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-low.json');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--low-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --low-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  for (let i = 0; i < P.length; i += 2) { const g = gIdx(P[i], P[i + 1]); if (g >= 0) lowArr[g] = 1; }
  // Filter out crest-enclosed false low vertices (>= 3 cardinal neighbors on levee floor at or above H0)
  for (let g = 0; g < N; g++) {
    if (!lowArr[g]) continue;
    const gi = g % nx, gj = (g - gi) / nx, hg = H0[g];
    let hiN = 0;
    if (gi > 0 && floorArr[g - 1] > -32768 && H0[g - 1] >= hg) hiN++;
    if (gi < nx - 1 && floorArr[g + 1] > -32768 && H0[g + 1] >= hg) hiN++;
    if (gj > 0 && floorArr[g - nx] > -32768 && H0[g - nx] >= hg) hiN++;
    if (gj < nz - 1 && floorArr[g + nx] > -32768 && H0[g + nx] >= hg) hiN++;
    if (hiN >= 3) lowArr[g] = 0;
  }
}
// 2-cell Han ramp-join collar: keep levee floor vertices within Manhattan distance <= 2 of lowArr unchanged.
// Also prevent any vertex within 2 cells (Chebyshev) of floorArr from lowering below H0 (stops raise-han-levee ramp
// Dijkstra from extending past existing ramp feet) and prevent 1-cell neighbors of rampLock from rising above H0.
const rampLock = new Uint8Array(N), leveeNoLower = new Uint8Array(N), leveeNoRaise = new Uint8Array(N);
if (!hd) {
  for (let g = 0; g < N; g++) {
    if (floorArr[g] > -32768) {
      const gi = g % nx, gj = (g - gi) / nx;
      for (let dj = -2; dj <= 2; dj++) {
        const nj = gj + dj;
        if (nj < 0 || nj >= nz) continue;
        for (let di = -2; di <= 2; di++) {
          const ni = gi + di;
          if (ni < 0 || ni >= nx) continue;
          const q = nj * nx + ni;
          leveeNoLower[q] = 1;
        }
      }
    }
    if (!lowArr[g]) continue;
    const gi = g % nx, gj = (g - gi) / nx;
    for (let dj = -2; dj <= 2; dj++) {
      const nj = gj + dj;
      if (nj < 0 || nj >= nz) continue;
      const rem = 2 - Math.abs(dj);
      for (let di = -rem; di <= rem; di++) {
        const ni = gi + di;
        if (ni < 0 || ni >= nx) continue;
        const q = nj * nx + ni;
        if (floorArr[q] > -32768) rampLock[q] = 1;
      }
    }
  }
  for (let g = 0; g < N; g++) {
    if (!rampLock[g]) continue;
    const gi = g % nx, gj = (g - gi) / nx;
    for (let dj = -1; dj <= 1; dj++) {
      const nj = gj + dj;
      if (nj < 0 || nj >= nz) continue;
      for (let di = -1; di <= 1; di++) {
        const ni = gi + di;
        if (ni < 0 || ni >= nx) continue;
        leveeNoRaise[nj * nx + ni] = 1;
      }
    }
  }
}
// Hangang Bridge underpass ceiling surface (never raise vertices above crossing ceilings)
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
const ceilAt = crossingCeiling(hanData);

// things that store their own heights keep the ground under them: road structures (footbridges, stairs, tunnel portals,
// underpass ramps: road-structures.bin, +12 m), Han bridge landings (han-river.json, 35 m), stream stepping stones and lamps
// (seoul-streams.json, +15 m), community park props (seoul-community-props.json, +12 m), and exact propTerrainVertices squares
const keepS = new Uint8Array(N); // stream and community props only (--restore-from ... --props-only)
const markDisk = (x, z, r, M = keep) => {
  for (let j = Math.max(0, Math.floor((z - r - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z + r - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((x - r - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x + r - gx0) / CELL)); i++)
      if (Math.hypot(gx0 + i * CELL - x, gz0 + j * CELL - z) <= r) { keep[j * nx + i] = 1; M[j * nx + i] = 1; }
};
for (const p of hanData.packed || []) {
  const [, , x0, z0, ux, uz] = p;
  for (let off = 8; off + 6 < p.length; off += 7) {
    const sA = p[off + 1], sB = p[off + 5];
    markDisk(x0 + sA * ux, z0 + sA * uz, 35);
    markDisk(x0 + sB * ux, z0 + sB * uz, 35);
  }
}
{
  const b = fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin')), dv = new DataView(ab(b));
  for (let k = 0, n = dv.getUint32(4, true), o = 8; k < n; k++) {
    const m = dv.getUint16(o + 2, true), w = dv.getUint8(o + 1) / 10; o += 4;
    let px = null, pz = null;
    for (let i = 0; i < m; i++, o += 10) {
      const x = dv.getInt32(o, true) / 10, z = dv.getInt32(o + 4, true) / 10;
      if (px === null) markDisk(x, z, w / 2 + 12);
      else for (let q = 1, L = Math.hypot(x - px, z - pz), c = Math.max(1, Math.ceil(L / 5)); q <= c; q++) markDisk(px + (x - px) * q / c, pz + (z - pz) * q / c, w / 2 + 12);
      px = x; pz = z;
    }
  }
  const toX = lon => (lon - O.lon) * O.kx, toZ = lat => -(lat - O.lat) * O.kz;
  for (const st of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-streams.json'), 'utf8'))) for (const [la, lo] of [...st.s, ...st.l]) markDisk(toX(lo), toZ(la), 15, keepS);
  for (const site of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-community-props.json'), 'utf8')))
    for (const v of Object.values(site)) if (Array.isArray(v)) for (const e of v) if (Array.isArray(e) && typeof e[0] === 'number' && typeof e[1] === 'number' && e[0] > 30 && e[0] < 40) markDisk(toX(e[1]), toZ(e[0]), 12, keepS);
  const propPts = propTerrainVertices(ROOT);
  for (let i = 0; i < propPts.length; i += 2) {
    const g = gIdx(propPts[i], propPts[i + 1]);
    if (g >= 0) { keep[g] = 1; keepS[g] = 1; }
  }
}
// --restore-from=<dir with older height tiles>: put the kept vertices back to that ground (after a run without these keeps)
if (arg('restore-from')) {
  const RD = arg('restore-from'), K = A.includes('--props-only') ? keepS : keep;
  let n = 0;
  const restored = new Map();
  for (const t of tiles.values()) {
    const p = path.join(RD, t.f); if (!fs.existsSync(p)) continue;
    const ob = fs.readFileSync(p), { b, n: tn } = t, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
    for (let j = 0; j < tn; j++) for (let i = 0; i < tn; i++) {
      const g = (oj + j) * nx + oi + i, o = 16 + (j * tn + i) * 2;
      const rh = ob.readInt16LE(o);
      if (K[g] && b.readInt16LE(o) !== rh) { b.writeInt16LE(rh, o); t.dirty = true; n++; restored.set(g, rh); }
    }
  }
  const dirtyT = [...tiles.values()].filter(t => t.dirty);
  for (const t of dirtyT) fs.writeFileSync(path.join(DIR, t.f), t.b);
  const ovPath = path.join(ROOT, 'public', man.terrain?.overview || 'chunks/terrain_overview.bin');
  let ovChanged = 0;
  if (fs.existsSync(ovPath) && restored.size) {
    const ovBuf = fs.readFileSync(ovPath);
    const rdOvPath = path.join(RD, 'terrain_overview.bin');
    const rdOvBuf = fs.existsSync(rdOvPath) ? fs.readFileSync(rdOvPath) : null;
    const ocell = ovBuf.readUInt16LE(6), ox0 = ovBuf.readFloatLE(8), oz0 = ovBuf.readFloatLE(12), onx = ovBuf.readUInt16LE(16), onz = ovBuf.readUInt16LE(18);
    for (const [g, rh] of restored) {
      const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL, fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
      if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
      const o = 20 + (fj * onx + fi) * 2;
      const target = rdOvBuf ? rdOvBuf.readInt16LE(o) : (ovBuf.readInt16LE(o) === H[g] ? rh : ovBuf.readInt16LE(o));
      if (ovBuf.readInt16LE(o) !== target) { ovBuf.writeInt16LE(target, o); ovChanged++; }
    }
    if (ovChanged) fs.writeFileSync(ovPath, ovBuf);
  }
  console.log(`[smooth-road-profiles] restored ${n} kept vertex copies in ${dirtyT.length} tiles, ${ovChanged} overview vertices from ${RD}`);
  process.exit(0);
}
// Bbox-rasterize heroEx, inline hero facade landmarks, and zonePolys ONCE into blocked array
const heroEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS), zonePolys = (man.zones || []).filter(z => z.poly?.length >= 6).map(z => z.poly);
const blocked = new Uint8Array(N);
for (const e of heroEx) {
  const rad = e.r + (e.margin || 0) + 4;
  for (let j = Math.max(0, Math.floor((e.z - rad - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((e.z + rad - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((e.x - rad - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((e.x + rad - gx0) / CELL)); i++)
      if (inHeroLandmarkExclusion(e, gx0 + i * CELL, gz0 + j * CELL, 4)) blocked[j * nx + i] = 1;
}
for (const m of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), 'utf8')).meta || []) {
  if (!m.inline || !Number.isFinite(m.lat) || !Number.isFinite(m.lon)) continue;
  const mx = (m.lon - O.lon) * O.kx, mz = -(m.lat - O.lat) * O.kz, rad = 100;
  for (let j = Math.max(0, Math.floor((mz - rad - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((mz + rad - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((mx - rad - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((mx + rad - gx0) / CELL)); i++)
      if (Math.hypot(gx0 + i * CELL - mx, gz0 + j * CELL - mz) <= rad) blocked[j * nx + i] = 1;
}
for (const P of zonePolys) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let k = 0; k < P.length; k += 2) { x0 = Math.min(x0, P[k]); x1 = Math.max(x1, P[k]); z0 = Math.min(z0, P[k + 1]); z1 = Math.max(z1, P[k + 1]); }
  for (let j = Math.max(0, Math.floor((z0 - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z1 - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((x0 - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x1 - gx0) / CELL)); i++)
      if (pip(gx0 + i * CELL, gz0 + j * CELL, P)) blocked[j * nx + i] = 1;
}
const zonesDir = path.join(ROOT, 'public/zones');
if (fs.existsSync(zonesDir)) {
  for (const f of fs.readdirSync(zonesDir).filter(x => x.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(zonesDir, f), 'utf8'));
    if (!Array.isArray(doc.relief)) continue;
    const [, rn, rnz, rgx, rgz, rcell] = doc.relief;
    const x0 = rgx, x1 = rgx + (rn - 1) * rcell, z0 = rgz, z1 = rgz + (rnz - 1) * rcell;
    for (let j = Math.max(0, Math.floor((z0 - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z1 - gz0) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((x0 - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x1 - gx0) / CELL)); i++)
        blocked[j * nx + i] = 1;
  }
}
// Never raise terrain above H0 directly under elevated bridge/viaduct decks or Han rail bridges
if (!hd) {
  for (const r of decks) {
    const rad = r.w / 2 + 12;
    for (const [x, z] of samples(r, 8)) {
      for (let j = Math.max(0, Math.floor((z - rad - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z + rad - gz0) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((x - rad - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x + rad - gx0) / CELL)); i++)
          if (Math.hypot(gx0 + i * CELL - x, gz0 + j * CELL - z) <= rad) leveeNoRaise[j * nx + i] = 1;
    }
  }
  for (const lines of Object.values(hanData.rail || {})) for (const line of lines) for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1], [bx, bz] = line[k], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 8));
    for (let q = 0; q <= m; q++) {
      const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, rad = 15;
      for (let j = Math.max(0, Math.floor((z - rad - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z + rad - gz0) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((x - rad - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x + rad - gx0) / CELL)); i++)
          if (Math.hypot(gx0 + i * CELL - x, gz0 + j * CELL - z) <= rad) leveeNoRaise[j * nx + i] = 1;
    }
  }
}

// Stitch collinear same-class ground roads into continuous chains for profile smoothing
function chainRoads(list) {
  const n = list.length, epX = new Float64Array(n * 2), epZ = new Float64Array(n * 2);
  const epUx = new Float64Array(n * 2), epUz = new Float64Array(n * 2), epOk = new Uint8Array(n * 2);
  const grid = new Map();
  const key = (ix, iz) => ix * 1000003 + iz;
  for (let ri = 0; ri < n; ri++) {
    const P = list[ri].pts, m = P.length;
    if (m < 4) continue;
    // Start endpoint (2*ri): unit vector pointing INTO polyline
    const sx = P[0], sz = P[1];
    epX[ri * 2] = sx; epZ[ri * 2] = sz;
    for (let k = 2; k < m; k += 2) {
      const dx = P[k] - sx, dz = P[k + 1] - sz, L = Math.hypot(dx, dz);
      if (L >= 0.05 || k === m - 2) {
        if (L > 1e-4) { epUx[ri * 2] = dx / L; epUz[ri * 2] = dz / L; epOk[ri * 2] = 1; }
        break;
      }
    }
    // End endpoint (2*ri + 1): unit vector pointing INTO polyline
    const ex = P[m - 2], ez = P[m - 1];
    epX[ri * 2 + 1] = ex; epZ[ri * 2 + 1] = ez;
    for (let k = m - 4; k >= 0; k -= 2) {
      const dx = P[k] - ex, dz = P[k + 1] - ez, L = Math.hypot(dx, dz);
      if (L >= 0.05 || k === 0) {
        if (L > 1e-4) { epUx[ri * 2 + 1] = dx / L; epUz[ri * 2 + 1] = dz / L; epOk[ri * 2 + 1] = 1; }
        break;
      }
    }
    for (const ep of [ri * 2, ri * 2 + 1]) {
      if (!epOk[ep]) continue;
      const k = key(Math.floor(epX[ep]), Math.floor(epZ[ep]));
      let bucket = grid.get(k);
      if (!bucket) grid.set(k, bucket = []);
      bucket.push(ep);
    }
  }
  const edges = [];
  for (let a = 0; a < n * 2; a++) {
    if (!epOk[a]) continue;
    const ra = a >> 1, rA = list[ra], ax = epX[a], az = epZ[a], ix = Math.floor(ax), iz = Math.floor(az);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const bucket = grid.get(key(ix + dx, iz + dz));
      if (!bucket) continue;
      for (const b of bucket) {
        if (b <= a) continue;
        const rb = b >> 1;
        if (rb === ra) continue;
        const rB = list[rb];
        if (rA.c !== rB.c || Math.abs(rA.w - rB.w) > 3) continue;
        const dist = Math.hypot(ax - epX[b], az - epZ[b]);
        if (dist > 0.5) continue;
        const dot = -(epUx[a] * epUx[b] + epUz[a] * epUz[b]);
        if (dot > 0.7) edges.push([dot - 0.01 * Math.abs(rA.w - rB.w) - 0.01 * dist, a, b]);
      }
    }
  }
  edges.sort((p, q) => q[0] - p[0]);
  const mate = new Int32Array(n * 2).fill(-1);
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i][1], b = edges[i][2];
    if (mate[a] === -1 && mate[b] === -1) { mate[a] = b; mate[b] = a; }
  }
  const revPts = P => {
    const out = new Float64Array(P.length);
    for (let i = 0, j = P.length - 2; i < P.length; i += 2, j -= 2) { out[i] = P[j]; out[i + 1] = P[j + 1]; }
    return out;
  };
  const used = new Uint8Array(n), chains = [];
  const trace = startEp => {
    let ri = startEp >> 1, enterEnd = startEp & 1;
    const segs = [], cls = list[ri].c;
    while (!used[ri]) {
      used[ri] = 1;
      const r = list[ri];
      segs.push({ pts: enterEnd ? revPts(r.pts) : r.pts, hw: r.w / 2 });
      const nextEp = mate[(ri << 1) | (enterEnd ^ 1)];
      if (nextEp === -1) break;
      ri = nextEp >> 1; enterEnd = nextEp & 1;
    }
    chains.push({ c: cls, segs });
  };
  for (let ri = 0; ri < n; ri++) {
    if (used[ri]) continue;
    if (mate[ri * 2] === -1) trace(ri * 2);
    else if (mate[ri * 2 + 1] === -1) trace(ri * 2 + 1);
  }
  for (let ri = 0; ri < n; ri++) if (!used[ri]) trace(ri * 2);
  return chains;
}
function chainSamples(ch, step) {
  const S = [];
  let s = 0;
  for (const seg of ch.segs) {
    const P = seg.pts, hw = seg.hw;
    for (let i = 2; i < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-3) continue;
      const m = Math.max(1, Math.ceil(L / step)), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let q = S.length ? 1 : 0; q <= m; q++) S.push([ax + (bx - ax) * q / m, az + (bz - az) * q / m, s + L * q / m, ux, uz, hw]);
      s += L;
    }
  }
  return S;
}
// Bilinear average of levee floor corners in the containing 10 m cell (m), or NaN if none
const floorAt = (x, z) => {
  const fx = (x - gx0) / CELL, fz = (z - gz0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return NaN;
  const u = fx - i, v = fz - j, o = j * nx + i;
  let sw = 0, sh = 0;
  let f = floorArr[o]; if (f > -32768) { const w = (1 - u) * (1 - v); sh += f * w; sw += w; }
  f = floorArr[o + 1]; if (f > -32768) { const w = u * (1 - v); sh += f * w; sw += w; }
  f = floorArr[o + nx]; if (f > -32768) { const w = (1 - u) * v; sh += f * w; sw += w; }
  f = floorArr[o + nx + 1]; if (f > -32768) { const w = u * v; sh += f * w; sw += w; }
  return sw > 0 ? sh / (sw * 10) : NaN;
};
const cellHasLow = (x, z) => {
  const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL);
  if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return false;
  const o = j * nx + i;
  return !!(lowArr[o] | lowArr[o + 1] | lowArr[o + nx] | lowArr[o + nx + 1]);
};

const changedAll = new Set();

const t0 = Date.now();
if (hd) {
  const { gradeHd } = await import('./lib/grade-hd.mjs');
  for (const r of decks) for (const [x,z] of samples(r, 5)) markDisk(x,z,r.w/2+16);
  const floorCompat = { has: g => floorArr[g] > -32768, get: g => floorArr[g] > -32768 ? floorArr[g] : undefined };
  gradeHd({ dir:hd, root:ROOT, overview:man.terrain.overview, area, O, H, H0, C, V, nx, gx0, gz0, gIdx, work, samples, keep, bld, blocked: g => !!blocked[g], floor: floorCompat, changedAll });
} else {
  const chains = chainRoads(work);
  console.log(`[smooth-road-profiles] chained ${work.length} roads into ${chains.length} chains (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const sumWT = new Float64Array(N), sumW = new Float64Array(N), maxF = new Float32Array(N), minD = new Float32Array(N);
  const touchedStamp = new Int32Array(N), touched = [];
  const bestStamp = new Int32Array(N), supStamp = new Int32Array(N);
  const bestD = new Float32Array(N), bestY = new Float32Array(N), bestOff = new Float32Array(N), bestHw = new Float32Array(N);
  const bestK = new Int32Array(N), bestT = new Float32Array(N);
  const roadVerts = [];
  let curStamp = 0;

  const stampCell = (px, pz, stamp) => {
    const ci = Math.floor((px - gx0) / CELL), cj = Math.floor((pz - gz0) / CELL);
    if (ci < 0 || cj < 0 || ci >= nx - 1 || cj >= nz - 1) return;
    const o = cj * nx + ci;
    supStamp[o] = stamp; supStamp[o + 1] = stamp; supStamp[o + nx] = stamp; supStamp[o + nx + 1] = stamp;
  };

  for (let pass = 1; pass <= PASSES; pass++) {
    touched.length = 0;
    for (let ci = 0; ci < chains.length; ci++) {
      const r = chains[ci];
      const S = chainSamples(r, STEP);
      if (S.length < 2) continue;
      const slen = S.length;
      const h = new Float64Array(slen);
      let valid = true;
      for (let i = 0; i < slen; i++) {
        const [x, z, , ux, uz, hw] = S[i];
        const lx = x - uz * hw, lz = z + ux * hw, rx = x + uz * hw, rz = z - ux * hw;
        const hc = hAt(x, z), hl = hAt(lx, lz), hr = hAt(rx, rz);
        if (Number.isNaN(hc) || Number.isNaN(hl) || Number.isNaN(hr)) { valid = false; break; }
        if (r.c > 0 && (cellHasLow(x, z) || cellHasLow(lx, lz) || cellHasLow(rx, rz))) {
          h[i] = Math.min(hc, hl, hr);
        } else {
          const fl = floorAt(x, z);
          h[i] = Number.isFinite(fl) && Math.abs(hc - fl) < 2.5 ? Math.max(hc, fl) : hc;
        }
      }
      if (!valid) continue;

      // 1st-order local linear Gaussian (LOESS) along the road chain (zero slope bias at endpoints)
      const sg = SIG[r.c] ?? 16, inv2s2 = 1 / (2 * sg * sg), R = Math.ceil(2.5 * sg / STEP);
      const P = new Float64Array(slen);
      for (let i = 0; i < slen; i++) {
        const si = S[i][2], j0 = Math.max(0, i - R), j1 = Math.min(slen - 1, i + R);
        let s0 = 0, s1 = 0, s2 = 0, y0 = 0, y1 = 0;
        for (let j = j0; j <= j1; j++) {
          const dx = S[j][2] - si, w = Math.exp(-(dx * dx) * inv2s2), hj = h[j];
          s0 += w; s1 += w * dx; s2 += w * dx * dx; y0 += w * hj; y1 += w * dx * hj;
        }
        const det = s0 * s2 - s1 * s1;
        P[i] = det > 1e-4 ? (s2 * y0 - s1 * y1) / det : y0 / s0;
      }

      // Mark exact 10 m supporting cell corners under carriageway
      curStamp++;
      for (let i = 0; i < slen; i++) {
        const [x, z, , ux, uz, hw] = S[i];
        stampCell(x, z, curStamp);
        stampCell(x - uz * hw, z + ux * hw, curStamp);
        stampCell(x + uz * hw, z - ux * hw, curStamp);
        if (hw > 5) {
          stampCell(x - uz * hw * 0.5, z + ux * hw * 0.5, curStamp);
          stampCell(x + uz * hw * 0.5, z - ux * hw * 0.5, curStamp);
        }
      }

      const innerPad = r.c <= 2 ? 6.5 : 5.5;
      roadVerts.length = 0;
      for (let k = 1; k < slen; k++) {
        const [ax, az, , , , hwa] = S[k - 1], [bx, bz, , , , hwb] = S[k];
        const segHw = hwa > hwb ? hwa : hwb;
        const maxReach = segHw + innerPad + BAND;
        const boxReach = segHw + Math.max(innerPad + BAND, 14.5);
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - boxReach - gz0) / CELL));
        const j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + boxReach - gz0) / CELL));
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - boxReach - gx0) / CELL));
        const i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + boxReach - gx0) / CELL));
        for (let j = j0; j <= j1; j++) {
          const z = gz0 + j * CELL, row = j * nx;
          for (let i = i0; i <= i1; i++) {
            const g = row + i, x = gx0 + i * CELL;
            const [d, t] = segD(x, z, ax, az, bx, bz);
            if (d > maxReach && supStamp[g] !== curStamp) continue;
            if (bestStamp[g] !== curStamp) {
              bestStamp[g] = curStamp;
              roadVerts.push(g);
              bestD[g] = d;
              bestY[g] = P[k - 1] + (P[k] - P[k - 1]) * t;
              bestK[g] = k;
              bestT[g] = t;
              bestOff[g] = Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)) * d;
              bestHw[g] = hwa + (hwb - hwa) * t;
            } else if (d < bestD[g]) {
              bestD[g] = d;
              bestY[g] = P[k - 1] + (P[k] - P[k - 1]) * t;
              bestK[g] = k;
              bestT[g] = t;
              bestOff[g] = Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)) * d;
              bestHw[g] = hwa + (hwb - hwa) * t;
            }
          }
        }
      }

      // Outer band keeps cross shape smoothed along road; inner & supporting corners take leveled profile P
      const cw = CLASS_W[r.c] ?? 1;
      for (let vi = 0; vi < roadVerts.length; vi++) {
        const g = roadVerts[vi];
        const d = bestD[g], hw = bestHw[g], inner = hw + innerPad;
        const isSup = supStamp[g] === curStamp;
        let y = bestY[g];
        if (d > inner && !isSup && !lowArr[g]) {
          const k = bestK[g], t = bestT[g], off = bestOff[g];
          const s0p = S[k - 1][2] + (S[k][2] - S[k - 1][2]) * t;
          const j0 = Math.max(0, k - 1 - R), j1 = Math.min(slen - 1, k + R);
          let s0 = 0, s1 = 0, s2 = 0, y0 = 0, y1 = 0;
          for (let j = j0; j <= j1; j++) {
            const [sx, sz, sj, ux, uz] = S[j], hy = hAt(sx - uz * off, sz + ux * off);
            if (Number.isNaN(hy)) continue;
            const dx = sj - s0p, w = Math.exp(-(dx * dx) * inv2s2);
            s0 += w; s1 += w * dx; s2 += w * dx * dx; y0 += w * hy; y1 += w * dx * hy;
          }
          if (s0 > 0) {
            const det = s0 * s2 - s1 * s1;
            y = det > 1e-4 ? (s2 * y0 - s1 * y1) / det : y0 / s0;
          }
        }
        const f = (d <= inner || isSup || lowArr[g]) ? 1 : 1 - (d - inner) / BAND;
        if (f <= 0) continue;
        const wt = cw * (isSup ? 2.5 : f);
        if (touchedStamp[g] !== pass) {
          touchedStamp[g] = pass;
          touched.push(g);
          sumWT[g] = 0; sumW[g] = 0; maxF[g] = 0; minD[g] = Infinity;
        }
        sumWT[g] += wt * y;
        sumW[g] += wt;
        if (f > maxF[g]) maxF[g] = f;
        const dEdge = d - hw;
        if (dEdge < minD[g]) minD[g] = dEdge;
      }
    }

    let changedCount = 0, kept = 0, capped = 0;
    for (let ti = 0; ti < touched.length; ti++) {
      const g = touched[ti];
      if (!V[g] || C[g] === 3) continue;
      if (keep[g] || blocked[g] || rampLock[g]) { kept++; continue; }
      const y = sumWT[g] / sumW[g], f = maxF[g], cur = H[g] / 10, h0 = H0[g] / 10;
      let tgt = cur + (y - cur) * f;
      if (lowArr[g]) {
        if (y > cur || cur - y > CAP_LOW) { capped++; continue; }
      } else if (bld[g]) {
        if (Math.abs(y - h0) > BLD_SKIP) { capped++; continue; }
        if (tgt > h0 + CAP_BLD) tgt = h0 + CAP_BLD;
        else if (tgt < h0 - CAP_BLD) tgt = h0 - CAP_BLD;
      } else {
        if (Math.abs(y - h0) > CLIFF_SKIP) { capped++; continue; }
        const lim = minD[g] <= 0 ? CAP_IN : CAP_OUT;
        if (tgt > h0 + lim) tgt = h0 + lim;
        else if (tgt < h0 - lim) tgt = h0 - lim;
      }
      const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL;
      const ceil = ceilAt(x, z);
      if (ceil < tgt) tgt = Math.min(tgt, Math.max(cur, ceil));
      let nh = Math.round(tgt * 10);
      const fl = floorArr[g];
      if (fl > -32768 && nh < fl) nh = fl;
      if (leveeNoLower[g] && nh < H0[g]) nh = H0[g];
      if (leveeNoRaise[g] && nh > H0[g]) nh = H0[g];
      if (Number.isFinite(ceil)) {
        const ceilCap = Math.max(H[g], Math.round(ceil * 10));
        if (nh > ceilCap) nh = ceilCap;
      }
      if (nh === H[g]) continue;
      H[g] = nh; changedCount++; changedAll.add(g);
    }
    console.log(`[smooth-road-profiles] pass ${pass}: ${touched.length} road vertices, ${changedCount} changed, kept ${kept}, capped ${capped} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
}

if (A.includes('--preview')) {
  const after = audit(work), af = fmtAudit(after);
  console.log(`[smooth-road-profiles] classes preview: ${af.classes}`);
  console.log('[smooth-road-profiles] preview', changedAll.size, af.summary);
  process.exit(0);
}
// write tiles (all halo copies) and coinciding overview vertices that held the tile value
for (const t of tiles.values()) {
  const { b, n } = t, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const g = (oj + j) * nx + oi + i;
    if (H[g] !== H0[g] && b.readInt16LE(16 + (j * n + i) * 2) !== H[g]) { b.writeInt16LE(H[g], 16 + (j * n + i) * 2); t.dirty = true; }
  }
}
const dirtyT = [...tiles.values()].filter(t => t.dirty);
for (const t of dirtyT) fs.writeFileSync(path.join(DIR, t.f), t.b);
const ovPath = path.join(ROOT, 'public', man.terrain?.overview || 'chunks/terrain_overview.bin'), ovBuf = fs.readFileSync(ovPath);
const ocell = ovBuf.readUInt16LE(6), ox0 = ovBuf.readFloatLE(8), oz0 = ovBuf.readFloatLE(12), onx = ovBuf.readUInt16LE(16), onz = ovBuf.readUInt16LE(18);
let ovChanged = 0, maxUp = 0, maxDown = 0;
for (const g of changedAll) {
  maxUp = Math.max(maxUp, H[g] - H0[g]); maxDown = Math.max(maxDown, H0[g] - H[g]);
  const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL, fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
  if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
  const o = 20 + (fj * onx + fi) * 2;
  if (ovBuf.readInt16LE(o) === H0[g]) { ovBuf.writeInt16LE(H[g], o); ovChanged++; }
}
if (ovChanged) fs.writeFileSync(ovPath, ovBuf);
const after = audit(work), af = fmtAudit(after);
console.log(`[smooth-road-profiles] classes after: ${af.classes}`);
console.log(`[smooth-road-profiles] ${changedAll.size} vertices moved (up to +${(maxUp / 10).toFixed(1)} / -${(maxDown / 10).toFixed(1)} m), ${dirtyT.length} tiles, ${ovChanged} overview vertices; after: ${af.summary}`);
