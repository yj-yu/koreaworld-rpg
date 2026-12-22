// 농촌, 항만 장비의 가까운 정밀 모델 (scripts/bake-work-vehicles.mjs, public/traffic-ext/work-models.js):
//   0) 먼 모델은 가까운 모델과 크기가 같고 훨씬 가벼움
//   1) 팩에 다섯 모델, 바닥이 y=0, 겉치수, 칠하는 흰 면과 제 색 면이 함께 있음
//   2) 화질 보통 이상에서 가까운 차는 디테일한 모델, 그다음은 일반 모델로 그리고 부른 쪽 모양은 접음, 멀거나 상한을 넘으면 먼 모델, 가까운 팩은 가까이 갔을 때만 받음, 받기 실패 때는 원래 모양 유지, 정리
// Run: node tests/work-models.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseWorkPack, workDetail } from '../public/traffic-ext/work-models.js';
const b = fs.readFileSync('public/models/work-vehicles.fmb'), P = parseWorkPack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const size = { truck: [5.13, 2.1, 2.02], tractor: [3.9, 1.8, 2.43], straddle: [12.2, 7.0, 15.95], yardTruck: [14.4, 2.85, 3.9], forklift: [8.8, 2.95, 6.63] };
assert.deepEqual(Object.keys(P).sort(), Object.keys(size).sort());
for (const [k, [L, W, H]] of Object.entries(size)) {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P[k].pos, 3)); g.computeBoundingBox(); const { min, max } = g.boundingBox;
  assert.ok(Math.abs(max.z - min.z - L) < .15 && Math.abs(max.x - min.x - W) < .15 && Math.abs(max.y - H) < .15 && Math.abs(min.y) < .03, `${k} ${[max.z - min.z, max.x - min.x, max.y, min.y].map(v => v.toFixed(2))}`);
  let paint = 0, own = 0; const c = P[k].col; for (let i = 0; i < c.length; i += 3) c[i] === c[i + 1] && c[i + 1] === c[i + 2] ? paint++ : own++;
  assert.ok(paint > 200 && own > 200, `${k} painted ${paint}, own colour ${own}`); assert.ok(P[k].idx.every(i => i < P[k].pos.length / 3));
}
const mb = fs.readFileSync('public/models/work-vehicles-mid.fmb'), N = parseWorkPack(mb.buffer.slice(mb.byteOffset, mb.byteOffset + mb.length));
const fb = fs.readFileSync('public/models/work-vehicles-far.fmb'), F = parseWorkPack(fb.buffer.slice(fb.byteOffset, fb.byteOffset + fb.length));
for (const k of Object.keys(size)) {
  assert.ok(P[k].idx.length / 3 <= 20000 && N[k].idx.length / 3 <= 12000 && N[k].idx.length < P[k].idx.length * .95 && F[k].idx.length < N[k].idx.length * .5, `${k} ${[P, N, F].map(q => q[k].idx.length / 3)}`);
  const box = m => new THREE.Box3().setFromBufferAttribute(new THREE.BufferAttribute(m.pos, 3)), a = box(P[k]), c = box(F[k]), e = box(N[k]);
  assert.ok(a.max.distanceTo(e.max) < .12 && a.min.distanceTo(e.min) < .12, `${k} normal size`);
  for (const x of ['x', 'z']) assert.ok(Math.abs(a.max[x] - c.max[x]) < .4 && Math.abs(a.min[x] - c.min[x]) < .4, `${k} far size ${x}`);
  assert.ok(Math.abs(a.max.y - c.max.y) < .3); assert.ok(F[k].idx.length < P[k].idx.length * .42 && F[k].idx.length / 3 <= (k === 'straddle' ? 6000 : 3000), `${k} far ${F[k].idx.length / 3} of ${P[k].idx.length / 3}`);
}
const wait = () => new Promise(r => setTimeout(r, 20)); let asked = [], ok = false, q = 'high';
globalThis.fetch = async u => { asked.push(u); return ok ? new Response(/far/.test(u) ? fb : /mid/.test(u) ? mb : b) : new Response(null, { status: 503 }); };
const scene = new THREE.Scene(), mk = () => workDetail({ THREE, scene, assetUrl: p => p, kinds: ['tractor', 'truck'], dist: 100, fine: 40, cap: 2, farCap: 3, quality: () => q }), M = new THREE.Matrix4(), warn = console.warn; console.warn = () => {};
const farUrl = 'models/work-vehicles-far.fmb', nearUrl = 'models/work-vehicles.fmb', midUrl = 'models/work-vehicles-mid.fmb', put = (k, m) => d.put(k, M, [.6, .06, .04], m);
let d = mk(); d.begin(); assert.equal(put(0, 150), false); assert.deepEqual(asked, [farUrl], 'far vehicles download only the light pack');
assert.equal(put(0, 20), false); await wait(); assert.equal(put(0, 20), false); assert.deepEqual(asked, [farUrl, midUrl, nearUrl], 'a failed download waits before trying again'); d.dispose(); console.warn = warn;
ok = true; d = mk(); d.begin(); put(0, 20); await wait(); d.begin();
assert.deepEqual([20, 30, 35, 70, 80, 150, 160, 170].map(m => put(0, m)), [true, true, true, true, true, true, true, false], 'two detailed, two normal, three far, then the caller keeps its own shape'); assert.equal(put(1, 120), true); d.end();
assert.deepEqual([d.meshes[0].count, d.mid[0].count, d.far[0].count, d.far[1].count], [2, 2, 3, 1]); assert.ok(d.meshes[0].visible && !d.meshes[1].visible && d.far[1].visible); d.dispose();
q = 'low'; asked = []; d = mk(); d.begin(); put(0, 20); await wait(); d.begin(); put(0, 20); d.end(); assert.deepEqual([d.meshes.length, d.mid[0].count], [0, 1], 'low graphics use the normal model'); d.dispose(); assert.equal(scene.children.length, 0, 'disposed');
console.log('[PASS] work vehicle models: sizes, paint mask, near and far shapes, cap, failed download, disposal');
