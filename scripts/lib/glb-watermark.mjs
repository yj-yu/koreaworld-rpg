// Core library for KO-OP dual invisible 3D GLB watermarking (Layer 1 metadata + Layer 2 geometric parity)
// and blind / registry-assisted forensic verification.
// Zero external dependencies beyond Node built-ins and already-installed meshoptimizer.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { BRAND_HINT, words } from '../../public/contribute/asset-checks.mjs';

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;

export const WATERMARK_VERSION = 1;
export const WATERMARK_PROJECT = 'KO-OP';
export const WATERMARK_REPO = 'https://github.com/yj-yu/koreaworld-rpg';
export const WATERMARK_LICENSE = 'CC-BY-SA-4.0';
export const WATERMARK_ATTRIBUTION = 'KO-OP (yj-yu/koreaworld-rpg)';
export const WATERMARK_COPYRIGHT = 'Copyright (c) KO-OP (yj-yu/koreaworld-rpg) | CC-BY-SA-4.0';
export const WATERMARK_DOMAIN = 'KO-OP:yj-yu/koreaworld-rpg:wm:v1:';
export const WATERMARK_SIG_PREFIX = 'KO-OP:sig:v1:';
export const DEFAULT_REGISTRY_REL = 'data/asset-watermark-registry.json';

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

const COMP_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

export function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function bucketDigest(bx, by, bz) {
  return crypto.createHash('sha256').update(`${WATERMARK_DOMAIN}${bx},${by},${bz}`).digest();
}

export function normalizePublicRel(filePath, rootDir = null) {
  let rel = filePath;
  if (rootDir && path.isAbsolute(filePath)) {
    rel = path.relative(rootDir, filePath);
  }
  rel = rel.replace(/\\/g, '/').replace(/^\.\//, '');
  if (rel.startsWith('public/')) rel = rel.slice('public/'.length);
  return rel;
}

export function loadExcludedManifestPaths(rootDir) {
  const excluded = new Set();
  const dir = path.join(rootDir, 'contributions/assets');
  if (!fs.existsSync(dir)) return excluded;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json') || name.startsWith('_')) continue;
    try {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      // The mark declares CC BY-SA. Leave other licences intact, even for original contributions.
      if ((doc.ownWork !== true || (doc.license && doc.license !== WATERMARK_LICENSE)) && Array.isArray(doc.files)) {
        for (const f of doc.files) {
          if (typeof f === 'string') excluded.add(normalizePublicRel(f));
        }
      }
    } catch {
      // Ignore malformed manifest during exclusion scan; validator catches it separately.
    }
  }
  return excluded;
}

export function isExcludedPublicPath(relPublicPath, excludedSet = null) {
  const rel = normalizePublicRel(relPublicPath);
  if (rel === 'models/wall-ac-unit-polyhaven.glb' || rel === 'zones/interior-goods.glb') return true;   // third party, CC0 and CC BY 4.0 (docs/ASSETS.md)
  if (rel.startsWith('models/citizens/')) return true;
  if (rel.startsWith('avatar-assets/')) return true;
  if (rel.startsWith('textures/')) return true;
  if (rel.startsWith('models/heroes/tex/')) return true;
  if (excludedSet && excludedSet.has(rel)) return true;
  return false;
}

export function isUnitArchPath(relPublicPath) {
  const rel = normalizePublicRel(relPublicPath);
  return /^models\/arch\/[^/]+\.glb$/i.test(rel);
}

export function isOwnWorkTargetPath(relPublicPath, excludedSet = null) {
  const rel = normalizePublicRel(relPublicPath);
  if (!rel.endsWith('.glb')) return false;
  if (isExcludedPublicPath(rel, excludedSet)) return false;
  return (
    /^models\/[^/]+\.glb$/i.test(rel) ||
    /^models\/arch\/[^/]+\.glb$/i.test(rel) ||
    /^models\/heroes\/[^/]+\.glb$/i.test(rel) ||
    /^zones\/[^/]+\.glb$/i.test(rel)
  );
}

export function listTargetGlbs(rootDir) {
  const excludedSet = loadExcludedManifestPaths(rootDir);
  const out = [];
  const dirs = ['models', 'models/arch', 'models/heroes', 'zones'];
  for (const d of dirs) {
    const abs = path.join(rootDir, 'public', d);
    if (!fs.existsSync(abs)) continue;
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      if (!ent.isFile() || !ent.name.endsWith('.glb')) continue;
      const rel = `${d}/${ent.name}`;
      if (isOwnWorkTargetPath(rel, excludedSet)) out.push(rel);
    }
  }
  out.sort();
  return out;
}

export function listExcludedThirdPartyGlbs(rootDir) {
  const excludedSet = loadExcludedManifestPaths(rootDir);
  const out = [];
  const walk = (absDir, relPrefix) => {
    if (!fs.existsSync(absDir)) return;
    for (const ent of fs.readdirSync(absDir, { withFileTypes: true })) {
      const abs = path.join(absDir, ent.name);
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(abs, rel);
      else if (ent.isFile() && ent.name.endsWith('.glb') && isExcludedPublicPath(rel, excludedSet)) {
        out.push(rel);
      }
    }
  };
  walk(path.join(rootDir, 'public'), '');
  out.sort();
  return out;
}

export function makeWatermarkId(relPublicPath) {
  const rel = normalizePublicRel(relPublicPath);
  if (BRAND_HINT.test(words(rel))) {
    return 'aid-' + sha256Hex(rel).slice(0, 12);
  }
  return rel;
}

export function computeSignature(id, binBuf) {
  const binHash = sha256Hex(binBuf);
  return sha256Hex(`${WATERMARK_SIG_PREFIX}${id}:${binHash}`).slice(0, 16);
}

export function isGzipBuffer(buf) {
  return buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b;
}

export function parseGlbBuffer(rawBuf) {
  const src = Buffer.isBuffer(rawBuf) ? rawBuf : Buffer.from(rawBuf);
  const wasGzip = isGzipBuffer(src);
  const glb = wasGzip ? zlib.gunzipSync(src) : src;
  if (glb.length < 20 || glb.readUInt32LE(0) !== GLB_MAGIC) {
    throw new Error('Not a binary glTF 2.0 (.glb) buffer');
  }
  const version = glb.readUInt32LE(4);
  if (version !== 2) throw new Error(`Unsupported glTF version ${version}`);
  const jLen = glb.readUInt32LE(12);
  if (glb.readUInt32LE(16) !== CHUNK_JSON) throw new Error('First GLB chunk is not JSON');
  const json = JSON.parse(glb.subarray(20, 20 + jLen).toString('utf8'));
  let bin = Buffer.alloc(0);
  const off = 20 + jLen;
  if (off + 8 <= glb.length && glb.readUInt32LE(off + 4) === CHUNK_BIN) {
    const bLen = glb.readUInt32LE(off);
    bin = Buffer.from(glb.subarray(off + 8, off + 8 + bLen));
  }
  return { wasGzip, json, bin, rawGlb: glb };
}

export function buildGlbBuffer(json, bin, { gzip = false } = {}) {
  let jsBuf = Buffer.from(JSON.stringify(json), 'utf8');
  const jPad = (4 - (jsBuf.length % 4)) % 4;
  if (jPad) jsBuf = Buffer.concat([jsBuf, Buffer.alloc(jPad, 0x20)]);

  let binBuf = Buffer.isBuffer(bin) ? bin : Buffer.from(bin || []);
  const bPad = (4 - (binBuf.length % 4)) % 4;
  if (bPad) binBuf = Buffer.concat([binBuf, Buffer.alloc(bPad, 0x00)]);

  const hasBin = binBuf.length > 0;
  const totalLen = 12 + 8 + jsBuf.length + (hasBin ? 8 + binBuf.length : 0);
  const hdr = Buffer.alloc(12);
  hdr.writeUInt32LE(GLB_MAGIC, 0);
  hdr.writeUInt32LE(2, 4);
  hdr.writeUInt32LE(totalLen, 8);

  const jHdr = Buffer.alloc(8);
  jHdr.writeUInt32LE(jsBuf.length, 0);
  jHdr.writeUInt32LE(CHUNK_JSON, 4);

  let out;
  if (hasBin) {
    const bHdr = Buffer.alloc(8);
    bHdr.writeUInt32LE(binBuf.length, 0);
    bHdr.writeUInt32LE(CHUNK_BIN, 4);
    out = Buffer.concat([hdr, jHdr, jsBuf, bHdr, binBuf]);
  } else {
    out = Buffer.concat([hdr, jHdr, jsBuf]);
  }
  return gzip ? zlib.gzipSync(out, { level: 9 }) : out;
}

// ---------- Matrix & Geometry Helpers ----------

function ident4() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

function mul4(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  }
  return o;
}

function nodeLocalMatrix(n) {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx, (2 * (x * y + z * w)) * sx, (2 * (x * z - y * w)) * sx, 0,
    (2 * (x * y - z * w)) * sy, (1 - 2 * (x * x + z * z)) * sy, (2 * (y * z + x * w)) * sy, 0,
    (2 * (x * z + y * w)) * sz, (2 * (y * z - x * w)) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

function xfPoint(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

function xfDir(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z,
    m[1] * x + m[5] * y + m[9] * z,
    m[2] * x + m[6] * y + m[10] * z,
  ];
}

function invertMat4(m) {
  // General 4x4 affine inversion (column-major, bottom row [0,0,0,1]).
  const a00 = m[0], a01 = m[4], a02 = m[8];
  const a10 = m[1], a11 = m[5], a12 = m[9];
  const a20 = m[2], a21 = m[6], a22 = m[10];
  const det =
    a00 * (a11 * a22 - a12 * a21) -
    a01 * (a10 * a22 - a12 * a20) +
    a02 * (a10 * a21 - a11 * a20);
  if (!Number.isFinite(det) || Math.abs(det) < 1e-18) return null;
  const inv = 1 / det;
  const b00 = (a11 * a22 - a12 * a21) * inv;
  const b01 = (a02 * a21 - a01 * a22) * inv;
  const b02 = (a01 * a12 - a02 * a11) * inv;
  const b10 = (a12 * a20 - a10 * a22) * inv;
  const b11 = (a00 * a22 - a02 * a20) * inv;
  const b12 = (a02 * a10 - a00 * a12) * inv;
  const b20 = (a10 * a21 - a11 * a20) * inv;
  const b21 = (a01 * a20 - a00 * a21) * inv;
  const b22 = (a00 * a11 - a01 * a10) * inv;
  const tx = m[12], ty = m[13], tz = m[14];
  return [
    b00, b10, b20, 0,
    b01, b11, b21, 0,
    b02, b12, b22, 0,
    -(b00 * tx + b01 * ty + b02 * tz),
    -(b10 * tx + b11 * ty + b12 * tz),
    -(b20 * tx + b21 * ty + b22 * tz),
    1,
  ];
}

function collectMeshNodeMatrices(json) {
  const byMesh = new Map();
  const scene = json.scenes?.[json.scene ?? 0];
  const visit = (ni, parent, depth) => {
    const n = json.nodes?.[ni];
    if (!n || depth > 64) return;
    const m = mul4(parent, nodeLocalMatrix(n));
    if (n.mesh != null) {
      if (!byMesh.has(n.mesh)) byMesh.set(n.mesh, []);
      byMesh.get(n.mesh).push(m);
    }
    for (const c of n.children || []) visit(c, m, depth + 1);
  };
  for (const r of scene?.nodes || []) visit(r, ident4(), 0);
  return byMesh;
}

function isAxisAlignedMat4(m) {
  const eps = 1e-9;
  return (
    Math.abs(m[1]) < eps && Math.abs(m[2]) < eps &&
    Math.abs(m[4]) < eps && Math.abs(m[6]) < eps &&
    Math.abs(m[8]) < eps && Math.abs(m[9]) < eps
  );
}

// ---------- BufferView Decoding (Plain + EXT_meshopt_compression) ----------

function decodeBufferViewMap(json, binBuf) {
  const decoded = new Map();
  const bvs = json.bufferViews || [];
  for (let i = 0; i < bvs.length; i++) {
    const bv = bvs[i];
    const ext = bv.extensions?.EXT_meshopt_compression;
    if (ext) {
      const out = new Uint8Array(ext.count * ext.byteStride);
      const src = binBuf.subarray(ext.byteOffset || 0, (ext.byteOffset || 0) + ext.byteLength);
      MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, src, ext.mode, ext.filter);
      decoded.set(i, out);
    } else {
      const off = bv.byteOffset || 0;
      decoded.set(i, new Uint8Array(binBuf.buffer, binBuf.byteOffset + off, bv.byteLength));
    }
  }
  return decoded;
}

function accessorStride(acc, bv) {
  if (bv.byteStride) return bv.byteStride;
  return (TYPE_COMPS[acc.type] || 1) * (COMP_BYTES[acc.componentType] || 4);
}

function readPosAccessorRaw(acc, bv, bvBytes) {
  const dv = new DataView(bvBytes.buffer, bvBytes.byteOffset, bvBytes.byteLength);
  const stride = accessorStride(acc, bv);
  const base = acc.byteOffset || 0;
  const ct = acc.componentType;
  const out = new Float64Array(acc.count * 3);
  for (let i = 0; i < acc.count; i++) {
    const o = base + i * stride;
    if (ct === 5126) {
      out[i * 3] = dv.getFloat32(o, true);
      out[i * 3 + 1] = dv.getFloat32(o + 4, true);
      out[i * 3 + 2] = dv.getFloat32(o + 8, true);
    } else if (ct === 5122) {
      out[i * 3] = dv.getInt16(o, true);
      out[i * 3 + 1] = dv.getInt16(o + 2, true);
      out[i * 3 + 2] = dv.getInt16(o + 4, true);
    } else if (ct === 5123) {
      out[i * 3] = dv.getUint16(o, true);
      out[i * 3 + 1] = dv.getUint16(o + 2, true);
      out[i * 3 + 2] = dv.getUint16(o + 4, true);
    } else {
      throw new Error(`Unsupported POSITION componentType ${ct}`);
    }
  }
  return out;
}

function writePosVertexRaw(acc, bv, bvBytes, vi, x, y, z) {
  const dv = new DataView(bvBytes.buffer, bvBytes.byteOffset, bvBytes.byteLength);
  const stride = accessorStride(acc, bv);
  const o = (acc.byteOffset || 0) + vi * stride;
  const ct = acc.componentType;
  if (ct === 5126) {
    dv.setFloat32(o, x, true);
    dv.setFloat32(o + 4, y, true);
    dv.setFloat32(o + 8, z, true);
  } else if (ct === 5122) {
    dv.setInt16(o, x, true);
    dv.setInt16(o + 2, y, true);
    dv.setInt16(o + 4, z, true);
  } else if (ct === 5123) {
    dv.setUint16(o, x, true);
    dv.setUint16(o + 2, y, true);
    dv.setUint16(o + 4, z, true);
  }
}

function readNormalAccessor(acc, bv, bvBytes) {
  const dv = new DataView(bvBytes.buffer, bvBytes.byteOffset, bvBytes.byteLength);
  const stride = accessorStride(acc, bv);
  const base = acc.byteOffset || 0;
  const ct = acc.componentType;
  const out = new Float64Array(acc.count * 3);
  for (let i = 0; i < acc.count; i++) {
    const o = base + i * stride;
    if (ct === 5126) {
      out[i * 3] = dv.getFloat32(o, true);
      out[i * 3 + 1] = dv.getFloat32(o + 4, true);
      out[i * 3 + 2] = dv.getFloat32(o + 8, true);
    } else if (ct === 5120) {
      out[i * 3] = Math.max(-1, dv.getInt8(o) / 127);
      out[i * 3 + 1] = Math.max(-1, dv.getInt8(o + 1) / 127);
      out[i * 3 + 2] = Math.max(-1, dv.getInt8(o + 2) / 127);
    } else if (ct === 5122) {
      out[i * 3] = Math.max(-1, dv.getInt16(o, true) / 32767);
      out[i * 3 + 1] = Math.max(-1, dv.getInt16(o + 2, true) / 32767);
      out[i * 3 + 2] = Math.max(-1, dv.getInt16(o + 4, true) / 32767);
    }
  }
  return out;
}

function readIndices(acc, bv, bvBytes, fallbackCount) {
  if (!acc) {
    const n = Math.floor(fallbackCount / 3) * 3;
    const out = new Uint32Array(n);
    for (let i = 0; i < n; i++) out[i] = i;
    return out;
  }
  const dv = new DataView(bvBytes.buffer, bvBytes.byteOffset, bvBytes.byteLength);
  const base = acc.byteOffset || 0;
  const ct = acc.componentType;
  const compSz = COMP_BYTES[ct];
  const stride = bv.byteStride || compSz;
  const out = new Uint32Array(acc.count);
  for (let i = 0; i < acc.count; i++) {
    const o = base + i * stride;
    if (ct === 5121) out[i] = dv.getUint8(o);
    else if (ct === 5123) out[i] = dv.getUint16(o, true);
    else if (ct === 5125) out[i] = dv.getUint32(o, true);
  }
  return out;
}

function geomTriKey1mm(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const k0 = `${Math.round(ax * 1000)},${Math.round(ay * 1000)},${Math.round(az * 1000)}`;
  const k1 = `${Math.round(bx * 1000)},${Math.round(by * 1000)},${Math.round(bz * 1000)}`;
  const k2 = `${Math.round(cx * 1000)},${Math.round(cy * 1000)},${Math.round(cz * 1000)}`;
  if (k0 <= k1) {
    if (k1 <= k2) return `${k0}|${k1}|${k2}`;
    return k0 <= k2 ? `${k0}|${k2}|${k1}` : `${k2}|${k0}|${k1}`;
  }
  if (k0 <= k2) return `${k1}|${k0}|${k2}`;
  return k1 <= k2 ? `${k1}|${k2}|${k0}` : `${k2}|${k1}|${k0}`;
}

function triCross(ax, ay, az, bx, by, bz, cx, cy, cz) {
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
  const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
  return [
    e1y * e2z - e1z * e2y,
    e1z * e2x - e1x * e2z,
    e1x * e2y - e1y * e2x,
  ];
}

// ---------- Re-packing EXT_meshopt_compression BufferViews ----------

function repackMeshoptBin(json, origBin, decodedMap, modifiedBvSet) {
  const bvs = json.bufferViews || [];
  const items = [];
  for (let i = 0; i < bvs.length; i++) {
    const bv = bvs[i];
    const ext = bv.extensions?.EXT_meshopt_compression;
    if (ext && ext.buffer === 0) {
      items.push({ idx: i, isExt: true, origOff: ext.byteOffset || 0, origLen: ext.byteLength });
    } else if (!ext && (bv.buffer || 0) === 0) {
      items.push({ idx: i, isExt: false, origOff: bv.byteOffset || 0, origLen: bv.byteLength });
    }
  }
  items.sort((a, b) => a.origOff - b.origOff);

  const parts = [];
  let off = 0;
  for (const it of items) {
    const bv = bvs[it.idx];
    let chunk;
    if (it.isExt) {
      const ext = bv.extensions.EXT_meshopt_compression;
      if (modifiedBvSet.has(it.idx)) {
        const raw = decodedMap.get(it.idx);
        const enc = MeshoptEncoder.encodeGltfBuffer(raw, ext.count, ext.byteStride, ext.mode);
        // Verify exact decode round-trip before accepting re-encoded bytes.
        const check = new Uint8Array(ext.count * ext.byteStride);
        MeshoptDecoder.decodeGltfBuffer(check, ext.count, ext.byteStride, enc, ext.mode, ext.filter);
        if (Buffer.compare(Buffer.from(raw), Buffer.from(check)) !== 0) {
          throw new Error(`Meshopt re-encode round-trip mismatch on bufferView ${it.idx}`);
        }
        chunk = Buffer.from(enc);
        ext.byteOffset = off;
        ext.byteLength = chunk.length;
      } else {
        chunk = origBin.subarray(it.origOff, it.origOff + it.origLen);
        ext.byteOffset = off;
      }
    } else {
      chunk = origBin.subarray(it.origOff, it.origOff + it.origLen);
      bv.byteOffset = off;
    }
    const pad = (4 - (chunk.length % 4)) % 4;
    parts.push(chunk);
    if (pad) parts.push(Buffer.alloc(pad));
    off += chunk.length + pad;
  }
  if (json.buffers?.[0]) json.buffers[0].byteLength = off;
  return Buffer.concat(parts);
}

// ---------- Quantized Transform Extraction (for Apply-All-Transforms Recovery) ----------

function posNormFactor(acc) {
  if (!acc.normalized) return 1;
  if (acc.componentType === 5123) return 1 / 65535;
  if (acc.componentType === 5122) return 1 / 32767;
  return 1;
}

function normPosVal(acc, v, nf) {
  if (!acc.normalized) return v;
  if (acc.componentType === 5122) return Math.max(-1, v * nf);
  if (acc.componentType === 5123) return v * nf;
  return v;
}

export function extractQuantTransforms(json) {
  const byMesh = collectMeshNodeMatrices(json);
  const seen = new Set();
  const transforms = [];
  const meshes = json.meshes || [];
  for (let mi = 0; mi < meshes.length; mi++) {
    const prims = (meshes[mi].primitives || []).filter(p => p.attributes?.POSITION != null && (p.mode ?? 4) === 4);
    if (!prims.length) continue;
    const acc = json.accessors[prims[0].attributes.POSITION];
    if (acc.componentType !== 5122 && acc.componentType !== 5123) continue;
    const nf = posNormFactor(acc);
    const mats = byMesh.get(mi) || [ident4()];
    for (const m of mats) {
      if (isAxisAlignedMat4(m)) {
        const s = [m[0] * nf, m[5] * nf, m[10] * nf];
        const t = [m[12], m[13], m[14]];
        const key = `st:${s.map(v => v.toPrecision(10)).join(',')}|${t.map(v => v.toPrecision(10)).join(',')}`;
        if (!seen.has(key)) {
          seen.add(key);
          transforms.push({ s, t });
        }
      } else {
        const scaled = m.slice();
        for (let k = 0; k < 12; k++) scaled[k] *= nf;
        const key = `m:${scaled.map(v => v.toPrecision(9)).join(',')}`;
        if (!seen.has(key)) {
          seen.add(key);
          transforms.push({ m: scaled });
        }
      }
    }
  }
  return transforms;
}

// ---------- Layer 2 Geometric Scoring ----------

function scoreQuantizedPoints(uniqueKeysIterable, mask) {
  let carrier = 0;
  let matched = 0;
  for (const key of uniqueKeysIterable) {
    const c1 = key.indexOf(',');
    const c2 = key.indexOf(',', c1 + 1);
    const qx = Number(key.slice(0, c1));
    const qy = Number(key.slice(c1 + 1, c2));
    const qz = Number(key.slice(c2 + 1));
    const bx = Math.floor(qx / 2);
    const by = Math.floor(qy / 2);
    const bz = Math.floor(qz / 2);
    const dig = bucketDigest(bx, by, bz);
    if ((dig[1] & mask) !== 0) continue;
    carrier++;
    const parity = (qx ^ qy ^ qz) & 1;
    if (parity === (dig[0] & 1)) matched++;
  }
  const matchRate = carrier > 0 ? matched / carrier : 0;
  const zScore = carrier > 0 ? (2 * matched - carrier) / Math.sqrt(carrier) : 0;
  return { carrierBits: carrier, matchedBits: matched, matchRate, zScore };
}

function collectQuantizedKeysFromPts(ptsList, step) {
  const keys = new Set();
  for (const pts of ptsList) {
    for (let i = 0; i < pts.length; i += 3) {
      const qx = Math.round(pts[i] / step);
      const qy = Math.round(pts[i + 1] / step);
      const qz = Math.round(pts[i + 2] / step);
      keys.add(`${qx},${qy},${qz}`);
    }
  }
  return keys;
}

function countUniqueRawPoints(ptsList) {
  const keys = new Set();
  for (const pts of ptsList) {
    for (let i = 0; i < pts.length; i += 3) {
      keys.add(`${pts[i]},${pts[i + 1]},${pts[i + 2]}`);
    }
  }
  return keys.size;
}

function extractPointsAndTris(json, decodedMap) {
  const byMesh = collectMeshNodeMatrices(json);
  const rawPtsList = [];
  const worldPtsList = [];
  let tris = 0;

  const meshes = json.meshes || [];
  for (let mi = 0; mi < meshes.length; mi++) {
    const mats = byMesh.get(mi) || [ident4()];
    for (const p of meshes[mi].primitives || []) {
      if (p.attributes?.POSITION == null || (p.mode ?? 4) !== 4) continue;
      const pa = json.accessors[p.attributes.POSITION];
      const pbv = json.bufferViews[pa.bufferView];
      const pBytes = decodedMap.get(pa.bufferView);
      const raw = readPosAccessorRaw(pa, pbv, pBytes);
      rawPtsList.push(raw);

      const nf = posNormFactor(pa);
      for (const m of mats) {
        const wp = new Float64Array(raw.length);
        for (let i = 0; i < raw.length; i += 3) {
          const lx = normPosVal(pa, raw[i], nf);
          const ly = normPosVal(pa, raw[i + 1], nf);
          const lz = normPosVal(pa, raw[i + 2], nf);
          const w = xfPoint(m, lx, ly, lz);
          wp[i] = w[0];
          wp[i + 1] = w[1];
          wp[i + 2] = w[2];
        }
        worldPtsList.push(wp);
      }

      if (p.indices != null) {
        tris += Math.floor((json.accessors[p.indices]?.count || 0) / 3);
      } else {
        tris += Math.floor(pa.count / 3);
      }
    }
  }
  return { rawPtsList, worldPtsList, tris };
}

// ---------- Layer 2 Watermark Embedding ----------

function embedLayer2(json, origBin, forceMask = null) {
  const hasMeshopt = Boolean(
    json.extensionsUsed?.includes('EXT_meshopt_compression') ||
    (json.bufferViews || []).some(bv => bv.extensions?.EXT_meshopt_compression)
  );
  const decodedMap = decodeBufferViewMap(json, origBin);
  const byMesh = collectMeshNodeMatrices(json);
  const meshes = json.meshes || [];

  // Determine POSITION componentType and float32 maxAbs across all triangle primitives.
  let hasInt = false;
  let hasFloat = false;
  let maxAbs = 0;
  let totalTris = 0;

  for (let mi = 0; mi < meshes.length; mi++) {
    for (const p of meshes[mi].primitives || []) {
      if (p.attributes?.POSITION == null || (p.mode ?? 4) !== 4) continue;
      const pa = json.accessors[p.attributes.POSITION];
      if (pa.componentType === 5122 || pa.componentType === 5123) hasInt = true;
      else if (pa.componentType === 5126) {
        hasFloat = true;
        if (pa.min && pa.max) {
          for (let k = 0; k < 3; k++) {
            maxAbs = Math.max(maxAbs, Math.abs(pa.min[k]), Math.abs(pa.max[k]));
          }
        }
      }
      if (p.indices != null) totalTris += Math.floor((json.accessors[p.indices]?.count || 0) / 3);
      else totalTris += Math.floor(pa.count / 3);
    }
  }

  if (!hasInt && !hasFloat) {
    return {
      geomStep: 0, geomMask: 0, geomBits: 0, matchedBits: 0, matchRate: 0, zScore: 0,
      tris: totalTris, moved: 0, newBin: origBin, quantTransforms: [],
    };
  }
  if (hasInt && hasFloat) {
    throw new Error('Mixed integer and float32 POSITION accessors in one GLB are not supported');
  }

  const isFloat = hasFloat;
  const geomStep = isFloat ? (maxAbs <= 12 ? 1e-5 : (maxAbs <= 120 ? 1e-4 : 1e-3)) : 1;

  // Build per-mesh primitive data, equivalence classes, and scene-wide 1 mm geomKey counts.
  const geomKeyCounts = new Map();
  const meshData = [];
  let totalUniqueClasses = 0;

  for (let mi = 0; mi < meshes.length; mi++) {
    const mats = byMesh.get(mi) || [ident4()];
    const refMat = mats[0];
    const primInfos = [];
    const classMap = new Map();

    for (const p of meshes[mi].primitives || []) {
      if (p.attributes?.POSITION == null || (p.mode ?? 4) !== 4) continue;
      const pa = json.accessors[p.attributes.POSITION];
      const pbv = json.bufferViews[pa.bufferView];
      const pBytes = decodedMap.get(pa.bufferView);
      const raw = readPosAccessorRaw(pa, pbv, pBytes);

      const nf = posNormFactor(pa);
      const world = new Float64Array(raw.length);
      const qcoords = new Int32Array(raw.length);

      const rawMin = [Infinity, Infinity, Infinity];
      const rawMax = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < pa.count; i++) {
        for (let k = 0; k < 3; k++) {
          const v = raw[i * 3 + k];
          if (v < rawMin[k]) rawMin[k] = v;
          if (v > rawMax[k]) rawMax[k] = v;
        }
      }
      const minArr = [0, 0, 0];
      const maxArr = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const declMin = pa.min ? (isFloat ? Math.fround(pa.min[k]) : pa.min[k]) : rawMin[k];
        const declMax = pa.max ? (isFloat ? Math.fround(pa.max[k]) : pa.max[k]) : rawMax[k];
        minArr[k] = Math.max(rawMin[k], declMin);
        maxArr[k] = Math.min(rawMax[k], declMax);
      }

      const minCount = [0, 0, 0];
      const maxCount = [0, 0, 0];
      for (let i = 0; i < pa.count; i++) {
        const rx = raw[i * 3], ry = raw[i * 3 + 1], rz = raw[i * 3 + 2];
        if (rx === rawMin[0]) minCount[0]++;
        if (ry === rawMin[1]) minCount[1]++;
        if (rz === rawMin[2]) minCount[2]++;
        if (rx === rawMax[0]) maxCount[0]++;
        if (ry === rawMax[1]) maxCount[1]++;
        if (rz === rawMax[2]) maxCount[2]++;

        const qx = isFloat ? Math.round(rx / geomStep) : rx;
        const qy = isFloat ? Math.round(ry / geomStep) : ry;
        const qz = isFloat ? Math.round(rz / geomStep) : rz;
        qcoords[i * 3] = qx;
        qcoords[i * 3 + 1] = qy;
        qcoords[i * 3 + 2] = qz;

        const lx = normPosVal(pa, rx, nf);
        const ly = normPosVal(pa, ry, nf);
        const lz = normPosVal(pa, rz, nf);
        const w = xfPoint(refMat, lx, ly, lz);
        world[i * 3] = w[0];
        world[i * 3 + 1] = w[1];
        world[i * 3 + 2] = w[2];
      }

      let worldNormals = null;
      if (p.attributes.NORMAL != null) {
        const na = json.accessors[p.attributes.NORMAL];
        const nbv = json.bufferViews[na.bufferView];
        const nBytes = decodedMap.get(na.bufferView);
        const locN = readNormalAccessor(na, nbv, nBytes);
        worldNormals = new Float64Array(locN.length);
        for (let i = 0; i < na.count; i++) {
          const wn = xfDir(refMat, locN[i * 3], locN[i * 3 + 1], locN[i * 3 + 2]);
          worldNormals[i * 3] = wn[0];
          worldNormals[i * 3 + 1] = wn[1];
          worldNormals[i * 3 + 2] = wn[2];
        }
      }

      const ia = p.indices != null ? json.accessors[p.indices] : null;
      const ibv = ia ? json.bufferViews[ia.bufferView] : null;
      const iBytes = ia ? decodedMap.get(ia.bufferView) : null;
      const indices = readIndices(ia, ibv, iBytes, pa.count);

      const numTris = Math.floor(indices.length / 3);
      const triGk = new Array(numTris);
      const vertTris = Array.from({ length: pa.count }, () => []);

      for (let t = 0; t < numTris; t++) {
        const i0 = indices[t * 3];
        const i1 = indices[t * 3 + 1];
        const i2 = indices[t * 3 + 2];
        vertTris[i0].push(t);
        if (i1 !== i0) vertTris[i1].push(t);
        if (i2 !== i0 && i2 !== i1) vertTris[i2].push(t);

        const gk = geomTriKey1mm(
          world[i0 * 3], world[i0 * 3 + 1], world[i0 * 3 + 2],
          world[i1 * 3], world[i1 * 3 + 1], world[i1 * 3 + 2],
          world[i2 * 3], world[i2 * 3 + 1], world[i2 * 3 + 2]
        );
        triGk[t] = gk;
        geomKeyCounts.set(gk, (geomKeyCounts.get(gk) || 0) + 1);
      }

      const pi = primInfos.length;
      primInfos.push({
        pa, pbv, pBytes, raw, world, qcoords, rawMin, rawMax, minArr, maxArr, minCount, maxCount, nf, refMat,
        worldNormals, indices, triGk, vertTris,
      });

      for (let vi = 0; vi < pa.count; vi++) {
        const qx = qcoords[vi * 3], qy = qcoords[vi * 3 + 1], qz = qcoords[vi * 3 + 2];
        const key = `${qx},${qy},${qz}`;
        let cls = classMap.get(key);
        if (!cls) {
          cls = { q: [qx, qy, qz], key, members: [] };
          classMap.set(key, cls);
        }
        cls.members.push([pi, vi]);
      }
    }

    totalUniqueClasses += classMap.size;
    meshData.push({ mi, primInfos, classes: [...classMap.values()] });
  }

  const geomMask = forceMask !== null ? forceMask : (totalUniqueClasses >= 2000 ? 7 : 0);
  const modifiedBvSet = new Set();
  let totalMoved = 0;

  // Fixed-point convergence loop per mesh (guarantees strict 0-byte idempotency on second run).
  for (const md of meshData) {
    if (!md.classes.length) continue;
    const occupied = new Set(md.classes.map(c => c.key));

    for (let pass = 0; pass < 4; pass++) {
      let passMoved = 0;
      const ordered = md.classes.slice().sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

      for (const cls of ordered) {
        const [qx, qy, qz] = cls.q;
        const bx = Math.floor(qx / 2);
        const by = Math.floor(qy / 2);
        const bz = Math.floor(qz / 2);
        const dig = bucketDigest(bx, by, bz);
        if ((dig[1] & geomMask) !== 0) continue;
        const target = dig[0] & 1;
        if (((qx ^ qy ^ qz) & 1) === target) continue;

        // Build candidate list: pair-invariant XOR1 (X -> Z -> Y), then inward fallback.
        const candidates = [];
        const seenCand = new Set();
        for (const axis of [0, 2, 1]) {
          const c = [qx, qy, qz];
          c[axis] ^= 1;
          const ck = `${c[0]},${c[1]},${c[2]}`;
          seenCand.add(ck);
          candidates.push([c, ck, axis]);
        }
        for (const axis of [0, 2, 1]) {
          for (const d of [1, -1, 2, -2]) {
            const c = [qx, qy, qz];
            c[axis] += d;
            const ck = `${c[0]},${c[1]},${c[2]}`;
            if (seenCand.has(ck)) continue;
            seenCand.add(ck);
            const nbx = Math.floor(c[0] / 2);
            const nby = Math.floor(c[1] / 2);
            const nbz = Math.floor(c[2] / 2);
            const ndig = bucketDigest(nbx, nby, nbz);
            if ((ndig[1] & geomMask) !== 0) continue;
            if (((c[0] ^ c[1] ^ c[2]) & 1) !== (ndig[0] & 1)) continue;
            candidates.push([c, ck, axis]);
          }
        }

        // Precompute incident triangles grouped by primitive (deduplicated per primitive).
        const incByPrim = new Map();
        const touchedPrims = new Set();
        const memberListByPrim = new Map();
        const memberSetByPrim = new Map();
        for (const [pi, vi] of cls.members) {
          touchedPrims.add(pi);
          if (!memberListByPrim.has(pi)) {
            memberListByPrim.set(pi, []);
            memberSetByPrim.set(pi, new Set());
          }
          memberListByPrim.get(pi).push(vi);
          memberSetByPrim.get(pi).add(vi);
          const vt = md.primInfos[pi].vertTris[vi];
          if (!incByPrim.has(pi)) incByPrim.set(pi, new Set());
          const tset = incByPrim.get(pi);
          for (let k = 0; k < vt.length; k++) tset.add(vt[k]);
        }

        let accepted = null;
        for (const [cand, candKey, shiftedAxis] of candidates) {
          // Guard 2: zero vertex collapse / Z-fighting.
          if (occupied.has(candKey)) continue;

          // Guard 7: exact float32 round-trip on the shifted axis for 5126.
          const newAxisVal = isFloat ? Math.fround(cand[shiftedAxis] * geomStep) : cand[shiftedAxis];
          if (isFloat && Math.round(newAxisVal / geomStep) !== cand[shiftedAxis]) continue;

          // Guard 1: strictly inside [minArr, maxArr] AND never vacate the sole
          // vertex holding binary rawMin[shiftedAxis] or rawMax[shiftedAxis] (keeps gltf-validator 0 errors).
          let ok = true;
          for (const pi of touchedPrims) {
            const pr = md.primInfos[pi];
            if (newAxisVal < pr.minArr[shiftedAxis] || newAxisVal > pr.maxArr[shiftedAxis]) {
              ok = false;
              break;
            }
            if (!isFloat) {
              if (pr.pa.componentType === 5122 && (newAxisVal < -32768 || newAxisVal > 32767)) {
                ok = false;
                break;
              }
              if (pr.pa.componentType === 5123 && (newAxisVal < 0 || newAxisVal > 65535)) {
                ok = false;
                break;
              }
            }
            const mlist = memberListByPrim.get(pi);
            let leavingMin = 0;
            let leavingMax = 0;
            for (let k = 0; k < mlist.length; k++) {
              const oldVal = pr.raw[mlist[k] * 3 + shiftedAxis];
              if (shiftedAxis === 1 && (oldVal === pr.rawMin[1] || oldVal === pr.rawMax[1]) && newAxisVal !== oldVal) {
                ok = false;
                break;
              }
              if (oldVal === pr.rawMin[shiftedAxis] && newAxisVal !== oldVal) leavingMin++;
              if (oldVal === pr.rawMax[shiftedAxis] && newAxisVal !== oldVal) leavingMax++;
            }
            if (!ok) break;
            if (leavingMin > 0 && pr.minCount[shiftedAxis] - leavingMin <= 0) { ok = false; break; }
            if (leavingMax > 0 && pr.maxCount[shiftedAxis] - leavingMax <= 0) { ok = false; break; }
          }
          if (!ok) continue;

          // Guards 3, 4, 5, 6 on all incident triangles (preserving exact untouched axes per vertex).
          const newKeysPending = [];
          const newKeyAddedSet = new Set();

          let clsOldY = null;
          let clsNewY = null;
          let incMinY = Infinity;
          let incMaxY = -Infinity;

          for (const [pi, tset] of incByPrim) {
            const pr = md.primInfos[pi];
            const mset = memberSetByPrim.get(pi);

            const candWorldOf = vi => {
              const rx = shiftedAxis === 0 ? newAxisVal : pr.raw[vi * 3];
              const ry = shiftedAxis === 1 ? newAxisVal : pr.raw[vi * 3 + 1];
              const rz = shiftedAxis === 2 ? newAxisVal : pr.raw[vi * 3 + 2];
              const lx = normPosVal(pr.pa, rx, pr.nf);
              const ly = normPosVal(pr.pa, ry, pr.nf);
              const lz = normPosVal(pr.pa, rz, pr.nf);
              return xfPoint(pr.refMat, lx, ly, lz);
            };

            for (const t of tset) {
              const i0 = pr.indices[t * 3];
              const i1 = pr.indices[t * 3 + 1];
              const i2 = pr.indices[t * 3 + 2];
              if (i0 === i1 || i1 === i2 || i2 === i0) continue;

              const ax = pr.world[i0 * 3], ay = pr.world[i0 * 3 + 1], az = pr.world[i0 * 3 + 2];
              const bx0 = pr.world[i1 * 3], by0 = pr.world[i1 * 3 + 1], bz0 = pr.world[i1 * 3 + 2];
              const cx = pr.world[i2 * 3], cy = pr.world[i2 * 3 + 1], cz = pr.world[i2 * 3 + 2];

              const w0 = mset.has(i0) ? candWorldOf(i0) : null;
              const w1 = mset.has(i1) ? candWorldOf(i1) : null;
              const w2 = mset.has(i2) ? candWorldOf(i2) : null;

              if (shiftedAxis === 1) {
                // Guard 4b: never vertically tilt a flat horizontal roof/floor triangle.
                if (ay === by0 && by0 === cy) { ok = false; break; }
                if (ay < incMinY) incMinY = ay;
                if (by0 < incMinY) incMinY = by0;
                if (cy < incMinY) incMinY = cy;
                if (ay > incMaxY) incMaxY = ay;
                if (by0 > incMaxY) incMaxY = by0;
                if (cy > incMaxY) incMaxY = cy;
                if (clsOldY === null) {
                  clsOldY = w0 ? ay : (w1 ? by0 : cy);
                  clsNewY = w0 ? w0[1] : (w1 ? w1[1] : w2[1]);
                }
              }

              const nax = w0 ? w0[0] : ax, nay = w0 ? w0[1] : ay, naz = w0 ? w0[2] : az;
              const nbx = w1 ? w1[0] : bx0, nby = w1 ? w1[1] : by0, nbz = w1 ? w1[2] : bz0;
              const ncx = w2 ? w2[0] : cx, ncy = w2 ? w2[1] : cy, ncz = w2 ? w2[2] : cz;

              const oldC = triCross(ax, ay, az, bx0, by0, bz0, cx, cy, cz);
              const oldLen = Math.hypot(oldC[0], oldC[1], oldC[2]);
              const newC = triCross(nax, nay, naz, nbx, nby, nbz, ncx, ncy, ncz);
              const newLen = Math.hypot(newC[0], newC[1], newC[2]);

              if (oldLen > 1e-12) {
                // Guard 3: area / cross-product magnitude preservation.
                const minLen = oldLen >= 2e-6 ? 2e-6 : Math.max(1e-12, oldLen * 0.5);
                if (newLen < minLen) { ok = false; break; }

                // Guard 4: normal angle preservation (0.99989 = cos(acos(0.999)/3) guarantees <= 3-vertex cumulative dot >= 0.999).
                const dotN = (oldC[0] * newC[0] + oldC[1] * newC[1] + oldC[2] * newC[2]) / (oldLen * newLen);
                if (dotN < 0.99989) { ok = false; break; }

                // Guard 5: vertex normal alignment when NORMAL exists.
                if (pr.worldNormals) {
                  const snx = pr.worldNormals[i0 * 3] + pr.worldNormals[i1 * 3] + pr.worldNormals[i2 * 3];
                  const sny = pr.worldNormals[i0 * 3 + 1] + pr.worldNormals[i1 * 3 + 1] + pr.worldNormals[i2 * 3 + 1];
                  const snz = pr.worldNormals[i0 * 3 + 2] + pr.worldNormals[i1 * 3 + 2] + pr.worldNormals[i2 * 3 + 2];
                  const oldDotV = oldC[0] * snx + oldC[1] * sny + oldC[2] * snz;
                  if (oldDotV > 0) {
                    const newDotV = newC[0] * snx + newC[1] * sny + newC[2] * snz;
                    if (newDotV <= 0) { ok = false; break; }
                  }
                }
              }

              // Guard 6: zero newly created duplicate 1 mm rounded triangle keys.
              const oldGk = pr.triGk[t];
              const newGk = geomTriKey1mm(nax, nay, naz, nbx, nby, nbz, ncx, ncy, ncz);
              if (newGk !== oldGk) {
                if ((geomKeyCounts.get(newGk) || 0) > 0 || newKeyAddedSet.has(newGk)) {
                  ok = false;
                  break;
                }
                newKeyAddedSet.add(newGk);
                newKeysPending.push([pr, t, oldGk, newGk]);
              }
            }
            if (!ok) break;
          }

          // Guard 4c: never push a local top/bottom wall edge outward beyond its incident Y envelope.
          if (ok && shiftedAxis === 1 && clsOldY !== null && (clsNewY > incMaxY || clsNewY < incMinY)) {
            ok = false;
          }

          if (ok) {
            accepted = { cand, candKey, shiftedAxis, newAxisVal, newKeysPending };
            break;
          }
        }

        if (!accepted) continue;

        // Commit accepted move to occupied, geomKeyCounts, min/max endpoint counts, working buffers, and decoded bytes.
        occupied.delete(cls.key);
        occupied.add(accepted.candKey);
        cls.q = accepted.cand;
        cls.key = accepted.candKey;

        for (const [pr, t, oldGk, newGk] of accepted.newKeysPending) {
          const prev = geomKeyCounts.get(oldGk) || 0;
          if (prev <= 1) geomKeyCounts.delete(oldGk);
          else geomKeyCounts.set(oldGk, prev - 1);
          geomKeyCounts.set(newGk, (geomKeyCounts.get(newGk) || 0) + 1);
          pr.triGk[t] = newGk;
        }

        const axIdx = accepted.shiftedAxis;
        for (const [pi, vi] of cls.members) {
          const pr = md.primInfos[pi];
          const oldVal = pr.raw[vi * 3 + axIdx];
          if (oldVal !== accepted.newAxisVal) {
            if (oldVal === pr.rawMin[axIdx]) pr.minCount[axIdx]--;
            if (oldVal === pr.rawMax[axIdx]) pr.maxCount[axIdx]--;
            if (accepted.newAxisVal === pr.rawMin[axIdx]) pr.minCount[axIdx]++;
            if (accepted.newAxisVal === pr.rawMax[axIdx]) pr.maxCount[axIdx]++;
          }
          pr.qcoords[vi * 3 + axIdx] = accepted.cand[axIdx];
          pr.raw[vi * 3 + axIdx] = accepted.newAxisVal;

          const rx = pr.raw[vi * 3], ry = pr.raw[vi * 3 + 1], rz = pr.raw[vi * 3 + 2];
          const lx = normPosVal(pr.pa, rx, pr.nf);
          const ly = normPosVal(pr.pa, ry, pr.nf);
          const lz = normPosVal(pr.pa, rz, pr.nf);
          const cw = xfPoint(pr.refMat, lx, ly, lz);
          pr.world[vi * 3] = cw[0];
          pr.world[vi * 3 + 1] = cw[1];
          pr.world[vi * 3 + 2] = cw[2];

          writePosVertexRaw(pr.pa, pr.pbv, pr.pBytes, vi, rx, ry, rz);
          modifiedBvSet.add(pr.pa.bufferView);
        }

        passMoved++;
        totalMoved++;
      }

      if (passMoved === 0) break;
    }
  }

  let newBin = origBin;
  if (totalMoved > 0 && hasMeshopt) {
    newBin = repackMeshoptBin(json, origBin, decodedMap, modifiedBvSet);
  }

  // Evaluate exact final Layer 2 metrics on final decoded geometry.
  const finalDecoded = totalMoved > 0 && hasMeshopt ? decodeBufferViewMap(json, newBin) : decodedMap;
  const { rawPtsList, tris } = extractPointsAndTris(json, finalDecoded);
  const qKeys = collectQuantizedKeysFromPts(rawPtsList, geomStep);
  const score = scoreQuantizedPoints(qKeys, geomMask);
  const quantTransforms = hasInt ? extractQuantTransforms(json) : [];

  return {
    geomStep,
    geomMask,
    geomBits: score.carrierBits,
    matchedBits: score.matchedBits,
    matchRate: score.matchRate,
    zScore: score.zScore,
    tris,
    moved: totalMoved,
    newBin,
    quantTransforms,
  };
}

// ---------- Public Watermark API ----------

export function watermarkGlbBuffer(rawBuf, relPublicPath, { exemptLayer2 = null } = {}) {
  const rel = normalizePublicRel(relPublicPath);
  const unitArch = exemptLayer2 != null ? Boolean(exemptLayer2) : isUnitArchPath(rel);
  const parsed = parseGlbBuffer(rawBuf);
  const { wasGzip, json, bin, rawGlb } = parsed;

  const id = makeWatermarkId(rel);
  let layer2;
  let mode;

  if (unitArch) {
    mode = 'layer1-unit-arch';
    const decoded = decodeBufferViewMap(json, bin);
    const { tris } = extractPointsAndTris(json, decoded);
    layer2 = {
      geomStep: 0,
      geomMask: 0,
      geomBits: 0,
      matchedBits: 0,
      matchRate: 0,
      zScore: 0,
      tris,
      moved: 0,
      newBin: bin,
      quantTransforms: [],
    };
  } else {
    mode = 'layer1+layer2';
    const prevMask = json?.asset?.extras?.koopWatermark?.geomMask;
    const origBinSnap = Buffer.from(bin);
    const origJsonSnap = prevMask === 0 ? null : JSON.parse(JSON.stringify(json));
    layer2 = embedLayer2(json, bin, prevMask === 0 ? 0 : null);
    if (layer2.geomMask === 7 && layer2.zScore < 8.0) {
      const fullJson = origJsonSnap || JSON.parse(JSON.stringify(json));
      const full = embedLayer2(fullJson, Buffer.from(origBinSnap), 0);
      if (full.zScore > layer2.zScore) {
        if (fullJson.bufferViews) json.bufferViews = fullJson.bufferViews;
        if (fullJson.buffers) json.buffers = fullJson.buffers;
        layer2 = full;
      }
    }
  }

  const finalBin = layer2.newBin;
  const sig = computeSignature(id, finalBin);

  // Layer 1 metadata (preserving all existing asset.extras keys such as SNU source/generators/src).
  if (!json.asset || typeof json.asset !== 'object') json.asset = { version: '2.0' };
  json.asset.copyright = WATERMARK_COPYRIGHT;
  const prevExtras = json.asset.extras && typeof json.asset.extras === 'object' ? { ...json.asset.extras } : {};
  const wmObj = {
    v: WATERMARK_VERSION,
    project: WATERMARK_PROJECT,
    repo: WATERMARK_REPO,
    license: WATERMARK_LICENSE,
    id,
    geomStep: layer2.geomStep,
    geomMask: layer2.geomMask,
    geomBits: layer2.geomBits,
    sig,
  };
  if (unitArch) wmObj.mode = mode;
  prevExtras.koopWatermark = wmObj;
  json.asset.extras = prevExtras;

  const nextRawGlb = buildGlbBuffer(json, finalBin, { gzip: false });
  if (nextRawGlb.equals(rawGlb)) {
    const outBuf = Buffer.isBuffer(rawBuf) ? rawBuf : Buffer.from(rawBuf);
    return {
      changed: false,
      buffer: outBuf,
      wasGzip,
      mode,
      watermarkId: id,
      sha256: sha256Hex(outBuf),
      bytes: outBuf.length,
      license: WATERMARK_LICENSE,
      geomStep: layer2.geomStep,
      geomMask: layer2.geomMask,
      geomBits: layer2.geomBits,
      matchedBits: layer2.matchedBits,
      matchRate: Number(layer2.matchRate.toFixed(6)),
      zScore: Number(layer2.zScore.toFixed(4)),
      tris: layer2.tris,
      moved: layer2.moved,
      quantTransforms: layer2.quantTransforms,
    };
  }

  const outBuf = wasGzip ? zlib.gzipSync(nextRawGlb, { level: 9 }) : nextRawGlb;
  return {
    changed: true,
    buffer: outBuf,
    wasGzip,
    mode,
    watermarkId: id,
    sha256: sha256Hex(outBuf),
    bytes: outBuf.length,
    license: WATERMARK_LICENSE,
    geomStep: layer2.geomStep,
    geomMask: layer2.geomMask,
    geomBits: layer2.geomBits,
    matchedBits: layer2.matchedBits,
    matchRate: Number(layer2.matchRate.toFixed(6)),
    zScore: Number(layer2.zScore.toFixed(4)),
    tris: layer2.tris,
    moved: layer2.moved,
    quantTransforms: layer2.quantTransforms,
  };
}

// ---------- Public Verification API ----------

export function passesLayer2Threshold(carrierBits, matchRate, zScore) {
  if (carrierBits >= 48) return zScore >= 6.0;
  if (carrierBits >= 16) return zScore >= 3.5 && matchRate >= 0.80;
  return false;
}

export function inspectLayer1Metadata(json, binBuf) {
  const copyright = json.asset?.copyright || null;
  const wm = json.asset?.extras?.koopWatermark || null;
  const hasCopyright = copyright === WATERMARK_COPYRIGHT;
  if (!wm || typeof wm !== 'object') {
    return {
      present: false,
      valid: false,
      hasCopyright,
      copyright,
      koopWatermark: null,
      sigValid: false,
    };
  }
  const expectedSig = typeof wm.id === 'string' ? computeSignature(wm.id, binBuf) : null;
  const sigValid = expectedSig != null && wm.sig === expectedSig;
  const fieldsOk =
    wm.v === WATERMARK_VERSION &&
    wm.project === WATERMARK_PROJECT &&
    wm.repo === WATERMARK_REPO &&
    wm.license === WATERMARK_LICENSE &&
    typeof wm.id === 'string' && wm.id.length > 0 &&
    typeof wm.geomStep === 'number' &&
    typeof wm.geomMask === 'number' &&
    typeof wm.geomBits === 'number';
  return {
    present: true,
    valid: hasCopyright && fieldsOk && sigValid,
    hasCopyright,
    copyright,
    koopWatermark: wm,
    sigValid,
  };
}

function scoreQuantizedPointsDual(uniqueKeysIterable) {
  let c0 = 0, m0 = 0;
  let c7 = 0, m7 = 0;
  const bCache = new Map();
  for (const key of uniqueKeysIterable) {
    const c1 = key.indexOf(',');
    const c2 = key.indexOf(',', c1 + 1);
    const qx = Number(key.slice(0, c1));
    const qy = Number(key.slice(c1 + 1, c2));
    const qz = Number(key.slice(c2 + 1));
    const bx = Math.floor(qx / 2);
    const by = Math.floor(qy / 2);
    const bz = Math.floor(qz / 2);
    const bKey = `${bx},${by},${bz}`;
    let packed = bCache.get(bKey);
    if (packed === undefined) {
      const dig = bucketDigest(bx, by, bz);
      packed = (dig[0] & 1) | ((dig[1] & 7) << 1);
      bCache.set(bKey, packed);
    }
    const target = packed & 1;
    const isCarrier7 = (packed >> 1) === 0;
    const match = ((qx ^ qy ^ qz) & 1) === target;
    c0++;
    if (match) m0++;
    if (isCarrier7) {
      c7++;
      if (match) m7++;
    }
  }
  const make = (c, m) => ({
    carrierBits: c,
    matchedBits: m,
    matchRate: c > 0 ? m / c : 0,
    zScore: c > 0 ? (2 * m - c) / Math.sqrt(c) : 0,
  });
  return [
    { mask: 0, ...make(c0, m0) },
    { mask: 7, ...make(c7, m7) },
  ];
}

function samePointArrays(aList, bList) {
  if (aList.length !== bList.length) return false;
  for (let k = 0; k < aList.length; k++) {
    const a = aList[k], b = bList[k];
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  }
  return true;
}

function runBlindScan(rawPtsList, worldPtsList) {
  const rawUniqueCount = countUniqueRawPoints(rawPtsList);
  const worldSameAsRaw = samePointArrays(rawPtsList, worldPtsList);
  const worldUniqueCount = worldSameAsRaw ? rawUniqueCount : countUniqueRawPoints(worldPtsList);

  const candidates = [
    { space: 'raw', ptsList: rawPtsList, uniqueOrig: rawUniqueCount, steps: [1, 1e-3, 1e-4, 1e-5, 1 / 32767, 1 / 65535] },
  ];
  if (!worldSameAsRaw) {
    candidates.push({ space: 'world', ptsList: worldPtsList, uniqueOrig: worldUniqueCount, steps: [1e-3, 1e-4, 1e-5] });
  }

  let best = {
    passed: false,
    method: 'blind',
    space: null,
    step: 0,
    mask: 0,
    carrierBits: 0,
    matchedBits: 0,
    matchRate: 0,
    zScore: -Infinity,
  };

  for (const cfg of candidates) {
    if (cfg.uniqueOrig < 16) continue;
    for (const step of cfg.steps) {
      const qKeys = collectQuantizedKeysFromPts(cfg.ptsList, step);
      // Reject degenerate scale collapse (e.g. step=1 on a 0.5m float32 prop collapsing 200 verts to 4 buckets).
      if (qKeys.size < Math.min(16, Math.ceil(cfg.uniqueOrig * 0.5))) continue;
      for (const s of scoreQuantizedPointsDual(qKeys)) {
        if (s.carrierBits < 16) continue;
        const ok = passesLayer2Threshold(s.carrierBits, s.matchRate, s.zScore);
        if (
          (ok && !best.passed) ||
          (ok === best.passed && s.zScore > best.zScore)
        ) {
          best = {
            passed: ok,
            method: 'blind',
            space: cfg.space,
            step,
            mask: s.mask,
            carrierBits: s.carrierBits,
            matchedBits: s.matchedBits,
            matchRate: Number(s.matchRate.toFixed(6)),
            zScore: Number(s.zScore.toFixed(4)),
          };
        }
      }
      // Early exit on statistically irrefutable detection (p < 1e-32).
      if (best.passed && best.carrierBits >= 64 && best.zScore >= 12.0) {
        return best;
      }
    }
  }
  if (!Number.isFinite(best.zScore)) best.zScore = 0;
  return best;
}

function runRegistryTransformRecovery(worldPtsList, registry) {
  if (!registry || !Array.isArray(registry.assets)) return null;

  // Flatten unique world points for quick alignment screening.
  const flatPts = [];
  const seen = new Set();
  for (const pts of worldPtsList) {
    for (let i = 0; i < pts.length; i += 3) {
      const k = `${pts[i]},${pts[i + 1]},${pts[i + 2]}`;
      if (!seen.has(k)) {
        seen.add(k);
        flatPts.push(pts[i], pts[i + 1], pts[i + 2]);
      }
    }
  }
  const numPts = flatPts.length / 3;
  if (numPts < 16) return null;

  let best = null;
  const triedTransform = new Set();

  for (const entry of registry.assets) {
    if (!Array.isArray(entry.quantTransforms) || !entry.quantTransforms.length) continue;
    const mask = entry.geomMask || 0;
    for (const qt of entry.quantTransforms) {
      const tKey = JSON.stringify(qt) + ':' + mask;
      if (triedTransform.has(tKey)) continue;
      triedTransform.add(tKey);

      const qKeys = new Set();
      let aligned = 0;

      if (qt.s && qt.t) {
        const [sx, sy, sz] = qt.s;
        const [tx, ty, tz] = qt.t;
        if (!sx || !sy || !sz) continue;
        // Uniform strided sample across all unique points before full scan (order-agnostic against prepended decoys).
        const sampleN = Math.min(256, numPts);
        let sampleAligned = 0;
        for (let i = 0; i < sampleN; i++) {
          const idx = Math.floor((i * numPts) / sampleN);
          const fx = (flatPts[idx * 3] - tx) / sx;
          const fy = (flatPts[idx * 3 + 1] - ty) / sy;
          const fz = (flatPts[idx * 3 + 2] - tz) / sz;
          if (
            Math.abs(fx - Math.round(fx)) < 0.05 &&
            Math.abs(fy - Math.round(fy)) < 0.05 &&
            Math.abs(fz - Math.round(fz)) < 0.05
          ) sampleAligned++;
        }
        if (sampleAligned < 3) continue;

        for (let i = 0; i < numPts; i++) {
          const fx = (flatPts[i * 3] - tx) / sx;
          const fy = (flatPts[i * 3 + 1] - ty) / sy;
          const fz = (flatPts[i * 3 + 2] - tz) / sz;
          const qx = Math.round(fx), qy = Math.round(fy), qz = Math.round(fz);
          if (Math.abs(fx - qx) < 0.05 && Math.abs(fy - qy) < 0.05 && Math.abs(fz - qz) < 0.05) {
            aligned++;
            qKeys.add(`${qx},${qy},${qz}`);
          }
        }
      } else if (qt.m) {
        const inv = invertMat4(qt.m);
        if (!inv) continue;
        for (let i = 0; i < numPts; i++) {
          const [fx, fy, fz] = xfPoint(inv, flatPts[i * 3], flatPts[i * 3 + 1], flatPts[i * 3 + 2]);
          const qx = Math.round(fx), qy = Math.round(fy), qz = Math.round(fz);
          if (Math.abs(fx - qx) < 0.05 && Math.abs(fy - qy) < 0.05 && Math.abs(fz - qz) < 0.05) {
            aligned++;
            qKeys.add(`${qx},${qy},${qz}`);
          }
        }
      }

      if (aligned < 16 || qKeys.size < 16) continue;
      const s = scoreQuantizedPoints(qKeys, mask);
      if (s.carrierBits < 16) continue;
      const ok = passesLayer2Threshold(s.carrierBits, s.matchRate, s.zScore);
      if (!best || (ok && !best.passed) || (ok === best.passed && s.zScore > best.zScore)) {
        best = {
          passed: ok,
          method: 'registry-transform',
          matchedAsset: entry.path,
          space: 'world-inv',
          step: 1,
          mask,
          carrierBits: s.carrierBits,
          matchedBits: s.matchedBits,
          matchRate: Number(s.matchRate.toFixed(6)),
          zScore: Number(s.zScore.toFixed(4)),
        };
      }
      if (best && best.passed && best.zScore >= 20) return best;
    }
  }
  return best;
}

export function verifyGlbBuffer(rawBuf, { blind = false, registry = null } = {}) {
  const buf = Buffer.isBuffer(rawBuf) ? rawBuf : Buffer.from(rawBuf);
  const { wasGzip, json, bin } = parseGlbBuffer(buf);
  const layer1 = blind
    ? { present: false, valid: false, skipped: true }
    : inspectLayer1Metadata(json, bin);

  const decoded = decodeBufferViewMap(json, bin);
  const { rawPtsList, worldPtsList, tris } = extractPointsAndTris(json, decoded);

  // Unit-arch Layer 1 only mode (only trusted when NOT in blind mode).
  if (!blind && layer1.valid && layer1.koopWatermark?.mode === 'layer1-unit-arch') {
    return {
      passed: true,
      mode: 'layer1-unit-arch',
      wasGzip,
      bytes: buf.length,
      sha256: sha256Hex(buf),
      tris,
      layer1,
      layer2: {
        passed: true,
        exempt: true,
        method: 'layer1-unit-arch',
        space: null,
        step: 0,
        mask: 0,
        carrierBits: 0,
        matchedBits: 0,
        matchRate: 0,
        zScore: 0,
      },
    };
  }

  let layer2 = null;

  // Fast path in non-blind mode: check declared (geomStep, geomMask) directly first.
  if (!blind && layer1.valid && layer1.koopWatermark?.geomStep > 0) {
    const wm = layer1.koopWatermark;
    const qKeys = collectQuantizedKeysFromPts(rawPtsList, wm.geomStep);
    const s = scoreQuantizedPoints(qKeys, wm.geomMask);
    const ok = passesLayer2Threshold(s.carrierBits, s.matchRate, s.zScore);
    if (ok) {
      layer2 = {
        passed: true,
        method: 'declared',
        space: 'raw',
        step: wm.geomStep,
        mask: wm.geomMask,
        carrierBits: s.carrierBits,
        matchedBits: s.matchedBits,
        matchRate: Number(s.matchRate.toFixed(6)),
        zScore: Number(s.zScore.toFixed(4)),
      };
    }
  }

  if (!layer2) {
    layer2 = runBlindScan(rawPtsList, worldPtsList);
  }

  // Registry-assisted Apply-All-Transforms recovery when registry is explicitly provided and blind z < 6.0.
  if (registry && (!layer2.passed || layer2.zScore < 6.0)) {
    const recovered = runRegistryTransformRecovery(worldPtsList, registry);
    if (recovered && ((recovered.passed && !layer2.passed) || (recovered.passed === layer2.passed && recovered.zScore > layer2.zScore))) {
      layer2 = recovered;
    }
  }

  const passed = blind ? layer2.passed : (layer1.valid && layer2.passed);
  return {
    passed,
    mode: blind ? 'blind' : 'layer1+layer2',
    wasGzip,
    bytes: buf.length,
    sha256: sha256Hex(buf),
    tris,
    layer1,
    layer2,
  };
}
