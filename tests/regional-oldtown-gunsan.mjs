// [BLDG-D] gpu-a shots-1214-u 군산 gs0,gs2,gs4: 원도심 느낌 없음(3 ~ 4층 회색,유리 일반 건물 + 서울 일반형 간판 띠) 검사 (node tests/regional-oldtown-gunsan.mjs)
//   public/props/old-town.js OLD_TOWNS_MORE 군산 구역(근대 벽돌,회반죽 입면 껍질, 15.5 m,4층까지), public/props/town-fronts.js 런타임은 원도심 구역 안 항목을 뺌
//  1. 구역: OLD_TOWNS는 목포 그대로, zonesOf = 목포 + 군산(hmax 15.5, nmax 4), 촬영 자리 gs0 ~ gs4가 군산 구역 안
//  2. 군산 3×3 청크: 결정적, 껍질 건물 60+, 벽돌,회반죽 둘 다, 창 > 건물, 12.5 ~ 15.5 m 건물도 껍질(구역 높이 한계), 촬영 자리마다 60 m 안 껍질 건물 2+
//  3. town-fronts 런타임(create): 구역 안 항목 없음, 구역을 2 km 옮기면 항목 수 그대로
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
const SPOTS = [['gunsan', 35.9868, 126.7105]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const ROOT = process.cwd(), f2 = globalThis.fetch, [, X, Z, TX, TZ] = SPOTS[0];
globalThis.fetch = async url => { const s = String(url); if (!/^https?:/.test(s)) { const fp = path.join(ROOT, 'public', s.replace(/^\.?\//, '')); if (fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } } return { ok: false, status: 404 }; };
const krT = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await krT.readyP;
const TT = new Map();
for (let a = Math.floor((TX * 500 - 560) / 1000); a <= Math.floor((TX * 500 + 1060) / 1000); a++) for (let b = Math.floor((TZ * 500 - 560) / 1000); b <= Math.floor((TZ * 500 + 1060) / 1000); b++) TT.set(a + ',' + b, decodeTerrainTile(await krT.buildTerrain(a, b, undefined, false)));
globalThis.fetch = f2;
const H = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const OT = await import('../public/props/old-town.js'), M = OT.make(L), zones = M.zonesOf(O);
// 하네스 충돌체 top은 평지 0 기준(가짜 평지 격자 워커): 껍질 지반도 0
const H0 = () => 0;
// 1
assert.deepEqual(OT.OLD_TOWNS.map(t => t.id), ['mokpo']);
const gz = zones.find(q => q.id === 'gunsan');
assert.ok(zones[0].id === 'mokpo' && gz && gz.hmax === 15.5 && gz.nmax === 4, 'zones');
const SHOTS = [[35.9870, 126.7110], [35.9878, 126.7102], [35.9863, 126.7118], [35.9875, 126.7122], [35.9865, 126.7098]].map(([la, lo]) => toXZ(la, lo));
for (const [x, z] of SHOTS) assert.ok(sp.pip(x, z, gz.P), 'shot spot inside the Gunsan quarter');
// 2
const tot = { buildings: 0, brick: 0, plaster: 0, roofs: 0, windows: 0 }, centres = [];
let tall = 0;
for (const c of built.values()) {
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, H: H0, zones }, items = M.place(ctx), rec = { ...M.placeSteps.last };
  assert.deepEqual(M.place(ctx), items, 'deterministic');
  for (const k in tot) tot[k] += rec[k];
  // 껍질 벽 판(두께 0.1) 위 = 건물 top: 그 건물 높이(top − 벽 판 밑 − 0.2)
  for (const it of items) if (it.s[2] === 0.1) { const h = it.s[1] - 0.2; if (h > 12.5 + 1e-6) tall++; assert.ok(h <= 15.5 + 1e-6, `skin height ${h}`); centres.push([it.x, it.z]); }
}
assert.ok(tot.buildings >= 60 && tot.brick > 0 && tot.plaster > 0 && tot.windows > tot.buildings && tall > 0, `gunsan ${JSON.stringify(tot)} tall panels ${tall}`);
for (const [x, z] of SHOTS) assert.ok(centres.filter(([a, b]) => Math.hypot(a - x, b - z) < 60).length >= 4, 'skinned walls at each shot spot');
// 3
const TF = (await import('../public/props/town-fronts.js')).make(L);
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), korea: { buildChunk: async () => ({ signs: [] }) } };
// 글자 아틀라스 캔버스 흉내(tests/regional-town-fronts.mjs와 같은 꼴)
const ctx2 = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ data: new Uint8ClampedArray(4), width: 1 }), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => ctx2, width: 0, height: 0, style: {} }) };
const run3 = async origin => {
  const scene = new THREE.Scene(), layer = TF.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: H0, manifest: { origin, chunks: {} } });
  const p = { x: X, y: 0, z: Z };
  for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const items = layer.items.slice(); layer.dispose(); return items;
};
// 구역을 동쪽 ~2 km로 옮긴 원점(같은 kx,kz): 구역 밖이면 항목이 그대로
const all = await run3(undefined), cut = await run3(O), away = await run3({ ...O, lon: O.lon - 2000 / O.kx });
delete globalThis.document;
const inZ = it => sp.pip(it.x, it.z, gz.P);
assert.ok(all.some(inZ) && !cut.some(inZ) && cut.length === all.filter(it => !inZ(it)).length && away.length === all.length, `town-fronts in the quarter ${all.filter(inZ).length} -> ${cut.filter(inZ).length}, outside ${cut.length}, zone moved ${away.length}/${all.length}`);
console.log('[PASS] regional-oldtown-gunsan', JSON.stringify({ ...tot, tall, tf: { before: all.filter(inZ).length, after: cut.length, away: away.length } }));
process.exit(0);
