// 지방 OSM 주유소 더 + 길가 전기차 충전 칸(public/data/fuel-osm.bin, scripts/bake-regional-osm-fuel.mjs, 런타임 public/traffic-ext/fuel-stations.js createOsmFuelStations) 검사
//   node tests/regional-osm-fuel-ev.mjs (raw/osm 없이 돎: 구운 파일만 봄)
//  1. 데이터: FUEL 형식, 추정 플래그, 주유소 1,000곳+, 충전소 150곳+(4칸 지붕형 있음), 남한 안, 서울 청크 밖, 서로 30 m 안 없음(충전소끼리 14 m),
//     있던 간판 주유소(fuel-stations.bin)와 30 m 안 없음, 충전소는 어느 주유소와도 30 m 안 없음
//  2. 자리: 앞마당/충전 칸 사각형 안에 건물 꼭짓점 없음, 사각형 점이 건물 안 아님, 차도(c <= 6) 반폭 + 0.5 m 밖, 앞 가장자리 2.5 m 바깥이 차도(c <= 5)(우측 통행 길 쪽)
//  3. 충전 칸 모델: 칸마다 충전기, 차(4.5 x 1.78 m) 자리가 판 안이고 충전기,차 막이,지붕 기둥과 안 겹침, 이웃 칸 차끼리 안 겹침
//  4. 런타임(han-water.js 고리): fuelStationsOsm 묶음 적재(fuelStations 간판 묶음 수 그대로), 외딴 충전소에서 낮 = 칸 + 차 2, 차 앞이 충전기 쪽(−x), 밤 = 칸만,
//     인스턴스 종류 = 2/3, 메시 fuel-stations-osm 1개, dispose
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { korea, seoulChunk, cellOf, inPoly, segD, O } from '../scripts/lib/korea-cells.mjs';

const read = f => { const b = fs.readFileSync(f), n = b.readUInt32LE(8), S = []; assert.equal(b.readUInt32LE(0), 0x4c455546); assert.equal(b.length, 12 + n * 11); for (let i = 0; i < n; i++) { const o = 12 + i * 11, k = b[o + 10]; S.push({ x: b.readInt32LE(o) / 10, z: b.readInt32LE(o + 4) / 10, yaw: b[o + 8] * Math.PI / 128, cb: b[o + 9], k, ev: !!(k & 8) }); } return { b, n, S }; };
const OLD = read('public/data/fuel-stations.bin').S, { b, n: N, S } = read('public/data/fuel-osm.bin');
const { EV_HALF, EV_BAYS, EV_CAR_X, D, decodeFuel } = await import('../public/traffic-ext/fuel-stations.js');
assert.equal(b[6] & 1, 1, 'estimated flag');
const FU = S.filter(s => !s.ev), EV = S.filter(s => s.ev);
assert.ok(FU.length >= 1000 && EV.length >= 150 && EV.some(s => s.k & 1), `fuel ${FU.length}, EV ${EV.length}`);
// 1, 2
const half = s => s.ev ? EV_HALF[s.k & 1 ? 3 : 2] : [s.k & 1 ? 8 : 10, 7 - (s.k >> 1 & 3)];
const bad = { outside: 0, seoul: 0, close: 0, old: 0, evFuel: 0, bldgVertex: 0, bldgPoint: 0, road: 0, noNearRoad: 0 };
const all = [...OLD.map(s => ({ ...s, old: 1 })), ...S];
for (const s of S) {
  const lo = s.x / O.kx + O.lon, la = O.lat - s.z / O.kz;
  if (!korea(lo, la)) bad.outside++;
  if (seoulChunk(Math.floor(s.x / 500), Math.floor(s.z / 500))) bad.seoul++;
  for (const t of all) {
    if (t === s || Math.abs(t.x - s.x) > 40 || Math.abs(t.z - s.z) > 40) continue;
    const d = Math.hypot(t.x - s.x, t.z - s.z);
    if (t.old && d < 30) bad.old++;
    else if (s.ev && !t.ev && d < 30) bad.evFuel++;
    else if (!t.old && d < (s.ev && t.ev ? 14 : 30)) bad.close++;
  }
  // 모델 +z = 차 앞(길 방향), +x = 길 쪽: 세계 +x축 = (fz, -fx)
  const [hl, hd] = half(s), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), W = (a, c) => [s.x + fz * a + fx * c, s.z - fx * a + fz * c];
  const inPad = (x, z) => { const dx = x - s.x, dz = z - s.z, a = dx * fz - dz * fx, c = dx * fx + dz * fz; return Math.abs(a) <= hd && Math.abs(c) <= hl; };
  const P = []; for (let a = -hd; a <= hd + 1e-6; a += hd / 3) for (let c = -hl; c <= hl + 1e-6; c += hl / 4) P.push(W(a, c));
  const tx = Math.floor(s.x / 500), tz = Math.floor(s.z / 500);
  let bv = false, bp = false, rd = false, nr = false;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = cellOf(tx + i, tz + j);
    for (const B of c.b) { for (let q = 0; q < B.length; q += 2) if (inPad(B[q], B[q + 1])) bv = true; if (P.some(([x, z]) => inPoly(x, z, B))) bp = true; }
    for (const [hw, R, rc] of c.r) { if (rc > 6) continue; for (let q = 0; q + 3 < R.length; q += 2) { if (P.some(([x, z]) => segD(x, z, R[q], R[q + 1], R[q + 2], R[q + 3]) < hw + 0.5)) rd = true; if (rc <= 5 && [0, hl - 1, 1 - hl].some(cc => { const [x, z] = W(hd + 2.5, cc); return segD(x, z, R[q], R[q + 1], R[q + 2], R[q + 3]) < hw + 1; })) nr = true; } }
  }
  if (bv) bad.bldgVertex++; if (bp) bad.bldgPoint++; if (rd) bad.road++; if (!nr) bad.noNearRoad++;
}
for (const [k, v] of Object.entries(bad)) assert.equal(v, 0, `${v} sites fail ${k}`);
// 3. 충전 칸: 차 사각형(가운데 EV_CAR_X, 칸 z, 길이 4.5가 x 방향) 판 안, 충전기(−3.1, z + 0.55, 0.55 x 0.38), 차 막이(−2.7, 0.3 x 1.6), 지붕 기둥(−3.5, ±4.6) 안 겹침
const ov = (a, c) => Math.abs(a[0] - c[0]) * 2 < a[2] + c[2] && Math.abs(a[1] - c[1]) * 2 < a[3] + c[3];
for (const kd of [2, 3]) {
  const [hl, hd] = EV_HALF[kd], cars = EV_BAYS[kd].map(z => [EV_CAR_X, z, 4.5, 1.78]);
  const F = EV_BAYS[kd].flatMap(z => [[-3.1, z + 0.55, 0.55, 0.38], [-2.7, z, 0.3, 1.6]]).concat(kd === 3 ? [[-3.5, -4.6, 0.3, 0.3], [-3.5, 4.6, 0.3, 0.3]] : []);
  cars.forEach((r, i) => {
    assert.ok(!F.some(f => ov(r, f)), `EV ${kd}: car ${i} clear of chargers, wheel stops, columns`);
    assert.ok(Math.abs(r[0]) + 2.25 <= hd && Math.abs(r[1]) + 0.89 <= hl, `EV ${kd}: car ${i} on the pad`);
    cars.forEach((q, j) => j > i && assert.ok(!ov(r, q), 'neighbouring cars clear'));
  });
}
const dec = decodeFuel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
assert.equal(dec.n, N); assert.equal(D, 7);
for (let i = 0; i < N; i++) assert.equal(dec.s[i * D + 6], S[i].ev ? (S[i].k & 1 ? 3 : 2) : 0, 'decoded kind');
// 4. 런타임
globalThis.fetch = async url => {
  const fp = 'public/' + String(url).replace(/^\.?\//, '');
  if (fs.existsSync(fp)) { const bb = fs.readFileSync(fp); return { ok: true, json: async () => JSON.parse(bb), arrayBuffer: async () => bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) }; }
  return { ok: false, status: 404 };
};
const THREE = await import('../src/three-ns.js');
const st = EV.find(s => (s.cb & 3) === 2 && !all.some(t => t !== s && Math.hypot(t.x - s.x, t.z - s.z) < 1500));
assert.ok(st, 'an isolated EV site with two cars');
let terrain = false;
globalThis.__game = { streamer: { hasTerrainAt: () => terrain }, heightAt: () => 12, coverAt: () => 0 };
const scene = new THREE.Scene(), { createHanWater } = await import('../public/hanriver/han-water.js'), hw = createHanWater({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 100 && !(globalThis.__game.fuelStationsOsm?.stations && globalThis.__game.fuelStations?.stations); k++) await new Promise(r => setTimeout(r, 20));
const api = globalThis.__game.fuelStationsOsm;
assert.equal(api?.stations, N, 'OSM set loaded through han-water.js');
assert.equal(globalThis.__game.fuelStations.stations, OLD.length, 'sign set unchanged');
const P = new THREE.Vector3(st.x + 20, 0, st.z), tick = async tod => { for (let k = 0; k < 4; k++) { hw.update(1.1, P, tod); await new Promise(r => setTimeout(r, 10)); } return api.mesh.count; };
assert.equal(await tick('day'), 0, 'nothing before terrain');
terrain = true;
assert.equal(await tick('day'), 3, 'day: charging bays + 2 cars');
const kinds = api.mesh.geometry.getAttribute('iKind');
assert.equal(kinds.getX(0), st.k & 1 ? 3 : 2, 'bay instance kind'); assert.equal(kinds.getX(1), 1, 'car instance kind');
const M = new THREE.Matrix4(), V = new THREE.Vector3(), Qr = new THREE.Quaternion(), Sx = new THREE.Vector3();
api.mesh.getMatrixAt(1, M); M.decompose(V, Qr, Sx);
const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(Qr), toward = new THREE.Vector3(-Math.cos(st.yaw), 0, Math.sin(st.yaw));
assert.ok(fwd.dot(toward) > 0.99, 'car nose toward the charger (model -x)');
assert.ok(Math.hypot(V.x - st.x, V.z - st.z) < 6 && Math.abs(V.y - 12.12) < 0.01, 'car on the pad');
assert.equal(await tick('night'), 1, 'night: bays only');
assert.equal(scene.children.filter(o => o.name === 'fuel-stations-osm').length, 1, 'one OSM instanced mesh');
assert.equal(scene.children.filter(o => o.name === 'fuel-stations').length, 1, 'sign mesh still one');
hw.dispose();
assert.ok(!scene.children.some(o => o.name === 'fuel-stations-osm'), 'disposed');
console.log(`[PASS] regional-osm-fuel-ev | ${FU.length} more fuel forecourts, ${EV.length} roadside EV sites (${EV.filter(s => s.k & 1).length} with canopy), 0 overlaps; runtime day 3 / night 1`);
