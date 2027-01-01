// Rest area arrivals seen from the lot (public/traffic-ext/rest-stops.js traceEdge; gpu-a shots-1213-j section 4: standing in the
// Myeoncheon lot, nothing came in for 6 min, as every way in started in view or within 100 m). Real Myeoncheon, Yeongam, Maesong lots
// placed from real chunks (setup of tests/korea-rest-stop-traffic.mjs), with the expressway segments of those chunks as ctx.roads.
//  1. the traced road edge (up to ROAD_LEN m past each ramp leg) stays at half width + EDGE beside a class 0 road, on the lot side;
//  2. 12:00, 6 min, the player in the lot middle looking at the road, along the road either way, or at the building: vehicles come in
//     every time (none appear or vanish in view, no overlaps, never on a static car or in a building); looking upstream along the road
//     (where they come from) the player sees them come in for 20 s or more, 1 s or more of it on the ramp (time in view on the road
//     edge, the ramp and in the lot printed for every direction).
// Run: node tests/korea-rest-stop-visible.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-decode.js';

const raw = fs.readFileSync('public/props/rest-areas.json', 'utf8'), data = JSON.parse(raw);
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const sp = await import('../src/street-props.js');
const RA = (await import('../public/props/rest-areas.js')).make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg });
const sites = RA.sitesOf(data), chunks = RA.byChunk(sites);
const pick = (id, lat, lon) => {
  const [x, z] = toXZ(lat, lon), s = sites.slice().sort((a, b) => Math.hypot(a.ox + a.nx * a.d - x, a.oz + a.nz * a.d - z) - Math.hypot(b.ox + b.nx * b.d - x, b.oz + b.nz * b.d - z))[0];
  const ax = s.ox + s.nx * (s.hw + 40), az = s.oz + s.nz * (s.hw + 40);
  return { id, s, x: ax, z: az, TX: Math.floor(ax / CHUNK_SIZE), TZ: Math.floor(az / CHUNK_SIZE), raws: [] };
};
const SITES = [pick('myeoncheon', 36.7909, 126.6793), pick('yeongam', 34.7074, 126.6377), pick('maesong', 37.2646, 126.8884)];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const tiles = new Map();
globalThis.fetch = async url => {
  const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/');
  if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 });
};
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  for (const st of SITES) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { assert.ok(!manifest.chunks[`${st.TX + dx},${st.TZ + dz}`]); st.raws.push({ tx: st.TX + dx, tz: st.TZ + dz, buf: (await kr.buildChunk(st.TX + dx, st.TZ + dz)).raw }); }
    const T0 = Math.floor((st.TX - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), T1 = Math.floor((st.TX + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U0 = Math.floor((st.TZ - 1) * CHUNK_SIZE / TERRAIN_TILE_SIZE), U1 = Math.floor((st.TZ + 2) * CHUNK_SIZE / TERRAIN_TILE_SIZE);
    for (let a = T0; a <= T1; a++) for (let b = U0; b <= U1; b++) if (!tiles.has(a + ',' + b)) tiles.set(a + ',' + b, decodeTerrainTile(await kr.buildTerrain(a, b)));
  }
} finally { globalThis.fetch = origFetch; }
const tileOf = (x, z) => tiles.get(Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE));
const ter = (x, z) => !!tileOf(x, z);
const coverAt = (x, z) => { const t = tileOf(x, z); if (!t) return 0; const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); return t.cover[j * t.n + i]; };
let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const st of SITES) st.built = st.raws.map(r => { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); return { tx: r.tx, tz: r.tz, coll: last.coll, roads: last.roadSegs }; });
} finally { delete globalThis.self; globalThis.fetch = origFetch; }

const RS = await import('../public/traffic-ext/rest-stops.js');
const corners = it => { const c = Math.cos(it.yaw), s = Math.sin(it.yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const lx = a * it.s[0] / 2, lz = b * it.s[2] / 2; return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; }); };
// traffic vehicle footprint (heading (sin yaw, cos yaw)): half length, half width by parked kind
const HL = { 11: 6.2, 7: 4.2, 6: 2.55, 4: 1.8 }, HW = { 11: 1.25, 7: 1.2 };
const foot = a => { const hl = HL[a.j] ?? 2.35, hw = HW[a.j] ?? 0.92, fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); return [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]].map(([l, w]) => [a.x + fx * l + fz * w, a.z + fz * l - fx * w]); };
const sat = (A, B, m = 0) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % 4], nx = z1 - z0, nz = x0 - x1, L = Math.hypot(nx, nz); const pa = A.map(([x, z]) => (x * nx + z * nz) / L), pb = B.map(([x, z]) => (x * nx + z * nz) / L); if (Math.max(...pa) - m < Math.min(...pb) || Math.max(...pb) - m < Math.min(...pa)) return false; } return true; };
const res = [];
const segsOf = st => st.built.flatMap(c => c.roads).filter(w => w.c === 0).flatMap(w => { const o = []; for (let i = 0; i + 1 < w.pts.length; i++) o.push({ c: w.c, w: w.w, ax: w.pts[i][0], az: w.pts[i][1], bx: w.pts[i + 1][0], bz: w.pts[i + 1][1] }); return o; });
for (const st of SITES) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const bld = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const lots = new Map(), H = () => 0, items = RA.place({ tx: st.TX, tz: st.TZ, bAt, rd, H, ter, cover: coverAt, chunks, lots });
  const lot = lots.get(st.s.id); assert.ok(lot, `${st.id}: lot handed over`);
  const veh = items.filter(i => i.s[0] === 4.5 || i.s[0] === 11.5).map(corners), segs = segsOf(st);
  const roadsFn = (x, z, r) => segs.filter(g => Math.min(g.ax, g.bx) <= x + r && Math.max(g.ax, g.bx) >= x - r && Math.min(g.az, g.bz) <= z + r && Math.max(g.az, g.bz) >= z - r);
  // 1. traced edges
  const F = RS.lotFrame(lot), up = RS.traceEdge(lot, F.uIn - F.sg * 35, -1, segs), down = RS.traceEdge(lot, F.uOut + F.sg * 35, 1, segs);
  assert.ok(up.length * RS.ROAD_STEP >= 300 && down.length * RS.ROAD_STEP >= 300, `${st.id}: road edge traced ${up.length * RS.ROAD_STEP} m up, ${down.length * RS.ROAD_STEP} m down`);
  // side: right of the direction of travel (right-hand traffic, the lot on the right); the travel order is far to near on the way in
  let off = 0, side = 0;
  const W = ([u, n]) => [lot.ox + lot.ux * u + lot.nx * n, lot.oz + lot.uz * u + lot.nz * n];
  for (const [L, trav] of [[up.slice().reverse(), 1], [down, 1]]) for (let i = 0; i < L.length; i++) {
    const [x, z] = W(L[i]), [x0, z0] = W(L[Math.max(0, i - 1)]), [x1, z1] = W(L[Math.min(L.length - 1, i + 1)]), fl = Math.hypot(x1 - x0, z1 - z0) || 1, fx = (x1 - x0) / fl * trav, fz = (z1 - z0) / fl * trav;
    let bd = Infinity, bw = 0, cx = 0, cz = 0; for (const g of segs) { const dx = g.bx - g.ax, dz = g.bz - g.az, l = Math.hypot(dx, dz) || 1, k = Math.max(0, Math.min(l, ((x - g.ax) * dx + (z - g.az) * dz) / l)), px = g.ax + dx / l * k, pz = g.az + dz / l * k, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; bw = g.w; cx = px; cz = pz; } }
    off = Math.max(off, Math.abs(bd - (bw / 2 + RS.EDGE)));
    if ((x - cx) * -fz + (z - cz) * fx > 0) side++;
  }
  assert.ok(off < 1, `${st.id}: road edge at half width + EDGE from the road (worst ${off.toFixed(2)} m)`);
  assert.equal(side, up.length + down.length, `${st.id}: road edge on the lot side`);
  // 2. 6 min at 12:00 from the lot middle, four directions
  const P = { x: (lot.ox + lot.ux * (lot.lu0 + lot.lu1) / 2 + lot.nx * (lot.nA + 18)), z: (lot.oz + lot.uz * (lot.lu0 + lot.lu1) / 2 + lot.nz * (lot.nA + 18)) };
  const dirs = { road: Math.atan2(-lot.nx, -lot.nz), upstream: Math.atan2(-lot.ux * F.sg, -lot.uz * F.sg), downstream: Math.atan2(lot.ux * F.sg, lot.uz * F.sg), building: Math.atan2(lot.nx, lot.nz) };
  const row = []; let inAll = 0;
  for (const [name, cy] of Object.entries(dirs)) {
    const unseen = (x, z) => { const dx = x - P.x, dz = z - P.z, d2 = dx * dx + dz * dz; return d2 > 9e4 || dx * Math.sin(cy) + dz * Math.cos(cy) < 0.35 * Math.sqrt(d2); };
    const R = RS.createRestStops(), act = R.want(new Map([[lot.id, lot]]), P.x, P.z, 0, 12); act.forEach((a, i) => { a.im = 1; a.i = i; });
    const ctx = { unseen, dist: (x, z) => Math.hypot(x - P.x, z - P.z), pose: () => {}, roads: roadsFn };
    const shown = new Map(act.map(a => [a, a.show])), o = { popIn: 0, popOut: 0, overlap: 0, onStatic: 0, inBld: 0, seenIn: 0, seenRamp: 0, seenLot: 0, startD: [] };
    for (let t = 0, f = 0; t < 360; t += 0.1, f++) {
      R.frame(0.1, t, 12, ctx);
      for (const a of act) {
        const was = shown.get(a);
        if (a.show && !was) { if (!unseen(a.x, a.z)) o.popIn++; o.startD.push(Math.round(Math.hypot(a.x - P.x, a.z - P.z))); }
        if (!a.show && was && !unseen(a.x, a.z)) o.popOut++;
        shown.set(a, a.show);
        if (a.st === 'in' && !unseen(a.x, a.z)) { o.seenIn++; if (a.n >= lot.nA - 2) o.seenLot++; else if (a.n > lot.hw + RS.EDGE + 0.5) o.seenRamp++; }
      }
      if (f % 5) continue;
      const S = act.filter(a => a.show), Fp = S.map(foot);
      for (let i = 0; i < S.length; i++) {
        for (let j = i + 1; j < S.length; j++) if (sat(Fp[i], Fp[j], 0.05)) o.overlap++;
        if (S[i].n >= lot.nA - 2) { if (veh.some(V => sat(Fp[i], V, 0.05))) o.onStatic++; if (Fp[i].some(([x, z]) => bld(x, z))) o.inBld++; }
      }
    }
    const s = R.stats;
    assert.equal(o.popIn + o.popOut, 0, `${st.id} ${name}: none appears or vanishes in view (${o.popIn}, ${o.popOut})`);
    assert.equal(o.overlap + o.onStatic + o.inBld, 0, `${st.id} ${name}: no overlaps (${o.overlap}, static ${o.onStatic}, building ${o.inBld})`);
    assert.ok(s.arrivals >= 1, `${st.id} ${name}: vehicles come in (${JSON.stringify(s)})`); inAll += s.arrivals;
    if (name === 'upstream') assert.ok(o.seenIn >= 200 && o.seenRamp >= 10, `${st.id}: arrivals seen coming along the road and up the ramp (${o.seenIn / 10} s, ramp ${o.seenRamp / 10} s)`);
    row.push(`${name}: in ${s.arrivals} parked ${s.parks} out ${s.departures}, seen coming in ${(o.seenIn / 10).toFixed(0)} s (ramp ${(o.seenRamp / 10).toFixed(0)} s, lot ${(o.seenLot / 10).toFixed(0)} s), starts ${o.startD.join('/')} m`);
  }
  assert.ok(inAll >= 8, `${st.id}: vehicles come in (${inAll} in 4 x 6 min)`);
  res.push(`${st.id}: edge ${up.length * RS.ROAD_STEP} m up, ${down.length * RS.ROAD_STEP} m down (worst ${off.toFixed(2)} m) | ${row.join(' | ')}`);
}
for (const r of res) console.log('[info] ' + r);
console.log('[PASS] 1. road edge traced beside the expressway  2. arrivals in every view direction, seen coming in from the lot');
console.log('=== KOREA REST STOP VISIBLE TESTS PASSED ===');
process.exit(0);
