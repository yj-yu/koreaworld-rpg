// 지역 항구 어선,여객선(public/data/port-boats.bin, scripts/bake-port-boats.mjs, public/hanriver/port-boats.js) 검사:
// 1) 형식('PBOT', 추정 플래그), 수량, 부산,인천,목포,여수,통영,포항 10 km 안 어선과 여객선
// 2) 모든 배의 선체 9점이 건물 밖이고 런타임이 메우는 땅(건물 외곽 + 25 m, 다리 아닌 길 30 m) 밖, WorldCover 물 칸 안
// 3) 런타임: han-water.js가 port-boats.js를 같이 갱신하고, 지형 타일이 없으면 0척, 바다면 보이고, 땅 칸(cover 0)에 걸린 배는 숨김,
//    모든 배는 한 번씩만 그려진다. 바로 옆 어선은 조타실이 열린 배로 바뀐다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { cellOf, inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';

const ROOT = process.cwd(), b = fs.readFileSync('public/data/port-boats.bin');
assert.equal(b.readUInt32LE(0), 0x544f4250, 'magic'); assert.equal(b[6] & 1, 1, 'estimated flag');
const n = b.readUInt32LE(8); assert.equal(b.length, 12 + n * 10);
const boats = []; for (let i = 0; i < n; i++) { const o = 12 + i * 10; assert.ok(b[o + 9] <= 1); boats.push([b.readInt32LE(o) / 10, b.readInt32LE(o + 4) / 10, b[o + 8] * Math.PI / 128, b[o + 9]]); }
const nf = boats.filter(q => q[3]).length;
assert.ok(n - nf >= 1500 && nf >= 50, `fishing ${n - nf}, ferries ${nf}`);
const city = {};
for (const [name, la, lo] of [['Busan', 35.10, 129.04], ['Incheon', 37.46, 126.60], ['Mokpo', 34.78, 126.38], ['Yeosu', 34.74, 127.74], ['Tongyeong', 34.843, 128.424], ['Pohang', 36.03, 129.37]]) {
  const [x, z] = xz(lo, la), near = boats.filter(q => Math.hypot(q[0] - x, q[1] - z) < 10000), F = near.filter(q => q[3]).length;
  city[name] = `${near.length - F}+${F}`;
  assert.ok(near.length - F >= 10 && F >= 1, `${name}: fishing ${near.length - F}, ferries ${F}`);
}
const LC = new Map();
const lc = (gi, gj) => { const gx = Math.floor(gi / 400), gz = Math.floor(gj / 400), k = gx + '_' + gz; if (!LC.has(k)) { const f = `public/korea/lc_${k}.bin`; LC.set(k, fs.existsSync(f) ? zlib.inflateRawSync(fs.readFileSync(f)) : null); } const u = LC.get(k); return u ? u[8 + (gj - gz * 400) * 400 + gi - gx * 400] : 255; };
const SIZE = [[5.75, 1.8], [23, 5.5]];
let bad = 0;
for (const [x, z, y, k] of boats) {
  const [hl, hw] = SIZE[k], fx = Math.sin(y), fz = Math.cos(y), pts = [];
  for (const a of [0, hl, -hl]) for (const s of [0, hw, -hw]) pts.push([x + fx * a + fz * s, z + fz * a - fx * s]);
  let ok = pts.every(([px, pz]) => lc(Math.floor(px / 40), Math.floor(pz / 40)) === 13);
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
  for (let a = -1; a <= 1 && ok; a++) for (let c = -1; c <= 1 && ok; c++) {
    const C = cellOf(tx + a, tz + c);
    for (const B of C.b) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < B.length; i += 2) { x0 = Math.min(x0, B[i]); x1 = Math.max(x1, B[i]); z0 = Math.min(z0, B[i + 1]); z1 = Math.max(z1, B[i + 1]); } if (pts.some(([px, pz]) => inPoly(px, pz, B) || px > x0 - 25 && px < x1 + 25 && pz > z0 - 25 && pz < z1 + 25)) { ok = false; break; } }
    if (ok) for (const [, P, , br] of C.r) { if (br) continue; for (let i = 0; i + 3 < P.length && ok; i += 2) if (pts.some(([px, pz]) => segD(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3]) < 30)) ok = false; }
  }
  bad += !ok;
}
assert.equal(bad, 0, `${bad} boats on land, in a building or on runtime-reclaimed shore`);

// 런타임
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return { ok: false, status: 404 };
};
const tg = boats.find(q => !q[3]), [lx, lz] = [tg[0], tg[1]];
let terrain = false;
globalThis.__game = { streamer: { hasTerrainAt: () => terrain }, coverAt: (x, z) => (Math.hypot(x - lx, z - lz) < 3 ? 0 : 3) };
const scene = new THREE.Scene(), { createHanWater } = await import('../public/hanriver/han-water.js');
const hw = createHanWater({ THREE, scene, assetUrl: p => p });
const P = new THREE.Vector3(tg[0] + 20, 0, tg[1] + 20), tick = async () => { for (let k = 0; k < 3; k++) { hw.update(1, P, 'noon'); await new Promise(r => setTimeout(r, 20)); } };
for (let k = 0; k < 20 && !globalThis.__game.portBoats?.count; k++) await new Promise(r => setTimeout(r, 30));
const pb = globalThis.__game.portBoats; assert.ok(pb?.count === n, 'port boats loaded through han-water.js');
await tick(); const none = pb.shown[0] + pb.shown[1];
assert.equal(none, 0, 'no boats before the terrain tile is loaded');
terrain = true; await tick(); await tick();
const [m0, m1, f0, f1] = pb.meshes, open = pb.meshes[6], shown = m0.count + f0.count + open.count;
assert.ok(m0.count >= 1 && m0.geometry.index?.count > (f0.geometry.index?.count ?? 0), 'the nearest boats use the full model');
assert.equal(shown, pb.shown[0], 'every selected boat is drawn once'); assert.ok(open.count === 1 && pb.meshes[7].count === 1, 'the boat beside you has its cabin and door open'); const openTris = open.geometry.index.count; assert.ok(openTris > m0.geometry.index.count);
assert.ok(shown >= 5, `boats shown near a harbour (${shown})`);
assert.equal(open.instanceMatrix, pb.meshes[7].instanceMatrix, 'the cabin and glass move together');
const painted = [open, m0, f0].filter(m => m.count);
const versions = () => painted.map(m => m.instanceColor.version);
const initial = versions(), motion = open.instanceMatrix.array.slice();
pb.update(.05, P, 'noon');
assert.deepEqual(versions(), initial, 'sway alone does not change hull colours');
assert.notDeepEqual(open.instanceMatrix.array, motion);
pb.update(.75, P, 'noon');
assert.deepEqual(versions(), initial.map(v => v + 1), 'selection refreshes all active colours');
// The view can change without a simulation tick. Keep every intersecting
// hull and its colour in source order, then restore the simulation buffers.
{
  const cam = globalThis.__game.camera = new THREE.PerspectiveCamera(62, 1.5, .1, 3000);
  const gl = { isWebGLRenderer: true }, frustum = new THREE.Frustum();
  const vp = new THREE.Matrix4(), matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
  cam.position.copy(P); cam.position.y = 4;
  let dropped = 0, kept = 0;
  for (let i = 0; i < 24; i++) {
    if (i === 12) pb.update(.1, P, 'noon');
    cam.rotation.y = i * Math.PI / 12; cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    scene.onBeforeRender(gl, scene, cam);
    for (const m of [m0, f0]) {
      const A = m.instanceMatrix, C = m.instanceColor, full = m.count;
      for (const a of [A, C]) if (full) assert.deepEqual(a.updateRanges, [{ start: 0, count: full * a.itemSize }]);
      for (const a of Object.values(m.geometry.attributes)) if (a.isInstancedBufferAttribute) a.onUploadCallback();
      m.onBeforeRender(gl, scene, cam);
      dropped += full - m.count;
      let j = 0;
      for (let k = 0; k < full; k++) {
        matrix.fromArray(A.array, k * 16);
        sphere.copy(m.geometry.boundingSphere).applyMatrix4(matrix);
        const has = j < m.count && matrix.equals(new THREE.Matrix4().fromArray(m.instanceMatrix.array, j * 16));
        if (frustum.intersectsSphere(sphere)) { assert.ok(has); kept++; }
        if (has) {
          assert.deepEqual(m.instanceColor.array.slice(j * 3, j * 3 + 3), C.array.slice(k * 3, k * 3 + 3));
          j++;
        }
      }
      assert.equal(j, m.count);
      m.onAfterRender();
      assert.equal(m.instanceMatrix, A); assert.equal(m.instanceColor, C); assert.equal(m.count, full);
      const other = cam.clone();
      other.position.x += 100; other.updateMatrixWorld();
      m.onBeforeRender(gl, scene, other);
      assert.equal(m.instanceMatrix, A); assert.equal(m.count, full);
      m.onAfterRender();
    }
  }
  assert.ok(dropped && kept);
  delete globalThis.__game.camera;
}
// 땅 칸에 걸린 배(가운데가 cover 0)는 빠진다
const pos = new THREE.Vector3(), M = new THREE.Matrix4(); let onLand = 0;
for (const m of [m0, f0]) for (let j = 0; j < m.count; j++) { m.getMatrixAt(j, M); pos.setFromMatrixPosition(M); if (Math.hypot(pos.x - lx, pos.z - lz) < 1) onLand++; }
assert.equal(onLand, 0, 'boat on a land cell is hidden');
assert.equal(scene.children.filter(o => /^port-(fishing-boats|ferries)(-far|-fine)?$/.test(o.name)).length, 6, '6 instanced meshes');
// 화질: 그림자를 켜는 중간 이상에서만 디테일형을 받아 쓰고, 낮음으로 내리면 일반형으로 돌아간다. 배 수는 그대로다
assert.equal(pb.meshes[4].count, 0, 'low quality: no detailed boats');
const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun);
for (let k = 0; k < 20 && !pb.meshes[4].count; k++) await tick();
const d0 = pb.meshes[4]; assert.ok(d0.count >= 1 && d0.count <= 8 && d0.geometry.index.count > m0.geometry.index.count, 'medium quality: the nearest boats are the detailed model');
assert.equal(open.count + d0.count + m0.count + f0.count, pb.shown[0], 'every boat still drawn once');
sun.castShadow = false; await tick(); assert.ok(!d0.count && open.count + m0.count + f0.count === pb.shown[0], 'back to the normal model at low quality');
P.x += 70; await tick(); assert.ok(pb.shown[0] && Math.min(...boats.filter(q => !q[3]).map(q => Math.hypot(q[0] - P.x, q[1] - P.z))) < 45 || !open.count, 'only one close boat is opened up');
hw.dispose(); assert.ok([m0, m1, f0, f1].every(m => !scene.children.includes(m)), 'disposed');
console.log(`[PASS] port boats: ${n - nf} fishing + ${nf} ferries, 0 on land or reclaimed shore; cities (fishing+ferries within 10 km) ${JSON.stringify(city)}; runtime: 0 before terrain, ${shown} near a harbour, land-cell boat hidden, 6 instanced meshes, detailed boats only at medium quality and above`);
process.exit(0);
