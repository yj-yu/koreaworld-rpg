#!/usr/bin/env node
// Automated verification suite for KO-OP dual invisible 3D GLB watermarking (Layer 1 + Layer 2 + Layer 3).
// Covers real GLB formats (quantized, float32, EXT_meshopt_compression, gzipped, unit arch, BRAND_HINT),
// strict idempotency, third-party exclusion, negative false-positive check, pure-Node 5-attack survival,
// and real Blender 4.0.2 import -> strip -> swap material -> graft >=50% decoy -> export float32 round-trip.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import {
  DEFAULT_REGISTRY_REL,
  WATERMARK_COPYRIGHT,
  WATERMARK_LICENSE,
  buildGlbBuffer,
  inspectLayer1Metadata,
  isGzipBuffer,
  parseGlbBuffer,
  sha256Hex,
  verifyGlbBuffer,
  watermarkGlbBuffer,
} from '../scripts/lib/glb-watermark.mjs';
import { markHeritageGlb } from '../scripts/lib/heritage-watermark.mjs';
import { buildRegistryEntry, watermarkFile } from '../scripts/watermark-assets.mjs';
import { verifyThirdPartyUntouched } from '../scripts/verify-asset-watermark.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const REQUIRE_BLENDER = process.argv.includes('--require-blender');

function makeSyntheticGridGlb({ nx = 45, nz = 45, quantized = false } = {}) {
  // Deterministic procedural unwatermarked grid (nx * nz = 2025 vertices, 3872 triangles).
  const count = nx * nz;
  const pos = new Float32Array(count * 3);
  const qpos = quantized ? new Int16Array(count * 4) : null;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const idx = j * nx + i;
      const x = -10 + (20 * i) / (nx - 1);
      const z = -10 + (20 * j) / (nz - 1);
      const y = 0.5 + 0.35 * Math.sin(x * 0.73 + z * 0.41) + 0.12 * Math.cos(x * 1.19 - z * 0.87);
      if (quantized) {
        const qx = Math.round(x * 1000);
        const qy = Math.round(y * 1000);
        const qz = Math.round(z * 1000);
        qpos[idx * 4] = qx;
        qpos[idx * 4 + 1] = qy;
        qpos[idx * 4 + 2] = qz;
        qpos[idx * 4 + 3] = 0;
        minX = Math.min(minX, qx); minY = Math.min(minY, qy); minZ = Math.min(minZ, qz);
        maxX = Math.max(maxX, qx); maxY = Math.max(maxY, qy); maxZ = Math.max(maxZ, qz);
      } else {
        pos[idx * 3] = x;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = z;
        minX = Math.min(minX, x); minY = Math.min(minY, y); minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
      }
    }
  }

  const indices = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const idxArr = new Uint16Array(indices);
  const posBuf = Buffer.from((quantized ? qpos : pos).buffer);
  const idxBuf = Buffer.from(idxArr.buffer);
  const pad4 = b => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
  const pPad = pad4(posBuf);
  const iPad = pad4(idxBuf);
  const bin = Buffer.concat([pPad, iPad]);

  const json = {
    asset: { version: '2.0', generator: 'synthetic-unwatermarked' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [quantized ? { mesh: 0, scale: [0.001, 0.001, 0.001] } : { mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.6, 0.6, 0.6, 1] } }],
    accessors: [
      {
        bufferView: 0,
        componentType: quantized ? 5122 : 5126,
        count,
        type: 'VEC3',
        min: [minX, minY, minZ],
        max: [maxX, maxY, maxZ],
      },
      {
        bufferView: 1,
        componentType: 5123,
        count: idxArr.length,
        type: 'SCALAR',
      },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuf.length, ...(quantized ? { byteStride: 8 } : {}) },
      { buffer: 0, byteOffset: pPad.length, byteLength: idxBuf.length },
    ],
    buffers: [{ byteLength: bin.length }],
  };
  if (quantized) {
    json.extensionsUsed = ['KHR_mesh_quantization'];
    json.extensionsRequired = ['KHR_mesh_quantization'];
  }
  return buildGlbBuffer(json, bin, { gzip: false });
}

function makeDecoyMeshData(triTarget, seed = 1337) {
  // Deterministic unwatermarked decoy triangles with non-grid jittered coordinates.
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const side = Math.ceil(Math.sqrt(triTarget / 2)) + 1;
  const count = side * side;
  const pos = new Float32Array(count * 3);
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const k = j * side + i;
      const x = 42.123456 + i * 0.371234 + rand() * 0.09731;
      const y = 3.456789 + rand() * 1.83217;
      const z = -37.654321 + j * 0.412345 + rand() * 0.08817;
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
      min[0] = Math.min(min[0], x); min[1] = Math.min(min[1], y); min[2] = Math.min(min[2], z);
      max[0] = Math.max(max[0], x); max[1] = Math.max(max[1], y); max[2] = Math.max(max[2], z);
    }
  }
  const indices = [];
  for (let j = 0; j < side - 1; j++) {
    for (let i = 0; i < side - 1; i++) {
      const a = j * side + i;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return { pos, indices: new Uint32Array(indices), min, max, tris: indices.length / 3 };
}

function attackGlbNode(rawGlbBuf, { bakeNodeTransforms = false, decoyRatio = 0.65, prependDecoy = false, minDecoyVerts = 0 } = {}) {
  // Applies 5 simultaneous attacks:
  // 1) Strip ALL JSON metadata (copyright, extras, names, generator).
  // 2) Rename (done by caller filename).
  // 3) Swap material PBR properties.
  // 4) Dequantize KHR_mesh_quantization integer POSITION into raw 5126 FLOAT32 (optionally baking node transforms).
  // 5) Graft unwatermarked decoy triangles (appended or prepended before stolen geometry).
  const { json, bin } = parseGlbBuffer(rawGlbBuf);
  const outParts = [];
  let binOff = 0;
  const pad4 = b => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
  const pushBuf = b => {
    const off = binOff;
    const padded = pad4(b);
    outParts.push(padded);
    binOff += padded.length;
    return { off, len: b.length };
  };

  const newBvs = [];
  const newAccs = [];
  const newMeshes = [];
  const newNodes = [];
  let origTris = 0;

  const scene = json.scenes?.[json.scene ?? 0];
  const nodeList = scene?.nodes || [];

  const visitNode = (ni, parentT, parentS) => {
    const n = json.nodes[ni];
    if (!n) return;
    const nt = n.translation || [0, 0, 0];
    const ns = n.scale || [1, 1, 1];
    const tx = parentT[0] + parentS[0] * nt[0];
    const ty = parentT[1] + parentS[1] * nt[1];
    const tz = parentT[2] + parentS[2] * nt[2];
    const sx = parentS[0] * ns[0];
    const sy = parentS[1] * ns[1];
    const sz = parentS[2] * ns[2];

    if (n.mesh != null) {
      const mesh = json.meshes[n.mesh];
      const newPrims = [];

      for (const p of mesh.primitives || []) {
        const pa = json.accessors[p.attributes.POSITION];
        const pbv = json.bufferViews[pa.bufferView];
        const pStride = pbv.byteStride || (pa.componentType === 5126 ? 12 : 6);
        const pBase = (pbv.byteOffset || 0) + (pa.byteOffset || 0);
        const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);

        const fPos = new Float32Array(pa.count * 3);
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        const nf = pa.normalized
          ? (pa.componentType === 5123 ? 1 / 65535 : (pa.componentType === 5122 ? 1 / 32767 : 1))
          : 1;

        for (let i = 0; i < pa.count; i++) {
          const o = pBase + i * pStride;
          let x, y, z;
          if (pa.componentType === 5126) {
            x = dv.getFloat32(o, true); y = dv.getFloat32(o + 4, true); z = dv.getFloat32(o + 8, true);
          } else if (pa.componentType === 5122) {
            x = dv.getInt16(o, true); y = dv.getInt16(o + 2, true); z = dv.getInt16(o + 4, true);
          } else if (pa.componentType === 5123) {
            x = dv.getUint16(o, true); y = dv.getUint16(o + 2, true); z = dv.getUint16(o + 4, true);
          }
          if (bakeNodeTransforms) {
            x = tx + sx * (x * nf);
            y = ty + sy * (y * nf);
            z = tz + sz * (z * nf);
          } else if (pa.normalized && (pa.componentType === 5122 || pa.componentType === 5123)) {
            x *= nf; y *= nf; z *= nf;
          }
          fPos[i * 3] = x; fPos[i * 3 + 1] = y; fPos[i * 3 + 2] = z;
          min[0] = Math.min(min[0], x); min[1] = Math.min(min[1], y); min[2] = Math.min(min[2], z);
          max[0] = Math.max(max[0], x); max[1] = Math.max(max[1], y); max[2] = Math.max(max[2], z);
        }

        const pSlice = pushBuf(Buffer.from(fPos.buffer));
        const pBvIdx = newBvs.length;
        newBvs.push({ buffer: 0, byteOffset: pSlice.off, byteLength: pSlice.len });
        const pAccIdx = newAccs.length;
        newAccs.push({ bufferView: pBvIdx, componentType: 5126, count: pa.count, type: 'VEC3', min, max });

        let idxAccIdx;
        if (p.indices != null) {
          const ia = json.accessors[p.indices];
          const ibv = json.bufferViews[ia.bufferView];
          const compSz = ia.componentType === 5125 ? 4 : ia.componentType === 5123 ? 2 : 1;
          const iBase = (ibv.byteOffset || 0) + (ia.byteOffset || 0);
          const iArr = new Uint32Array(ia.count);
          for (let i = 0; i < ia.count; i++) {
            const o = iBase + i * (ibv.byteStride || compSz);
            iArr[i] = compSz === 4 ? dv.getUint32(o, true) : compSz === 2 ? dv.getUint16(o, true) : dv.getUint8(o);
          }
          origTris += Math.floor(ia.count / 3);
          const iSlice = pushBuf(Buffer.from(iArr.buffer));
          const iBvIdx = newBvs.length;
          newBvs.push({ buffer: 0, byteOffset: iSlice.off, byteLength: iSlice.len });
          idxAccIdx = newAccs.length;
          newAccs.push({ bufferView: iBvIdx, componentType: 5125, count: ia.count, type: 'SCALAR' });
        } else {
          origTris += Math.floor(pa.count / 3);
        }

        const primOut = { attributes: { POSITION: pAccIdx }, material: 0 };
        if (idxAccIdx != null) primOut.indices = idxAccIdx;
        newPrims.push(primOut);
      }

      const mIdx = newMeshes.length;
      newMeshes.push({ primitives: newPrims });
      const nodeOut = { mesh: mIdx };
      if (!bakeNodeTransforms) {
        if (tx || ty || tz) nodeOut.translation = [tx, ty, tz];
        if (sx !== 1 || sy !== 1 || sz !== 1) nodeOut.scale = [sx, sy, sz];
      }
      newNodes.push(nodeOut);
    }

    for (const c of n.children || []) visitNode(c, [tx, ty, tz], [sx, sy, sz]);
  };

  for (const ni of nodeList) visitNode(ni, [0, 0, 0], [1, 1, 1]);

  // Graft unwatermarked decoy triangles as an extra mesh/node (appended or prepended).
  const minVertTris = minDecoyVerts > 0 ? 2 * Math.pow(Math.max(1, Math.ceil(Math.sqrt(minDecoyVerts)) - 1), 2) : 0;
  const decoyTriTarget = Math.max(100, Math.ceil(origTris * decoyRatio), minVertTris);
  const decoy = makeDecoyMeshData(decoyTriTarget);
  const dPosSlice = pushBuf(Buffer.from(decoy.pos.buffer));
  const dPosBv = newBvs.length;
  newBvs.push({ buffer: 0, byteOffset: dPosSlice.off, byteLength: dPosSlice.len });
  const dPosAcc = newAccs.length;
  newAccs.push({
    bufferView: dPosBv,
    componentType: 5126,
    count: decoy.pos.length / 3,
    type: 'VEC3',
    min: decoy.min,
    max: decoy.max,
  });

  const dIdxSlice = pushBuf(Buffer.from(decoy.indices.buffer));
  const dIdxBv = newBvs.length;
  newBvs.push({ buffer: 0, byteOffset: dIdxSlice.off, byteLength: dIdxSlice.len });
  const dIdxAcc = newAccs.length;
  newAccs.push({ bufferView: dIdxBv, componentType: 5125, count: decoy.indices.length, type: 'SCALAR' });

  const decoyMeshObj = { primitives: [{ attributes: { POSITION: dPosAcc }, indices: dIdxAcc, material: 0 }] };
  if (prependDecoy) {
    for (const n of newNodes) {
      if (n.mesh != null) n.mesh += 1;
    }
    newMeshes.unshift(decoyMeshObj);
    newNodes.unshift({ mesh: 0 });
  } else {
    const dMeshIdx = newMeshes.length;
    newMeshes.push(decoyMeshObj);
    newNodes.push({ mesh: dMeshIdx });
  }

  const outBin = Buffer.concat(outParts);
  const outJson = {
    asset: { version: '2.0', generator: 'unknown-reexporter' },
    scene: 0,
    scenes: [{ nodes: newNodes.map((_, i) => i) }],
    nodes: newNodes,
    meshes: newMeshes,
    materials: [{
      pbrMetallicRoughness: {
        baseColorFactor: [0.17, 0.81, 0.34, 1.0],
        metallicFactor: 0.42,
        roughnessFactor: 0.28,
      },
    }],
    accessors: newAccs,
    bufferViews: newBvs,
    buffers: [{ byteLength: outBin.length }],
  };

  return {
    buffer: buildGlbBuffer(outJson, outBin, { gzip: false }),
    origTris,
    decoyTris: decoy.tris,
    decoyVerts: decoy.pos.length / 3,
  };
}

function findBlenderBinary() {
  for (const cand of ['/usr/bin/blender', 'blender']) {
    const r = spawnSync(cand, ['--version'], { encoding: 'utf8', timeout: 10000 });
    if (r.status === 0 && /Blender/i.test(r.stdout || '')) return cand;
  }
  return null;
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-wm-test-'));
let passedBlocks = 0;

try {
  const wmCache = new Map();
  let miniRegPath = null;

  // =========================================================================
  // Block 1: Watermark + verify representative real GLBs, extras, gltf-validator, BRAND_HINT, arch, optional registry
  // =========================================================================
  {
    // 1a. Quantized hero (changdeokgung-donhwamun.glb), float32 hero (gyeongju-cheomseongdae.glb),
    // and float32 fround-diff prop (alley-convex-mirror.glb)
    for (const rel of [
      'models/heroes/changdeokgung-donhwamun.glb',
      'models/heroes/gyeongju-cheomseongdae.glb',
      'models/alley-convex-mirror.glb',
    ]) {
      const src = path.join(ROOT, 'public', rel);
      const dst = path.join(tmpDir, path.basename(rel));
      fs.copyFileSync(src, dst);
      const res = watermarkFile(dst, { rootDir: ROOT, relPublicPath: rel });
      const buf = fs.readFileSync(dst);
      wmCache.set(rel, { res, buf, dst });
      const ver = verifyGlbBuffer(buf, { blind: false });
      const blind = verifyGlbBuffer(buf, { blind: true });
      assert.equal(ver.passed, true, `${rel}: full verification must pass`);
      assert.equal(ver.layer1.valid, true, `${rel}: Layer 1 metadata must be valid`);
      assert.equal(ver.layer1.copyright, WATERMARK_COPYRIGHT);
      assert.equal(ver.layer1.koopWatermark.license, WATERMARK_LICENSE);
      assert.equal(blind.passed, true, `${rel}: blind verification must pass`);
      assert.ok(blind.layer2.zScore >= 6.0, `${rel}: blind zScore ${blind.layer2.zScore} < 6.0`);
      const gv = await validateBytes(new Uint8Array(buf));
      assert.equal(gv.issues.numErrors, 0, `${rel}: gltf-validator errors: ${JSON.stringify(gv.issues.messages)}`);
      assert.equal(gv.issues.numWarnings, 0, `${rel}: gltf-validator warnings: ${JSON.stringify(gv.issues.messages)}`);
      assert.ok(res.geomBits >= 100, `${rel}: expected >= 100 carrier bits`);
    }

    // 1b. Float32 with existing asset.extras (snu-buildings.glb and snu-gate-plaza.glb)
    {
      const sbRel = 'zones/snu-buildings.glb';
      const sbRaw = fs.readFileSync(path.join(ROOT, 'public', sbRel));
      const origExtras = parseGlbBuffer(sbRaw).json.asset.extras;
      const sbWm = watermarkGlbBuffer(sbRaw, sbRel);
      const parsed = parseGlbBuffer(sbWm.buffer).json;
      assert.equal(parsed.asset.extras.source, origExtras.source, 'snu-buildings asset.extras.source must be preserved');
      assert.deepEqual(parsed.asset.extras.generators, origExtras.generators, 'snu-buildings asset.extras.generators must be preserved');
      assert.equal(parsed.asset.copyright, WATERMARK_COPYRIGHT);
      const ver = verifyGlbBuffer(sbWm.buffer, { blind: false });
      assert.equal(ver.passed, true, 'snu-buildings watermark verify must pass');
      assert.ok(ver.layer2.zScore >= 6.0, `snu-buildings zScore ${ver.layer2.zScore} < 6.0`);

      const sgRel = 'zones/snu-gate-plaza.glb';
      const sgRaw = fs.readFileSync(path.join(ROOT, 'public', sgRel));
      const sgOrigExtras = parseGlbBuffer(sgRaw).json.asset.extras;
      const sgWm = watermarkGlbBuffer(sgRaw, sgRel);
      const sgParsed = parseGlbBuffer(sgWm.buffer).json;
      assert.equal(sgParsed.asset.extras.src, sgOrigExtras.src, 'snu-gate-plaza asset.extras.src must be preserved');
      const sgVer = verifyGlbBuffer(sgWm.buffer, { blind: true });
      assert.equal(sgVer.passed, true, 'snu-gate-plaza blind verify must pass');
      assert.ok(sgVer.layer2.zScore >= 6.0, `snu-gate-plaza zScore ${sgVer.layer2.zScore} < 6.0`);
    }

    // 1c. EXT_meshopt_compression hero (jongno-tower.glb)
    {
      const rel = 'models/heroes/jongno-tower.glb';
      const dst = path.join(tmpDir, path.basename(rel));
      fs.copyFileSync(path.join(ROOT, 'public', rel), dst);
      const wm = watermarkFile(dst, { rootDir: ROOT, relPublicPath: rel });
      const wmBuf = fs.readFileSync(dst);
      wmCache.set(rel, { res: wm, buf: wmBuf, dst });
      const parsed = parseGlbBuffer(wmBuf).json;
      assert.ok(parsed.extensionsRequired?.includes('EXT_meshopt_compression'), 'jongno-tower must keep EXT_meshopt_compression');
      const ver = verifyGlbBuffer(wmBuf, { blind: false });
      const blind = verifyGlbBuffer(wmBuf, { blind: true });
      assert.equal(ver.passed, true, 'jongno-tower verify must pass');
      assert.equal(blind.passed, true, 'jongno-tower blind verify must pass');
      assert.ok(blind.layer2.zScore >= 6.0, `jongno-tower zScore ${blind.layer2.zScore} < 6.0`);
      const gv = await validateBytes(new Uint8Array(wmBuf));
      assert.equal(gv.issues.numErrors, 0, `jongno-tower gltf-validator errors: ${JSON.stringify(gv.issues.messages)}`);
      assert.equal(gv.issues.numWarnings, 0, `jongno-tower gltf-validator warnings: ${JSON.stringify(gv.issues.messages)}`);
    }

    // 1d. Gzipped meshopt zone (snu-roads.glb)
    {
      const rel = 'zones/snu-roads.glb';
      const raw = fs.readFileSync(path.join(ROOT, 'public', rel));
      assert.equal(isGzipBuffer(raw), true, 'snu-roads.glb must start as gzip');
      const wm = watermarkGlbBuffer(raw, rel);
      assert.equal(isGzipBuffer(wm.buffer), true, 'watermarked snu-roads.glb must remain gzip');
      const ver = verifyGlbBuffer(wm.buffer, { blind: false });
      const blind = verifyGlbBuffer(wm.buffer, { blind: true });
      assert.equal(ver.passed, true, 'snu-roads verify must pass');
      assert.equal(blind.passed, true, 'snu-roads blind verify must pass');
      assert.ok(blind.layer2.zScore >= 6.0, `snu-roads zScore ${blind.layer2.zScore} < 6.0`);
    }

    // 1e. BRAND_HINT asset sanitization (samsung-seocho.glb)
    {
      const rel = 'models/heroes/samsung-seocho.glb';
      const raw = fs.readFileSync(path.join(ROOT, 'public', rel));
      const wm = watermarkGlbBuffer(raw, rel);
      assert.ok(wm.watermarkId.startsWith('aid-'), `samsung-seocho watermarkId must be sanitized, got ${wm.watermarkId}`);
      assert.ok(!/samsung/i.test(wm.watermarkId), 'sanitized watermarkId must not contain brand word');
      const st = inspectGlb(wm.buffer);
      const chk = checkGlbStats(st, 'landmark', 'public/' + rel);
      const brandErrs = chk.errors.filter(e => /brand/i.test(e));
      assert.deepEqual(brandErrs, [], `samsung-seocho must have 0 BRAND_HINT errors, got: ${brandErrs.join('; ')}`);
    }

    // 1f. Unit arch Layer 1 only (models/arch/39.glb)
    {
      const rel = 'models/arch/39.glb';
      const raw = fs.readFileSync(path.join(ROOT, 'public', rel));
      const origParsed = parseGlbBuffer(raw);
      const wm = watermarkGlbBuffer(raw, rel);
      assert.equal(wm.mode, 'layer1-unit-arch');
      assert.equal(wm.geomStep, 0);
      assert.equal(wm.geomMask, 0);
      assert.equal(wm.geomBits, 0);
      assert.equal(wm.moved, 0);
      const wmParsed = parseGlbBuffer(wm.buffer);
      assert.equal(Buffer.compare(origParsed.bin, wmParsed.bin), 0, 'unit arch BIN chunk must remain byte-identical');
      assert.deepEqual(wmParsed.json.materials[0].extras, origParsed.json.materials[0].extras, 'unit arch material.extras must be preserved');
      assert.deepEqual(wmParsed.json.accessors[0].min, origParsed.json.accessors[0].min, 'unit arch min bounds must remain exact');
      assert.deepEqual(wmParsed.json.accessors[0].max, origParsed.json.accessors[0].max, 'unit arch max bounds must remain exact');
      const ver = verifyGlbBuffer(wm.buffer, { blind: false });
      assert.equal(ver.passed, true);
      assert.equal(ver.mode, 'layer1-unit-arch');
    }

    // 1g. If Wave W2 registry exists on disk, verify on-disk watermarked GLBs and registry sync.
    const regAbs = path.join(ROOT, DEFAULT_REGISTRY_REL);
    if (fs.existsSync(regAbs)) {
      const regRaw = fs.readFileSync(regAbs, 'utf8');
      assert.ok(!/[\u2014\u2013\u00b7]/.test(regRaw), 'registry must contain zero forbidden punctuation');
      const reg = JSON.parse(regRaw);
      const byPath = new Map(reg.assets.map(a => [a.path, a]));
      for (const rel of [
        'models/heroes/jongmyo.glb',
        'models/heroes/gyeongju-donggung-wolji.glb',
        'models/heroes/gyeongju-bunhwangsa-pagoda.glb',
        'models/heroes/ganghwa-bugeunri-dolmen.glb',
        'models/heroes/changdeokgung-donhwamun.glb',
        'models/heroes/gyeongju-cheomseongdae.glb',
        'models/heroes/jongno-tower.glb',
        'models/alley-convex-mirror.glb',
        'zones/snu-roads.glb',
        'zones/snu-gate-plaza.glb',
        'models/arch/39.glb',
      ]) {
        const entry = byPath.get(rel);
        assert.ok(entry, `registry missing ${rel}`);
        const diskBuf = fs.readFileSync(path.join(ROOT, 'public', rel));
        assert.equal(sha256Hex(diskBuf), entry.sha256, `registry sha256 mismatch for ${rel}`);
        const ver = verifyGlbBuffer(diskBuf, { blind: false });
        assert.equal(ver.passed, true, `on-disk ${rel} failed watermark verification`);
      }
    }

    passedBlocks++;
    console.log('  ok Block 1: Layer 1 + Layer 2 verification across all GLB formats & guards');
  }

  // =========================================================================
  // Block 2: Strict Idempotency (0 Bytes Changed on Second Pass)
  // =========================================================================
  {
    for (const rel of [
      'models/heroes/changdeokgung-donhwamun.glb',
      'models/heroes/gyeongju-cheomseongdae.glb',
      'models/alley-convex-mirror.glb',
      'models/heroes/jongno-tower.glb',
      'models/seoul-signal.glb',
    ]) {
      let dst;
      if (wmCache.has(rel)) {
        dst = wmCache.get(rel).dst;
      } else {
        dst = path.join(tmpDir, 'idemp-' + path.basename(rel));
        fs.copyFileSync(path.join(ROOT, 'public', rel), dst);
        watermarkFile(dst, { rootDir: ROOT, relPublicPath: rel });
      }
      const pass1 = fs.readFileSync(dst);
      const res2 = watermarkFile(dst, { rootDir: ROOT, relPublicPath: rel });
      const pass2 = fs.readFileSync(dst);
      assert.equal(res2.changed, false, `${rel}: second pass must report changed=false`);
      assert.equal(Buffer.compare(pass1, pass2), 0, `${rel}: second pass must change exact 0 bytes`);
    }
    passedBlocks++;
    console.log('  ok Block 2: Strict idempotency (exact 0 bytes changed on second pass)');
  }

  // =========================================================================
  // Block 3: Strict Third-Party Exclusion
  // =========================================================================
  {
    const regAbs = path.join(ROOT, DEFAULT_REGISTRY_REL);
    const reg = fs.existsSync(regAbs) ? JSON.parse(fs.readFileSync(regAbs, 'utf8')) : null;
    const tp = verifyThirdPartyUntouched(ROOT, reg);
    assert.ok(tp.checked >= 96, `expected >= 96 excluded third-party GLBs, checked ${tp.checked}`);
    assert.deepEqual(tp.violations, [], `third-party exclusion violations: ${tp.violations.join('; ')}`);

    // Own-work contributions with a separate CC BY licence must not be
    // republished as CC BY-SA when refreshing the rest of the catalogue.
    for (const rel of ['models/gallery-plinth.glb','models/lobby-atm.glb','models/indoor-drink-vendor.glb']) {
      assert.ok(watermarkFile('public/' + rel, { checkOnly: true }).refused, rel);
      assert.ok(!reg?.assets.some(e => e.path === rel), rel);
    }
    const live = path.join(ROOT, 'public/models/heroes/gyeongju-cheomseongdae.glb');
    const preview = path.join(tmpDir, 'cheom-preview.glb');
    const original = fs.readFileSync(live);
    const { json, bin } = parseGlbBuffer(original);
    delete json.asset.extras.koopWatermark;
    fs.writeFileSync(preview, buildGlbBuffer(json, bin));
    const ledger = reg && fs.readFileSync(regAbs);
    if (ledger) {
      markHeritageGlb('gyeongju-cheomseongdae', preview);
      assert.ok(verifyGlbBuffer(fs.readFileSync(preview)).passed);
      assert.throws(() => markHeritageGlb('gyeongju-donggung-wolji', live), /named hero/);
      assert.deepEqual(fs.readFileSync(regAbs), ledger);
      assert.deepEqual(fs.readFileSync(live), original);
    }

    // Verify all 3 Poly Haven manifests remain CC0-1.0 with ownWork !== true
    for (const mf of [
      'contributions/assets/wall-ac-unit-polyhaven.json',
      'contributions/assets/facade-detail-atlas-polyhaven.json',
      'contributions/assets/facade-villa-brick-polyhaven.json',
    ]) {
      const doc = JSON.parse(fs.readFileSync(path.join(ROOT, mf), 'utf8'));
      assert.equal(doc.license, 'CC0-1.0', `${mf} must remain CC0-1.0`);
      assert.notEqual(doc.ownWork, true, `${mf} must keep ownWork !== true`);
    }

    // Verify CLI refuses --file on excluded third-party path without modifying it (including --id override bypass)
    const phPath = path.join(ROOT, 'public/models/wall-ac-unit-polyhaven.glb');
    const beforeSha = sha256Hex(fs.readFileSync(phPath));
    const cli = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts/watermark-assets.mjs'), '--file', 'public/models/wall-ac-unit-polyhaven.glb'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(cli.status, 2, `watermark-assets.mjs must refuse excluded third-party path with exit 2, got ${cli.status}`);
    assert.equal(sha256Hex(fs.readFileSync(phPath)), beforeSha, 'wall-ac-unit-polyhaven.glb must remain byte-identical');

    const cliBypass = spawnSync(
      process.execPath,
      [
        path.join(ROOT, 'scripts/watermark-assets.mjs'),
        '--file', 'public/models/wall-ac-unit-polyhaven.glb',
        '--id', 'models/heroes/fake.glb',
        '--check',
      ],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(
      cliBypass.status,
      2,
      `watermark-assets.mjs --file <third-party> --id <fake> --check must exit 2, got ${cliBypass.status}`
    );
    assert.equal(sha256Hex(fs.readFileSync(phPath)), beforeSha, 'wall-ac-unit-polyhaven.glb must remain untouched after --id bypass attempt');

    passedBlocks++;
    console.log(`  ok Block 3: Strict third-party exclusion (${tp.checked} GLBs + 3 Poly Haven manifests untouched)`);
  }

  // =========================================================================
  // Block 4: Negative / False-Positive Check
  // =========================================================================
  {
    const synthFloat = makeSyntheticGridGlb({ nx: 45, nz: 45, quantized: false });
    const synthQuant = makeSyntheticGridGlb({ nx: 45, nz: 45, quantized: true });
    const phBuf = fs.readFileSync(path.join(ROOT, 'public/models/wall-ac-unit-polyhaven.glb'));

    for (const [label, buf] of [
      ['synthetic-float32', synthFloat],
      ['synthetic-quantized', synthQuant],
      ['wall-ac-unit-polyhaven', phBuf],
    ]) {
      const { json, bin } = parseGlbBuffer(buf);
      const l1 = inspectLayer1Metadata(json, bin);
      assert.equal(l1.present, false, `${label}: Layer 1 must not be present`);
      const blind = verifyGlbBuffer(buf, { blind: true });
      assert.equal(blind.passed, false, `${label}: unwatermarked asset must FAIL blind detection`);
      assert.ok(blind.layer2.zScore < 3.5, `${label}: false-positive zScore ${blind.layer2.zScore} >= 3.5`);
    }

    passedBlocks++;
    console.log('  ok Block 4: Negative / false-positive test passed (all unwatermarked meshes z < 3.5)');
  }

  // =========================================================================
  // Block 5: Unconditional Pure-Node 5-Attack Survival Test (Runs Always, Including CI)
  // =========================================================================
  {
    // 5a. Quantized hero (changdeokgung-donhwamun.glb): strip metadata + rename + swap materials + dequantize to float32 + graft >=50% decoy
    const qRel = 'models/heroes/changdeokgung-donhwamun.glb';
    const qEntry = wmCache.get(qRel);
    const qAttack = attackGlbNode(qEntry.buf, { bakeNodeTransforms: false, decoyRatio: 0.65 });
    assert.ok(qAttack.decoyTris >= qAttack.origTris * 0.5, '5a: decoy triangles must be >= 50% of original');
    const qAttackPath = path.join(tmpDir, 'stolen-palace-renamed.glb');
    fs.writeFileSync(qAttackPath, qAttack.buffer);

    const cli5a = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', qAttackPath, '--blind', '--json'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(cli5a.status, 0, `5a blind CLI failed: ${cli5a.stderr || cli5a.stdout}`);
    const out5a = JSON.parse(cli5a.stdout);
    assert.equal(out5a.layer1.present, false);
    assert.equal(out5a.layer2.passed, true);
    assert.ok(out5a.layer2.zScore >= 6.0, `5a blind zScore ${out5a.layer2.zScore} < 6.0`);

    // 5b. Quantized hero with Apply-All-Transforms baked into world float32 -> registry-assisted recovery
    const qBaked = attackGlbNode(qEntry.buf, { bakeNodeTransforms: true, decoyRatio: 0.65 });
    const qBakedPath = path.join(tmpDir, 'stolen-palace-baked.glb');
    fs.writeFileSync(qBakedPath, qBaked.buffer);
    miniRegPath = path.join(tmpDir, 'mini-registry.json');
    fs.writeFileSync(miniRegPath, JSON.stringify({
      version: 1,
      assets: [buildRegistryEntry({ path: qRel, ...qEntry.res })],
    }));

    const cli5b = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', qBakedPath, '--blind', '--registry', miniRegPath, '--json'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(cli5b.status, 0, `5b registry-recovery CLI failed: ${cli5b.stderr || cli5b.stdout}`);
    const out5b = JSON.parse(cli5b.stdout);
    assert.equal(out5b.layer2.passed, true);
    assert.equal(out5b.layer2.method, 'registry-transform');
    assert.ok(out5b.layer2.zScore >= 6.0, `5b registry recovery zScore ${out5b.layer2.zScore} < 6.0`);

    // 5b2. Pure-Node prepended 900-vertex decoy BEFORE baked quantized hero -> registry-assisted recovery must PASS
    const qPrepend = attackGlbNode(qEntry.buf, {
      bakeNodeTransforms: true,
      decoyRatio: 0,
      prependDecoy: true,
      minDecoyVerts: 900,
    });
    assert.ok(qPrepend.decoyVerts >= 900, `5b2: expected >= 900 prepended decoy verts, got ${qPrepend.decoyVerts}`);
    const qPrependPath = path.join(tmpDir, 'stolen-palace-prepended-decoy.glb');
    fs.writeFileSync(qPrependPath, qPrepend.buffer);

    const cli5b2 = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', qPrependPath, '--blind', '--registry', miniRegPath, '--json'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(cli5b2.status, 0, `5b2 prepended-decoy registry CLI failed: ${cli5b2.stderr || cli5b2.stdout}`);
    const out5b2 = JSON.parse(cli5b2.stdout);
    assert.equal(out5b2.layer2.passed, true);
    assert.equal(out5b2.layer2.method, 'registry-transform');
    assert.ok(out5b2.layer2.zScore >= 6.0, `5b2 prepended-decoy zScore ${out5b2.layer2.zScore} < 6.0`);

    // 5c. Float32 hero (gyeongju-cheomseongdae.glb): strip metadata + rename + swap materials + graft >=50% decoy
    const fRel = 'models/heroes/gyeongju-cheomseongdae.glb';
    const fEntry = wmCache.get(fRel);
    const fAttack = attackGlbNode(fEntry.buf, { bakeNodeTransforms: true, decoyRatio: 0.65 });
    const fAttackPath = path.join(tmpDir, 'stolen-tower-renamed.glb');
    fs.writeFileSync(fAttackPath, fAttack.buffer);

    const cli5c = spawnSync(
      process.execPath,
      [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', fAttackPath, '--blind', '--json'],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.equal(cli5c.status, 0, `5c blind CLI failed: ${cli5c.stderr || cli5c.stdout}`);
    const out5c = JSON.parse(cli5c.stdout);
    assert.equal(out5c.layer2.passed, true);
    assert.ok(out5c.layer2.zScore >= 6.0, `5c blind zScore ${out5c.layer2.zScore} < 6.0`);

    passedBlocks++;
    console.log(
      `  ok Block 5: Pure-Node 5-attack survival (quant-blind z=${out5a.layer2.zScore}, ` +
      `baked-registry z=${out5b.layer2.zScore}, prepended-900v-registry z=${out5b2.layer2.zScore}, float-blind z=${out5c.layer2.zScore})`
    );
  }

  // =========================================================================
  // Block 6: Real Blender 4.0.2 Round-Trip Attacks (Float32 Blind + Quantized Pre-existing/Joined Decoy Apply All Transforms)
  // =========================================================================
  {
    const blenderBin = findBlenderBinary();
    if (!blenderBin) {
      if (REQUIRE_BLENDER) {
        throw new Error('--require-blender specified but Blender binary was not found');
      }
      console.log('  [SKIP] Block 6: Blender binary not available on this host; Block 5 pure-Node attack test already passed');
    } else {
      const fRel = 'models/heroes/gyeongju-cheomseongdae.glb';
      const fEntry = wmCache.get(fRel);
      const qRel = 'models/heroes/changdeokgung-donhwamun.glb';
      const qEntry = wmCache.get(qRel);

      const outFloatPath = path.join(tmpDir, 'blender-attacked-export.glb');
      const outPreexistPath = path.join(tmpDir, 'blender-preexisting-applied.glb');
      const outJoinedPath = path.join(tmpDir, 'blender-joined-applied.glb');
      const pyPath = path.join(tmpDir, 'blender_attack.py');
      const origTris = fEntry.res.tris;

      const pyScript = [
        'import sys, bpy, bmesh',
        'argv = sys.argv[sys.argv.index("--") + 1:]',
        'f_src, f_dst, q_src, q_pre_dst, q_join_dst = argv[0], argv[1], argv[2], argv[3], argv[4]',
        '',
        'def make_swapped_mat():',
        '    mat = bpy.data.materials.new(name="Swapped_Material")',
        '    mat.use_nodes = True',
        '    bsdf = mat.node_tree.nodes.get("Principled BSDF")',
        '    if bsdf:',
        '        bsdf.inputs["Base Color"].default_value = (0.2, 0.7, 0.4, 1.0)',
        '        bsdf.inputs["Roughness"].default_value = 0.35',
        '    return mat',
        '',
        'def strip_and_recolor(mat):',
        '    for i, obj in enumerate(list(bpy.data.objects)):',
        '        obj.name = f"StolenObj_{i}"',
        '        for k in list(obj.keys()):',
        '            del obj[k]',
        '        if obj.type == "MESH":',
        '            obj.data.name = f"StolenMesh_{i}"',
        '            for k in list(obj.data.keys()):',
        '                del obj.data[k]',
        '            obj.data.materials.clear()',
        '            obj.data.materials.append(mat)',
        '',
        'def create_decoy(name, subdivisions, offset, mat):',
        '    bm = bmesh.new()',
        '    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1.8)',
        '    for v in bm.verts:',
        '        v.co.x += offset[0]',
        '        v.co.y += offset[1]',
        '        v.co.z += offset[2]',
        '    mesh = bpy.data.meshes.new(name + "Mesh")',
        '    bm.to_mesh(mesh)',
        '    bm.free()',
        '    mesh.materials.append(mat)',
        '    obj = bpy.data.objects.new(name, mesh)',
        '    bpy.context.scene.collection.objects.link(obj)',
        '    return obj',
        '',
        '# Case 6a: Float32 hero blind round-trip with >= 50% decoy',
        'bpy.ops.wm.read_factory_settings(use_empty=True)',
        'bpy.ops.import_scene.gltf(filepath=f_src)',
        'mat = make_swapped_mat()',
        'strip_and_recolor(mat)',
        'create_decoy("DecoyObj", 5, (12.3456, 4.5678, 2.3456), mat)',
        'bpy.ops.export_scene.gltf(filepath=f_dst, export_format="GLB", export_extras=False, export_copyright="", export_apply=True, export_yup=True)',
        '',
        '# Case 6b-i: Pre-existing >= 162-vert scene object BEFORE importing quantized hero + Apply All Transforms',
        'bpy.ops.wm.read_factory_settings(use_empty=True)',
        'mat = make_swapped_mat()',
        'create_decoy("ExistingGround", 3, (28.1234, -14.5678, 1.2345), mat)',
        'bpy.ops.import_scene.gltf(filepath=q_src)',
        'strip_and_recolor(mat)',
        'bpy.ops.object.select_all(action="DESELECT")',
        'meshes = [o for o in bpy.data.objects if o.type == "MESH"]',
        'for o in meshes:',
        '    o.select_set(True)',
        'bpy.context.view_layer.objects.active = meshes[0]',
        'bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)',
        'bpy.ops.export_scene.gltf(filepath=q_pre_dst, export_format="GLB", export_extras=False, export_copyright="", export_apply=True, export_yup=True)',
        '',
        '# Case 6b-ii: Joined decoy-first mesh + Apply All Transforms on quantized hero',
        'bpy.ops.wm.read_factory_settings(use_empty=True)',
        'mat = make_swapped_mat()',
        'lead_decoy = create_decoy("LeadingDecoy", 4, (-25.4321, 18.7654, 2.1111), mat)',
        'bpy.ops.import_scene.gltf(filepath=q_src)',
        'strip_and_recolor(mat)',
        'bpy.ops.object.select_all(action="DESELECT")',
        'for o in bpy.data.objects:',
        '    if o.type == "MESH":',
        '        o.select_set(True)',
        'bpy.context.view_layer.objects.active = lead_decoy',
        'bpy.ops.object.join()',
        'bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)',
        'bpy.ops.export_scene.gltf(filepath=q_join_dst, export_format="GLB", export_extras=False, export_copyright="", export_apply=True, export_yup=True)',
      ].join('\n');
      fs.writeFileSync(pyPath, pyScript, 'utf8');

      const bl = spawnSync(
        blenderBin,
        [
          '--background', '--factory-startup', '--python-exit-code', '1', '--python', pyPath, '--',
          fEntry.dst, outFloatPath, qEntry.dst, outPreexistPath, outJoinedPath,
        ],
        { cwd: tmpDir, encoding: 'utf8', timeout: 90000 }
      );
      assert.equal(bl.status, 0, `Blender round-trip failed (rc=${bl.status}): ${bl.stderr || bl.stdout}`);
      assert.ok(fs.existsSync(outFloatPath), 'Blender did not produce float32 output GLB');
      assert.ok(fs.existsSync(outPreexistPath), 'Blender did not produce pre-existing scene output GLB');
      assert.ok(fs.existsSync(outJoinedPath), 'Blender did not produce joined decoy-first output GLB');

      // Verify 6a: float32 blind survival
      const outBuf = fs.readFileSync(outFloatPath);
      const parsedOut = parseGlbBuffer(outBuf);
      assert.equal(parsedOut.json.asset?.copyright, undefined, 'Blender export must have stripped asset.copyright');
      assert.equal(parsedOut.json.asset?.extras, undefined, 'Blender export must have stripped asset.extras');
      const posCompTypes = parsedOut.json.meshes.flatMap(m => m.primitives.map(p => parsedOut.json.accessors[p.attributes.POSITION].componentType));
      assert.ok(posCompTypes.every(ct => ct === 5126), `Blender export must be float32 (5126), got ${posCompTypes}`);

      const cli6a = spawnSync(
        process.execPath,
        [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', outFloatPath, '--blind', '--json'],
        { cwd: ROOT, encoding: 'utf8' }
      );
      assert.equal(cli6a.status, 0, `Blender 6a blind verification failed: ${cli6a.stderr || cli6a.stdout}`);
      const out6a = JSON.parse(cli6a.stdout);
      assert.ok(out6a.tris >= Math.floor(origTris * 1.5), `Blender export tris ${out6a.tris} < 1.5 * ${origTris}`);
      assert.equal(out6a.layer2.passed, true);
      assert.ok(out6a.layer2.zScore >= 6.0, `Blender 6a blind zScore ${out6a.layer2.zScore} < 6.0`);

      // Verify 6b-i: pre-existing >= 162-vert scene object + Apply All Transforms -> --blind --registry PASS
      const cli6b1 = spawnSync(
        process.execPath,
        [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', outPreexistPath, '--blind', '--registry', miniRegPath, '--json'],
        { cwd: ROOT, encoding: 'utf8' }
      );
      assert.equal(cli6b1.status, 0, `Blender 6b-i pre-existing scene verification failed: ${cli6b1.stderr || cli6b1.stdout}`);
      const out6b1 = JSON.parse(cli6b1.stdout);
      assert.equal(out6b1.layer2.passed, true);
      assert.equal(out6b1.layer2.method, 'registry-transform');
      assert.ok(out6b1.layer2.zScore >= 6.0, `Blender 6b-i zScore ${out6b1.layer2.zScore} < 6.0`);

      // Verify 6b-ii: joined decoy-first + Apply All Transforms -> --blind --registry PASS
      const cli6b2 = spawnSync(
        process.execPath,
        [path.join(ROOT, 'scripts/verify-asset-watermark.mjs'), '--file', outJoinedPath, '--blind', '--registry', miniRegPath, '--json'],
        { cwd: ROOT, encoding: 'utf8' }
      );
      assert.equal(cli6b2.status, 0, `Blender 6b-ii joined decoy-first verification failed: ${cli6b2.stderr || cli6b2.stdout}`);
      const out6b2 = JSON.parse(cli6b2.stdout);
      assert.equal(out6b2.layer2.passed, true);
      assert.equal(out6b2.layer2.method, 'registry-transform');
      assert.ok(out6b2.layer2.zScore >= 6.0, `Blender 6b-ii zScore ${out6b2.layer2.zScore} < 6.0`);

      passedBlocks++;
      console.log(
        `  ok Block 6: Real Blender 4.0.2 round-trip attacks survived ` +
        `(float-blind z=${out6a.layer2.zScore}, preexist-162v-applied z=${out6b1.layer2.zScore}, joined-decoy-first-applied z=${out6b2.layer2.zScore})`
      );
    }
  }

  console.log(`[asset-watermark tests] ${passedBlocks} block(s) passed`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
