// 지방 주유소 앞마당(public/data/fuel-stations.bin, scripts/bake-fuel-stations.mjs, 런타임 public/traffic-ext/fuel-stations.js) 검사:
//   데이터: 3,000곳 이상, 추정 플래그, 남한 안, 서울 청크 밖, 30 m 안 겹침 없음.
//   자리: 앞마당 사각형 안에 건물 꼭짓점 없음, 앞마당 점이 건물 안 아님, 차도(c <= 6) 반폭 + 0.5 m 밖.
//   우측 통행: 앞마당 앞 가장자리 2.5 m 바깥(모델 +x, 차 오른쪽 반대편 = 길 쪽)에 차도(c <= 5)가 있어야 한다.
//   차 자리: 모든 크기(길이 16/20 m, 깊이 10/12/14 m)에서 섬, 기둥, 서로와 겹치지 않고 앞마당 안.
//   런타임(han-water.js 고리, THREE = src/three-ns.js): 지형 없으면 0, 낮엔 앞마당 + 차, 밤엔 앞마당만, 가파른 땅은 뺌, 메시 1개(draw call +1).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { O, korea, seoulChunk, cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const b = fs.readFileSync('public/data/fuel-stations.bin');
assert.equal(b.readUInt32LE(0), 0x4c455546, 'FUEL magic'); assert.equal(b[6] & 1, 1, 'estimated flag');
const N = b.readUInt32LE(8), S = [];
assert.equal(b.length, 12 + N * 11); assert.ok(N >= 3000, `${N} stations`);
for (let i = 0; i < N; i++) { const o = 12 + i * 11, k = b[o + 10]; S.push({ x: b.readInt32LE(o) / 10, z: b.readInt32LE(o + 4) / 10, yaw: b[o + 8] * Math.PI / 128, cb: b[o + 9], hl: k & 1 ? 8 : 10, hd: 7 - (k >> 1 & 3) }); }
let bad = { outside: 0, seoul: 0, close: 0, bldg: 0, road: 0, left: 0, carsN: 0 }, cars = 0;
const grid = new Map();
for (const s of S) {
  const { x, z, yaw, hl, hd } = s, fx = Math.sin(yaw), fz = Math.cos(yaw);
  if (!korea(x / O.kx + O.lon, O.lat - z / O.kz)) bad.outside++;
  if (seoulChunk(Math.floor(x / 500), Math.floor(z / 500))) bad.seoul++;
  const g = Math.floor(x / 30) + ',' + Math.floor(z / 30);
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const t of grid.get((Math.floor(x / 30) + a) + ',' + (Math.floor(z / 30) + c)) || []) if (Math.hypot(t.x - x, t.z - z) < 30) bad.close++;
  (grid.get(g) || grid.set(g, []).get(g)).push(s);
  // 모델 +x(길 쪽) = (fz, -fx), +z(길 방향) = (fx, fz)
  const inPad = (px, pz) => { const dx = px - x, dz = pz - z; return Math.abs(dx * fz - dz * fx) <= hd && Math.abs(dx * fx + dz * fz) <= hl; }, P = [];
  for (let a = -hd; a <= hd + 0.01; a += hd / 3) for (let c = -hl; c <= hl + 0.01; c += hl / 4) P.push([x + fz * a + fx * c, z - fx * a + fz * c]);
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), qx = x + fz * (hd + 2.5), qz = z - fx * (hd + 2.5); let front = false;
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
    const C = cellOf(tx + a, tz + c);
    if (C.b.some(B => { for (let i = 0; i < B.length; i += 2) if (inPad(B[i], B[i + 1])) return true; return P.some(([px, pz]) => inPoly(px, pz, B)); })) bad.bldg++;
    for (const [rw, R, rc] of C.r) {
      if (rc > 6) continue;
      for (let i = 0; i + 3 < R.length; i += 2) {
        if (P.some(([px, pz]) => segD(px, pz, R[i], R[i + 1], R[i + 2], R[i + 3]) < rw + 0.5)) { bad.road++; break; }
        if (rc <= 5 && segD(qx, qz, R[i], R[i + 1], R[i + 2], R[i + 3]) < rw + 1) front = true;
      }
    }
  }
  if (!front) bad.left++;
  const nc = s.cb & 3; if (nc > 2 || nc === 2 && (s.cb >> 2 & 3) === (s.cb >> 4 & 3)) bad.carsN++; cars += nc;
}
for (const [k, v] of Object.entries(bad)) assert.equal(v, 0, `${v} stations fail ${k}`);
assert.ok(cars > N * 0.7 && cars < N * 1.3, `${cars} cars`);

// 차 자리: 섬(x = ±2, 폭 1.0, 길이 6.4), 기둥(x = ±2, z = ±4.5, 0.45), 앞마당, 서로
const { SLOT, decodeFuel } = await import('../public/traffic-ext/fuel-stations.js');
const ov = (a, b) => Math.abs(a[0] - b[0]) < (a[2] + b[2]) / 2 && Math.abs(a[1] - b[1]) < (a[3] + b[3]) / 2;
for (const sl of [1, 0.8]) for (const sd of [1, 6 / 7, 5 / 7]) {
  const R = SLOT.map(([x, z]) => [x * sd, z, 1.78, 4.5]), F = [];
  for (const x of [-2, 2]) { F.push([x * sd, 0, 1.0 * sd, 6.4 * sl]); for (const z of [-4.5, 4.5]) F.push([x * sd, z * sl, 0.45 * sd, 0.45 * sl]); }
  R.forEach((r, i) => { assert.ok(!F.some(f => ov(r, f)), `slot ${i} hits an island or column at scale ${sl}/${sd.toFixed(2)}`); assert.ok(Math.abs(r[0]) + 0.89 <= 7 * sd && Math.abs(r[1]) + 2.25 <= 10 * sl, `slot ${i} outside the pad`); R.forEach((q, j) => j > i && assert.ok(!ov(r, q), `slots ${i}, ${j} overlap`)); });
}
assert.equal(decodeFuel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).n, N);

// 런타임: 저장소 public/ 파일을 주는 fetch
globalThis.fetch = async url => {
  const fp = 'public/' + String(url).replace(/^\.?\//, '');
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return { ok: false, status: 404 };
};
const THREE = await import('../src/three-ns.js');
const st = S.find(s => (s.cb & 3) === 2 && !S.some(t => t !== s && Math.hypot(t.x - s.x, t.z - s.z) < 1500));
assert.ok(st, 'an isolated station with two cars');
let terrain = false, steep = false;
globalThis.__game = { streamer: { hasTerrainAt: () => terrain }, heightAt: (x, z) => (steep ? (x + z) * 0.2 : 12), coverAt: () => 0 };
const scene = new THREE.Scene(), before = scene.children.length, { createHanWater } = await import('../public/hanriver/han-water.js'), hw = createHanWater({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 50 && !(globalThis.__game.fuelStations?.stations); k++) await new Promise(r => setTimeout(r, 20));
const fs2 = globalThis.__game.fuelStations; assert.ok(fs2?.stations === N, 'fuel stations loaded through han-water.js');
const P = new THREE.Vector3(st.x + 30, 0, st.z), tick = async tod => { for (let k = 0; k < 4; k++) { hw.update(1.1, P, tod); await new Promise(r => setTimeout(r, 10)); } return fs2.mesh.count; };
assert.equal(await tick('day'), 0, 'nothing before terrain');
terrain = true;
assert.equal(await tick('day'), 3, 'day: forecourt + 2 cars');
const M = new THREE.Matrix4(), V = new THREE.Vector3(); fs2.mesh.getMatrixAt(0, M); V.setFromMatrixPosition(M);
assert.ok(Math.abs(V.x - st.x) < 0.01 && Math.abs(V.y - 12) < 0.01, 'forecourt at the station on the terrain');
fs2.mesh.getMatrixAt(1, M); V.setFromMatrixPosition(M); assert.ok(Math.hypot(V.x - st.x, V.z - st.z) < 6 && Math.abs(V.y - 12.12) < 0.01, 'car on the forecourt');
assert.equal(await tick('night'), 1, 'night: forecourt only');
steep = true; P.x += 50; assert.equal(await tick('day'), 0, 'steep ground skipped');
assert.equal(scene.children.filter(o => o.name === 'fuel-stations').length, 1, 'one instanced mesh (+1 draw call)');
hw.dispose(); assert.ok(!scene.children.some(o => o.name === 'fuel-stations'), 'disposed');
console.log(`[PASS] fuel stations: ${N} forecourts, ${cars} cars by day; 0 overlapping buildings or roads, 0 without their road on the near (right-hand) side, 0 within 30 m; runtime day 3 / night 1 / steep 0, 1 instanced mesh`);
process.exit(0);
