#!/usr/bin/env node
// 가까운 시내버스 public/models/seoul-bus.glb. 셔틀버스와 같은 원본(scripts/lib/fleet-bake/buses.js)을 단색 도장, 행선 LED 셋으로 굽는다.
// 형식은 src/glb-lite.js가 읽는 그대로: int16 위치(stride 8)의 네 번째 값이 mesh.extras.pal 색 번호, 법선 없음(꺾인 모서리는 점을 나눠 둔다).
// seoul-bus.glb가 일반 버전, seoul-bus-fine.glb가 중화질 이상에서 25 m 안에 쓰는 디테일 버전이다. 먼 버전은 교통 팩의 "shuttle:default~far".
// 굽고 나서: node scripts/watermark-assets.mjs --file ... --id ...
import fs from 'node:fs';
import { WORLD_STATIC } from './lib/world-static.mjs';
import { setFleetSpecs } from '../src/fleet/specs.js';
setFleetSpecs(WORLD_STATIC.fleetSpecs);
const FleetModels = await import('./lib/fleet-bake/models.js');
for (const [finish, out] of [['city', 'public/models/seoul-bus.glb'], ['city-fine', 'public/models/seoul-bus-fine.glb']]) {
  const g = FleetModels.parkedGeometry('shuttle', finish), P = g.attributes.position.array, N = g.attributes.normal.array, K = g.attributes.color.array;
  const near = (a, b) => Math.abs(a - b) < .004, amber = [224, 138, 30].map(v => (v / 255) ** 2.2);
  let top = 0; for (const v of P) top = Math.max(top, Math.abs(v)); const q = top / 32000;
  const pal = [], palAt = new Map(), seen = new Map(), verts = [], idx = [];
  for (let i = 0; i < P.length / 3; i++) {
    let c = [K[i * 3], K[i * 3 + 1], K[i * 3 + 2]];
    if (c.every((v, k) => near(v, amber[k]))) c = [1, .33, 0]; // 셰이더의 방향지시등 색
    else if (c[0] === c[2] && c[1] < c[0]) c = c.map(v => Math.min(v, .68)); // 도장하지 않는 밝은 부품(셰이더 기준 .69 아래)
    else if (c[0] === c[1] && c[1] === c[2]) c = [1, 1, 1];
    const ck = c.map(v => Math.round(v * 60)).join(); if (!palAt.has(ck)) { palAt.set(ck, pal.length / 3); pal.push(...c.map(v => +v.toFixed(4))); }
    const v = [0, 1, 2].map(k => Math.round(P[i * 3 + k] / q)), n = [0, 1, 2].map(k => Math.round(N[i * 3 + k] * 12)), key = v + '|' + n + '|' + palAt.get(ck);
    if (!seen.has(key)) { seen.set(key, verts.length / 4); verts.push(...v, palAt.get(ck)); } idx.push(seen.get(key));
  }
  const tri = []; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = idx.slice(i, i + 3); if (a !== b && b !== c && a !== c) tri.push(a, b, c); }
  if (pal.length / 3 > 256) throw Error('palette over 256 colours'); if (verts.length / 4 > 65535) throw Error('too many vertices');
  const vb = Buffer.from(new Int16Array(verts).buffer), ib = Buffer.from(new Uint16Array(tri).buffer), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]), bin = Buffer.concat([vb, pad(ib)]);
  const lim = f => [0, 1, 2].map(k => { let m = verts[k]; for (let i = k; i < verts.length; i += 4) m = f(m, verts[i]); return m; });
  const js = { asset: { version: '2.0', generator: 'seoulworld bake-city-bus.mjs' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: 'bus', mesh: 0, translation: [0, 0, 0], scale: [q, q, q] }], meshes: [{ name: 'bus', primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 4 }], extras: { q, pal } }],
    accessors: [{ bufferView: 0, componentType: 5122, count: verts.length / 4, type: 'VEC3', min: lim(Math.min), max: lim(Math.max) }, { bufferView: 1, componentType: 5123, count: tri.length, type: 'SCALAR' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: 8, target: 34962 }, { buffer: 0, byteOffset: vb.length, byteLength: ib.length, target: 34963 }], buffers: [{ byteLength: bin.length }] };
  let jb = Buffer.from(JSON.stringify(js)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]);
  const h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
  fs.writeFileSync(out, Buffer.concat([h, jb, h2, bin]));
  console.log(`${out}: ${tri.length / 3} tris, ${verts.length / 4} verts, ${pal.length / 3} colours, ${28 + jb.length + bin.length} B`);
}
