#!/usr/bin/env node
/**
 * gen-shop-alley-props.mjs, 가게 앞, 벽, 골목 소품의 세 버전 GLB를 만든다: X.glb 일반, X-hi.glb 디테일, X-far.glb 멀리.
 *   모양은 scripts/lib/shop-alley/*.mjs. 치수, 바닥, 앞 방향은 예전 모델과 같다. 일반형 예시이며 실측이 아니다(estimated).
 *   세 버전은 모델 함수 하나에서 나와 윤곽과 색이 같다. 삼각형 예산: design-principle/static-assets/README.md 2장.
 * 사용: node scripts/gen-shop-alley-props.mjs [--out 폴더] [--only 이름]   (만든 뒤 node scripts/watermark-assets.mjs --all, node scripts/prop-levels.mjs)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Kit } from '../public/props/shop-alley-kit.js';
import { villa, awning, conv, canopy } from './lib/shop-alley/fronts.mjs';
import { aptGate, hanokGate } from './lib/shop-alley/gates.mjs';
import { bags3, bags2, bags3m, bags2m, clothesBin, recycling, wallAc } from './lib/shop-alley/alley.mjs';

const S = [500, 1000, 150], M = [1000, 2000, 300], L = [3000, 6000, 900];                       // 일반, 디테일, 멀리
export const PROPS = {
  'villa-stair-entry': [villa, L], 'commercial-awning': [awning, L], 'seoul-convenience-front': [conv, L], 'building-glass-canopy': [canopy, L],
  'apt-gate': [aptGate, L], 'hanok-gate': [hanokGate, L], 'recycling-bins': [recycling, L],
  'alley-bags-3': [bags3, M], 'alley-bags-2': [bags2, M], 'alley-bags-3m': [bags3m, M], 'alley-bags-2m': [bags2m, M], 'clothes-bin': [clothesBin, M], 'wall-ac-unit': [wallAc, M],
};
export const SUFFIX = ['-far', '', '-hi'];
export function build(name, lv) { const k = new Kit(lv); PROPS[name][0](k); return k; }

/** glTF 2.0 바이너리: float 위치, 법선, 16비트 색(선형), 색인. extra: 정점마다 float 하나(_NAME) */
export function glb(name, { P, N, C, X, I }, extra) {
  const V = P.length / 3, col = new Uint16Array(V * 4); for (let i = 0; i < V; i++) { for (let c = 0; c < 3; c++) col[i * 4 + c] = Math.round(Math.min(1, Math.max(0, C[i * 3 + c])) * 65535); col[i * 4 + 3] = 65535; }
  const pos = new Float32Array(P), idx = new Uint16Array(I), parts = [pos, new Float32Array(N), col, ...extra ? [new Float32Array(X)] : [], idx].map(a => Buffer.from(a.buffer)), pad = (b, v = 0) => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4, v)]) : b;
  if (V > 65535) throw Error(name + ': too many vertices');
  let o = 0; const views = parts.map((b, i) => { const v = { buffer: 0, byteOffset: o, byteLength: b.length, target: i === parts.length - 1 ? 34963 : 34962 }; o += pad(b).length; return v; });
  const mm = f => [0, 1, 2].map(k => { let m = pos[k]; for (let i = k; i < pos.length; i += 3) m = f(m, pos[i]); return m; });
  const acc = [{ componentType: 5126, count: V, type: 'VEC3', min: mm(Math.min), max: mm(Math.max) }, { componentType: 5126, count: V, type: 'VEC3' }, { componentType: 5123, normalized: true, count: V, type: 'VEC4' }, ...extra ? [{ componentType: 5126, count: V, type: 'SCALAR' }] : [], { componentType: 5123, count: I.length, type: 'SCALAR' }].map((a, i) => ({ bufferView: i, ...a }));
  const js = pad(Buffer.from(JSON.stringify({
    asset: { version: '2.0', generator: 'gen-shop-alley-props.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Asset' }],
    meshes: [{ name: 'Asset', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2, ...extra ? { [extra]: 3 } : {} }, indices: acc.length - 1, material: 0 }] }],
    materials: [{ name: 'AssetPBR', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .7 } }], accessors: acc, bufferViews: views, buffers: [{ byteLength: o }],
  })), 0x20), bin = Buffer.concat(parts.map(b => pad(b))), h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8); h.writeUInt32LE(js.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  t.writeUInt32LE(bin.length, 0); t.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, js, t, bin]);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const out = path.resolve(arg('--out') || path.join(import.meta.dirname, '../public/models')), only = arg('--only');
  fs.mkdirSync(out, { recursive: true });
  for (const name in PROPS) if (!only || only === name) {
    const row = [1, 2, 0].map(lv => { const k = build(name, lv), b = glb(name, k.pack()); fs.writeFileSync(path.join(out, name + SUFFIX[lv] + '.glb'), b); return [k.tris, b.length]; }), cap = PROPS[name][1];
    console.log(name.padEnd(26), 'std/hi/far', row.map(([t], i) => t + (t > cap[i] ? '!' : '')).join(' / '), ' KB', row.map(r => (r[1] / 1024).toFixed(0)).join(' / '));
  }
}
