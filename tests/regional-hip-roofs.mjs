// 지방 강판 지붕 모임(사각뿔) 변형(public/props/roof-life.js metalRoof p, 같은 메시 모프 대상) 검사, 합성 집:
//  1. 정사각 8×8m 집 → p 1, 9×11m(1.22) → p 1, 6×12m 집 → p 0(박공), 크기,높이는 박공과 같은 식
//  2. 지오메트리: 모프 대상 1개, 용마루 꼭짓점(윗면) 모두 (0, 1, 0), 그 밖 꼭짓점은 박공과 같음, 모프 법선 단위 길이, 경사면 법선 위쪽 성분 > 0
//  3. 런타임: 인스턴스 모프 표 값(기본 1 − p, 대상 p)이 배치 p와 같음, 메시 1개
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import * as sp from '../src/street-props.js';
import * as rl from '../src/roof-life.js';

const rect = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
const house = (x, z, w, d) => ({ pts: rect(x, z, w, d), x0: x, z0: z, x1: x + w, z1: z + d, top: 4, k: 2, gw: 0 });
// 해시 80%에 걸리는 자리를 찾아 집 세 채(정사각, 1.22, 긴 집)
const pick = (w, d) => { for (let i = 0; i < 400; i++) { const b = house(1000 + i * 40, 2000 + (i % 7) * 30, w, d); if (rl.placeMetalRoofs({ coll: [b], bAt: () => [], H: () => 0 }).length) return b; } throw new Error('no house passes the hash'); };
const sq = pick(8, 8), mid = pick(9, 11), long = pick(6, 12);
const coll = [sq, mid, long];
const items = rl.placeMetalRoofs({ coll, bAt: sp.gridIndex(coll, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]), H: () => 0 });
assert.equal(items.length, 3);
const at = b => items.find(it => sp.pip(it.x, it.z, b.pts));
assert.equal(at(sq).p, 1, 'square house: hipped');
assert.equal(at(mid).p, 1, '1.22 aspect: hipped');
assert.equal(at(long).p, 0, 'long house: gable');
for (const [b, lo, hi] of [[sq, 8, 8], [mid, 9, 11], [long, 6, 12]]) {
  const it = at(b);
  assert.ok(Math.abs(it.s[0] - lo - 0.6) < 1e-6 && Math.abs(it.s[2] - hi - 0.6) < 1e-6 && Math.abs(it.s[1] - Math.min(1.8, Math.max(0.6, lo * 0.18))) < 1e-6, `size ${it.s}`);
}

// 2. 지오메트리
const g = rl.buildMetalRoofGeometry(), P = g.attributes.position, M = g.morphAttributes.position, N = g.morphAttributes.normal;
assert.equal(M?.length, 1); assert.equal(N?.length, 1);
assert.equal(M[0].count, P.count);
let ridge = 0;
for (let i = 0; i < P.count; i++) {
  if (P.getY(i) > 0.99) { ridge++; assert.deepEqual([M[0].getX(i), M[0].getY(i), M[0].getZ(i)], [0, 1, 0], 'ridge collapses to apex'); }
  else assert.deepEqual([M[0].getX(i), M[0].getY(i), M[0].getZ(i)], [P.getX(i), P.getY(i), P.getZ(i)], 'eave vertices unchanged');
  const l = Math.hypot(N[0].getX(i), N[0].getY(i), N[0].getZ(i));
  if (l > 0) assert.ok(Math.abs(l - 1) < 1e-5, 'unit morph normals');
}
assert.ok(ridge >= 4, 'ridge vertices');
// 경사면(아랫면 아닌 면, 넓이 있는 삼각형) 법선은 위를 봄
const idx = g.index.array, pos = M[0];
let slopes = 0;
for (let t = 0; t < idx.length; t += 3) {
  const v = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(pos, idx[t + j]));
  const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
  if (n.length() < 1e-9) continue;
  if (v.every(p => p.y < 1e-6)) continue; // 처마 밑면
  assert.ok(n.y > 0, 'hip slopes face up'); slopes++;
}
assert.ok(slopes >= 4);

// 3. 런타임: 한 청크에 세 집, manifest에 없는 청크(지방)
const c = new ChunkCollider();
const tx = Math.floor(1000 / 500), tz = Math.floor(2000 / 500);
const chunk = new Map();
for (const b of coll) { const k = `${Math.floor(b.x0 / 500)},${Math.floor(b.z0 / 500)}`; (chunk.get(k) || chunk.set(k, []).get(k)).push(b); }
for (const [k, a] of chunk) c.setChunk(k, a);
const scene = new THREE.Scene(), streamer = { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} };
const layer = rl.createMetalRoofs({ scene, streamer, coll: c, isLowSpec: () => false, heightAt: () => 0, manifest: { chunks: {} } });
for (const p of coll.map(b => ({ x: b.x0, y: 0, z: b.z0 }))) for (let f = 0; f < 400 && (!layer.items.some(it => Math.hypot(it.x - p.x, it.z - p.z) < 20) || layer.busy); f++) { layer.update(1 / 60, p); await new Promise(r => setImmediate(r)); }
const m = layer.mesh, T = m.morphTexture?.source.data.data;
assert.equal(scene.children.length, 1, 'one mesh');
assert.ok(T && m.count > 0, `morph table ${m.count}`);
const mat = new THREE.Matrix4(), v = new THREE.Vector3();
for (let i = 0; i < m.count; i++) {
  m.getMatrixAt(i, mat); v.setFromMatrixPosition(mat);
  const it = layer.items.find(q => Math.hypot(q.x - v.x, q.z - v.z) < 1e-3);
  assert.ok(it, 'instance matches an item');
  assert.deepEqual([T[i * 2], T[i * 2 + 1]], [1 - (it.p || 0), it.p || 0], 'morph influences follow p');
}
layer.dispose();
console.log(`[PASS] regional-hip-roofs square/1.22 hipped, long gable | morph target apex, unit normals, ${slopes} slope triangles | runtime instances ${m.count}`);
