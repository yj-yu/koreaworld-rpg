// 초경량 glTF 2.0 바이너리(.glb) 지오메트리 추출기 (GLTFLoader 부팅 의존 0, 머티리얼/텍스처 누수 0)
import * as THREE from './three-ns.js';

const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function readAccessor(json, bin, idx) {
  const acc = json.accessors[idx];
  const bv = json.bufferViews[acc.bufferView];
  const comps = TYPE_SIZE[acc.type] || 1;
  const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count * comps;
  const ct = acc.componentType;
  if (ct === 5126) return new Float32Array(bin.buffer, bin.byteOffset + off, count).slice();
  if (ct === 5123) return new Uint16Array(bin.buffer, bin.byteOffset + off, count).slice();
  if (ct === 5125) return new Uint32Array(bin.buffer, bin.byteOffset + off, count).slice();
  if (ct === 5121) return new Uint8Array(bin.buffer, bin.byteOffset + off, count).slice();
  if (ct === 5122) return new Int16Array(bin.buffer, bin.byteOffset + off, acc.count * 4).slice(); // quantized xyz + palette index (stride 8)
  throw new Error(`Unsupported glTF componentType ${ct}`);
}

function split(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB magic');
  const jLen = dv.getUint32(12, true);
  return [JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jLen))), new Uint8Array(buf, 20 + jLen + 8, dv.getUint32(20 + jLen, true))];
}

// EXT_meshopt_compression(scripts/meshopt-lite-glbs.mjs): 번들 밖 디코더(public/lib)로 버퍼 뷰를 풀어 평범한 bin 하나로 만든다
async function unpack(json, bin) {
  const { MeshoptDecoder: M } = await import(/* @vite-ignore */ new URL('lib/meshopt_decoder.js', document.baseURI).href);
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
    const g = new THREE.BufferGeometry();
    let pos = readAccessor(json, bin, p.attributes.POSITION);
    const x = m.extras;
    if (x?.pal) {
      const n = pos.length / 4 * 3, P = new Float32Array(n), C = new Float32Array(n);
      for (let i = 0, v; i < n; i++) v = (i / 3 | 0) * 4, P[i] = pos[v + i % 3] * x.q, C[i] = x.pal[pos[v + 3] * 3 + i % 3];
      pos = P; g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (p.attributes.NORMAL != null) {
      g.setAttribute('normal', new THREE.BufferAttribute(readAccessor(json, bin, p.attributes.NORMAL), 3));
    }
    if (p.attributes.TEXCOORD_0 != null) {
      g.setAttribute('uv', new THREE.BufferAttribute(readAccessor(json, bin, p.attributes.TEXCOORD_0), 2));
    }
    if (p.attributes.COLOR_0 != null) {
      const acc = json.accessors[p.attributes.COLOR_0];
      const raw = readAccessor(json, bin, p.attributes.COLOR_0);
      const comps = TYPE_SIZE[acc.type] || 3;
      const denom = acc.componentType === 5123 ? 65535 : acc.componentType === 5121 ? 255 : 1;
      const rgb = new Float32Array(acc.count * 3);
      for (let i = 0; i < acc.count; i++) {
        rgb[i * 3] = raw[i * comps] / denom;
        rgb[i * 3 + 1] = raw[i * comps + 1] / denom;
        rgb[i * 3 + 2] = raw[i * comps + 2] / denom;
      }
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    }
    if (p.indices != null) g.setIndex(new THREE.BufferAttribute(readAccessor(json, bin, p.indices), 1));
    if (!p.attributes.NORMAL) g.computeVertexNormals();
    g.computeBoundingSphere();
    out[m.name] = g;
  }
  return out;
}

export async function loadGlbGeometries(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GLB HTTP ${res.status}: ${url}`);
  let buf = await res.arrayBuffer();
  // 빌드가 gzip으로 바꿔 둔 GLB(scripts/gzip-lite-glbs.mjs): 1f 8b로 시작하면 풀어서 읽는다
  if (new Uint8Array(buf, 0, 2).join() == '31,139') buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const pre = split(buf);
  return parseGlbGeometries(0, pre[0].extensionsUsed?.includes('EXT_meshopt_compression') ? await unpack(...pre) : pre);
}
