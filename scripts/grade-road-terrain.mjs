#!/usr/bin/env node
/**
 * grade-road-terrain.mjs, lower the ground where it pokes up through ground roads (data step, runtime JS 0 B).
 *
 * Problem: the worker drapes every road ribbon on the 10 m terrain (vertex every 3 m along, only the two edges across a narrow
 *   road), so where the DEM folds inside a road footprint (school yard and plaza pads, building pads in the DEM, terraces,
 *   one-cell spikes) the terrain triangles rise above the ribbon between its vertices and grey ground covers the road. From the
 *   street this reads as broken or cut roads (user report 2026-12-12, Taereung school zone in Gongneung-dong).
 * Rule (driven by the real geometry, so what it fixes is what the game draws):
 *   1. Build every chunk's near road mesh with the live src/chunk-worker.js (plus public/structs, as at runtime).
 *   2. Sample each upward road triangle (carriageway, sidewalk, marking, alley, path; not viaduct decks) at 7 points and compare
 *      with the terrain mesh height (same diagonal rule as the streamer). Where the ground is more than EPS above the road,
 *      the vertices of that terrain triangle that stand above the mean of their 4 neighbours (ridges, tops of DEM steps) drop to it.
 *   3. Lower those vertices (never raise). Kept: vertices under placed Seoul community props (scripts/lib/prop-terrain-protect.mjs: they
 *      were slope-checked on that ground, tests/promote-local-assets.mjs), vertices a Han levee or ramp profile reaches (raise-han-levee --protect-out),
 *      so the two steps never fight, and cliff vertices (more than CLIFF m between a vertex and its 4 neighbours: retaining
 *      walls and rock cuts beside a road stay; smoothing them would erode the slope), unless the vertex lies under a road triangle
 *      and drops at most UNDER_MAX m in this run (a deeper cut would be a tunnel or a wrong road height, not a bump).
 *   3b. Viaduct deck edges buried by the ground: those triangle vertices drop by the excess once; a vertex whose deck sank with
 *      it (deck follows the ground near its ends) is put back. Not idempotent across runs for those (a rerun tries once more).
 *   4. Rebuild only chunks near changed vertices and repeat until nothing changes (roads re-drape on the new ground).
 * Writes: int16 heights in every tile file that holds a changed vertex (halo copies) and coinciding terrain_overview.bin vertices.
 *   Cover is not changed.
 * Order: after raise-han-levee and smooth-stream-banks, before bakes that read terrain heights. Rerun after chunk rebuilds or any
 *   terrain step. Then scripts/audit-road-terrain.mjs shows what is left (decks, protected and capped vertices).
 * Usage: node scripts/grade-road-terrain.mjs [--check] [--near=lat,lon,r] [--passes=N] [--only=<file.json>,<m>]
 *   --only ([BLDG-A] V50, scripts/repair-prop-terrain.mjs): lower only vertices within m metres (square) of the world [x, z, ...]
 *   points in the JSON file, so a local repair does not also carry the rest of the chunks' pending grading.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { setHanBridgePacked, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
const A = process.argv, arg = k => A.find(a => a.startsWith(`--${k}=`))?.split('=')[1], CHECK = A.includes('--check');
const CELL = 10, EPS = .015, MARGIN = 0, CLIFF = 8, UNDER_MAX = 4, PASSES = +(arg('passes') ?? 8);
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;

// ── world vertex grid (decimetres), like raise-han-levee ──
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

// levee and ramp vertices are left to raise-han-levee
const prot = new Uint8Array(N);
{
  const tmp = path.join(ROOT, 'node_modules/.cache/levee-protect.json');
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error(`raise-han-levee --protect-out failed: ${r.stderr}`);
  const P = JSON.parse(fs.readFileSync(tmp, 'utf8'));
  for (let i = 0; i < P.length; i += 2) { const g = gIdx(P[i], P[i + 1]); if (g >= 0) prot[g] = 1; }
}
// [BLDG-A] V49 and the ground under placed community props (scripts/lib/prop-terrain-protect.mjs): they were slope-checked on it
{ const P = propTerrainVertices(ROOT); for (let i = 0; i < P.length; i += 2) { const g = gIdx(P[i], P[i + 1]); if (g >= 0) prot[g] = 1; } }
let only = null;
if (arg('only')) {
  const [f, m = '30'] = arg('only').split(','), P = JSON.parse(fs.readFileSync(f, 'utf8')), r = Math.floor(Number(m) / CELL) * CELL;
  only = new Uint8Array(prot.length);
  for (let i = 0; i < P.length; i += 2) for (let dx = -r; dx <= r; dx += CELL) for (let dz = -r; dz <= r; dz += CELL) { const g = gIdx(P[i] + dx, P[i + 1] + dz); if (g >= 0) only[g] = 1; }
}

// terrain mesh height (streamer buildTerrainTileMesh: whOf + quadFlip), returning the triangle's vertices and weights
const whOf = g => C[g] == 3 && H[g] < 58 ? Math.min(H[g], 32) : H[g];
function terrainTri(x, z) {
  const fx = (x - gx0) / CELL, fz = (z - gz0) / CELL, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return null;
  const u = fx - i, v = fz - j, a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
  if (!V[a] || !V[b] || !V[c] || !V[d]) return null;
  const flip = quadFlipG(a);
  let T;
  if (flip) T = u >= v ? [[a, 1 - u], [b, u - v], [d, v]] : [[a, 1 - v], [c, v - u], [d, u]];
  else T = u + v <= 1 ? [[a, 1 - u - v], [b, u], [c, v]] : [[d, u + v - 1], [c, 1 - u], [b, 1 - v]];
  let y = 0; for (const [g, w] of T) y += whOf(g) * w;
  return [y / 10, T];
}
// quadFlip on the world grid (same rule as chunk-decode quadFlip, which needs a flat row array)
function quadFlipG(o) {
  const w0 = C[o] == 3, w1 = C[o + 1] == 3, w2 = C[o + nx] == 3, w3 = C[o + nx + 1] == 3;
  if (w0 === w1 && w1 === w2 && w2 === w3) return false;
  const s = Math.abs(H[o] - H[o + nx + 1]) / 10 - Math.abs(H[o + 1] - H[o + nx]) / 10;
  return s < -.01 || (s <= .01 && w0 === w3 && w1 !== w2);
}

// write the grid back into the in-memory tile buffers (all halo copies)
function syncTiles(changed) {
  for (const t of tiles.values()) {
    const { b, n } = t, oi = (t.x0 - gx0) / CELL, oj = (t.z0 - gz0) / CELL;
    for (const g of changed) {
      const i = g % nx - oi, j = Math.floor(g / nx) - oj;
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      b.writeInt16LE(H[g], 16 + (j * n + i) * 2); t.dirty = true;
    }
  }
}

// ── live worker ──
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
setHanBridgePacked(hanData.packed);
const hanBridges = HAN_BRIDGE_PROFILES.map(b => { const d = b.decks[0]; return { ...b, nx: -b.uz, nz: b.ux, sA: d.sA, sB: d.sB, sa: d.sa, sb: d.sb, D: d.D, yA: d.yA, yB: d.yB }; });
const ovPath = path.join(ROOT, 'public', man.terrain?.overview || 'chunks/terrain_overview.bin'), ovBuf = fs.readFileSync(ovPath);
let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const send = m => { lastMsg = null; self.onmessage({ data: m }); return lastMsg; };
send({ type: 'init', grid: man.grid, overview: decodeTerrainOverview(ab(ovBuf)), hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, structs: ab(fs.readFileSync(path.join(ROOT, 'public/data/road-structures.bin'))), sm: pathToFileURL(path.join(ROOT, 'public/structs/road-structs.js')).href });
for (let i = 0; i < 100 && lastMsg?.type !== 'ready'; i++) await new Promise(r => setTimeout(r, 20));
const cbuf = new Map(), chunkBuf = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!cbuf.has(k)) { const p = path.join(DIR, `c_${tx}_${tz}.bin`); cbuf.set(k, fs.existsSync(p) ? ab(fs.readFileSync(p)) : null); }
  return cbuf.get(k);
};
function build(tx, tz) {
  const buf = chunkBuf(tx, tz);
  if (!buf) return null;
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2), ndx = tx & 1 ? 1 : -1, ndz = tz & 1 ? 1 : -1;
  const lt = (a, b) => { const t = tiles.get(ttx + a + ',' + (ttz + b)); return t ? ab(t.b) : null; };
  const nbBufs = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const q = chunkBuf(tx + a, tz + b); if (q) nbBufs.push(q); }
  const res = send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: buf, demBuf: lt(0, 0), extraDemBufs: [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => lt(a, b)).filter(Boolean), nbBufs });
  return res?.type == 'built' && res.road ? res : null;
}

const BARY = [[1 / 3, 1 / 3], [.5, .5], [0, .5], [.5, 0], [.8, .1], [.1, .8], [.1, .1]];
function scan(tx, tz, need, deckNeed) {
  const res = build(tx, tz);
  if (!res) return 0;
  const { pos, norm, detail, idx } = res.road, decks = (res.roadSegs || []).filter(s => s.ys);
  const onDeck = (x, z) => decks.some(s => { for (let i = 1; i < s.pts.length; i++) { const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < s.w / 2 + .6) return true; } return false; });
  let pokes = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (a == b || b == c || norm[a * 3 + 1] < .8 || (detail && detail[a] < 0)) continue;
    // terrain vertices right under this road triangle may drop even on a cliff (the road is there, so the ground is too)
    {
      const ax = pos[a * 3], az = pos[a * 3 + 2], bx = pos[b * 3], bz = pos[b * 3 + 2], cx = pos[c * 3], cz = pos[c * 3 + 2];
      const i0 = Math.ceil((Math.min(ax, bx, cx) - gx0) / CELL), i1 = Math.floor((Math.max(ax, bx, cx) - gx0) / CELL);
      const j0 = Math.ceil((Math.min(az, bz, cz) - gz0) / CELL), j1 = Math.floor((Math.max(az, bz, cz) - gz0) / CELL);
      const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (det) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = gx0 + i * CELL, pz = gz0 + j * CELL, l1 = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) / det, l2 = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) / det;
        if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) under.add(j * nx + i);
      }
    }
    for (const [u, v] of BARY) {
      const w = 1 - u - v, x = pos[a * 3] * w + pos[b * 3] * u + pos[c * 3] * v, y = pos[a * 3 + 1] * w + pos[b * 3 + 1] * u + pos[c * 3 + 1] * v, z = pos[a * 3 + 2] * w + pos[b * 3 + 2] * u + pos[c * 3 + 2] * v;
      const tt = terrainTri(x, z);
      if (!tt || tt[0] - y <= EPS) continue;
      // viaduct decks take their height from the ground mean over +-30 m (worker datumAt), so lowering the ground under a buried
      // deck edge does not pull the deck down with it: drop that triangle's vertices by the excess (deck list below)
      if (decks.length && onDeck(x, z)) { const d = tt[0] - y + .1; for (const [g, wt] of tt[1]) if (wt > 1e-3) deckNeed.set(g, Math.max(deckNeed.get(g) || 0, d)); continue; }
      pokes++;
      const d = tt[0] - y + MARGIN;
      for (const [g, wt] of tt[1]) if (wt > 1e-3) need.set(g, Math.max(need.get(g) || 0, d));
    }
  }
  return pokes;
}

// overview vertices that coincide with a changed vertex follow it; tiles and overview are written after every pass, so a long
// run that is stopped keeps its progress and a rerun goes on from there
const ocell = ovBuf.readUInt16LE(6), ox0 = ovBuf.readFloatLE(8), oz0 = ovBuf.readFloatLE(12), onx = ovBuf.readUInt16LE(16), onz = ovBuf.readUInt16LE(18);
let maxD = 0;
const ovLink = new Map();
function writeOut(changed) {
  let ovChanged = 0;
  for (const g of changed) {
    const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL, fi = (x - ox0) / ocell, fj = (z - oz0) / ocell;
    if (fi !== Math.round(fi) || fj !== Math.round(fj) || fi < 0 || fj < 0 || fi >= onx || fj >= onz) continue;
    const o = 20 + (fj * onx + fi) * 2;
    if (!ovLink.has(g)) ovLink.set(g, ovBuf.readInt16LE(o) === H0[g]); // follow only overview vertices that held the tile value
    if (ovLink.get(g)) { ovBuf.writeInt16LE(H[g], o); ovChanged++; }
  }
  const dirtyT = [...tiles.values()].filter(t => t.dirty);
  for (const t of dirtyT) { fs.writeFileSync(path.join(DIR, t.f), t.b); t.dirty = false; }
  if (ovChanged) fs.writeFileSync(ovPath, ovBuf);
  console.log(`[grade-road-terrain]   wrote ${dirtyT.length} tiles, ${ovChanged} overview vertices`);
}

let list = Object.keys(man.chunks).map(k => k.split(',').map(Number));
if (arg('near')) {
  const [la, lo, r = 600] = arg('near').split(',').map(Number), x = (lo - O.lon) * O.kx, z = -(la - O.lat) * O.kz;
  list = list.filter(([tx, tz]) => Math.abs((tx + .5) * 500 - x) < r + 250 && Math.abs((tz + .5) * 500 - z) < r + 250);
}
const t0 = Date.now(), allChanged = new Set();
let todo = list, kept = 0, cliff = 0, decked = 0;
const deckTry = new Map(), deckBlock = new Set(), under = new Set();
for (let pass = 1; pass <= (CHECK ? 1 : PASSES) && todo.length; pass++) {
  const need = new Map(), deckNeed = new Map();
  let pokes = 0;
  for (const [tx, tz] of todo) pokes += scan(tx, tz, need, deckNeed);
  const changed = [];
  // downward-only smoothing: a vertex of a poking triangle that sits above the mean of its 4 neighbours (a ridge or the top of a
  // step, which is what bends the ground up between road samples) drops to that mean. Lowering every vertex alike would just let
  // the road drape lower with it.
  const tgt = new Map(), cand = new Set();
  for (const [g] of need) for (const q of [g, g - 1, g + 1, g - nx, g + nx]) cand.add(q); // the ridge vertex can sit just outside the poking triangle
  for (const g of cand) {
    const nb = [g - 1, g + 1, g - nx, g + nx].filter(q => V[q]);
    if (nb.length < 4) continue;
    tgt.set(g, Math.floor(nb.reduce((s, q) => s + H[q], 0) / 4));
  }
  // a deck that follows the ground (ramp ends, low bridges) sinks with it: lower each deck vertex once, and if its deck still
  // needs more than half of that next pass, put it back and leave it
  for (const [g, d] of CHECK ? [] : deckNeed) {
    if (only && !only[g]) continue;
    if (prot[g] || tgt.has(g) || deckBlock.has(g)) { if (prot[g]) kept++; continue; }
    const t = deckTry.get(g);
    if (t) { if (d > t.d * .5) { H[g] = t.h; changed.push(g); deckBlock.add(g); } continue; }
    deckTry.set(g, { h: H[g], d });
    H[g] -= Math.max(1, Math.ceil(d * 10)); changed.push(g); decked++;
  }
  for (const [g, m] of tgt) {
    if (m >= H[g] || (only && !only[g])) continue;
    if (prot[g]) { kept++; continue; }
    const nb = [g - 1, g + 1, g - nx, g + nx].map(q => H[q]);
    if ((CHECK || !under.has(g) || H0[g] - m > UNDER_MAX * 10) && Math.max(H[g], ...nb) - Math.min(H[g], ...nb) > CLIFF * 10) { cliff++; continue; }
    H[g] = m; changed.push(g);
  }
  console.log(`[grade-road-terrain] pass ${pass}: ${todo.length} chunks, ${pokes} poke samples, ${changed.length} vertices lowered (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (CHECK) { if (changed.length) { console.error(`[grade-road-terrain] --check: ${changed.length} terrain vertices still poke through roads, run node scripts/grade-road-terrain.mjs`); process.exit(1); } console.log('[grade-road-terrain] --check: clean'); process.exit(0); }
  if (!changed.length) break;
  syncTiles(changed);
  writeOut(changed);
  changed.forEach(g => allChanged.add(g));
  // roads within 40 m of a changed vertex re-drape (deck datum reaches 30 m)
  const dirty = new Set();
  for (const g of changed) {
    const x = gx0 + (g % nx) * CELL, z = gz0 + Math.floor(g / nx) * CELL;
    for (const dx of [-40, 40]) for (const dz of [-40, 40]) dirty.add(Math.floor((x + dx) / 500) + ',' + Math.floor((z + dz) / 500));
  }
  const inList = new Set(list.map(c => c.join(',')));
  todo = [...dirty].filter(k => inList.has(k)).map(k => k.split(',').map(Number));
}
for (const g of allChanged) maxD = Math.max(maxD, H0[g] - H[g]);
console.log(`[grade-road-terrain] ${allChanged.size} vertices lowered (max ${(maxD / 10).toFixed(1)} m), kept ${kept} levee or prop and ${cliff} cliff vertex visits, ${decked} under viaduct decks, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
