// The plaster bays of the Seoul temples were white like a palace. Temple halls and quarters are washed in yellow ochre
// between the red posts (seen in photographs of Hwagyesa; for the other temples the same wash is an estimate).
// Only the vertex colour of the bays changes: same shape, same draws. gen_palaces.py has the same colour for new builds.
// node scripts/patches/temple-ochre-walls.mjs [--write]
import fs from 'node:fs';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const DIR = new URL('../../public/models/heroes/', import.meta.url), WRITE = process.argv.includes('--write');
const linear = hex => [16, 8, 0].map(s => { const c = (hex >> s & 255) / 255; return Math.round(255 * (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); });
const OLD = linear(0xf2ead9), OCHRE = linear(0xd2a455);

let files = 0;
for (const name of fs.readdirSync(DIR).filter(f => f.startsWith('palace-temple-') && f.endsWith('.glb'))) {
  const url = new URL(name, DIR), file = fs.readFileSync(url), size = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + size)), bin = file.subarray(28 + size);
  const replaced = new Map();
  let walls = 0;
  for (const primitive of gltf.meshes.flatMap(m => m.primitives)) {
    if (gltf.materials[primitive.material].name !== 'Palace_Atlas') continue;
    const accessor = gltf.accessors[primitive.attributes.COLOR_0], packed = gltf.bufferViews[accessor.bufferView].extensions.EXT_meshopt_compression;
    const colours = new Uint8Array(packed.count * packed.byteStride);
    MeshoptDecoder.decodeGltfBuffer(colours, packed.count, packed.byteStride, bin.subarray(packed.byteOffset ?? 0, (packed.byteOffset ?? 0) + packed.byteLength), packed.mode, packed.filter);
    for (let i = 0; i < colours.length; i += packed.byteStride) {
      if (OLD.some((v, k) => Math.abs(colours[i + k] - v) > 1)) continue;
      colours.set(OCHRE, i);
      walls++;
    }
    replaced.set(packed, MeshoptEncoder.encodeGltfBuffer(colours, packed.count, packed.byteStride, packed.mode));
  }
  if (!walls) continue;
  files++;
  console.log(name, walls, 'wall corners');
  if (!WRITE) continue;
  // Lay the pieces of the file out again in their old order.
  const parts = [], holders = gltf.bufferViews.map(v => v.extensions?.EXT_meshopt_compression ?? v).filter(v => (v.buffer ?? 0) === 0)
    .sort((a, b) => (a.byteOffset ?? 0) - (b.byteOffset ?? 0));
  let at = 0;
  for (const view of holders) {
    const data = Buffer.from(replaced.get(view) ?? bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength));
    const pad = Buffer.alloc(-data.length & 3);
    view.byteOffset = at;
    view.byteLength = data.length;
    parts.push(data, pad);
    at += data.length + pad.length;
  }
  gltf.buffers[0].byteLength = at;
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)]);
  const head = Buffer.alloc(20), chunk = Buffer.alloc(8);
  head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + at, 8); head.writeUInt32LE(json.length, 12); head.write('JSON', 16);
  chunk.writeUInt32LE(at, 0); chunk.write('BIN\0', 4);
  fs.writeFileSync(url, Buffer.concat([head, json, chunk, ...parts]));
}
console.log(files + ' temples with white bays');
