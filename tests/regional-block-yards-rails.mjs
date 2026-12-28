// [BLDG-D 85r] block-yards 마당,칸 줄이 땅 위 철로 위에 놓이던 것 검사 (node tests/regional-block-yards-rails.mjs)
//   gpu-a shots-1214-u 익산 ik0,ik1: 선로 침목 판 위 주차 칸,차. placeSteps rails(x0, z0, x1, z1) = 땅 위 선로 마디 [[ax, az, bx, bz]] (런타임 scene.userData.railNear.segs)
//  1. 선로 마디: public/korea/rw_*.json(16 km 타일, 점마다 상태 s & 3; 다리 1 끝이 있는 마디는 뺌), 익산 3×3 청크에 마디 있음
//  2. rails 없이: 칸 일부가 선로 3.4 m 안(고칠 것의 증거). rails 넣으면 0, 칸은 남음, 결정적
//  3. rails = () => []는 rails 없는 것과 같은 배치(다른 도시 영향 없음)
//  4. 런타임 create: railNear version 0 동안 질의 없음(기다림), 채운 뒤 #yards 칸이 선로 3.4 m 밖
import { regionalRoadQueries } from './lib/regional-road-queries.mjs';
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
// 2,3
const out = {};
for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) {
  const tx = TX + dx, tz = TZ + dz, nb = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = built.get((tx + a) + ',' + (tz + b)); if (q) nb.push(q); }
  const c = built.get(tx + ',' + tz), blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const ctx = { tx, tz, coll: c.coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, bare: true };
  const a0 = BY.place(ctx), R0 = { ...BY.placeSteps.last };
  const a1 = BY.place({ ...ctx, rails }), R1 = { ...BY.placeSteps.last };
  assert.equal(JSON.stringify(BY.place({ ...ctx, rails })), JSON.stringify(a1), 'deterministic');
  assert.equal(JSON.stringify(BY.place({ ...ctx, rails: () => [] })), JSON.stringify(a0), 'empty rails = no rails');
  const k = tx + ',' + tz;
  out[k] = { stalls0: R0.stalls.length, onTrack0: R0.stalls.filter(s => near(s, 3.4)).length, stalls1: R1.stalls.length, onTrack1: R1.stalls.filter(s => near(s, 3.4)).length };
  assert.equal(out[k].onTrack1, 0, `${k}: stalls within 3.4 m of a ground track`);
  // 마당 바닥 판(칸 줄 밑): yard 기록 판 가운데도 선로 4 m 밖
  for (const y of R1.yards) if (y.x !== undefined) assert.ok(!near(y, 1), `${k}: yard centre on a track`);
}
// 4. 런타임: scene.userData.railNear가 version 0(안 채움)으로 있다가 60프레임 뒤 채워짐 -> 계산이 기다렸다가 rails로 배치, 교통에 넘기는 #yards 칸도 선로 밖
{
  const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), addTrees: () => () => {} };
  const scene = new THREE.Scene();
  let ver = 0, asked = 0;
  scene.userData.railNear = { get version() { return ver; }, segs: (a, b, c, d) => { asked++; return rails(a, b, c, d); } };
  const layer = BY.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: () => 0, coverAt: cover, manifest: { origin: O, chunks: {} }, blockYardsEx: EX, blockYardsParks: PARKS });
  const p = { x: X, y: 0, z: Z };
  for (let f = 0; f < 6000 && (f < 70 || layer.busy); f++) { if (f === 60) { assert.equal(asked, 0, 'no rail query before version > 0'); ver = 1; } layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const st = [...(scene.userData.aptStalls || new Map())].filter(([k]) => k.endsWith('#yards')).flatMap(([, v]) => v);
  assert.ok(asked > 0 && st.length >= 200 && !st.some(s => near(s, 3.4)), `runtime stalls ${st.length}, rail queries ${asked}`);
  out.runtime = { stalls: st.length, queries: asked };
  layer.dispose();
}
const T = Object.entries(out).filter(([k]) => k !== 'runtime').map(([, r]) => r).reduce((s, r) => ({ s0: s.s0 + r.stalls0, o0: s.o0 + r.onTrack0, s1: s.s1 + r.stalls1 }), { s0: 0, o0: 0, s1: 0 });
assert.ok(T.o0 > 100 && T.s1 > T.s0 * 0.5, `before ${T.o0}/${T.s0} on tracks, after ${T.s1} stalls`);
console.log('[PASS] regional-block-yards-rails', JSON.stringify({ segs: SEG.length, ...T, runtime: out.runtime }));
process.exit(0);
