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
const SPOTS = [['gumi', 36.12778, 128.33098], ['gangneung', 37.76406, 128.89916]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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



// 지방 역 앞 표지,택시 승차장,버스 정류장(public/props/station-fronts.js, ktx-forecourts.js create가 같이 만듦) 검사 (node tests/regional-station-fronts.mjs)
//  1. 구미,강릉 기준점 청크: 역 이름 표지,택시 승차장,버스 정류장 모두 놓임, 표지는 기준점 40 m 안, 승차장,정류장은 90 m 안, 둘 사이 25 m 이상
//  2. 결정적, 글 판 = 표지 2 + 택시 2 + 버스 2(앞뒤), 글 번호 = 역 이름(구미 0, 강릉 1),'택시' 2,'버스' 3
//  3. 상자 바닥 둘레가 건물 밖(표지 받침,울타리,쉼터 기둥,표지 기둥), 승차장,정류장 기둥은 차도(등급 ≤ 5) 0.2 m 밖
//  4. 이웃 청크는 빈 결과(기준점 청크 하나만 계산), ktx-forecourts.js create가 이 층을 기준점 2 km 안에서 만들고(3 km 밖 해제) update,dispose를 잇는다
const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); if (!t) return 0; const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const SF = (await import('../public/props/station-fronts.js')).make(L), st = SF.stationsOf(O);
const res = {};
for (const [id, x, z, TX, TZ] of SPOTS) {
  const S = st.find(s => s.id === id);
  assert.ok(Math.hypot(S.x - x, S.z - z) < 1, `${id}: station point = shot spot`);
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((TX + dx) + ',' + (TZ + dz)); if (c) nb.push(c); }
  const blds = nb.flatMap(n => n.coll.filter(q => !q.bx && !q.tank && !q.ledge).flatMap(q => cc.quads(q))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx: TX, tz: TZ, roads, bAt, rd, H: Hh, st };
  const out = SF.place(ctx), R = SF.placeSteps.last;
  assert.equal(JSON.stringify(SF.place(ctx)), JSON.stringify(out), `${id}: deterministic`);
  assert.ok(R.sign && R.taxi && R.bus, `${id}: sign, taxi rank and bus stop placed ${JSON.stringify(R)}`);
  const d = p => Math.hypot(p.x - x, p.z - z);
  assert.ok(d(R.sign) <= 40 && d(R.taxi) < 90 && d(R.bus) < 90 && Math.hypot(R.taxi.x - R.bus.x, R.taxi.z - R.bus.z) >= 25, `${id}: distances ${JSON.stringify(R)}`);
  for (const it of out.filter(i => i.t === 0 && (i.s[1] === 3.2 || i.s[0] === 6 || i.s[0] === 4.2))) assert.ok(Math.hypot(it.x - R.sign.x, it.z - R.sign.z) >= 3, `${id}: taxi and bus props clear of the name sign`);
  const tx = out.filter(i => i.t === 1).map(i => i.g).sort();
  assert.deepEqual(tx, [S.name, S.name, 2, 2, 3, 3].sort(), `${id}: text boards`);
  for (const it of out.filter(i => i.t === 0)) {
    const c = Math.cos(it.yaw), s = -Math.sin(it.yaw), nx = Math.sin(it.yaw), nz = Math.cos(it.yaw), hx = it.s[0] / 2, hz = it.s[2] / 2;
    if (it.y - Hh(it.x, it.z) > it.s[1] / 2 + 0.6) continue;
    for (const [a, b] of [[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) assert.ok(!inB(it.x + c * a + nx * b, it.z + s * a + nz * b), `${id}: ground box outside buildings ${JSON.stringify(it)} ${a},${b}`);
  }
  for (const it of out.filter(i => i.t === 0 && i.s[1] === 3.2)) assert.ok(!rd(it.x, it.z, 0.2, 5), `${id}: sign pole off the carriageway`);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) assert.equal(SF.place({ ...ctx, tx: TX + a, tz: TZ + b }).length, 0, `${id}: neighbour chunk ${a},${b} empty`);
  const LL = p => [(O.lat - p.z / O.kz).toFixed(5), (O.lon + p.x / O.kx).toFixed(5)].join(',');
  res[id] = { items: out.length, sign: LL(R.sign), taxi: LL(R.taxi), bus: LL(R.bus), dSign: d(R.sign) | 0, dTaxi: d(R.taxi) | 0, dBus: d(R.bus) | 0 };
}
// 5. bldg-a station-halls(V75)가 있으면: 강릉 소품은 역 건물 밖, 앞 변 지붕 띠(앞 변 바깥 6.5 m) 밖
const HJ = 'public/props-ext/station-halls.json';
if (fs.existsSync(HJ)) {
  const hr = JSON.parse(fs.readFileSync(HJ, 'utf8')).s.find(r => /강릉/.test(r[0]));
  if (hr) {
    const P = hr[3], i = hr[4], n = P.length / 2, ax = P[2 * i], az = P[2 * i + 1], bx = P[(2 * i + 2) % P.length], bz = P[(2 * i + 3) % P.length];
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, out = (hr[1] - ax) * -uz + (hr[2] - az) * ux > 0 ? -1 : 1;
    const [, , , TX, TZ] = SPOTS.find(s => s[0] === 'gangneung');
    const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const c = built.get((TX + dx) + ',' + (TZ + dz)); if (c) nb.push(c); }
    const roads = nb.flatMap(q => q.roads), blds = nb.flatMap(q => q.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b)));
    const items = SF.place({ tx: TX, tz: TZ, roads, bAt: sp.gridIndex(blds, q => [q.x0 - 0.4, q.z0 - 0.4, q.x1 + 0.4, q.z1 + 0.4]), rd: sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), H: Hh, st });
    for (const it of items) {
      assert.ok(!sp.pip(it.x, it.z, P), 'gangneung: prop outside the station hall');
      const tt = (it.x - ax) * ux + (it.z - az) * uz, dd = ((it.x - ax) * -uz + (it.z - az) * ux) * out;
      assert.ok(!(tt > -1 && tt < l + 1 && dd > -1 && dd < 6.5), 'gangneung: prop outside the hall canopy band');
    }
    res.hall = 'checked';
  }
}
const srcK = fs.readFileSync('public/props/ktx-forecourts.js', 'utf8');
assert.ok(/import \{ make as makeFronts \} from '\.\/station-fronts\.js'/.test(srcK) && /FM = makeFronts\(L\)/.test(srcK) && /fr = FM\.create\(o\)/.test(srcK) && /d > NEAR_OFF\) \{ fr\.dispose\(\); fr = null; \}/.test(srcK) && /fr\?\.update\(t, p\)/.test(srcK) && /fr\?\.dispose\(\)/.test(srcK), 'ktx-forecourts create hosts the station fronts layer');
console.log('[PASS] regional-station-fronts', JSON.stringify(res));
process.exit(0);
