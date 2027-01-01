// [BLDG-D 86] 익산역 동쪽 앞 광장 검사 (node tests/regional-station-plazas-iksan.mjs)
//   gpu-a shots-1214-u 익산 ik3,ik4: 역 앞이 block-yards 노면 주차 칸. public/props/station-plazas.js STATIONS 'iksan'(ex 75, los), 땅 위 선로 칸 없음(rails)
//  1. STATIONS: 익산 줄 하나(ex, los), 다른 줄엔 ex,los 없음. block-yards plazaEx = 익산 원 하나
//  2. 광장: 포장 칸 60+, 화분,가로등 있음, 결정적. 칸이 선로 3.4 m 밖, 역 건물,앞마당 띠(hallsMask) 밖, 기준점에서 곧은 선이 역 건물,띠를 안 지남
//  3. 광장 기준점을 지나는 가짜 선로 마디(rails에 더함): 그 3.4 m 안 칸 없음, 칸 수 줄어듦
//  4. block-yards(exOf + plazaEx + rails): 익산 ex 원 안 칸 0, 광장 점 소품 묶음 1.5 m 안 block-yards 칸 0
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
const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const SPOTS = [['ik0', 35.9400, 126.9460]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))))];
const MK = (await import('../public/props/apt-lots.js')).make(L).circlesOf({ manifest });


const SPDATA = (await import('../public/props/small-parks-data.js')).SMALL_PARKS, PARKS = BY.parksOf(SPDATA);

// 1
const RW = JSON.parse(fs.readFileSync('public/data/railways.json', 'utf8')).k, SEG = [];
const [, X, Z, TX, TZ] = SPOTS[0];
for (let i = 0; i < RW.length; i += 2) {
  const gx = RW[i], gz = RW[i + 1];
  if (Math.abs((gx + 0.5) * 16000 - X) > 10000 || Math.abs((gz + 0.5) * 16000 - Z) > 10000) continue;
  const f = `public/korea/rw_${gx}_${gz}.json`;
  if (!fs.existsSync(f)) continue;
  for (const [, a] of JSON.parse(fs.readFileSync(f, 'utf8')).t || []) {
    let x = 0, z = 0, s = 0, p = null;
    for (let k = 0; k < a.length; k += 3) { x += a[k]; z += a[k + 1]; s += a[k + 2]; const q = [x / 10, z / 10, s & 3]; if (p && p[2] !== 1 && q[2] !== 1 && Math.hypot(q[0] - X, q[1] - Z) < 2500) SEG.push([p[0], p[1], q[0], q[1]]); p = q; }
  }
}
const rails = (x0, z0, x1, z1) => SEG.filter(([ax, az, bx, bz]) => Math.max(ax, bx) >= x0 && Math.min(ax, bx) <= x1 && Math.max(az, bz) >= z0 && Math.min(az, bz) <= z1);
const segD = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const near = (s, R) => SEG.some(g => segD(s.x, s.z, g) < R);
assert.ok(rails(TX * 500 - 40, TZ * 500 - 40, TX * 500 + 540, TZ * 500 + 540).length > 20, `track segments ${SEG.length}`);

// 1
const SP = await import('../public/props/station-plazas.js'), SPM = SP.make(L);
const ik = SP.STATIONS.filter(s => s.ex || s.los);
assert.ok(ik.length === 1 && ik[0].id === 'iksan' && ik[0].ex === 75 && ik[0].los, 'only the Iksan row has ex and los');
const PEX = BY.plazaEx(O);
assert.equal(PEX.length, 1);
const ST = SPM.stationsOf(O), sI = ST.find(s => s.id === 'iksan');
assert.ok(Math.abs(PEX[0][0] - sI.x) < 1e-6 && Math.abs(PEX[0][1] - sI.z) < 1e-6 && PEX[0][2] === 75, 'plazaEx circle');
const HALLS = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8')).s, inHall = SPM.hallsMask(HALLS);
assert.ok(HALLS.some(r => r[0] === '익산'), 'Iksan hall row (bldg-a V80)');
const EXH = BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json', 'public/props-ext/station-halls.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8')))).concat(PEX);
// 2,3,4
const tot = { paved: 0, planters: 0, lamps: 0 }, cells = [], groups = new Map(), stalls = [];
let fakeN = 0;
const FAKE = [sI.x - 100, sI.z - 100, sI.x + 100, sI.z + 100];
for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
  const tx = TX + dx, tz = TZ + dz, nb = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = built.get((tx + a) + ',' + (tz + b)); if (q) nb.push(q); }
  const c = built.get(tx + ',' + tz), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const pc = { tx, tz, bAt, rd, H: () => 0, cover, st: ST, halls: HALLS };
  const items = SPM.place({ ...pc, rails });
  const rec = { ...SPM.placeSteps.last };
  assert.equal(JSON.stringify(SPM.place({ ...pc, rails })), JSON.stringify(items), 'deterministic');
  for (const k in tot) tot[k] += rec[k] || 0;
  for (const it of items) {
    if (it.g) { if (!groups.has(it.g)) groups.set(it.g, []); groups.get(it.g).push(it); continue; }
    if (it.s[1] > 0.31) continue;
    const L0 = Math.abs(it.s[0]);
    for (let u = -L0 / 2 + 2; u <= L0 / 2 - 2 + 1e-6; u += 4) cells.push([it.x + u, it.z]);
  }
  for (const it of SPM.place({ ...pc, rails: (a, b, c2, d) => [...rails(a, b, c2, d), FAKE] })) if (!it.g && it.s[1] <= 0.31) { const L0 = Math.abs(it.s[0]); for (let u = -L0 / 2 + 2; u <= L0 / 2 - 2 + 1e-6; u += 4) { fakeN++; assert.ok(segD(it.x + u, it.z, FAKE) >= 3.4, 'cell on the fake track'); } }
  BY.place({ tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EXH, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true, rails });
  stalls.push(...BY.placeSteps.last.stalls);
}
assert.ok(tot.paved >= 60 && tot.planters >= 2 && tot.lamps >= 3, `plaza ${JSON.stringify(tot)}`);
for (const [x, z] of cells) {
  assert.ok(!SEG.some(g => segD(x, z, g) < 3.4), `cell on a track ${x},${z}`);
  assert.ok(![[0, 0], [-2, -2], [2, -2], [-2, 2], [2, 2]].some(([a, b]) => inHall(x + a, z + b)), `cell in the hall or forecourt band ${x},${z}`);
  const d = Math.hypot(x - sI.x, z - sI.z), n = Math.floor(d / 2);
  for (let q = 1; q < n; q++) assert.ok(!inHall(sI.x + (x - sI.x) * q / n, sI.z + (z - sI.z) * q / n), `cell behind the hall ${x},${z}`);
}
assert.ok(fakeN > 0 && fakeN < cells.length, `fake track cuts the plaza ${cells.length} -> ${fakeN}`);
assert.ok(!stalls.some(s => Math.hypot(s.x - sI.x, s.z - sI.z) < 75), 'no block-yards stall inside the Iksan circle');
for (const [g, its] of groups) assert.ok(!stalls.some(s => its.some(it => Math.hypot(s.x - it.x, s.z - it.z) < 1.5)), `plaza group ${g} clear of stalls`);
console.log('[PASS] regional-station-plazas-iksan', JSON.stringify({ ...tot, cells: cells.length, groups: groups.size, withFakeTrack: fakeN, stalls: stalls.length }));
process.exit(0);
