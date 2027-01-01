// 지방 원도심 1층 셔터(public/props/shop-fronts.js kr 규칙) 검사. 전국 스트리밍 청크(korea-stream, 저장소 public/korea 오프라인 자료)를 워커로 빌드:
//   광주 충장로, 대구 동성로, 전주 객사, 서울 c_0_0(대상 아님)
//  1. kr 없는 호출 = kr 거짓 호출(서울 결과 그대로). kr 참: 셔터 함,유리문은 같은 자리 같은 수, 바닥 소품 수는 늘지 않고 길,건물 밖
//  2. 빈 가게(늘 셔터 ph 0, 바랜 색): 칸의 6~25%, 그 칸 앞(같은 면, 칸 폭 안, 벽 앞 3m)엔 진열대,탁자,오토바이 없음
//  3. 밤 셔터(ph 1) 수 ≥ kr 거짓 밤 셔터 수, 밤 탁자 수 ≤ kr 거짓
//  4. 런타임: 지방 청크는 낮에도 셔터(빈 가게)가 그려지고 밤엔 더 많음, manifest에 있는 청크면 낮 셔터 0(서울 그대로)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';
import { ROOF_PALETTE, CHUNK_SIZE } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
const O = manifest.origin, toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const origFetch = globalThis.fetch;
const raws = [];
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
  for (const [label, lat, lon] of [['gwangju-chungjang', 35.1461, 126.9231], ['daegu-dongseongno', 35.869, 128.596], ['jeonju-gaeksa', 35.8183, 127.148]]) {
    const [wx, wz] = toXZ(lat, lon), tx = Math.floor(wx / CHUNK_SIZE), tz = Math.floor(wz / CHUNK_SIZE);
    assert.ok(!manifest.chunks[`${tx},${tz}`], `${label} is not a Seoul chunk`);
    raws.push({ label, tx, tz, kr: true, buf: (await kr.buildChunk(tx, tz)).raw });
  }
} finally { globalThis.fetch = origFetch; }
{ const b = fs.readFileSync('public/chunks/c_0_0.bin'); raws.push({ label: 'seoul-c_0_0', tx: 0, tz: 0, kr: false, buf: ab(b) }); }

let last, rr;
const ready = new Promise(r => { rr = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  for (const r of raws) {
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: r.buf.slice(0) } });
    assert.equal(last?.type, 'built', `${r.label} build`);
    built.push({ ...r, ...last });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const sf = await import('../src/shop-fronts.js');
const ps = await import('../src/projecting-signs.js');
const makeGeo = p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3)); g.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); if (p.idx) g.setIndex(new THREE.BufferAttribute(p.idx, 1)); return g; };
const kindOf = it => it.t === 0 ? (it.s[2] < 0 ? 'door' : 'housing') : it.t === 1 ? (it.ph === 0 ? 'vacant' : it.ph === 1 ? 'shutter' : 'stand') : it.t === 2 ? 'tables' : 'bike';
const J = it => JSON.stringify(it);
const stats = {}, ctxs = [];
let vacTot = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const ctx = { tx: c.tx, tz: c.tz, coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), rd: sp.run(sp.roadIndex(c.roadSegs, 9, undefined, 0.3)), H: () => 0, ter: () => true, shop: makeGeo(c.shop), rm: c.road ? [makeGeo(c.road)] : [] };
  ctxs.push({ c, coll, ctx });
  const plain = sf.placeShopFronts(ctx), off = sf.placeShopFronts({ ...ctx, kr: false });
  assert.deepEqual(off, plain, `${c.label}: kr false = old call`);
  assert.ok(!plain.some(it => it.t === 1 && it.ph === 0), 'no vacant shutters without kr');
  if (!c.kr) { stats[c.label] = 'unchanged'; continue; }
  const on = sf.placeShopFronts({ ...ctx, kr: true });
  assert.deepEqual(sf.placeShopFronts({ ...ctx, kr: true }), on, 'deterministic');
  const n = k => a => a.filter(it => kindOf(it) === k);
  // 1. 함,문 그대로, 바닥 소품은 줄기만
  // shop: the place for a salon pole, which an empty shop does not get
  for (const k of ['housing', 'door']) assert.deepEqual(n(k)(on).map(o => J({ ...o, shop: 0 })), n(k)(plain).map(o => J({ ...o, shop: 0 })), `${c.label}: ${k} unchanged`);
  // 바닥 소품: 빈 칸이 비운 자리를 이웃 칸이 쓸 수 있어(놓인 원 목록) 같은 집합은 아님 → 수는 늘지 않고, 길,건물 밖 그대로
  const floorOf = a => a.filter(it => ['stand', 'tables', 'bike'].includes(kindOf(it)));
  assert.ok(floorOf(on).length <= floorOf(plain).length, `${c.label}: floor props do not grow`);
  for (const it of floorOf(on)) {
    const [x, z] = it.t === 1 ? [it.x + Math.sin(it.yaw) * 0.5, it.z + Math.cos(it.yaw) * 0.5] : [it.x, it.z];
    assert.ok(!ctx.rd(x, z, 0, 9, 0, 1) && !ctx.bAt(x, z).some(b => sp.isBldg(b) && sp.pip(x, z, b.pts)), `${c.label}: ${kindOf(it)} off roads and buildings`);
  }
  // 2. 빈 가게
  const vac = n('vacant')(on), housings = n('housing')(on);
  for (const v of vac) {
    assert.ok(v.col.every(x => x < 1) && v.y < v.y + v.s[1], 'faded shutter');
    // 같은 칸의 셔터 함(가로 폭 w − 0.4, 셔터 w − 0.45, 같은 벽 위치)
    const hs = housings.find(h => Math.hypot(h.x - v.x, h.z - v.z) < 1e-6 && Math.abs(h.s[0] - v.s[0] - 0.05) < 1e-6);
    assert.ok(hs, `${c.label}: vacant shutter under its housing`);
    const ux = Math.cos(v.yaw), uz = -Math.sin(v.yaw), nx = Math.sin(v.yaw), nz = Math.cos(v.yaw), hw = (v.s[0] + 0.45) / 2;
    for (const q of on.filter(it => ['stand', 'tables', 'bike'].includes(kindOf(it)))) {
      // 같은 면 소품만(면 yaw: 진열대 그대로, 탁자 ±0.3, 오토바이 +90° ±0.1), 다른 면(모서리,골목 건너편) 소품은 그 면 칸 몫
      const dy = Math.atan2(Math.sin(q.yaw - v.yaw - (q.t === 3 ? Math.PI / 2 : 0)), Math.cos(q.yaw - v.yaw - (q.t === 3 ? Math.PI / 2 : 0)));
      if (Math.abs(dy) > 0.35) continue;
      const dx = q.x - v.x, dz = q.z - v.z, a = dx * ux + dz * uz, d = dx * nx + dz * nz;
      assert.ok(!(Math.abs(a) < hw - 0.05 && d > -0.1 && d < 3), `${c.label}: no ${kindOf(q)} in front of a vacant shop`);
    }
  }
  const share = vac.length / housings.length;
  assert.ok(share > 0.06 && share < 0.25, `${c.label}: vacant share ${share.toFixed(3)}`);
  // 3. 밤
  assert.ok(n('shutter')(on).length + vac.length >= n('shutter')(plain).length, `${c.label}: more shops closed at night`);
  assert.ok(n('tables')(on).length <= n('tables')(plain).length, 'fewer night tables');
  vacTot += vac.length;
  stats[c.label] = `cells ${housings.length} vacant ${vac.length} night shutters ${n('shutter')(plain).length}->${n('shutter')(on).length + vac.length} tables ${n('tables')(plain).length}->${n('tables')(on).length}`;
}
assert.ok(vacTot > 0);

// 4. 런타임(광주 충장로): 낮,밤 셔터 수
async function runtime(chunks) {
  const { c, coll, ctx } = ctxs[0], cx = c.tx * 500, cz = c.tz * 500;
  const shopMat = new THREE.MeshBasicMaterial(), roadMat = new THREE.MeshBasicMaterial(), grp = new THREE.Group();
  grp.add(new THREE.Mesh(ctx.shop, shopMat));
  if (c.road) grp.add(new THREE.Mesh(ctx.rm[0], roadMat));
  for (const m of grp.children) m.geometry.computeBoundingSphere();
  shopMat.emissiveIntensity = 0.04;
  const streamer = { root: { children: [grp] }, mats: { shop: shopMat, road: roadMat }, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
  const scene = new THREE.Scene(), layer = sf.createShopFronts({ scene, streamer, coll, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks } });
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const day = layer.meshes[1].count, dayVac = layer.items.filter(it => it.t === 1 && it.ph === 0).length;
  shopMat.emissiveIntensity = 1.15; layer.update(1 / 60, p);
  const night = layer.meshes[1].count;
  layer.dispose();
  return { day, dayVac, night };
}
const rk = await runtime({}), rs = await runtime({ [`${built[0].tx},${built[0].tz}`]: { tx: built[0].tx, tz: built[0].tz } });
assert.ok(rk.dayVac > 0 && rk.day >= rk.dayVac && rk.night > rk.dayVac, `regional: vacant shutters by day, more at night ${JSON.stringify(rk)}`);
assert.equal(rs.dayVac, 0, 'Seoul-listed chunk: no vacant shutters');
console.log(`[PASS] regional-shop-shutters ${JSON.stringify(stats)} | runtime gwangju day ${rk.day} (vacant ${rk.dayVac}) night ${rk.night}, as Seoul day ${rs.day} night ${rs.night}`);
