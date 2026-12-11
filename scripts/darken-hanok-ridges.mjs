#!/usr/bin/env node
// 한옥마을 히어로 GLB(palace-kr-hanok-*: 전주, 교촌, 하회, 황남)의 흰 양성 용마루를 짙은 기와 단으로 바꿈
// 까닭: scripts/blender/gen_palaces.py는 궁궐식 양성 바름(C_RIDGE_W = 0xe9e5dc)을 모든 용마루 상자 옆면, 추녀,내림마루 띠,
//   담장 마루에 정점색으로 칠함. 궁궐,사찰엔 맞지만 민가 한옥마을에선 gpu-a 촬영(shots-1211-m 2, shots-1212-b 1,
//   전주 한옥마을 35.8150,127.1530)에서 지붕 위 넓고 흰 판, 흰 사선 막대로 보임. 그 자리는 히어로 배제 구역 안이라
//   워커 기와 지붕(giwa-ridges 덮개 대상)은 없고 보이는 지붕은 모두 이 GLB임
// 방법: GLB를 다시 굽지 않고(build/palaces 원본 JSON 없음) EXT_meshopt_compression의 COLOR_0 버퍼 뷰만 해독, 색 교체, 재부호화.
//   위치,법선,UV,인덱스 등 다른 버퍼 뷰 바이트는 그대로 옮김(오프셋만 다시 계산). 궁궐,사찰,경기전 GLB는 그대로
// 쓰기: node scripts/darken-hanok-ridges.mjs   검사: --check (흰 용마루 정점이 남았으면 실패)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public/models/heroes');
export const FILE_RE = /^palace-kr-hanok-[a-z]+-\d+\.glb$/;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
// gen_palaces.py C_RIDGE_W(양성 바름)을 GLB 정점색(선형, unsigned byte normalized)으로
export const WHITE = lin(0xe9e5dc).map(v => Math.round(v * 255));
// 바꿀 색: 짙은 기와 단(용마루 윗면 C_RIDGE_T 0x3e4348보다 조금 밝게, 쌓은 기와 옆면)
export const DARK = lin(0x4a4f55).map(v => Math.round(v * 255));
export const isWhite = (c, i) => Math.abs(c[i] - WHITE[0]) <= 2 && Math.abs(c[i + 1] - WHITE[1]) <= 2 && Math.abs(c[i + 2] - WHITE[2]) <= 2;

export function readGlb(buf) {
  const jl = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  const bl = buf.readUInt32LE(20 + jl), bin = buf.subarray(28 + jl, 28 + jl + bl);
  return { json, bin };
}

// COLOR_0 버퍼 뷰마다 [뷰 번호, 해독한 바이트]
export async function colorViews({ json, bin }) {
  await MeshoptDecoder.ready;
  const out = [];
  for (const m of json.meshes || []) for (const p of m.primitives) {
    const a = json.accessors[p.attributes.COLOR_0];
    if (!a || a.componentType !== 5121 || a.type !== 'VEC4') continue;
    const v = a.bufferView, e = json.bufferViews[v].extensions?.EXT_meshopt_compression;
    if (!e || e.filter && e.filter !== 'NONE' || out.some(o => o[0] === v)) continue;
    const dst = new Uint8Array(e.count * e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(dst, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
    out.push([v, dst, a]);
  }
  return out;
}

const pad4 = n => n + 3 & ~3;
function writeGlb(json, bin) {
  const js = Buffer.from(JSON.stringify(json), 'utf8'), jl = pad4(js.length), bl = pad4(bin.length);
  const out = Buffer.alloc(12 + 8 + jl + 8 + bl);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8);
  out.writeUInt32LE(jl, 12); out.writeUInt32LE(0x4e4f534a, 16); js.copy(out, 20); out.fill(0x20, 20 + js.length, 20 + jl);
  out.writeUInt32LE(bl, 20 + jl); out.writeUInt32LE(0x004e4942, 24 + jl); Buffer.from(bin).copy(out, 28 + jl);
  return out;
}

// 반환 { changed: 바꾼 정점 수, out: 새 GLB(바뀐 게 없으면 null) }
export async function darken(buf) {
  const g = readGlb(buf), views = await colorViews(g);
  let changed = 0;
  const repl = new Map();
  for (const [v, d, a] of views) {
    let n = 0;
    for (let i = 0; i < a.count; i++) {
      const o = (a.byteOffset || 0) + i * 4;
      if (isWhite(d, o)) { d[o] = DARK[0]; d[o + 1] = DARK[1]; d[o + 2] = DARK[2]; n++; }
    }
    if (n) { changed += n; repl.set(v, d); }
  }
  if (!changed) return { changed, out: null };
  await MeshoptEncoder.ready;
  const { json, bin } = g, segs = [];
  json.bufferViews.forEach((bv, v) => {
    const e = bv.extensions?.EXT_meshopt_compression;
    if (!e || e.buffer !== 0) return;
    const bytes = repl.has(v) ? MeshoptEncoder.encodeGltfBuffer(repl.get(v), e.count, e.byteStride, e.mode) : bin.subarray(e.byteOffset, e.byteOffset + e.byteLength);
    segs.push([e, bytes]);
  });
  if (json.bufferViews.some(bv => bv.buffer === 0 && !bv.extensions?.EXT_meshopt_compression)) throw new Error('uncompressed view in buffer 0');
  segs.sort((p, q) => p[0].byteOffset - q[0].byteOffset);
  let off = 0;
  const parts = [];
  for (const [e, bytes] of segs) {
    const at = pad4(off);
    if (at > off) parts.push(new Uint8Array(at - off));
    e.byteOffset = at; e.byteLength = bytes.length; parts.push(bytes); off = at + bytes.length;
  }
  const nb = Buffer.concat(parts.map(p => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
  json.buffers[0].byteLength = nb.length;
  return { changed, out: writeGlb(json, nb) };
}

export const files = () => fs.readdirSync(DIR).filter(f => FILE_RE.test(f)).sort();

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let bad = 0, total = 0;
  for (const f of files()) {
    const fp = path.join(DIR, f), { changed, out } = await darken(fs.readFileSync(fp));
    total += changed;
    if (!changed) continue;
    if (check) { bad++; console.error(`${f}: ${changed} white ridge vertices`); continue; }
    fs.writeFileSync(fp, out);
    console.log(`${f}: ${changed} vertices -> dark tile ridge`);
  }
  if (check && bad) { console.error('run: node scripts/darken-hanok-ridges.mjs'); process.exit(1); }
  console.log(check ? `darken-hanok-ridges --check OK (${files().length} files)` : `done: ${total} vertices`);
}
