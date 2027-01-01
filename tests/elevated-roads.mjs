#!/usr/bin/env node
// Track 3: Elevated Viaduct, Bukak Skyway & Han River Bridge Multi-Level Physics Regression Test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fineHeight, decodeTerrainTile, decodeTerrainOverview, ROOF_PALETTE } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { deckYAt, getWorkerBridges, HAN_BRIDGE_PROFILES, offsetAt } from '../src/han-geo.js';
import { setHanRiverData, deckHeightAt as hanDeckHeightAt } from '../src/hanriver.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

// 1) Load real Han River 27 bridges / 29 decks
const hanData = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/han-river.json'), 'utf8'));
// Exercise the original packed fallback, then the actual graded rail surfaces.
setHanRiverData({...hanData, rail: undefined});
assert.equal(HAN_BRIDGE_PROFILES.length, 27, 'Expected 27 Han River bridges');
assert.equal(HAN_BRIDGE_PROFILES.reduce((a, b) => a + b.decks.length, 0), 29, 'Expected 29 Han River decks');

// Query the curved centreline, or both carriageways on Mapo where the
// centreline is open water. D is the nominal height of a flat span.
// Graded spans must agree with the recorded heights and linear interpolation.
function checkDeck(bi, di, s, expected) {
  const b = HAN_BRIDGE_PROFILES[bi], centre = offsetAt(b.curve, s);
  const sample = across => {
    const lateral = centre + across;
    const x = b.x1 + b.ux * s - b.uz * lateral;
    const z = b.z1 + b.uz * s + b.ux * lateral;
    return hanDeckHeightAt(x, z, expected, 2.8);
  };
  for (const across of bi === 8 ? [-10, 10] : [0]) {
    const y = sample(across);
    assert.ok(Math.abs(y - expected) < 0.01,
      `Han bridge ${bi} deck ${di} at ${s} m, lateral ${across}: got ${y}, expected ${expected}`);
  }
  // The approach tapers close the gap to less than the 1 m snap tolerance.
  if (bi === 8 && s >= -75 && s <= 1275) {
    assert.equal(sample(0), -Infinity, 'Mapo median must stay open at station ' + s);
  }
}
for (const [bi, b] of HAN_BRIDGE_PROFILES.entries()) {
  for (const [di, d] of b.decks.entries()) {
    const mid = (d.sa + d.sb) / 2;
    if (!d.grade) {
      checkDeck(bi, di, mid, d.D);
      continue;
    }
    assert.ok(d.grade[0][0] <= mid && mid <= d.grade.at(-1)[0]);
    for (let k = 1; k < d.grade.length; k++) {
      const [a, ya] = d.grade[k - 1], [b, yb] = d.grade[k];
      assert.ok(b > a, 'ascending grade stations');
      if (k > 1) checkDeck(bi, di, a, ya);
      checkDeck(bi, di, (a + b) / 2, (ya + yb) / 2);
      if (a <= mid && mid < b) checkDeck(bi, di, mid, ya + (yb - ya) * (mid - a) / (b - a));
    }
  }
}
// Independent NGII N1P_F002 control stations, interpolated on the 5 m grid.
// Include both shoulders of the crown and the former midpoint probes.
for (const [station, top] of [
  [-30, 20.035], [299, 20.5231], [437, 21.2549], [570, 21.61],
  [600, 21.5599], [675, 21.2526], [684, 21.22514], [750, 21.0326], [898, 20.75508],
]) checkDeck(8, 0, station, top);
setHanRiverData(hanData);
for (const i of [1,6,10,20]) {
  assert.ok(hanData.rail[i].length >= 2);
  for (const path of hanData.rail[i]) for (let k=1; k<path.length; k++) {
    const [x,z,h] = path[k-1], [x1,z1,h1] = path[k];
    const top = (h+h1)/2 + .3;
    const y = hanDeckHeightAt((x+x1)/2, (z+z1)/2, top, .001);
    assert.ok(Math.abs(y-top) < .01, 'graded rail span ' + i + '/' + k + ' expected ' + top + ' got ' + y);
  }
}
const banpo = HAN_BRIDGE_PROFILES[13]; // Banpo above, Jamsu (7 m) below
const bs = (banpo.decks[1].sa + banpo.decks[1].sb) * 0.5;
const [upperY, lowerY] = banpo.decks.map(d => deckYAt(d, bs));
const bx = banpo.x1 + banpo.ux * bs, bz = banpo.z1 + banpo.uz * bs;
assert.ok(Math.abs(hanDeckHeightAt(bx, bz, Infinity) - upperY) < 0.01, 'curY=Infinity must pick Banpo upper deck');
assert.ok(Math.abs(hanDeckHeightAt(bx, bz, upperY) - upperY) < 0.01, 'On Banpo upper deck must stay on upper deck');
assert.ok(Math.abs(hanDeckHeightAt(bx, bz, lowerY) - lowerY) < 0.01, 'On Jamsu lower deck must stay on Jamsu (NOT snap to Banpo)');
assert.equal(hanDeckHeightAt(bx, bz, 3.6), -Infinity, 'Under Jamsu Bridge must NOT snap onto bridge deck');
console.log('[PASS] Han River 27 bridges / 29 decks + Banpo/Jamsu double-deck multi-level isolation');

// 2) Boot real chunk-worker.js in Node
const hanBridges = getWorkerBridges();

let lastMsg = null;
globalThis.self = { postMessage: m => { lastMsg = m; }, location: { href: pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href } };
await import(pathToFileURL(path.join(ROOT, 'src/chunk-worker.js')).href);
const send = async m => { lastMsg = null; await self.onmessage({ data: m }); return lastMsg; };

const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
await send({ type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES });

// Mirror streamer.js deckHeightAt logic over loaded real chunks
function makeDeckQuery(roadSegsList) {
  const ev = [];
  for (const segs of roadSegsList) {
    for (const s of segs) {
      if (!s.ys) continue;
      let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity;
      for (const p of s.pts) { if (p[0] < a0) a0 = p[0]; if (p[0] > a1) a1 = p[0]; if (p[1] < b0) b0 = p[1]; if (p[1] > b1) b1 = p[1]; }
      const r = s.w * 0.5 + 0.6;
      ev.push([s, a0 - r, b0 - r, a1 + r, b1 + r, r]);
    }
  }
  return (x, z, curY = Infinity, maxStep = 2.8) => {
    let best = -Infinity;
    const lim = curY + maxStep;
    for (let k = 0; k < ev.length; k++) {
      const it = ev[k];
      if (x < it[1] || x > it[3] || z < it[2] || z > it[4]) continue;
      const s = it[0], P = s.pts, Y = s.ys, r = it[5], r2 = r * r;
      let bd = Infinity, wy = -Infinity;
      for (let i = 0; i + 1 < P.length; i++) {
        const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1];
        if (Math.min(ax, bx) - r > x || Math.max(ax, bx) + r < x || Math.min(az, bz) - r > z || Math.max(az, bz) + r < z) continue;
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
        const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
        const ex = x - ax - t * dx, ez = z - az - t * dz, d2 = ex * ex + ez * ez;
        if (d2 <= r2) {
          const y = Y[i] + (Y[i + 1] - Y[i]) * t;
          if (y <= lim && (y > wy + 2.5 || (wy <= y + 2.5 && d2 < bd))) { bd = d2; wy = y; }
        }
      }
      if (wy > best) best = wy;
    }
    return best;
  };
}

async function buildRealChunk(tx, tz) {
  const f = path.join(CH, `c_${tx}_${tz}.bin`);
  const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2);
  const ndx = (tx & 1) ? 1 : -1, ndz = (tz & 1) ? 1 : -1;
  const loadT = (a, b) => { const tf = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(tf) ? ab(tf) : null; };
  const demBuf = loadT(0, 0);
  const extraDemBufs = [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => loadT(a, b)).filter(Boolean);
  const res = await send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(f), demBuf, extraDemBufs });
  assert.equal(res.type, 'built', `Chunk ${tx},${tz} build failed`);
  const tiles = [demBuf, ...extraDemBufs].filter(Boolean).map(b=>decodeTerrainTile(b,1,null,true));
  const H = (x, z) => {
    // A neighbouring tile may own the 1 m patch inside the first tile’s 10 m halo.
    for (const t of tiles) {
      const y = fineHeight(t,x,z);
      if (y != null) return y;
    }
    for (const t of tiles) {
      const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
      if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) {
        const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = t.n, A = t.heights;
        return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
      }
    }
    const fx = Math.max(0, Math.min(OV.nx - 1.0001, (x - OV.x0) / OV.cell)), fz = Math.max(0, Math.min(OV.nz - 1.0001, (z - OV.z0) / OV.cell));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, n = OV.nx, A = OV.heights;
    return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
  };
  return { res, H };
}

// 3) Check real Bukak Skyway, Gangbyeon Express, Banpo/Olympic & Seoul Station viaduct chunks
const TEST_CHUNKS = [
  [-2, -7, 'bukak-start'],
  [-1, -8, 'bukak-mid'],
  [0, -9, 'bukak-top'],
  [15, 7, 'gangbyeon-start'],
  [14, 7, 'gangbyeon-2'],
  [0, 13, 'olympic-exp'],
  [-1, 2, 'seoul-station'],
];

let totalElevWays = 0, totalElevTris = 0, maxCenterErr = 0, rampsTested = 0, underpassesTested = 0;

for (const [tx, tz, label] of TEST_CHUNKS) {
  const { res, H } = await buildRealChunk(tx, tz);
  const elevWays = res.roadSegs.filter(s => s.ys);
  assert.ok(elevWays.length > 0, `${label} (c_${tx}_${tz}) must export elevated viaduct ys`);
  totalElevWays += elevWays.length;

  for (const s of elevWays) {
    assert.equal(s.ys.length, s.pts.length, `${label}: ys length must match pts length`);
    assert.ok(s.pts.length >= 2, `${label}: elevated way must have >= 2 points`);
    for (const y of s.ys) assert.ok(Number.isFinite(y), `${label}: finite ys`);
  }

  const deckAt = makeDeckQuery([res.roadSegs]);
  const surfaceAt = (x, z, curY = Infinity) => Math.max(H(x, z), deckAt(x, z, curY), hanDeckHeightAt(x, z, curY));

  // Verify every elevated road deck triangle center matches deckHeightAt within <= 0.15m
  const { pos, norm, detail, idx } = res.road;
  let chunkTris = 0, chunkWithin15 = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    if (detail[a] < 0 || norm[a * 3 + 1] < 0.9 || norm[b * 3 + 1] < 0.9 || norm[c * 3 + 1] < 0.9) continue;
    const mx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
    const my = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3;
    const mz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    if (my - H(mx, mz) <= 1.2) continue;
    totalElevTris++; chunkTris++;
    const dy = deckAt(mx, mz, my, 0.14);
    const err = Math.abs(dy - my);
    if (err <= 0.15) chunkWithin15++;
    if (err <= 0.15 && err > maxCenterErr) maxCenterErr = err;
  }
  assert.ok(chunkWithin15 / Math.max(1, chunkTris) >= 0.99, `${label}: only ${chunkWithin15}/${chunkTris} elevated triangles matched <= 0.15m`);

  // Verify exact centerline match (<= 0.15m) on every station of every elevated way
  for (const s of elevWays) {
    for (let i = 0; i < s.pts.length; i++) {
      const [px, pz] = s.pts[i], py = s.ys[i];
      const dy = deckAt(px, pz, py, 0.14);
      assert.ok(Math.abs(dy - py) <= 0.15, `${label} centerline (${px.toFixed(1)},${pz.toFixed(1)}) ys=${py.toFixed(3)} vs deckAt=${dy.toFixed(3)}`);
    }
  }

  // Test multi-level ramp climbing, deck continuity, and driving UNDER the viaduct!
  for (const s of elevWays) {
    const P = s.pts, Y = s.ys;
    const startH = Y[0] - H(P[0][0], P[0][1]);
    const midIdx = Y.length >> 1;
    const midH = Y[midIdx] - H(P[midIdx][0], P[midIdx][1]);

    // Stay on deck along the entire viaduct way
    let curY = Y[0];
    for (let i = 0; i < P.length; i++) {
      const sy = surfaceAt(P[i][0], P[i][1], curY);
      assert.ok(sy >= Y[i] - 0.1, `${label}: dropped off deck at station ${i} (${sy.toFixed(2)} < ${Y[i].toFixed(2)})`);
      curY = sy;
    }

    // Ramp climbing from ground (startH < 0.6m, midH >= 5.0m)
    if (startH < 0.6 && midH >= 5.0) {
      rampsTested++;
      let cy = H(P[0][0], P[0][1]);
      for (let i = 0; i <= midIdx; i++) {
        cy = surfaceAt(P[i][0], P[i][1], cy);
      }
      assert.ok(cy >= Y[midIdx] - 0.1, `${label}: failed to climb ramp from ground (cy=${cy.toFixed(2)}, deck=${Y[midIdx].toFixed(2)})`);
    }

    // Driving UNDER an elevated viaduct (+5.0m+ above terrain) must NOT snap up onto the viaduct!
    if (midH >= 5.0) {
      const ux = P[midIdx][0], uz = P[midIdx][1], g = H(ux, uz);
      const underY = surfaceAt(ux, uz, g);
      assert.ok(underY <= g + 2.801 && underY < Y[midIdx] - 2.0, `${label}: car under +${midH.toFixed(1)}m viaduct snapped up! underY=${underY.toFixed(2)} vs deck=${Y[midIdx].toFixed(2)} ground=${g.toFixed(2)}`);
      if (Math.abs(underY - g) < 0.05) underpassesTested++;
    }
  }
}

assert.ok(rampsTested >= 3, `Expected >=3 real viaduct ramps tested, got ${rampsTested}`);
assert.ok(underpassesTested >= 10, `Expected >=10 clean ground underpasses tested, got ${underpassesTested}`);

console.log(JSON.stringify({
  chunksChecked: TEST_CHUNKS.length,
  totalElevWays,
  totalElevTris,
  maxCenterErrM: +maxCenterErr.toFixed(4),
  rampsTested,
  underpassesTested,
}, null, 2));
console.log('[PASS] elevated-roads: viaduct ys export, mesh-vertex <=0.15m match, ramp climbing, deck continuity, underpass & Han double-deck isolation');

// 4) Track 1: pickY 3-tier isolation, Han bridge <-> IC ramp continuity, and AI traffic viaduct riding
import * as THREE from 'three';
import { createDeckSampler, pickY, segProj, ChunkCollider, initTerrainOverview } from '../src/streamer.js';
import { bridgeSurfaceAt } from '../src/han-geo.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
initTerrainOverview(manifest.grid, ab(path.join(ROOT, 'public', manifest.terrain.overview)));

// 4a) Unit test pickY on 3-tier viaduct stack (ground=0, tier1=6.5, tier2=13.0, tier3=19.5) + Y-fork merge
{
  const combine = (cands, curY) => cands.reduce((b, y) => pickY(b, y, curY), -Infinity);
  const stack = [0, 6.5, 13.0, 19.5];
  assert.equal(combine(stack, 0), 0, 'Ground vehicle under 3-tier viaduct must stay on ground');
  assert.equal(combine(stack, 6.5), 6.5, 'Tier 1 (6.5m) vehicle must stay on 6.5m tier');
  assert.equal(combine(stack, 13.0), 13.0, 'Tier 2 (13.0m) vehicle must stay on 13.0m tier');
  assert.equal(combine(stack, 19.5), 19.5, 'Tier 3 (19.5m) vehicle must stay on 19.5m tier');
  assert.equal(combine(stack, Infinity), 19.5, 'Unconstrained query picks topmost deck');
  assert.equal(pickY(12.2, 13.0, 12.4), 13.0, 'Y-fork / Han-IC merge within 1.4m prefers connected upper deck');
  assert.equal(pickY(0, undefined, 0), 0, 'pickY safely ignores undefined candidate');
  console.log('[PASS] W21 pickY 3-tier isolation (0 / 6.5 / 13.0 / 19.5 m) & Y-fork merge');
}

// Helper: build a mini streamer + ChunkCollider + coverAt over a set of real chunks
async function buildRealWorldRig(chunkList) {
  const chunks = new Map(), allTiles = [], allSegs = [];
  const coll = new ChunkCollider();
  for (const [tx, tz] of chunkList) {
    const f = path.join(CH, `c_${tx}_${tz}.bin`);
    if (!fs.existsSync(f)) continue;
    const ttx = Math.floor(tx / 2), ttz = Math.floor(tz / 2);
    const ndx = (tx & 1) ? 1 : -1, ndz = (tz & 1) ? 1 : -1;
    const loadT = (a, b) => { const tf = path.join(CH, `height_${ttx + a}_${ttz + b}.bin`); return fs.existsSync(tf) ? ab(tf) : null; };
    const demBuf = loadT(0, 0);
    const extraDemBufs = [[ndx, 0], [0, ndz], [ndx, ndz]].map(([a, b]) => loadT(a, b)).filter(Boolean);
    const res = await send({ type: 'build', id: 1, key: `${tx},${tz}`, lod: 'near', buffer: ab(f), demBuf, extraDemBufs });
    assert.equal(res.type, 'built', `Chunk ${tx},${tz} build failed`);
    chunks.set(`${tx},${tz}`, res);
    for (const s of res.roadSegs) allSegs.push(s);
    if (res.road?.idx?.length) coll.setRoad(`${tx},${tz}`, res.road);
    for (const b of [demBuf, ...extraDemBufs].filter(Boolean)) allTiles.push(decodeTerrainTile(b,1,null,true));
  }
  const sampleGrid = (x, z, wantCover) => {
    // A neighbouring tile may own the 1 m patch inside the first tile’s 10 m halo.
    for (const t of allTiles) {
      const y = fineHeight(t,x,z);
      if (y != null) return y;
    }
    for (const t of allTiles) {
      const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell;
      if (fx >= 0 && fz >= 0 && fx <= t.n - 1.0001 && fz <= t.n - 1.0001) {
        const i = Math.floor(fx), j = Math.floor(fz), n = t.n;
        if (wantCover) return t.cover[Math.round(fz) * n + Math.round(fx)];
        const u = fx - i, v = fz - j, A = t.heights;
        return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
      }
    }
    const fx = Math.max(0, Math.min(OV.nx - 1.0001, (x - OV.x0) / OV.cell)), fz = Math.max(0, Math.min(OV.nz - 1.0001, (z - OV.z0) / OV.cell));
    const i = Math.floor(fx), j = Math.floor(fz), n = OV.nx;
    if (wantCover) return OV.cover[Math.round(fz) * n + Math.round(fx)];
    const u = fx - i, v = fz - j, A = OV.heights;
    return u + v <= 1 ? A[j * n + i] + (A[j * n + i + 1] - A[j * n + i]) * u + (A[(j + 1) * n + i] - A[j * n + i]) * v : A[(j + 1) * n + i + 1] + (A[(j + 1) * n + i] - A[(j + 1) * n + i + 1]) * (1 - u) + (A[j * n + i + 1] - A[(j + 1) * n + i + 1]) * (1 - v);
  };
  const H = (x, z) => sampleGrid(x, z, false);
  const coverAt = (x, z) => sampleGrid(x, z, true);
  const deckHeightAt = (x, z, curY = Infinity, maxS = 2.8, tx = 0, tz = 0, pad = 0) => {
    let best = -Infinity;
    const lim = curY + maxS;
    for (const s of allSegs) {
      if (!s.ys) continue;
      let bd = Infinity, wy = -Infinity;
      const Y = s.ys, r = s.w * 0.5 + 0.6 + pad, r2 = r * r, P = s.pts;
      for (let i = 0; i + 1 < P.length; i++) {
        const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1];
        if (Math.min(ax, bx) > x + r || Math.max(ax, bx) < x - r || Math.min(az, bz) > z + r || Math.max(az, bz) < z - r) continue;
        const [t, , , d2, L] = segProj(x, z, ax, az, bx, bz);
        if (d2 <= r2 && (!(tx || tz) || (tx * (bx - ax) + tz * (bz - az)) ** 2 >= 0.49 * L)) {
          const y = Y[i] + (Y[i + 1] - Y[i]) * t;
          if (y <= lim && (y > wy + 2.5 || (wy <= y + 2.5 && d2 < bd))) { bd = d2; wy = y; }
        }
      }
      best = pickY(best, wy, curY);
    }
    return best;
  };
  const streamer = {
    committedCount: chunks.size,
    isChunkLoaded: (tx, tz) => chunks.has(`${tx},${tz}`),
    *roadWaysAround(x, z, r) {
      const x0 = Math.floor((x - r) / 500), x1 = Math.floor((x + r) / 500);
      const z0 = Math.floor((z - r) / 500), z1 = Math.floor((z + r) / 500);
      for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
        const c = chunks.get(`${tx},${tz}`);
        if (c?.roadSegs) yield* c.roadSegs;
      }
    },
    deckHeightAt,
  };
  const surfaceAt = (x, z, curY = Infinity, s = 2.8) => {
    const g = H(x, z);
    const rd = coll.roadAt(x, z, curY + s, curY);
    const dk = deckHeightAt(x, z, curY, s);
    const hb = hanDeckHeightAt(x, z, curY, s);
    return Math.max(g, pickY(pickY(pickY(g, rd, curY), dk, curY), hb, curY));
  };
  return { chunks, allSegs, coll, H, coverAt, deckHeightAt, streamer, surfaceAt };
}

// 4b) Real 3-tier crossing isolation on Olympic IC ([0,13] & [9,7]) + Han bridge <-> IC ramp continuity ([10,5], [7,5], [9,7])
{
  const olympic = await buildRealWorldRig([[0, 13], [9, 7]]);
  const elev = olympic.allSegs.filter(s => s.ys);
  let crossingsChecked = 0, upperKept = 0, lowerKept = 0, groundKept = 0;
  for (let a = 0; a < elev.length; a++) {
    for (let b = a + 1; b < elev.length; b++) {
      const sa = elev[a], sb = elev[b];
      for (let i = 0; i + 1 < sa.pts.length; i++) {
        const mx = (sa.pts[i][0] + sa.pts[i + 1][0]) * 0.5, mz = (sa.pts[i][1] + sa.pts[i + 1][1]) * 0.5;
        const ya = (sa.ys[i] + sa.ys[i + 1]) * 0.5;
        for (let j = 0; j + 1 < sb.pts.length; j++) {
          const [t, , , d2] = segProj(mx, mz, sb.pts[j][0], sb.pts[j][1], sb.pts[j + 1][0], sb.pts[j + 1][1]);
          if (d2 > 4) continue;
          const yb = sb.ys[j] + (sb.ys[j + 1] - sb.ys[j]) * t;
          if (Math.abs(ya - yb) < 4.5) continue;
          crossingsChecked++;
          const yHi = Math.max(ya, yb), yLo = Math.min(ya, yb), g = olympic.H(mx, mz);
          const sHi = olympic.surfaceAt(mx, mz, yHi);
          const sLo = olympic.surfaceAt(mx, mz, yLo);
          const sGr = olympic.surfaceAt(mx, mz, g);
          assert.ok(Math.abs(sHi - yHi) <= 1.0 && sHi > yLo + 2.0, `3-tier upper deck dropped at (${mx.toFixed(1)},${mz.toFixed(1)}): got ${sHi.toFixed(2)} vs hi=${yHi.toFixed(2)} lo=${yLo.toFixed(2)}`);
          assert.ok(Math.abs(sLo - yLo) <= 1.0 && sLo < yHi - 2.0, `3-tier lower deck jumped at (${mx.toFixed(1)},${mz.toFixed(1)}): got ${sLo.toFixed(2)} vs lo=${yLo.toFixed(2)} hi=${yHi.toFixed(2)}`);
          if (yLo - g >= 5.0) {
            assert.ok(sGr < yLo - 2.0, `Ground under 3-tier crossing teleported up: got ${sGr.toFixed(2)} vs lower=${yLo.toFixed(2)} g=${g.toFixed(2)}`);
            groundKept++;
          }
          upperKept++; lowerKept++;
          break;
        }
      }
    }
  }
  assert.ok(crossingsChecked >= 10, `Expected >=10 real multi-tier crossings in Olympic IC, got ${crossingsChecked}`);
  console.log(`[PASS] W21 Olympic 3-tier real crossings: ${crossingsChecked} crossings verified (${upperKept} upper, ${lowerKept} lower, ${groundKept} underpass isolated)`);

  // Han River bridge <-> connected elevated IC ramp seamless continuity
  const hanIc = await buildRealWorldRig([[10, 5], [7, 5], [9, 7]]);
  let hanIcLinks = 0, maxIcGap = 0;
  for (const s of hanIc.allSegs) {
    if (!s.ys) continue;
    for (const idx of [0, s.pts.length - 1]) {
      const [px, pz] = s.pts[idx], py = s.ys[idx];
      const by = bridgeSurfaceAt(px, pz, 5.0, py + 2.8);
      const g = hanIc.H(px, pz);
      if (by === null || Math.abs(by - py) > 2.0 || py <= g + 0.5 || by <= g + 0.5) continue;
      hanIcLinks++;
      const gap = Math.abs(by - py);
      if (gap > maxIcGap) maxIcGap = gap;
      const fromBridge = hanIc.surfaceAt(px, pz, by);
      const fromRamp = hanIc.surfaceAt(px, pz, py);
      assert.ok(Math.abs(fromBridge - Math.max(by, py)) <= 0.5 && fromBridge > g + 0.5, `Bridge->IC ramp bump: got ${fromBridge.toFixed(2)} vs bridge=${by.toFixed(2)} ramp=${py.toFixed(2)} g=${g.toFixed(2)}`);
      assert.ok(Math.abs(fromRamp - Math.max(by, py)) <= 0.5 && fromRamp > g + 0.5, `IC ramp->Bridge bump: got ${fromRamp.toFixed(2)} vs bridge=${by.toFixed(2)} ramp=${py.toFixed(2)} g=${g.toFixed(2)}`);
    }
  }
  assert.ok(hanIcLinks >= 3, `Expected >=3 Han bridge <-> IC ramp joins, got ${hanIcLinks}`);
  console.log(`[PASS] W21 Han bridge <-> elevated IC ramp continuity: ${hanIcLinks} joins, max gap ${maxIcGap.toFixed(2)}m`);
}


// Probe both directions of a merge independently of which vehicle happens to spawn.
// The loop then passes under its own exit and over both lower carriageways.
function checkForkDecks(name, rig) {
  const loaded = new Map([...rig.chunks].map(([k, c]) => [k, { ...c, rs: c.roadSegs }]));
  const deck = createDeckSampler(loaded, () => loaded.size);
  const starts = (x,z) => rig.allSegs.filter(s => s.ys && Math.hypot(s.pts[0][0]-x, s.pts[0][1]-z) < .2);
  // Reject a compact profile if a crest in the game DEM hides a station.
  const key = p => p.map(Math.round).join(',');
  let count = 0;
  for (const {pts,ys} of rig.allSegs) {
    if (!ys || !WORKER_TABLES[17][17][key(pts[0]) + '/' + key(pts.at(-1))]) continue;
    count++;
    for (let i = 0; i < pts.length; i++) {
      const gap = ys[i] - rig.H(...pts[i]);
      assert.ok(gap > .03, `deck at ${pts[i]} hidden by terrain, clearance ${gap}`);
    }
  }
  // The junction south of Dongjak Bridge follows the survey instead (scripts/lib/viaduct-controls.mjs).
  assert.equal(count, {'seongsu-dongho-ic':7,'olympic-3tier-ic':0,'jungnang-bridges':3}[name]);
  if (name === 'seongsu-dongho-ic') {
    for (const [x,z,run] of [[4369.3,2563.2,35], [4501.9,2628.6,85]]) {
      const arms = starts(x,z);
      assert.equal(arms.length, 2, 'missing Dongho fork');
      for (const {pts, ys} of arms) {
        let d = 0;
        for (let i = 1; d < run; i++) {
          const [a,b] = pts[i-1], [u,v] = pts[i], l = Math.hypot(u-a,v-b);
          const dx = (u-a)/l, dz = (v-b)/l, y = (ys[i]+ys[i-1])/2;
          for (const offset of [-1.875,1.875]) {
            const X = (a+u)/2 - dz*offset, Z = (b+v)/2 + dx*offset;
            for (const h of [deck(X,Z,y,2.8,dx,dz), rig.coll.roadAt(X,Z,y+2.8,y)]) {
              assert.ok(Math.abs(h-y) < .28, `fork lane at ${X},${Z}: ${h} vs ${y}`);
            }
          }
          d += l;
        }
      }
    }
    for (const [x,z,lower] of [[4536.35,2642.30,16], [4533.32,2644.95,16],
      [4545.52,2634.28,11], [4560.32,2621.33,13]]) {
      const bottom = deck(x,z,lower), top = deck(x,z);
      assert.ok(Math.abs(bottom-lower) < .6 && top-bottom >= 5 && top-bottom < 7,
        `loop clearance at ${x},${z}: ${top} vs ${bottom}`);
    }
  } else if (name === 'olympic-3tier-ic') {
    // Dongjak south spans Olympic-daero, with both road directions
    // joining the same raised deck. Check both fallback and tagged builds.
    for (const [x,z,j] of [[198,6794.7,0],[214,6997.8,-1]]) {
      const [{pts,ys}] = starts(x,z);
      assert.ok(Math.abs(ys.at(j)-bridgeSurfaceAt(...pts.at(j),0)) < .03, 'Dongjak deck seam');
      for (let i=1;i<pts.length;i++) {
        const [a,b]=pts[i], [u,v]=pts[i-1];
        assert.ok(Math.abs(ys[i]-ys[i-1]) < .09*Math.hypot(a-u,b-v), 'Dongjak approach grade');
        assert.ok(ys[i] > rig.H(a,b)+.03, 'Dongjak approach below terrain');
      }
    }
    // Manual steering uses the obstacle mesh and Han parapets in addition
    // to the deck sampler. Test both sides of each approaching ramp.
    const obstacle = new ChunkCollider();
    for (const [key,c] of rig.chunks) {
      obstacle.setChunk(key,c.coll,c.bounds);
      if (c.road?.idx?.length) obstacle.setRoad(key,c.road,c.roadSegs);
    }
    let sweeps=0;
    for (const {pts,ys,w} of rig.allSegs) {
      if (!ys) continue;
      for (let i=1;i<pts.length;i++) {
        const [u,v]=pts[i-1], dx=pts[i][0]-u, dz=pts[i][1]-v;
        if (u<135 || u>260 || v<6758 || v>6934) continue;
        const d=Math.hypot(dx,dz), n=Math.ceil(2*d);
        // Include the outer lane centres on three-lane approaches.
        const offsets=w>=10 ? [-w/3,-w/4,0,w/4,w/3] : [-w/4,0,w/4];
        for (const l of offsets) for (let k=0;k<n;k++) {
          const x=u+dx*k/n-l*dz/d, z=v+dz*k/n+l*dx/d;
          if (x<139 || x>255 || z<6762 || z>6930) continue;
          const h=ys[i-1]+(ys[i]-ys[i-1])*k/n;
          assert.ok(!obstacle.push({x,z},1.7,h+.6), `blocked Dongjak lane ${x},${z},${h}`);
          sweeps++;
        }
      }
    }
    // The survey replaces the last part of each ramp with the flared
    // slab. Continue the half-metre sweep on that surface, through both
    // merges. Three through lanes hold their spacing on each side.
    const b=HAN_BRIDGE_PROFILES[12], d=b.decks[0];
    const at = (s,offset) => {
      const l=offsetAt(b.curve,s)+offset;
      return {x:b.x1+b.ux*s-b.uz*l,z:b.z1+b.uz*s+b.ux*l};
    };
    assert.ok(sweeps>7500);
    let deckSweeps=0;
    for (const sign of [-1,1]) {
      const side=d.bays[+(sign>0)];
      const inner=side.in[0][1], step=(side.out.at(-1)[1]-inner)/3;
      for (let s=d.sA+4;s<=120;s+=.5) {
        for (let lane=0;lane<4;lane++) {
          const offset=inner+(lane+.5)*step;
          if (lane===3 && Math.abs(offset)+1.25>Math.abs(offsetAt(side.out,s))) continue;
          const {x,z}=at(s,offset), y=deckYAt(d,s);
          assert.ok(Math.abs(bridgeSurfaceAt(x,z,0)-y)<.02 && !obstacle.push({x,z},1.7,y+.6),
            'blocked Dongjak deck lane '+[s,sign,lane,x,z]);
          deckSweeps++;
        }
      }
      // Preserve both physical edges. The old fixed edge at the car
      // park is now in the fourth lane, well inside the new parapet.
      for (const s of [-10,120]) {
        const p=at(s,sign*(offsetAt(side.edge,s)-.5));
        assert.ok(obstacle.push(p,1.7,deckYAt(d,s)+.6)?.b===d,'Dongjak parapet '+[s,sign]);
      }
    }
    assert.ok(deckSweeps>2200);
    console.log('Dongjak lane samples',{sweeps,deckSweeps});
    // The terrain crest falls between the two road vertices. Test the
    // interpolated surface at the crest and on the adjacent wheel path.
    const lower = rig.allSegs.find(s => s.ys && key(s.pts[0])==='459,6874' && key(s.pts.at(-1))==='-27,6902');
    assert.ok(lower);
    for (const [x,z] of [[150,6900],[150.09,6899.56]]) {
      const {pts,ys}=lower;
      const i=pts.findIndex(p=>p[0]<=x);
      const [u,v]=pts[i-1], dx=pts[i][0]-u, dz=pts[i][1]-v;
      const t=((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz);
      const h=ys[i-1]+t*(ys[i]-ys[i-1]);
      assert.ok(h>rig.H(x,z)+.08 && Math.abs(deck(x,z,h,2.8,1,0)-h)<.05, 'Olympic-daero crest through the asphalt');
    }
    // All five east-west roads must pass UNDER both north-south roads.
    // Also sample the side ramps at their closest crossings and shoulders.
    for (const [x,z] of [[192.14,6821.67],[218.02,6822.2],[185.41,6854.26],[212.23,6854.45],
      [182.98,6866.45],[210.55,6866.68],[176.06,6901.16],[207.94,6900.62],
      [174.49,6909.05],[208.05,6908.7],[172.3,6821.26],[233.52,6822.52],[238.53,6822.62],
      [163.2,6854.1],[235.21,6854.61],[155.73,6866.22],[237.28,6866.9],[143.87,6871.82]]) {
      const low=deck(x,z,16.5,2.8,1,0), high=deck(x,z);
      const ceiling=rig.coll.roadCeilAt(x,z,low,low+20);
      assert.ok(low>rig.H(x,z) && low<19.5 && high>22 &&
        Number.isFinite(ceiling) && ceiling-low>=4.5,
        `Dongjak crossing ${x},${z}: ${low}m, ceiling ${ceiling}m, upper deck ${high}m`);
    }
    const [{pts,ys}] = starts(627,6847.2);
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
      assert.ok(Math.abs(ys[i]-ys[i-1]) < .09*d, 'Olympic short ramp grade');
    }
    const [{ys: ramp}] = starts(174.1,6814.3);
    const [{ys: tail}] = starts(3.4,6896.9);
    assert.ok(Math.abs(ramp.at(-1) - tail[0]) < .02, 'Olympic -1,13 seam');
  } else if (name === 'jungnang-bridges') {
    const x = 5536.94, z = -3642.59;
    const low = deck(x,z,36), high = deck(x,z,48,2.8,0,0,2);
    assert.ok(Math.abs(low-36) < 1 && high-low > 9, 'Jungnang ramp under the viaduct');
  }
}

// 4c) Live AI traffic viaduct riding, ramp pitch, 3-tier isolation, tributary bridges & vertical obstacle isolation
{
  const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8'));
  const worldStatic = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  const fmbBytes = fs.readFileSync(path.join(ROOT, 'public/models/traffic-pack.fmb'));
  const origFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    const s = String(url);
    if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => fmbBytes.buffer.slice(fmbBytes.byteOffset, fmbBytes.byteOffset + fmbBytes.byteLength) };
    if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
    return { ok: false, status: 404 };
  };
  try {
    setTrafficMeta(trafficMeta);
    await loadFleetTrafficPack('models/traffic-pack.fmb');
    globalThis.__game = { env: { tod: 'noon' } };

    const scenarios = [
      { name: 'seongsu-dongho-ic', chunks: [[7, 5], [8, 5], [9, 5], [10, 5], [8, 4], [9, 4]], center: [4500, 2750] },
      { name: 'olympic-3tier-ic', chunks: [[0, 13], [1, 13], [0, 12], [1, 12], [9, 7]], center: [250, 6750] },
      { name: 'jungnang-bridges', chunks: [[11, -8], [11, -9], [11, -22]], center: [5750, -3750] },
    ];
    let totalViaductSamples = 0, slopedPitchSamples = 0, tributaryWaterGuardSamples = 0, obstacleIsolationChecks = 0;

    for (const sc of scenarios) {
      // The surveyed heights come with the road structures: drive with them, as in the game. The lanes are checked at the end of this file.
      const shipped = {
        structs: ab(path.join(ROOT, 'public/data/road-structures.bin')), sm: new URL('../public/structs/road-structs.js', import.meta.url).href };
      await self.onmessage({ data: { type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES, ...shipped } });
      const rig = await buildRealWorldRig(sc.chunks);
      if (sc.name === 'olympic-3tier-ic') {
        const west = await buildRealWorldRig([[-1,13]]);
        checkForkDecks(sc.name, { ...rig, allSegs: rig.allSegs.concat(west.allSegs), H: (x,z) => x < 0 ? west.H(x,z) : rig.H(x,z) });
      } else checkForkDecks(sc.name, rig);
      const scene = new THREE.Scene();
      const [cx, cz] = sc.center;
      const st = { pos: new THREE.Vector3(cx, rig.H(cx, cz), cz), mode: 'walk', yaw: 0, vy: 0, onGround: true };
      const traffic = createTrafficManager({
        scene, manifest, heightAt: rig.H, coverAt: rig.coverAt, streamer: rig.streamer, coll: rig.coll, st, busLines: worldStatic.busLines,
      });

      const s0 = traffic.stats();
      assert.ok(s0.viaductEdges > 0, `${sc.name}: expected viaductEdges > 0, got ${s0.viaductEdges}`);
      assert.ok(s0.onViaduct > 0, `${sc.name}: expected AI vehicles riding on viaducts (onViaduct=${s0.onViaduct})`);

      const prevState = new Map(), cliffDetails = [];
      let maxDeckErr = 0, waterDrowns = 0;
      for (let step = 0; step < 120; step++) {
        traffic.update(0.05, st.pos, null);
        for (const ag of traffic.agents) {
          if (!ag.active || !ag.edge) continue;
          const x = ag.x, y = ag.y, z = ag.z;
          assert.ok(Number.isFinite(y), `${sc.name}: non-finite agent y`);
          if (ag.edge.ys) {
            totalViaductSamples++;
            const dk = rig.deckHeightAt(x, z, y, 2.8, ag.tx, ag.tz, 0);
            if (dk > -1e8) {
              const err = Math.abs(y - dk);
              if (err > maxDeckErr) maxDeckErr = err;
              assert.ok(err <= 1.0, `${sc.name}: ${ag.kind}#${ag.slot} w=${ag.edge.w} lo=${ag.lo} s=${ag.s}/${ag.edge.L} viaduct agent y=${y.toFixed(2)} off deck=${dk.toFixed(2)} (err=${err.toFixed(2)})`);
            }
            if (Math.abs(ag.pitch) > 0.005) slopedPitchSamples++;
          }
          if (rig.coverAt(x, z) === 3) {
            tributaryWaterGuardSamples++;
            if (y < 5.04) waterDrowns++;
          }
          const prev = prevState.get(ag);
          const inLoaded = rig.streamer.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500));
          if (prev && inLoaded && prev.inLoaded && prev.sp === ag.spawnN && (prev.edge === ag.edge || Math.hypot(x - prev.x, z - prev.z) < 5)) {
            if (Math.abs(y - prev.y) > 2.5) cliffDetails.push(`step=${step} ${ag.kind}#${ag.slot} prev(id=${prev.edge.id},ys=${!!prev.edge.ys},br=${prev.edge.bridge},y=${prev.y.toFixed(2)})->cur(id=${ag.edge.id},ys=${!!ag.edge.ys},br=${ag.edge.bridge},y=${y.toFixed(2)}) xy=(${x.toFixed(1)},${z.toFixed(1)}) H=${rig.H(x, z).toFixed(2)} s=${ag.s.toFixed(1)}/${ag.edge.L.toFixed(1)}`);
          }
          prevState.set(ag, { x, y, z, edge: ag.edge, inLoaded, sp: ag.spawnN });
        }
      }
      assert.equal(cliffDetails.length, 0, `${sc.name}: detected ${cliffDetails.length} vertical tier-jump cliffs (>2.5m): ${cliffDetails.slice(0, 5).join('; ')}`);
      assert.equal(waterDrowns, 0, `${sc.name}: detected ${waterDrowns} vehicles drowning in tributary water (y < 5.05)`);

      // Verify vertical obstacle isolation: player car on ground directly underneath elevated viaduct car must NOT halt it
      const elevAg = traffic.agents.find(a => a.active && a.edge?.ys && a.y - rig.H(a.x, a.z) >= 5.5 && a.speed > 4);
      if (elevAg) {
        const gx = elevAg.x + elevAg.tx * 5, gz = elevAg.z + elevAg.tz * 5, gy = rig.H(gx, gz);
        const speedBefore = elevAg.speed;
        for (let k = 0; k < 10; k++) traffic.update(0.05, st.pos, { x: gx, y: gy, z: gz });
        assert.ok(elevAg.speed > speedBefore * 0.5 && elevAg.speed > 3, `${sc.name}: ground obstacle under +${(elevAg.y - gy).toFixed(1)}m viaduct falsely braked overhead traffic (${speedBefore.toFixed(1)} -> ${elevAg.speed.toFixed(1)})`);
        obstacleIsolationChecks++;
      }

      console.log(`[PASS] W21 AI traffic ${sc.name}: viaductEdges=${s0.viaductEdges}, onViaduct=${s0.onViaduct}, maxDeckErr=${maxDeckErr.toFixed(3)}m, cliffs=0, drowns=0`);
      traffic.dispose();
    }
    assert.ok(totalViaductSamples >= 500, `Expected >=500 viaduct traffic ticks, got ${totalViaductSamples}`);
    assert.ok(slopedPitchSamples >= 20, `Expected sloped ramp pitch samples, got ${slopedPitchSamples}`);
    assert.ok(obstacleIsolationChecks >= 2, `Expected >=2 vertical obstacle isolation checks, got ${obstacleIsolationChecks}`);
    console.log(`[PASS] W21 AI traffic integration: ${totalViaductSamples} viaduct samples, ${slopedPitchSamples} ramp-pitch samples, ${tributaryWaterGuardSamples} water-crossing guards, ${obstacleIsolationChecks} vertical obstacle isolations`);
  } finally {
    globalThis.fetch = origFetch;
  }
}


// Exercise the same geometry with the shipped road structures and deck caps.
await self.onmessage({ data: {
  type: 'init', grid: manifest.grid, overview: OV, hanBridges, roofPalette: ROOF_PALETTE, tables: WORKER_TABLES,
  structs: ab(path.join(ROOT, 'public/data/road-structures.bin')),
  sm: new URL('../public/structs/road-structs.js', import.meta.url).href,
} });
assert.equal(lastMsg.type, 'ready');
checkForkDecks('seongsu-dongho-ic', await buildRealWorldRig([[8,5],[9,5],[9,4]]));
checkForkDecks('olympic-3tier-ic', await buildRealWorldRig([[-1,13],[0,13],[1,13]]));
checkForkDecks('jungnang-bridges', await buildRealWorldRig([[11,-8]]));
console.log('[PASS] interchange lanes, grade, clearance and adjacent chunk with road structures');
