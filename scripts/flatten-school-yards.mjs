#!/usr/bin/env node
/**
 * flatten-school-yards.mjs — [BLDG-B86] Flatten terrain inside school playground rectangles (data step, runtime JS 0 B).
 *
 * Input: manifest.playgrounds rows [x, z, t, L, g(, n)] from build-playgrounds.mjs (with B85 these are the OSM field rectangle).
 * Rule, per terrain vertex (DEM tile, 10 m, halo vertices included):
 *   1. Rectangle per row: half-length P = L + 3 along axis t, half-width Q = |g| + 3. This is the same rectangle
 *      the school-yard.glb plate covers at runtime.
 *   2. Target height T = median of runtime heightAt on a 9×5 grid inside the rectangle, taken before any change.
 *   3. Weight w by distance d outside the rectangle (box distance in local coordinates):
 *      d ≤ 10 m gives w = 1 (flat; the 10 m margin keeps every terrain triangle under the plate flat);
 *      10–30 m eases from 1 to 0 (smoothstep), so the edge joins the surrounding ground gradually; beyond that w = 0.
 *      New height = orig + (T − orig),w. Overlapping rows take the largest w, ties to the earlier row in sorted order.
 *   0. Only rows whose 9×5 ground range is ≤ 4 m are flattened (others are terraced or on a slope). A vertex whose change would exceed 4 m is an embankment and is kept.
 *   4. Never touched (orig height kept, lead rule): vertices within road half-width + 0.5 m of a road centreline, or inside
 *      or within 1 m of a building footprint (the same margins as the build-playgrounds plate clearance). Roads and buildings come from the chunk files.
 *   Cover is not changed, and neither is the overview, which is the fallback outside tiles; every yard lies inside the tiles.
 * Deterministic: same input gives the same tiles. A second run can still move a yard by up to 0.1 m where kept road or building vertices shift the median, so run it once on fresh tiles.
 * Afterwards: node scripts/build-playgrounds.mjs (skip bits depend on ground range), then regress-playgrounds.
 * estimated: flat yards are a procedural assumption (real school yards are graded flat). No survey data.
 *
 * [B90] --terraced: a second, one-off pass for terraced yards (run after bake-school-yard). Rows whose 9×5 range is above 4 m and at most
 *   TMAX = 6 m, and that have no school-yard plate within 30 m (public/chunks/bake.json, slot 31), are flattened with the same rule, except that
 *   a vertex may move up to TMAX (an embankment on the 10–30 m eased edge). Vertices inside any existing plate rectangle + 30 m are never
 *   touched, so plated yards keep their ground. Road and building vertices are kept as before. Then run build-playgrounds, bake-school-yard and
 *   trim-school-cover (which loops to its fixed point). Like the first pass it is run once; a second --terraced run would pick up the next rows.
 *
 * Usage: node scripts/flatten-school-yards.mjs [--check] [--terraced]   (--check: exit 1 if any tile would change)
 * [BLDG-A5cw] Run node scripts/fix-dem-seams.mjs first: the 9×5 median target would otherwise pick up a one-cell DEM spike (x = 1940 trench, pits).
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile, decodeTerrainOverview, terrainTileCoords } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), PUB = path.join(ROOT, 'public');
const CHECK = process.argv.includes('--check');
// rows whose ground range inside the rectangle exceeds MAXR (terraced or hillside yards) are left as they are; outside the rectangle a vertex whose change would exceed MAXR is an embankment and is kept too
const MAXR = 4;
// [B90] terraced pass: range (MAXR, TMAX], no plate within 30 m, plate rectangles + 30 m untouched
const TERR = process.argv.includes('--terraced'), TMAX = 6;
// [B90] keep margin of the terraced pass: vertices within 10 m (one cell) of a road edge or building footprint stay, so no road or building triangle tilts
const KM = TERR ? +(process.env.KM || 10) : 0;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
const PL = TERR ? JSON.parse(fs.readFileSync(path.join(DIR, 'bake.json'), 'utf8')).filter(r => r[0] === 31) : [];
const inPlate = (x, z) => PL.some(([, px, , pz, yaw, sx = 1, , sz = 1]) => { const dx = x - px, dz = z - pz, u = Math.cos(yaw), w = -Math.sin(yaw); return Math.abs(dx * u + dz * w) <= 42 * sx + 30 && Math.abs(-dx * w + dz * u) <= 24 * sz + 30; });
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const OV = decodeTerrainOverview(buf(path.join(PUB, man.terrain.overview))), TL = new Map();
const tfile = (tx, tz) => path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
const tile = (x, z) => { const [tx, tz] = terrainTileCoords(x, z), k = tx + ',' + tz; if (!TL.has(k)) { const f = tfile(tx, tz); TL.set(k, fs.existsSync(f) ? decodeTerrainTile(buf(f)) : null); } return TL.get(k); };
// runtime streamer.heightAt formula (same as build-playgrounds hAt)
const tri = (H, nx, nz, x0, z0, cell, x, z) => {
  let fx = (x - x0) / cell, fz = (z - z0) / cell;
  fx = Math.min(Math.max(fx, 0), nx - 1.0001); fz = Math.min(Math.max(fz, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
};
const hAt = (x, z) => { const T = tile(x, z); return T && x >= T.x0 && z >= T.z0 && x <= T.x0 + (T.n - 1.0001) * T.cell && z <= T.z0 + (T.n - 1.0001) * T.cell ? tri(T.heights, T.n, T.n, T.x0, T.z0, T.cell, x, z) : tri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z); };

// rows sorted (deterministic): rectangle + target from the original heights
const rows = Object.keys(man.playgrounds).sort().flatMap(k => man.playgrounds[k]).map(([x, z, t, L, g]) => {
  const ux = Math.cos(t), uz = Math.sin(t), P = L + 3, Q = Math.abs(g) + 3, H = [];
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const p = i / 4 * P, q = j / 2 * Q; H.push(hAt(x + p * ux - q * uz, z + p * uz + q * ux)); }
  H.sort((a, b) => a - b);
  return { rg: H[H.length - 1] - H[0], x, z, ux, uz, P, Q, T: Math.round(H[H.length >> 1] * 10) / 10, R: Math.hypot(P, Q) + 30 };
}).filter(r => TERR ? r.rg > MAXR && r.rg <= TMAX && !PL.some(q => Math.hypot(q[1] - r.x, q[3] - r.z) < 30) : r.rg <= MAXR);
// roads and buildings near rows (only chunks touched by a row's influence radius)
const need = new Set();
for (const r of rows) for (let cx = Math.floor((r.x - r.R) / 500); cx <= Math.floor((r.x + r.R) / 500); cx++) for (let cz = Math.floor((r.z - r.R) / 500); cz <= Math.floor((r.z + r.R) / 500); cz++) need.add(cx + ',' + cz);
const roads = [], blds = [];
for (const k of [...need].sort()) {
  const c = man.chunks[k]; if (!c) continue;
  const d = decodeChunk(buf(path.join(DIR, c.file)));
  for (const r of d.roads) roads.push({ w: r.w / 2 + Math.max(.5, KM), p: Array.from(r.pts), bb: bbOf(r.pts, r.w / 2 + Math.max(.5, KM)) });
  for (const b of d.buildings) blds.push({ p: Array.from(b.pts), bb: bbOf(b.pts, Math.max(1, KM)) });
}
function bbOf(p, m) { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return [x0 - m, z0 - m, x1 + m, z1 + m]; }
const G = 50, grid = L => { const M = new Map(); L.forEach(o => { for (let gx = Math.floor(o.bb[0] / G); gx <= Math.floor(o.bb[2] / G); gx++) for (let gz = Math.floor(o.bb[1] / G); gz <= Math.floor(o.bb[3] / G); gz++) { const k = gx + ',' + gz; M.has(k) || M.set(k, []); M.get(k).push(o); } }); return (x, z) => M.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || []; };
const RG = grid(roads), BG = grid(blds);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) != (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const keep = (x, z) => RG(x, z).some(r => { for (let i = 0; i + 3 < r.p.length; i += 2) if (segD(x, z, r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]) <= r.w) return true; return false; })
  || BG(x, z).some(b => { if (pip(x, z, b.p)) return true; for (let i = 0; i < b.p.length; i += 2) { const j = (i + 2) % b.p.length; if (segD(x, z, b.p[i], b.p[i + 1], b.p[j], b.p[j + 1]) <= Math.max(1, KM)) return true; } return false; });
const RW = grid(rows.map((r, i) => Object.assign(r, { i, bb: [r.x - r.R, r.z - r.R, r.x + r.R, r.z + r.R] })));
const ss = s => s * s * (3 - 2 * s);

// apply per tile vertex
let tilesChanged = 0, vChanged = 0, vKept = 0, maxD = 0;
// tiles (with their 2-vertex halo) whose extent meets any row's influence box
const touched = man.terrain.tiles.filter(k => { const [tx, tz] = k.split(',').map(Number), x0 = tx * 1000 - 30, z0 = tz * 1000 - 30, x1 = x0 + 1060, z1 = z0 + 1060; return rows.some(r => r.bb[0] < x1 && r.bb[2] > x0 && r.bb[1] < z1 && r.bb[3] > z0); });
const out = [];
for (const k of touched.sort()) {
  const [tx, tz] = k.split(',').map(Number), f = tfile(tx, tz);
  if (!fs.existsSync(f)) continue;
  const T = decodeTerrainTile(buf(f)), H = T.heights;
  let ch = 0;
  for (let j = 0; j < T.n; j++) for (let i = 0; i < T.n; i++) {
    const x = T.x0 + i * T.cell, z = T.z0 + j * T.cell;
    let best = null, bw = 0;
    for (const r of RW(x, z)) {
      const dx = x - r.x, dz = z - r.z, p = Math.abs(dx * r.ux + dz * r.uz) - r.P, q = Math.abs(dz * r.ux - dx * r.uz) - r.Q;
      const d = Math.hypot(Math.max(p, 0), Math.max(q, 0)), w = d <= 10 ? 1 : d >= 30 ? 0 : ss(1 - (d - 10) / 20);
      if (w > bw || (w === bw && w > 0 && best && r.i < best.i)) { bw = w; best = r; }
    }
    if (!bw) continue;
    const q = j * T.n + i, nh = Math.round((H[q] + (best.T - H[q]) * bw) * 10) / 10;
    if (Math.abs(nh - H[q]) < 0.05) continue;
    if (Math.abs(best.T - H[q]) > (TERR ? TMAX : MAXR)) { vKept++; continue; }
    if (TERR && inPlate(x, z)) { vKept++; continue; }
    if (keep(x, z)) { vKept++; continue; }
    maxD = Math.max(maxD, Math.abs(nh - H[q])); H[q] = nh; ch++;
  }
  if (ch) { tilesChanged++; vChanged += ch; out.push([f, encodeTerrainTile({ tx, tz, cell: T.cell, n: T.n, halo: T.halo, heights: H, cover: T.cover })]); }
}
console.log(`[flatten-school-yards] rows ${rows.length} (range ${TERR ? MAXR + '–' + TMAX : '≤ ' + MAXR} m${TERR ? ', terraced pass' : ''}), tiles ${tilesChanged}, vertices changed ${vChanged} (kept for road/building ${vKept}), max change ${maxD.toFixed(1)} m, estimated`);
if (CHECK) process.exit(tilesChanged ? 1 : 0);
for (const [f, b] of out) fs.writeFileSync(f, Buffer.from(b));
