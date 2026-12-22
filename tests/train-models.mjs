// 가까이서 보는 철도 차량(props-ext/train-models.js)과 역 안 열차 겉모습(metro/metro-shell.js)
//   모양이 비지 않고, 값이 유한하고, 법선 길이가 1이고, 한국 차량 한계 안에 있는지 본다.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MODELS, carData } from '../public/props-ext/train-models.js';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { exterior } from '../public/metro/metro-shell.js';
import { unpackCars, withDetail } from '../public/app-ext/north-world.js';
import { decoder } from '../public/app-ext/pyongyang.js';

function sound(name, d) {
  const n = d.position.length / 3;
  assert.ok(n > 40, name + ' has a real shape');
  for (const k of ['position', 'normal', 'color']) assert.ok(d[k].every(Number.isFinite), name + ' ' + k);
  for (let i = 0; i < n; i++) { const l = Math.hypot(d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]); assert.ok(Math.abs(l - 1) < .01, `${name} normal ${i} = ${l}`); }
  assert.ok(d.index.every(i => i < n), name + ' index');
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
  const b = new THREE.Box3(); for (const m of g.children) b.union(m.geometry.boundingBox);
  assert.ok(b.min.y > -1.02 && b.max.y < 3.05, `express ${express} y ${b.min.y.toFixed(2)}~${b.max.y.toFixed(2)}`);
  assert.ok(Math.max(b.max.z - 1.7, 1.7 - b.min.z) < 1.75, 'clear of the platform');
  assert.ok(Math.max(b.max.x, -b.min.x) < 20.5, 'length');
  count[level] = g.children[0].geometry.index.count / 3;
} assert.ok(count.fine > count.normal * 1.2 && count.lite < count.normal * .4, `express ${express} levels ${JSON.stringify(count)}`); }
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
