// [BLDG-A] V89 tests/regional-terminal-platforms.mjs: departure platforms, coach bays and canopies at two regional bus terminals
// (public/props/terminal-bays.js on public/props/terminal-bays-data.js, scripts/bake-terminal-bays.mjs: OSM shapes, generic and estimated).
// Real worker-built chunks (harness of tests/regional-terminal-bays.mjs, copied; that test is unchanged):
//  1. data: --check, two rows, shapes only (numbers), the Gwangju platform next to its coach lot, the Dongdaegu area mostly under the
//     chunk building (the real bays are inside the complex)
//  2. on the real chunks: Gwangju 30+ bays round the OSM platform (500+ tiles), Dongdaegu 6+ bays on a laid-out island (a slab each); every bay (7 points) off
//     buildings, roads and platforms, no two bays overlap, each nose 0.3 m off its platform; tiles off buildings and roads; canopy and
//     posts; no block-yards stall, V70 bay or yard item (with EX_POLYS, as at runtime) and no baked parked vehicle (parking, parking-kr,
//     site-veh, rest-veh, tour-veh, share-veh, site-big, depot-veh, term-veh, depot-veh-2) in a bay or on a platform; rank taxis still
//     within 400 m of both terminals; deterministic, finite
//  3. traffic stands coaches in the Gwangju bays (up to its coach slots) at 07:00 and at 02:00
//  4. gpu-a spots: on open ground in the coach lot facing the platform, clear view (no chunk building on the line) to the platform
//  5. bundle: only bundle L.THREE members, the loader chained after the civic squares group, block-yards EX_POLYS holds every ring
// Run: node tests/regional-terminal-platforms.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeChunk } from '../src/chunk-format.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const TERMS = [['gwangju', 35.1602, 126.8786], ['dongdaegu', 35.8783, 128.6299]];
const SPOTS = TERMS.map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  for (const [, TX, TZ] of SITES) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
} finally { globalThis.fetch = origFetch; }
let last, rr; const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = new Map();
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } }); await ready;
  for (const [k, r] of raws) { last = null; self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } }); assert.equal(last?.type, 'built'); built.set(k, { ...r, coll: last.coll, roads: last.roadSegs, shop: last.shop }); }
} finally { delete globalThis.self; globalThis.fetch = origFetch; }
const sp = await import('../src/street-props.js');
const L = { THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash };
const cc = new ChunkCollider(); for (const [k, c] of built) cc.setChunk(k, c.coll);




// 지형 덮개(런타임 buildTerrain, 오프라인 자료): 1 km 타일을 미리 지어 동기 조회
const ROOT = process.cwd(), f1 = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return new Response(null, { status: 404 }); };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 60) / 1000); a <= Math.floor((TX * 500 + 560) / 1000); a++) for (let b = Math.floor((TZ * 500 - 60) / 1000); b <= Math.floor((TZ * 500 + 560) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))), ...BY.lotCircles({ manifest })];


// block-yards inputs as at runtime: parks, and the terminal points (traffic-ext/terminals.js)
const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
const TP = (await import('../public/traffic-ext/terminals.js')).TERMINALS.map(t => toXZ(t.lat, t.lon));
const TB = await import('../public/props/terminal-bays.js'), { TERMINAL_BAYS } = await import('../public/props/terminal-bays-data.js');
const { execFileSync } = await import('node:child_process');
// 1) data
{
  assert.match(execFileSync(process.execPath, ['scripts/bake-terminal-bays.mjs', '--check'], { encoding: 'utf8' }), /check ok|missing \(skipped/);
  assert.equal(TERMINAL_BAYS.length, 2);
  assert.ok(!/[A-Za-z가-힣]/.test(JSON.stringify(TERMINAL_BAYS.map(r => r.slice(1).filter(Boolean)))), 'shapes only');
  const [g, d] = TERMINAL_BAYS;
  assert.deepEqual([g[0], d[0]], ['gwangju-terminal', 'dongdaegu-terminal']);
  assert.ok(g[2] && !d[2], 'Gwangju has the OSM platform, Dongdaegu islands');
  console.log('[PASS] 1. data: two sites, shapes only');
}
// 2) the layer on the real chunks
const res = {}, M = TB.make(L), area = P => { let a = 0; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + 1) % n; a += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; } return Math.abs(a / 2); };
const PK = [];
for (const D of ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh', 'share-veh', 'site-big', 'depot-veh', 'term-veh', 'depot-veh-2']) {
  const T = D === 'parking' ? 2000 : 6000, q = T / 4e4, dir = 'public/data/' + D; if (!fs.existsSync(dir)) continue;
  for (const [, x, z] of SPOTS) { const X = Math.floor(x / T), Z = Math.floor(z / T), fp = `${dir}/p_${X}_${Z}.bin`; if (!fs.existsSync(fp)) continue;
    const b = fs.readFileSync(fp); for (let i = 0, m = b.readUInt32LE(4); i < m; i++) { const o = 8 + i * 6, px = X * T + b.readUInt16LE(o) * q, pz = Z * T + b.readUInt16LE(o + 2) * q; if (Math.hypot(px - x, pz - z) < 600) PK.push([D, px, pz, b[o + 5] & 127]); } }
}
for (const [row, [id, x, z, TX, TZ]] of TERMINAL_BAYS.map((r, i) => [r, SPOTS[i]])) {
  const [ax, az] = TB.mid(row[1]); assert.equal(Math.floor(ax / 500) + ',' + Math.floor(az / 500), TX + ',' + TZ, `${id}: the area's chunk is the test chunk`);
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx: TX, tz: TZ, bAt, rd, H: () => 0 };
  const r = M.bays(ctx), st = { ...M.baySteps.last }, r2 = M.bays(ctx);
  assert.deepEqual(r2, r, `${id}: deterministic`);
  const B = r.bays[row[0]] || [], P = r.boxes;
  assert.ok(P.length <= 2500, `${id}: items within maxCount (${P.length})`);
  for (const it of P) assert.ok([it.x, it.y, it.z, it.yaw, ...it.s, ...it.col].every(Number.isFinite), `${id}: finite`);
  let bad = 0, onRd = 0, onPl = 0, over = 0, nose = 0;
  const plat = row[2], tiles = P.filter(it => it.s[1] < 0.5 && it.s[0] > 1.9 && it.y < 1);
  const onTile = (px, pz) => tiles.some(t => { const dx = px - t.x, dz = pz - t.z, c = Math.cos(t.yaw), s = Math.sin(t.yaw); return Math.abs(dx * c - dz * s) < t.s[0] / 2 + 0.01 && Math.abs(dx * s + dz * c) < t.s[2] / 2 + 0.01; });
  for (const b of B) {
    const pts = TB.bayPts(b.x, b.z, b.ex, b.ez, b.nx, b.nz);
    if (pts.some(([px, pz]) => inB(px, pz))) bad++;
    if (pts.some(([px, pz]) => rd(px, pz, 0, 6))) onRd++;
    if (pts.some(([px, pz]) => onTile(px, pz) || (plat && TB.pipR(px, pz, plat)))) onPl++;
    if (B.some(c => c !== b && pts.some(([px, pz]) => TB.inBay(px, pz, c)))) over++;
    // the nose: 0.6 m past the bay's front end is platform (or the building it stands against)
    const fx = b.x + Math.sin(b.yaw) * (TB.BAY_L / 2 + TB.GAP + 0.6), fz = b.z + Math.cos(b.yaw) * (TB.BAY_L / 2 + TB.GAP + 0.6);
    if (!(onTile(fx, fz) || (plat && TB.pipR(fx, fz, plat)) || inB(fx, fz))) nose++;
  }
  const tBad = tiles.filter(t => inB(t.x, t.z) || rd(t.x, t.z, 0, 6)).length;
  // block-yards with the runtime's EX_POLYS: nothing of it in a bay or on a platform tile
  BY.place({ tx: TX, tz: TZ, coll: built.get(TX + ',' + TZ).coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, lots: true, plazas: true, parkLights: true, terms: TP, exP: BY.EX_POLYS });
  const R = BY.placeSteps.last, yIn = (px, pz) => B.some(b => TB.inBay(px, pz, b)) || onTile(px, pz);
  const byHit = R.stalls.filter(t => yIn(t.x, t.z)).length + R.bays.filter(t => yIn(t.x, t.z)).length;
  const pkHit = PK.filter(([, px, pz]) => yIn(px, pz));
  const taxis = PK.filter(([D, px, pz, k]) => (D === 'rest-veh' || D === 'term-veh') && k === 9 && Math.hypot(px - x, pz - z) < 400).length;
  // share of the area under chunk buildings (2 m grid)
  let n0 = 0, n1 = 0; { const A = row[1]; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (let i = 0; i < A.length; i += 2) { a0 = Math.min(a0, A[i]); a1 = Math.max(a1, A[i]); b0 = Math.min(b0, A[i + 1]); b1 = Math.max(b1, A[i + 1]); }
    for (let px = a0; px < a1; px += 2) for (let pz = b0; pz < b1; pz += 2) if (TB.pipR(px, pz, A)) { n0++; if (inB(px, pz)) n1++; } }
  res[id] = { x, z, TX, TZ, B, P, st, rd, inB, onTile, plat, under: n1 / n0 };
  console.log(`[info] ${id}: ${JSON.stringify(st)}, items ${P.length}; area ${Math.round(area(row[1]))} m2, ${Math.round(n1 / n0 * 100)} % under chunk buildings; bays in buildings ${bad}, on roads ${onRd}, on platforms ${onPl}, overlapping ${over}, nose off the platform ${nose}; tiles in buildings or on roads ${tBad}; block-yards stalls or bays in bays or on tiles ${byHit} (stalls ${R.stalls.length}); baked parked vehicles in them ${pkHit.length} ${JSON.stringify(pkHit.slice(0, 4))}; rank taxis within 400 m ${taxis}`);
  assert.ok(B.length >= (id === 'gwangju' ? 30 : 6), `${id}: bays (${B.length})`);
  assert.equal(bad, 0, `${id}: bays off buildings`); assert.equal(onRd, 0, `${id}: bays off roads`); assert.equal(onPl, 0, `${id}: bays off platforms`);
  assert.equal(over, 0, `${id}: no overlapping bays`); assert.equal(nose, 0, `${id}: every nose at a platform`);
  assert.ok((id === 'gwangju' ? st.tiles >= 500 : st.islands >= 1 && st.tiles === st.islands) && tBad === 0, `${id}: platform tiles (${st.tiles}, ${tBad} bad)`);
  assert.ok(st.canopy >= 20 && st.posts >= 2 && st.gates === B.length, `${id}: canopy ${st.canopy}, posts ${st.posts}, gates ${st.gates}`);
  assert.equal(byHit, 0, `${id}: block-yards keeps out`); assert.equal(pkHit.length, 0, `${id}: no baked parked vehicle in a bay or on a platform`);
  assert.ok(taxis >= 6, `${id}: rank taxis (${taxis})`);
  if (id === 'dongdaegu') assert.ok(n1 / n0 > 0.5 && st.islands >= 1, 'Dongdaegu: most of the area under the building, an island laid out');
}
console.log(`[PASS] 2. bays: Gwangju ${res.gwangju.B.length}, Dongdaegu ${res.dongdaegu.B.length}; platforms, canopies, gates; block-yards and parked vehicles clear`);
// 3) coaches in the Gwangju platform bays (the layer's '#tbays' handed to traffic as the runtime does)
{
  globalThis.fetch = async url => {
    const s = String(url).replace(/^\.?\//, ''), fp = path.join(process.cwd(), 'public', s);
    if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
    return { ok: false, status: 404 };
  };
  globalThis.postMessage ||= () => {};
  setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
  await loadTrafficPack('models/traffic-pack.fmb');
  const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
  const r = { ...res.gwangju, B: res.gwangju.B.map(({ x, z, y, yaw, nx, nz }) => ({ x, z, y, yaw, nx, nz, k: 11 })) }, b0 = r.B.reduce((m, b) => Math.hypot(b.x - r.x, b.z - r.z) < Math.hypot(m.x - r.x, m.z - r.z) ? b : m);
  // stand 60 m off the nearest bay (the teleport spot clears plain parking only; bays are not cleared, but keep the eye out of the yard)
  const X = b0.x + b0.nx * 40, Z = b0.z + b0.nz * 40;
  const full = new Map(), cx = Math.floor(X / CHUNK_SIZE), cz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = decodeChunk((await krT.buildChunk(cx + dx, cz + dz)).raw); full.set((cx + dx) + ',' + (cz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  const streamer = { get committedCount() { return 1; }, *roadWaysAround(x, z, rr) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < rr + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < rr + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  const near = r.B.filter(b => Math.hypot(b.x - X, b.z - Z) < 170);
  const count = async hour => {
    globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : 'noon' }, hour, weekday: 3 };
    const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
    scene.userData.aptStalls = new Map([['gwangju-terminal#tbays', r.B]]); scene.userData.aptStallsV = 1;
    const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
    await T.readySignals; T.onTeleport(st.pos);
    for (let f = 0; f < 40; f++) { T.update(0.1, st.pos, null, null); if (f % 10 === 0) await new Promise(rr => setTimeout(rr, 5)); }
    let inBay = 0;
    for (const p of T.parked) { const [x, z] = [p.motion[4], p.motion[6]]; if (p.len > 12 && near.some(b => Math.hypot(b.x - x, b.z - z) < 0.3)) inBay++; }
    return inBay;
  };
  const c7 = await count(7), c2 = await count(2), cap = Math.min(near.length, 10);
  console.log(`[info] Gwangju: ${near.length} bays within 170 m of the eye; coaches standing in bays at 07:00 ${c7}, at 02:00 ${c2} (TERM_BAY 0.9 / 0.4, slots ${cap})`);
  assert.ok(near.length >= 4, `bays near the eye (${near.length})`);
  // traffic stands at most its coach slots (10) in bays near the eye: with 50+ bays in reach both hours fill them (the hourly share is
  //   tests/regional-terminal-bays.mjs's, at Busan Seobu)
  assert.ok(c7 >= Math.min(cap, 8) && c2 >= 1, `coaches in the bays at 07:00 and 02:00 (${c7}, ${c2})`);
  console.log(`[PASS] 3. Gwangju platform bays: ${c7} coaches at 07:00, ${c2} at 02:00`);
}

// 4) gpu-a spots: eye on open ground (off buildings, roads, bays and platforms) within 70 m of the bays; the heading (5 degree steps)
//    that sees the most bays within 60 m and 25 degrees with a clear line (no chunk building) to each bay's middle
{
  for (const [row, [id]] of TERMINAL_BAYS.map((r, i) => [r, SPOTS[i]])) {
    const { B, rd, inB, onTile } = res[id];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const b of B) { a0 = Math.min(a0, b.x); a1 = Math.max(a1, b.x); b0 = Math.min(b0, b.z); b1 = Math.max(b1, b.z); }
    let best = null;
    for (let x = a0 - 70; x <= a1 + 70; x += 5) for (let z = b0 - 70; z <= b1 + 70; z += 5) {
      if (inB(x, z) || rd(x, z, 1, 9) || onTile(x, z) || B.some(b => Math.hypot(b.x - x, b.z - z) < 9)) continue;
      const vis = B.filter(b => { const d = Math.hypot(b.x - x, b.z - z); if (d > 60) return false; for (let t = 0.05; t < 1; t += 1.5 / d) if (inB(x + (b.x - x) * t, z + (b.z - z) * t)) return false; return true; }).map(b => Math.atan2(b.x - x, -(b.z - z)));
      if (vis.length < 4) continue;
      for (let h = 0; h < 360; h += 5) { const hr = h * Math.PI / 180, seen = vis.filter(a => Math.abs(((a - hr + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) < 25 * Math.PI / 180).length; if (!best || seen > best.seen) best = { x, z, h, seen }; }
    }
    assert.ok(best && best.seen >= 4, `${id}: a spot that sees 4+ bays (${best?.seen})`);
    const la = O.lat - best.z / O.kz, lo = O.lon + best.x / O.kx;
    console.log(`[info] ${id} spot: shot(${la.toFixed(6)},${lo.toFixed(6)},${best.h},1.7,2,60,0): ${best.seen} bays within 60 m and 25 degrees, clear lines`);
  }
  console.log('[PASS] 4. gpu-a spots');
}
// 5) bundle
{
  const bsrc = fs.readFileSync('src/street-props-bundle.js', 'utf8'), msrc = fs.readFileSync('public/props/terminal-bays.js', 'utf8');
  const members = new Set(bsrc.match(/THREE: \{([^}]*)\}/)?.[1].split(',').map(s => s.trim().split(':')[0]).filter(Boolean) || []);
  const used = [...new Set([...msrc.matchAll(/THREE\.(\w+)/g)].map(m => m[1]))];
  assert.ok(members.size > 3, 'bundle L.THREE members found');
  for (const u of used) assert.ok(members.has(u), `L.THREE.${u} is in the bundle subset`);
  assert.match(bsrc, /both\(both\(both\(both\(both\(ext\(o, 'royal-tombs\.js'\), ext\(o, 'wetlands\.js'\)\), ext\(o, 'expo-site\.js'\)\), ext\(o, 'skywalks\.js'\)\), ext\(o, 'civic-squares\.js'\)\), ext\(o, 'terminal-bays\.js'\)\)/);
  for (const r of TERMINAL_BAYS) for (const ring of [r[1], r[2]].filter(Boolean)) assert.ok(BY.EX_POLYS.includes(ring), `${r[0]}: block-yards EX_POLYS holds the ring`);
  console.log(`[PASS] 5. bundle: ${used.join(', ')} from L.THREE; chained; block-yards keeps the areas out`);
}
console.log('=== REGIONAL TERMINAL PLATFORMS TESTS PASSED ===');
process.exit(0);
