// [BLDG-D] gpu-a shots-1214-s 천안아산 ca0 ~ ca4(고가 철로 둘레 맨 포장 판, 빈 판 위 붉은 벽돌 건물 한 채, 길 없는 잔디 벌판), 평택 pt0 180(역 앞 광장이 잔디 마당)
//   public/props/station-plazas.js(small-parks.js create가 역 둘레에서 만듦) 검사 (node tests/regional-station-plazas.mjs)
//  1. 촬영 자리마다 40 m 안 포장 판 10+, 60 m 안 가로등 1+, 천안아산 ca4(잔디 벌판) 80 m 안 잔디 길 또는 포장, ca3 붉은 벽돌 건물(42 m², 10.5 m) 10 m 안 포장
//  2. 모든 항목: 결정적, 판 가운데,네 귀가 건물 밖, 판 가운데가 길(다리 아님) 밖, 덮개 USE, 등 머리 수 = lamps, 판 윗면 ≥ 지반,
//     block-yards(런타임 옵션) 항목 1.5 m 안 묶음을 숨긴(hideNear) 뒤 남은 점 소품이 그 항목과 1 m 밖, 등 60 %+ 남음
//  2b. 역 건물,앞마당(bldg-a station-halls.json 줄): 가짜 건물을 두면 그 다각형,앞 변 앞마당 띠 안 칸 판,등이 없음
//  3. 런타임: small-parks create가 역 2 km 안에서 station-plazas 층을 만들고, 나무 addTrees, 낮엔 등 머리 숨김, 밤(uGlow 1)엔 보이고 개수 = 놓인 등,
//     block-yards 메시 인스턴스를 등 자리에 두면 그 등 묶음 숨김(0 크기, 밤 머리 하나 줄어듦), 빼면 다시 보임, 3 km 밖이면 해제, dispose 뒤 장면 = 웅덩이 원본만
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
const SPOTS = [['ca0', 36.7940, 127.1040], ['ca2', 36.7933, 127.1048], ['ca3', 36.7945, 127.1052], ['ca4', 36.7935, 127.1028], ['pt-plaza', 36.99046, 127.08449]].map(([id, la, lo]) => { const [x, z] = toXZ(la, lo); return [id, x, z, Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)]; });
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
const Hh = (x, z) => { const t = TT.get(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)); const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => t.heights[b * t.n + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const SPM = await import('../public/props/station-plazas.js'), SP = SPM.make(L), stn = SP.stationsOf(O);
const BY = (await import('../public/props/block-yards.js')).make(L);
const EX = [...BY.exOf(['public/props-ext/ktx-stations.json', 'public/data/lot-gates.json', 'public/props/rest-areas.json'].map(f => JSON.parse(fs.readFileSync(f, 'utf8'))))];
const MK = (await import('../public/props/apt-lots.js')).make(L).circlesOf({ manifest });
const PARKS = BY.parksOf((await import('../public/props/small-parks-data.js')).SMALL_PARKS);
// 1, 2
const res = {}, done = new Set();
for (const [id, x, z, TX, TZ] of SPOTS) {
  const nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const inB = (px, pz) => bAt(px, pz).some(o => sp.isBldg(o) && sp.pip(px, pz, o.pts));
  const ctx = { tx: TX, tz: TZ, bAt, rd, H: Hh, cover, st: stn }, out = SP.place(ctx), rec = { ...SP.placeSteps.last };
  assert.deepEqual(SP.place(ctx), out, `${id}: deterministic`);
  const slabs = out.filter(it => it.s && it.s[1] === 0.3), lamps = out.filter(it => it.lh), near = (a, r) => a.filter(it => Math.hypot(it.x - x, it.z - z) < r);
  assert.ok(near(slabs, 40).length >= 10 && near(lamps, 60).length >= 1, `${id}: paving ${near(slabs, 40).length}, lamps ${near(lamps, 60).length}`);
  assert.equal(lamps.length, rec.lamps, `${id}: one head per lamp`);
  if (id === 'ca4') assert.ok(near(slabs, 80).length >= 20, 'ca4: walks or paving over the empty field');
  if (id === 'ca3') {
    const lone = nb.flatMap(n => n.coll).find(b => sp.isBldg(b) && b.pts && Math.abs(b.top - 10.5) < 0.01 && Math.hypot((b.x0 + b.x1) / 2 - x, (b.z0 + b.z1) / 2 - z) < 40);
    assert.ok(lone && slabs.some(it => Math.hypot(it.x - (lone.x0 + lone.x1) / 2, it.z - (lone.z0 + lone.z1) / 2) < 10), 'ca3: the lone brick building stands on the plaza');
  }
  const k = TX + ',' + TZ;
  if (done.has(k)) continue;
  done.add(k);
  for (const it of slabs) {
    const hx = it.s[0] / 2 - 0.01, hz = it.s[2] / 2 - 0.01;
    assert.ok([[0, 0], [-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].every(([a, b]) => !inB(it.x + a, it.z + b)), `${id}: slab in a building ${it.x.toFixed(1)},${it.z.toFixed(1)}`);
    assert.ok(!rd(it.x, it.z, 0, 9, 0, true) || it.s[0] > 4.1, `${id}: cell slab on a road`);
    assert.ok(SPM.USE.includes(cover(it.x, it.z)) || it.s[0] > 4.1, `${id}: slab cover ${cover(it.x, it.z)}`);
    assert.ok(it.y + 0.15 >= Hh(it.x, it.z) + 0.03, `${id}: slab top above the ground`);
  }
  for (const it of out.filter(it => it.lh || it.tree)) assert.ok(!inB(it.x, it.z) && !rd(it.x, it.z, 0.2, 9, 0, true), `${id}: lamp or tree off buildings and roads`);
  // block-yards(런타임 옵션)와 겹침 없음: 그 점 소품(작은 상자)에서 우리 점 소품(등,화분,의자) 1 m 밖
  const by = BY.place({ tx: TX, tz: TZ, coll: built.get(k).coll, bAt, rd, H: () => 0, cover, ex: EX, roads, parks: PARKS, mk: MK, lots: true, plazas: true, parkLights: true }).filter(it => it.s && it.s[0] < 3 && it.s[2] < 3);
  // 런타임처럼 block-yards 인스턴스 둘레 1.5 m 묶음을 숨긴 뒤 남은 점 소품
  const hid = SP.hideNear(out, by.flatMap(b => [b.x, b.z]));
  const pts = out.filter(it => it.g && !hid.has(it.g));
  assert.ok(out.filter(it => it.g).every(it => typeof it.g === 'string') && out.filter(it => !it.g).every(it => it.s[1] === 0.3), `${id}: slabs ungrouped, point props grouped`);
  const clash = pts.filter(a => by.some(b => Math.hypot(a.x - b.x, a.z - b.z) < 1)).length;
  assert.equal(clash, 0, `${id}: ${clash} props clash with block-yards`);
  assert.ok(pts.filter(it => it.lh).length >= 0.6 * rec.lamps, `${id}: most lamps kept ${pts.filter(it => it.lh).length} / ${rec.lamps}`);
  res[id] = { ...rec, items: out.length, by: by.length, hidden: hid.size };
}
// 2b. 역 건물,앞마당(station-halls.json 줄 모양): 가짜 건물 하나를 ca0 동쪽에 두면 그 다각형,앞마당 띠 안 칸 판이 없어지고 다른 항목은 그대로
{
  const [, x, z, TX, TZ] = SPOTS[0], nb = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb.push(built.get((TX + dx) + ',' + (TZ + dz)));
  const blds = nb.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), roads = nb.flatMap(n => n.roads);
  const rd = sp.run(sp.roadIndex(roads, 9, undefined, 0.3)), bAt = sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
  const P = [x + 10, z - 30, x + 40, z - 30, x + 40, z + 30, x + 10, z + 30], row = ['가짜역', x + 25, z, P, 1, 7, 1, 0, 0, Array(20).fill(20)];
  const ctx = { tx: TX, tz: TZ, bAt, rd, H: Hh, cover, st: stn }, a0 = SP.place(ctx), a1 = SP.place({ ...ctx, halls: [row] });
  const inMask = SP.hallsMask([row]);
  assert.ok(inMask(x + 25, z) && inMask(x + 55, z) && !inMask(x + 70, z) && !inMask(x, z) && !SP.hallsMask([])(x + 25, z) && !SP.hallsMask(undefined)(x + 25, z), 'hall mask: footprint and 20 m + 1 forecourt on the east front edge');
  // 판(줄로 이은 것 포함)을 4 m 칸 가운데로 펼침
  const cellsOf = a => a.filter(it => !it.g && it.s[1] === 0.3).flatMap(it => { const n = Math.round((it.s[0] - 0.02) / 4); return Array.from({ length: n }, (_, k) => [it.x - it.s[0] / 2 + 0.01 + 2 + 4 * k, it.z]); });
  assert.ok(a1.length < a0.length && cellsOf(a1).every(([cx, cz]) => !inMask(cx, cz)), 'no slab cell in the hall or its forecourt');
  assert.ok(cellsOf(a0).some(([cx, cz]) => inMask(cx, cz)), 'the test hall did cover plaza cells');
  for (const it of a1.filter(it => it.lh)) assert.ok(!inMask(it.x - 0.75, it.z), 'lamp outside the hall and forecourt');
  // 실제 자료(bldg-a station-halls.json, 있을 때만): 천안아산,평택 둘레 칸 판이 그 역 건물,앞마당 밖
  const HF = 'public/props-ext/station-halls.json';
  if (fs.existsSync(HF)) {
    const rows = JSON.parse(fs.readFileSync(HF, 'utf8')).s.filter(r => ['천안아산', '평택'].includes(r[0])), real = SP.hallsMask(rows);
    for (const [, sx, sz, STX, STZ] of SPOTS.filter((s, k) => k === 0 || s[0] === 'pt-plaza')) {
      const nb2 = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) nb2.push(built.get((STX + dx) + ',' + (STZ + dz)));
      const bl2 = nb2.flatMap(n => n.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => cc.quads(b))), rd2 = sp.run(sp.roadIndex(nb2.flatMap(n => n.roads), 9, undefined, 0.3));
      const out2 = SP.place({ tx: STX, tz: STZ, bAt: sp.gridIndex(bl2, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: rd2, H: Hh, cover, st: stn, halls: rows });
      assert.ok(rows.length && cellsOf(out2).every(([cx, cz]) => !real(cx, cz)), 'real halls: no slab cell in a station footprint or forecourt');
    }
  }
}
// 3
const added = [];
const streamer = { root: { children: [] }, mats: { shop: new THREE.MeshBasicMaterial(), road: new THREE.MeshBasicMaterial() }, committedCount: 1, hasTerrainAt: () => true, ...regionalRoadQueries(built), korea: { buildChunk: async () => ({ signs: [] }) }, addTrees: (kind, m) => { added.push(m.length / 16); return () => added.pop(); } };
const scene = new THREE.Scene(), pm = new THREE.ShaderMaterial({ uniforms: { uGlow: { value: 0 } } }), src = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm);
src.name = 'streetlight-pools'; scene.add(src);
// This fixture has no rail segments. Mark the empty index as loaded so
// placement does not depend on 6000 updates taking at least RAIL_WAIT ms.
scene.userData.railNear = { version: 1, segs: () => [] };
const SPK = (await import('../public/props/small-parks.js')).make(L);
const layer = SPK.create({ scene, streamer, coll: cc, isLowSpec: () => false, heightAt: Hh, coverAt: cover, manifest: { origin: O, chunks: {} } }, []);
const [, X, Z] = SPOTS[0], p = { x: X, y: 0, z: Z };
for (let f = 0; f < 6000 && (f < 10 || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
assert.equal(layer.busy, false, 'station plaza placement finished');
const pz = layer.stationPlazas, m = scene.getObjectByName('station-plazas'), hd = scene.getObjectByName('station-plaza-lamps');
const nl = pz?.items.filter(it => it.lh).length || 0;
assert.ok(pz && m && hd && m.count >= 1000 && nl >= 50 && !hd.visible && added.length === 1 && added[0] >= 50, `runtime boxes ${m?.count}, lamps ${nl}, trees ${added}`);
pm.uniforms.uGlow.value = 1; layer.update(1 / 60, p);
assert.ok(hd.visible && hd.count === nl && hd.material.emissiveIntensity > 1, 'lamps glow at night');
// 겹침: 이름 block-yards 메시를 넣어 등 하나 자리에 인스턴스를 두면 그 등 묶음(기둥,팔,머리)이 숨고 밤 머리 수가 하나 줄어듦
const lh0 = pz.items.find(it => it.lh), fake = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1);
fake.name = 'block-yards'; fake.setMatrixAt(0, new THREE.Matrix4().makeTranslation(lh0.x, 0, lh0.z)); fake.instanceMatrix.needsUpdate = true; scene.add(fake);
layer.update(1 / 60, p);
assert.ok(pz.hidden().has(lh0.g) && hd.count === nl - 1, `overlap hidden ${hd.count}`);
{ const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(); pz.items.forEach((it, i) => { if (it.g !== lh0.g) return; m.getMatrixAt(i, m4); sc.setFromMatrixScale(m4); assert.ok(sc.x < 1e-3, 'hidden group has zero size'); }); }
scene.remove(fake);
layer.update(1 / 60, p);
assert.ok(!pz.hidden().size && hd.count === nl, 'shown again');
layer.update(1 / 60, { x: X + 3500, y: 0, z: Z });
assert.ok(!layer.stationPlazas && !scene.getObjectByName('station-plazas') && added.length === 0, 'released 3 km away');
layer.update(1 / 60, p);
assert.ok(layer.stationPlazas, 'made again near the station');
layer.dispose();
assert.deepEqual(scene.children, [src], 'dispose');
console.log('[PASS] regional-station-plazas', JSON.stringify(res));
process.exit(0);
