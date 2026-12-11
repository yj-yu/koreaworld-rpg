#!/usr/bin/env node
// Seoul border chunks: draw the roads on the Gyeonggi side.
// Seoul chunk roads come from Seoul-only sources and stop at the city line, and the nationwide road tiles
// (public/korea/r_*.bin) skip every Seoul chunk, so the outside part of a border chunk had buildings
// (patched in at runtime from public/korea/m_*.bin) but cut-off roads over bare grass.
// This adds Overture road segments (OpenStreetMap, ODbL; raw/overture/fringe-roads.json from
// scripts/fetch-overture-fringe-roads.py) where a sample lies outside Seoul and no existing chunk road runs alongside.
// Road centerlines never pass through chunk buildings, nationwide buildings that the runtime patches in, hero landmark
// exclusions or campus zones. Idempotent: added roads carry no special flag, so a rerun finds them as existing coverage.
// Usage: node scripts/fill-fringe-roads.mjs [--dry-run] [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import './lib/world-static.mjs';
import { CHUNK_SIZE, encodeChunk, decodeChunk, decodeTerrainTile, decodeTerrainOverview, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_EXPLICIT, RFLAG_LAYER_SHIFT } from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, detectSeoulDistrictStrict, setSeoulDistrictBoundaries } from '../src/districts.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import { inHeroLandmarkExclusion } from '../src/districts.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const CH = path.join(ROOT, 'public/chunks'), MAN = path.join(CH, 'manifest.json');
const INST_DIR = path.join(ROOT, 'public/data/arch-inst'), ARCH_MAP = path.join(ROOT, 'public/data/arch-map/index.json');
const SRC = path.join(ROOT, 'raw/overture/fringe-roads.json');
const DRY = process.argv.includes('--dry-run') || process.argv.includes('--check'), CHECK = process.argv.includes('--check');

setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const manifest = JSON.parse(fs.readFileSync(MAN, 'utf8')), O = manifest.origin;
const toXZ = (lo, la) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

// same class table as build-seoul-25gu mapRoadSpec; one-way and link widths as sync-osm-road-gaps
const TWO = [22, 18, 14, 10, 7.2], ONE = [12.5, 11, 9, 7, 5.8], RAMP = [7.5, 7, 6.8, 6.5, 6];
function spec(c, sc, ow) {
  let k;
  if (c === 'motorway' || c === 'trunk') k = 0; else if (c === 'primary') k = 1; else if (c === 'secondary') k = 2; else if (c === 'tertiary') k = 3;
  else if (c === 'residential' || c === 'living_street' || c === 'unclassified') k = 4;
  else if (c === 'service') return sc === 'parking_aisle' || sc === 'drive_through' ? null : [5, 5.2];
  else if (c === 'pedestrian') return [6, 5.5];
  else if (c === 'footway' || c === 'path' || c === 'cycleway') return sc === 'sidewalk' || sc === 'crosswalk' ? null : [7, 2.6];
  else return null; // steps (need stair structures), track, bridleway, unknown
  return [k, sc === 'link' ? RAMP[k] : ow ? ONE[k] : TWO[k]];
}

// --- nationwide building slots (what korea-stream patchChunk adds to Seoul chunks at runtime) ---
const atlas = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/korea-atlas.json'), 'utf8'));
const mSet = new Set(); for (let i = 0; i < atlas.mTiles.length; i += 2) mSet.add(atlas.mTiles[i] + '_' + atlas.mTiles[i + 1]);
const mMac = new Map();
function krBlds(tx, tz) {
  const mk = (tx >> 5) + '_' + (tz >> 5);
  if (!mMac.has(mk)) { const f = path.join(ROOT, `public/korea/m_${mk}.bin`); mMac.set(mk, mSet.has(mk) && fs.existsSync(f) ? new Uint8Array(zlib.inflateRawSync(fs.readFileSync(f))) : null); }
  const u8 = mMac.get(mk); if (!u8) return [];
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return [];
  let o = o0; const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE, dc = (q, b) => Math.round((b - 250 + q / 64) * 10) * .1;
  const nb = dv.getUint16(o, true), out = []; o += 2;
  for (let k = 0; k < nb; k++) {
    const hd = dv.getUint16(o, true), ay = u8[o + 3], nv = hd & 15; o += 4;
    let pts;
    if (!nv) {
      const cx = dc(dv.getUint16(o, true), cx0), cz = dc(dv.getUint16(o + 2, true), cz0), hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * Math.PI / 256;
      const ux = Math.cos(a) * hw, uz = Math.sin(a) * hw, nx = -Math.sin(a) * hd2, nz = Math.cos(a) * hd2; o += 6;
      pts = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
    } else { pts = []; for (let i = 0; i < nv; i++, o += 4) pts.push(dc(dv.getUint16(o, true), cx0), dc(dv.getUint16(o + 2, true), cz0)); }
    let cx = 0, cz = 0; for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
    cx /= pts.length / 2; cz /= pts.length / 2;
    if (!detectSeoulDistrictStrict(...toLL(cx, cz))) out.push(pts);
  }
  return out;
}

function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
const segD = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0;
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};

// --- grids: existing chunk roads (coverage), obstacles (buildings) ---
const G = 25, gk = (x, z) => Math.floor(x / G) * 100003 + Math.floor(z / G);
const rGrid = new Map(), bGrid = new Map();
const put = (M, x0, z0, x1, z1, v) => {
  for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
    const k = gx * 100003 + gz; (M.get(k) || M.set(k, []).get(k)).push(v);
  }
};
const chunks = new Map();
for (const [ck, meta] of Object.entries(manifest.chunks)) {
  const dec = decodeChunk(ab(path.join(CH, meta.file)));
  chunks.set(ck, { meta, dec, add: [] });
  for (const r of dec.roads) {
    const P = r.pts;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const pad = r.w / 2 + 3;
      put(rGrid, Math.min(P[i], P[i + 2]) - pad, Math.min(P[i + 1], P[i + 3]) - pad, Math.max(P[i], P[i + 2]) + pad, Math.max(P[i + 1], P[i + 3]) + pad, [P[i], P[i + 1], P[i + 2], P[i + 3], r.w / 2, r.c]);
    }
  }
  const addB = pts => {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
    put(bGrid, x0, z0, x1, z1, pts);
  };
  for (const b of dec.buildings) addB(b.pts);
  for (const p of krBlds(dec.tx, dec.tz)) addB(p);
}
const heroEx = heroConflictExclusions(O, SEOUL_HERO_LANDMARKS);
const zonePolys = [];
for (const z of manifest.zones || []) if (z.poly?.length >= 6) zonePolys.push(z.poly);

// terrain cover (water = 3): a carriageway that crosses a stream or pond in the source data is drawn as a short bridge
const tCache = new Map(), OV = decodeTerrainOverview(ab(path.join(CH, path.basename(manifest.terrain.overview))));
function coverAt(x, z) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + ',' + tz;
  if (!tCache.has(k)) { const f = path.join(CH, `height_${tx}_${tz}.bin`); tCache.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null); }
  const t = tCache.get(k);
  if (t) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell); // same fallback as the runtime and tests/road-continuity
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
}
const insideSeoul = (x, z) => !!detectSeoulDistrictStrict(...toLL(x, z));
// covered: an existing road of similar class runs alongside (parallel, center within its half width + 3 m)
function covered(x, z, ux, uz, c, hw) {
  for (const s of rGrid.get(gk(x, z)) || []) {
    const [ax, az, bx, bz, shw, sc] = s;
    if ((c <= 5) !== (sc <= 5) && sc !== 6) continue; // footways do not cover carriageways and the reverse
    const d = segD(x, z, ax, az, bx, bz); if (d > shw + Math.max(3, hw)) continue;
    const L = Math.hypot(bx - ax, bz - az) || 1, dt = Math.abs((ux * (bx - ax) + uz * (bz - az)) / L);
    if (dt > .8 || d < shw + 1) return true;
  }
  return false;
}
const blocked = (x, z) => {
  for (const P of bGrid.get(gk(x, z)) || []) if (pip(x, z, P)) return true;
  for (const e of heroEx) if (inHeroLandmarkExclusion(e, x, z, 4)) return true;
  for (const P of zonePolys) if (pip(x, z, P)) return true;
  return false;
};
// explicit at-grade deck (layer tier 3: no lift, ends meet the ground roads), the same encoding as small stream bridges in Seoul data
const BRIDGE_AT_GRADE = RFLAG_BRIDGE | RFLAG_EXPLICIT | (3 << RFLAG_LAYER_SHIFT);
const inRanges = (t, R) => R.some(([a, b]) => t >= a - 1e-6 && t <= b + 1e-6);

// --- process segments ---
const src = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const STEP = 4, stats = { seg: 0, runs: 0, m: 0, byC: {} };
const xs = [...chunks.values()].map(c => c.dec.tx), zs = [...chunks.values()].map(c => c.dec.tz);
const BX0 = Math.min(...xs) * CHUNK_SIZE, BX1 = (Math.max(...xs) + 1) * CHUNK_SIZE, BZ0 = Math.min(...zs) * CHUNK_SIZE, BZ1 = (Math.max(...zs) + 1) * CHUNK_SIZE;

function emit(run, c, w, flags) {
  // clip to chunks; pieces keep shared boundary vertices so neighbor chunks meet exactly
  if (run.length < 4) return;
  let L = 0; for (let i = 0; i + 3 < run.length; i += 2) L += Math.hypot(run[i + 2] - run[i], run[i + 3] - run[i + 1]);
  if (L < (c <= 5 ? 12 : 20)) return;
  let cur = null, ck = null;
  const flush = () => { if (cur && cur.length >= 4) { const ch = chunks.get(ck); if (ch) ch.add.push({ c, w, flags, pts: cur }); } cur = null; };
  for (let i = 0; i + 3 < run.length; i += 2) {
    let ax = run[i], az = run[i + 1]; const bx = run[i + 2], bz = run[i + 3];
    // split segment at chunk borders
    const cuts = [0, 1];
    for (const [a, b, o] of [[ax, bx, 0], [az, bz, 1]]) {
      for (let g = Math.ceil(Math.min(a, b) / CHUNK_SIZE) * CHUNK_SIZE; g < Math.max(a, b); g += CHUNK_SIZE) if (b !== a) cuts.push((g - a) / (b - a));
    }
    cuts.sort((p, q) => p - q);
    for (let k = 0; k + 1 < cuts.length; k++) {
      const t0 = cuts[k], t1 = cuts[k + 1]; if (t1 - t0 < 1e-6) continue;
      const p0 = [ax + (bx - ax) * t0, az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, az + (bz - az) * t1];
      const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, k2 = Math.floor(mx / CHUNK_SIZE) + ',' + Math.floor(mz / CHUNK_SIZE);
      if (k2 !== ck) { flush(); ck = k2; cur = [...p0, ...p1]; } else cur.push(...p1);
    }
  }
  flush();
  stats.runs++; stats.m += L; stats.byC[c] = (stats.byC[c] || 0) + L;
}

for (const s of src.segments) {
  if (s.lv < 0) continue;
  const sp = spec(s.c, s.sc, s.ow); if (!sp) continue;
  const [c, w] = sp, hw = w / 2;
  const P = s.pts.map(([lo, la]) => toXZ(lo, la));
  if (s.ow < 0) P.reverse(); // traffic may only go against the drawing order: flip so pts run with traffic
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  if (x1 < BX0 || x0 > BX1 || z1 < BZ0 || z0 > BZ1) continue;
  stats.seg++;
  let tot = 0; const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  if (tot < 1) continue;
  // samples along the polyline (keep every vertex so bends survive)
  const S = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = cum[i + 1] - cum[i], n = Math.max(1, Math.ceil(L / STEP)), ux = (bx - ax) / (L || 1), uz = (bz - az) / (L || 1);
    for (let k = i ? 1 : 0; k <= n; k++) S.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n, t: (cum[i] + L * k / n) / tot, ux, uz, v: k === 0 || k === n });
  }
  for (const q of S) {
    q.tn = inRanges(q.t, s.tn); q.br = c <= 5 && inRanges(q.t, s.br); q.w = c <= 4 && coverAt(q.x, q.z) === 3;
    const ck = Math.floor(q.x / CHUNK_SIZE) + ',' + Math.floor(q.z / CHUNK_SIZE);
    q.ok = !q.tn && chunks.has(ck) && !insideSeoul(q.x, q.z) && !covered(q.x, q.z, q.ux, q.uz, c, hw) && (q.br || !blocked(q.x, q.z));
  }
  // water crossings become bridges, widened by 3 samples (12 m) so the ground pieces on both sides end on land
  if (c <= 4) for (let i = 0; i < S.length; i++) if (S[i].w) for (let d = -3; d <= 3; d++) if (S[i + d]) S[i + d].br = true;
  for (const q of S) if (q.br && !q.tn && !q.ok) { const ck = Math.floor(q.x / CHUNK_SIZE) + ',' + Math.floor(q.z / CHUNK_SIZE); q.ok = chunks.has(ck) && !insideSeoul(q.x, q.z) && !covered(q.x, q.z, q.ux, q.uz, c, hw); }
  // join: a run that meets coverage keeps one sample into it so the new road reaches the old one
  const keep = S.map((q, i) => q.ok || (!q.tn && ((S[i - 1]?.ok) || (S[i + 1]?.ok)) && (q.br || !blocked(q.x, q.z)) && chunks.has(Math.floor(q.x / CHUNK_SIZE) + ',' + Math.floor(q.z / CHUNK_SIZE))));
  let run = null, br = false;
  const flushRun = () => { if (run) emit(run, c, w, (br ? BRIDGE_AT_GRADE : 0) | (s.ow && c <= 4 ? RFLAG_ONEWAY : 0)); run = null; };
  for (let i = 0; i < S.length; i++) {
    const q = S[i];
    if (!keep[i]) { flushRun(); continue; }
    if (run && q.br !== br) { const lx = run.at(-2), lz = run.at(-1); flushRun(); run = [lx, lz]; br = q.br; }
    if (!run) { run = []; br = q.br; }
    // thin straight samples: keep vertices, run ends and every 5th sample
    const isEnd = !keep[i + 1] || i === S.length - 1 || !run.length || S[i + 1].br !== q.br || S[i - 1]?.br !== q.br;
    if (q.v || isEnd || i % 5 === 0) run.push(Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10);
  }
  flushRun();
}

let changed = 0, addN = 0, bytes = 0;
const archMap = JSON.parse(fs.readFileSync(ARCH_MAP, 'utf8'));
for (const [ck, ch] of chunks) {
  if (!ch.add.length) continue;
  changed++; addN += ch.add.length;
  const roads = [...ch.dec.roads, ...ch.add];
  const raw = Buffer.from(encodeChunk(ch.dec.tx, ch.dec.tz, ch.dec.buildings, roads));
  bytes += raw.byteLength - ch.meta.bytes;
  if (DRY) continue;
  fs.writeFileSync(path.join(CH, ch.meta.file), raw);
  const dg = createHash('sha256').update(raw).digest();
  const inst = path.join(INST_DIR, `${ch.dec.tx}_${ch.dec.tz}.bin`);
  if (fs.existsSync(inst)) { const ib = fs.readFileSync(inst); dg.copy(ib, 16, 0, 32); fs.writeFileSync(inst, ib); }
  if (archMap.chunks[ch.meta.file]) archMap.chunks[ch.meta.file].chunkSha256 = dg.toString('hex');
  manifest.chunks[ck] = { ...ch.meta, bytes: raw.byteLength, r: roads.length };
}
if (!DRY && changed) {
  fs.writeFileSync(ARCH_MAP, JSON.stringify(archMap));
  fs.writeFileSync(MAN, JSON.stringify(manifest));
}
const km = v => Math.round(v / 100) / 10;
console.log(`fringe roads: ${stats.seg} segments near Seoul, ${stats.runs} runs, ${km(stats.m)} km added (${Object.entries(stats.byC).map(([c, m]) => `c${c} ${km(m)} km`).join(', ')}), ${addN} pieces in ${changed} chunks, +${Math.round(bytes / 1024)} KB${DRY ? ' (dry run)' : ''}`);
if (CHECK && changed) { console.error('fill-fringe-roads --check: chunks would change'); process.exit(1); }
