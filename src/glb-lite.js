// 초경량 glTF 2.0 바이너리(.glb) 지오메트리 추출기 (GLTFLoader 부팅 의존 0, 머티리얼/텍스처 누수 0)
import { spent } from './spent.js';
import { steadyBuffer } from './steady-fetch.js';
import { bufferedMeshopt } from './model-module.js';
import * as THREE from './three-ns.js';

const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMP_MAP = { 5126: [Float32Array, 4], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5121: [Uint8Array, 1], 5122: [Int16Array, 2] };

function readAccessor(json, bin, idx) {
  const acc = json?.accessors?.[idx];
  if (!acc) throw new Error(`Missing glTF accessor ${idx}`);
  const bv = json?.bufferViews?.[acc.bufferView];
  if (!bv) throw new Error(`Missing glTF bufferView ${acc.bufferView}`);
  const info = COMP_MAP[acc.componentType];
  if (!info) throw new Error(`Unsupported glTF componentType ${acc.componentType}`);
  const [Ctor, bpe] = info;
  const comps = acc.componentType === 5122 ? 4 : (TYPE_SIZE[acc.type] || 1);
  const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count * comps;
  const byteLen = count * bpe;
  if (!(acc.count >= 0) || off < 0 || off + byteLen > bin.byteLength) {
    throw new Error(`glTF accessor ${idx} out of bounds`);
  }
  const absOff = bin.byteOffset + off;
  if (absOff % bpe !== 0) return new Ctor(bin.slice(off, off + byteLen).buffer);
  return new Ctor(bin.buffer, absOff, count).slice();
}

function split(buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 20) throw new Error('Truncated GLB header');
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB magic');
  if (dv.getUint32(4, true) !== 2) throw new Error('Unsupported GLB version');
  const total = dv.getUint32(8, true);
  if (total < 20 || total > buf.byteLength) throw new Error('Truncated GLB body');
  const jLen = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== 0x4e4f534a || 20 + jLen > buf.byteLength) throw new Error('Invalid GLB JSON chunk');
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jLen)));
  const binOff = 20 + jLen;
  if (binOff === buf.byteLength) return [json, new Uint8Array(0)];
  if (binOff + 8 > buf.byteLength) throw new Error('Truncated GLB BIN header');
  const bLen = dv.getUint32(binOff, true);
  if (dv.getUint32(binOff + 4, true) !== 0x004e4942 || binOff + 8 + bLen > buf.byteLength) throw new Error('Invalid GLB BIN chunk');
  return [json, new Uint8Array(buf, binOff + 8, bLen)];
}

// EXT_meshopt_compression(scripts/meshopt-lite-glbs.mjs): 번들 밖 디코더(public/lib)로 버퍼 뷰를 풀어 평범한 bin 하나로 만든다
async function unpack(json, bin) {
  const { MeshoptDecoder: M } = await bufferedMeshopt();
  await M.ready;
  const out = new Uint8Array(json.buffers[1].byteLength + bin.length); let o = json.buffers[1].byteLength;
  for (const bv of json.bufferViews) {
    const e = bv.extensions?.EXT_meshopt_compression;
    if (e) M.decodeGltfBuffer(out.subarray(bv.byteOffset, bv.byteOffset + e.count * e.byteStride), e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter);
    else { out.set(bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength), o); bv.byteOffset = o; o += bv.byteLength + 3 & ~3; }
  }
  return [json, out];
}

export function parseGlbGeometries(buf, pre) {
  const [json, bin] = pre || split(buf);
  const out = {};
  for (const m of json.meshes || []) {
    const p = m.primitives?.[0];
    if (!p) continue;
    if (p.attributes?.POSITION == null) throw new Error(`glTF mesh ${m.name || ''} missing POSITION`);
    const g = new THREE.BufferGeometry();
    let pos = readAccessor(json, bin, p.attributes.POSITION);
    const x = m.extras;
    if (x?.pal) {
      if (!Number.isFinite(x.q) || pos.length % 4 !== 0) throw new Error('Invalid GLB palette data');
      const n = pos.length / 4 * 3, P = new Float32Array(n), C = new Float32Array(n);
      for (let i = 0, v; i < n; i++) {
        v = (i / 3 | 0) * 4;
        const pi = pos[v + 3] * 3 + i % 3;
        if (pi < 0 || pi >= x.pal.length) throw new Error('GLB palette index out of bounds');
        P[i] = pos[v + i % 3] * x.q;
        C[i] = x.pal[pi];
      }
      spent(pos);
      pos = P; g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    }
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) throw new Error('Non-finite GLB position');
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (p.attributes.NORMAL != null) {
      g.setAttribute('normal', new THREE.BufferAttribute(readAccessor(json, bin, p.attributes.NORMAL), 3));
    }
    if (p.attributes.TEXCOORD_0 != null) {
      g.setAttribute('uv', new THREE.BufferAttribute(readAccessor(json, bin, p.attributes.TEXCOORD_0), 2));
    }
    if (p.attributes.COLOR_0 != null) {
      const acc = json.accessors?.[p.attributes.COLOR_0];
      if (!acc) throw new Error(`Missing glTF accessor ${p.attributes.COLOR_0}`);
      const raw = readAccessor(json, bin, p.attributes.COLOR_0);
      const comps = TYPE_SIZE[acc.type] || 3;
      const denom = acc.componentType === 5123 ? 65535 : acc.componentType === 5121 ? 255 : 1;
      const rgb = new Float32Array(acc.count * 3);
      for (let i = 0; i < acc.count; i++) {
        rgb[i * 3] = raw[i * comps] / denom;
        rgb[i * 3 + 1] = raw[i * comps + 1] / denom;
        rgb[i * 3 + 2] = raw[i * comps + 2] / denom;
      }
      spent(raw);
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    }
    if (p.indices != null) g.setIndex(new THREE.BufferAttribute(readAccessor(json, bin, p.indices), 1));
    if (!p.attributes.NORMAL) g.computeVertexNormals();
    g.computeBoundingSphere();
    out[m.name] = g;
  }
  return out;
}

async function download(url, options) {
  // Models may wait longer than city tiles: nothing else needs their place in the queue.
  let buf = await steadyBuffer(url, options?.signal, { quiet: 20000 });
  // 빌드가 gzip으로 바꿔 둔 GLB(scripts/gzip-lite-glbs.mjs): 1f 8b로 시작하면 풀어서 읽는다
  if (buf.byteLength >= 2 && new Uint8Array(buf, 0, 2).join() == '31,139') {
    const blob = new Blob([buf]);
    buf.transfer?.(0);
    buf = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  return buf;
}
export async function readGlb(buf) {
  const pre = split(buf);
  if (!pre[0].extensionsUsed?.includes('EXT_meshopt_compression')) return parseGlbGeometries(0, pre);
  const plain = await unpack(...pre);
  // Each attribute and index now has its own storage (readAccessor).
  try { return parseGlbGeometries(0, plain); }
  finally { spent(plain[1]); }
}

// A download or a private slice of a props pack has one reader.
// Other users of readGlb may still need their original bytes.
export async function consumeGlb(buf) {
  try { return await readGlb(buf); }
  finally { buf.transfer?.(0); }
}
export const loadGlbGeometries = async (url, options) => consumeGlb(await download(url, options));

// Small models that the build joined into one file (scripts/gzip-lite-glbs.mjs): a list of names and lengths, then the models.
// Returns name => bytes. Each model is handed out once, so the file leaves memory with the last one.
export async function loadGlbPack(url) {
  const buf = await download(url), n = new DataView(buf).getUint32(0, true), left = new Map();
  let at = 4 + n;
  for (const [name, size] of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)))) { left.set(name, [at, size]); at += size; }
  let all = at === buf.byteLength ? buf : (left.clear(), null);
  if (!left.size) { buf.transfer?.(0); all = null; }
  return name => {
    const e = left.get(name);
    if (!e) return null;
    const part = all.slice(e[0], e[0] + e[1]);
    left.delete(name);
    if (!left.size) { all.transfer?.(0); all = null; }
    return part;
  };
}
