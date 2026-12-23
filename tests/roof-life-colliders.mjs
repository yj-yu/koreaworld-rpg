// 옥상 살림 걷기 충돌체(src/roof-life.js 계단실,물탱크) 검사, 실제 서울 청크 2개(c_0_0 명동, c_2_-6 다세대)
//  1. 그려지는 계단실,물탱크마다 충돌체 1개가 그 청크 충돌 목록에 들어감, 다른 항목은 없음
//  2. 충돌체 위(옥상 높이에서 뛰어 오른 높이)로 roofAt이 그 윗면을 줌, 옥상 높이에서 안쪽 점은 push로 밖에 밀려남
//  3. 충돌체가 들어간 목록으로 다시 배치해도 결과 같음(자기 충돌체 무시), dispose 뒤 목록에 남는 것 0
//  4. push,roofAt 비용 전후(표본 2만 점) 출력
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
  self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES } });
  await ready;
  for (const [tx, tz] of [[0, 0], [2, -6]]) {
    const bin = fs.readFileSync(`public/chunks/c_${tx}_${tz}.bin`);
    last = null;
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) } });
    assert.equal(last?.type, 'built');
    built.push({ tx, tz, coll: last.coll, roadSegs: last.roadSegs });
  }
} finally {
  delete globalThis.self;
  globalThis.fetch = origFetch;
}
const sp = await import('../src/street-props.js');
const rl = await import('../src/roof-life.js');
const H = () => 0;
const stats = {};
for (const c of built) {
  const key = `${c.tx},${c.tz}`, coll = new ChunkCollider();
  coll.setChunk(key, c.coll);
  const list = coll.byChunk.get(key), n0 = list.length;
  const blds = list.filter(b => !b.bx && !b.tank && !b.ledge).flatMap(b => coll.quads(b));
  const ctx = { coll: list, bAt: sp.gridIndex(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H };
  const before = rl.placeRoofLife(ctx);
  // 비용 표본(충돌체 넣기 전)
  const cx = c.tx * 500, cz = c.tz * 500, P = [];
  for (let i = 0; i < 20000; i++) P.push([cx + sp.hash(i, 1) * 500, cz + sp.hash(i, 2) * 500]);
  const tops = before.filter(it => it.t === 1).map(it => it.y);
  const bench = () => { const t0 = performance.now(); for (const [x, z] of P) { coll.push({ x, z }, 0.3, 20); coll.roofAt(x, z, 20); } return performance.now() - t0; };
  bench();
  const tA = Math.min(bench(), bench(), bench());
  // 런타임 층
  const scene = new THREE.Scene();
  const streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround(x, z, r) { if (x - r < cx + 500 && x + r > cx && z - r < cz + 500 && z + r > cz) yield* c.roadSegs; } };
  const layer = rl.createRoofLife({ scene, streamer, coll, isLowSpec: () => false, heightAt: H });
  const p = { x: cx + 250, y: 0, z: cz + 250 };
  for (let f = 0; f < 3000 && !layer.items.length; f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
  const solid = layer.items.filter(it => it.t < 2 || it.t === 9), mine = list.filter(b => b.rl);
  assert.ok(solid.length > 0, `${key}: towers or tanks in radius`);
  assert.equal(mine.length, solid.length, `${key}: one collider per drawn tower or tank`);
  assert.ok(solid.every(it => list.includes(it.sc)), `${key}: colliders are the drawn items'`);
  let land = 0, pushed = 0;
  for (const it of solid) {
    const s = it.sc;
    if (Math.abs(coll.roofAt(it.x, it.z, s.top + 0.3) - s.top) < 1e-6) land++;
    const q = { x: it.x + 0.05, z: it.z + 0.05 };
    coll.push(q, 0.3, it.y + 0.01);
    if (!sp.pip(q.x, q.z, s.pts)) pushed++;
  }
  assert.equal(land, solid.length, `${key}: roofAt lands on every tower and tank top`);
  assert.equal(pushed, solid.length, `${key}: push moves the player out of every tower and tank`);
  assert.deepEqual(rl.placeRoofLife(ctx).map(({ sc, sl, ...r }) => r), before.map(({ sc, sl, ...r }) => r), `${key}: placement ignores its own colliders`);
  const tB = Math.min(bench(), bench(), bench());
  layer.dispose();
  assert.equal(list.filter(b => b.rl).length, 0, `${key}: dispose removes colliders`);
  assert.equal(list.length, n0, `${key}: list length restored`);
  stats[key] = { rooms: solid.filter(it => it.t === 9).length, towers: solid.filter(it => it.t === 1).length, tanks: solid.filter(it => it.t === 0).length, colliders: `${n0} + ${mine.length}`, pushRoofAt20k: `${tA.toFixed(1)} -> ${tB.toFixed(1)} ms`, towerTopsMax: Math.max(0, ...tops).toFixed(1) };
}
console.log('[PASS] roof-life colliders', JSON.stringify(stats));
