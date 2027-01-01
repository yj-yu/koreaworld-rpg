// [BLDG-D 90] 울산 태화강 국가정원 대숲,대숲 길,꽃밭 검사 (node tests/regional-taehwa-gardens.mjs)
//   gpu-a shots-1215-h th0 ~ th4(35.5480,129.2980): 십리대숲,꽃밭,정원 길이 없고 잔디 벌판뿐 -> public/props/gardens.js(small-parks create가 품음)
//  1. 자료: ulsan-sites-data.js TAEHWA(대숲 = way 1414018513, 대숲 길 = way 288568653), 꽃밭 ≥ 100, 꽃밭은 공원 안,숲 밖,잔디밭 원 밖,길에서 1.5 m 넘게,
//     garden-walks.json sites.taehwa(w = 공원 길 kind 0, f = 대숲 kind 1 + 꽃밭 kind 2)가 TAEHWA와 같음(bldg-b 사람 길,차 없는 길이 읽음)
//  2. 3 × 3 청크(이웃 5 × 5를 지어 모두 이웃 9개, 충돌 건물,지형 덮개): 결정적, 대나무 무더기 ≥ 300(대숲 고리 안), 자갈 ≥ 100, 꽃밭 ≥ 20,
//     항목은 자기 청크 안, 차도,건물,물 밖, 대나무는 대숲 길에서 2.2 m 넘게, 잔디밭 원 안 대나무,꽃밭 0
//  3. small-parks create가 정원 층을 가운데 2 km 안에서 만들고 update,dispose를 잇는다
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
const SPOTS = [['th', 35.5480, 129.2980]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
  for (const [, TX, TZ] of SITES) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const k = (TX + dx) + ',' + (TZ + dz); assert.ok(!manifest.chunks[k]); if (!raws.has(k)) raws.set(k, { tx: TX + dx, tz: TZ + dz, buf: (await kr.buildChunk(TX + dx, TZ + dz)).raw }); }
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
for (const [, , , TX, TZ] of SPOTS) for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) if (!TT.has(a + ',' + b)) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false), 1));
globalThis.fetch = f1;
const cover = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; };
const GD = await import('../public/props/gardens.js'), { TAEHWA: T } = await import('../public/props/ulsan-sites-data.js'), G = GD.make(L);
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const lineD = (x, z, Q) => { let m = Infinity; for (let i = 0; i + 3 < Q.length; i += 2) m = Math.min(m, segD(x, z, Q[i], Q[i + 1], Q[i + 2], Q[i + 3])); return m; };
const [LX, LZ, LR] = T.lawn, inLawn = (x, z) => Math.hypot(x - LX, z - LZ) < LR;
// 1
assert.ok(T.bamboo.length >= 40 && T.walk.length >= 4 && T.beds.length >= 100, `TAEHWA bamboo ${T.bamboo.length >> 1} walk ${T.walk.length >> 1} beds ${T.beds.length}`);
for (const [x, z] of T.beds) {
  assert.ok(T.park.some(P => sp.pip(x, z, P)) && !sp.pip(x, z, T.bamboo) && !inLawn(x, z), 'bed in park, out of the grove and the lawn');
  assert.ok(T.paths.every(Q => lineD(x, z, Q) > 1.5), 'bed centre off the paths');
}
const GW = JSON.parse(fs.readFileSync('public/props/garden-walks.json', 'utf8')).sites.taehwa;
assert.equal(GW.w.length, T.paths.length); assert.ok(GW.w.every((r, i) => r[0] === 0 && r.length === T.paths[i].length + 1 && r.slice(1).every((v, j) => v === T.paths[i][j])), 'walk rows = TAEHWA paths');
assert.equal(GW.f.filter(r => r[0] === 1).length, 1); assert.equal(GW.f.filter(r => r[0] === 2).length, T.beds.length);
assert.ok(GW.f.filter(r => r[0] === 1)[0].slice(1).every((v, j) => v === T.bamboo[j]), 'bamboo footprint = TAEHWA bamboo');
// 2
const res = { clumps: 0, gravel: 0, beds: 0, bedSkip: 0 }, items = [];
const [, X0, Z0, TX0, TZ0] = SPOTS[0];
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
  const tx = TX0 + a, tz = TZ0 + b, nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((tx + dx) + ',' + (tz + dz)); if (c) nb.push(c); }
  if (nb.length < 9) continue;
  const blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx, tz, bAt, rd, H: () => 0, cover };
  const out = G.place(ctx), R = G.placeSteps.last;
  assert.equal(JSON.stringify(G.place(ctx)), JSON.stringify(out), 'deterministic');
  for (const k in res) res[k] += R[k];
  for (const it of out) {
    assert.ok(Math.floor(it.x / 500) === tx && Math.floor(it.z / 500) === tz, 'item in its own chunk');
    assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0, 5), 'item off buildings and car roads');
    if (it.t === 1) { assert.ok(sp.pip(it.x, it.z, T.bamboo) && lineD(it.x, it.z, T.walk) >= GD.WALK_CLR && cover(it.x, it.z) !== 8 && !inLawn(it.x, it.z), 'bamboo in the grove, off the walk, the water and the lawn'); assert.ok(it.s[1] >= 7 && it.s[1] <= 11); }
    if (it.t === 0 && it.s[1] === 0.3) assert.ok(cover(it.x, it.z) !== 8 && !inLawn(it.x, it.z), 'bed off water and the lawn');
  }
  items.push(...out);
}
assert.ok(res.clumps >= 300 && res.gravel >= 100 && res.beds >= 20, `gardens ${JSON.stringify(res)}`);
// 3
const srcP = fs.readFileSync('public/props/small-parks.js', 'utf8');
assert.ok(/import \{ make as makeGardens, NEAR_ON as GD_ON, NEAR_OFF as GD_OFF \} from '\.\/gardens\.js';/.test(srcP) && /gdz = GDZ\.create\(o\)/.test(srcP) && /gdz\?\.update\(t, p\)/.test(srcP) && /gdz\?\.dispose\(\)/.test(srcP), 'small-parks hosts the gardens layer');
console.log('[PASS] regional-taehwa-gardens', JSON.stringify({ ...res, beds0: T.beds.length, items: items.length }));
process.exit(0);
