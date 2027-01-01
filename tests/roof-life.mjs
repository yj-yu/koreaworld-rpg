// 일반 건물 옥상 살림(src/roof-life.js) 회귀 검사, 실제 서울 청크 3개(c_0_0 명동,시청, c_7_12 강남, c_2_-6 다세대 밀집)를 워커로 빌드해서
//  1. 종류 6개(물탱크,계단실,실외기,안테나,난간,텃밭)가 모두 한 번 이상 놓임, 좌표,크기 유한
//  2. 모든 항목 중심이 건물 풋프린트(또는 옥탑방 지붕) 안, 놓이는 높이 = 그 건물 옥상 또는 옥탑방 지붕
//  3. 워커 물탱크,옥탑방 충돌체, rooftop-props 화분,대야,평상, 옥상 살림 항목끼리 겹침 0건
//  4. 결정론: 두 번 돌린 결과 같음
//  4b. 파라펫 두겁(t 8): 파라펫 변마다 하나, 벽 밖으로 나오고 안쪽 끝까지 덮음
//  5. 지오메트리 16개 삼각형 수 상한, 런타임 층: 메시 16개, 반경 안 배치 수 = 메시 인스턴스 합, dispose 후 장면 비움
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ChunkCollider } from '../src/streamer.js';

let last, rr;
const ready = new Promise(r => { rr = r; });
const origFetch = globalThis.fetch;
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') rr(); } };
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
const built = [];
try {
  await import('../src/chunk-worker.js');
  // The road structures bring the rooftop tanks along, as in the game.
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES,
    structs: new Uint8Array(fs.readFileSync('public/data/road-structures.bin')).buffer, sm: new URL('../public/structs/road-structs.js', import.meta.url).href } });
  await ready;
  for (const [tx, tz] of [[0, 0], [7, 12], [2, -6]]) {
    const bin = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) } });
    assert.equal(last?.type, 'built', `chunk ${tx},${tz} build`);
    built.push({ tx, tz, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}

const sp = await import('../src/street-props.js');
const rl = await import('../src/roof-life.js');
const rp = await import('../src/rooftop-props.js');
const H = () => 0; // 워커도 DEM 없이 지반 0으로 빌드
let hillSheets = 0;
const R = it => it.t === 0 ? it.s[0] / 2 : it.t === 1 ? Math.min(it.s[0], it.s[2]) / 2 : it.t === 2 ? 0.5 : it.t === 3 ? 0.35 : it.t === 5 ? it.s[0] / 2 : it.t === 9 ? it.s[2] / 2 : it.t === 11 ? 0.6 : 0;
const distPoly = (x, z, P) => {
  if (sp.pip(x, z, P)) return 0;
  let d = Infinity;
  for (let i = 0, n = P.length >> 1; i < n; i++) { const j = (i + 1) % n; d = Math.min(d, sp.segD(x, z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1])); }
  return d;
};
const total = Array(16).fill(0), stats = {};
let bad = 0, outside = 0, wrongY = 0, ovParts = 0, ovSelf = 0, ovPots = 0, ms = 0;
for (const c of built) {
  const coll = new ChunkCollider();
  coll.setChunk(`${c.tx},${c.tz}`, c.coll);
  const blds = c.coll.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const ctx = { coll: c.coll, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
  const t0 = performance.now();
  const all = rl.placeRoofLife(ctx), out = all.filter(it => it.t !== 8 && it.t !== 12), prails = all.filter(it => it.t === 12), caps = all.filter(it => it.t === 8);
  ms += performance.now() - t0;
  assert.deepEqual(rl.placeRoofLife(ctx), all, `${c.tx},${c.tz}: deterministic`);
  const n = Array(16).fill(0);
  const owners = c.coll.filter(b => b.pts?.length >= 6 && !b.tank && !b.ledge && !b.in);
  const parts = c.coll.filter(b => b.bx !== undefined && !b.in && b.pts?.length >= 6);
  const room = out.filter(it => it.t === 9), lids = out.filter(it => it.t === 10);
  // 옥탑방: 네 모서리가 건물 안이고 옥상의 45% 이하, 지붕이 꼭 하나씩. 남는 지붕은 워커 옥탑방 위
  for (const it of room) {
    const c0 = Math.cos(it.yaw), si = Math.sin(it.yaw), own = owners.find(b => Math.abs(b.top - it.y) < 1e-6 && sp.pip(it.x, it.z, b.pts));
    for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) assert.ok(sp.pip(it.x + c0 * a * it.s[0] / 2 + si * e * it.s[2] / 2, it.z - si * a * it.s[0] / 2 + c0 * e * it.s[2] / 2, own.pts), 'rooftop room stays on its roof');
    assert.equal(lids.filter(q => Math.abs(q.y - it.y - it.s[1]) < 1e-6 && Math.hypot(q.x - it.x, q.z - it.z) < 0.2).length, 1, 'one roof per room');
  }
  for (const it of lids) assert.ok(room.some(q => Math.abs(it.y - q.y - q.s[1]) < 1e-6 && Math.hypot(q.x - it.x, q.z - it.z) < 0.2) || parts.some(p => Math.abs(p.top - it.y) < 1e-6 && sp.pip(it.x, it.z, p.pts)), 'a roof sits on a room');
  for (const it of out) {
    n[it.t]++;
    if (it.t === 10) continue;
    // 벽에 붙은 계단실 지붕 위의 물탱크와 텔레비전 안테나: 그 지붕 안에 서고 지붕판에 닿는다
    if (it.t === 15 || it.hd) {
      const m = it.hd ? it.s[0] * 0.46 : 0.09;
      assert.ok(out.some(q => q.t === 1 && Math.abs(q.y + q.s[1] * (1 - 0.14 / 2.65) - it.y) < 1e-6 && [[-m, -m], [m, -m], [m, m], [-m, m]].every(([a, c]) => { const x = it.x + a - q.x, z = it.z + c - q.z; return Math.abs(x * Math.cos(q.yaw) - z * Math.sin(q.yaw)) < q.s[0] / 2 && Math.abs(x * Math.sin(q.yaw) + z * Math.cos(q.yaw)) < q.s[2] / 2; })), 'a tank or aerial stands on its stair head');
      continue;
    }
    // 계단실은 지붕판까지 벽 밖으로 나가지 않는다. 중계 안테나는 받침이 옥상 안에 든다
    if (it.t === 1 || it.t === 14) {
      const own = owners.find(b => Math.abs(b.top - it.y) < 1e-6 && sp.pip(it.x, it.z, b.pts)), c0 = Math.cos(it.yaw), si = Math.sin(it.yaw), w = it.t === 1 ? it.s[0] / 2 * 1.104 : 0.3, d = it.t === 1 ? it.s[2] / 2 * 1.081 : 0.3;
      for (const [a, e] of [[-w, -d], [w, -d], [w, it.t === 1 ? it.s[2] / 2 : d], [-w, it.t === 1 ? it.s[2] / 2 : d]]) assert.ok(own && sp.pip(it.x + c0 * a + si * e, it.z - si * a + c0 * e, own.pts), `type ${it.t} stays inside the wall`);
    }
    if (it.t === 13) assert.ok(owners.some(b => b.k === 2 && Math.abs(b.top + 0.03 - it.y) < 0.24 && it.x > b.x0 && it.x < b.x1 && it.z > b.z0 && it.z < b.z1), 'a sheet roof covers a low house');
    if (it.t === 13) continue;
    if (![it.x, it.y, it.z, it.yaw, ...(it.s || [])].every(Number.isFinite)) bad++;
    const own = owners.filter(b => sp.pip(it.x, it.z, b.pts));
    if (!own.length) outside++;
    else if (!own.some(b => Math.abs(b.top - it.y) < 1e-6)) wrongY++;
    const r = R(it);
    if (r) for (const p of parts) if (Math.abs(p.top - it.y) > 1e-6 && Math.abs(p.x0 - it.x) < 12 && Math.abs(p.z0 - it.z) < 12 && distPoly(it.x, it.z, p.pts) < r) ovParts++;
  }
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = out[i], b = out[j];
    if (a.t === 10 || b.t === 10 || a.t === 4 || b.t === 4 || a.y !== b.y || Math.abs(a.x - b.x) > 6 || Math.abs(a.z - b.z) > 6) continue;
    if (Math.hypot(a.x - b.x, a.z - b.z) < R(a) + R(b) - 0.05) ovSelf++;
  }
  for (const q of rp.placeRooftop(ctx)) for (const it of out) if (it.t !== 4 && it.t !== 10 && Math.abs(it.y - q.y) < 1e-6 && Math.hypot(q.x - it.x, q.z - it.z) < Math.max(q.s[0], q.s[2]) / 2 + R(it)) ovPots++;
  // 파라펫 두겁: 변마다 하나, 바깥면이 파라펫 밖(0.03 ~ 0.1 m)이고 안쪽 끝도 파라펫을 덮으며, 윗면보다 위에 있다
  const edges = c.coll.filter(p => p.in).flatMap(p => Array.from({ length: p.pts.length / 8 }, (_, i) => ({ p, q: p.pts.slice(i * 8, i * 8 + 8) }))).filter(({ q }) => Math.hypot(q[2] - q[0], q[3] - q[1]) >= 0.3);
  assert.equal(caps.length, edges.length, `${c.tx},${c.tz}: one coping per parapet edge`);
  caps.forEach((it, i) => {
    const { p, q } = edges[i], nx = Math.sin(it.yaw), nz = Math.cos(it.yaw), d = k => (q[k * 2] - it.x) * nx + (q[k * 2 + 1] - it.z) * nz;
    for (const k of [0, 1]) assert.ok(d(k) > 0.04 && d(k) < 0.115, `coping overhangs the wall ${d(k)}`);
    for (const k of [2, 3]) assert.ok(d(k) < 0 && d(k) > -0.145, `coping covers the inner edge ${d(k)}`);
    assert.ok(it.y < p.top && it.y + 0.14 > p.top && Number.isFinite(it.s[0] + it.yaw), 'coping sits on the parapet');
  });
  // 파라펫 관 난간: 두겁 가운데 선 위, 두겁 윗면에 선다
  for (const it of prails) {
    const nx = Math.sin(it.yaw), nz = Math.cos(it.yaw);
    assert.ok(caps.some(k => { const a = Math.abs((it.x - k.x) * nz - (it.z - k.z) * nx); return Math.abs(Math.cos(k.yaw - it.yaw) - 1) < 1e-6 && Math.abs((it.x - k.x) * nx + (it.z - k.z) * nz) < 0.01 && a + it.s[0] / 2 < k.s[0] / 2 && Math.abs(it.y - k.y - 0.14) < 0.01; }), 'a pipe rail stands on its coping');
    assert.ok(it.s[0] <= 4 && it.s[1] >= 0.34 && it.s[1] <= 0.56, 'rail span and height');
  }
  // 강판 지붕 집엔 다른 옥상 살림이 없다. 비탈에서는 훨씬 많다(둘레 지반만 기울이고 건물 높이는 그대로)
  const sheets = out.filter(it => it.t === 13);
  for (const it of sheets) { const own = owners.filter(b => sp.pip(it.x, it.z, b.pts) && Math.abs(b.top + 0.03 - it.y) < 0.24); assert.ok(!out.some(q => q.t !== 13 && own.some(b => sp.pip(q.x, q.z, b.pts) && Math.abs(q.y - b.top) < 1e-6)), 'nothing else stands on a sheet roof'); }
  const flat = new Set(c.coll.filter(b => b.pts).flatMap(b => { const [cx, cz, , n] = sp.ring(b.pts, H); return [cx + ',' + cz, ...Array.from({ length: n }, (_, i) => b.pts[i * 2] + ',' + b.pts[i * 2 + 1])]; }));
  const slope = rl.placeRoofLife({ ...ctx, H: (x, z) => flat.has(x + ',' + z) ? 0 : 5 * Math.sin(x * 12.9 + z * 7.7) });
  hillSheets += slope.filter(it => it.t === 13).length;
  assert.equal(rl.placeRoofLife({ ...ctx, kr: true }).filter(it => it.t === 13).length, 0, 'other regions keep their own steel roofs');
  n[12] = prails.length;
  n[8] = caps.length;
  n.forEach((v, i) => { total[i] += v; });
  stats[`c_${c.tx}_${c.tz}`] = n.join('/');
}
assert.equal(bad, 0, 'finite items');
assert.ok(hillSheets > total[13] * 1.5, `hill quarters carry more sheet roofs ${hillSheets}`);
assert.ok(total.every(v => v > 0), `every item type placed: ${total.join('/')}`);
assert.equal(outside, 0, 'items inside a building footprint');
assert.equal(wrongY, 0, 'items rest on roof or penthouse top');
assert.equal(ovParts, 0, 'no overlap with worker tanks and penthouses');
assert.equal(ovSelf, 0, 'no overlap between roof items');
assert.equal(ovPots, 0, 'no overlap with rooftop-props pots, tubs, benches');

// 지오메트리
const G = rl.buildRoofGeometries();
assert.equal(G.length, 16);
const tris = G.map(g => (g.index ? g.index.count : g.attributes.position.count) / 3);
assert.ok(tris.every(t => t > 0 && t <= 1000), `triangles per item ${tris.join('/')}`);
assert.ok(G.every(g => [...g.attributes.position.array].every(Number.isFinite) && g.attributes.color), 'finite positions with vertex colours');
G.forEach(g => g.dispose());

// 런타임 층(가짜 scene,streamer,collider)
const c0 = built[0], coll = new ChunkCollider();
coll.setChunk('0,0', c0.coll);
const scene = new THREE.Scene();
const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < 500 && x + r > 0 && z - r < 500 && z + r > 0) yield* c0.roadSegs; } };
const layer = rl.createRoofLife({ scene, streamer, coll, isLowSpec: () => false, heightAt: H });
const p = { x: 250, y: 0, z: 250 };
for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const meshes = layer.meshes;
assert.equal(scene.children.filter(m => m.isInstancedMesh).length, 16, 'one InstancedMesh per item type');
assert.ok(meshes.every(m => scene.children.includes(m)), 'type-ordered meshes are in the scene');
const counts = meshes.map(m => m.count);
assert.ok(layer.items.length > 0, 'runtime layer places items');
assert.equal(counts.reduce((a, b) => a + b, 0), layer.items.length, 'every placed item drawn once');
assert.ok(meshes.every(m => Array.from(m.instanceMatrix.array.subarray(0, m.count * 16)).every(Number.isFinite)), 'finite instance matrices');
for (const m of meshes) if (m.count) {
  for (const a of [m.instanceMatrix, m.instanceColor]) if (a)
    assert.deepEqual(a.updateRanges, m.count < a.count ? [{ start: 0, count: m.count * a.itemSize }] : [], m.name);
}
const viewTris = counts.reduce((a, v, i) => a + v * tris[i], 0);
layer.dispose();
assert.equal(scene.children.length, 0, 'dispose removes every mesh');
console.log(`[PASS] roof-life ${JSON.stringify(stats)} total ${total.join('/')} place ${ms.toFixed(0)}ms | tris/item ${tris.join('/')} | runtime c_0_0 r320 ${counts.join('/')} = ${viewTris} tris, DC ${counts.filter(Boolean).length}`);
