// Deterministic single-primitive vertex-color GLB flattener for glb-lite.js runtime (+0 B JS).
// Keeps original art/local-assets multi-primitive GLBs untouched to avoid upstream merge conflicts,
// and emits 1-primitive COLOR_0 runtime variants (-vc.glb) with identical geometry & bounds.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function readGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const jLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jLen).toString('utf8'));
  const binStart = 20 + jLen + 8;
  const binLen = buf.readUInt32LE(20 + jLen);
  const bin = buf.subarray(binStart, binStart + binLen);
  return { gltf, bin };
}

function readAccessor(gltf, bin, idx) {
  const acc = gltf.accessors[idx];
  const bv = gltf.bufferViews[acc.bufferView];
  const comps = TYPE_SIZE[acc.type] || 1;
  const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count * comps;
  const ct = acc.componentType;
  if (ct === 5126) return { data: new Float32Array(bin.buffer, bin.byteOffset + off, count), acc, comps };
  if (ct === 5123) return { data: new Uint16Array(bin.buffer, bin.byteOffset + off, count), acc, comps };
  if (ct === 5125) return { data: new Uint32Array(bin.buffer, bin.byteOffset + off, count), acc, comps };
  if (ct === 5121) return { data: new Uint8Array(bin.buffer, bin.byteOffset + off, count), acc, comps };
  throw new Error(`Unsupported componentType ${ct}`);
}

function writeSinglePrimVcGlb(outPath, meshName, positions, normals, colors, indices, { roughness = 0.72, metallic = 0.08 } = {}) {
  const vCount = positions.length / 3;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }

  const posBuf = Buffer.from(positions.buffer, positions.byteOffset, positions.byteLength);
  const normBuf = Buffer.from(normals.buffer, normals.byteOffset, normals.byteLength);
  const colBuf = Buffer.from(colors.buffer, colors.byteOffset, colors.byteLength);
  const idxArr = vCount < 65536 ? new Uint16Array(indices) : new Uint32Array(indices);
  const idxCt = vCount < 65536 ? 5123 : 5125;
  const idxBuf = Buffer.from(idxArr.buffer, idxArr.byteOffset, idxArr.byteLength);

  const pad4 = b => (b.length % 4 === 0 ? b : Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]));
  const chunks = [posBuf, normBuf, colBuf, idxBuf];
  const offsets = [];
  let cur = 0;
  for (const c of chunks) {
    offsets.push(cur);
    cur += pad4(c).length;
  }
  const binChunk = Buffer.concat(chunks.map(pad4));

  const gltf = {
    asset: { version: '2.0', generator: 'seoulworld-rpg flatten-glb-vc.mjs' },
    scene: 0,
    scenes: [{ name: 'Scene', nodes: [0] }],
    nodes: [{ name: meshName, mesh: 0, extras: { provenance: 'illustrative', placement: 'runtime-vc' } }],
    materials: [{
      name: 'AssetPBR',
      doubleSided: true,
      pbrMetallicRoughness: { metallicFactor: metallic, roughnessFactor: roughness },
    }],
    meshes: [{
      name: meshName,
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
        indices: 3,
        material: 0,
      }],
    }],
    bufferViews: [
      { buffer: 0, byteOffset: offsets[0], byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: offsets[1], byteLength: normBuf.length, target: 34962 },
      { buffer: 0, byteOffset: offsets[2], byteLength: colBuf.length, target: 34962 },
      { buffer: 0, byteOffset: offsets[3], byteLength: idxBuf.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vCount, type: 'VEC3', min: [minX, minY, minZ], max: [maxX, maxY, maxZ] },
      { bufferView: 1, componentType: 5126, count: vCount, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: vCount, type: 'VEC3' },
      { bufferView: 3, componentType: idxCt, count: idxArr.length, type: 'SCALAR' },
    ],
    buffers: [{ byteLength: binChunk.length }],
  };

  let jsonBytes = Buffer.from(JSON.stringify(gltf), 'utf8');
  if (jsonBytes.length % 4 !== 0) {
    jsonBytes = Buffer.concat([jsonBytes, Buffer.from(' '.repeat(4 - (jsonBytes.length % 4)), 'utf8')]);
  }
  const totalLen = 12 + 8 + jsonBytes.length + 8 + binChunk.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jsonHdr = Buffer.alloc(8);
  jsonHdr.writeUInt32LE(jsonBytes.length, 0);
  jsonHdr.writeUInt32LE(0x4e4f534a, 4);

  const binHdr = Buffer.alloc(8);
  binHdr.writeUInt32LE(binChunk.length, 0);
  binHdr.writeUInt32LE(0x004e4942, 4);

  fs.writeFileSync(outPath, Buffer.concat([header, jsonHdr, jsonBytes, binHdr, binChunk]));
  console.log(`Wrote ${path.relative(ROOT, outPath)}: ${vCount} verts, ${idxArr.length / 3} tris, ${totalLen} B`);
}

function appendPrim(out, gltf, bin, prim, fallbackRgb = null) {
  const pos = readAccessor(gltf, bin, prim.attributes.POSITION).data;
  const norm = readAccessor(gltf, bin, prim.attributes.NORMAL).data;
  const idx = readAccessor(gltf, bin, prim.indices).data;
  const vCount = pos.length / 3;
  const baseV = out.pos.length / 3;
  for (let i = 0; i < pos.length; i++) out.pos.push(pos[i]);
  for (let i = 0; i < norm.length; i++) out.norm.push(norm[i]);
  if (prim.attributes.COLOR_0 != null) {
    const { data: raw, acc, comps } = readAccessor(gltf, bin, prim.attributes.COLOR_0);
    const denom = acc.componentType === 5123 ? 65535 : acc.componentType === 5121 ? 255 : 1;
    for (let i = 0; i < vCount; i++) {
      out.col.push(raw[i * comps] / denom, raw[i * comps + 1] / denom, raw[i * comps + 2] / denom);
    }
  } else {
    const rgb = fallbackRgb || [0.5, 0.5, 0.5];
    for (let i = 0; i < vCount; i++) out.col.push(rgb[0], rgb[1], rgb[2]);
  }
  for (let i = 0; i < idx.length; i++) out.idx.push(baseV + idx[i]);
}

function pushUpQuad(out, x0, z0, x1, z1, y, rgb) {
  const baseV = out.pos.length / 3;
  // Counter-clockwise when viewed from +Y
  out.pos.push(
    x0, y, z0,
    x0, y, z1,
    x1, y, z1,
    x1, y, z0,
  );
  for (let i = 0; i < 4; i++) {
    out.norm.push(0, 1, 0);
    out.col.push(rgb[0], rgb[1], rgb[2]);
  }
  out.idx.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
}

const srgbToLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

// 1. Soil rake: lossless merge of prim[0] (steel head/stays/socket) + prim[1] (sealed timber handle)
{
  const src = path.join(ROOT, 'public/models/seoul-park-soil-rake-illustrative.glb');
  const dst = path.join(ROOT, 'public/models/seoul-park-soil-rake-illustrative-vc.glb');
  const { gltf, bin } = readGlb(src);
  const out = { pos: [], norm: [], col: [], idx: [] };
  for (const prim of gltf.meshes[0].primitives) appendPrim(out, gltf, bin, prim);
  writeSinglePrimVcGlb(
    dst, 'Asset',
    new Float32Array(out.pos), new Float32Array(out.norm), new Float32Array(out.col), out.idx,
    { roughness: 0.65, metallic: 0.18 },
  );
}

// 2. Park baduk table with bearing pads: merge honed stone + bearing pads + crisp vertex-colored 19x19 baduk board & 9 star points
{
  const src = path.join(ROOT, 'public/models/park-baduk-table-illustrative-bearing-pads.glb');
  const dst = path.join(ROOT, 'public/models/park-baduk-table-illustrative-bearing-pads-vc.glb');
  const { gltf, bin } = readGlb(src);
  const out = { pos: [], norm: [], col: [], idx: [] };
  const stoneRgb = gltf.materials[0].pbrMetallicRoughness.baseColorFactor.slice(0, 3);
  const padRgb = gltf.materials[2].pbrMetallicRoughness.baseColorFactor.slice(0, 3);
  const boardRgb = [0.73, 0.64, 0.48].map(srgbToLin);
  const inkRgb = [0.19, 0.16, 0.13].map(srgbToLin);

  // Honed stone body + top stone border + recessed rubber bearing pads (exact source meshes)
  appendPrim(out, gltf, bin, gltf.meshes[0].primitives[0], stoneRgb);
  appendPrim(out, gltf, bin, gltf.meshes[0].primitives[1], stoneRgb);
  appendPrim(out, gltf, bin, gltf.meshes[0].primitives[2], padRgb);

  // Baduk playing panel + 19x19 grid + 9 star points matching gen_illustrative_park_baduk_table.py proportions
  const W = 0.78;
  const pxToCoord = px => (px / 256 - 0.5) * W;
  const margin = 38, step = 10, last = margin + 18 * step;
  const pMin = pxToCoord(margin - 8), pMax = pxToCoord(last + 8);
  pushUpQuad(out, pMin, pMin, pMax, pMax, 0.7506, boardRgb);

  const gMin = pxToCoord(margin), gMax = pxToCoord(last);
  const halfLine = 0.0022;
  for (let i = 0; i < 19; i++) {
    const c = pxToCoord(margin + i * step);
    const hw = (i === 0 || i === 18) ? halfLine * 1.45 : halfLine;
    // Vertical & horizontal grid lines
    pushUpQuad(out, c - hw, gMin - hw, c + hw, gMax + hw, 0.7513, inkRgb);
    pushUpQuad(out, gMin - hw, c - hw, gMax + hw, c + hw, 0.7514, inkRgb);
  }
  const starHalf = 0.0062;
  for (const si of [3, 9, 15]) {
    for (const sj of [3, 9, 15]) {
      const cx = pxToCoord(margin + si * step), cz = pxToCoord(margin + sj * step);
      pushUpQuad(out, cx - starHalf, cz - starHalf, cx + starHalf, cz + starHalf, 0.7518, inkRgb);
    }
  }

  writeSinglePrimVcGlb(
    dst, 'BadukTable',
    new Float32Array(out.pos), new Float32Array(out.norm), new Float32Array(out.col), out.idx,
    { roughness: 0.81, metallic: 0.0 },
  );
}

// Helper for lossless multi-primitive COLOR_0 merge (identical geometry, bounds, vertex colors)
function flattenLossless(srcName, dstName, meshName, { roughness = 0.72, metallic = 0.08, colorTransform = null } = {}) {
  const src = path.join(ROOT, 'public/models', srcName);
  const dst = path.join(ROOT, 'public/models', dstName);
  const { gltf, bin } = readGlb(src);
  const out = { pos: [], norm: [], col: [], idx: [] };
  for (const prim of gltf.meshes[0].primitives) appendPrim(out, gltf, bin, prim);
  if (colorTransform) {
    for (let i = 0; i < out.pos.length; i += 3) {
      const [r, g, b] = colorTransform(out.col[i], out.col[i + 1], out.col[i + 2], out.pos[i + 1]);
      out.col[i] = r; out.col[i + 1] = g; out.col[i + 2] = b;
    }
  }
  writeSinglePrimVcGlb(
    dst, meshName,
    new Float32Array(out.pos), new Float32Array(out.norm), new Float32Array(out.col), out.idx,
    { roughness, metallic },
  );
}

// 3. Pedestrian railing recessed inserts (slot 52 upgrade: 2-prim -> 1-prim VC, 3,076 tris)
flattenLossless(
  'seoul-pedestrian-railing-illustrative-recessed-inserts.glb',
  'seoul-pedestrian-railing-illustrative-recessed-inserts-vc.glb',
  'PedestrianRailing',
  { roughness: 0.62, metallic: 0.25 },
);

// 4. Park rain shelter split clamps (slot 57 upgrade: 2-prim -> 1-prim VC, 1,592 tris)
flattenLossless(
  'park-rain-shelter-illustrative-split-clamps.glb',
  'park-rain-shelter-illustrative-split-clamps-vc.glb',
  'ParkRainShelter',
  { roughness: 0.68, metallic: 0.16 },
);

// 5. Trail boot scraper chamfered cheeks (slot 67 upgrade: 2-prim -> 1-prim VC, 916 tris)
flattenLossless(
  'trail-boot-scraper-illustrative-chamfered-cheeks.glb',
  'trail-boot-scraper-illustrative-chamfered-cheeks-vc.glb',
  'TrailBootScraper',
  { roughness: 0.70, metallic: 0.20 },
);

// 6. Market cleaning bucket pour spout (Batch 14 slot 147: 2-prim -> 1-prim VC, 844 tris)
flattenLossless(
  'seoul-market-cleaning-bucket-illustrative-pour-spout.glb',
  'seoul-market-cleaning-bucket-illustrative-pour-spout-vc.glb',
  'MarketCleaningBucket',
  { roughness: 0.64, metallic: 0.12 },
);

// 7. Park bench front stretcher gussets (Batch 14 slot 148: 2-prim -> 1-prim VC, 1,952 tris)
flattenLossless(
  'park-bench-illustrative-front-stretcher-gussets.glb',
  'park-bench-illustrative-front-stretcher-gussets-vc.glb',
  'ParkBench',
  { roughness: 0.72, metallic: 0.12 },
);

// 8. Trail waymarker (Batch 14 slot 143: 1-prim VC, 129 tris; guard cream arrow r<=0.855 against rooftop shader uI night-glow leak)
flattenLossless(
  'seoul-trail-waymarker-illustrative.glb',
  'seoul-trail-waymarker-illustrative-vc.glb',
  'TrailWaymarker',
  {
    roughness: 0.80,
    metallic: 0.04,
    colorTransform: (r, g, b, y) => (y >= 0.45 && y <= 2.55 && r >= 0.86 && g >= 0.74 && g <= 0.86 && b >= 0.52 && b <= 0.68 ? [0.852, g, b] : [r, g, b]),
  },
);

