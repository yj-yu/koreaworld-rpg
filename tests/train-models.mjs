// 가까이서 보는 철도 차량(props-ext/train-models.js)과 역 안 열차 겉모습(metro/metro-shell.js)
//   모양이 비지 않고, 값이 유한하고, 법선 길이가 1이고, 한국 차량 한계 안에 있는지 본다.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MODELS, carData } from '../public/props-ext/train-models.js';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { exterior } from '../public/metro/metro-shell.js';
import { cabEye, drivingCab, expressSeat, saloon } from '../public/metro/metro-coach.js';
import { unpackCars, withDetail } from '../public/app-ext/north-world.js';
import { decoder } from '../public/app-ext/pyongyang.js';

function sound(name, d) {
  const n = d.position.length / 3;
  assert.ok(n > 40, name + ' has a real shape');
  for (const k of ['position', 'normal', 'color']) assert.ok(d[k].every(Number.isFinite), name + ' ' + k);
  for (let i = 0; i < n; i++) { const l = Math.hypot(d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]); assert.ok(Math.abs(l - 1) < .01, `${name} normal ${i} = ${l}`); }
  assert.ok(d.index.every(i => i < n), name + ' index');
}
// 서울 거리에서 보는 도시철도 차: 노선 번호와 색을 이름으로 받고, 제3궤조 노선은 집전장치가 없다. 습판은 전차선(레일 위 4.98 m)에 닿는다
{
  const top = d => d.position.reduce((m, v, i) => i % 3 === 1 ? Math.max(m, v) : m, 0);
  for (const tag of ['cityHead@2,00a84d,1', 'cityTail@,77c4a3,1']) { const d = carData(tag); sound(tag, d); assert.ok(Math.abs(top(d) - 4.98) < .02, `${tag} ${top(d)}`); assert.ok(d.index.length / 3 < 8200, tag + ' street budget'); }
  assert.ok(top(carData('cityBoth@,509f22,0')) < 4.1); assert.notDeepEqual(carData('cityHead@2,00a84d,1').color, carData('cityHead@2,0052a4,1').color);
}
let tris = 0;
for (const name of Object.keys(MODELS)) {
  const d = carData(name); sound(name, d); tris += d.index.length / 3;
  let w = 0, lo = 9, hi = -9;
  for (let i = 0; i < d.position.length; i += 3) { w = Math.max(w, Math.abs(d.position[i])); lo = Math.min(lo, d.position[i + 1]); hi = Math.max(hi, d.position[i + 1]); }
  assert.ok(w < 1.85, `${name} half width ${w.toFixed(2)} m`);
  assert.ok(lo > -.06, `${name} below the rail top: ${lo.toFixed(2)} m`);
  assert.ok(hi < 6.6, `${name} height ${hi.toFixed(2)} m`);
  // 먼 거리용 모델은 삼각형이 4분의 1도 안 되지만 길이, 폭, 지붕 높이가 이어진다
  const f = carData(name, 'lite'), box = e => { const b = [0, 1, 2].map(() => [9e9, -9e9]); for (let i = 0; i < e.position.length; i++) { const q = b[i % 3], v = e.position[i]; q[0] = Math.min(q[0], v); q[1] = Math.max(q[1], v); } return b; };
  // 디테일한 버전, 일반 버전, 멀리 있는 버전: 크기는 같고 삼각형만 다르다
  const x = carData(name, 'fine'); sound(name + ' fine', x); assert.ok(x.index.length > d.index.length * 1.5 && x.index.length / 3 < 4e4, `${name} fine ${x.index.length / 3}`);
  { const A = box(x), B = box(d); for (const j of [0, 1, 2]) for (const e of [0, 1]) assert.ok(Math.abs(A[j][e] - B[j][e]) < .08, `${name} fine size ${j}`); }
  assert.ok(d.index.length / 3 < 2e4 && f.index.length / 3 < 3e3, `${name} budget ${d.index.length / 3} / ${f.index.length / 3}`);
  sound(name + ' lite', f); assert.ok(f.index.length < d.index.length * .25, `${name} lite ${f.index.length / 3} of ${d.index.length / 3} triangles`);
  const A = box(d), B = box(f); for (const j of [0, 2]) for (const e of [0, 1]) assert.ok(Math.abs(A[j][e] - B[j][e]) < .25, `${name} lite size ${j} ${A[j][e].toFixed(2)} ${B[j][e].toFixed(2)}`);
}
const metal = new THREE.MeshStandardMaterial(), glass = metal.clone(), lamps = metal.clone();
for (const express of [false, true]) { const count = {}; for (const level of ['fine', 'normal', 'lite']) {
  const g = new THREE.Group(); exterior(THREE, g, { express, band: 0x285386, keyline: 0xb2bcc2 }, { metal, glass, lamps }, level);
  assert.deepEqual(g.children.map(m => m.name), express ? ['express-nose', 'express-windscreen', 'express-lamps'] : ['metro-train-shell']);
  for (const m of g.children) {
    const a = m.geometry.attributes; sound(m.name, { position: a.position.array, normal: a.normal.array, color: a.color.array, index: m.geometry.index.array });
    assert.equal(a.uv.count, a.position.count); m.geometry.computeBoundingBox();
  }
  // 운전석에서 볼 때는 고속열차 코를 그리지 않는다: 앞 유리 아래 코와 가운데 기둥은 목록 끝에 모아 둔다
  assert.equal(g.children[0].userData.bonnet > 0, express);
  if (express) { const s = g.children[0], a = s.geometry.attributes.position.array, i = s.geometry.index.array; let ahead = -9; for (let j = 0; j < s.userData.bonnet; j++) ahead = Math.max(ahead, a[i[j] * 3]); assert.ok(ahead < 19.1, `nose left in the driver's view to ${ahead}`); }
  const b = new THREE.Box3(); for (const m of g.children) b.union(m.geometry.boundingBox);
  // 집전장치 윗면은 metro-tunnel.js의 전차선 3.57 m(바닥 기준) 바로 아래, 터널 천장 3.8 m보다 낮다
  assert.ok(b.min.y > -1.02 && b.max.y > 3.5 && b.max.y < 3.58, `express ${express} y ${b.min.y.toFixed(2)}~${b.max.y.toFixed(2)}`);
  assert.ok(Math.max(b.max.z - 1.7, 1.7 - b.min.z) < 1.75, 'clear of the platform');
  assert.ok(Math.max(b.max.x, -b.min.x) < 20.5, 'length');
  count[level] = g.children[0].geometry.index.count / 3;
} assert.ok(count.fine > count.normal * 1.2 && count.lite < count.normal * .4, `express ${express} levels ${JSON.stringify(count)}`); }
// 객실 안과 운전실: 값이 유한하고, 통로가 비어 있고, 운전대가 기관사 눈보다 낮다
{
  const parts = m => { const a = m.geometry.attributes; sound(m.name, { position: a.position.array, normal: a.normal.array, color: a.color.array, index: m.geometry.index.array }); m.geometry.computeBoundingBox(); return m.geometry.index.count / 3; };
  const seats = expressSeat(THREE, metal, 0x35517a), one = parts(seats), box = seats.geometry.boundingBox, at = new THREE.Matrix4(), p = new THREE.Vector3();
  assert.equal(seats.count, 48); assert.ok(one * seats.count < 17000, `express seats ${one}`);
  for (let i = 0; i < seats.count; i++) { // 2+2 좌석: 통로 폭 0.8 m 이상, 바깥벽 안쪽
    seats.getMatrixAt(i, at); p.setFromMatrixPosition(at); const z = Math.abs(p.z - 1.7);
    assert.ok(z + box.min.z > .4 && z + box.max.z < 1.4, `seat ${i} at ${z}`);
  }
  for (const brand of ['ktx', undefined]) { const n = parts(saloon(THREE, metal, { brand, accent: 0x155194 })); assert.ok(n < 9500, `saloon ${brand} ${n}`); }
  for (const express of [false, true]) {
    const g = new THREE.Group(), cab = drivingCab(THREE, g, metal, { express }), eye = cabEye(express); g.updateMatrixWorld(true);
    assert.ok(parts(g.children[0]) < 4000); g.position.z = -1.7; g.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(eye.x, eye.y, eye.z), new THREE.Vector3(1, -.1, 0).normalize());
    assert.equal(ray.intersectObject(g, true).length, 0, 'the desk stays below the track ahead');
    for (let i = 0; i < 40; i++) cab.drive(i * .2); const push = cab.drive(8); for (let i = 0; i < 40; i++) cab.drive(8 - i * .2); const pull = cab.drive(0);
    assert.ok(push > .5 && pull < -.5, 'the handle follows power and brake');
  }
}
// 북한 차량: 디테일, 일반, 멀리 세 버전이 한 목록으로 묶이고 예산 안에 있다. 화차에 싣는 짐처럼 이미 가벼운 부품은 같을 수 있다
const pack = (name, delta) => { const i = inflateRawSync(readFileSync(new URL(`../public/north/${name}.bin`, import.meta.url))), b = i.buffer.slice(i.byteOffset, i.byteOffset + i.byteLength); return delta ? unpackCars(b) : b; };
for (const [name, delta] of [['rail-cars', true], ['tram-cars', true], ['trolley-cars', false], ['hamhung-trolley-cars', false]]) {
  const { directory, geo } = withDetail(decoder, pack(name + '-detail', delta))(THREE, pack(name, delta));
  for (const [key, p] of directory) {
    const n = Object.fromEntries(['fine', 'near', 'far'].map(k => { const g = geo(p[k]), a = g.attributes.position; assert.equal(a.count, p[k][1]); assert.ok(a.array.every(Number.isFinite)); return [k, a.count / 3]; }));
    assert.ok(n.fine >= n.near && n.near >= n.far && n.fine < 4e4 && n.near < 2e4 && n.far < 6e3, `${name} ${key} ${JSON.stringify(n)}`);
  }
  assert.equal(withDetail(decoder, null), decoder);
}
console.log(`[PASS] train models: ${Object.keys(MODELS).length} near cars (${tris} triangles) and both station trains and the North Korean cars hold their three versions, size, normals and index`);
