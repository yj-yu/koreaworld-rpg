#!/usr/bin/env node
/**
 * raise-han-levee.mjs, put the Han River expressways (강변북로, 올림픽대로 ...) on a levee (한강 제방) in the terrain (data step, runtime JS 0 B).
 *
 * Problem: the DEM (10 m) smooths the Han levee away. The riverside expressways run on a broad plateau at the height of the
 *   streets behind them, and the drop to the riverside park is a soft 50 to 100 m ramp. So there is no embankment to see from
 *   the park, and the ~40 named 나들목 (pedestrian passages through the levee, OSM tunnel=yes footways and cycleways) had no
 *   levee to pass under (build-road-structures rejected every one of them).
 * Source: only the existing terrain tiles, chunk roads and buildings, and the Han spine and bridge decks of han-river.json.
 *   Crest heights below are ESTIMATES (a typical Seoul Han levee shape), not survey data:
 *   - the crest is at least LAND_RISE above the streets behind it and PARK_RISE above the riverside park, never more than
 *     MAX_RISE above the road as the DEM has it (Seoul levee crests are roughly 7 to 10 m above the 둔치 parks).
 *   - side slopes 1:SLOPE (2), flat crest out to the road edge + FLAT (14 m, more than one 10 m cell diagonal, so every terrain
 *     triangle under the carriageway is on the crest and the road stays flat across its width).
 * Two parts:
 *   --rebuild (once, on terrain WITHOUT the levee): find the levee line and its crest heights, write data/hangang/han-levee.json.
 *     - Levee line: class 0 ground (not bridge) roads at least MAIN_W wide (main carriageways, not links) whose points are within
 *       NEAR_WATER of wide water (river at least ~80 m across) and within SPINE of the Han spine (so 안양천, 중랑천 are not
 *       raised), not under a viaduct deck.
 *     - Each 10 m sample: park level = low quantile of land heights on the river side (edge + 20 to 200 m), street level = low
 *       quantile on the city side (edge + 20 to 120 m). Where the streets are HILL m above the road it is a hillside cut (한남,
 *       옥수 ...): no levee. Target = max(street + LAND_RISE, min(park + PARK_RISE, street + MAX_RISE)), averaged over the
 *       samples within SMOOTH m (both carriageways share it), at most MAX_RISE above the road, CLEAR m under a Han bridge deck.
 *   Default run (deterministic, idempotent, in regen-bldg-derived): stamp the cached crest lines into the terrain.
 *     - Ramps: every ground road (class <= 5) that touches a crest climbs to it at RAMP_GRADE (Dijkstra over the road graph,
 *       value = crest - grade * distance, while above the ground); its band is the road edge + RAMP_FLAT. A carriageway that
 *       leaves the levee ramps down the same way.
 *     - New height = max(old, profile), so a second run changes nothing. Kept as they are: land within BLD_PAD of a building
 *       footprint or POOL_PAD of a Han outdoor pool (hangang-pools.json), the ground under viaduct decks away from their landings (the worker sets deck heights from the ground around
 *       them). Water vertices (cover 3) are raised only inside the flat crest band (they become cover 6 stone, a revetment
 *       wall); slopes stop at the waterline. Raised slope vertices off every road band on paved or bare cover become grass.
 * Writes: changed int16 heights and covers in every tile file that holds the vertex (halo copies); terrain_overview.bin vertices
 *   that coincide with a changed vertex and held the old value.
 *   Cycle paths of the parks: grade-han-paths.mjs levels their ground after this step and is a ceiling here.
 * Order: after fix-dem-seams and build-hangang-pools, before smooth-stream-banks (which keeps the levee) and every bake that reads
 *   terrain heights (regen-bldg-derived DEPS). Then rerun build-han-bridges (bridge ends meet the new ground) and
 *   build-road-structures (나들목 passages are cut straight through the crest lines).
 * Usage: node scripts/raise-han-levee.mjs [--check] [--rebuild [--force]] [--stats] [--protect-out=file]   (--check: exit 1 if anything would change)
 */
import { fittedBank } from './lib/approach-grade.mjs';
import { banpoGrade } from './lib/banpo-grade.mjs';
import { seongsuCeiling } from './lib/seongsu-grade.mjs';
import { hannamCeiling } from './lib/hannam-grade.mjs';
import { hannamDaeroCeiling } from './lib/hannam-daero-grade.mjs';
import { hannamRampsCeiling } from './lib/hannam-ramps-grade.mjs';
import { approachCeiling } from './lib/viaduct-ends.mjs';
import { crossingCeiling } from './lib/han-crossing.mjs';
import { laneCap } from './fit-cheongdam-south.mjs';
import { pathCeiling } from './lib/han-path-ground.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { RFLAG_BRIDGE, decodeChunk } from '../src/chunk-format.js';
import { setHanBridgePacked, bridgeSurfaceAt } from '../src/han-geo.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const A = process.argv, CHECK = A.includes('--check'), STATS = A.includes('--stats'), REBUILD = A.includes('--rebuild'), FORCE = A.includes('--force');
const CACHE = path.join(ROOT, 'data/hangang/han-levee.json');
const CELL = 10, MAIN_W = 10, NEAR_WATER = 450, SPINE = 650, LAND_RISE = 4.5, PARK_RISE = 8.5, MAX_RISE = 6.5, SMOOTH = 160;
const HILL = 3, LANDING = 60, DATUM = 30, POOL_PAD = 15, GRASS_MIN = 1, FLAT = 14, SLOPE = 2, RAMP_GRADE = .06, RAMP_FLAT = 6, LOW_PAD = 10, BLD_PAD = 3, CLEAR = 5.5, WIDE = 4;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;
const hanJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanJ.packed);

// ── world grid (stored decimetres) ──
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
const H = new Int16Array(N), C = new Uint8Array(N).fill(255), V = new Uint8Array(N);
for (const t of tiles) {
  const { b, n } = t, co = 16 + n * n * 2, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, g = (oj + j) * nx + oi + i;
    if (!V[g]) { H[g] = b.readInt16LE(16 + q * 2); C[g] = b[co + q]; V[g] = 1; }
  }
}
const gIdx = (x, z) => { const i = Math.round((x - gx0) / CELL), j = Math.round((z - gz0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
const hAt = (x, z) => { // metres, bilinear (only used for sampling the road and its sides)
  const fx = (x - gx0) / CELL, fz = (z - gz0) / CELL, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * nx + i;
  if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return NaN;
  return ((H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + nx] * (1 - u) + H[o + nx + 1] * u) * v) / 10;
};
function chamfer(seed) {
  const D = new Float32Array(N).fill(1e9);
  for (let g = 0; g < N; g++) if (seed(g)) D[g] = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const g = j * nx + i; let d = D[g];
    if (i > 0) d = Math.min(d, D[g - 1] + 1);
    if (j > 0) { d = Math.min(d, D[g - nx] + 1); if (i > 0) d = Math.min(d, D[g - nx - 1] + 1.4142); if (i < nx - 1) d = Math.min(d, D[g - nx + 1] + 1.4142); }
    D[g] = d;
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const g = j * nx + i; let d = D[g];
    if (i < nx - 1) d = Math.min(d, D[g + 1] + 1);
    if (j < nz - 1) { d = Math.min(d, D[g + nx] + 1); if (i < nx - 1) d = Math.min(d, D[g + nx + 1] + 1.4142); if (i > 0) d = Math.min(d, D[g + nx - 1] + 1.4142); }
    D[g] = d;
  }
  return D;
}
// water for the distance fields: cover 3, and stone (cover 6) right beside it (the revetment band, and water this script raised
//   under a crest), so the fields read the same before and after a run
const isW3 = g => C[g] === 3, isWater = g => isW3(g) || C[g] === 6 && (isW3(g - 1) || isW3(g + 1) || isW3(g - nx) || isW3(g + nx));
const toLand = chamfer(g => V[g] && !isWater(g));
const toWide = chamfer(g => isWater(g) && toLand[g] >= WIDE);

// ── Han spine ──
const spine = hanJ.spine.map(([la, lo, w]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz, w * .5]);
const spineD = (x, z) => {
  let b = Infinity;
  for (let i = 1; i < spine.length; i++) {
    const [ax, az, wa] = spine[i - 1], [bx, bz, wb] = spine[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
    b = Math.min(b, Math.hypot(x - ax - t * dx, z - az - t * dz) - (wa + (wb - wa) * t));
  }
  return b;
};

// ── chunk roads and buildings ──
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const roads = [], bridges = [], bldMask = new Uint8Array(N);
let nB = 0;
const pip = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) s = !s; } return s; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0; return [Math.hypot(x - ax - t * dx, z - az - t * dz), t]; };
const NEAR_HAN = (x, z) => spineD(x, z) < SPINE + 300;
for (const f of fs.readdirSync(DIR)) {
  const m = /^c_(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue;
  const cx = +m[1] * 500 + 250, cz = +m[2] * 500 + 250;
  if (!NEAR_HAN(cx, cz)) continue;
  const c = decodeChunk(ab(fs.readFileSync(path.join(DIR, f))));
  for (const r of c.roads) if (r.c <= 5 && r.pts.length >= 4) (r.flags & RFLAG_BRIDGE ? bridges : roads).push(r);
  for (const b of c.buildings) {
    const p = b.pts; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    const i0 = Math.max(0, Math.floor((x0 - BLD_PAD - gx0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((x1 + BLD_PAD - gx0) / CELL));
    const j0 = Math.max(0, Math.floor((z0 - BLD_PAD - gz0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((z1 + BLD_PAD - gz0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = gx0 + i * CELL, z = gz0 + j * CELL;
      let hit = pip(x, z, p);
      for (let k = 0, n = p.length; !hit && k < n; k += 2) hit = segD(x, z, p[k], p[k + 1], p[(k + 2) % n], p[(k + 3) % n])[0] <= BLD_PAD;
      if (hit) bldMask[j * nx + i] = 1;
    }
    nB++;
  }
}

// Han outdoor pools (build-hangang-pools.mjs sets their ground to the pool deck height): kept like buildings, out to POOL_PAD
for (const { p: Q } of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/hangang-pools.json'), 'utf8')).pools) {
  const p = Q.flat(); let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
  for (let j = Math.max(0, Math.floor((z0 - POOL_PAD - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((z1 + POOL_PAD - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((x0 - POOL_PAD - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((x1 + POOL_PAD - gx0) / CELL)); i++) {
      const x = gx0 + i * CELL, z = gz0 + j * CELL;
      let hit = pip(x, z, p);
      for (let k = 0, n = p.length; !hit && k < n; k += 2) hit = segD(x, z, p[k], p[k + 1], p[(k + 2) % n], p[(k + 3) % n])[0] <= POOL_PAD;
      if (hit) bldMask[j * nx + i] = 1;
    }
}

// Interchanges fitted to the surveyed road plan cut their own ground through the levee: scripts/fit-yeoui-interchange.mjs
// (Yeouiharyu split, merge and portals) and scripts/fit-mangwon-underpass.mjs (Mangwon passage, rings). Leave those cuts as fitted.
const FIT_CUTS = [[-6250, -5880, 3560, 3930], [-7430, -7070, 910, 1370]];
const fitCut = g => { const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL; return fittedBank(x,z) || FIT_CUTS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d); };
// ── elevated roads: no levee under a viaduct deck (the deck height follows the ground around it in the worker, so raising the
//   ground under it would only eat the headroom). Kept clear: bridge road points farther than LANDING m from every point where a
//   bridge piece meets a ground road (its landings, where the deck is low and meets the raised road), out to the deck edge + 6 m.
const ends = new Set(), ek = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
for (const r of roads) { const P = r.pts; ends.add(ek(P[0], P[1])); ends.add(ek(P.at(-2), P.at(-1))); }
const landings = [];
for (const r of bridges) { const P = r.pts; for (const i of [0, P.length - 2]) if (ends.has(ek(P[i], P[i + 1]))) landings.push([P[i], P[i + 1]]); }
const LG = new Map(), lk = (i, j) => i * 100003 + j;
for (const p of landings) { const k = lk(Math.floor(p[0] / 100), Math.floor(p[1] / 100)); (LG.get(k) || LG.set(k, []).get(k)).push(p); }
const nearLanding = (x, z) => { const ci = Math.floor(x / 100), cj = Math.floor(z / 100); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const p of LG.get(lk(i, j)) || []) if (Math.hypot(p[0] - x, p[1] - z) < LANDING) return true; return false; };
const deckMask = new Uint8Array(N), deckNear = new Uint8Array(N); // deckNear: within the worker's deck datum window (30 m) of a deck
let nDeck = 0;
for (const r of bridges) {
  const P = r.pts, R = r.w * .5 + 6;
  for (let i = 2; i < P.length; i += 2) {
    const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 5));
    for (let k = 0; k <= n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
      if (nearLanding(x, z)) continue;
      const R2 = R + DATUM, k0 = Math.max(0, Math.floor((x - R2 - gx0) / CELL)), k1 = Math.min(nx - 1, Math.ceil((x + R2 - gx0) / CELL));
      const l0 = Math.max(0, Math.floor((z - R2 - gz0) / CELL)), l1 = Math.min(nz - 1, Math.ceil((z + R2 - gz0) / CELL));
      for (let jj = l0; jj <= l1; jj++) for (let ii = k0; ii <= k1; ii++) {
        const d = Math.hypot(gx0 + ii * CELL - x, gz0 + jj * CELL - z), g = jj * nx + ii;
        if (d <= R && !deckMask[g]) { deckMask[g] = 1; nDeck++; }
        if (d <= R2) deckNear[g] = 1;
      }
    }
  }
}

// ── levee line: crest polylines, from the cache file or (--rebuild) from the terrain as the DEM has it ──
let line = []; // {ax, az, bx, bz, hw, crest}
if (REBUILD) {
  if (!FORCE && fs.existsSync(CACHE)) throw new Error(`${path.relative(ROOT, CACHE)} exists: --rebuild reads the terrain WITHOUT the levee (rebuilt tiles), add --force if they are`);
  const smp = [];
  for (const r of roads) {
    if (r.c !== 0 || r.w < MAIN_W) continue;
    const P = r.pts, hw = r.w * .5;
    for (let i = 2; i < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / CELL));
      for (let k = 0; k < n; k++) {
        const sx = ax + (bx - ax) * k / n, sz = az + (bz - az) * k / n, ex = ax + (bx - ax) * (k + 1) / n, ez = az + (bz - az) * (k + 1) / n;
        const x = (sx + ex) / 2, z = (sz + ez) / 2, g = gIdx(x, z);
        if (g < 0 || toWide[g] * CELL > NEAR_WATER || spineD(x, z) > SPINE || deckNear[g]) continue;
        smp.push({ ax: sx, az: sz, bx: ex, bz: ez, hw, x, z, g, r });
      }
    }
  }
  // river direction at a sample: down the wide-water distance field (5x5 block)
  const riverDir = g => {
    let gx = 0, gz = 0;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const h = g + dj * nx + di; if (h - 1 < 0 || h + nx >= N) continue;
      gx += toWide[h + 1] - toWide[h - 1]; gz += toWide[h + nx] - toWide[h - nx];
    }
    const L = Math.hypot(gx, gz) || 1; return [-gx / L, -gz / L];
  };
  const quant = (a, q) => { if (!a.length) return NaN; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
  for (const s of smp) {
    const [rx, rz] = riverDir(s.g), hr = hAt(s.x, s.z), park = [], land = [];
    for (let d = s.hw + 20; d <= s.hw + 200; d += 5) {
      const px = s.x + rx * d, pz = s.z + rz * d, g = gIdx(px, pz);
      if (g >= 0 && V[g] && !isW3(g) && C[g] !== 6) park.push(hAt(px, pz));
    }
    for (let d = s.hw + 20; d <= s.hw + 120; d += 5) {
      const px = s.x - rx * d, pz = s.z - rz * d, g = gIdx(px, pz);
      if (g >= 0 && V[g] && !isW3(g)) land.push(hAt(px, pz));
    }
    const hl = Math.min(quant(land, .2), hr + HILL) || hr, hp = Math.min(quant(park, .2), hl); // NaN streets: the road itself
    s.hr = hr; s.hp = hp; s.hl = hl;
    // the city side rises well above the road: a hillside cut (한남, 옥수 ...), no levee
    s.t0 = hl >= hr + HILL ? hr : Math.max(hl + LAND_RISE, Number.isFinite(hp) ? Math.min(hp + PARK_RISE, hl + MAX_RISE) : -Infinity);
  }
  // target crest averaged over SMOOTH m of line (50 m buckets), so it runs smoothly and both carriageways share it
  const SG = new Map(), sk = (i, j) => i * 100003 + j;
  for (const s of smp) { const k = sk(Math.floor(s.x / 50), Math.floor(s.z / 50)); (SG.get(k) || SG.set(k, []).get(k)).push(s); }
  for (const s of smp) {
    let sum = 0, w = 0; const R = Math.ceil(SMOOTH / 50), ci = Math.floor(s.x / 50), cj = Math.floor(s.z / 50);
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const q of SG.get(sk(i, j)) || []) {
      const d = Math.hypot(q.x - s.x, q.z - s.z); if (d > SMOOTH) continue;
      const k = 1 - d / SMOOTH; sum += q.t0 * k; w += k;
    }
    let t = Math.min(sum / w, s.hr + MAX_RISE);
    // headroom under a Han bridge deck that passes over this road (a deck well above the road, not its landing)
    const deck = bridgeSurfaceAt(s.x, s.z, s.hw + FLAT);
    if (deck != null && deck - s.hr > 4) t = Math.min(t, deck - CLEAR);
    s.crest = Math.round(Math.max(t, s.hr) * 10) / 10; s.rise = s.crest - s.hr;
  }
  // cache: per road piece, runs of consecutive raised samples as polylines [hw, x, z, y, x, z, y ...] (0.1 m)
  const runs = [], r1 = v => Math.round(v * 10) / 10;
  let cur = null;
  for (const s of smp) {
    if (s.rise < .1) { cur = null; continue; }
    if (!cur || cur.r !== s.r || Math.hypot(cur.ex - s.ax, cur.ez - s.az) > .01) { cur = { r: s.r, a: [r1(s.hw), r1(s.ax), r1(s.az), s.crest] }; runs.push(cur); }
    cur.a.push(r1(s.bx), r1(s.bz), s.crest); cur.ex = s.bx; cur.ez = s.bz;
  }
  // drop interior points on a straight run with the same crest (within 5 cm)
  const out = runs.map(({ a }) => {
    const q = a.slice(0, 4);
    for (let i = 4; i < a.length; i += 3) {
      const n = q.length, last = i + 3 >= a.length;
      if (!last && n >= 7) {
        const [px, pz, py] = q.slice(n - 6, n - 3), [cx, cz, cy] = [a[i], a[i + 1], a[i + 2]], [ox, oz] = [q[n - 3], q[n - 2]];
        const dx = cx - px, dz = cz - pz, L = Math.hypot(dx, dz) || 1, off = Math.abs((ox - px) * dz - (oz - pz) * dx) / L;
        if (off < .05 && Math.abs(q[n - 1] - py) < .05 && Math.abs(cy - py) < .05) { q.splice(n - 3, 3); }
      }
      q.push(a[i], a[i + 1], a[i + 2]);
    }
    return q;
  });
  if (STATS) {
    const hist = {}; for (const s of smp) { const k = Math.round(s.rise); hist[k] = (hist[k] || 0) + 1; }
    console.log('rise histogram (m: samples)', JSON.stringify(hist));
    const bins = {}; for (const s of smp) { const b = Math.round(s.x / 2000) * 2; (bins[b] ||= []).push(s); }
    for (const b of Object.keys(bins).sort((a, c) => a - c)) { const A = bins[b], m = k => (A.reduce((t, s) => t + (Number.isFinite(s[k]) ? s[k] : 0), 0) / A.length).toFixed(1); console.log(`  x ${b} km: ${A.length} samples, road ${m('hr')}, park ${m('hp')}, streets ${m('hl')}, rise ${m('rise')}`); }
  }
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify({ note: 'Han levee crest lines (scripts/raise-han-levee.mjs --rebuild). Crest heights are estimates from the DEM: street + 4.5 m, at most park + 8.5 m, at most road + 6.5 m. Each line: [half width, x, z, crest y, x, z, crest y ...] world metres.', lines: out }));
  console.log(`[han-levee] rebuilt ${path.relative(ROOT, CACHE)}: ${smp.length} samples on ${(smp.length * CELL / 1000).toFixed(1)} km of carriageway, ${out.length} crest lines`);
}
for (const a of JSON.parse(fs.readFileSync(CACHE, 'utf8')).lines) {
  for (let i = 4; i < a.length; i += 3) line.push({ ax: a[i - 3], az: a[i - 2], bx: a[i], bz: a[i + 1], hw: a[0], ya: a[i - 1], yb: a[i + 2] });
}

// ── profile raster: T = highest levee or ramp profile at each vertex (decimetres, -inf = none) ──
const T = new Float32Array(N).fill(-Infinity), CREST = new Uint8Array(N), BAND = new Uint8Array(N);
const EDGE = new Float32Array(N).fill(1e9); // distance from the edge of the nearest crest carriageway
const RB = new Uint8Array(N), LOW = new Uint8Array(N); // RB: on a crest or ramp carriageway; LOW: on another ground road
const rampDeck = new Map(); // Ramp carriageway only. The wider shoulders in T can belong to a different road.
const underPaths = pathCeiling(); // cycle paths along the foot of the levee (grade-han-paths.mjs)
const southCeiling = (x, z) => Math.min(underPaths(x, z), seongsuCeiling(x, z), hannamCeiling(x, z), hannamDaeroCeiling(x, z), hannamRampsCeiling(x, z), approachCeiling(x, z));
const underBridge = crossingCeiling(hanJ), ceiling = (x, z) => Math.min(underBridge(x, z), southCeiling(x, z), laneCap(x, z));
function stamp(ax, az, bx, bz, hw, ya, yb, flat, crestBand) {
  const reach = hw + flat, ext = reach + 20 * SLOPE;
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - ext - gx0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + ext - gx0) / CELL));
  const j0 = Math.max(0, Math.floor((Math.min(az, bz) - ext - gz0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + ext - gz0) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const g = j * nx + i, x = gx0 + i * CELL, z = gz0 + j * CELL, [d, t] = segD(x, z, ax, az, bx, bz);
    if (d > ext) continue;
    const y = ya + (yb - ya) * t, p = d <= reach ? y : y - (d - reach) / SLOPE;
    const v = Math.round(Math.min(p, ceiling(x, z)) * 10);
    // two carriageways at their own surveyed heights: on the crest the nearer one counts, not the higher one
    if (crestBand && d <= reach) { if (d - hw < EDGE[g]) { EDGE[g] = d - hw; T[g] = v; } }
    else if (v > T[g] && !(crestBand && EDGE[g] < 1e9)) T[g] = v;
    if (d <= reach) { BAND[g] = 1; if (crestBand) CREST[g] = 1; }
    if (d <= hw + 1) {
      if (crestBand) RB[g] = 1;
      else if (!RB[g]) rampDeck.set(g, Math.max(v, rampDeck.get(g) ?? -Infinity));
    }
  }
}
for (const s of line) stamp(s.ax, s.az, s.bx, s.bz, s.hw, s.ya, s.yb, FLAT, true);

// ── ramps: other ground roads climb to the crest at RAMP_GRADE ──
const nodes = new Map(), nk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
const node = (x, z) => { const k = nk(x, z); let n = nodes.get(k); if (!n) nodes.set(k, n = { x, z, e: [], v: -Infinity }); return n; };
const lineG = new Map();
const sk = (i, j) => i * 100003 + j;
for (const s of line) { const k = sk(Math.floor((s.ax + s.bx) / 100), Math.floor((s.az + s.bz) / 100)); (lineG.get(k) || lineG.set(k, []).get(k)).push(s); }
const crestAt = (x, z, pad) => { // crest height if (x, z) is on the flat crest of a raised levee sample
  let best = -Infinity; const ci = Math.floor(x / 50), cj = Math.floor(z / 50);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const s of lineG.get(sk(i, j)) || [])
    { const [d, t] = segD(x, z, s.ax, s.az, s.bx, s.bz); if (d <= s.hw + pad) best = Math.max(best, s.ya + (s.yb - s.ya) * t); }
  return best;
};
for (const r of roads) { // levee roads too: where a carriageway leaves the levee it ramps down instead of dropping off the crest
  const P = r.pts, hw = r.w * .5;
  let prev = null;
  for (let i = 0; i < P.length; i += 2) {
    const ax = i ? P[i - 2] : P[0], az = i ? P[i - 1] : P[1], L = i ? Math.hypot(P[i] - ax, P[i + 1] - az) : 0, n = Math.max(1, Math.ceil(L / CELL));
    for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
      const x = i ? ax + (P[i] - ax) * k / n : P[0], z = i ? az + (P[i + 1] - az) * k / n : P[1], cur = node(x, z);
      cur.hw = Math.max(cur.hw || 0, hw);
      if (prev && prev !== cur) { const l = Math.hypot(cur.x - prev.x, cur.z - prev.z); prev.e.push([cur, l, hw]); cur.e.push([prev, l, hw]); }
      prev = cur;
    }
  }
}
// The Banpo south rotary passes under Olympic-daero. Its lower road
// shares plan coordinates with the levee but is not a connection to it.
// Do not seed or propagate a raised approach through the graded cells.
const banpoCeiling = new Map();
for (const [x, z, ...dm] of banpoGrade) {
  for (let i = 0; i < dm.length; i++) {
    const g = gIdx(x + i * CELL, z);
    if (g >= 0) banpoCeiling.set(g, dm[i]);
  }
}
const inBanpoCut = n => banpoCeiling.has(gIdx(n.x, n.z));
const heap = [];
const push = n => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].v >= heap[i].v) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].v > heap[m].v) m = l; if (r < heap.length && heap[r].v > heap[m].v) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
for (const n of nodes.values()) {
  if (inBanpoCut(n)) continue;
  const c = crestAt(n.x, n.z, n.hw * .5 + 2);
  if (c > -Infinity) { n.v = c; n.src = true; push(n); }
}
const done = new Set();
while (heap.length) {
  const n = pop(); if (done.has(n)) continue; done.add(n);
  for (const [m, l] of n.e) {
    if (inBanpoCut(m)) continue;
    const v = n.v - RAMP_GRADE * l;
    if (v > m.v && v > hAt(m.x, m.z) + .05) { m.v = v; push(m); }
  }
}
let nRamp = 0;
for (const n of done) for (const [m, l, hw] of n.e) {
  const md = done.has(m);
  if (md && nk(n.x, n.z) > nk(m.x, m.z)) continue;
  if (n.src && m.src) continue; // both ends on the crest: already covered by the levee stamp
  stamp(n.x, n.z, m.x, m.z, hw, n.v, md ? m.v : n.v - RAMP_GRADE * l, RAMP_FLAT, false); nRamp++; // last piece tapers into the ground
}

// ground roads that neither ride the crest nor ramp up to it keep their own ground (edge + LOW_PAD): a street that passes beside
// a levee or bridge approach runs at the foot of its wall, the crest flat and side slope start past it (10 m grid: otherwise the
// street edge leans up the slope in grid-sized teeth, Noryangjin by Nodeul station)
for (const n of nodes.values()) for (const [m, , hw] of n.e) {
  if (done.has(n) || done.has(m)) continue;
  const reach = hw + LOW_PAD;
  for (let j = Math.max(0, Math.floor((Math.min(n.z, m.z) - reach - gz0) / CELL)); j <= Math.min(nz - 1, Math.ceil((Math.max(n.z, m.z) + reach - gz0) / CELL)); j++)
    for (let i = Math.max(0, Math.floor((Math.min(n.x, m.x) - reach - gx0) / CELL)); i <= Math.min(nx - 1, Math.ceil((Math.max(n.x, m.x) + reach - gx0) / CELL)); i++)
      if (segD(gx0 + i * CELL, gz0 + j * CELL, n.x, n.z, m.x, m.z)[0] <= reach) LOW[j * nx + i] = 1;
}
// At the foot of a ramp the lower road band can share a cell with the
// ramp and a parallel crest's 14 m shoulder (Noryangjin). Only the ramp
// sets that join's height. Keep the same grade limit into the lower road,
// in decimetres, including diagonal neighbours. Never trim an actual crest.
for (const [g, y] of rampDeck) {
  RB[g] = 1;
  if (!LOW[g]) continue;
  T[g] = y;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if ((!dx && !dz) || g % nx + dx < 0 || g % nx + dx >= nx) continue;
    const q = g + dz * nx + dx;
    if (V[q] && LOW[q]) T[g] = Math.min(T[g], H[q] + Math.round(10 * CELL * RAMP_GRADE * Math.hypot(dx, dz)));
  }
}
// Adjacent crest and shoulder stamps can still reach the lower road.
// Cap their target, in decimetres, for both protection exports and the bake.
for (const [g, dm] of banpoCeiling) T[g] = Math.min(T[g], dm);
for (let g = 0; g < N; g++) if (T[g] > -Infinity) T[g] = Math.min(T[g], Math.round(10 * southCeiling(gx0 + g % nx * CELL, gz0 + Math.floor(g / nx) * CELL)));
const lowKept = g => LOW[g] && !RB[g];
// --low-out=f: world x,z (m) of those street vertices, for smooth-road-profiles (it levels them with their street)
const LOWOUT = A.find(a => a.startsWith('--low-out='))?.slice(10);
if (LOWOUT) {
  const out = [];
  for (let g = 0; g < N; g++) if (V[g] && lowKept(g) && T[g] > -Infinity && H[g] <= T[g] + 2) out.push(gx0 + (g % nx) * CELL, gz0 + Math.floor(g / nx) * CELL);
  fs.writeFileSync(LOWOUT, JSON.stringify(out));
  console.log(`[han-levee] street vertices beside the levee ${out.length / 2} -> ${LOWOUT}`);
  process.exit(0);
}

// --protect-out=f: world x,z (m) of every vertex a levee or ramp profile reaches, for grade-road-terrain (it never lowers them, so the two steps do not fight)
const PROT = A.find(a => a.startsWith('--protect-out='))?.slice(14);
if (PROT) {
  const out = [];
  // only vertices the apply step below may raise (kept building, deck and water vertices are never raised, so lowering them is safe)
  for (let g = 0; g < N; g++) if (V[g] && T[g] > -Infinity && !bldMask[g] && !fitCut(g) && !deckMask[g] && !(deckNear[g] && !BAND[g]) && !(isW3(g) && !CREST[g]) && !lowKept(g)) out.push(gx0 + (g % nx) * CELL, gz0 + Math.floor(g / nx) * CELL, ...(A.includes('--protect-h') ? [Math.round(T[g])] : []));
  // --protect-h: x, z, profile height (dm) triples, for smooth-road-profiles (it may move them, but never below the profile)
  fs.writeFileSync(PROT, JSON.stringify(out));
  console.log(`[han-levee] protect list ${out.length / (A.includes('--protect-h') ? 3 : 2)} vertices -> ${PROT}`);
  process.exit(0);
}

// ── apply ──
const list = [];
let keptB = 0, keptL = 0, keptD = 0, keptW = 0, keptF = 0, maxR = 0, nGrass = 0;
for (let g = 0; g < N; g++) {
  if (!V[g] || T[g] === -Infinity || T[g] <= H[g]) continue;
  if (bldMask[g]) { keptB++; continue; }
  if (fitCut(g)) { keptF++; continue; }
  if (lowKept(g)) { keptL++; continue; }
  if (deckMask[g] || deckNear[g] && !BAND[g]) { keptD++; continue; } // near a deck only road bands rise (smooth deck datum)
  const w = isW3(g);
  if (w && !CREST[g]) { keptW++; continue; }
  const nh = Math.round(T[g]);
  if (nh <= H[g]) continue;
  list.push([g, H[g], nh, w]); maxR = Math.max(maxR, nh - H[g]);
}
// levee and ramp side slopes (raised at least GRASS_MIN m, off every road band) on paved or bare ground become grass (cover 2):
//   Han levee faces are turfed. Crest and ramp bands keep their cover.
for (const r of list) { const [g, h0, h] = r; if (!r[3] && !BAND[g] && h - h0 >= GRASS_MIN * 10 && (C[g] === 0 || C[g] === 12)) { r[4] = 1; nGrass++; } }
for (const [g, , h, w, gr] of list) { H[g] = h; if (w) C[g] = 6; else if (gr) C[g] = 2; }
const changed = new Map(list.map(([g, h0, h1, w, gr]) => [g, [h0, h1, w ? 6 : gr ? 2 : -1]]));
for (const t of tiles) {
  const { b, n } = t, co = 16 + n * n * 2, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = changed.get((oj + j) * nx + oi + i); if (!c) continue;
    b.writeInt16LE(c[1], 16 + (j * n + i) * 2); if (c[2] >= 0) b[co + j * n + i] = c[2]; t.dirty = true;
  }
}
const dirty = tiles.filter(t => t.dirty);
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
console.log(`[han-levee] ${line.length} crest segments, ${nRamp} ramp pieces, ${list.length} vertices raised (max ${(maxR / 10).toFixed(1)} m), ${nGrass} slope vertices turfed, kept ${keptB} near ${nB} buildings, ${keptL} on streets beside it, ${keptD} under ${nDeck} viaduct deck vertices, ${keptW} water off the crest, tiles ${dirty.length}/${tiles.length}, overview vertices ${ovChanged}`);
if (CHECK) {
  if (list.length) { console.error('[han-levee] --check: levee not raised, run node scripts/raise-han-levee.mjs'); process.exit(1); }
  console.log('[han-levee] --check: clean');
} else if (list.length) {
  for (const t of dirty) fs.writeFileSync(path.join(DIR, t.f), t.b);
  if (ovChanged) fs.writeFileSync(ovPath, ov);
} else console.log('[han-levee] no change');
