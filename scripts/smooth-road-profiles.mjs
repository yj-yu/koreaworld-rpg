#!/usr/bin/env node
/**
 * smooth-road-profiles.mjs, grade the ground under ground roads to a smooth profile (data step, runtime JS 0 B).
 *
 * Problem: the worker drapes every road on the 10 m terrain, so a road rolls with every DEM bump (embankment toes, building pads,
 *   survey noise) and leans sideways where the ground does. Real roads are graded: the long profile changes slowly and the cross
 *   section is level apart from a small crossfall (user report 2026-12-12, Noryangjin near Nodeul station: lanes under the
 *   Olympic-daero ramps waved up and down and leaned up to 47 %).
 * Rule:
 *   1. Every ground road with class c <= MAXC (not bridges, not explicit low bridges) is sampled along its centreline every STEP m.
 *      The ground profile is smoothed with a Gaussian along the road (sigma SIG[c]: wide for arterials, shorter for local streets).
 *      The ground profile is the lowest of the centre and both edges, so a street at the foot of an embankment keeps its own level.
 *   2. Terrain vertices within half the width + INNER m of the centreline (carriageway and sidewalk) take that smoothed height,
 *      so the road is level across; past that the ground keeps its cross shape but is smoothed along the road at the same offset,
 *      fading out over BAND m. Where roads meet, their heights are averaged. Street vertices that the Han levee profile had raised
 *      beside a street that does not climb it (raise-han-levee --low-out, which no longer raises them) are levelled with the street.
 *   3. Kept: ground under road structures (+12 m), stream props (+15 m) and community park props (+12 m), which store heights.
 *      Never below a Han levee or ramp profile (raise-han-levee --protect-out --protect-h). Under building footprints + 1 m at most
 *      CAP_BLD m (the worker sets building bases from the ground under them). Kept as they are:
 *      hero landmark and campus zones, water cells, and changes larger than CAP_IN m (in the road) or CAP_OUT m (beside it):
 *      those are retaining walls, stairs or real level changes, not bumps.
 *   4. Passes (junction heights settle), each pass from the ground the previous one left.
 * Writes int16 heights in all tile copies and coinciding terrain_overview.bin vertices.
 * Afterwards: resnap-baked-ground (--from the commit before), raise-han-levee --check, build-han-bridges, grade-road-terrain,
 *   build-playgrounds, audits.
 * Bumpiness metric (printed before and after, and the --check limit): per km of ground road, centreline samples more than BUMP m
 *   off the 45 m running mean, and samples whose cross slope over the road width is more than XS.
 * Usage: node scripts/smooth-road-profiles.mjs [--check] [--near=lat,lon,r] [--passes=N] [--audit]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import './lib/world-static.mjs';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_EXPLICIT } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, inHeroLandmarkExclusion } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const A = process.argv, arg = k => A.find(a => a.startsWith(`--${k}=`))?.split('=')[1], CHECK = A.includes('--check'), AUDIT = CHECK || A.includes('--audit');
const CELL = 10, MAXC = 4, STEP = 4, INNER = 4, BAND = 8, CAP_IN = 3, CAP_OUT = 1.5, CAP_LOW = 9, CAP_BLD = 1, PASSES = +(arg('passes') ?? 3);
const SIG = [24, 24, 18, 14, 10]; // Gaussian sigma (m) by road class c0..c4
const BUMP = .25, XS = .08, LIM_BUMP = +(arg('lim-bump') ?? 12), LIM_XS = +(arg('lim-xs') ?? 30); // --check: per km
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
const keep = new Uint8Array(N), bld = new Uint8Array(N), roads = [], seen = new Set();
let nB = 0;
for (const ck of Object.keys(man.chunks)) {
  const p = path.join(DIR, `c_${ck.replace(',', '_')}.bin`);
  if (!fs.existsSync(p)) continue;
  const c = decodeChunk(ab(fs.readFileSync(p)));
  for (const r of c.roads) {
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
const work = roads.filter(inArea);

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
  let km = 0, bump = 0, xs = 0;
  for (const r of list) {
    const S = samples(r, 3);
    if (S.length < 3) continue;
    const h = S.map(([x, z]) => hAt(x, z));
    if (h.some(Number.isNaN)) continue;
    km += S.at(-1)[2] / 1000;
    for (let i = 0; i < S.length; i++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - 7); j <= Math.min(S.length - 1, i + 7); j++) { s += h[j]; c++; }
      if (c >= 8 && Math.abs(h[i] - s / c) > BUMP) bump++;
      const [x, z, , ux, uz] = S[i], hw = r.w / 2, l = hAt(x - uz * hw, z + ux * hw), rr = hAt(x + uz * hw, z - ux * hw);
      if (Math.abs(l - rr) / r.w > XS) xs++;
    }
  }
  return { km: +km.toFixed(1), bumpSamples: bump, xsSamples: xs, bumpPerKm: +(bump / km).toFixed(2), xsPerKm: +(xs / km).toFixed(2) };
}
const before = audit(work);
console.log(`[smooth-road-profiles] ${work.length} ground roads (c<=${MAXC}), ${nB} buildings; before: ${JSON.stringify(before)}`);
if (AUDIT) {
  if (CHECK && (before.bumpPerKm > LIM_BUMP || before.xsPerKm > LIM_XS)) { console.error(`[smooth-road-profiles] --check: bumpy roads (limits ${LIM_BUMP}, ${LIM_XS} per km), run node scripts/smooth-road-profiles.mjs`); process.exit(1); }
  process.exit(0);
}

// levee and ramp vertices never go below the levee profile (raise-han-levee would raise them back); hero landmarks and campus zones keep their own ground
const floor = new Map();
{
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-protect-h.json');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`, '--protect-h'], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --protect-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  for (let i = 0; i < P.length; i += 3) { const g = gIdx(P[i], P[i + 1]); if (g >= 0) floor.set(g, P[i + 2]); }
}
// street vertices the levee profile had raised beside a street that does not climb it (raise-han-levee --low-out): levelled with the street
const low = new Set();
{
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-low.json');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--low-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --low-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  for (let i = 0; i < P.length; i += 2) { const g = gIdx(P[i], P[i + 1]); if (g >= 0) low.add(g); }
}
// things that store their own heights keep the ground under them: road structures (footbridges, stairs, tunnel portals,
// underpass ramps: road-structures.bin, +12 m), stream stepping stones and lamps (seoul-streams.json, +15 m) and community park
// props (seoul-community-props.json, +12 m), as smooth-stream-banks keeps them
const keepS = new Uint8Array(N); // stream and community props only (--restore-from ... --props-only)
const markDisk = (x, z, r, M = keep) => {
  for (let j = Math.max(0, Math.floor((z - r - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z + r - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((x - r - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x + r - gx0) / CELL)); i++)
      if (Math.hypot(gx0 + i * CELL - x, gz0 + j * CELL - z) <= r) { keep[j * nx + i] = 1; M[j * nx + i] = 1; }
};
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
}
// --restore-from=<dir with older height tiles>: put the kept vertices back to that ground (after a run without these keeps)
if (arg('restore-from')) {
  const RD = arg('restore-from'), K = A.includes('--props-only') ? keepS : keep;
  let n = 0;
  for (const t of tiles.values()) {
    const p = path.join(RD, t.f); if (!fs.existsSync(p)) continue;
    const ob = fs.readFileSync(p), { b, n: tn } = t, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
    for (let j = 0; j < tn; j++) for (let i = 0; i < tn; i++) {
      const g = (oj + j) * nx + oi + i, o = 16 + (j * tn + i) * 2;
      if (K[g] && b.readInt16LE(o) !== ob.readInt16LE(o)) { b.writeInt16LE(ob.readInt16LE(o), o); t.dirty = true; n++; }
    }
  }
  const dirtyT = [...tiles.values()].filter(t => t.dirty);
  for (const t of dirtyT) fs.writeFileSync(path.join(DIR, t.f), t.b);
  console.log(`[smooth-road-profiles] restored ${n} kept vertex copies in ${dirtyT.length} tiles from ${RD}`);
  process.exit(0);
}
const heroEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS), zonePolys = (man.zones || []).filter(z => z.poly?.length >= 6).map(z => z.poly);
const blockedXZ = (x, z) => heroEx.some(e => inHeroLandmarkExclusion(e, x, z, 4)) || zonePolys.some(P => pip(x, z, P));
const blockCache = new Map(), blocked = g => { if (!blockCache.has(g)) blockCache.set(g, blockedXZ(gx0 + (g % nx) * CELL, gz0 + Math.floor(g / nx) * CELL)); return blockCache.get(g); };

const changedAll = new Set();

const t0 = Date.now();
for (let pass = 1; pass <= PASSES; pass++) {
  const sumWT = new Map(), sumW = new Map(), maxW = new Map(), minD = new Map();
  for (const r of work) {
    const S = samples(r, STEP);
    if (S.length < 2) continue;
    // the lowest of centre and both edges: a street at the foot of an embankment or a cut keeps the street side, not the slope
    const h = S.map(([x, z, , ux, uz]) => Math.min(hAt(x, z), hAt(x - uz * r.w / 2, z + ux * r.w / 2), hAt(x + uz * r.w / 2, z - ux * r.w / 2)));
    if (h.some(Number.isNaN)) continue;
    // Gaussian smoothing along the road (weights renormalised at the ends)
    const sg = SIG[r.c] ?? 10, R = Math.ceil(2.5 * sg / STEP), inner = r.w / 2 + INNER;
    const gauss = h => h.map((_, i) => {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - R); j <= Math.min(h.length - 1, i + R); j++) { const w = Math.exp(-((S[j][2] - S[i][2]) ** 2) / (2 * sg * sg)); s += h[j] * w; c += w; }
      return s / c;
    });
    const P = gauss(h);

    const reach = r.w / 2 + INNER + BAND;
    const best = new Map(); // vertex -> [d, target, k, t, signed offset] nearest point of this road
    for (let k = 1; k < S.length; k++) {
      const [ax, az] = S[k - 1], [bx, bz] = S[k];
      for (let j = Math.max(0, Math.floor((Math.min(az, bz) - reach - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((Math.max(az, bz) + reach - gz0) / CELL)); j++)
        for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - reach - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - gx0) / CELL)); i++) {
          const g = j * nx + i, x = gx0 + i * CELL, z = gz0 + j * CELL, [d, t] = segD(x, z, ax, az, bx, bz);
          if (d > reach) continue;
          const o = best.get(g);
          if (!o || d < o[0]) { const y = P[k - 1] + (P[k] - P[k - 1]) * t; best.set(g, [d, y, k, t, Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)) * d, y]); }
        }
    }
    // beside the road (past the sidewalk) the ground keeps its cross shape (embankments, cut slopes) but is smoothed along the
    // road at the same offset, so a slope next to the road rises evenly instead of in grid-sized teeth
    for (const [g, v] of best) {
      if (v[0] <= inner || low.has(g)) continue;
      const [, , k, t, off] = v, s0 = S[k - 1][2] + (S[k][2] - S[k - 1][2]) * t;
      let sum = 0, c = 0;
      for (let j = Math.max(0, k - 1 - R); j <= Math.min(S.length - 1, k + R); j++) {
        const [x, z, sj, ux, uz] = S[j], y = hAt(x - uz * off, z + ux * off);
        if (Number.isNaN(y)) continue;
        const w = Math.exp(-((sj - s0) ** 2) / (2 * sg * sg)); sum += y * w; c += w;
      }
      if (c) v[1] = sum / c;
    }
    for (const [g, [d, y]] of best) {
      const w = d <= inner || low.has(g) ? 1 : 1 - (d - inner) / BAND;
      if (w <= 0) continue;
      // inside the road the nearest road wins outright weight; beside it, roads blend by weight
      sumWT.set(g, (sumWT.get(g) || 0) + w * y); sumW.set(g, (sumW.get(g) || 0) + w);
      maxW.set(g, Math.max(maxW.get(g) || 0, w)); minD.set(g, Math.min(minD.get(g) ?? Infinity, d - r.w / 2));
    }
  }
  const changed = [];
  let kept = 0, capped = 0;
  for (const [g, sw] of sumW) {
    if (!V[g] || C[g] === 3) continue;
    if (keep[g] || blocked(g)) { kept++; continue; }
    const y = sumWT.get(g) / sw, w = maxW.get(g), cur = H[g] / 10, dy = (y - cur) * w;
    if (low.has(g) ? y > cur || cur - y > CAP_LOW : (bld[g] ? Math.abs(y - H0[g] / 10) > CAP_BLD : Math.abs(y - cur) > (minD.get(g) <= 0 ? CAP_IN : CAP_OUT))) { capped++; continue; }
    const nh = Math.max(Math.round((cur + dy) * 10), floor.get(g) ?? -32768);
    if (nh === H[g]) continue;
    H[g] = nh; changed.push(g); changedAll.add(g);
  }
  console.log(`[smooth-road-profiles] pass ${pass}: ${sumW.size} road vertices, ${changed.length} changed, kept ${kept}, capped ${capped} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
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
const after = audit(work);
console.log(`[smooth-road-profiles] ${changedAll.size} vertices moved (up to +${(maxUp / 10).toFixed(1)} / -${(maxDown / 10).toFixed(1)} m), ${dirtyT.length} tiles, ${ovChanged} overview vertices; after: ${JSON.stringify(after)}`);
