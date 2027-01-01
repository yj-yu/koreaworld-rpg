#!/usr/bin/env node
/**
 * 시설 소품 17종(놀이터, 학교 운동장 둘, 시계탑, 주차장, 공중화장실, 주유소 다섯, 코트 넷, 분수 둘)의 세 버전을 만든다.
 *   public/models/X.glb 일반, X-hi.glb 디테일, X-far.glb 멀리. 정점색 한 메시, 텍스처 없음. 원점, 크기, 바닥 자리는 세 버전이 같다.
 *   모양은 scripts/lib/facility-props/, 예산은 design-principle/static-assets/README.md. 치수와 색은 일반형 추정이며 실측이 아니다.
 * 사용: node scripts/gen-facility-props.mjs [--check] [이름 ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Kit } from './lib/facility-props/kit.mjs';
import { playground, clockTower, toilet } from './lib/facility-props/play.mjs';
import { gas } from './lib/facility-props/gas.mjs';
import { schoolYard, parking, tennis, basketball, badminton, soccer } from './lib/facility-props/courts.mjs';
import { fountainRound, fountainRect } from './lib/facility-props/water.mjs';
import { buildGlbBuffer, watermarkGlbBuffer } from './lib/glb-watermark.mjs';

const DIR = path.resolve(import.meta.dirname, '../public/models');
export const PROPS = {
  'apt-playground': playground, 'school-yard': schoolYard, 'school-yard-turf': (m, L) => schoolYard(m, L, true), 'school-clock-tower': clockTower,
  'parking-lot': parking, 'public-toilet': toilet,
  ...Object.fromEntries(['sk', 'gs', 'soil', 'hd', 'etc'].map(k => ['gas-canopy-' + k, (m, L) => gas(m, L, k)])),
  'pitch-tennis': tennis, 'pitch-basketball': basketball, 'pitch-badminton': badminton, 'pitch-soccer': soccer,
  'plaza-fountain-round': fountainRound, 'plaza-fountain-rect': fountainRect,
};
export const LEVELS = [['-far', 900], ['', 3000], ['-hi', 6000]];

export function build(name, L) { const m = new Kit(); PROPS[name](m, L); m.occlude(); return m; }

export function glb(m, name) {
  const V = m.P.length / 3, u8 = Buffer.alloc(V * 4, 255), f32 = a => Buffer.from(new Float32Array(a).buffer);
  if (V > 65535) throw Error(`${name}: ${V} vertices`);
  m.C.forEach((c, i) => { u8[(i / 3 | 0) * 4 + i % 3] = Math.round(Math.min(1, Math.max(0, c)) * 255); });
  const idx = Buffer.from(new Uint16Array(m.I).buffer), parts = [f32(m.P), f32(m.N), u8, Buffer.concat([idx, Buffer.alloc(-idx.length & 3)])], ext = f => [0, 1, 2].map(k => { let v = m.P[k]; for (let i = k; i < m.P.length; i += 3) v = f(v, m.P[i]); return Math.fround(v); });
  let o = 0; const views = parts.map((p, i) => { const v = { buffer: 0, byteOffset: o, byteLength: i === 3 ? idx.length : p.length, target: i === 3 ? 34963 : 34962 }; o += p.length; return v; });
  const json = {
    asset: { version: '2.0', generator: 'gen-facility-props.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'facility', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .85 } }], buffers: [{ byteLength: o }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count: V, type: 'VEC3', min: ext(Math.min), max: ext(Math.max) }, { bufferView: 1, componentType: 5126, count: V, type: 'VEC3' }, { bufferView: 2, componentType: 5121, normalized: true, count: V, type: 'VEC4' }, { bufferView: 3, componentType: 5123, count: m.I.length, type: 'SCALAR' }],
  };
  return watermarkGlbBuffer(buildGlbBuffer(json, Buffer.concat(parts)), `models/${name}.glb`).buffer;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const args = process.argv.slice(2), check = args.includes('--check'), only = args.filter(a => !a.startsWith('--'));
  let bad = 0;
  for (const name of Object.keys(PROPS)) {
    if (only.length && !only.some(o => name.includes(o))) continue;
    const row = LEVELS.map(([suffix, cap], L) => {
      const m = build(name, L), file = path.join(DIR, name + suffix + '.glb'), out = glb(m, name + suffix);
      if (check) { if (!fs.existsSync(file) || !fs.readFileSync(file).equals(out)) bad++; } else fs.writeFileSync(file, out);
      if (m.tris > cap) bad++;
      return `${m.tris}${m.tris > cap ? '!' : ''} (${(out.length / 1024).toFixed(0)} KB)`;
    });
    console.log(name.padEnd(22), 'far', row[0], ' standard', row[1], ' detailed', row[2]);
  }
  if (bad) { console.error(`[gen-facility-props] ${bad} files over budget or out of date`); process.exit(1); }
}
