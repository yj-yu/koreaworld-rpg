#!/usr/bin/env node
// [ROAD-CONTINUITY] Global 25-Gu Road & Bridge Continuity Regression Suite
// Verifies across ALL 2,624 real chunks + public/data/han-river.json + live chunk-worker.js:
//   1. 0 perpendicular riverside roads chopped by Han River bridge mask (was 47)
//   2. 0 ground arterial roads drowned over water (cover===3 outside Han decks) (was 237)
//   3. 0 facing urban arterial underpass holes across interior Seoul
//   4. 0 crossing elevated viaducts colliding at same height (exact vertex intersection) (was 409)
//   5. 0 viaduct junction vertical step cliffs (> 0.5m) (was 120)
//   6. 0 chunk-edge mid-air bridge cliffs meeting ground roads (was 249) & 0 dropped short stubs (was 34)
//   7. Seamless Han River bridge <-> real OSM approach road alignment & elevation continuity
//   8. Smooth elevated viaduct deck profiles (meanDeckCurvatureM < 0.008m)
//   9. 0 blue soundwalls blocking merging elevated ramps/viaducts across the QA interchange chunks
import { viaductControls } from '../scripts/lib/viaduct-controls.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { yeouiGrade } from '../public/structs/yeoui.js';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  CHUNK_SIZE, chunkKey, decodeChunk, fineHeight, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords,
  RFLAG_BRIDGE, RFLAG_CONT0, RFLAG_CONT1, RFLAG_LAYER_SHIFT, RFLAG_LAYER_MASK, RFLAG_EXPLICIT,
  ROOF_PALETTE,
} from '../src/chunk-format.js';
import { forkContacts, lanesMeet } from '../scripts/lib/deck-forks.mjs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { HAN_BRIDGES } from '../src/han-bridges-src.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES, getWorkerBridges, deckYAt } from '../src/han-geo.js';

globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanData.packed);
const HAN = HAN_BRIDGE_PROFILES.map((b, i) => {
  const d0 = b.decks[0];
  return { ...b, name: HAN_BRIDGES[i][0], bi: i, nx: -b.uz, nz: b.ux, sA: d0.sA, sB: d0.sB, sa: d0.sa, sb: d0.sb, D: d0.D, yA: d0.yA, yB: d0.yB };
});

const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const chunkSet = new Set(Object.keys(manifest.chunks));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
const tiles = new Map();
function tileAt(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(CH, `height_${tx}_${tz}.bin`);
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f), true) : null);
  }
  return tiles.get(k);
}
function H(x, z) {
  const t = tileAt(x, z);
  const g = t ? { x0: t.x0, z0: t.z0, cell: t.cell, nx: t.n, nz: t.n, h: t.heights } : { x0: OV.x0, z0: OV.z0, cell: OV.cell, nx: OV.nx, nz: OV.nz, h: OV.heights };
  const fx = Math.min(Math.max((x - g.x0) / g.cell, 0), g.nx - 1.0001);
  const fz = Math.min(Math.max((z - g.z0) / g.cell, 0), g.nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = g.nx, A = g.h;
  return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v
    : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
}
function coverAt(x, z) {
  const t = tileAt(x, z);
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
}
function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
}
function segDistT(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return [Math.hypot(px - ax - t * dx, pz - az - t * dz), t];
}

// Mirror chunk-worker.js direction-aware Han parallel mask + exact 6-step bisection
function hanMask(x, z, ux, uz) {
  for (const b of HAN) {
    if (Math.abs(ux * b.ux + uz * b.uz) <= 0.72) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    const tol = s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -0.5;
    if (s >= b.sA + 4 && s <= b.sB - 4 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + tol) return true;
  }
  return false;
}
function splitOutsideHan(P) {
  const runs = []; let run = [];
  const cross = (ax, az, bx, bz, ux, uz, h0) => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 6; k++) { const md = (lo + hi) * 0.5; if (hanMask(ax + (bx - ax) * md, az + (bz - az) * md, ux, uz) === h0) lo = md; else hi = md; }
    const t = h0 ? hi : lo;
    return [ax + (bx - ax) * t, az + (bz - az) * t];
  };
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const m = Math.max(1, Math.ceil(L / 8));
    let px = ax, pz = az, ph = hanMask(px, pz, ux, uz);
    if (i === 0 && !ph) run.push([px, pz]);
    for (let k = 1; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m, h = hanMask(x, z, ux, uz);
      if (h !== ph) { const cp = cross(px, pz, x, z, ux, uz, ph); if (ph) run = [cp]; else { run.push(cp); if (run.length > 1) runs.push(run); run = []; } }
      if (!h) run.push([x, z]);
      px = x; pz = z; ph = h;
    }
  }
  if (run.length > 1) runs.push(run);
  return runs;
}
function touchesHanDeck(x, z) {
  for (const b of HAN) {
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
    if (s >= b.sA - 16 && s <= b.sB + 16 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 16) return b;
  }
  return null;
}

// Load all 2,624 chunks
const files = fs.readdirSync(CH).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).sort();
assert.equal(files.length, 2624, 'Expected 2,624 Seoul chunks');

const gk = (i, j) => i * 100003 + j;
const EG = 4, G = 25;
const allRoads = [], roadGrid = new Map(), bGrid = new Map(), artEnds = [];
for (const f of files) {
  const dec = decodeChunk(ab(path.join(CH, f)));
  for (const b of dec.buildings) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 0; i < b.pts.length; i += 2) {
      x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]);
      z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]);
    }
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++)
      for (let gz = Math.floor(z0 / G); gz <= Math.floor(z1 / G); gz++) {
        const k = gk(gx, gz); let a = bGrid.get(k); if (!a) bGrid.set(k, a = []); a.push(b.pts);
      }
  }
  for (let ri = 0; ri < dec.roads.length; ri++) {
    const r = dec.roads[ri];
    if (r.pts.length < 4) continue;
    const P = r.pts;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, tot = 0;
    for (let i = 0; i < P.length; i += 2) {
      x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]);
      if (i) tot += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]);
    }
    const rec = { id: allRoads.length, tx: dec.tx, tz: dec.tz, ri, c: r.c, w: r.w, flags: r.flags, pts: P, tot, x0, z0, x1, z1 };
    allRoads.push(rec);
    if (r.c <= 5) {
      for (let i = 0; i + 3 < P.length; i += 2) {
        const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
        for (let gx = Math.floor(Math.min(ax, bx) / G); gx <= Math.floor(Math.max(ax, bx) / G); gx++)
          for (let gz = Math.floor(Math.min(az, bz) / G); gz <= Math.floor(Math.max(az, bz) / G); gz++) {
            const k = gk(gx, gz); let a = roadGrid.get(k); if (!a) roadGrid.set(k, a = []); a.push([ax, az, bx, bz, rec]);
          }
      }
      if (r.c <= 2) {
        const n = P.length;
        const d0x = P[0] - P[2], d0z = P[1] - P[3], l0 = Math.hypot(d0x, d0z) || 1;
        const d1x = P[n - 2] - P[n - 4], d1z = P[n - 1] - P[n - 3], l1 = Math.hypot(d1x, d1z) || 1;
        artEnds.push({ x: P[0], z: P[1], ux: d0x / l0, uz: d0z / l0, c: r.c, r: rec });
        artEnds.push({ x: P[n - 2], z: P[n - 1], ux: d1x / l1, uz: d1z / l1, c: r.c, r: rec });
      }
    }
  }
}

// 1) Perpendicular riverside roads chopped by Han bridge mask: MUST BE 0
let perpChopped = 0;
for (const r of allRoads) {
  if (r.c > 3) continue;
  const P = r.pts;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    for (const b of HAN) {
      const px = mx - b.x1, pz = mz - b.z1, s = px * b.ux + pz * b.uz;
      if (s >= b.sw0 - 5 && s <= b.sw1 + 5 && Math.abs(px * b.nx + pz * b.nz) <= b.w * 0.5 + 80) {
        if (Math.abs(ux * b.ux + uz * b.uz) <= 0.72 && hanMask(mx, mz, ux, uz)) perpChopped++;
      }
    }
  }
}
assert.equal(perpChopped, 0, `Perpendicular riverside roads chopped by Han mask: ${perpChopped}`);

// 2) Ground arterial roads crossing WATER (cover === 3) outside Han decks: MUST BE 0
let groundOverWaterArterial = 0;
for (const r of allRoads) {
  if (r.c > 4 || (r.flags & RFLAG_BRIDGE)) continue;
  const P = r.pts;
  let overW = 0;
  for (let i = 0; i + 3 < P.length; i += 2) {
    const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3];
    const L = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / L, uz = (bz - az) / L;
    const m = Math.max(1, Math.ceil(L / 4));
    for (let k = i === 0 ? 0 : 1; k <= m; k++) {
      const x = ax + (bx - ax) * k / m, z = az + (bz - az) * k / m;
      if (coverAt(x, z) === 3 && !hanMask(x, z, ux, uz) && !touchesHanDeck(x, z)) overW++;
    }
  }
  if (overW >= 2) groundOverWaterArterial++;
}
assert.equal(groundOverWaterArterial, 0, `Ground roads crossing water outside Han decks: ${groundOverWaterArterial}`);

// 3) Facing urban arterial underpass holes across interior Seoul: MUST BE 0
const hasOtherRoad = (x, z, r, tol) => {
  const i0 = Math.floor(x / G), j0 = Math.floor(z / G);
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++)
    for (const s of roadGrid.get(gk(i0 + di, j0 + dj)) || [])
      if (s[4] !== r && segDistT(x, z, s[0], s[1], s[2], s[3])[0] <= tol) return true;
  return false;
};
const hitsBldg = (x, z) => (bGrid.get(gk(Math.floor(x / G), Math.floor(z / G))) || []).some(P => pip(x, z, P));
const deadArt = artEnds.filter(e => !hasOtherRoad(e.x, e.z, e.r, 12));
// covered road pieces drawn by public/structs (road-structures.bin type 2 tunnel, 4 underpass): ends joined through them are not holes
// (Changdong Nohae-ro under the station house, scripts/add-station-underpasses.mjs)
const coveredEnds = [];
{
  const sb = fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin')), n = sb.readUInt32LE(4);
  for (let k = 0, o = 8; k < n; k++) {
    const t = sb[o], m = sb.readUInt16LE(o + 2); o += 4;
    const pt = i => [sb.readInt32LE(o + i * 10) / 10, sb.readInt32LE(o + i * 10 + 4) / 10];
    if ((t == 2 || t == 4) && m >= 2) coveredEnds.push([pt(0), pt(m - 1)]);
    o += m * 10;
  }
}
const covered = (a, b) => coveredEnds.some(([p, q]) => [[p, q], [q, p]].some(([u, v]) => Math.hypot(u[0] - a.x, u[1] - a.z) < 3 && Math.hypot(v[0] - b.x, v[1] - b.z) < 3));
let facingUnderpassGaps = 0;
for (let i = 0; i < deadArt.length; i++) for (let j = i + 1; j < deadArt.length; j++) {
  const a = deadArt[i], b = deadArt[j];
  if (a.r === b.r || a.c !== b.c) continue;
  if (covered(a, b)) continue;
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if (d < 20 || d > 220) continue;
  const vx = dx / d, vz = dz / d;
  if (a.ux * vx + a.uz * vz < 0.92 || -(b.ux * vx + b.uz * vz) < 0.92) continue;
  const mx = (a.x + b.x) * 0.5, mz = (a.z + b.z) * 0.5;
  if (hasOtherRoad(mx, mz, null, 18)) continue;
  const tx = Math.floor(mx / CHUNK_SIZE), tz = Math.floor(mz / CHUNK_SIZE);
  if (!chunkSet.has(chunkKey(tx, tz)) || !chunkSet.has(chunkKey(tx + 1, tz)) || !chunkSet.has(chunkKey(tx - 1, tz))
      || !chunkSet.has(chunkKey(tx, tz + 1)) || !chunkSet.has(chunkKey(tx, tz - 1))) continue;
  const rise = H(mx, mz) - (H(a.x, a.z) + H(b.x, b.z)) * 0.5;
  if (rise > 12 || coverAt(mx, mz) === 3 || coverAt(mx, mz) === 1) continue;
  let hb = false;
  for (let s = 1; s < 10; s++) if (hitsBldg(a.x + dx * s / 10, a.z + dz * s / 10)) { hb = true; break; }
  if (!hb) facingUnderpassGaps++;
}
assert.equal(facingUnderpassGaps, 0, `Facing urban arterial underpass holes: ${facingUnderpassGaps}`);

// Index all road endpoints and active bridges
const TIER_H = [6.5, 13.0, 19.5, 0.45];
const endGrid = new Map(), brGrid = new Map();
const activeBridges = [];
for (const r of allRoads) {
  const P = r.pts, n = P.length;
  const d0x = P[2] - P[0], d0z = P[3] - P[1], l0 = Math.hypot(d0x, d0z) || 1;
  const d1x = P[n - 4] - P[n - 2], d1z = P[n - 3] - P[n - 1], l1 = Math.hypot(d1x, d1z) || 1;
  r.eDir = [[d0x / l0, d0z / l0], [d1x / l1, d1z / l1]];
  for (const [ei, x, z, ux, uz] of [[0, P[0], P[1], r.eDir[0][0], r.eDir[0][1]], [1, P[n - 2], P[n - 1], r.eDir[1][0], r.eDir[1][1]]]) {
    const k = gk(Math.floor(x / EG), Math.floor(z / EG));
    let a = endGrid.get(k); if (!a) endGrid.set(k, a = []);
    a.push({ r, ei, x, z, ux, uz });
  }
  if ((r.flags & RFLAG_BRIDGE) && r.c <= 5) {
    const runs = splitOutsideHan(P);
    if (!runs.length) continue;
    assert.ok(r.flags & RFLAG_EXPLICIT, `Active bridge c_${r.tx}_${r.tz}#${r.ri} missing RFLAG_EXPLICIT`);
    r.runs = runs;
    r.tier = (r.flags & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT;
    r.deckH = TIER_H[r.tier];
    activeBridges.push(r);
    for (let i = Math.floor(r.x0 / G); i <= Math.floor(r.x1 / G); i++)
      for (let j = Math.floor(r.z0 / G); j <= Math.floor(r.z1 / G); j++) {
        const k = gk(i, j);
        let a = brGrid.get(k); if (!a) brGrid.set(k, a = []);
        a.push(r);
      }
  }
}

const nearEnds = (x, z, tol = 2.5) => {
  const i0 = Math.floor(x / EG), j0 = Math.floor(z / EG), out = [];
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
    for (const o of endGrid.get(gk(i0 + di, j0 + dj)) || []) if (Math.hypot(o.x - x, o.z - z) <= tol) out.push(o);
  }
  return out;
};

// 4) Crossing elevated viaducts colliding at same height (vertex-exact intersection): MUST BE 0
function segIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const r1x = bx - ax, r1z = bz - az, r2x = dx - cx, r2z = dz - cz;
  const den = r1x * r2z - r1z * r2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((cx - ax) * r2z - (cz - az) * r2x) / den;
  const u = ((cx - ax) * r1z - (cz - az) * r1x) / den;
  if (t >= -1e-4 && t <= 1 + 1e-4 && u >= -1e-4 && u <= 1 + 1e-4) {
    const dot = Math.abs((r1x * r2x + r1z * r2z) / (Math.hypot(r1x, r1z) * Math.hypot(r2x, r2z) || 1));
    return dot < 0.85 ? [ax + t * r1x, az + t * r1z] : null;
  }
  return null;
}

// The surveyed height of a deck at a crossing (scripts/lib/viaduct-controls.mjs): [first end, last end, [[distance, height], ...]].
const dm = v => Math.round(v * 10) / 10;
function surveyAt(r, x, z) {
  const P = r.pts, n = P.length, row = viaductControls.get([P[0], P[1], P[n - 2], P[n - 1]].map(dm).join());
  if (!row) return null;
  let at = 0, best = Infinity, length = 0;
  for (let i = 0; i + 3 < n; i += 2) {
    const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz) || 1;
    const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / l / l)), d = Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z);
    if (d < best) { best = d; at = length + l * t; }
    length += l;
  }
  const marks = [[0, row[0]], ...row[2], [length, row[1]]], k = Math.max(1, marks.findIndex(m => m[0] >= at)), [s0, y0] = marks[k - 1], [s1, y1] = marks[k];
  return y0 + (y1 - y0) * (at - s0) / (s1 - s0 || 1);
}

let crossingTotal = 0, sameHeightCollisions = 0;
for (const a of activeBridges) {
  const aP = a.pts;
  const nearA = (x, z) => Math.hypot(x - aP[0], z - aP[1]) <= 2.5 || Math.hypot(x - aP[aP.length - 2], z - aP[aP.length - 1]) <= 2.5;
  const cand = new Set();
  for (let i = Math.floor(a.x0 / G); i <= Math.floor(a.x1 / G); i++)
    for (let j = Math.floor(a.z0 / G); j <= Math.floor(a.z1 / G); j++)
      for (const b of brGrid.get(gk(i, j)) || []) if (b.id > a.id) cand.add(b);
  for (const b of cand) {
    if (b.x1 < a.x0 || b.x0 > a.x1 || b.z1 < a.z0 || b.z0 > a.z1) continue;
    const bP = b.pts;
    const nearB = (x, z) => Math.hypot(x - bP[0], z - bP[1]) <= 2.5 || Math.hypot(x - bP[bP.length - 2], z - bP[bP.length - 1]) <= 2.5;
    let hit = false;
    for (const ra of a.runs) for (const rb of b.runs) {
      for (let i = 0; i + 1 < ra.length && !hit; i++)
        for (let j = 0; j + 1 < rb.length && !hit; j++) {
          const pt = segIntersect(ra[i][0], ra[i][1], ra[i + 1][0], ra[i + 1][1], rb[j][0], rb[j][1], rb[j + 1][0], rb[j + 1][1]);
          if (pt && !(nearA(pt[0], pt[1]) && nearB(pt[0], pt[1]))) hit = pt;
        }
    }
    if (hit) {
      crossingTotal++;
      // The layer is only a rank. Two decks of one rank still clear each other where their surveyed heights do.
      const ya = surveyAt(a, ...hit), yb = surveyAt(b, ...hit);
      if (Math.abs(a.deckH - b.deckH) < 5.5 && !(ya !== null && yb !== null && Math.abs(ya - yb) >= 5.5)) sameHeightCollisions++;
    }
  }
}
assert.equal(sameHeightCollisions, 0, `Same-height viaduct crossing collisions (<5.5m tier clearance): ${sameHeightCollisions}/${crossingTotal}`);

// 5 & 6) Chunk-edge mid-air bridge cliffs meeting ground roads (0), Y-fork floating ground portals (0) & dropped short stubs (0)
// A lane splitting off a five-lane deck has an offset centreline.
// Disallow any gap or incorrect vertical order at those four contacts.
const {self:previousWorker,postMessage:post}=globalThis;
const forks = await forkContacts(manifest,activeBridges);
globalThis.self=previousWorker;
globalThis.postMessage=post;
assert.equal(forks.count,4,'two incoming and two outgoing deck contacts');
{
  const strip=(x,z,y,w,n)=>({pts:[[x,z],[x,z+10]],ys:[y,y],w,n});
  const a=strip(0,0,18,20,5), b=strip(8,9,18,4,1);
  assert.ok(lanesMeet(a,b,0,0));
  const turn=strip(0,10,18,20,5);
  turn.pts[1]=[.8,10+Math.sqrt(100-.8*.8)];
  assert.ok(!lanesMeet(a,turn,4,4),'outside lane gap at a turn');
  assert.ok(lanesMeet(a,turn,0,0),'inside lane still overlaps');
  assert.ok(!lanesMeet(a,b,1,0)); // Wrong lane.
  assert.ok(!lanesMeet(a,strip(8,10.1,18,4,1),0,0)); // Open end.
  assert.ok(!lanesMeet(a,strip(8,9,18.6,4,1),0,0)); // Step.
  assert.ok(!lanesMeet(a,strip(10,9,18,4,1),0,0)); // Too little overlap.
}
let edgeCliffs = 0, droppedStubs = 0, yForkFloatingCliffs = 0;
for (const r of activeBridges) {
  if (r.tier === 3) continue;
  const hcx0 = r.tx * CHUNK_SIZE, hcz0 = r.tz * CHUNK_SIZE;
  const P = r.pts, n = P.length;
  const cFlags = [!!(r.flags & RFLAG_CONT0), !!(r.flags & RFLAG_CONT1)];
  let hasElevConn = [false, false];
  for (let ei = 0; ei < 2; ei++) {
    const ex = ei ? P[n - 2] : P[0], ez = ei ? P[n - 1] : P[1];
    const [ux, uz] = r.eDir[ei];
    const nearEdge = Math.abs(ex - hcx0 - 250) > 228 || Math.abs(ez - hcz0 - 250) > 228;
    const peers = nearEnds(ex, ez, 2.5).filter(o => o.r.id !== r.id);
    const elevPeers = peers.filter(o => (o.r.flags & RFLAG_BRIDGE) && o.r.c <= 5 && ((o.r.flags & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT) !== 3);
    const oppElevPeer = elevPeers.some(o => ux * o.ux + uz * o.uz <= 0.35) || forks.has(r,ei);
    const gndPeer = peers.some(o => !(o.r.flags & RFLAG_BRIDGE) && o.r.c <= 5);
    const hanPeer = !!touchesHanDeck(ex, ez);
    hasElevConn[ei] = oppElevPeer || hanPeer;
    if (nearEdge && !oppElevPeer && !hanPeer && gndPeer && cFlags[ei]) edgeCliffs++;
    if (cFlags[ei] && !oppElevPeer && !hanPeer) yForkFloatingCliffs++;
  }
  // Yeouiharyu pieces get their own surveyed-plan profile at runtime (public/structs/yeoui.js yeouiGrade), not the stub drop.
  const yeoui = () => { const Q = []; for (let i = 0; i < n; i += 2) Q.push([P[i], P[i + 1]]); return yeouiGrade(Q, Q.map(() => 0), r, () => 0, 0); };
  if (r.tot < 22 && (hasElevConn[0] || hasElevConn[1]) && !cFlags[0] && !cFlags[1] && !yeoui()) droppedStubs++;
}
assert.equal(edgeCliffs, 0, `Chunk-edge mid-air cliffs meeting ground roads: ${edgeCliffs}`);
assert.equal(yForkFloatingCliffs, 0, `Same-direction Y-fork ground-portal floating cliffs: ${yForkFloatingCliffs}`);
assert.equal(droppedStubs, 0, `Short interior bridge stubs dropped to ground: ${droppedStubs}`);

// 6b) Global 2,624-chunk cross-chunk & same-chunk elevated vertical step cliff check (> 0.5m within 2.5m): MUST BE 0
const hanBridges = getWorkerBridges();
{
  const ovH = (x, z) => {
    const fx = Math.min(Math.max((x - OV.x0) / OV.cell, 0), OV.nx - 1.0001), fz = Math.min(Math.max((z - OV.z0) / OV.cell, 0), OV.nz - 1.0001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = OV.nx, A = OV.heights;
    return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v
      : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
  };
  const datumAt = (x, z) => { let s = 0; for (let a = -30; a <= 30; a += 30) for (let b = -30; b <= 30; b += 30) s += ovH(x + a, z + b); return s / 9; };
  const hanEndY = (x, z, ux, uz) => {
    for (const b of hanBridges) {
      if (b.railOnly || x < b.x0 || x > b.x1b || z < b.z0 || z > b.z1b || Math.abs(ux * b.ux + uz * b.uz) <= 0.3) continue;
      const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz;
      if (Math.abs(px * b.nx + pz * b.nz - (b.off[Math.round(s)] || 0)) > b.w * 0.5 + 10 || s < b.sA - 16 || s > b.sB + 16) continue;
      const sc = Math.max(b.sA, Math.min(b.sB, s));
      return deckYAt(b, sc);
    }
    return null;
  };
  const RY = WORKER_TABLES[5], sk4 = (x, z) => Math.round(x * 0.25) + ',' + Math.round(z * 0.25);
  const byChunk = new Map();
  for (const r of activeBridges) { const k = `${r.tx},${r.tz}`; let a = byChunk.get(k); if (!a) byChunk.set(k, a = []); a.push(r); }
  const allElevEnds = [];
  for (const [, list] of byChunk) {
    const tx = list[0].tx, tz = list[0].tz, hcx0 = tx * CHUNK_SIZE, hcz0 = tz * CHUNK_SIZE;
    const maskHan = hanBridges.some(b => hcx0 + 620 >= b.x0 && hcx0 - 120 <= b.x1b && hcz0 + 620 >= b.z0 && hcz0 - 120 <= b.z1b);
    const brH = {};
    for (const r of list) {
      if (r.tier === 3) continue;
      for (const run of r.runs) for (const p of [run[0], run.at(-1)]) { const k = sk4(p[0], p[1]); brH[k] = Math.min(brH[k] ?? 99, TIER_H[r.tier]); }
    }
    for (const r of list) {
      for (const P of r.runs) {
        const n = P.length;
        let tot = 0; for (let i = 1; i < n; i++) tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const endC = [0, n - 1].map((idx, e) => {
          const p = P[idx], a = P[e ? idx - 1 : 0], b = P[e ? idx : 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const hy = maskHan ? hanEndY(p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l) : null;
          return [!!(r.flags & (e ? RFLAG_CONT1 : RFLAG_CONT0)) || hy != null, hy];
        });
        const c0 = endC[0][0], c1 = endC[1][0], isLow = r.tier === 3 && !c0 && !c1;
        if (!(isLow ? tot >= 6 : tot >= 4 || c0 || c1)) continue;
        const dy = isLow ? RY[r.c] : RY[0], wf = 3.55 + (isLow ? 1.5 : 4.5), deckH = TIER_H[r.tier];
        for (const [e, idx] of [[0, 0], [1, n - 1]]) {
          const [on, hy] = endC[e], [px, pz] = P[idx], bh = brH[sk4(px, pz)] ?? deckH;
          const h = !on || isLow ? 0 : hy != null ? Math.max(0, hy - datumAt(px, pz) - dy) : r.tier === 3 ? bh : Math.min(deckH, bh);
          const y = Math.max((on && !isLow ? datumAt(px, pz) : H(px, pz)) + dy + h, on && coverAt(px, pz) === 3 ? wf : -1e9);
          allElevEnds.push({ tx, tz, id: r.id, x: px, z: pz, y });
        }
      }
    }
  }
  const eGrid2 = new Map();
  for (const e of allElevEnds) { const k = gk(Math.floor(e.x / EG), Math.floor(e.z / EG)); let a = eGrid2.get(k); if (!a) eGrid2.set(k, a = []); a.push(e); }
  let globalCrossChunkCliffs = 0, globalSameChunkCliffs = 0;
  for (const a of allElevEnds) {
    const i0 = Math.floor(a.x / EG), j0 = Math.floor(a.z / EG);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++)
      for (const b of eGrid2.get(gk(i0 + di, j0 + dj)) || []) {
        if (b.id <= a.id) continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) <= 2.5 && Math.abs(a.y - b.y) > 0.5) {
          if (a.tx === b.tx && a.tz === b.tz) globalSameChunkCliffs++; else globalCrossChunkCliffs++;
        }
      }
  }
  assert.equal(globalCrossChunkCliffs, 0, `Global cross-chunk elevated step cliffs (>0.5m): ${globalCrossChunkCliffs}`);
  assert.equal(globalSameChunkCliffs, 0, `Global same-chunk elevated step cliffs (>0.5m): ${globalSameChunkCliffs}`);
}

// 7) Han River bridge alignment & bank continuity
const isRail = i => (1 << i) & 0x100442;
// 청담대교 북단은 강변북로와 7호선 위로 계속되는 고가다. 지상에 닿으면
// 오히려 끊긴 것이다. 교량 끝 바깥에서 별도 워커가 그린 접속로 양방향을 검사한다.
// 비교 기준은 보통 교대와 같다. 교량 자체를 지지면으로 다시 읽지 않도록 끝 밖만 조회한다.
async function checkElevatedJoin(b, deck) {
  const { ChunkCollider, createDeckSampler, pickY } = await import('../src/streamer.js');
  const coll = new ChunkCollider(), loaded = new Map();
  let res;
  globalThis.self = {postMessage: m => { res = m; }};
  await import('../src/chunk-worker.js?elevated-join='+b.bi);
  await self.onmessage({data:{type:'init', grid:manifest.grid, overview:OV, hanBridges,
    roofPalette:ROOF_PALETTE, tables:WORKER_TABLES, structs:ab(path.join(ROOT,'public/data/road-structures.bin')),
    sm:new URL('../public/structs/road-structs.js',import.meta.url).href}});
  assert.equal(res.type,'ready');
  const chunks = b.bi===9 ? [[-5,8],[-5,7]] : b.bi===15 ? [[7,5],[7,6],[7,7],[8,7]] : [[14,7],[15,7],[15,8],[15,6],[16,6]];
  for (const [tx,tz] of chunks) {
    const key = tx + ',' + tz;
    await self.onmessage({data:{type:'build', key, id:tx, lod:'near', buffer:ab(path.join(CH,`c_${tx}_${tz}.bin`)),
      demBuf:ab(path.join(CH,`height_${Math.floor(tx/2)}_${Math.floor(tz/2)}.bin`))}});
    assert.equal(res.type,'built');
    coll.setRoad(key,res.road,res.roadSegs);
    coll.setChunk(key,res.coll);
    loaded.set(key,{tx,tz,lod:'near',rs:res.roadSegs});
  }
  // 동호대교 양단은 강변 도로 위의 고가 접속로다. 중앙 철로를 피해 양쪽 차로에서
  // 교량 끝을 지나 접속로까지 실제 주행면의 높이와 충돌을 검사한다.
  if (b.bi===15) {
    for (const [sEnd,dir] of [[deck.sA,-1],[deck.sB,1]]) {
      const end=deckYAt(deck,sEnd);
      for (const lane of [-15.5,-9.5,9.5,15.5]) {
        let prev=end;
        for (let t=-8;t<=8;t+=.25) {
          const s=sEnd+dir*t, x=b.x1+b.ux*s+b.nx*lane, z=b.z1+b.uz*s+b.nz*lane;
          const y=coll.roadAt(x,z,prev+.8,prev);
          assert.ok(Math.abs(y-prev)<.12 && Math.abs(y-end)<.4,'동호대교 고가 단차 '+[sEnd,lane,t,y,prev,end]);
          assert.ok(!coll.push({x,z},1.7,y+.6),'동호대교 진출 충돌 '+[sEnd,lane,t]);
          prev=y;
        }
      }
    }
    return;
  }
  const end = deckYAt(deck,deck.sB);
  const at = (t,l) => {
    const s=deck.sB+t, off=l+hanBridges[b.bi].off[deck.sB];
    return [b.x1+b.ux*s+b.nx*off,b.z1+b.uz*s+b.nz*off];
  };
  if (b.bi===9) {
    for (const lane of [-5.6,-2.3,2.3,5.6]) {
      let prev=end;
      for (let t=-8;t<=8;t+=.25) {
        const [x,z]=at(t,lane), y=coll.roadAt(x,z,prev+.8,prev);
        assert.ok(Math.abs(y-prev)<.15 && Math.abs(y-end)<.4,'원효대교 북단 고가 단차 '+[lane,t,y]);
        assert.ok(!coll.push({x,z},1.606,y+.6),'원효대교 북단 진출 충돌 '+[lane,t]);
        prev=y;
      }
    }
    return;
  }
  // 북단의 만곡축은 직선축 동쪽 3 m다. 양쪽 난간 안에서 보이는
  // 8 m 연장부 전체를 훑어 중앙부의 좁은 틈과 바깥 차로도 검사한다.
  for (let off=-13; off<=13; off+=.25) {
    let prev = end;
    for (let t=.25; t<=8; t+=.25) {
      const [x,z] = at(t,off);
      const y = coll.roadAt(x,z,end+.8,end);
      assert.ok(Math.abs(y-prev) <= .35 && Math.abs(y-end) <= .8, '청담대교 북단 고가 단절 '+[off,t,y,prev]);
      prev = y;
    }
  }
  // 7.5 m 능동로 램프로 합류하는 차의 이전 높이로 천장과 난간 충돌을 판정한다.
  const sample=createDeckSampler(loaded,()=>loaded.size);
  for (const lane of [9.75,10.5,12]) {
    let y=end;
    for (let i=1;i<=650;i++) {
      const t=i/10, u=Math.max(0,Math.min(1,(t-8)/38));
      const [x,z]=at(t,lane+(4.5-lane)*u*u*(3-2*u));
      assert.ok(!coll.push({x,z},1.7,y+.6) && coll.roadCeilAt(x,z,y,y+1.45)>=y+1.45,
        '청담대교 북단 진출 충돌 '+[lane,t,x,z]);
      const next=pickY(coll.roadAt(x,z,y+3.2,y),sample(x,z,y,3.2),y);
      assert.ok(Math.abs(next-y)<.15,'청담대교 능동로 합류 단차 '+[lane,t,y,next]);
      y=next;
    }
    assert.ok(Math.abs(y-end)<.2,'능동로 램프 이탈 '+[lane,y]);
  }
  const [x,z]=at(8,10.5), ground=H(x,z), lower=coll.roadAt(x,z,ground+.5,ground);
  assert.ok(Math.abs(lower-ground)<.2 && !coll.push({x,z},1.7,lower+.6),'청담대교 하부 지상로');
  const ceiling=coll.roadCeilAt(x,z,lower,end);
  assert.ok(ceiling-lower>4.5 && ceiling<end,'청담대교 하부 통과 높이 '+[lower,ceiling]);
  const [rx,rz]=at(4,14.5);
  assert.ok(coll.push({x:rx,z:rz},1.7,end+.6),'청담대교 진출부 바깥 난간');
}
let hanAlignedBridges = 0, hanBadEnds = 0, hanMaxEndDive = 0, hanViaductEnds = 0;
const HAN_VIADUCT_ENDS = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'audit/han-bridges.json'), 'utf8')).bridges
  .flatMap((b, bi) => ['A', 'B'].filter(e => b.decks?.[0]?.['viaduct' + e]).map(e => bi + e)));
for (const b of HAN) {
  const d0 = b.decks[0];
  for (const [sEnd, dir] of [[d0.sA, 1], [d0.sB, -1]]) {
    const ex = b.x1 + b.ux * sEnd, ez = b.z1 + b.uz * sEnd;
    const fx = b.x1 + b.ux * (sEnd + dir * 8), fz = b.z1 + b.uz * (sEnd + dir * 8);
    // Use the surveyed approaches wherever the original DEM has been replaced.
    const land = (x,z) => { const t=tileAt(x,z); return (t && fineHeight(t,x,z)) ?? H(x,z); };
    const endGap = deckYAt(d0, sEnd) - land(ex, ez);
    const footGap = deckYAt(d0, sEnd + dir * 8) - land(fx, fz);
    if (b.bi === 15) {
      assert.ok(endGap > 8 && footGap > 7, '동호대교 하부 도로 공간 부족 '+[sEnd,endGap,footGap]);
      if (dir === 1) await checkElevatedJoin(b, d0);
    } else if ((b.bi === 18 || b.bi === 9) && dir === -1) await checkElevatedJoin(b, d0);
    // Ends that build-han-bridges marks as continuing onto a mapped viaduct (OSM layer evidence there) are not meant to
    // touch the ground; tests/han-bridges.mjs checks those joins (Dongjak and Banpo south since 1f61a42d).
    else if (HAN_VIADUCT_ENDS.has(b.bi + (dir === 1 ? 'A' : 'B'))) hanViaductEnds++;
    else if (endGap > 0.35 || footGap > 0.8) hanBadEnds++;
    if (!isRail(b.bi) && b.bi >= 2 && b.bi <= 24) hanMaxEndDive = Math.max(hanMaxEndDive, -endGap);
  }
  if (!isRail(b.bi)) hanAlignedBridges++;
}
assert.equal(hanBadEnds, 0, `Han River bridge floating/ungrounded ends: ${hanBadEnds}`);

// 8 & 9) Boot REAL chunk-worker.js on major Seoul IC & viaduct chunks to verify:
//   - 0 interior junction vertical step cliffs (> 0.5m)
//   - Smooth concrete girder profile (meanDeckCurvatureM < 0.008m, interior < 0.005m)
//   - Open viaduct merge clearance (0 soundwall triangles blocking another merging elevated deck)

let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href+'?road-continuity');
const send = async m => { lastMsg = null; await self.onmessage({ data: m }); return lastMsg; };
// With the road structures, as in the game: without them the fitted heights of the decks are not read.
await send({ type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES,
  structs: ab(path.join(ROOT, 'public/data/road-structures.bin')), sm: new URL('../public/structs/road-structs.js', import.meta.url).href });
assert.equal(lastMsg.type, 'ready');

const QA_CHUNKS = [
  [7, 5, 'dongho-north-ic'],
  [8, 5, 'dongho-seongsu-gangbyeon'],
  [9, 5, 'seongsu-gangbyeon'],
  [10, 5, 'seongsu-north-ic'],
  [9, 7, 'seongsu-south-ic'],
  [-7, 6, 'mapo-north-ic'],
  [-5, 8, 'wonhyo-north-ic'],
  [5, 7, 'hannam-north-ic'],
  [0, 11, 'dongjak-north-ic'],
  [0, 13, 'olympic-exp'],
  [-1, 13, 'olympic-west-ic'],
  [11, -8, 'jungnang-ic'],
  [10, -8, 'jungnang-west-ic'],
  [14, 7, 'yeongdong-north-ic'],
  [15, 7, 'gangbyeon-start'],
  [26, 20, 'four-tier-stack-ic'],
  [-1, 2, 'seoul-station'],
];

let junctionStepCliffs = 0, elevWaysChecked = 0, curvSum = 0, curvCount = 0, intCurvSum = 0, intCurvCount = 0, maxInteriorStep = 0;
let blockedMergeSoundwalls = 0, totalSoundwallTris = 0;
for (const [tx, tz, label] of QA_CHUNKS) {
  const f = path.join(CH, `c_${tx}_${tz}.bin`);
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2);
  const ndx = (tx & 1) ? 1 : -1, ndz = (tz & 1) ? 1 : -1;
  const loadT = (a, b) => { const tf = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(tf) ? ab(tf) : null; };
  const demBuf = loadT(0, 0);
  const extraDemBufs = [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => loadT(a, b)).filter(Boolean);
  const res = await send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(f), demBuf, extraDemBufs });
  assert.equal(res.type, 'built', `${label} build failed`);

  const elev = res.roadSegs.filter(s => s.ys && s.ys.length >= 2);
  const ends = [];
  for (const s of elev) {
    elevWaysChecked++;
    ends.push({ x: s.pts[0][0], z: s.pts[0][1], y: s.ys[0], s });
    ends.push({ x: s.pts.at(-1)[0], z: s.pts.at(-1)[1], y: s.ys.at(-1), s });
    for (let i = 1; i + 1 < s.ys.length; i++) {
      const d1 = Math.abs(s.ys[i] - s.ys[i - 1]), d2 = Math.abs(s.ys[i + 1] - s.ys[i]);
      const cv = Math.abs(s.ys[i - 1] - 2 * s.ys[i] + s.ys[i + 1]);
      maxInteriorStep = Math.max(maxInteriorStep, d1, d2);
      curvSum += cv; curvCount++;
      if (i > 18 && i < s.ys.length - 19) { intCurvSum += cv; intCurvCount++; }
    }
  }
  // A moved deck end can miss its keyed grade. All three arms at the
  // north fork can then fall together, with no step between them.
  if (tx===0 && (tz===11 || tz===13)) {
    const b = hanBridges[12], d = b.decks[0], north = tz===11;
    const end = north ? d.sB : d.sA, joins = new Set();
    for (const {s:r,x,z,y} of ends) {
      const along = (x-b.x1)*b.ux+(z-b.z1)*b.uz;
      const across = (x-b.x1)*b.nx+(z-b.z1)*b.nz;
      if (r.c>1 || Math.abs(across)>40 || Math.abs(along-end)>(north ? 50 : 5)) continue;
      assert.ok(Math.abs(y-deckYAt(d,end))<.15, '동작대교 접속 단차 '+[x,z,y]);
      joins.add(r);
    }
    assert.equal(joins.size,north ? 5 : 6,'동작대교 접속로 '+label);
    for (const {pts,ys} of joins) {
      const key = [...pts[0],...pts.at(-1)].map(dm).join(), fit = viaductControls.get(key);
      assert.ok(fit && Math.abs(ys[0]-fit[0])<.02 && Math.abs(ys.at(-1)-fit[1])<.02,
        '동작대교 고가도로 높이 '+key);
    }
  }
  for (let i = 0; i < ends.length; i++) {
    for (let j = i + 1; j < ends.length; j++) {
      if (ends[i].s === ends[j].s) continue;
      if (ends[i].s.c > 4 || ends[j].s.c > 4) continue; // stairs of a footbridge
      if (Math.hypot(ends[i].x - ends[j].x, ends[i].z - ends[j].z) <= 2.0) {
        if (Math.abs(ends[i].y - ends[j].y) > 0.5) junctionStepCliffs++;
      }
    }
  }

  // Open viaduct merge clearance: verify NO blue soundwall triangle intrudes inside ANOTHER merging elevated deck!
  const { pos, norm, detail, idx } = res.road;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (detail[a] !== -2 || Math.abs(norm[a * 3 + 1]) > 0.3) continue;
    totalSoundwallTris++;
    const mx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
    const my = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3;
    const mz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    // Find closest owning deck (edge at hw) vs any OTHER deck whose interior (hw - 0.8) contains (mx, mz) at matching height!
    let owner = -1, bestEdgeErr = 1e9;
    const insideDecks = [];
    for (let si = 0; si < elev.length; si++) {
      const s = elev[si], hw = s.w * 0.5;
      let md = 1e9, sy = 0;
      for (let i = 0; i + 1 < s.pts.length; i++) {
        const [d, u] = segDistT(mx, mz, s.pts[i][0], s.pts[i][1], s.pts[i + 1][0], s.pts[i + 1][1]);
        if (d < md) { md = d; sy = s.ys[i] + (s.ys[i + 1] - s.ys[i]) * u; }
      }
      const dy = my - sy;
      if (dy > 0.5 && dy < 3.4) {
        const edgeErr = Math.abs(md - hw);
        if (edgeErr < bestEdgeErr) { bestEdgeErr = edgeErr; owner = si; }
        if (md < hw - 0.8 && dy < 2.8) insideDecks.push(si);
      }
    }
    if (insideDecks.some(si => si !== owner)) blockedMergeSoundwalls++;
  }
}

const meanCurv = curvSum / Math.max(1, curvCount);
const meanIntCurv = intCurvSum / Math.max(1, intCurvCount);
assert.equal(junctionStepCliffs, 0, `Interior viaduct junction vertical step cliffs (>0.5m): ${junctionStepCliffs}`);
assert.ok(meanCurv < 0.008, `Elevated viaduct deck waviness too high: meanCurv=${meanCurv.toFixed(4)}m (>= 0.008m)`);
assert.ok(meanIntCurv < 0.005, `Elevated viaduct interior waviness too high: meanIntCurv=${meanIntCurv.toFixed(4)}m (>= 0.005m)`);
assert.equal(blockedMergeSoundwalls, 0, `Soundwall triangles blocking merging elevated decks: ${blockedMergeSoundwalls}/${totalSoundwallTris}`);

console.log(JSON.stringify({
  chunksAudited: files.length,
  activeBridges: activeBridges.length,
  perpRiversideChopped: perpChopped,
  groundOverWaterArterial,
  facingUnderpassGaps,
  crossingViaducts: crossingTotal,
  sameHeightCollisions,
  junctionStepCliffs,
  chunkEdgeMidAirCliffs: edgeCliffs,
  droppedShortStubs: droppedStubs,
  hanRoadBridges: hanAlignedBridges,
  hanBadEnds,
  hanViaductEnds,
  qaChunksChecked: QA_CHUNKS.length,
  elevWaysChecked,
  meanDeckCurvatureM: +meanCurv.toFixed(4),
  meanInteriorCurvatureM: +meanIntCurv.toFixed(4),
  maxInteriorStepM: +maxInteriorStep.toFixed(3),
  totalSoundwallTris,
  blockedMergeSoundwalls,
}, null, 2));
console.log('[PASS] road-continuity: 0 chopped riverside, 0 drowned roads, 0 underpass gaps, 0 crossing collisions, 0 step cliffs, 0 blocked merge walls, smooth viaducts');

// 10. 이어지는 교량 없이 지상 차도에 붙은 고가 끝에 CONT 비트가 남으면 지상 도로가 뚝 끊기고 고가가 허공에서 시작한다 (노들역 앞 올림픽대로, 2026-12-11)
{
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), '../scripts/fix-bridge-dangling-cont.mjs'), '--check'], { stdio: 'inherit' });
  console.log('[PASS] road-continuity: 0 dangling elevated ends flagged as continuing');
}

// 11. 지상 차도에서 15m 안에 상판 높이까지 솟는 짧은 고가 토막이 남으면 경사 70% 넘는 판이 하늘로 솟는다 (천호대로 정릉천 다리, 2026-12-11)
{
  const { execFileSync } = await import('node:child_process');
  execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), '../scripts/fix-bridge-short-stubs.mjs'), '--check'], { stdio: 'inherit' });
  console.log('[PASS] road-continuity: 0 short elevated stubs climbing from a ground road');
}
