// Preserve both draw ranges and the original index order. Only pack vertex
// bytes. Check the result with the decoder shipped to players.
import { MeshoptEncoder } from 'meshoptimizer';
import { MeshoptDecoder } from '../../public/lib/meshopt_decoder.js';
import { buildGlbBuffer, parseGlbBuffer } from './glb-watermark.mjs';

// Every landmark that the game's own loader opens uses the web delivery codec: the loader has the decoder
// (src/landmarks/index.js getGltfLoader), the bytes come back exactly, and the build checks each model. On disk the
// 2,863 models take 647 MB instead of 1,077 MB, and 308 MB instead of 343 MB as a host sends them (gzip).
// Source GLBs, PC authoring inputs and the contribution checks keep their plain views.
// These are also opened by a loader without the decoder, and stay plain (tests/hero-vertex-pack.mjs looks for more):
//   busan-oryukdo-lighthouse.glb  public/coast/placed-model.js, in the scenery worker
export const plainHeroes = new Set(['busan-oryukdo-lighthouse.glb']);
// The first eight, compared picture by picture when the codec came. A failure on one of them stops the build.
export const deliveryHeroes = new Set([
  'arts-daejeon-center.glb', 'arts-sejong-center.glb', 'busan-mangmi-culture-factory.glb',
  'cablecar-chuncheon-samaksan.glb', 'gunsan-wolmyeong-stadium.glb',
  'sejong-presidential-archives.glb', 'station-city-andong.glb', 'ulsan-museum.glb',
]);

export async function packHeroVertices(source) {
  const { json, bin, wasGzip } = parseGlbBuffer(source);
  const key = 'EXT_meshopt_compression';
  if (json.extensionsRequired?.includes(key)) return source;
  if (wasGzip || json.buffers.length !== 1 || json.buffers[0].uri ||
      json.bufferViews.some(v => v.buffer !== 0 || v.extensions)) throw Error('Expected plain, embedded views');
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

  // Keep bufferView IDs and all non-vertex data in their original order.
  // Compressed views point to distinct ranges in one virtual decoded buffer.
  const parts = [];
  const offset = v => v.byteOffset ?? 0;
  let read = 0, write = 0, decoded = 0;
  for (const view of [...json.bufferViews].sort((a, b) => offset(a) - offset(b))) {
    const start = offset(view), { byteLength, byteStride } = view;
    const end = start + byteLength;
    if (start < read || byteLength < 1 || end > bin.length) throw Error('Invalid or overlapping views');
    parts.push(bin.subarray(read, start));
    write += start - read;
    read = end;
    const input = bin.subarray(start, end);
    if (view.target !== 34962 || !byteStride) {
      view.byteOffset = write;
      parts.push(input);
      write += byteLength;
      continue;
    }

    const count = byteLength / byteStride, mode = 'ATTRIBUTES';
    if (start % 4 || byteStride < 4 || byteStride > 252 || byteStride % 4 ||
        !Number.isInteger(count)) throw Error('Invalid vertex data');
    const bytes = MeshoptEncoder.encodeGltfBuffer(input, count, byteStride, mode);
    const check = Buffer.alloc(byteLength);
    MeshoptDecoder.decodeGltfBuffer(check, count, byteStride, bytes, mode);
    if (!input.equals(check)) throw Error('Vertex round trip failed');
    view.extensions = { [key]: { buffer: 0, byteOffset: write, byteLength: bytes.length, byteStride, count, mode } };
    view.buffer = 1;
    view.byteOffset = decoded;
    decoded += byteLength;
    const pad = (4 - bytes.length % 4) % 4;
    parts.push(bytes, Buffer.alloc(pad));
    write += bytes.length + pad;
  }
  if (!decoded || write >= read) return source;
  parts.push(bin.subarray(read));
  json.buffers[0].byteLength -= read - write;
  json.buffers.push({ byteLength: decoded, extensions: { [key]: { fallback: true } } });
  (json.extensionsUsed ??= []).push(key);
  (json.extensionsRequired ??= []).push(key);
  const packed = buildGlbBuffer(json, Buffer.concat(parts));
  return packed.length < source.length ? packed : source;
}
