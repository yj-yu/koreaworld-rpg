// Unpack a meshopt packed cast (people/cast.bin of bikenyc.netlify.app) for garment.py.
// Only the garments are used later. Their authors and licences are listed in docs/ASSETS.md.
// Usage: node scripts/people/unpack_cast.mjs <cast.bin> <output folder>
import fs from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const [source, target] = process.argv.slice(2);
if (!source || !target) throw new Error('usage: unpack_cast.mjs <cast.bin> <output folder>');
await MeshoptDecoder.ready;
fs.mkdirSync(target, { recursive: true });

const file = fs.readFileSync(source);
const start = 4 + file.readUInt32LE(0);
const { members } = JSON.parse(file.subarray(4, start));
const slice = (at, length) => file.subarray(start + at, start + at + length);

for (const m of members) {
  const { name, lo, span, joints, height, female, count } = m;
  const info = { name, lo, span, joints, height, female, count, levels: [] };
  const parts = [];
  let offset = 0;
  const put = (key, bytes) => {
    info[key] = [offset, bytes.length];
    offset += bytes.length;
    parts.push(bytes);
  };
  for (const [key, [at, length]] of Object.entries(m.attributes)) {
    const stride = key === 'position' ? 8 : 4;
    const out = new Uint8Array(count * stride);
    MeshoptDecoder.decodeVertexBuffer(out, count, stride, slice(at, length));
    put(key, out);
  }
  m.levels.forEach(([indices, at, length], i) => {
    const out = new Uint8Array(indices * 4);
    MeshoptDecoder.decodeIndexBuffer(out, indices, 4, slice(at, length));
    put(`i${i}`, out);
  });
  fs.writeFileSync(`${target}/${name}.json`, JSON.stringify(info));
  fs.writeFileSync(`${target}/${name}.bin`, Buffer.concat(parts));
}
