#!/usr/bin/env node
// Packs the shapes of Gwangjang Market for the download (EXT_meshopt_compression): points in drawing order, 20 bytes each, then the triangles.
//   node scripts/pack-gwangjang-market.mjs IN.glb public/models/markets/gwangjang.glb      (IN.glb: scripts/blender/gwangjang_market.py)
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
const [from, to] = process.argv.slice(2), b = readFileSync(from), n = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [], views = []; let at = 0, full = 0;
const add = (raw, count, stride, mode, packed, target) => { views.push({ buffer: 1, byteOffset: full, byteLength: raw, ...(mode === 'ATTRIBUTES' && { byteStride: stride }), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: at, byteLength: packed.length, byteStride: stride, mode, count } } }); const pad = -packed.length & 3; out.push(Buffer.from(packed), Buffer.alloc(pad)); at += packed.length + pad; full += raw + (-raw & 3); };
for (const m of J.meshes) {
  const p = m.primitives[0], v = J.bufferViews[J.accessors[p.attributes.POSITION].bufferView], q = J.accessors[p.indices], w = J.bufferViews[q.bufferView], count = J.accessors[p.attributes.POSITION].count, I = new Uint32Array(new Uint16Array(bin.buffer.slice(bin.byteOffset + w.byteOffset, bin.byteOffset + w.byteOffset + q.count * 2)));
  const [remap, unique] = MeshoptEncoder.reorderMesh(I, true, true); if (unique !== count) throw new Error(m.name + ': points without a triangle'); const P = new Uint8Array(count * 20); for (let i = 0; i < count; i++) P.set(bin.subarray(v.byteOffset + i * 20, v.byteOffset + i * 20 + 20), remap[i] * 20);
  add(P.length, count, 20, 'ATTRIBUTES', MeshoptEncoder.encodeVertexBuffer(P, count, 20), 34962); add(q.count * 2, q.count, 2, 'TRIANGLES', MeshoptEncoder.encodeIndexBuffer(new Uint8Array(new Uint16Array(I).buffer), q.count, 2), 34963);
}
J.bufferViews = views; J.buffers = [{ byteLength: at }, { byteLength: full, extensions: { EXT_meshopt_compression: { fallback: true } } }]; for (const k of ['extensionsUsed', 'extensionsRequired']) J[k] = ['KHR_mesh_quantization', 'EXT_meshopt_compression'];
let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + at, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4E4F534A, 16); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x004E4942, 4);
writeFileSync(to, Buffer.concat([head, js, mid, ...out])); console.log(`${to}: ${28 + js.length + at} bytes, was ${b.length}`);
