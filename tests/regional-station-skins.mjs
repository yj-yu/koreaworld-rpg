// [BLDG-D] gpu-a shots-1214-t 신경주 gj0,gj1(역 자리에 200 m 넘는 붉은 벽돌 6층 일반 건물, 1층 간판 띠), 울산 us0(철로 따라 긴 회색 3층 일반 건물),
//   gj3,us1,us3(넓은 빈 포장판에 전봇대뿐), us4(나무 벌판 밤 가로등 0) 검사 (node tests/regional-station-skins.mjs)
//   public/props/station-skins.js(bldg-a station-halls.json cov ≥ 0.5 역의 청크 건물 껍질), public/props/station-plazas.js 신경주,울산 광장. 둘 다 small-parks.js create가 만듦
//  1. hallsOf: 전용 모델이 있는 신경주, 울산은 빠짐. 랜드마크 열이 없는 예전 자료에서는 두 역의 외벽을 검사
//  2. 껍질: 이 청크들에서 입힌 건물 = 신경주,울산 청크 건물 둘(각 그 역 가운데를 품음), 벽 판 = 그 건물 변마다 하나(변 바깥 OUT, 건물 밖, 지반 − 0.2 ~ top, 벽에서 0.01 ~ 0.09 m),
//     유리 띠는 벽에서 0.09 ~ 0.1 m(bldg-a 소품 0.1 m 이상과 안 겹침), 꼭대기 − 0.8 아래, 결정적
//  3. 광장: gj3,us1,us3 40 m 안 판 10+, 60 m 안 등 1+, us4(숲) 80 m 안 잔디 길과 등, 칸 판이 역 건물,앞마당 밖(실제 자료)
//  4. 런타임: small-parks create(역 자료 fetch 흉내)가 신경주에서 껍질,광장 층을 만들고, 껍질 유리 낮 발광 0, 밤 > 1, 10 km 밖이면 둘 다 해제, dispose 뒤 장면 = 웅덩이 원본만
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
const SPOTS = [['gj0', 35.7980, 129.1390], ['gj3', 35.7985, 129.1402], ['us1', 35.5518, 129.1372], ['us3', 35.5515, 129.1392], ['us4', 35.5505, 129.1368]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
const SITES = SPOTS.map(([id, , , tx, tz]) => [id, tx, tz]);
const ROWS = JSON.parse(fs.readFileSync('public/props-ext/station-halls.json', 'utf8')).s;
const cheongju = ROWS.find(r => r[0] === '청주');
const cjx = Math.floor(cheongju[1] / CHUNK_SIZE), cjz = Math.floor(cheongju[2] / CHUNK_SIZE);
const origFetch = globalThis.fetch;
globalThis.fetch = async url => { const s = String(url);
  if (s.endsWith('korea-overview.bin')) { const b = fs.readFileSync('public/data/korea-overview.bin'); return { ok: true, arrayBuffer: async () => ab(b) }; }
  if (s.endsWith('korea-atlas.json')) return { ok: true, json: async () => JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8')) };
  const i = s.indexOf('korea/'); if (i >= 0) { const fp = path.join('public', s.slice(i)); if (!fs.existsSync(fp)) return { ok: false, status: 404 }; const b = fs.readFileSync(fp); return { ok: true, status: 200, arrayBuffer: async () => ab(b) }; }
  return new Response(null, { status: 404 }); };
const raws = new Map();
try {
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() }); await kr.readyP;
  raws.set(cjx + ',' + cjz, { tx: cjx, tz: cjz, buf: (await kr.buildChunk(cjx, cjz)).raw });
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
const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const SKM = await import('../public/props/station-skins.js'), SK = SKM.make(L), SPM = await import('../public/props/station-plazas.js'), SP = SPM.make(L), stn = SP.stationsOf(O);
// 1
const current = SK.hallsOf(ROWS), names = current.map(h => h.name);
assert.ok(names.includes('평택') && names.includes('청주') && !names.includes('천안아산') && !names.some(n => SKM.SKIP.includes(n)), `skin halls ${names}`);
for (const name of ['신경주', '울산']) {
  assert.ok(ROWS.find(r => r[0] === name)?.[14], name + ' has a dedicated landmark');
  assert.ok(!names.includes(name), name + ' should not receive a duplicate facade');
}
assert.ok(ROWS.filter(r => r[14]).every(r => !names.includes(r[0])) && SK.hallsOf([['x', 0, 0, [0, 0, 10, 0, 10, 10], 0, 9, 1, 0, 1, [], 0, [], 1, 0, 'some-landmark']]).length === 0 && SK.hallsOf(undefined).length === 0, 'landmark rows skipped');
// 2
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
// Exercise the original geometry and night lighting with the supported V75 row format.
const legacy = ROWS.map(r => r.slice(0, 14)), halls = SK.hallsOf(legacy);
const skinned = [], tot = { edges: 0, bands: 0 };
for (const c of built.values()) {
  const live = SK.place({ coll: c.coll, H: () => 0, halls: current });
  if (c.tx === cjx && c.tz === cjz) {
    assert.ok(SK.placeSteps.last.halls.includes('청주') && live.some(it => it.t === 0) && live.some(it => it.t === 1), 'Cheongju gets walls and glass on the actual chunk');
    continue;
  }
  assert.deepEqual(live, [], 'no overlay on the dedicated station models');
  // 이 시험의 워커는 평평한 가짜 고도 격자로 지어 충돌 건물 top이 지반 0 기준(런타임은 절대 높이, H = heightAt): 껍질은 H = 0으로 잼
  const ctx = { coll: c.coll, H: () => 0, halls }, out = SK.place(ctx), rec = { ...SK.placeSteps.last };
  assert.deepEqual(SK.place(ctx), out, 'deterministic');
  tot.edges += rec.edges; tot.bands += rec.bands; skinned.push(...rec.halls);
  const bs = c.coll.filter(b => sp.isBldg(b) && b.pts && !b.bx && !b.tank && !b.ledge && !b.in && halls.some(h => sp.pip(h.x, h.z, b.pts)));
  for (const it of out) {
    const own = bs.find(b => { const P = b.pts, n = P.length >> 1; for (let i = 0; i < n; i++) { const d = segD(it.x, it.z, P[i * 2], P[i * 2 + 1], P[((i + 1) % n) * 2], P[((i + 1) % n) * 2 + 1]); if (d < 0.2) return true; } return false; });
    assert.ok(own && !sp.pip(it.x, it.z, own.pts), 'skin item in front of its station building');
    const P = own.pts, n = P.length >> 1; let d = Infinity; for (let i = 0; i < n; i++) d = Math.min(d, segD(it.x, it.z, P[i * 2], P[i * 2 + 1], P[((i + 1) % n) * 2], P[((i + 1) % n) * 2 + 1]));
    if (it.t === 0) {
      assert.ok(Math.abs(d - SKM.OUT) < 0.02 && d - it.s[2] / 2 >= 0.005 && d + it.s[2] / 2 <= 0.091 && Math.abs(it.y + it.s[1] / 2 - own.top) < 1e-6, `wall panel ${d.toFixed(3)}`);
    } else {
      assert.ok(d - it.s[2] / 2 >= 0.089 && d + it.s[2] / 2 <= 0.101 && it.y + it.s[1] / 2 <= own.top - 0.8 + 1e-6, `glass band ${d.toFixed(3)} behind bldg-a's 0.1 m`);
    }
  }
  assert.ok(out.filter(it => it.t === 0).length <= bs.reduce((a, b) => a + (b.pts.length >> 1), 0), 'one panel per edge at most');
}
assert.deepEqual([...new Set(skinned)].sort(), ['신경주', '울산'].sort(), `skinned ${skinned}`);
assert.ok(tot.edges >= 10 && tot.bands >= 40, `skin ${JSON.stringify(tot)}`);
// 3
const res = {}, mask = SP.hallsMask(ROWS);
for (const [id, x, z, TX, TZ] of SPOTS) {
  if (id === 'gj0') continue;
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const out = SP.place({ tx: TX, tz: TZ, bAt, rd, H: Hh, cover, st: stn, halls: ROWS }), rec = SP.placeSteps.last;
  const nr = r => out.filter(it => Math.hypot(it.x - x, it.z - z) < r), slabs = out.filter(it => !it.g && it.s[1] === 0.3);
  if (id === 'us4') assert.ok(rec.walks >= 20 && nr(80).filter(it => it.lh).length >= 1, `us4: lit walks through the wood ${rec.walks}`);
  else assert.ok(nr(40).filter(it => !it.g && it.s[1] === 0.3).length >= 10 && nr(60).filter(it => it.lh).length >= 1, `${id}: plaza near the spot`);
  const cells = slabs.flatMap(it => { const n = Math.round((it.s[0] - 0.02) / 4); return Array.from({ length: n }, (_, k) => [it.x - it.s[0] / 2 + 0.01 + 2 + 4 * k, it.z]); });
  assert.ok(cells.every(([cx, cz]) => !mask(cx, cz)), `${id}: no slab cell in a station hall or forecourt`);
  res[id] = { items: out.length, lamps: rec.lamps, walks: rec.walks };
}
// 4
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), korea: { buildChunk: async () => ({ signs: [] }) } };
const scene = new THREE.Scene(), pm = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: 0 } } }), src = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm);
src.name = 'streetlight-pools'; scene.add(src);
const f0 = globalThis.fetch;
globalThis.fetch = async url => String(url).endsWith('station-halls.json') ? { ok: true, json: async () => ({ s: legacy }) } : f0(url);
const SPK = (await import('../public/props/small-parks.js')).make(L);
// heightAt = 0: 이 시험 워커 충돌 건물 top이 지반 0 기준(위 2와 같음)
const layer = SPK.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: () => 0, coverAt: cover, manifest: { origin: O, chunks: {} } }, []);
const [, X, Z] = SPOTS[0], p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 30 || layer.busy || !layer.stationSkins); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const sm = scene.getObjectByName('station-skins'), sg = scene.getObjectByName('station-skin-glass');
assert.ok(layer.stationSkins && layer.stationPlazas && sm && sg && sm.count >= 5 && sg.count >= 20 && sg.material.emissiveIntensity === 0, `runtime skins ${sm?.count} glass ${sg?.count}`);
pm.uniforms.uGlow.value = 1; layer.update(1 / 60, p);
assert.ok(sg.visible && sg.material.emissiveIntensity > 1, 'station glass glows at night');
layer.update(1 / 60, { x: X + 10000, y: 0, z: Z });
assert.ok(!layer.stationSkins && !layer.stationPlazas && !scene.getObjectByName('station-skins'), 'released far away');
layer.dispose();
globalThis.fetch = f0;
assert.deepEqual(scene.children, [src], 'dispose');
console.log('[PASS] regional-station-skins', JSON.stringify({ skinned: [...new Set(skinned)], ...tot, runtime: { skins: sm.count, glass: sg.count }, plazas: res }));
process.exit(0);
