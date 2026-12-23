// 랜드마크 GLB meshopt 압축 (EXT_meshopt_compression, meshoptimizer MIT, Kapoulkine).
// 원본과 같은 정밀도(위치 16비트, 법선 8비트, UV 16비트)로 다시 양자화하고 정점,인덱스 스트림을 meshopt로 압축한다.
// Pages가 gzip을 한 번 더 씌워도 경복궁 921 KB -> 557 KB, 강남 골목 400 KB -> 117 KB (gzip 기준).
// 공유 텍스처(uri tex/*, scripts/palaces/share-textures.mjs)는 GLB에 넣지 않고 uri 그대로 둔다(landmarks shareTex가 의존).
// 이미 압축된 파일은 건너뛴다. Blender 재생성이나 에셋 루프가 새 GLB를 넣으면 다시 돌린다(압축 안 된 GLB도 그대로 읽힌다).
// 사용: node scripts/compress-heroes.mjs [파일...]   (기본: public/models/heroes/*.glb)
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { NodeIO, Format } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { meshopt, dequantize, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const DIR = path.resolve(import.meta.dirname, '../public/models/heroes');
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => path.join(DIR, f));
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const readJson = b => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
function packGlb(json, bin) {
  const pad = (b, c) => { const n = (4 - (b.length % 4)) % 4; return n ? Buffer.concat([b, Buffer.alloc(n, c)]) : b; };
  const J = pad(Buffer.from(JSON.stringify(json)), 0x20), B = pad(Buffer.from(bin), 0);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + J.length + 8 + B.length, 8);
  const cj = Buffer.alloc(8); cj.writeUInt32LE(J.length, 0); cj.writeUInt32LE(0x4e4f534a, 4);
  const cb = Buffer.alloc(8); cb.writeUInt32LE(B.length, 0); cb.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, cj, J, cb, B]);
}

let before = 0, after = 0, done = 0;
for (const f of files) {
  const src = fs.readFileSync(f), j0 = readJson(src);
  if ((j0.extensionsUsed || []).includes('EXT_meshopt_compression')) continue;
  // Dual-range heroes draw the first standardCount indices on low settings.
  // Reordering or requantizing them also invalidates the source watermark.
  if (j0.nodes?.some(n => Number.isInteger(n.extras?.standardCount))) continue;
  const uris = new Set((j0.images || []).map(i => i.uri).filter(Boolean));
  const doc = await io.read(f);
  // 원본이 이미 KHR_mesh_quantization이면 먼저 풀어야 한다(안 풀면 노드 변환이 겹쳐 형상이 수천 배 커진다)
  // standardCount 뒤의 삼각형은 멀리서 그리지 않는 세부라서 순서를 바꾸면 안 된다(meshopt()는 순서를 바꾼다)
  if (doc.getRoot().listNodes().some(n => n.getExtras().standardCount)) {
    await doc.transform(dequantize(), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 16 }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  } else await doc.transform(dequantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 }));
  const { json, resources } = await io.writeJSON(doc, { format: Format.GLTF });
  // 이미지: 원래 uri였던 것은 uri로, 나머지(내장)는 resources에서 BIN 끝에 붙인다
  const main = json.buffers.findIndex(b => b.uri && resources[b.uri]);
  if (main < 0 || json.buffers.filter(b => b.uri && resources[b.uri]).length !== 1) { console.warn('skip (buffers)', path.basename(f)); continue; }
  let bin = Buffer.from(resources[json.buffers[main].uri]);
  for (const im of json.images || []) {
    if (!im.uri || uris.has(im.uri)) continue;
    const data = Buffer.from(resources[im.uri]); const off = Math.ceil(bin.length / 4) * 4;
    bin = Buffer.concat([bin, Buffer.alloc(off - bin.length), data]);
    json.bufferViews.push({ buffer: main, byteOffset: off, byteLength: data.length }); im.bufferView = json.bufferViews.length - 1; delete im.uri;
  }
  // GLB BIN 청크는 buffers[0]이어야 한다: main을 0번으로 옮기고 참조를 고친다
  const order = [main, ...json.buffers.map((_, i) => i).filter(i => i !== main)], remap = new Map(order.map((o, n) => [o, n]));
  json.buffers = order.map(i => json.buffers[i]); delete json.buffers[0].uri; json.buffers[0].byteLength = bin.length;
  for (const bv of json.bufferViews) { bv.buffer = remap.get(bv.buffer); const m = bv.extensions?.EXT_meshopt_compression; if (m) m.buffer = remap.get(m.buffer); }
  const out = packGlb(json, bin);
  // 검증: 다시 읽혀야 하고 메시,재질 이름이 같아야 한다
  const j1 = readJson(out), names = j => [(j.meshes || []).map(m => m.name).sort().join(), (j.materials || []).map(m => m.name).sort().join()].join('|');
  if (names(j0) !== names(j1)) { console.warn('skip (names changed)', path.basename(f)); continue; }
  if (zlib.gzipSync(out).length >= zlib.gzipSync(src).length * 0.97) continue; // Pages gzip 기준으로 3% 넘게 줄 때만
  fs.writeFileSync(f, out); before += src.length; after += out.length; done++;
}
console.log(`[compress-heroes] ${done} files, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB (raw)`);
