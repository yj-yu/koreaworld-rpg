// Writes models made with public/app-ext/prop-shape.js as .glb files in their three versions.
import fs from 'node:fs';
import { build } from '../../../public/app-ext/prop-shape.js';
export * from '../../../public/app-ext/prop-shape.js';

export const LEVELS = [['hi', '-hi'], ['std', ''], ['far', '-far']];

export function glb({ P, N, C, I }, name) {
  const n = P.length / 3, color = new Uint16Array(n * 4).fill(65535);
  for (let i = 0; i < n * 3; i++) color[(i / 3 | 0) * 4 + i % 3] = Math.round(Math.min(1, Math.max(0, C[i])) * 65535);
  const ix = n > 65535 ? new Uint32Array(I) : new Uint16Array(I), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
  const parts = [new Float32Array(P), new Float32Array(N), color, ix].map(a => pad(Buffer.from(a.buffer))), bin = Buffer.concat(parts);
  const ends = f => [0, 1, 2].map(k => { let m = P[k]; for (let i = k; i < P.length; i += 3) m = f(m, P[i]); return Math.fround(m); });
  let at = 0;
  const json = {
    asset: { version: '2.0', generator: 'KO-OP prop kit' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ name: 'prop', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: .8 } }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: parts.map((b, i) => ({ buffer: 0, byteOffset: (at += b.length) - b.length, byteLength: b.length, target: i < 3 ? 34962 : 34963 })),
    accessors: [
      { bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: ends(Math.min), max: ends(Math.max) }, { bufferView: 1, componentType: 5126, count: n, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, normalized: true, count: n, type: 'VEC4' }, { bufferView: 3, componentType: n > 65535 ? 5125 : 5123, count: I.length, type: 'SCALAR' },
    ],
  };
  let text = JSON.stringify(json); while (Buffer.byteLength(text) % 4) text += ' ';
  const chunk = (type, b) => { const h = Buffer.alloc(8); h.writeUInt32LE(b.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, b]); };
  const body = Buffer.concat([chunk(0x4e4f534a, Buffer.from(text)), chunk(0x004e4942, bin)]), head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + body.length, 8);
  return Buffer.concat([head, body]);
}

// Writes the three files of a prop and returns their triangle counts.
export function writeProp(dir, name, model) {
  return LEVELS.map(([, tag], level) => {
    const m = build(model, level);
    fs.writeFileSync(`${dir}/${name}${tag}.glb`, glb(m, name));
    return m.I.length / 3;
  });
}
