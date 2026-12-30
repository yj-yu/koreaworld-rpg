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
async function loaded(expected, ...levels) {
  for (let i = 0; i < 50; i++) {
    if (levels.every(level => level.length === expected)) return;
    await new Promise(resolve => setTimeout(resolve, 2));
  }
  assert.fail('timed out waiting for all fleet meshes');
}
const wait = () => new Promise(r => setTimeout(r, 20)); let asked = [], ok = false, q = 'high';
globalThis.fetch = async u => { asked.push(u); return ok ? new Response(/far/.test(u) ? fb : /mid/.test(u) ? mb : b) : new Response(null, { status: 503 }); };
const scene = new THREE.Scene(), mk = () => workDetail({ THREE, scene, assetUrl: p => p, kinds: ['tractor', 'truck'], dist: 100, fine: 40, cap: 2, farCap: 3, quality: () => q }), M = new THREE.Matrix4(), warn = console.warn; console.warn = () => {};
const farUrl = 'models/work-vehicles-far.fmb', nearUrl = 'models/work-vehicles.fmb', midUrl = 'models/work-vehicles-mid.fmb', put = (k, m) => d.put(k, M, [.6, .06, .04], m);
let d = mk(); d.begin(); assert.equal(put(0, 150), false); assert.deepEqual(asked, [farUrl], 'far vehicles download only the light pack');
assert.equal(put(0, 20), false); await wait(); assert.equal(put(0, 20), false); assert.deepEqual(asked, [farUrl, midUrl, nearUrl], 'a failed download waits before trying again'); d.dispose(); console.warn = warn;
ok = true; d = mk(); d.begin(); put(0, 20); await loaded(2, d.meshes, d.mid, d.far); d.begin();
assert.deepEqual([20, 30, 35, 70, 80, 150, 160, 170].map(m => put(0, m)), [true, true, true, true, true, true, true, false], 'two detailed, two normal, three far, then the caller keeps its own shape'); assert.equal(put(1, 120), true); d.end();
assert.deepEqual([d.meshes[0].count, d.mid[0].count, d.far[0].count, d.far[1].count], [2, 2, 3, 1]); assert.ok(d.meshes[0].visible && !d.meshes[1].visible && d.far[1].visible);
// A parked vehicle can keep both buffers. A moving one can keep the
// paint. Changes stay pending across frames where the renderer skips it.
{
  const { instanceMatrix: pose, instanceColor: paint } = d.far[0];
  assert.equal(pose.usage, THREE.StreamDrawUsage);
  const draw = (x, red) => {
    d.begin();
    d.put(0, new THREE.Matrix4().makeTranslation(x, 0, 0), [red, .3, .2], 500);
    d.end();
    return [pose.version, paint.version];
  };
  const [a, b] = draw(123.4, .42);
  pose.clearUpdateRanges(); paint.clearUpdateRanges();
  assert.deepEqual(draw(123.4, .42), [a, b]);
  assert.deepEqual(draw(124, .42), [a + 1, b]);
  assert.deepEqual(draw(124, .5), [a + 1, b + 1]);
  d.begin(); d.end();
  assert.deepEqual(draw(124, .5), [a + 1, b + 1]);
  assert.deepEqual(pose.updateRanges, [{ start: 0, count: 16 }]);
  assert.deepEqual(paint.updateRanges, [{ start: 0, count: 3 }]);
  assert.equal(pose.array[12], 124);
  assert.equal(paint.array[0], .5);
}
// A fourth distant tractor exceeds the three available models. The simple
// mesh must return with all slots, even after it missed several draws.
{
  const g = new THREE.BufferGeometry();
  const kinds = new THREE.InstancedBufferAttribute(new Float32Array(8), 1);
  g.setAttribute('iKind', kinds);
  const fallback = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 8);
  fallback.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24), 3);
  const attrs = [fallback.instanceMatrix, fallback.instanceColor, kinds];
  for (const n of [0, 1, 4, 3, 0, 2, 4]) {
    const versions = attrs.map(a => a.version);
    d.begin();
    for (let i = 0; i < n; i++) kinds.setX(i, put(0, 150) ? -1 : 0);
    d.end(fallback, n);
    assert.equal(fallback.count, n, 'scene movers still read all slots');
    assert.equal(fallback.visible, n > 3);
    attrs.forEach((a, i) => {
      assert.equal(a.version, versions[i] + Number(n > 3));
      if (fallback.visible) assert.deepEqual(a.updateRanges, [{ start: 0, count: n * a.itemSize }]);
    });
    if (n) assert.deepEqual(d.far[0].instanceMatrix.updateRanges, [{ start: 0, count: 16 * Math.min(3, n) }]);
  }
  fallback.dispose();
  fallback.material.dispose();
  g.dispose();
}
d.dispose();
q = 'low'; asked = []; d = mk(); d.begin(); put(0, 20); await loaded(2, d.mid, d.far); d.begin(); put(0, 20); d.end(); assert.deepEqual([d.meshes.length, d.mid[0].count], [0, 1], 'low graphics use the normal model'); d.dispose(); assert.equal(scene.children.length, 0, 'disposed');

// Check all three LODs against the original FMB1 conversion, including the exact paint mask.
for (const [raw, models] of [[b, P], [mb, N], [fb, F]]) {
  const length = raw.readUInt32LE(4);
  const meta = JSON.parse(raw.subarray(8, 8 + length));
  for (const [name, id] of Object.entries(meta.models)) {
    const [vertices, indices, , offset] = meta.geos[id];
    const start = raw.byteOffset + 8 + length + offset, n = vertices * 3;
    const model = models[name];
    assert.deepEqual(model.pos, Float32Array.from(new Int16Array(raw.buffer, start, n), x => x * 5e-4));
    assert.deepEqual(model.idx, new Uint16Array(raw.buffer, start + 2 * n, indices));
    assert.deepEqual(model.norm, new Int8Array(raw.buffer, start + 2 * (n + indices), n));
    assert.deepEqual(model.col, Float32Array.from(new Uint8Array(raw.buffer, start + 3 * n + 2 * indices, n), x => (x / 255) ** 2.2));
  }
}

// Scene changes can overlap a download. Retire only the departing scene, and
// reuse the completed mesh data for both later visitors and a different fleet.
const { createHarbourYards } = await import('../public/traffic-ext/harbour-yards.js');
const requests = [];
let finish;
globalThis.fetch = url => {
  if (url.endsWith('.bin')) return Promise.resolve({ ok: false });
  requests.push(url);
  return new Promise(resolve => { finish = () => resolve(new Response(fb)); });
};
const visit = fleet => {
  fleet.begin();
  const shown = fleet.put(0, M, [1, 1, 1], 500);
  fleet.end();
  return shown;
};
const first = mk();
visit(first);
first.dispose();
const farm = mk(), yard = createHarbourYards({ THREE, scene, assetUrl: p => p });
visit(farm);
visit(yard.detail);
assert.deepEqual(requests, [farUrl]);
finish();
await loaded(2, farm.far);
await loaded(3, yard.detail.far);
assert.equal(first.far.length, 0, 'a late load cannot resurrect disposed vehicles');
assert(visit(farm) && visit(yard.detail));
assert.deepEqual(yard.detail.far[0].geometry.attributes.position.array, F.straddle.pos);
const visitor = mk();
visit(visitor);
await loaded(2, visitor.far);
assert.equal(visitor.far[0].geometry.attributes.position.array, farm.far[0].geometry.attributes.position.array);
let released = 0;
for (const mesh of [yard.mesh, yard.stackMesh]) mesh.addEventListener('dispose', () => released++);
yard.dispose();
yard.dispose();
assert.equal(released, 2, 'both instance buffers receive exactly one disposal event');
farm.dispose();
assert(visit(visitor), 'another scene still uses the shared pack');
assert.deepEqual(requests, [farUrl]);
visitor.dispose();
assert.equal(visitor.far.length, 0);
assert.equal(scene.children.length, 0);
const restart = mk();
visit(restart);
assert.deepEqual(requests, [farUrl, farUrl], 'last owner released the completed pack');
restart.dispose();
finish();
await new Promise(resolve => setImmediate(resolve));
assert.equal(scene.children.length, 0);

console.log('[PASS] work vehicle models: sizes, paint mask, near and far shapes, cap, failed download, disposal');
