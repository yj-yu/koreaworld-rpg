// 지방 고속도로 휴게소 드나드는 차(public/traffic-ext/rest-stops.js) 검사 (node tests/korea-rest-stop-traffic.mjs). 추정 동작(estimated)
//  면천, 영암, 매송 휴게소: 실제 청크로 rest-areas.js 배치(빈 칸 lot 넘김), 가짜 카메라(주차장 가운데에서 도로 쪽을 봄)로 시뮬레이션
//  1. lot: 빈 칸이 정적 차와 안 겹침. 2. 12:00 30분: 들어옴,나감, 칸에 섬, 길 가장자리에서 들어오고 나감, 보이는 데서 안 생기고 안 사라짐,
//     움직이는 차끼리, 정적 차와, 건물과 안 겹침. 3. 02:00 버스 0, 트럭 밤샘. 22:00 트럭 들어옴, 06:40 트럭 나감. 4. 런타임 scene.userData.restLots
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
let coachAll = 0;
for (const st of SITES) {
  const blds = st.built.flatMap(c => c.coll.filter(b => sp.isBldg(b) && b.pts)), roads = st.built.flatMap(c => c.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const bld = (x, z) => bAt(x, z).some(o => sp.isBldg(o) && sp.pip(x, z, o.pts));
  const lots = new Map(), H = () => 0, items = RA.place({ tx: st.TX, tz: st.TZ, bAt, rd, H, ter, cover: coverAt, chunks, lots });
  assert.deepEqual(RA.place({ tx: st.TX, tz: st.TZ, bAt, rd, H, ter, cover: coverAt, chunks }), items, `${st.id}: lots do not change the placement`);
  const lot = lots.get(st.s.id); assert.ok(lot, `${st.id}: lot handed over`);
  // 1. empty stalls: off the static cars and buses
  const veh = items.filter(i => i.s[0] === 4.5 || i.s[0] === 11.5).map(corners);
  assert.ok(lot.car.length >= 10 && lot.bus.length >= 4, `${st.id}: empty stalls car ${lot.car.length} bus ${lot.bus.length}`);
  // 2. 12:00 for 30 min. The player stands in the lot middle facing the road (fake camera as src/traffic/index.js unseen)
  const P = { x: (lot.ox + lot.ux * (lot.lu0 + lot.lu1) / 2 + lot.nx * (lot.nA + 18)), z: (lot.oz + lot.uz * (lot.lu0 + lot.lu1) / 2 + lot.nz * (lot.nA + 18)) }, cy = Math.atan2(-lot.nx, -lot.nz);
  const unseen = (x, z) => { const dx = x - P.x, dz = z - P.z, d2 = dx * dx + dz * dz; return d2 > 9e4 || dx * Math.sin(cy) + dz * Math.cos(cy) < 0.35 * Math.sqrt(d2); };
  const sim = (hour, T, R = RS.createRestStops(), t0 = 0, h0 = hour) => {
    const o = { R, popIn: 0, popOut: 0, overlap: 0, onStatic: 0, inBld: 0, starts: [], ends: [], shownMax: 0, parkedIn: new Set(), bad: [] };
    const act = R.want(new Map([[lot.id, lot]]), P.x, P.z, t0, h0); act.forEach((a, i) => { a.im = 1; a.i = i; });
    const shown = new Map(act.map(a => [a, a.show]));
    const ctx = { unseen, dist: (x, z) => Math.hypot(x - P.x, z - P.z), pose: () => {} };
    for (let t = t0, f = 0; t < t0 + T; t += 0.1, f++) {
      const st0 = new Map(act.map(a => [a, a.st]));
      R.frame(0.1, t, hour, ctx);
      let n = 0;
      for (const a of act) {
        const was = shown.get(a);
        if (a.show && !was) { if (!unseen(a.x, a.z)) o.popIn++; o.starts.push([a.x, a.z, a.n, a.cls]); }
        if (!a.show && was) { if (!unseen(a.x, a.z)) o.popOut++; o.ends.push(st0.get(a)); }
        shown.set(a, a.show); if (a.show) n++;
        if (a.show && a.st === 'parked' && st0.get(a) === 'in') o.parkedIn.add(a.stall.key);
      }
      o.shownMax = Math.max(o.shownMax, n);
      if (f % 5) continue;
      const S = act.filter(a => a.show), F = S.map(foot);
      for (let i = 0; i < S.length; i++) {
        for (let j = i + 1; j < S.length; j++) if (sat(F[i], F[j], 0.05)) { o.overlap++; o.bad.push([S[i].cls, S[i].st, S[j].cls, S[j].st, t.toFixed(1)]); }
        if (S[i].n >= lot.nA - 2) { if (veh.some(V => sat(F[i], V, 0.05))) o.onStatic++; if (F[i].some(([x, z]) => bld(x, z))) o.inBld++; }
      }
    }
    o.stats = { ...R.stats }; o.act = act;
    return o;
  };
  const day = sim(12, 1800);
  const nR = lot.hw + RS.EDGE;
  assert.equal(day.popIn, 0, `${st.id}: no vehicle appears in view`); assert.equal(day.popOut, 0, `${st.id}: no vehicle vanishes in view`);
  assert.equal(day.overlap, 0, `${st.id}: movers and parked actors never overlap ${JSON.stringify(day.bad.slice(0, 4))}`);
  assert.equal(day.onStatic, 0, `${st.id}: never on a static car or bus`); assert.equal(day.inBld, 0, `${st.id}: never in a building`);
  assert.ok(day.stats.arrivals >= 6 && day.stats.departures >= 6 && day.parkedIn.size >= 5, `${st.id}: in and out at 12:00 ${JSON.stringify(day.stats)}`);
  assert.ok(day.starts.filter(s => Math.abs(s[2] - nR) < 0.5).length === day.stats.arrivals, `${st.id}: arrivals start on the road edge`);
  assert.ok(day.ends.every(s => s === 'out'), `${st.id}: hidden only at the end of a way out`);
  const coachIn = day.starts.filter(s => s[3] === 'coach').length; coachAll += coachIn;
  // 3. night: no coach comes in at 02:00, the trucks stand there; at 22:00 trucks come in; at 06:40 they leave
  const night = sim(2, 900), nC = night.act.filter(a => a.cls === 'coach'), nT = night.act.filter(a => a.cls === 'truck');
  assert.ok(nC.every(a => !a.show), `${st.id}: no coach at 02:00`);
  assert.equal(nT.filter(a => a.show && a.st === 'parked').length, RS.TRUCK_KINDS.length, `${st.id}: trucks parked overnight`);
  assert.ok(night.stats.arrivals < day.stats.arrivals, `${st.id}: fewer cars at night ${night.stats.arrivals} < ${day.stats.arrivals}`);
  const eve = sim(23.6, 600, undefined, 0, 19), eT = eve.act.filter(a => a.cls === 'truck');
  assert.ok(eT.every(a => a.show && a.st === 'parked'), `${st.id}: trucks come in by 23:30`);
  const R2 = eve.act[0] && eve.R; const dawn = sim(6.6, 900, R2, 600), dT = dawn.act.filter(a => a.cls === 'truck');
  assert.ok(dT.every(a => !a.show) && dawn.popOut === 0 && dawn.popIn === 0, `${st.id}: trucks gone by 06:40, out of view`);
  assert.ok(eve.stats.arrivals >= 1 && dawn.stats.departures - eve.stats.departures >= RS.TRUCK_KINDS.length, `${st.id}: trucks drove in and out`);
  res.push(`${st.id} stalls car ${lot.car.length} bus ${lot.bus.length} | 12:00 30 min: in ${day.stats.arrivals} out ${day.stats.departures} (coaches in ${coachIn}) placed ${day.stats.placed} shown max ${day.shownMax} held ${day.stats.held} | 02:00 15 min: in ${night.stats.arrivals}`);
}
assert.ok(coachAll >= 2, `coaches come in by day: ${coachAll}`);
// 4. runtime: the layer hands its lots to the scene
{
  const st = SITES[2], cc = new ChunkCollider();
  for (const c of st.built) cc.setChunk(`${c.tx},${c.tz}`, c.coll);
  function* ways(x, z) { const c = st.built.find(c => c.tx === Math.floor(x / CHUNK_SIZE) && c.tz === Math.floor(z / CHUNK_SIZE)); if (c) yield* c.roads; }
  const scene = new THREE.Scene(), streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: ter, roadWaysAround: ways, korea: { buildChunk: async () => ({ signs: [] }) } };
  const layer = RA.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: () => 0, coverAt, manifest: { origin: O, chunks: {} } }, data);
  const pp = { x: st.x, y: 0, z: st.z };
  for (let f = 0; f < 3000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, pp); await new Promise(r => setImmediate(r)); }
  const L = scene.userData.restLots?.get(st.s.id);
  assert.ok(L && L.car.length > 0 && L.bus.length > 0, 'runtime: scene.userData.restLots holds the lot');
  layer.dispose();
}
console.log(`[PASS] korea-rest-stop-traffic | ${res.join(' | ')}`);
