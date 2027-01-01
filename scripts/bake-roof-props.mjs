#!/usr/bin/env node
/**
 * bake-roof-props.mjs, 옥상 소품 여섯 가지를 디테일, 일반, 멀리 세 버전 GLB로 굽는다.
 *   모양 원본: scripts/lib/roof-props/models.mjs. 저층 옥상 살림 여섯 가지는 게임이 public/props/roof-models.js로 바로 만들어 굽지 않는다.
 *   이 여섯 파일은 이제 여기서만 만든다(예전 Blender 생성기 gen_seoul_buildings.py, gen_seoul_urban_details.py를 다시 돌리면 박공 지붕과 광고판이 옛 모양으로 덮이니 다시 굽는다).
 *   X.glb = 일반(원래 이름, 슬롯 순서 유지), X-hi.glb = 디테일, X-far.glb = 멀리. 정점 색 한 덩어리, 텍스처 없음.
 * 사용: node scripts/bake-roof-props.mjs, 이어서 watermark-assets.mjs --all 과 prop-levels.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { MODELS } from './lib/roof-props/models.mjs';

const OUT = path.resolve(import.meta.dirname, '../public/models');
const pad = (b, v = 0) => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4, v)]) : b;

/** 같은 정점을 합치고 GLB로 쓴다 */
export function glb(name, g) {
  const seen = new Map(), P = [], N = [], C = [], I = [];
  for (const i of g.index) {
    const v = [g.position, g.normal, g.color].map(a => a.slice(i * 3, i * 3 + 3).map(x => Math.fround(+x.toFixed(5)))), k = v.join();
    let n = seen.get(k);
    if (n === undefined) { seen.set(k, n = P.length / 3); P.push(...v[0]); N.push(...v[1]); C.push(...v[2]); }
    I.push(n);
  }
  const f32 = a => Buffer.from(new Float32Array(a).buffer), parts = [f32(P), f32(N), f32(C), pad(Buffer.from(new Uint16Array(I).buffer))];
  let o = 0; const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: i < 3 ? b.length : I.length * 2, target: i < 3 ? 34962 : 34963 }; o += b.length; return v; });
  const ext = f => [0, 1, 2].map(k => P.reduce((m, v, i) => i % 3 === k ? f(m, v) : m, f === Math.min ? Infinity : -Infinity)), count = P.length / 3;
  const json = {
    asset: { version: '2.0', generator: 'bake-roof-props.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'roof', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .7 } }],
    buffers: [{ byteLength: o }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count, type: 'VEC3', min: ext(Math.min), max: ext(Math.max) }, ...[1, 2].map(bufferView => ({ bufferView, componentType: 5126, count, type: 'VEC3' })), { bufferView: 3, componentType: 5123, count: I.length, type: 'SCALAR' }],
  };
  const js = pad(Buffer.from(JSON.stringify(json)), 32), head = Buffer.alloc(20), mid = Buffer.alloc(8);
  [0x46546c67, 2, 28 + js.length + o, js.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4)); mid.writeUInt32LE(o, 0); mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, js, mid, ...parts]);
}

if (process.argv[1] === import.meta.filename) for (const [name, make] of Object.entries(MODELS)) {
  const n = [2, 1, 0].map(L => { const g = make(L); fs.writeFileSync(path.join(OUT, name + ['-far', '', '-hi'][L] + '.glb'), glb(name, g)); return g.index.length / 3; });
  console.log(name, 'detailed / standard / far triangles', n.join(' / '));
}
