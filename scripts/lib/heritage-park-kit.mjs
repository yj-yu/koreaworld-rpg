// Shared procedural Korean heritage architecture and scenic park GLB builder.
// Zero runtime JS impact: build-time tool depending only on @gltf-transform, three, and Node built-ins.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

export const BUCKET = Object.freeze({
  MATTE: 0,
  WATER: 1,
  GLOW: 2,
});

export const PALETTE = Object.freeze({
  graniteLight: '#b5afa4',
  graniteMid: '#9e988d',
  graniteDark: '#857f76',
  graniteFooting: '#6e6961',
  basaltMid: '#44484d',
  basaltDark: '#32353a',
  plaster: '#dfd8ca',
  plasterShade: '#cfc7b7',
  crimson: '#943025',
  crimsonBright: '#a63327',
  walnut: '#4b3525',
  pineMaru: '#96693e',
  cedarLight: '#a36b3b',
  cedarDark: '#7d502b',
  celadon: '#2f6d5a',
  ochre: '#c89a48',
  giwaDark: '#2f353e',
  giwaMid: '#3b424d',
  giwaRidge: '#22272f',
  fascia: '#d5d0c5',
  waterDeep: '#1e434e',
  waterMid: '#2a5864',
  waterEdge: '#3b6e78',
  glowWarm: '#fce29c',
  glowSoft: '#f5d488',
  pineShade: '#203822',
  pineMid: '#2f5232',
  pineSun: '#456b3a',
  pineBarkBase: '#5a4638',
  pineBarkTop: '#a35f3e',
  zelkovaShade: '#2a4222',
  zelkovaMid: '#4a7236',
  zelkovaSun: '#6a8f45',
  cherryPinkShade: '#d8a3b4',
  cherryPinkMid: '#f4ced8',
  cherryPinkSun: '#fdebf0',
  cherryWhiteShade: '#d9d4d2',
  cherryWhiteMid: '#f5eff0',
  cherryWhiteSun: '#ffffff',
  ginkgoAutumnShade: '#9e7b18',
  ginkgoAutumnMid: '#ddb326',
  ginkgoAutumnSun: '#f7d84a',
  ginkgoSummerShade: '#3a4c22',
  ginkgoSummerMid: '#627832',
  ginkgoSummerSun: '#8c943e',
  willowShade: '#3d5c2b',
  willowMid: '#658a40',
  willowSun: '#8eb256',
  bambooStalk: '#4b6e3c',
  bambooBlack: '#251f23',
  bambooNode: '#738f58',
  bambooLeafShade: '#2d4e35',
  bambooLeafMid: '#3e6b36',
  bambooLeafSun: '#558443',
  turfShade: '#3c5228',
  turfMid: '#58723a',
  turfSun: '#728d48',
});

// ============================================================================
// 1. Seeded PRNG, Color & Normal Hygiene, Core Builder, and GLB Exporter
// ============================================================================

export function mulberry32(seed = 1) {
  let a = (Number(seed) | 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const createRng = mulberry32;

function clamp01(v, fallback) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}

export function clampRgb(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) return [0.5, 0.5, 0.5];
  return [
    Math.min(1, Math.max(0, Number.isFinite(rgb[0]) ? rgb[0] : 0)),
    Math.min(1, Math.max(0, Number.isFinite(rgb[1]) ? rgb[1] : 0)),
    Math.min(1, Math.max(0, Number.isFinite(rgb[2]) ? rgb[2] : 0)),
  ];
}

const _colorCache = new Map();
export function hexToLinear(hex) {
  if (Array.isArray(hex)) return clampRgb(hex);
  const key = typeof hex === 'number' ? hex : String(hex ?? '#9e988d');
  let cached = _colorCache.get(key);
  if (!cached) {
    cached = clampRgb(new Color(key).toArray());
    _colorCache.set(key, cached);
  }
  return [cached[0], cached[1], cached[2]];
}

export function normalizeVec3(n) {
  if (!Array.isArray(n) || n.length < 3) return [0, 1, 0];
  const x = n[0], y = n[1], z = n[2];
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return [0, 1, 0];
  const len = Math.hypot(x, y, z);
  if (!Number.isFinite(len) || len <= 1e-6) return [0, 1, 0];
  return [x / len, y / len, z / len];
}

export function triNormal(a, b, c) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  return normalizeVec3([nx, ny, nz]);
}

function resolveBucket(bucket) {
  if (bucket === 1 || bucket === 'water') return 1;
  if (bucket === 2 || bucket === 'glow') return 2;
  return 0;
}

function isFinitePoint(p) {
  return Array.isArray(p) && p.length >= 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
}

function triCross(a, b, c) {
  const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
  const acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const len = Math.hypot(nx, ny, nz);
  return { nx, ny, nz, len };
}

function lerpRgb(c0, c1, t) {
  const k = Math.min(1, Math.max(0, t));
  return clampRgb([
    c0[0] + (c1[0] - c0[0]) * k,
    c0[1] + (c1[1] - c0[1]) * k,
    c0[2] + (c1[2] - c0[2]) * k,
  ]);
}

function scaleRgb(c, s) {
  return clampRgb([c[0] * s, c[1] * s, c[2] * s]);
}

function makeTransform(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

/**
 * Create a 3-bucket procedural GLB geometry builder with strict glTF-validator hygiene.
 */
export function createHeritageBuilder({
  matteOpts = {},
  waterOpts = {},
  emissive = [0.72, 0.56, 0.28],
  seed = 1,
} = {}) {
  const buckets = [
    { key: 'matte', pos: [], norm: [], color: [], idx: [] },
    { key: 'water', pos: [], norm: [], color: [], idx: [] },
    { key: 'glow', pos: [], norm: [], color: [], idx: [] },
  ];

  const builder = {
    buckets,
    matteOpts: {
      rough: clamp01(matteOpts?.rough, 0.68),
      metal: clamp01(matteOpts?.metal, 0.05),
    },
    waterOpts: {
      rough: clamp01(waterOpts?.rough, 0.12),
      metal: clamp01(waterOpts?.metal, 0.18),
    },
    emissive: clampRgb(emissive),
    rng: mulberry32(seed),

    pushTri(bucket, a, ptB, c, hexOrRgb, normal = null) {
      if (!isFinitePoint(a) || !isFinitePoint(ptB) || !isFinitePoint(c)) return false;
      const cr = triCross(a, ptB, c);
      if (!Number.isFinite(cr.len) || cr.len <= 1e-8) return false;
      const fn = normal ? normalizeVec3(normal) : [cr.nx / cr.len, cr.ny / cr.len, cr.nz / cr.len];
      const col = hexToLinear(hexOrRgb);
      const bk = buckets[resolveBucket(bucket)];
      const k = bk.pos.length / 3;
      bk.pos.push(a[0], a[1], a[2], ptB[0], ptB[1], ptB[2], c[0], c[1], c[2]);
      bk.norm.push(fn[0], fn[1], fn[2], fn[0], fn[1], fn[2], fn[0], fn[1], fn[2]);
      bk.color.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
      bk.idx.push(k, k + 1, k + 2);
      return true;
    },

    pushQuad(bucket, a, ptB, c, d, hexOrRgb, normal = null) {
      if (!isFinitePoint(a) || !isFinitePoint(ptB) || !isFinitePoint(c) || !isFinitePoint(d)) return false;
      const cr1 = triCross(a, ptB, c);
      const cr2 = triCross(a, c, d);
      const ok1 = Number.isFinite(cr1.len) && cr1.len > 1e-8;
      const ok2 = Number.isFinite(cr2.len) && cr2.len > 1e-8;
      if (!ok1 && !ok2) return false;
      if (ok1 && !ok2) return builder.pushTri(bucket, a, ptB, c, hexOrRgb, normal);
      if (!ok1 && ok2) return builder.pushTri(bucket, a, c, d, hexOrRgb, normal);
      let fn;
      if (normal) {
        fn = normalizeVec3(normal);
      } else {
        const sx = cr1.nx + cr2.nx, sy = cr1.ny + cr2.ny, sz = cr1.nz + cr2.nz;
        const slen = Math.hypot(sx, sy, sz);
        fn = slen > 1e-6 ? [sx / slen, sy / slen, sz / slen] : [cr1.nx / cr1.len, cr1.ny / cr1.len, cr1.nz / cr1.len];
      }
      const col = hexToLinear(hexOrRgb);
      const bk = buckets[resolveBucket(bucket)];
      const k = bk.pos.length / 3;
      bk.pos.push(
        a[0], a[1], a[2],
        ptB[0], ptB[1], ptB[2],
        c[0], c[1], c[2],
        d[0], d[1], d[2]
      );
      for (let i = 0; i < 4; i++) {
        bk.norm.push(fn[0], fn[1], fn[2]);
        bk.color.push(col[0], col[1], col[2]);
      }
      bk.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      return true;
    },

    pushIndexedMesh(bucket, positions, normals, colors, indices) {
      if (!positions || !indices || indices.length < 3) return 0;
      const nestedPos = Array.isArray(positions[0]);
      const vCount = nestedPos ? positions.length : Math.floor(positions.length / 3);
      if (vCount === 0) return 0;
      const nestedNorm = Array.isArray(normals) && Array.isArray(normals[0]);
      const nestedCol = Array.isArray(colors) && Array.isArray(colors[0]);

      const getP = i => (nestedPos ? positions[i] : [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
      const getN = i => {
        if (!normals) return [0, 1, 0];
        return nestedNorm ? normals[i] : [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
      };
      const getC = i => {
        if (!colors) return [0.5, 0.5, 0.5];
        return nestedCol ? colors[i] : [colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]];
      };

      const bk = buckets[resolveBucket(bucket)];
      const remap = new Int32Array(vCount);
      remap.fill(-1);
      let emittedTris = 0;

      const emitVertex = idxOld => {
        let mapped = remap[idxOld];
        if (mapped !== -1) return mapped;
        const p = getP(idxOld);
        const n = normalizeVec3(getN(idxOld));
        const c = clampRgb(getC(idxOld));
        mapped = bk.pos.length / 3;
        remap[idxOld] = mapped;
        bk.pos.push(p[0], p[1], p[2]);
        bk.norm.push(n[0], n[1], n[2]);
        bk.color.push(c[0], c[1], c[2]);
        return mapped;
      };

      for (let t = 0; t + 2 < indices.length; t += 3) {
        const i0 = indices[t], i1 = indices[t + 1], i2 = indices[t + 2];
        if (i0 === i1 || i1 === i2 || i2 === i0) continue;
        if (i0 < 0 || i1 < 0 || i2 < 0 || i0 >= vCount || i1 >= vCount || i2 >= vCount) continue;
        const p0 = getP(i0), p1 = getP(i1), p2 = getP(i2);
        if (!isFinitePoint(p0) || !isFinitePoint(p1) || !isFinitePoint(p2)) continue;
        const cr = triCross(p0, p1, p2);
        if (!Number.isFinite(cr.len) || cr.len <= 1e-8) continue;
        const m0 = emitVertex(i0);
        const m1 = emitVertex(i1);
        const m2 = emitVertex(i2);
        bk.idx.push(m0, m1, m2);
        emittedTris++;
      }
      return emittedTris;
    },
  };

  return builder;
}

// A second index named `far` for the same vertices, which the game uses from detailRange metres on. It leaves out separate
// thin or small pieces (mullions, rails, bollards) and merges what moves by less than `error` metres. Viewers that do not
// know the name draw the full model. A piece is what shares corners, so curved surfaces stay whole.
export async function farIndex(doc, node, unit, range, error = .1) {
  const { MeshoptSimplifier } = await import('meshoptimizer');
  await MeshoptSimplifier.ready;
  const prim = node.getMesh().listPrimitives()[0], P = Float32Array.from(prim.getAttribute('POSITION').getArray(), v => v * unit), I = prim.getIndices().getArray(), n = P.length / 3;
  const seen = new Map(), at = new Int32Array(n), up = [], point = i => P.subarray(i * 3, i * 3 + 3);
  for (let i = 0; i < n; i++) { const k = point(i).join(); if (!seen.has(k)) { seen.set(k, up.length); up.push(up.length); } at[i] = seen.get(k); }
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < I.length; t += 3) for (const j of [1, 2]) up[top(at[I[t + j]])] = top(at[I[t]]);
  const pieces = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const root = top(at[I[t]]), q = pieces.get(root) ?? pieces.set(root, { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], area: 0, idx: [] }).get(root), abc = [I[t], I[t + 1], I[t + 2]];
    for (const p of abc.map(point)) for (let k = 0; k < 3; k++) { q.lo[k] = Math.min(q.lo[k], p[k]); q.hi[k] = Math.max(q.hi[k], p[k]); }
    q.area += triCross(...abc.map(point)).len / 2; q.idx.push(...abc);
  }
  const main = [...pieces.values()].filter(q => { const long = Math.hypot(...q.hi.map((v, k) => v - q.lo[k])); return long >= .5 && q.area / long >= .25; }).flatMap(q => q.idx);
  const tint = prim.getAttribute('COLOR_0'), part = prim.getAttribute('TEXCOORD_0'), A = new Float32Array(n * 4), e = [];
  for (let i = 0; i < n; i++) { A.set(tint.getElement(i, e), i * 4); A[i * 4 + 3] = part ? part.getElement(i, e)[0] : 0; }
  const [far] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(main), P, 3, A, 4, [1, 1, 1, 3], null, 0, error, ['ErrorAbsolute', 'Prune', 'Permissive']);
  if (!far.length || far.length > I.length * .9) return I.length;
  doc.createAccessor('far').setBuffer(doc.getRoot().listBuffers()[0]).setType('SCALAR').setArray(I.constructor.from(far));
  node.setExtras({ detailRange: range });
  return far.length;
}

// Three materials that differ only in gloss, metalness and night glow become one draw: a strip of one texel for each.
async function joinBuckets(doc, scene, buffer, prefix) {
  const { default: sharp } = await import('sharp');
  const nodes = scene.listChildren(), prims = nodes.map(n => n.getMesh().listPrimitives()[0]), mats = prims.map(p => p.getMaterial()), n = prims.length > 2 ? 4 : 2;
  const png = px => sharp(Buffer.from(Array.from({ length: n }, (_, i) => px[i] ?? px[0]).flat()), { raw: { width: n, height: 1, channels: 3 } }).png().toBuffer();
  const image = async (name, px) => doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(await png(px)));
  const glow = mats.map(m => m.getEmissiveFactor()).find(e => e.some(v => v > 0));
  const mat = doc.createMaterial(`${prefix}_panel`).setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(1)
    .setMetallicRoughnessTexture(await image('gloss', mats.map(m => [0, Math.round(m.getRoughnessFactor() * 255), Math.round(m.getMetallicFactor() * 255)])));
  const infos = [mat.getMetallicRoughnessTextureInfo()];
  if (glow) { mat.setEmissiveFactor(glow).setEmissiveTexture(await image('glow', mats.map(m => Array(3).fill(m.getEmissiveFactor().some(v => v > 0) ? 255 : 0)))); infos.push(mat.getEmissiveTextureInfo()); }
  for (const i of infos) i.setMagFilter(9728).setMinFilter(9728).setWrapS(33071).setWrapT(33071);
  const all = name => Float32Array.from(prims.flatMap(p => [...p.getAttribute(name).getArray()]));
  const count = prims.map(p => p.getAttribute('POSITION').getCount()), idx = [], uv = [];
  prims.forEach((p, k) => {
    const base = uv.length / 2;
    for (const i of p.getIndices().getArray()) idx.push(base + i);
    for (let i = 0; i < count[k]; i++) uv.push(Math.round((k + .5) / n * 255), 128);
  });
  const attr = (type, array) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr('SCALAR', uv.length / 2 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)))
    .setAttribute('TEXCOORD_0', attr('VEC2', new Uint8Array(uv)).setNormalized(true));
  for (const name of ['POSITION', 'NORMAL', 'COLOR_0']) prim.setAttribute(name, attr('VEC3', all(name)));
  for (const node of nodes) node.dispose();
  for (const p of prims) { for (const a of [p.getIndices(), ...p.listAttributes()]) a.dispose(); p.dispose(); }
  for (const m of [...doc.getRoot().listMeshes(), ...mats]) if (m !== mat) m.dispose();
  scene.addChild(doc.createNode(`${prefix}_panel`).setMesh(doc.createMesh(`${prefix}_panel`).addPrimitive(prim)));
}

/**
 * Export builder geometry to an uncompressed glTF 2.0 binary (.glb).
 */
export async function exportHeritageGlb(b, { prefix, outPath, millimetres = false, quantum = millimetres ? .001 : 0, oneDraw = false, detailRange = 0 }) {
  if (!prefix || typeof prefix !== 'string') throw new Error('exportHeritageGlb: prefix is required');
  if (!outPath || typeof outPath !== 'string') throw new Error('exportHeritageGlb: outPath is required');

  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);

  const specs = [
    {
      index: 0,
      nodeName: `${prefix}_panel`,
      rough: clamp01(b.matteOpts?.rough, 0.68),
      metal: clamp01(b.matteOpts?.metal, 0.05),
      emissive: null,
    },
    {
      index: 1,
      nodeName: `${prefix}_water`,
      rough: clamp01(b.waterOpts?.rough, 0.12),
      metal: clamp01(b.waterOpts?.metal, 0.18),
      emissive: null,
    },
    {
      index: 2,
      nodeName: `${prefix}_glow`,
      rough: clamp01(b.glowOpts?.rough, 0.30),
      metal: clamp01(b.glowOpts?.metal, 0.05),
      emissive: clampRgb(b.emissive ?? [0.72, 0.56, 0.28]),
    },
  ];

  let totalTris = 0;
  let drawCalls = 0;
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const spec of specs) {
    const bk = b.buckets[spec.index];
    if (!bk || bk.idx.length === 0) continue;

    // Final safety pass on normals and colors + exact AABB stats.
    const vCount = bk.pos.length / 3;
    const posArr = new Float32Array(bk.pos.length);
    const normArr = new Float32Array(bk.norm.length);
    const colArr = new Float32Array(bk.color.length);

    for (let i = 0; i < vCount; i++) {
      const o = i * 3;
      const px = bk.pos[o], py = bk.pos[o + 1], pz = bk.pos[o + 2];
      posArr[o] = px; posArr[o + 1] = py; posArr[o + 2] = pz;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;

      const n = normalizeVec3([bk.norm[o], bk.norm[o + 1], bk.norm[o + 2]]);
      normArr[o] = n[0]; normArr[o + 1] = n[1]; normArr[o + 2] = n[2];

      const c = clampRgb([bk.color[o], bk.color[o + 1], bk.color[o + 2]]);
      colArr[o] = c[0]; colArr[o + 1] = c[1]; colArr[o + 2] = c[2];
    }

    const mat = doc.createMaterial(spec.nodeName)
      .setRoughnessFactor(spec.rough)
      .setMetallicFactor(spec.metal)
      .setDoubleSided(true);
    if (spec.emissive) mat.setEmissiveFactor(spec.emissive);

    const IndexArr = vCount > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive()
      .setMaterial(mat)
      .setIndices(attr(new IndexArr(bk.idx), 'SCALAR'))
      .setAttribute('POSITION', attr(posArr, 'VEC3'))
      .setAttribute('NORMAL', attr(normArr, 'VEC3'))
      .setAttribute('COLOR_0', attr(colArr, 'VEC3'));

    scene.addChild(
      doc.createNode(spec.nodeName).setMesh(doc.createMesh(spec.nodeName).addPrimitive(prim))
    );
    totalTris += bk.idx.length / 3;
    drawCalls++;
  }

  if (oneDraw && drawCalls > 1) { await joinBuckets(doc, scene, buffer, prefix); drawCalls = 1; }

  if (drawCalls === 0 || totalTris === 0) {
    throw new Error(`exportHeritageGlb(${prefix}): builder has 0 valid triangles`);
  }

  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  const io = new NodeIO();
  if (!Number.isFinite(quantum) || quantum < 0) throw new Error("Invalid position precision");
  if (quantum) {
    // Compact local parks only. Keep the pivot, materials and hard edges.
    const { KHRMeshQuantization } = await import('@gltf-transform/extensions');
    const { weldPrimitive } = await import('@gltf-transform/functions');
    io.registerExtensions([KHRMeshQuantization]);
    doc.createExtension(KHRMeshQuantization).setRequired(true);
    for (const node of scene.listChildren()) {
      for (const prim of node.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION');
        const norm = prim.getAttribute('NORMAL');
        const tint = prim.getAttribute('COLOR_0');
        if (pos.getArray().some(v => Math.abs(v) > 32767 * quantum)) throw new Error('Park too wide for position precision');
        pos.setArray(Int16Array.from(pos.getArray(), v => Math.round(v * (1 / quantum))));
        norm.setArray(Int8Array.from(norm.getArray(), v => Math.round(v * 127))).setNormalized(true);
        tint.setArray(Uint8Array.from(tint.getArray(), v => Math.round(v * 255))).setNormalized(true);
        weldPrimitive(prim, { overwrite: true });
      }
      node.setScale([quantum, quantum, quantum]);
    }
  }
  const farCount = detailRange ? await farIndex(doc, scene.listChildren()[0], quantum || 1, detailRange) : totalTris * 3;
  await io.write(outPath, doc);
  const bytes = fs.statSync(outPath).size;

  return {
    outPath,
    bytes,
    triangles: totalTris,
    drawCalls,
    farTriangles: farCount / 3,
    minY,
    maxY,
    spanX: maxX - minX,
    spanZ: maxZ - minZ,
  };
}

// ============================================================================
// 2. Core Geometry & Korean Architecture Primitives
// ============================================================================

export function addQuad(b, a, ptB, c, d, hex, bucket = 0) {
  return b.pushQuad(bucket, a, ptB, c, d, hex);
}

export function addTri(b, a, ptB, c, hex, bucket = 0) {
  return b.pushTri(bucket, a, ptB, c, hex);
}

export function addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket = 0, opts = {}) {
  if (
    !Number.isFinite(x0) || !Number.isFinite(x1)
    || !Number.isFinite(y0) || !Number.isFinite(y1)
    || !Number.isFinite(z0) || !Number.isFinite(z1)
  ) return;
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
  const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
  const za = Math.min(z0, z1), zb = Math.max(z0, z1);
  const c = hexToLinear(hex);
  const bk = resolveBucket(bucket);
  // Outward CCW winding on every face.
  b.pushQuad(bk, [xa, ya, zb], [xb, ya, zb], [xb, yb, zb], [xa, yb, zb], c); // +Z
  b.pushQuad(bk, [xb, ya, za], [xa, ya, za], [xa, yb, za], [xb, yb, za], c); // -Z
  b.pushQuad(bk, [xb, ya, zb], [xb, ya, za], [xb, yb, za], [xb, yb, zb], c); // +X
  b.pushQuad(bk, [xa, ya, za], [xa, ya, zb], [xa, yb, zb], [xa, yb, za], c); // -X
  if (opts.top !== false) {
    b.pushQuad(bk, [xa, yb, zb], [xb, yb, zb], [xb, yb, za], [xa, yb, za], c); // +Y
  }
  if (opts.bottom) {
    b.pushQuad(bk, [xa, ya, za], [xb, ya, za], [xb, ya, zb], [xa, ya, zb], c); // -Y
  }
}

export function addPillar(b, x0, x1, y0, y1, z0, z1, hex, bucket = 0) {
  addBox(b, x0, x1, y0, y1, z0, z1, hex, bucket, { top: false, bottom: false });
}

export function addPilaster(b, cx, cz, xSide, zSide, y0, y1, hw, hex, bucket = 0) {
  if (
    !Number.isFinite(cx) || !Number.isFinite(cz)
    || !Number.isFinite(xSide) || !Number.isFinite(zSide)
    || !Number.isFinite(y0) || !Number.isFinite(y1)
    || !Number.isFinite(hw)
  ) return;
  const c = hexToLinear(hex);
  const bk = resolveBucket(bucket);
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hw, z1 = cz + hw;
  if (zSide >= 0) b.pushQuad(bk, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
  if (zSide <= 0) b.pushQuad(bk, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  if (xSide >= 0) b.pushQuad(bk, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c);
  if (xSide <= 0) b.pushQuad(bk, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
}

export function addTaperedBox(b, bx0, bx1, bz0, bz1, tx0, tx1, tz0, tz1, y0, y1, hex, topCap = true, bucket = 0) {
  if (
    !Number.isFinite(bx0) || !Number.isFinite(bx1)
    || !Number.isFinite(bz0) || !Number.isFinite(bz1)
    || !Number.isFinite(tx0) || !Number.isFinite(tx1)
    || !Number.isFinite(tz0) || !Number.isFinite(tz1)
    || !Number.isFinite(y0) || !Number.isFinite(y1)
  ) return;
  const c = hexToLinear(hex);
  const bk = resolveBucket(bucket);
  b.pushQuad(bk, [bx0, y0, bz1], [bx1, y0, bz1], [tx1, y1, tz1], [tx0, y1, tz1], c); // +Z
  b.pushQuad(bk, [bx1, y0, bz0], [bx0, y0, bz0], [tx0, y1, tz0], [tx1, y1, tz0], c); // -Z
  b.pushQuad(bk, [bx1, y0, bz1], [bx1, y0, bz0], [tx1, y1, tz0], [tx1, y1, tz1], c); // +X
  b.pushQuad(bk, [bx0, y0, bz0], [bx0, y0, bz1], [tx0, y1, tz1], [tx0, y1, tz0], c); // -X
  if (topCap) {
    b.pushQuad(bk, [tx0, y1, tz1], [tx1, y1, tz1], [tx1, y1, tz0], [tx0, y1, tz0], c);
  }
}

export function addStrut(b, p0, p1, r, hex, bucket = 0) {
  if (!isFinitePoint(p0) || !isFinitePoint(p1) || !Number.isFinite(r) || r <= 1e-5) return;
  const dir = new Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const len = dir.length();
  if (!Number.isFinite(len) || len < 1e-4) return;
  dir.divideScalar(len);
  const up = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = new Vector3().crossVectors(dir, up).normalize().multiplyScalar(r);
  const v = new Vector3().crossVectors(dir, u).normalize().multiplyScalar(r);
  const ring = p => [
    [p[0] + u.x, p[1] + u.y, p[2] + u.z],
    [p[0] + v.x, p[1] + v.y, p[2] + v.z],
    [p[0] - u.x, p[1] - u.y, p[2] - u.z],
    [p[0] - v.x, p[1] - v.y, p[2] - v.z],
  ];
  const a = ring(p0), e = ring(p1);
  const c = hexToLinear(hex);
  const bk = resolveBucket(bucket);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.pushQuad(bk, a[i], a[j], e[j], e[i], c);
  }
}

export function addPolyFrustum(b, {
  cx = 0, cz = 0, y0, y1, r0, r1, sides = 8,
  hex = PALETTE.graniteMid, altHex = null, bucket = 0,
  capTop = true, capBot = false, angleOff,
} = {}) {
  if (
    !Number.isFinite(cx) || !Number.isFinite(cz)
    || !Number.isFinite(y0) || !Number.isFinite(y1)
    || !Number.isFinite(r0) || !Number.isFinite(r1)
    || !Number.isFinite(sides)
    || (angleOff !== undefined && !Number.isFinite(angleOff))
  ) return;
  const nSides = Math.max(3, Math.round(sides));
  const off = angleOff ?? (Math.PI / nSides);
  const c0 = hexToLinear(hex);
  const c1 = altHex ? hexToLinear(altHex) : c0;
  const bk = resolveBucket(bucket);
  const hasBot = r0 > 1e-4;
  const hasTop = r1 > 1e-4;
  if (!hasBot && !hasTop) return;

  const ring = (y, r) => {
    const pts = [];
    for (let i = 0; i < nSides; i++) {
      const a = off + (i / nSides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };

  const bot = hasBot ? ring(y0, r0) : null;
  const top = hasTop ? ring(y1, r1) : null;
  const botCenter = [cx, y0, cz];
  const topCenter = [cx, y1, cz];

  for (let i = 0; i < nSides; i++) {
    const j = (i + 1) % nSides;
    const col = i % 2 === 0 ? c0 : c1;
    if (hasBot && hasTop) {
      b.pushQuad(bk, bot[j], bot[i], top[i], top[j], col);
    } else if (hasBot && !hasTop) {
      b.pushTri(bk, bot[j], bot[i], topCenter, col);
    } else if (!hasBot && hasTop) {
      b.pushTri(bk, botCenter, top[i], top[j], col);
    }
  }

  if (capTop && hasTop) {
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      b.pushTri(bk, topCenter, top[j], top[i], c0, [0, 1, 0]);
    }
  }
  if (capBot && hasBot) {
    for (let i = 0; i < nSides; i++) {
      const j = (i + 1) % nSides;
      b.pushTri(bk, botCenter, bot[i], bot[j], c0, [0, -1, 0]);
    }
  }
}

export function addEntasisPillar(b, cx, cz, y0, y1, rBase, rMid, rTop, hex, sides = 8) {
  const ym = y0 + (y1 - y0) * 0.38;
  addPolyFrustum(b, { cx, cz, y0, y1: ym, r0: rBase, r1: rMid, sides, hex, capTop: false, capBot: false });
  addPolyFrustum(b, { cx, cz, y0: ym, y1, r0: rMid, r1: rTop, sides, hex, capTop: false, capBot: false });
}

export function addCurvedLogPillar(b, cx, cz, y0, y1, rBase, rTop, bendX, bendZ, hex, sides = 6) {
  const ym = y0 + (y1 - y0) * 0.52;
  const rMid = (rBase + rTop) * 0.52;
  addSmoothTube(b, [
    { pos: [cx, y0, cz], r: rBase, hex },
    { pos: [cx + bendX, ym, cz + bendZ], r: rMid, hex },
    { pos: [cx, y1, cz], r: rTop, hex },
  ], { sides, capTop: false, capBot: false });
}

// Smooth shared-vertex indexed multi-segment tube helper (used for trunks, boughs, curved logs).
function addSmoothTube(b, rings, { sides = 6, bucket = 0, capTop = true, capBot = false, aoBottom = false } = {}) {
  if (!rings || rings.length < 2) return;
  const nSides = Math.max(3, Math.round(sides));
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const nRings = rings.length;
  let firstTang = [0, 1, 0];
  let lastTang = [0, 1, 0];
  for (let ri = 0; ri < nRings; ri++) {
    const cur = rings[ri];
    const prev = rings[Math.max(0, ri - 1)];
    const next = rings[Math.min(nRings - 1, ri + 1)];
    const tang = new Vector3(
      next.pos[0] - prev.pos[0],
      next.pos[1] - prev.pos[1],
      next.pos[2] - prev.pos[2]
    );
    if (tang.lengthSq() < 1e-8) tang.set(0, 1, 0);
    else tang.normalize();
    if (ri === 0) firstTang = [tang.x, tang.y, tang.z];
    if (ri === nRings - 1) lastTang = [tang.x, tang.y, tang.z];

    const ref = Math.abs(tang.y) > 0.92 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const u = new Vector3().crossVectors(tang, ref).normalize();
    const v = new Vector3().crossVectors(tang, u).normalize();

    let col = hexToLinear(cur.hex ?? PALETTE.walnut);
    if (aoBottom && ri === 0) col = scaleRgb(col, 0.72);
    else if (aoBottom && ri === 1) col = scaleRgb(col, 0.88);

    const r = Math.max(0.002, cur.r);
    for (let si = 0; si < nSides; si++) {
      const a = (si / nSides) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = u.x * ca + v.x * sa;
      const ny = u.y * ca + v.y * sa;
      const nz = u.z * ca + v.z * sa;
      positions.push(cur.pos[0] + nx * r, cur.pos[1] + ny * r, cur.pos[2] + nz * r);
      normals.push(nx, ny, nz);
      colors.push(col[0], col[1], col[2]);
    }
  }

  for (let ri = 0; ri < nRings - 1; ri++) {
    const base0 = ri * nSides;
    const base1 = (ri + 1) * nSides;
    for (let si = 0; si < nSides; si++) {
      const sj = (si + 1) % nSides;
      indices.push(base0 + si, base0 + sj, base1 + sj);
      indices.push(base0 + si, base1 + sj, base1 + si);
    }
  }

  if (capTop) {
    const last = rings[nRings - 1];
    const col = hexToLinear(last.hex ?? PALETTE.walnut);
    const topCenterIdx = positions.length / 3;
    positions.push(last.pos[0], last.pos[1], last.pos[2]);
    normals.push(lastTang[0], lastTang[1], lastTang[2]);
    colors.push(col[0], col[1], col[2]);
    const base = (nRings - 1) * nSides;
    for (let si = 0; si < nSides; si++) {
      const sj = (si + 1) % nSides;
      indices.push(topCenterIdx, base + si, base + sj);
    }
  }

  if (capBot) {
    const first = rings[0];
    const col = hexToLinear(first.hex ?? PALETTE.walnut);
    const botCenterIdx = positions.length / 3;
    positions.push(first.pos[0], first.pos[1], first.pos[2]);
    normals.push(-firstTang[0], -firstTang[1], -firstTang[2]);
    colors.push(col[0], col[1], col[2]);
    for (let si = 0; si < nSides; si++) {
      const sj = (si + 1) % nSides;
      indices.push(botCenterIdx, sj, si);
    }
  }

  b.pushIndexedMesh(bucket, positions, normals, colors, indices);
}

// Unit icosahedron cache for addBlob (sub = 0 -> 12 verts/20 tris, sub = 1 -> 42 verts/80 tris).
const _icoCache = new Map();
function getUnitIco(sub = 1) {
  const level = Math.max(0, Math.min(2, Math.round(sub)));
  if (_icoCache.has(level)) return _icoCache.get(level);

  const phi = (1 + Math.sqrt(5)) / 2;
  const rawV = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  let verts = rawV.map(v => normalizeVec3(v));
  let tris = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  for (let s = 0; s < level; s++) {
    const midMap = new Map();
    const nextTris = [];
    const getMid = (i, j) => {
      const key = i < j ? `${i}_${j}` : `${j}_${i}`;
      if (midMap.has(key)) return midMap.get(key);
      const a = verts[i], b = verts[j];
      const idx = verts.length;
      verts.push(normalizeVec3([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]));
      midMap.set(key, idx);
      return idx;
    };
    for (const [a, b, c] of tris) {
      const ab = getMid(a, b);
      const bc = getMid(b, c);
      const ca = getMid(c, a);
      nextTris.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = nextTris;
  }

  const flatIndices = [];
  for (const [a, b, c] of tris) flatIndices.push(a, b, c);
  const result = { verts, indices: flatIndices };
  _icoCache.set(level, result);
  return result;
}

/**
 * Organic foliage/canopy blob built from a subdivided icosphere with radial jitter,
 * flattened lower hemisphere, sky-biased botanical normals, and 3-stop AO+sunlit vertex colors.
 */
export function addBlob(b, {
  x = 0, y = 0, z = 0,
  rx = 1.0, ry = 0.85, rz = 1.0,
  hex = null,
  shadeHex = null,
  midHex = null,
  sunHex = null,
  jit = 0.14,
  sub = 1,
  flattenBottom = 0.78,
  skyBias = 0.30,
  seed = 1,
  bucket = 0,
} = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)
    || !Number.isFinite(rx) || !Number.isFinite(ry) || !Number.isFinite(rz)
    || rx <= 0 || ry <= 0 || rz <= 0) {
    return;
  }

  const subLevel = Math.max(0, Math.min(2, Number.isFinite(sub) ? Math.round(sub) : 1));
  const ico = getUnitIco(subLevel);
  const rng = mulberry32(seed);
  const baseMid = hexToLinear(midHex ?? hex ?? PALETTE.zelkovaMid);
  const colShade = shadeHex ? hexToLinear(shadeHex) : scaleRgb(baseMid, 0.62);
  const colSun = sunHex ? hexToLinear(sunHex) : scaleRgb(baseMid, 1.32);

  const vCount = ico.verts.length;
  const rawOffsets = new Float64Array(vCount);
  for (let i = 0; i < vCount; i++) {
    rawOffsets[i] = (rng() - 0.5) * 2;
  }

  const safeFlatten = Number.isFinite(flattenBottom) && flattenBottom > 0 ? flattenBottom : 0.78;
  const maxJit = subLevel >= 2 ? 0.04 : subLevel === 1 ? 0.12 : 0.22;
  const effJit = Math.min(Math.max(0, Number.isFinite(jit) ? jit : 0), maxJit);
  const safeSkyBias = Number.isFinite(skyBias) ? Math.max(0, Math.min(0.45, skyBias)) : 0.30;

  let positions = null;
  let normals = null;

  // Deterministic fold-guard loop: halve jitter (falling back to 0 on final pass) if any
  // rim triangle folds over or disagrees with its area-weighted smooth normals after skyBias.
  const maxPasses = effJit > 0 ? 8 : 1;
  let curJit = effJit;
  for (let pass = 0; pass < maxPasses; pass++) {
    if (pass === maxPasses - 1 && effJit > 0) curJit = 0;

    const candPos = new Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      const v = ico.verts[i];
      const j = 1 + curJit * rawOffsets[i];
      const fy = v[1] < 0 ? safeFlatten : 1;
      const o = i * 3;
      candPos[o] = x + v[0] * rx * j;
      candPos[o + 1] = y + v[1] * ry * j * fy;
      candPos[o + 2] = z + v[2] * rz * j;
    }

    // Accumulate area-weighted smooth normals from actual displaced geometry.
    const normAcc = new Float64Array(vCount * 3);
    for (let t = 0; t + 2 < ico.indices.length; t += 3) {
      const i0 = ico.indices[t], i1 = ico.indices[t + 1], i2 = ico.indices[t + 2];
      const p0 = [candPos[i0 * 3], candPos[i0 * 3 + 1], candPos[i0 * 3 + 2]];
      const p1 = [candPos[i1 * 3], candPos[i1 * 3 + 1], candPos[i1 * 3 + 2]];
      const p2 = [candPos[i2 * 3], candPos[i2 * 3 + 1], candPos[i2 * 3 + 2]];
      const cr = triCross(p0, p1, p2);
      if (Number.isFinite(cr.len) && cr.len > 1e-8) {
        normAcc[i0 * 3] += cr.nx; normAcc[i0 * 3 + 1] += cr.ny; normAcc[i0 * 3 + 2] += cr.nz;
        normAcc[i1 * 3] += cr.nx; normAcc[i1 * 3 + 1] += cr.ny; normAcc[i1 * 3 + 2] += cr.nz;
        normAcc[i2 * 3] += cr.nx; normAcc[i2 * 3 + 1] += cr.ny; normAcc[i2 * 3 + 2] += cr.nz;
      }
    }

    const candNorm = new Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      const o = i * 3;
      const sn = normalizeVec3([normAcc[o], normAcc[o + 1], normAcc[o + 2]]);
      const bias = safeSkyBias * Math.max(0, (sn[1] + 0.25) / 1.25);
      const n = normalizeVec3([sn[0], sn[1] + bias, sn[2]]);
      candNorm[o] = n[0];
      candNorm[o + 1] = n[1];
      candNorm[o + 2] = n[2];
    }

    // Verify every triangle's geometric cross product agrees with its averaged final vertex normal.
    let hasFold = false;
    for (let t = 0; t + 2 < ico.indices.length; t += 3) {
      const i0 = ico.indices[t], i1 = ico.indices[t + 1], i2 = ico.indices[t + 2];
      const p0 = [candPos[i0 * 3], candPos[i0 * 3 + 1], candPos[i0 * 3 + 2]];
      const p1 = [candPos[i1 * 3], candPos[i1 * 3 + 1], candPos[i1 * 3 + 2]];
      const p2 = [candPos[i2 * 3], candPos[i2 * 3 + 1], candPos[i2 * 3 + 2]];
      const cr = triCross(p0, p1, p2);
      if (!Number.isFinite(cr.len) || cr.len <= 1e-8) {
        hasFold = true;
        break;
      }
      const avgNx = (candNorm[i0 * 3] + candNorm[i1 * 3] + candNorm[i2 * 3]) / 3;
      const avgNy = (candNorm[i0 * 3 + 1] + candNorm[i1 * 3 + 1] + candNorm[i2 * 3 + 1]) / 3;
      const avgNz = (candNorm[i0 * 3 + 2] + candNorm[i1 * 3 + 2] + candNorm[i2 * 3 + 2]) / 3;
      const unitDot = (cr.nx * avgNx + cr.ny * avgNy + cr.nz * avgNz) / cr.len;
      if (unitDot < 1e-3) {
        hasFold = true;
        break;
      }
    }

    positions = candPos;
    normals = candNorm;
    if (!hasFold || curJit === 0) break;
    curJit *= 0.5;
  }

  const colors = new Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const v = ico.verts[i];
    const o = i * 3;
    const px = positions[o], py = positions[o + 1], pz = positions[o + 2];
    const ny = normals[o + 1];
    const hFac = (v[1] + 1) * 0.5;
    const mottle = 0.07 * Math.sin(px * 13.5 + pz * 11.2 + py * 8.7);
    const t = Math.min(1, Math.max(0, hFac * 0.72 + (ny * 0.5 + 0.5) * 0.28 + mottle));
    const col = t < 0.5
      ? lerpRgb(colShade, baseMid, t * 2)
      : lerpRgb(baseMid, colSun, (t - 0.5) * 2);
    colors[o] = col[0];
    colors[o + 1] = col[1];
    colors[o + 2] = col[2];
  }

  b.pushIndexedMesh(bucket, positions, normals, colors, ico.indices);
}

/**
 * Korean hip-and-gable giwa roof (paljak-jibung) with curved eaves, ridge uplift,
 * checkered tiles, triangular gables, hip/descending struts, fascia, optional glow, and chimi.
 */
export function addPaljakRoof(b, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.56, ridgeLift = 0.24, xSegs = 4, zSegs = 2,
  gableSplit = 0.44, glowHex = '#f6d486', addGlow = true,
  gableHex = '#dfd9cb', tileHexA = '#343a42', tileHexB = '#3e454e',
  rot90 = false, ry = 0,
} = {}) {
  const useAngle = ry !== 0 ? ry : (rot90 ? -Math.PI / 2 : 0);
  const cosR = Math.cos(useAngle);
  const sinR = Math.sin(useAngle);
  const xf = p => {
    if (useAngle === 0) return [cx + p[0], p[1], cz + p[2]];
    return [cx + p[0] * cosR + p[2] * sinR, p[1], cz - p[0] * sinR + p[2] * cosR];
  };
  const pushQ = (a, ptB, c, d, hex, bk = 0) => b.pushQuad(bk, xf(a), xf(ptB), xf(c), xf(d), hex);
  const pushT = (a, ptB, c, hex, bk = 0) => b.pushTri(bk, xf(a), xf(ptB), xf(c), hex);

  const safeEaveX = Math.max(0.1, eaveX);
  const safeEaveZ = Math.max(0.1, eaveZ);
  const safeRidgeX = Math.max(0.1, Math.min(ridgeX, safeEaveX - 0.05));
  const roofY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / safeEaveZ);
    const ux = Math.min(1, Math.abs(lx) / safeEaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / safeRidgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.44);
    return eh + (rh - eh) * slope;
  };

  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * safeEaveZ;
    const z1 = t1 * safeEaveZ;
    const halfSpan = t => (t < gableSplit ? safeRidgeX : safeRidgeX + ((t - gableSplit) / (1 - gableSplit)) * (safeEaveX - safeRidgeX));
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofY(x00, z0), y10 = roofY(x10, z0);
      const y01 = roofY(x01, z1), y11 = roofY(x11, z1);
      const tileHex = (ix + iz) % 2 === 0 ? tileHexA : tileHexB;
      pushQ([x01, y01, z1], [x11, y11, z1], [x10, y10, z0], [x00, y00, z0], tileHex, 0);
      pushQ([x11, y11, -z1], [x01, y01, -z1], [x00, y00, -z0], [x10, y10, -z0], tileHex, 0);
    }
  }

  const sideZ0 = gableSplit * safeEaveZ;
  for (const sx of [-1, 1]) {
    const x0 = sx * safeRidgeX;
    const x1 = sx * safeEaveX;
    for (let j = 0; j < 2; j++) {
      const v0 = -1 + (j / 2) * 2;
      const v1 = -1 + ((j + 1) / 2) * 2;
      const z00 = v0 * sideZ0, z10 = v1 * sideZ0;
      const z01 = v0 * safeEaveZ, z11 = v1 * safeEaveZ;
      const y0 = roofY(x0, sideZ0);
      const y1 = roofY(x1, safeEaveZ);
      const tileHex = j % 2 === 0 ? tileHexA : tileHexB;
      if (sx > 0) {
        pushQ([x1, y1, z11], [x1, y1, z01], [x0, y0, z00], [x0, y0, z10], tileHex, 0);
      } else {
        pushQ([x1, y1, z01], [x1, y1, z11], [x0, y0, z10], [x0, y0, z00], tileHex, 0);
      }
    }
    const gx = sx * safeRidgeX;
    const yPeak = roofY(gx, 0);
    const yShoulder = roofY(gx, sideZ0);
    if (sx > 0) {
      pushT([gx, yShoulder, sideZ0], [gx, yShoulder, -sideZ0], [gx, yPeak, 0], gableHex, 0);
    } else {
      pushT([gx, yShoulder, -sideZ0], [gx, yShoulder, sideZ0], [gx, yPeak, 0], gableHex, 0);
    }
    addStrut(b, xf([gx, yPeak, 0]), xf([gx, yShoulder, sideZ0]), 0.13, '#272c33', 0);
    addStrut(b, xf([gx, yPeak, 0]), xf([gx, yShoulder, -sideZ0]), 0.13, '#272c33', 0);
    addStrut(b, xf([gx, yShoulder, sideZ0]), xf([sx * safeEaveX, roofY(sx * safeEaveX, safeEaveZ), safeEaveZ]), 0.15, '#252a30', 0);
    addStrut(b, xf([gx, yShoulder, -sideZ0]), xf([sx * safeEaveX, roofY(sx * safeEaveX, safeEaveZ), -safeEaveZ]), 0.15, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -safeEaveX + (ix / xSegs) * (safeEaveX * 2);
    const lx1 = -safeEaveX + ((ix + 1) / xSegs) * (safeEaveX * 2);
    const y0 = roofY(lx0, safeEaveZ), y1 = roofY(lx1, safeEaveZ);
    pushQ([lx0, y0 - 0.24, safeEaveZ], [lx1, y1 - 0.24, safeEaveZ], [lx1, y1, safeEaveZ], [lx0, y0, safeEaveZ], '#dad5ca', 0);
    pushQ([lx1, y1 - 0.24, -safeEaveZ], [lx0, y0 - 0.24, -safeEaveZ], [lx0, y0, -safeEaveZ], [lx1, y1, -safeEaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQ([lx0, y0 - 0.40, safeEaveZ - 0.28], [lx1, y1 - 0.40, safeEaveZ - 0.28], [lx1, y1 - 0.22, safeEaveZ - 0.28], [lx0, y0 - 0.22, safeEaveZ - 0.28], glowHex, BUCKET.GLOW);
      pushQ([lx1, y1 - 0.40, -safeEaveZ + 0.28], [lx0, y0 - 0.40, -safeEaveZ + 0.28], [lx0, y0 - 0.22, -safeEaveZ + 0.28], [lx1, y1 - 0.22, -safeEaveZ + 0.28], glowHex, BUCKET.GLOW);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * safeEaveX, safeEaveZ);
    if (sx > 0) {
      pushQ([safeEaveX, ye - 0.24, safeEaveZ], [safeEaveX, ye - 0.24, -safeEaveZ], [safeEaveX, ye, -safeEaveZ], [safeEaveX, ye, safeEaveZ], '#d4cfc4', 0);
      if (addGlow) pushQ([safeEaveX - 0.28, ye - 0.40, safeEaveZ - 0.28], [safeEaveX - 0.28, ye - 0.40, -safeEaveZ + 0.28], [safeEaveX - 0.28, ye - 0.22, -safeEaveZ + 0.28], [safeEaveX - 0.28, ye - 0.22, safeEaveZ - 0.28], glowHex, BUCKET.GLOW);
    } else {
      pushQ([-safeEaveX, ye - 0.24, -safeEaveZ], [-safeEaveX, ye - 0.24, safeEaveZ], [-safeEaveX, ye, safeEaveZ], [-safeEaveX, ye, -safeEaveZ], '#d4cfc4', 0);
      if (addGlow) pushQ([-safeEaveX + 0.28, ye - 0.40, -safeEaveZ + 0.28], [-safeEaveX + 0.28, ye - 0.40, safeEaveZ - 0.28], [-safeEaveX + 0.28, ye - 0.22, safeEaveZ - 0.28], [-safeEaveX + 0.28, ye - 0.22, -safeEaveZ + 0.28], glowHex, BUCKET.GLOW);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -safeRidgeX + (i / 2) * (safeRidgeX * 2);
    const lx1 = -safeRidgeX + ((i + 1) / 2) * (safeRidgeX * 2);
    addStrut(b, xf([lx0, roofY(lx0, 0), 0]), xf([lx1, roofY(lx1, 0), 0]), 0.18, '#262b32', 0);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.42);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.08);
    const base = roofY(lx, 0);
    const p = xf([lx, base, 0]);
    if (chimiTop > base + 0.04) {
      addBox(b, p[0] - 0.16, p[0] + 0.16, base, chimiTop, p[2] - 0.16, p[2] + 0.16, '#363b42', 0);
    }
  }
}

/**
 * Korean gable giwa roof (matbae-jibung) with X or Z ridge axis, windboards, japsang, and optional glow.
 */
export function addMatbaeRoof(b, {
  cx = 0, cz = 0, ridgeHalf, slopeHalf, eaveH, ridgeH, topH,
  axis = 'x', ridgeLift = 0.18, eaveLift = 0.24, rSegs = 4, sSegs = 3,
  glowHex = '#f5d48a', addGlow = true, gableHex = '#dfd9cb',
  capPos = true, capNeg = true, addJapsang = true,
  tileHexA = '#323840', tileHexB = '#3c434c',
  ry = 0,
} = {}) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const toWorld = (lr, ls, y) => {
    // Proper +90/-90 deg rotation (det = +1) for axis === 'z' preserving capPos (+Z) / capNeg (-Z).
    const lx = axis === 'x' ? lr : -ls;
    const lz = axis === 'x' ? ls : lr;
    if (ry === 0) return [cx + lx, y, cz + lz];
    return [cx + lx * cosR + lz * sinR, y, cz - lx * sinR + lz * cosR];
  };
  const safeR = Math.max(0.05, ridgeHalf);
  const safeS = Math.max(0.05, slopeHalf);
  const roofY = (lr, lsAbs) => {
    const ur = Math.min(1, Math.abs(lr) / safeR);
    const us = Math.min(1, lsAbs / safeS);
    const rh = ridgeH + ridgeLift * ur * ur;
    const eh = eaveH + eaveLift * ur * ur;
    const slope = Math.pow(1 - us, 1.38);
    return eh + (rh - eh) * slope;
  };

  for (let is = 0; is < sSegs; is++) {
    const s0 = (is / sSegs) * safeS;
    const s1 = ((is + 1) / sSegs) * safeS;
    for (let ir = 0; ir < rSegs; ir++) {
      const r0 = -safeR + (ir / rSegs) * (safeR * 2);
      const r1 = -safeR + ((ir + 1) / rSegs) * (safeR * 2);
      const y00 = roofY(r0, s0), y10 = roofY(r1, s0);
      const y01 = roofY(r0, s1), y11 = roofY(r1, s1);
      const tileHex = (ir + is) % 2 === 0 ? tileHexA : tileHexB;
      b.pushQuad(0, toWorld(r0, s1, y01), toWorld(r1, s1, y11), toWorld(r1, s0, y10), toWorld(r0, s0, y00), tileHex);
      b.pushQuad(0, toWorld(r1, -s1, y11), toWorld(r0, -s1, y01), toWorld(r0, -s0, y00), toWorld(r1, -s0, y10), tileHex);
    }
  }

  for (let ir = 0; ir < rSegs; ir++) {
    const r0 = -safeR + (ir / rSegs) * (safeR * 2);
    const r1 = -safeR + ((ir + 1) / rSegs) * (safeR * 2);
    const y0 = roofY(r0, safeS), y1 = roofY(r1, safeS);
    b.pushQuad(0, toWorld(r0, safeS, y0 - 0.22), toWorld(r1, safeS, y1 - 0.22), toWorld(r1, safeS, y1), toWorld(r0, safeS, y0), '#dad5ca');
    b.pushQuad(0, toWorld(r1, -safeS, y1 - 0.22), toWorld(r0, -safeS, y0 - 0.22), toWorld(r0, -safeS, y0), toWorld(r1, -safeS, y1), '#cfc9be');
    if (addGlow) {
      b.pushQuad(BUCKET.GLOW, toWorld(r0, safeS - 0.20, y0 - 0.36), toWorld(r1, safeS - 0.20, y1 - 0.36), toWorld(r1, safeS - 0.20, y1 - 0.20), toWorld(r0, safeS - 0.20, y0 - 0.20), glowHex);
      b.pushQuad(BUCKET.GLOW, toWorld(r1, -safeS + 0.20, y1 - 0.36), toWorld(r0, -safeS + 0.20, y0 - 0.36), toWorld(r0, -safeS + 0.20, y0 - 0.20), toWorld(r1, -safeS + 0.20, y1 - 0.20), glowHex);
    }
  }

  addStrut(b, toWorld(-safeR, 0, roofY(-safeR, 0)), toWorld(safeR, 0, roofY(safeR, 0)), 0.16, '#252a31', 0);

  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.38);
  for (const sr of [-1, 1]) {
    if (sr > 0 && !capPos) continue;
    if (sr < 0 && !capNeg) continue;
    const gr = sr * safeR;
    const yPeak = roofY(gr, 0);
    const yEave = roofY(gr, safeS);
    if (sr > 0) {
      b.pushTri(0, toWorld(gr, safeS, yEave), toWorld(gr, -safeS, yEave), toWorld(gr, 0, yPeak), gableHex);
    } else {
      b.pushTri(0, toWorld(gr, -safeS, yEave), toWorld(gr, safeS, yEave), toWorld(gr, 0, yPeak), gableHex);
    }
    // Windboards (bakgongpan) and descending ridges.
    addStrut(b, toWorld(gr, 0, yPeak), toWorld(gr, safeS, yEave), 0.14, '#5a3a26', 0);
    addStrut(b, toWorld(gr, 0, yPeak), toWorld(gr, -safeS, yEave), 0.14, '#5a3a26', 0);
    addStrut(b, toWorld(gr, 0, yPeak + 0.08), toWorld(gr, safeS, yEave + 0.08), 0.12, '#242930', 0);
    addStrut(b, toWorld(gr, 0, yPeak + 0.08), toWorld(gr, -safeS, yEave + 0.08), 0.12, '#242930', 0);

    const pTop = toWorld(gr - sr * 0.10, 0, yPeak);
    if (chimiTop > yPeak + 0.04) {
      addBox(b, pTop[0] - 0.15, pTop[0] + 0.15, yPeak, chimiTop, pTop[2] - 0.15, pTop[2] + 0.15, '#343a42', 0);
    }
    if (addJapsang) {
      for (const side of [-1, 1]) {
        const js = side * safeS * 0.68;
        const jy = roofY(gr, Math.abs(js));
        const jp = toWorld(gr, js, jy);
        addPillar(b, jp[0] - 0.10, jp[0] + 0.10, jy + 0.04, jy + 0.34, jp[2] - 0.10, jp[2] + 0.10, '#444b54', 0);
      }
    }
  }
}

/**
 * 4-sided lower/intermediate hipped skirt roof (chayang) for multi-story Korean halls.
 */
export function addSkirtRoof(b, {
  cx = 0, cz = 0, eaveX, eaveZ, topX, topZ, eaveH, topH,
  eaveLift = 0.50, segsX = 4, segsZ = 2,
  glowHex = '#f6d486', addGlow = true,
} = {}) {
  const eaveYAtX = lx => eaveH + eaveLift * Math.pow(Math.min(1, Math.abs(lx) / Math.max(0.1, eaveX)), 2);
  const eaveYAtZ = lz => eaveH + eaveLift * Math.pow(Math.min(1, Math.abs(lz) / Math.max(0.1, eaveZ)), 2);

  for (let ix = 0; ix < segsX; ix++) {
    const u0 = -1 + (ix / segsX) * 2;
    const u1 = -1 + ((ix + 1) / segsX) * 2;
    const ex0 = u0 * eaveX, ex1 = u1 * eaveX;
    const tx0 = u0 * topX, tx1 = u1 * topX;
    const ey0 = eaveYAtX(ex0), ey1 = eaveYAtX(ex1);
    const tileHex = ix % 2 === 0 ? '#343a42' : '#3e454e';
    b.pushQuad(0, [cx + ex0, ey0, cz + eaveZ], [cx + ex1, ey1, cz + eaveZ], [cx + tx1, topH, cz + topZ], [cx + tx0, topH, cz + topZ], tileHex);
    b.pushQuad(0, [cx + ex1, ey1, cz - eaveZ], [cx + ex0, ey0, cz - eaveZ], [cx + tx0, topH, cz - topZ], [cx + tx1, topH, cz - topZ], tileHex);
    b.pushQuad(0, [cx + ex0, ey0 - 0.24, cz + eaveZ], [cx + ex1, ey1 - 0.24, cz + eaveZ], [cx + ex1, ey1, cz + eaveZ], [cx + ex0, ey0, cz + eaveZ], '#dad5ca');
    b.pushQuad(0, [cx + ex1, ey1 - 0.24, cz - eaveZ], [cx + ex0, ey0 - 0.24, cz - eaveZ], [cx + ex0, ey0, cz - eaveZ], [cx + ex1, ey1, cz - eaveZ], '#cec9be');
    if (addGlow) {
      b.pushQuad(BUCKET.GLOW, [cx + ex0, ey0 - 0.40, cz + eaveZ - 0.28], [cx + ex1, ey1 - 0.40, cz + eaveZ - 0.28], [cx + ex1, ey1 - 0.22, cz + eaveZ - 0.28], [cx + ex0, ey0 - 0.22, cz + eaveZ - 0.28], glowHex);
      b.pushQuad(BUCKET.GLOW, [cx + ex1, ey1 - 0.40, cz - eaveZ + 0.28], [cx + ex0, ey0 - 0.40, cz - eaveZ + 0.28], [cx + ex0, ey0 - 0.22, cz - eaveZ + 0.28], [cx + ex1, ey1 - 0.22, cz - eaveZ + 0.28], glowHex);
    }
  }

  for (let iz = 0; iz < segsZ; iz++) {
    const v0 = -1 + (iz / segsZ) * 2;
    const v1 = -1 + ((iz + 1) / segsZ) * 2;
    const ez0 = v0 * eaveZ, ez1 = v1 * eaveZ;
    const tz0 = v0 * topZ, tz1 = v1 * topZ;
    const ey0 = eaveYAtZ(ez0), ey1 = eaveYAtZ(ez1);
    const tileHex = iz % 2 === 0 ? '#363c44' : '#404750';
    b.pushQuad(0, [cx + eaveX, ey0, cz + ez0], [cx + topX, topH, cz + tz0], [cx + topX, topH, cz + tz1], [cx + eaveX, ey1, cz + ez1], tileHex);
    b.pushQuad(0, [cx - eaveX, ey1, cz + ez1], [cx - topX, topH, cz + tz1], [cx - topX, topH, cz + tz0], [cx - eaveX, ey0, cz + ez0], tileHex);
    b.pushQuad(0, [cx + eaveX, ey1 - 0.24, cz + ez1], [cx + eaveX, ey0 - 0.24, cz + ez0], [cx + eaveX, ey0, cz + ez0], [cx + eaveX, ey1, cz + ez1], '#d4cfc4');
    b.pushQuad(0, [cx - eaveX, ey0 - 0.24, cz + ez0], [cx - eaveX, ey1 - 0.24, cz + ez1], [cx - eaveX, ey1, cz + ez1], [cx - eaveX, ey0, cz + ez0], '#d4cfc4');
    if (addGlow) {
      b.pushQuad(BUCKET.GLOW, [cx + eaveX - 0.28, ey1 - 0.40, cz + ez1], [cx + eaveX - 0.28, ey0 - 0.40, cz + ez0], [cx + eaveX - 0.28, ey0 - 0.22, cz + ez0], [cx + eaveX - 0.28, ey1 - 0.22, cz + ez1], glowHex);
      b.pushQuad(BUCKET.GLOW, [cx - eaveX + 0.28, ey0 - 0.40, cz + ez0], [cx - eaveX + 0.28, ey1 - 0.40, cz + ez1], [cx - eaveX + 0.28, ey1 - 0.22, cz + ez1], [cx - eaveX + 0.28, ey0 - 0.22, cz + ez0], glowHex);
    }
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStrut(b, [cx + sx * topX, topH, cz + sz * topZ], [cx + sx * eaveX, eaveH + eaveLift, cz + sz * eaveZ], 0.14, '#252a30', 0);
    }
  }
}

/**
 * 6- or 8-sided curved Korean pavilion roof (yukmo/palmo-jibung) with corner hip struts and jeolbyeongtong finial.
 */
export function addOctagonalRoof(b, {
  cx = 0, cz = 0, eaveR = 3.6, eaveY = 3.5, apexY = 5.6,
  sides = 8, rings = 2, eaveLift = 0.28, angleOff,
  finialTopY = null, glowHex = '#f8dc9a', addGlow = true,
} = {}) {
  const nSides = Math.max(4, Math.round(sides));
  const off = angleOff ?? (Math.PI / nSides);
  const pt = (i, r, y) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  };
  const roofY = u => eaveY + (apexY - eaveY) * Math.pow(1 - u, 1.42) + eaveLift * Math.pow(u, 2.6);

  for (let i = 0; i < nSides; i++) {
    const j = (i + 1) % nSides;
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const r0 = Math.max(0.14, u0 * eaveR);
      const r1 = u1 * eaveR;
      const y0 = roofY(u0);
      const y1 = roofY(u1);
      const tileHex = (i + k) % 2 === 0 ? PALETTE.giwaDark : PALETTE.giwaMid;
      b.pushQuad(0, pt(j, r1, y1), pt(i, r1, y1), pt(i, r0, y0), pt(j, r0, y0), tileHex);
    }
    const eA = pt(i, eaveR, roofY(1));
    const eB = pt(j, eaveR, roofY(1));
    b.pushQuad(0, [eB[0], eB[1] - 0.24, eB[2]], [eA[0], eA[1] - 0.24, eA[2]], eA, eB, '#cbc6bc');

    if (addGlow) {
      const gA = pt(i, Math.max(0.2, eaveR - 0.32), roofY(1) - 0.22);
      const gB = pt(j, Math.max(0.2, eaveR - 0.32), roofY(1) - 0.22);
      b.pushQuad(BUCKET.GLOW, [gB[0], gB[1] - 0.16, gB[2]], [gA[0], gA[1] - 0.16, gA[2]], gA, gB, glowHex);
    }

    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const p0 = pt(i, Math.max(0.12, u0 * eaveR), roofY(u0) + 0.05);
      const p1 = pt(i, u1 * eaveR, roofY(u1) + 0.05);
      addStrut(b, p0, p1, 0.10, '#232830', 0);
    }
  }

  // 3-tier ceramic jeolbyeongtong lotus finial.
  const finTop = finialTopY ?? (apexY + 0.68);
  const fH = Math.max(0.24, finTop - apexY);
  const fBase = apexY - 0.05;
  addPolyFrustum(b, { cx, cz, y0: fBase, y1: fBase + fH * 0.30, r0: Math.min(0.34, eaveR * 0.10), r1: Math.min(0.26, eaveR * 0.08), sides: 6, hex: '#363e47', capTop: false });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.30, y1: fBase + fH * 0.68, r0: Math.min(0.24, eaveR * 0.075), r1: Math.min(0.28, eaveR * 0.085), sides: 6, hex: '#4a555e', capTop: false });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.68, y1: finTop, r0: Math.min(0.22, eaveR * 0.068), r1: 0, sides: 6, hex: '#5a6670', capTop: false });
}

/**
 * Square stone pagoda tier (oksin body + stepped okgaebatchim corbel + 4-quadrant upturned okgaeseok roof).
 * Returns the top Y coordinate for convenient stacking.
 */
export function addPagodaTier(b, {
  cx = 0, cz = 0, y0 = 0,
  bodyW = 1.6, bodyH = 1.1, corbelH = 0.28, eaveW = 2.6, roofH = 0.42, topW = 1.2,
  eaveLift = 0.12, stoneHex = '#b2aca0', corbelHex = '#9b958a', roofHex = '#c2bcb0',
  addGlow = false, glowHex = '#f5d488',
} = {}) {
  const bw = bodyW * 0.5;
  const ew = eaveW * 0.5;
  const tw = topW * 0.5;
  const yBodyTop = y0 + bodyH;
  const yCorbTop = yBodyTop + corbelH;
  const yRoofTop = yCorbTop + roofH;

  // Pagoda body (oksin) with subtle corner pilasters.
  addPillar(b, cx - bw, cx + bw, y0, yBodyTop, cz - bw, cz + bw, stoneHex, 0);
  // 2-step corbel (okgaebatchim).
  const midW = bw + (ew - bw) * 0.48;
  addTaperedBox(b, cx - bw, cx + bw, cz - bw, cz + bw, cx - midW, cx + midW, cz - midW, cz + midW, yBodyTop, yBodyTop + corbelH * 0.5, corbelHex, false, 0);
  addTaperedBox(b, cx - midW, cx + midW, cz - midW, cz + midW, cx - ew, cx + ew, cz - ew, cz + ew, yBodyTop + corbelH * 0.5, yCorbTop, corbelHex, false, 0);

  // Upturned 4-quadrant roof stone (okgaeseok).
  const yCorner = yCorbTop + eaveLift;
  const yMid = yCorbTop;
  const fasciaH = Math.max(0.08, roofH * 0.22);
  const cTop = hexToLinear(roofHex);
  const cEdge = hexToLinear(stoneHex);
  const cMid = hexToLinear('#b9b3a7');

  const corners = [
    [cx - ew, yCorner, cz + ew],
    [cx + ew, yCorner, cz + ew],
    [cx + ew, yCorner, cz - ew],
    [cx - ew, yCorner, cz - ew],
  ];
  const mids = [
    [cx, yMid, cz + ew],
    [cx + ew, yMid, cz],
    [cx, yMid, cz - ew],
    [cx - ew, yMid, cz],
  ];
  const tops = [
    [cx - tw, yRoofTop, cz + tw],
    [cx + tw, yRoofTop, cz + tw],
    [cx + tw, yRoofTop, cz - tw],
    [cx - tw, yRoofTop, cz - tw],
  ];
  const topMids = [
    [cx, yRoofTop, cz + tw],
    [cx + tw, yRoofTop, cz],
    [cx, yRoofTop, cz - tw],
    [cx - tw, yRoofTop, cz],
  ];

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const pA = corners[i], pM = mids[i], pB = corners[j];
    const tA = tops[i], tM = topMids[i], tB = tops[j];
    // Fascia strips.
    b.pushQuad(0, [pA[0], pA[1] - fasciaH, pA[2]], [pM[0], pM[1] - fasciaH, pM[2]], pM, pA, cEdge);
    b.pushQuad(0, [pM[0], pM[1] - fasciaH, pM[2]], [pB[0], pB[1] - fasciaH, pB[2]], pB, pM, cEdge);
    // Sloped roof halves.
    b.pushQuad(0, pA, pM, tM, tA, i % 2 === 0 ? cTop : cMid);
    b.pushQuad(0, pM, pB, tB, tM, i % 2 === 0 ? cMid : cTop);
  }
  b.pushQuad(0, tops[0], tops[1], tops[2], tops[3], cTop);

  if (addGlow) {
    const gw = bw + 0.06;
    b.pushQuad(BUCKET.GLOW, [cx - gw, yBodyTop - 0.14, cz + gw], [cx + gw, yBodyTop - 0.14, cz + gw], [cx + gw, yBodyTop, cz + gw], [cx - gw, yBodyTop, cz + gw], glowHex);
    b.pushQuad(BUCKET.GLOW, [cx + gw, yBodyTop - 0.14, cz - gw], [cx - gw, yBodyTop - 0.14, cz - gw], [cx - gw, yBodyTop, cz - gw], [cx + gw, yBodyTop, cz - gw], glowHex);
  }

  return yRoofTop;
}

/**
 * Octagonal stone pagoda roof stone (okgaeseok).
 */
export function addOctagonPagodaRoof(b, {
  cx = 0, cz = 0, yBase = 0, corbelH = 0.25, eaveH = 0.18, roofH = 0.45,
  rInner = 0.85, rEave = 1.45, rTop = 0.72, eaveLift = 0.08,
  hexUnderside = '#a5a095', hexRoof = '#bcb7ac', hexEdge = '#cfc9be',
  capTop = false, withFascia = true,
} = {}) {
  const sides = 8;
  const angleOff = Math.PI / 8;
  const cUnder = hexToLinear(hexUnderside);
  const cRoof = hexToLinear(hexRoof);
  const cRoofAlt = hexToLinear('#b1aca1');
  const cEdge = hexToLinear(hexEdge);

  const yEaveBot = yBase + corbelH;
  const yEaveTop = yEaveBot + eaveH;
  const yRoofTop = yEaveTop + roofH;

  const ring = (y, r, lift = 0) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = angleOff + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y + lift, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const baseRing = ring(yBase, rInner, 0);
  const eaveBot = ring(yEaveBot + eaveLift * 0.35, rEave, eaveLift * 0.35);
  const eaveTop = withFascia ? ring(yEaveTop + eaveLift * 0.45, rEave * 1.02, eaveLift * 0.55) : eaveBot;
  const roofTop = ring(yRoofTop, rTop, 0);

  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushQuad(0, baseRing[j], baseRing[i], eaveBot[i], eaveBot[j], cUnder);
    if (withFascia) {
      b.pushQuad(0, eaveBot[j], eaveBot[i], eaveTop[i], eaveTop[j], cEdge);
    }
    b.pushQuad(0, eaveTop[j], eaveTop[i], roofTop[i], roofTop[j], i % 2 === 0 ? cRoof : cRoofAlt);
  }
  if (capTop && rTop > 1e-4) {
    const centerTop = [cx, yRoofTop, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushTri(0, centerTop, roofTop[j], roofTop[i], cRoof, [0, 1, 0]);
    }
  }
  return yRoofTop;
}

/**
 * 3-tier stepped Korean granite podium (jidaeseok / myeonseok / gapseok) with configurable stone stairs and balustrades.
 */
export function addStonePodium(b, {
  cx = 0, cz = 0, halfX = 6.0, halfZ = 4.2, y0 = 0, height = 1.2,
  skirtDepth = 0,
  baseHex = '#9a958a', bodyHex = '#b2aca0', capHex = '#c8c2b6',
  stairs = [{ side: 'S', offset: 0, width: 2.2, steps: 5, run: 1.4 }],
  addGlow = false, glowHex = '#f5d488',
} = {}) {
  const yBot = y0 - Math.max(0, skirtDepth);
  const y1 = y0 + height * 0.25;
  const y2 = y0 + height * 0.85;
  const yTop = y0 + height;

  // 1) Footing (jidaeseok), optionally extending down as terrain skirt.
  addBox(b, cx - halfX - 0.30, cx + halfX + 0.30, yBot, y1, cz - halfZ - 0.30, cz + halfZ + 0.30, baseHex, 0);
  // 2) Main stone ashlar course (myeonseok).
  addBox(b, cx - halfX, cx + halfX, y1, y2, cz - halfZ, cz + halfZ, bodyHex, 0);
  // 3) Overhanging cap slab (gapseok).
  addBox(b, cx - halfX - 0.14, cx + halfX + 0.14, y2, yTop, cz - halfZ - 0.14, cz + halfZ + 0.14, capHex, 0);

  if (addGlow) {
    b.pushQuad(BUCKET.GLOW, [cx - halfX + 0.2, y2 - 0.16, cz + halfZ + 0.03], [cx + halfX - 0.2, y2 - 0.16, cz + halfZ + 0.03], [cx + halfX - 0.2, y2, cz + halfZ + 0.03], [cx - halfX + 0.2, y2, cz + halfZ + 0.03], glowHex);
  }

  for (const st of stairs || []) {
    const side = (st.side || 'S').toUpperCase();
    const off = st.offset ?? 0;
    const sw = (st.width ?? 2.0) * 0.5;
    const steps = Math.max(2, Math.round(st.steps ?? 5));
    const run = st.run ?? Math.max(0.9, height * 1.15);
    const balW = 0.22;

    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy = y0 + height * (1 - f0);
      const d0 = f0 * run;
      const d1 = f1 * run;
      const stepHex = i % 2 === 0 ? capHex : bodyHex;
      if (side === 'S') {
        addBox(b, cx + off - sw, cx + off + sw, y0, sy, cz + halfZ + d0, cz + halfZ + d1, stepHex, 0);
      } else if (side === 'N') {
        addBox(b, cx + off - sw, cx + off + sw, y0, sy, cz - halfZ - d1, cz - halfZ - d0, stepHex, 0);
      } else if (side === 'E') {
        addBox(b, cx + halfX + d0, cx + halfX + d1, y0, sy, cz + off - sw, cz + off + sw, stepHex, 0);
      } else if (side === 'W') {
        addBox(b, cx - halfX - d1, cx - halfX - d0, y0, sy, cz + off - sw, cz + off + sw, stepHex, 0);
      }
    }

    // Side stone stair cheeks (somaetdol).
    for (const sgn of [-1, 1]) {
      const cOff = off + sgn * (sw + balW * 0.5);
      if (side === 'S') {
        addBox(b, cx + cOff - balW * 0.5, cx + cOff + balW * 0.5, y0, yTop + 0.18, cz + halfZ, cz + halfZ + run * 0.5, capHex, 0);
        addBox(b, cx + cOff - balW * 0.5, cx + cOff + balW * 0.5, y0, y0 + height * 0.58, cz + halfZ + run * 0.5, cz + halfZ + run, capHex, 0);
      } else if (side === 'N') {
        addBox(b, cx + cOff - balW * 0.5, cx + cOff + balW * 0.5, y0, yTop + 0.18, cz - halfZ - run * 0.5, cz - halfZ, capHex, 0);
        addBox(b, cx + cOff - balW * 0.5, cx + cOff + balW * 0.5, y0, y0 + height * 0.58, cz - halfZ - run, cz - halfZ - run * 0.5, capHex, 0);
      } else if (side === 'E') {
        addBox(b, cx + halfX, cx + halfX + run * 0.5, y0, yTop + 0.18, cz + cOff - balW * 0.5, cz + cOff + balW * 0.5, capHex, 0);
        addBox(b, cx + halfX + run * 0.5, cx + halfX + run, y0, y0 + height * 0.58, cz + cOff - balW * 0.5, cz + cOff + balW * 0.5, capHex, 0);
      } else if (side === 'W') {
        addBox(b, cx - halfX - run * 0.5, cx - halfX, y0, yTop + 0.18, cz + cOff - balW * 0.5, cz + cOff + balW * 0.5, capHex, 0);
        addBox(b, cx - halfX - run, cx - halfX - run * 0.5, y0, y0 + height * 0.58, cz + cOff - balW * 0.5, cz + cOff + balW * 0.5, capHex, 0);
      }
    }
  }
  return yTop;
}

/**
 * Multi-tier Korean dancheong bracket frieze (changbang + pyeongbang + alternating dapo brackets + optional hyeonpan plaque).
 */
export function addDancheongBand(b, {
  cx = 0, cz = 0, halfX = 5.0, halfZ = 3.5, y0 = 3.5, height = 0.85,
  dapoCountX = 7, dapoCountZ = 5,
  plaque = null,
} = {}) {
  const h1 = height * 0.28;
  const h2 = height * 0.24;
  const h3 = height * 0.30;
  const y1 = y0 + h1;
  const y2 = y1 + h2;
  const y3 = y2 + h3;
  const yTop = y0 + height;

  // Crimson changbang lintel.
  addPillar(b, cx - halfX - 0.04, cx + halfX + 0.04, y0, y1, cz - halfZ - 0.04, cz + halfZ + 0.04, '#8b3528', 0);
  // Celadon pyeongbang band.
  addPillar(b, cx - halfX - 0.12, cx + halfX + 0.12, y1, y2, cz - halfZ - 0.12, cz + halfZ + 0.12, '#3e6d5a', 0);
  // Dark timber backing + protruding alternating red/green dapo brackets.
  addPillar(b, cx - halfX - 0.14, cx + halfX + 0.14, y2, y3, cz - halfZ - 0.14, cz + halfZ + 0.14, '#5e3c28', 0);

  const bw = 0.16;
  const proj = 0.24;
  for (let i = 0; i < dapoCountX; i++) {
    const t = dapoCountX === 1 ? 0 : -1 + (i / (dapoCountX - 1)) * 2;
    const lx = cx + t * (halfX - 0.35);
    const hex = i % 2 === 0 ? '#48755f' : '#9c3e2e';
    addBox(b, lx - bw, lx + bw, y2, y3, cz + halfZ + 0.06, cz + halfZ + 0.06 + proj, hex, 0);
    addBox(b, lx - bw, lx + bw, y2, y3, cz - halfZ - 0.06 - proj, cz - halfZ - 0.06, hex, 0);
  }
  for (let i = 0; i < dapoCountZ; i++) {
    const t = dapoCountZ === 1 ? 0 : -1 + (i / (dapoCountZ - 1)) * 2;
    const lz = cz + t * (halfZ - 0.35);
    const hex = i % 2 === 0 ? '#48755f' : '#9c3e2e';
    addBox(b, cx + halfX + 0.06, cx + halfX + 0.06 + proj, y2, y3, lz - bw, lz + bw, hex, 0);
    addBox(b, cx - halfX - 0.06 - proj, cx - halfX - 0.06, y2, y3, lz - bw, lz + bw, hex, 0);
  }

  // Upper purlin / ochre trim band.
  addPillar(b, cx - halfX - 0.24, cx + halfX + 0.24, y3, yTop, cz - halfZ - 0.24, cz + halfZ + 0.24, '#c29244', 0);

  if (plaque) {
    const side = (plaque.side || 'S').toUpperCase();
    const pw = (plaque.width ?? 1.5) * 0.5;
    const ph = plaque.height ?? 0.68;
    const py0 = plaque.y0 ?? (y0 - 0.15);
    const py1 = py0 + ph;
    const lit = plaque.lit !== false;
    if (side === 'S') {
      addBox(b, cx - pw, cx + pw, py0, py1, cz + halfZ + 0.26, cz + halfZ + 0.38, '#23201d', 0);
      b.pushQuad(lit ? BUCKET.GLOW : 0, [cx - pw + 0.10, py0 + 0.08, cz + halfZ + 0.39], [cx + pw - 0.10, py0 + 0.08, cz + halfZ + 0.39], [cx + pw - 0.10, py1 - 0.08, cz + halfZ + 0.39], [cx - pw + 0.10, py1 - 0.08, cz + halfZ + 0.39], '#f7e0a0');
    } else if (side === 'N') {
      addBox(b, cx - pw, cx + pw, py0, py1, cz - halfZ - 0.38, cz - halfZ - 0.26, '#23201d', 0);
      b.pushQuad(lit ? BUCKET.GLOW : 0, [cx + pw - 0.10, py0 + 0.08, cz - halfZ - 0.39], [cx - pw + 0.10, py0 + 0.08, cz - halfZ - 0.39], [cx - pw + 0.10, py1 - 0.08, cz - halfZ - 0.39], [cx + pw - 0.10, py1 - 0.08, cz - halfZ - 0.39], '#f7e0a0');
    }
  }
  return yTop;
}

/**
 * Traditional red spiked spirit gate (hongsalmun) with granite bases, 2 lintels, vertical arrow spikes, and taeguk emblem.
 */
export function addHongsalmun(b, {
  cx = 0, cz = 0, y = 0, ry = 0, scale = 1,
  width = 3.6, height = 4.5, spikes = 7,
} = {}) {
  const s = scale;
  const xf = makeTransform(cx, cz, ry);
  const hw = (width * 0.5) * s;
  const h = height * s;

  const boxRot = (lx0, lx1, ly0, ly1, lz0, lz1, hex, bk = 0) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(bk, p00, p10, p11, p01, hex);
    b.pushQuad(bk, q00, q10, q11, q01, hex);
    b.pushQuad(bk, p10, q00, q01, p11, hex);
    b.pushQuad(bk, q10, p00, p01, q11, hex);
    b.pushQuad(bk, p01, p11, q01, q11, hex);
  };

  // Granite pedestals and tall crimson pillars.
  for (const sx of [-1, 1]) {
    const px = sx * hw;
    boxRot(px - 0.28 * s, px + 0.28 * s, y, y + 0.55 * s, -0.28 * s, 0.28 * s, '#bab4a8', 0);
    boxRot(px - 0.16 * s, px + 0.16 * s, y + 0.55 * s, y + h, -0.16 * s, 0.16 * s, '#a32e24', 0);
    // Support braces.
    addStrut(b, xf(px, y + 0.35 * s, 0.45 * s), xf(px, y + 1.55 * s, 0), 0.06 * s, '#8d271e', 0);
    addStrut(b, xf(px, y + 0.35 * s, -0.45 * s), xf(px, y + 1.55 * s, 0), 0.06 * s, '#8d271e', 0);
  }

  // Upper & lower horizontal crimson lintels.
  const barY1 = y + h * 0.78;
  const barY2 = y + h * 0.90;
  boxRot(-hw - 0.48 * s, hw + 0.48 * s, barY1 - 0.11 * s, barY1 + 0.11 * s, -0.12 * s, 0.12 * s, '#a83025', 0);
  boxRot(-hw - 0.42 * s, hw + 0.42 * s, barY2 - 0.10 * s, barY2 + 0.10 * s, -0.11 * s, 0.11 * s, '#a83025', 0);

  // Vertical crimson arrow spikes.
  const nSpikes = Math.max(5, Math.round(spikes));
  for (let i = 0; i < nSpikes; i++) {
    const t = -0.82 + (i / (nSpikes - 1)) * 1.64;
    const lx = t * hw;
    boxRot(lx - 0.05 * s, lx + 0.05 * s, barY1 - 0.12 * s, y + h + 0.56 * s, -0.05 * s, 0.05 * s, '#b03328', 0);
  }

  // Central gold / blue / red taeguk emblem (sam-taeguk).
  const tY = y + h + 0.18 * s;
  const rT = 0.28 * s;
  boxRot(-rT, rT, tY - rT, tY + rT, -0.09 * s, 0.09 * s, '#c89e4c', 0);
  boxRot(-rT * 0.65, 0, tY - rT * 0.65, tY + rT * 0.65, -0.105 * s, 0.105 * s, '#30578a', 0);
  boxRot(0, rT * 0.65, tY - rT * 0.65, tY + rT * 0.65, -0.105 * s, 0.105 * s, '#b6342a', 0);
}

/**
 * Smooth indexed royal/Gaya tumulus earthen dome (gobun) with turf AO gradient,
 * zero-degenerate apex fan, and optional granite retaining ring (byeongpungseok/hogeokseok).
 */
export function addTumulusMound(b, {
  x = 0, z = 0, y = 0, rx = 8.0, rz = 8.0, h = 4.2, ry = 0,
  exponent = 0.75, segs = 20, rings = 6,
  baseCurb = true, curbH = 0.45,
  grassHex = PALETTE.turfMid, sunHex = PALETTE.turfSun, shadeHex = PALETTE.turfShade,
  curbHex = '#9b958b', sink = 0.25, seed = 1,
} = {}) {
  if (
    !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)
    || !Number.isFinite(rx) || !Number.isFinite(rz)
    || !Number.isFinite(h) || !Number.isFinite(ry)
  ) return;
  const nSegs = Math.max(8, Math.round(segs));
  const nRings = Math.max(3, Math.round(rings));
  const rng = mulberry32(seed);
  const cShade = hexToLinear(shadeHex);
  const cMid = hexToLinear(grassHex);
  const cSun = hexToLinear(sunHex);
  const xf = makeTransform(x, z, ry);
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  // Ring 0 = outer perimeter (r = 1.0, sunk by sink), Ring nRings - 1 = near apex.
  for (let ri = 0; ri < nRings; ri++) {
    const r = 1 - ri / nRings;
    const baseY = ri === 0 ? y - sink : y + h * Math.pow(Math.max(0, 1 - r * r), exponent);
    const dyDr = ri === 0 ? -h * 1.4 : -2 * exponent * h * r * Math.pow(Math.max(0.02, 1 - r * r), exponent - 1);
    const slope = Math.max(0, -dyDr);

    for (let si = 0; si < nSegs; si++) {
      const a = (si / nSegs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const jitter = 1 + (rng() - 0.5) * 0.03;
      const lx = ca * rx * r * jitter;
      const lz = sa * rz * r * jitter;
      const wp = xf(lx, baseY, lz);
      positions.push(wp[0], wp[1], wp[2]);

      const nxL = ca * slope / Math.max(0.5, rx);
      const nzL = sa * slope / Math.max(0.5, rz);
      const nxW = nxL * cosR + nzL * sinR;
      const nzW = -nxL * sinR + nzL * cosR;
      const n = normalizeVec3([nxW, 1.0, nzW]);
      normals.push(n[0], n[1], n[2]);

      const t = Math.min(1, Math.max(0, 1 - r + (rng() - 0.5) * 0.06));
      const col = t < 0.45
        ? lerpRgb(cShade, cMid, t / 0.45)
        : lerpRgb(cMid, cSun, (t - 0.45) / 0.55);
      colors.push(col[0], col[1], col[2]);
    }
  }

  // Apex vertex (single center point for triangle fan -> 0 degenerate triangles).
  const apexIdx = positions.length / 3;
  const apexPos = xf(0, y + h, 0);
  positions.push(apexPos[0], apexPos[1], apexPos[2]);
  normals.push(0, 1, 0);
  colors.push(cSun[0], cSun[1], cSun[2]);

  for (let ri = 0; ri < nRings - 1; ri++) {
    const b0 = ri * nSegs;
    const b1 = (ri + 1) * nSegs;
    for (let si = 0; si < nSegs; si++) {
      const sj = (si + 1) % nSegs;
      indices.push(b0 + si, b1 + sj, b0 + sj);
      indices.push(b0 + si, b1 + si, b1 + sj);
    }
  }
  const topRingBase = (nRings - 1) * nSegs;
  for (let si = 0; si < nSegs; si++) {
    const sj = (si + 1) % nSegs;
    indices.push(topRingBase + si, apexIdx, topRingBase + sj);
  }

  b.pushIndexedMesh(0, positions, normals, colors, indices);

  if (baseCurb && curbH > 0.05) {
    const cMain = hexToLinear(curbHex);
    const cAlt = scaleRgb(cMain, 0.90);
    const rOutX = rx * 1.02, rOutZ = rz * 1.02;
    const rInX = rx * 0.96, rInZ = rz * 0.96;
    for (let si = 0; si < nSegs; si++) {
      const sj = (si + 1) % nSegs;
      const a0 = (si / nSegs) * Math.PI * 2;
      const a1 = (sj / nSegs) * Math.PI * 2;
      const col = si % 2 === 0 ? cMain : cAlt;
      const p0 = xf(Math.cos(a0) * rOutX, y - sink, Math.sin(a0) * rOutZ);
      const p1 = xf(Math.cos(a1) * rOutX, y - sink, Math.sin(a1) * rOutZ);
      const p2 = xf(Math.cos(a1) * rOutX, y + curbH, Math.sin(a1) * rOutZ);
      const p3 = xf(Math.cos(a0) * rOutX, y + curbH, Math.sin(a0) * rOutZ);
      const q2 = xf(Math.cos(a1) * rInX, y + curbH, Math.sin(a1) * rInZ);
      const q3 = xf(Math.cos(a0) * rInX, y + curbH, Math.sin(a0) * rInZ);
      b.pushQuad(0, p1, p0, p3, p2, col);
      b.pushQuad(0, p2, p3, q3, q2, cMain);
    }
  }
}

// ============================================================================
// 3. High-Craft Scenic Heritage Park Primitives (16 Exported Primitives)
// ============================================================================

/**
 * 1) Granite/earth terrace embankment extending below y = 0 down to -skirtDepth
 *    for clean sloped-terrain grounding without floating edges.
 */
export function addTerrainPlinthSkirt(b, {
  x0 = -10, x1 = 10, z0 = -10, z1 = 10,
  topY = 0, skirtDepth = 3.2,
  topHex = '#b8b0a0', sideHex = '#7f7a71', copingHex = '#a8a196',
  batter = 0.35, courses = 2, topSurface = true,
} = {}) {
  const xa = Math.min(x0, x1), xb = Math.max(x0, x1);
  const za = Math.min(z0, z1), zb = Math.max(z0, z1);
  const depth = Math.max(0.2, skirtDepth);
  const copingH = Math.min(0.24, depth * 0.14);
  const yCopingBot = topY - copingH;
  const yBot = topY - depth;

  // Coping rim around top edge.
  addBox(b, xa - 0.12, xb + 0.12, yCopingBot, topY, za - 0.12, zb + 0.12, copingHex, 0, { top: false });
  if (topSurface) {
    b.pushQuad(0, [xa - 0.12, topY, zb + 0.12], [xb + 0.12, topY, zb + 0.12], [xb + 0.12, topY, za - 0.12], [xa - 0.12, topY, za - 0.12], topHex);
  }

  // Battered stone embankment courses flaring outward downward.
  const nCourses = Math.max(1, Math.round(courses));
  const cBase = hexToLinear(sideHex);
  for (let i = 0; i < nCourses; i++) {
    const fTop = i / nCourses;
    const fBot = (i + 1) / nCourses;
    const cyTop = yCopingBot - fTop * (yCopingBot - yBot);
    const cyBot = yCopingBot - fBot * (yCopingBot - yBot);
    const bTop = batter * fTop;
    const bBot = batter * fBot;
    const shade = scaleRgb(cBase, 1 - i * 0.10);
    addTaperedBox(
      b,
      xa - bBot, xb + bBot, za - bBot, zb + bBot,
      xa - bTop, xb + bTop, za - bTop, zb + bTop,
      cyBot, cyTop, shade, false, 0
    );
  }
}

/**
 * 2) Korean Red Pine (sonamu): S-curved leaning reddish trunk, crooked boughs,
 *    and tiered flattened horizontal needle pads.
 */
export function addKoreanPine(b, {
  x = 0, z = 0, y = 0, scale = 1,
  leanX = null, leanZ = null, seed = 1, detail = 'medium',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const lx = leanX ?? ((rng() - 0.5) * 0.9);
  const lz = leanZ ?? ((rng() - 0.5) * 0.9);
  const h = 5.4 * s;
  const subBig = detail === 'low' ? 0 : 1;

  const p0 = [x, y - 0.12 * s, z];
  const p1 = [x + lx * 0.35 * s, y + h * 0.30, z + lz * 0.35 * s];
  const p2 = [x + lx * 0.85 * s, y + h * 0.62, z + lz * 0.78 * s];
  const p3 = [x + lx * 0.62 * s, y + h * 0.86, z + lz * 0.60 * s];
  const p4 = [x + lx * 0.72 * s, y + h, z + lz * 0.68 * s];

  addSmoothTube(b, [
    { pos: p0, r: 0.24 * s, hex: PALETTE.pineBarkBase },
    { pos: p1, r: 0.18 * s, hex: '#76503b' },
    { pos: p2, r: 0.14 * s, hex: PALETTE.pineBarkTop },
    { pos: p3, r: 0.10 * s, hex: '#b06944' },
    { pos: p4, r: 0.06 * s, hex: '#b06944' },
  ], { sides: 5, aoBottom: true });

  // 3 crooked boughs radiating outward with tiered flattened needle pads.
  const padSpecs = [
    { a: rng() * Math.PI * 2, dist: 1.55, yFrac: 0.62, rx: 1.85, ry: 0.58, rz: 1.55, sub: subBig },
    { a: 2.1 + rng() * 0.7, dist: 1.45, yFrac: 0.76, rx: 1.65, ry: 0.54, rz: 1.45, sub: subBig },
    { a: 4.2 + rng() * 0.7, dist: 1.25, yFrac: 0.88, rx: 1.45, ry: 0.50, rz: 1.30, sub: 0 },
  ];

  for (let i = 0; i < padSpecs.length; i++) {
    const sp = padSpecs[i];
    const base = i === 0 ? p2 : p3;
    const tip = [
      base[0] + Math.cos(sp.a) * sp.dist * s,
      y + h * sp.yFrac + 0.25 * s,
      base[2] + Math.sin(sp.a) * sp.dist * s,
    ];
    addSmoothTube(b, [
      { pos: base, r: 0.08 * s, hex: PALETTE.pineBarkTop },
      { pos: tip, r: 0.04 * s, hex: '#945638' },
    ], { sides: 4, capTop: false });

    addBlob(b, {
      x: tip[0], y: tip[1] + 0.15 * s, z: tip[2],
      rx: sp.rx * s, ry: sp.ry * s, rz: sp.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.20, sub: sp.sub, flattenBottom: 0.58, seed: seed + 17 + i * 31,
    });
  }

  // Crown apex needle pad + secondary shoulder tuft.
  addBlob(b, {
    x: p4[0], y: p4[1] + 0.18 * s, z: p4[2],
    rx: 1.50 * s, ry: 0.55 * s, rz: 1.40 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.18, sub: subBig, flattenBottom: 0.62, seed: seed + 101,
  });
  addBlob(b, {
    x: p3[0] - lx * 0.4 * s, y: p3[1] + 0.45 * s, z: p3[2] - lz * 0.4 * s,
    rx: 1.05 * s, ry: 0.42 * s, rz: 1.00 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.18, sub: 0, flattenBottom: 0.60, seed: seed + 137,
  });
}

/**
 * 3) Korean Zelkova Tree (neutinamu): stout root-flared trunk, V-forked ascending boughs,
 *    and broad umbrella multi-lobe crown.
 */
export function addZelkovaTree(b, {
  x = 0, z = 0, y = 0, scale = 1, seed = 1, detail = 'medium',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const subBig = detail === 'low' ? 0 : 1;
  const bark = '#5e5347';
  const forkY = y + 2.75 * s;

  addSmoothTube(b, [
    { pos: [x, y - 0.12 * s, z], r: 0.42 * s, hex: '#494037' },
    { pos: [x, y + 0.85 * s, z], r: 0.30 * s, hex: bark },
    { pos: [x, forkY, z], r: 0.25 * s, hex: bark },
  ], { sides: 6, aoBottom: true });

  const boughs = 5;
  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < boughs; i++) {
    const a = a0 + (i / boughs) * Math.PI * 2 + (rng() - 0.5) * 0.28;
    const dist = (1.65 + rng() * 0.55) * s;
    const tipY = y + (4.55 + rng() * 0.65) * s;
    const tip = [x + Math.cos(a) * dist, tipY, z + Math.sin(a) * dist];
    addSmoothTube(b, [
      { pos: [x, forkY - 0.15 * s, z], r: 0.14 * s, hex: bark },
      { pos: tip, r: 0.065 * s, hex: '#685c4f' },
    ], { sides: 4, capTop: false });

    const rr = (1.95 + rng() * 0.45) * s;
    addBlob(b, {
      x: tip[0] + Math.cos(a) * 0.35 * s,
      y: tip[1] + 0.45 * s,
      z: tip[2] + Math.sin(a) * 0.35 * s,
      rx: rr, ry: rr * 0.64, rz: rr * 0.94,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.15, sub: i < 4 ? subBig : 0, flattenBottom: 0.70, seed: seed + 23 + i * 29,
    });
  }

  // Central dome crown lobe.
  addBlob(b, {
    x, y: y + 5.75 * s, z,
    rx: 2.35 * s, ry: 1.48 * s, rz: 2.25 * s,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
    jit: 0.14, sub: subBig, flattenBottom: 0.72, seed: seed + 211,
  });
}

/**
 * 4) Korean Cherry Blossom Tree (beotnamu): graceful dark-bark leaning trunk, spreading boughs,
 *    and billowing pink or white blossom cloud clusters.
 */
export function addCherryTree(b, {
  x = 0, z = 0, y = 0, scale = 1, seed = 1, blossomTint = 'pink', detail = 'medium',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const subBig = detail === 'low' ? 0 : 1;
  const bark = '#4a3733';
  const isWhite = blossomTint === 'white';
  const cShade = isWhite ? PALETTE.cherryWhiteShade : PALETTE.cherryPinkShade;
  const cMid = isWhite ? PALETTE.cherryWhiteMid : PALETTE.cherryPinkMid;
  const cSun = isWhite ? PALETTE.cherryWhiteSun : PALETTE.cherryPinkSun;

  const lx = (rng() - 0.5) * 0.55 * s;
  const lz = (rng() - 0.5) * 0.55 * s;
  const fork = [x + lx, y + 2.25 * s, z + lz];

  addSmoothTube(b, [
    { pos: [x, y - 0.10 * s, z], r: 0.25 * s, hex: '#382926' },
    { pos: [x + lx * 0.45, y + 1.10 * s, z + lz * 0.45], r: 0.18 * s, hex: bark },
    { pos: fork, r: 0.15 * s, hex: bark },
  ], { sides: 5, aoBottom: true });

  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i / 4) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = (1.55 + rng() * 0.45) * s;
    const tip = [
      fork[0] + Math.cos(a) * dist,
      y + (3.65 + rng() * 0.55) * s,
      fork[2] + Math.sin(a) * dist,
    ];
    addSmoothTube(b, [
      { pos: fork, r: 0.095 * s, hex: bark },
      { pos: tip, r: 0.045 * s, hex: '#59433e' },
    ], { sides: 4, capTop: false });

    const rr = (1.55 + rng() * 0.35) * s;
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.32 * s, z: tip[2],
      rx: rr, ry: rr * 0.66, rz: rr * 0.92,
      shadeHex: cShade, midHex: cMid, sunHex: cSun,
      jit: 0.17, sub: i < 3 ? subBig : 0, flattenBottom: 0.72, seed: seed + 41 + i * 37,
    });
  }

  addBlob(b, {
    x: fork[0], y: y + 4.65 * s, z: fork[2],
    rx: 1.85 * s, ry: 1.15 * s, rz: 1.75 * s,
    shadeHex: cShade, midHex: cMid, sunHex: cSun,
    jit: 0.16, sub: subBig, flattenBottom: 0.74, seed: seed + 193,
  });
  addBlob(b, {
    x: fork[0] + 0.4 * s, y: y + 5.15 * s, z: fork[2] - 0.3 * s,
    rx: 1.15 * s, ry: 0.78 * s, rz: 1.10 * s,
    shadeHex: cShade, midHex: cMid, sunHex: cSun,
    jit: 0.15, sub: 0, flattenBottom: 0.76, seed: seed + 227,
  });
}

/**
 * 5) Korean Ginkgo Tree (eunhaengnamu): tall straight trunk, ascending limbs,
 *    and radiant autumn golden (or summer olive) multi-tier canopy clusters.
 */
export function addGinkgoTree(b, {
  x = 0, z = 0, y = 0, scale = 1, autumn = true, seed = 1, detail = 'medium',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const subBig = detail === 'low' ? 0 : 1;
  const bark = '#635a50';
  const cShade = autumn ? PALETTE.ginkgoAutumnShade : PALETTE.ginkgoSummerShade;
  const cMid = autumn ? PALETTE.ginkgoAutumnMid : PALETTE.ginkgoSummerMid;
  const cSun = autumn ? PALETTE.ginkgoAutumnSun : PALETTE.ginkgoSummerSun;

  addSmoothTube(b, [
    { pos: [x, y - 0.12 * s, z], r: 0.28 * s, hex: '#4f4840' },
    { pos: [x, y + 2.6 * s, z], r: 0.20 * s, hex: bark },
    { pos: [x, y + 5.2 * s, z], r: 0.14 * s, hex: bark },
    { pos: [x, y + 7.1 * s, z], r: 0.08 * s, hex: bark },
  ], { sides: 6, aoBottom: true });

  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i / 4) * Math.PI * 2;
    const baseY = y + (2.8 + i * 0.55) * s;
    const tip = [x + Math.cos(a) * 1.45 * s, baseY + 1.45 * s, z + Math.sin(a) * 1.45 * s];
    addSmoothTube(b, [
      { pos: [x, baseY, z], r: 0.09 * s, hex: bark },
      { pos: tip, r: 0.04 * s, hex: bark },
    ], { sides: 4, capTop: false });
  }

  // 4-tier pyramidal golden canopy (3 sub=1 lower/mid lobes + 5 sub=0 upper/outer clusters).
  const tiers = [
    { yOff: 3.6, rRing: 1.15, rr: 1.55, count: 3, sub: subBig },
    { yOff: 5.0, rRing: 0.90, rr: 1.38, count: 3, sub: 0 },
    { yOff: 6.3, rRing: 0.45, rr: 1.18, count: 1, sub: 0 },
    { yOff: 7.4, rRing: 0.0, rr: 1.05, count: 1, sub: 0 },
  ];
  let idx = 0;
  for (const t of tiers) {
    for (let k = 0; k < t.count; k++) {
      const a = a0 + idx * 1.35 + (k / Math.max(1, t.count)) * Math.PI * 2;
      addBlob(b, {
        x: x + Math.cos(a) * t.rRing * s,
        y: y + t.yOff * s,
        z: z + Math.sin(a) * t.rRing * s,
        rx: t.rr * s, ry: t.rr * 0.84 * s, rz: t.rr * 0.96 * s,
        shadeHex: cShade, midHex: cMid, sunHex: cSun,
        jit: 0.16, sub: t.sub, flattenBottom: 0.78, seed: seed + 59 + idx * 19,
      });
      idx++;
    }
  }
}

/**
 * 6) Weeping Willow Tree (beodeunamu): leaning gnarled trunk, arching boughs,
 *    upper emerald crown, and cascading tapered curtain fronds.
 */
export function addWillowTree(b, {
  x = 0, z = 0, y = 0, scale = 1, seed = 1, detail = 'medium',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const subBig = detail === 'low' ? 0 : 1;
  const bark = '#584c40';
  const lx = (rng() - 0.5) * 0.95 * s;
  const lz = (rng() - 0.5) * 0.95 * s;
  const crownCenter = [x + lx, y + 3.2 * s, z + lz];

  addSmoothTube(b, [
    { pos: [x, y - 0.12 * s, z], r: 0.34 * s, hex: '#453c32' },
    { pos: [x + lx * 0.5, y + 1.55 * s, z + lz * 0.5], r: 0.24 * s, hex: bark },
    { pos: crownCenter, r: 0.18 * s, hex: bark },
  ], { sides: 5, aoBottom: true });

  // 3 arching boughs + upper crown lobes.
  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * Math.PI * 2;
    const tip = [
      crownCenter[0] + Math.cos(a) * 1.55 * s,
      y + 4.35 * s,
      crownCenter[2] + Math.sin(a) * 1.55 * s,
    ];
    addSmoothTube(b, [
      { pos: crownCenter, r: 0.11 * s, hex: bark },
      { pos: tip, r: 0.05 * s, hex: bark },
    ], { sides: 4, capTop: false });

    addBlob(b, {
      x: tip[0], y: tip[1] + 0.35 * s, z: tip[2],
      rx: 1.55 * s, ry: 0.95 * s, rz: 1.50 * s,
      shadeHex: PALETTE.willowShade, midHex: PALETTE.willowMid, sunHex: PALETTE.willowSun,
      jit: 0.16, sub: i < 2 ? subBig : 0, flattenBottom: 0.72, seed: seed + 73 + i * 23,
    });
  }

  addBlob(b, {
    x: crownCenter[0], y: y + 5.0 * s, z: crownCenter[2],
    rx: 1.75 * s, ry: 1.05 * s, rz: 1.70 * s,
    shadeHex: PALETTE.willowShade, midHex: PALETTE.willowMid, sunHex: PALETTE.willowSun,
    jit: 0.15, sub: 0, flattenBottom: 0.74, seed: seed + 181,
  });

  // 10 cascading weeping curtain fronds hanging down around the perimeter.
  const nFronds = 10;
  for (let i = 0; i < nFronds; i++) {
    const a = a0 + (i / nFronds) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const rad = (1.65 + rng() * 0.70) * s;
    const fx = crownCenter[0] + Math.cos(a) * rad;
    const fz = crownCenter[2] + Math.sin(a) * rad;
    const topY = y + (4.25 + rng() * 0.45) * s;
    const botY = y + (1.05 + rng() * 0.75) * s;
    const wTop = 0.34 * s;
    const wBot = 0.08 * s;
    const tx = -Math.sin(a), tz = Math.cos(a);
    const sway = 0.22 * s;
    const colTop = i % 2 === 0 ? PALETTE.willowSun : PALETTE.willowMid;
    const colBot = i % 2 === 0 ? PALETTE.willowMid : PALETTE.willowShade;

    // 2 crossed vertical ribbons per frond for 360-degree fullness.
    const midY = (topY + botY) * 0.5;
    const pTopL = [fx - tx * wTop, topY, fz - tz * wTop];
    const pTopR = [fx + tx * wTop, topY, fz + tz * wTop];
    const pMidL = [fx + Math.cos(a) * sway - tx * (wTop * 0.7), midY, fz + Math.sin(a) * sway - tz * (wTop * 0.7)];
    const pMidR = [fx + Math.cos(a) * sway + tx * (wTop * 0.7), midY, fz + Math.sin(a) * sway + tz * (wTop * 0.7)];
    const pBotTip = [fx + Math.cos(a) * sway * 1.4, botY, fz + Math.sin(a) * sway * 1.4];
    b.pushQuad(0, pMidL, pMidR, pTopR, pTopL, colTop);
    b.pushTri(0, pBotTip, pMidR, pMidL, colBot);

    const pBotL = [fx - Math.cos(a) * wBot, botY + 0.15 * s, fz - Math.sin(a) * wBot];
    const pBotR = [fx + Math.cos(a) * wBot, botY + 0.15 * s, fz + Math.sin(a) * wBot];
    b.pushTri(0, [fx, topY - 0.1 * s, fz], pBotL, pBotR, colBot);
  }
}

/**
 * 7) Bamboo Grove (daenamu / ojuk): multi-culm leaning stalks with node rings + feathered leaf tufts.
 */
export function addBambooGrove(b, {
  x = 0, z = 0, y = 0, count = 9, radius = 1.6, height = 5.6,
  stalkHex = null, nodeHex = null, leafHex = null,
  black = false, seed = 1,
} = {}) {
  const rng = mulberry32(seed);
  const sHex = stalkHex ?? (black ? PALETTE.bambooBlack : PALETTE.bambooStalk);
  const nHex = nodeHex ?? (black ? '#3a3238' : PALETTE.bambooNode);
  const lMid = leafHex ?? PALETTE.bambooLeafMid;
  const lShade = PALETTE.bambooLeafShade;
  const lSun = PALETTE.bambooLeafSun;
  const nCulms = Math.max(3, Math.round(count));

  for (let i = 0; i < nCulms; i++) {
    const a = (i / nCulms) * Math.PI * 2 + (rng() - 0.5) * 0.4;
    const d = radius * (0.22 + 0.78 * Math.sqrt(rng()));
    const bx = x + Math.cos(a) * d;
    const bz = z + Math.sin(a) * d;
    const h = height * (0.76 + rng() * 0.36);
    const lean = (0.25 + rng() * 0.45);
    const la = a + (rng() - 0.5) * 0.9;
    const p0 = [bx, y - 0.08, bz];
    const p1 = [bx + Math.cos(la) * lean * 0.42, y + h * 0.52, bz + Math.sin(la) * lean * 0.42];
    const p2 = [bx + Math.cos(la) * lean, y + h, bz + Math.sin(la) * lean];

    addSmoothTube(b, [
      { pos: p0, r: 0.055, hex: sHex },
      { pos: p1, r: 0.045, hex: nHex },
      { pos: p2, r: 0.030, hex: sHex },
    ], { sides: 4, capTop: false });

    // Feathered foliage tuft near culm top.
    addBlob(b, {
      x: p2[0], y: p2[1] - 0.15, z: p2[2],
      rx: 0.78 + rng() * 0.35, ry: 0.36 + rng() * 0.16, rz: 0.74 + rng() * 0.32,
      shadeHex: lShade, midHex: lMid, sunHex: lSun,
      jit: 0.22, sub: 0, flattenBottom: 0.65, seed: seed + 97 + i * 23,
    });
  }
}

/**
 * 8) Oriented Korean stone/heritage wall supporting all 5 styles:
 *    'hanok', 'kkotdam', 'basalt', 'fortress', 'terrace'.
 */
export function addStoneWall(b, {
  x0 = -5, z0 = 0, x1 = 5, z1 = 0, y = 0,
  height = 1.6, thick = 0.48, style = 'hanok',
  skirtDepth = 0, merlons = undefined,
} = {}) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (!Number.isFinite(len) || len < 0.05) return;
  const ry = Math.atan2(-dz, dx);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const xf = makeTransform(cx, cz, ry);
  const hl = len * 0.5;
  const ht = thick * 0.5;
  const yBot = y - Math.max(0, skirtDepth);

  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex, top = true) => {
    const a0 = xf(lx0, ly0, lz1), a1 = xf(lx1, ly0, lz1), a2 = xf(lx1, ly1, lz1), a3 = xf(lx0, ly1, lz1);
    const b0 = xf(lx1, ly0, lz0), b1 = xf(lx0, ly0, lz0), b2 = xf(lx0, ly1, lz0), b3 = xf(lx1, ly1, lz0);
    b.pushQuad(0, a0, a1, a2, a3, hex);
    b.pushQuad(0, b0, b1, b2, b3, hex);
    b.pushQuad(0, a1, b0, b3, a2, hex);
    b.pushQuad(0, b1, a0, a3, b2, hex);
    if (top) b.pushQuad(0, a3, a2, b3, b2, hex);
  };

  const tapL = (lx0, lx1, bz0, bz1, tz0, tz1, ly0, ly1, hex, top = true) => {
    const a0 = xf(lx0, ly0, bz1), a1 = xf(lx1, ly0, bz1), a2 = xf(lx1, ly1, tz1), a3 = xf(lx0, ly1, tz1);
    const b0 = xf(lx1, ly0, bz0), b1 = xf(lx0, ly0, bz0), b2 = xf(lx0, ly1, tz0), b3 = xf(lx1, ly1, tz0);
    b.pushQuad(0, a0, a1, a2, a3, hex);
    b.pushQuad(0, b0, b1, b2, b3, hex);
    b.pushQuad(0, a1, b0, b3, a2, hex);
    b.pushQuad(0, b1, a0, a3, b2, hex);
    if (top) b.pushQuad(0, a3, a2, b3, b2, hex);
  };

  if (style === 'terrace') {
    const batter = Math.min(0.45, height * 0.22);
    tapL(-hl, hl, -ht - batter, ht + batter, -ht, ht, yBot, y + height - 0.16, '#8f897e', false);
    boxL(-hl - 0.05, hl + 0.05, y + height - 0.16, y + height, -ht - 0.08, ht + 0.08, '#b5afa4', true);
    return;
  }

  if (style === 'basalt') {
    // Volcanic Jeju basalt stepped rubble courses (doldam).
    const courses = 3;
    const ch = (height - 0.12) / courses;
    const tones = ['#383c41', '#44484d', '#3d4146'];
    for (let i = 0; i < courses; i++) {
      const cy0 = i === 0 ? yBot : y + i * ch;
      const cy1 = y + (i + 1) * ch;
      const inset = i * 0.04;
      boxL(-hl, hl, cy0, cy1, -(ht - inset), ht - inset, tones[i % tones.length], i === courses - 1);
    }
    boxL(-hl - 0.04, hl + 0.04, y + height - 0.12, y + height, -ht + 0.02, ht - 0.02, '#2f3237', true);
    return;
  }

  if (style === 'fortress') {
    // Battered granite castle rampart (seongbyeok) + parapet + battlements (yeojang).
    const wallH = height * 0.76;
    const batter = Math.min(0.55, wallH * 0.18);
    tapL(-hl, hl, -ht - batter, ht + batter, -ht, ht, yBot, y + wallH - 0.14, '#8d877d', false);
    boxL(-hl, hl, y + wallH - 0.14, y + wallH, -ht - 0.08, ht + 0.08, '#aca69b', true);
    const paraH = height - wallH;
    const nMerlons = Math.max(2, Math.floor(len / 2.2));
    const showMerlons = merlons ?? (style === 'fortress');
    if (showMerlons) {
      const seg = len / nMerlons;
      for (let i = 0; i < nMerlons; i++) {
        const mx0 = -hl + i * seg + 0.12;
        const mx1 = -hl + (i + 1) * seg - 0.12;
        boxL(mx0, mx1, y + wallH, y + wallH + paraH * 0.84, ht - 0.30, ht + 0.02, '#c8c2b6', false);
        boxL(mx0 - 0.04, mx1 + 0.04, y + wallH + paraH * 0.84, y + height, ht - 0.34, ht + 0.06, '#383e47', true);
      }
    }
    return;
  }

  if (style === 'kkotdam') {
    // Decorative palace/seowon flower wall: granite plinth, ochre + terracotta brick courses, pitched giwa cap.
    const yPlinth = y + height * 0.22;
    const yBody = y + height * 0.82;
    boxL(-hl, hl, yBot, yPlinth, -ht - 0.05, ht + 0.05, '#9d978c', false);
    boxL(-hl, hl, yPlinth, yBody, -ht, ht, '#c9ab78', false);
    // Decorative horizontal brick & dark tile bands.
    const yBand0 = yPlinth + (yBody - yPlinth) * 0.25;
    const yBand1 = yPlinth + (yBody - yPlinth) * 0.42;
    const yBand2 = yPlinth + (yBody - yPlinth) * 0.68;
    const yBand3 = yPlinth + (yBody - yPlinth) * 0.82;
    boxL(-hl, hl, yBand0, yBand1, -ht - 0.025, ht + 0.025, '#8e513e', false);
    boxL(-hl, hl, yBand2, yBand3, -ht - 0.025, ht + 0.025, '#4c5159', false);
    // Pitched giwa cap.
    const capW = ht + 0.18;
    const yPeak = y + height;
    b.pushQuad(0, xf(-hl - 0.06, yBody, capW), xf(hl + 0.06, yBody, capW), xf(hl + 0.06, yPeak, 0), xf(-hl - 0.06, yPeak, 0), PALETTE.giwaDark);
    b.pushQuad(0, xf(hl + 0.06, yBody, -capW), xf(-hl - 0.06, yBody, -capW), xf(-hl - 0.06, yPeak, 0), xf(hl + 0.06, yPeak, 0), PALETTE.giwaMid);
    addStrut(b, xf(-hl - 0.06, yPeak, 0), xf(hl + 0.06, yPeak, 0), 0.07, PALETTE.giwaRidge, 0);
    return;
  }

  // Default 'hanok': stone plinth + warm lime plaster wall + pitched giwa tile coping.
  const yPlinth = y + height * 0.28;
  const yWallTop = y + height * 0.82;
  const capW = ht + 0.18;
  const yPeak = y + height;
  boxL(-hl, hl, yBot, yPlinth, -ht - 0.05, ht + 0.05, '#9d978c', false);
  boxL(-hl, hl, yPlinth, yWallTop, -ht, ht, PALETTE.plaster, false);
  b.pushQuad(0, xf(-hl - 0.06, yWallTop, capW), xf(hl + 0.06, yWallTop, capW), xf(hl + 0.06, yPeak, 0), xf(-hl - 0.06, yPeak, 0), PALETTE.giwaDark);
  b.pushQuad(0, xf(hl + 0.06, yWallTop, -capW), xf(-hl - 0.06, yWallTop, -capW), xf(-hl - 0.06, yPeak, 0), xf(hl + 0.06, yPeak, 0), PALETTE.giwaMid);
  addStrut(b, xf(-hl - 0.06, yPeak, 0), xf(hl + 0.06, yPeak, 0), 0.065, PALETTE.giwaRidge, 0);
}

/**
 * 9) Sculpted Korean Stone Lantern (seokdeung) or bronze/granite park trail lamp.
 */
export function addStoneLantern(b, {
  x = 0, z = 0, y = 0, scale = 1, glow = true, style = 'seokdeung',
} = {}) {
  const s = scale;
  if (style === 'park') {
    // 2.5 m bronze/granite pedestrian heritage park lamp.
    addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 0.28 * s, r0: 0.26 * s, r1: 0.20 * s, sides: 6, hex: '#8e887d' });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.28 * s, y1: y + 1.95 * s, r0: 0.08 * s, r1: 0.065 * s, sides: 6, hex: '#383633', capTop: false });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.95 * s, y1: y + 2.38 * s, r0: 0.16 * s, r1: 0.20 * s, sides: 6, hex: PALETTE.glowWarm, bucket: glow ? BUCKET.GLOW : 0 });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.38 * s, y1: y + 2.62 * s, r0: 0.30 * s, r1: 0, sides: 6, hex: '#2f2d2a', capTop: false });
    return;
  }

  // Authentic octagonal Korean stone lantern (seokdeung, ~2.85 m at scale = 1).
  // 1) Square footing (jidaeseok).
  addBox(b, x - 0.44 * s, x + 0.44 * s, y, y + 0.24 * s, z - 0.44 * s, z + 0.44 * s, '#9c968b', 0);
  // 2) Octagonal lower lotus pedestal (hadaeseok).
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 0.52 * s, r0: 0.38 * s, r1: 0.22 * s, sides: 8, hex: '#ada79c', altHex: '#a39d92' });
  // 3) Slender octagonal shaft (ganjusok).
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.52 * s, y1: y + 1.48 * s, r0: 0.17 * s, r1: 0.15 * s, sides: 8, hex: '#b6b0a5', capTop: false });
  // 4) Flared upper lotus seat (jungdaeseok).
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.48 * s, y1: y + 1.74 * s, r0: 0.20 * s, r1: 0.40 * s, sides: 8, hex: '#b8b2a7', altHex: '#aca69b' });
  // 5) Glowing firebox (hwasaseok) + 4 stone mullions.
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.74 * s, y1: y + 2.26 * s, r0: 0.26 * s, r1: 0.26 * s, sides: 8, hex: PALETTE.glowWarm, bucket: glow ? BUCKET.GLOW : 0, capTop: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const mx = x + Math.cos(a) * 0.29 * s;
    const mz = z + Math.sin(a) * 0.29 * s;
    addPillar(b, mx - 0.045 * s, mx + 0.045 * s, y + 1.74 * s, y + 2.26 * s, mz - 0.045 * s, mz + 0.045 * s, '#aaa499', 0);
  }
  // 6) Upturned 8-sided stone cap (okgaeseok) + lotus bud finial (boju).
  addOctagonPagodaRoof(b, {
    cx: x, cz: z, yBase: y + 2.26 * s,
    corbelH: 0.08 * s, eaveH: 0.08 * s, roofH: 0.24 * s,
    rInner: 0.30 * s, rEave: 0.56 * s, rTop: 0.14 * s, eaveLift: 0.05 * s,
    capTop: true,
  });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.66 * s, y1: y + 2.90 * s, r0: 0.12 * s, r1: 0, sides: 6, hex: '#c0bab0', capTop: false });
}

/**
 * 10) Glossy Korean Lotus Pond (yeonmot / bangji-wondo) with dressed stone rim,
 *     water bucket surface, lotus pads & blossoms, optional pine island, and optional arched bridge.
 */
export function addLotusPond(b, {
  cx = 0, cz = 0, rx = 6.0, rz = 4.5, y = 0,
  shape = 'rect', withIsland = false, islandRadius = 1.6,
  withBridge = false, bridgeAxis = 'x', lotusCount = 14, seed = 1,
} = {}) {
  const rng = mulberry32(seed);
  const waterY = y + 0.04;
  const rimH = 0.26;
  const rimW = 0.42;

  if (shape === 'oval') {
    const segs = 16;
    const wPos = [], wNorm = [], wCol = [], wIdx = [];
    const cDeep = hexToLinear(PALETTE.waterDeep);
    const cEdge = hexToLinear(PALETTE.waterEdge);
    wPos.push(cx, waterY, cz);
    wNorm.push(0, 1, 0);
    wCol.push(cDeep[0], cDeep[1], cDeep[2]);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      wPos.push(cx + Math.cos(a) * rx, waterY, cz + Math.sin(a) * rz);
      wNorm.push(0, 1, 0);
      wCol.push(cEdge[0], cEdge[1], cEdge[2]);
    }
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      wIdx.push(0, 1 + j, 1 + i);
    }
    b.pushIndexedMesh(BUCKET.WATER, wPos, wNorm, wCol, wIdx);

    // Dressed stone coping ring around oval pond.
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = (j / segs) * Math.PI * 2;
      const col = i % 2 === 0 ? '#a8a296' : '#9c968b';
      const in0 = [cx + Math.cos(a0) * rx, y + rimH, cz + Math.sin(a0) * rz];
      const in1 = [cx + Math.cos(a1) * rx, y + rimH, cz + Math.sin(a1) * rz];
      const out0 = [cx + Math.cos(a0) * (rx + rimW), y + rimH, cz + Math.sin(a0) * (rz + rimW)];
      const out1 = [cx + Math.cos(a1) * (rx + rimW), y + rimH, cz + Math.sin(a1) * (rz + rimW)];
      b.pushQuad(0, out1, out0, in0, in1, col);
      b.pushQuad(0, [out1[0], y - 0.15, out1[2]], [out0[0], y - 0.15, out0[2]], out0, out1, '#857f76');
      b.pushQuad(0, [in0[0], y - 0.15, in0[2]], [in1[0], y - 0.15, in1[2]], in1, in0, '#7a756c');
    }
  } else {
    // Rectangular pond (bangji) with 4-quadrant depth-graded water mesh.
    const cDeep = hexToLinear(PALETTE.waterDeep);
    const cMid = hexToLinear(PALETTE.waterMid);
    const cEdge = hexToLinear(PALETTE.waterEdge);
    const wPos = [
      cx, waterY, cz,
      cx - rx, waterY, cz + rz,
      cx, waterY, cz + rz,
      cx + rx, waterY, cz + rz,
      cx + rx, waterY, cz,
      cx + rx, waterY, cz - rz,
      cx, waterY, cz - rz,
      cx - rx, waterY, cz - rz,
      cx - rx, waterY, cz,
    ];
    const wNorm = [];
    for (let i = 0; i < 9; i++) wNorm.push(0, 1, 0);
    const wCol = [
      ...cDeep,
      ...cEdge, ...cMid, ...cEdge, ...cMid, ...cEdge, ...cMid, ...cEdge, ...cMid,
    ];
    const wIdx = [
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5,
      0, 5, 6, 0, 6, 7, 0, 7, 8, 0, 8, 1,
    ];
    b.pushIndexedMesh(BUCKET.WATER, wPos, wNorm, wCol, wIdx);

    // Dressed granite border walls on 4 sides.
    addBox(b, cx - rx - rimW, cx + rx + rimW, y - 0.15, y + rimH, cz + rz, cz + rz + rimW, '#a6a094', 0);
    addBox(b, cx - rx - rimW, cx + rx + rimW, y - 0.15, y + rimH, cz - rz - rimW, cz - rz, '#a6a094', 0);
    addBox(b, cx + rx, cx + rx + rimW, y - 0.15, y + rimH, cz - rz, cz + rz, '#9c968b', 0);
    addBox(b, cx - rx - rimW, cx - rx, y - 0.15, y + rimH, cz - rz, cz + rz, '#9c968b', 0);
  }

  // Optional central stone-revetted round pine island (bangji-wondo).
  const ir = withIsland ? Math.min(islandRadius, Math.min(rx, rz) * 0.45) : 0;
  if (withIsland) {
    addPolyFrustum(b, { cx, cz, y0: y - 0.10, y1: y + 0.48, r0: ir * 1.06, r1: ir, sides: 10, hex: '#8e887d', altHex: '#7d776d' });
    addPolyFrustum(b, { cx, cz, y0: y + 0.48, y1: y + 0.72, r0: ir * 0.94, r1: ir * 0.42, sides: 10, hex: PALETTE.turfMid });
    addKoreanPine(b, { x: cx, z: cz, y: y + 0.62, scale: Math.min(0.85, ir * 0.45), seed: seed + 303, detail: 'low' });
  }

  // Lotus leaf pads + pink/white blossoms scattered on open water.
  const nLotus = Math.max(0, Math.round(lotusCount));
  for (let i = 0; i < nLotus; i++) {
    let lx = 0, lz = 0;
    for (let tries = 0; tries < 8; tries++) {
      const a = rng() * Math.PI * 2;
      const dist = 0.25 + rng() * 0.62;
      lx = Math.cos(a) * rx * dist;
      lz = Math.sin(a) * rz * dist;
      if (!withIsland || Math.hypot(lx, lz) > ir + 0.55) break;
    }
    const padR = 0.22 + rng() * 0.18;
    const py = waterY + 0.025;
    const padHex = i % 2 === 0 ? '#3f6d37' : '#4d7c40';
    // 6-sided flat lotus pad.
    const pc = [cx + lx, py, cz + lz];
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2;
      const a1 = ((k + 1) / 6) * Math.PI * 2;
      b.pushTri(0, pc, [cx + lx + Math.cos(a1) * padR, py, cz + lz + Math.sin(a1) * padR], [cx + lx + Math.cos(a0) * padR, py, cz + lz + Math.sin(a0) * padR], padHex, [0, 1, 0]);
    }
    if (i % 3 === 0) {
      const flowerHex = i % 6 === 0 ? '#f4b3c8' : '#faf2f5';
      addPolyFrustum(b, { cx: cx + lx, cz: cz + lz, y0: py, y1: py + 0.18, r0: 0.09, r1: 0.02, sides: 5, hex: flowerHex, capTop: false });
    }
  }

  if (withBridge) {
    const alongX = bridgeAxis !== 'z';
    const span = (alongX ? rx : rz) * 2 + 1.0;
    addArchedBridge(b, {
      x: cx, z: cz, y,
      span, width: 2.0, archRise: Math.min(1.25, span * 0.14),
      ry: alongX ? 0 : Math.PI / 2,
      style: 'timber',
    });
  }
}

/**
 * 11) Traditional Korean Arched Bridge: granite rainbow arch ('honggyo') or curved 'timber' footbridge.
 */
export function addArchedBridge(b, {
  x = 0, z = 0, y = 0, span = 8.0, width = 2.6, archRise = 1.35,
  ry = 0, style = 'honggyo', segs = 10,
} = {}) {
  const nSegs = Math.max(6, Math.round(segs));
  const hs = span * 0.5;
  const hw = width * 0.5;
  const xf = makeTransform(x, z, ry);

  const deckY = lx => {
    const u = Math.min(1, Math.abs(lx) / hs);
    return y + archRise * (1 - u * u * 0.85) + 0.24;
  };
  const archY = lx => {
    const u = Math.min(1, Math.abs(lx) / (hs * 0.84));
    return y + archRise * Math.sqrt(Math.max(0, 1 - u * u));
  };

  if (style === 'timber') {
    // Cambered timber plank deck + curved dark stringers + piers + crimson railings.
    for (let i = 0; i < nSegs; i++) {
      const lx0 = -hs + (i / nSegs) * span;
      const lx1 = -hs + ((i + 1) / nSegs) * span;
      const y0 = deckY(lx0), y1 = deckY(lx1);
      const plankHex = i % 2 === 0 ? PALETTE.pineMaru : '#875c35';
      // Deck top + underside stringer edge.
      b.pushQuad(0, xf(lx0, y0, hw), xf(lx1, y1, hw), xf(lx1, y1, -hw), xf(lx0, y0, -hw), plankHex);
      b.pushQuad(0, xf(lx0, y0 - 0.18, hw), xf(lx1, y1 - 0.18, hw), xf(lx1, y1, hw), xf(lx0, y0, hw), PALETTE.walnut);
      b.pushQuad(0, xf(lx1, y1 - 0.18, -hw), xf(lx0, y0 - 0.18, -hw), xf(lx0, y0, -hw), xf(lx1, y1, -hw), PALETTE.walnut);

      // Crimson top and mid rails on both sides.
      for (const sz of [-1, 1]) {
        const rz = sz * (hw - 0.08);
        addStrut(b, xf(lx0, y0 + 0.88, rz), xf(lx1, y1 + 0.88, rz), 0.055, PALETTE.crimson, 0);
        addStrut(b, xf(lx0, y0 + 0.48, rz), xf(lx1, y1 + 0.48, rz), 0.040, '#7a4f30', 0);
      }
    }
    // Posts & support piers sunk below water.
    const postCount = Math.max(4, Math.floor(nSegs / 2) + 1);
    for (let i = 0; i < postCount; i++) {
      const lx = -hs + (i / (postCount - 1)) * span;
      const dy = deckY(lx);
      for (const sz of [-1, 1]) {
        const rz = sz * (hw - 0.08);
        addStrut(b, xf(lx, dy, rz), xf(lx, dy + 0.96, rz), 0.065, PALETTE.crimson, 0);
        if (i > 0 && i < postCount - 1) {
          addStrut(b, xf(lx, y - 0.85, rz), xf(lx, dy - 0.12, rz), 0.11, '#584434', 0);
        }
      }
    }
    return;
  }

  // Granite rainbow arch bridge ('honggyo'): voussoir arch barrel + spandrel masonry + curbs + abutments.
  const archHalf = hs * 0.84;
  for (let i = 0; i < nSegs; i++) {
    const lx0 = -archHalf + (i / nSegs) * (archHalf * 2);
    const lx1 = -archHalf + ((i + 1) / nSegs) * (archHalf * 2);
    const ay0 = archY(lx0), ay1 = archY(lx1);
    const dy0 = deckY(lx0), dy1 = deckY(lx1);
    const stoneA = i % 2 === 0 ? '#a8a296' : '#9c968b';
    const spandrelHex = i % 2 === 0 ? '#8c867c' : '#827c72';

    // Underside arch barrel vault.
    b.pushQuad(0, xf(lx0, ay0, -hw), xf(lx1, ay1, -hw), xf(lx1, ay1, hw), xf(lx0, ay0, hw), '#7c776e');
    // Spandrel masonry faces (+Z and -Z).
    b.pushQuad(0, xf(lx0, ay0, hw), xf(lx1, ay1, hw), xf(lx1, dy1, hw), xf(lx0, dy0, hw), spandrelHex);
    b.pushQuad(0, xf(lx1, ay1, -hw), xf(lx0, ay0, -hw), xf(lx0, dy0, -hw), xf(lx1, dy1, -hw), spandrelHex);
    // Cambered flagstone deck.
    b.pushQuad(0, xf(lx0, dy0, hw), xf(lx1, dy1, hw), xf(lx1, dy1, -hw), xf(lx0, dy0, -hw), stoneA);
    // Overhanging granite parapet curbs on both sides.
    for (const sz of [-1, 1]) {
      const zIn = sz * (hw - 0.24);
      const zOut = sz * (hw + 0.06);
      const zMin = Math.min(zIn, zOut), zMax = Math.max(zIn, zOut);
      b.pushQuad(0, xf(lx0, dy0, zMax), xf(lx1, dy1, zMax), xf(lx1, dy1 + 0.36, zMax), xf(lx0, dy0 + 0.36, zMax), '#b8b2a6');
      b.pushQuad(0, xf(lx1, dy1, zMin), xf(lx0, dy0, zMin), xf(lx0, dy0 + 0.36, zMin), xf(lx1, dy1 + 0.36, zMin), '#aea89d');
      b.pushQuad(0, xf(lx0, dy0 + 0.36, zMax), xf(lx1, dy1 + 0.36, zMax), xf(lx1, dy1 + 0.36, zMin), xf(lx0, dy0 + 0.36, zMin), '#c4beb2');
    }
  }

  // Stone abutments at both ends.
  for (const sx of [-1, 1]) {
    const a0 = sx > 0 ? archHalf : -hs - 0.4;
    const a1 = sx > 0 ? hs + 0.4 : -archHalf;
    const ya0 = deckY(archHalf);
    const p0 = xf(a0, y - 0.5, hw), p1 = xf(a1, y - 0.5, hw), p2 = xf(a1, ya0, hw), p3 = xf(a0, ya0, hw);
    const q0 = xf(a1, y - 0.5, -hw), q1 = xf(a0, y - 0.5, -hw), q2 = xf(a0, ya0, -hw), q3 = xf(a1, ya0, -hw);
    b.pushQuad(0, p0, p1, p2, p3, '#888278');
    b.pushQuad(0, q0, q1, q2, q3, '#888278');
    b.pushQuad(0, p3, p2, q3, q2, '#aca69b');
  }
}

/**
 * 12) Traditional Korean Flagstone Walkway (bakseok) with optional stone border curbs,
 *     or spaced stepping stones (didimdol) when stepping = true.
 */
export function addFlagstoneWalkway(b, {
  x0 = 0, z0 = 0, x1 = 0, z1 = 8, width = 2.2, y = 0,
  stepping = false, slabLen = 1.2, border = true, seed = 1,
} = {}) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (!Number.isFinite(len) || len < 0.1) return;
  const rng = mulberry32(seed);
  const ry = Math.atan2(-dz, dx);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const xf = makeTransform(cx, cz, ry);
  const hl = len * 0.5;
  const hw = width * 0.5;
  const tones = ['#b5afa4', '#a9a398', '#beb8ad', '#9e988d'];

  if (stepping) {
    const stepSpacing = Math.max(0.55, slabLen * 0.72);
    const nStones = Math.max(2, Math.floor(len / stepSpacing));
    for (let i = 0; i < nStones; i++) {
      const lx = -hl + ((i + 0.5) / nStones) * len;
      const lz = (rng() - 0.5) * Math.min(0.32, hw * 0.35);
      const sx = 0.24 + rng() * 0.14;
      const sz = Math.min(hw * 0.72, 0.34 + rng() * 0.16);
      const sy = y + 0.055;
      const hex = tones[i % tones.length];
      b.pushQuad(0, xf(lx - sx, sy, lz + sz), xf(lx + sx, sy, lz + sz), xf(lx + sx, sy, lz - sz), xf(lx - sx, sy, lz - sz), hex);
      b.pushQuad(0, xf(lx - sx, y, lz + sz), xf(lx + sx, y, lz + sz), xf(lx + sx, sy, lz + sz), xf(lx - sx, sy, lz + sz), '#8a847a');
      b.pushQuad(0, xf(lx + sx, y, lz - sz), xf(lx - sx, y, lz - sz), xf(lx - sx, sy, lz - sz), xf(lx + sx, sy, lz - sz), '#8a847a');
    }
    return;
  }

  const nSlabs = Math.max(2, Math.round(len / Math.max(0.4, slabLen)));
  const step = len / nSlabs;
  const gap = 0.03;
  for (let i = 0; i < nSlabs; i++) {
    const lx0 = -hl + i * step + gap;
    const lx1 = -hl + (i + 1) * step - gap;
    const sy = y + 0.035 + (rng() - 0.5) * 0.012;
    const hex = tones[Math.floor(rng() * tones.length)];
    b.pushQuad(0, xf(lx0, sy, hw), xf(lx1, sy, hw), xf(lx1, sy, -hw), xf(lx0, sy, -hw), hex);
  }

  if (border) {
    const cw = 0.14;
    const ch = 0.085;
    for (const sz of [-1, 1]) {
      const zIn = sz * hw;
      const zOut = sz * (hw + cw);
      const zMin = Math.min(zIn, zOut), zMax = Math.max(zIn, zOut);
      b.pushQuad(0, xf(-hl, y + ch, zMax), xf(hl, y + ch, zMax), xf(hl, y + ch, zMin), xf(-hl, y + ch, zMin), '#938d82');
      b.pushQuad(0, xf(-hl, y, zMax), xf(hl, y, zMax), xf(hl, y + ch, zMax), xf(-hl, y + ch, zMax), '#837d73');
      b.pushQuad(0, xf(hl, y, zMin), xf(-hl, y, zMin), xf(-hl, y + ch, zMin), xf(hl, y + ch, zMin), '#837d73');
    }
  }
}

/**
 * 13) 6- or 8-sided Traditional Korean Park Pavilion (jeongja) with granite podium,
 *     entry steps, pine maru deck, crimson pillars, wooden railings, dancheong frieze,
 *     curved giwa roof, and hanging warm lantern.
 */
export function addJeongjaPavilion(b, {
  x = 0, z = 0, y = 0, radius = 3.0, sides = 6, ry = 0,
  podiumH = 0.65, colH = 2.6, roofH = 2.1, openBay = 0,
  glow = true, skirtDepth = 0,
} = {}) {
  const nSides = sides === 8 ? 8 : 6;
  const off = ry + Math.PI / nSides;
  const pt = (i, r, py) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [x + Math.cos(a) * r, py, z + Math.sin(a) * r];
  };

  // 1) Granite podium + optional terrain skirt.
  const yBot = y - Math.max(0, skirtDepth);
  const yDeck = y + podiumH;
  addPolyFrustum(b, { cx: x, cz: z, y0: yBot, y1: yDeck - 0.14, r0: radius * 1.04, r1: radius * 1.00, sides: nSides, hex: '#9e988d', altHex: '#928c81', angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yDeck - 0.14, y1: yDeck, r0: radius * 1.04, r1: radius * 1.04, sides: nSides, hex: '#bdb7ab', angleOff: off });
  // Pine maru wood floor deck.
  addPolyFrustum(b, { cx: x, cz: z, y0: yDeck, y1: yDeck + 0.08, r0: radius * 0.92, r1: radius * 0.92, sides: nSides, hex: PALETTE.pineMaru, angleOff: off });

  // 2) Entry steps on openBay.
  const openIdx = ((openBay % nSides) + nSides) % nSides;
  const aMid = off + ((openIdx + 0.5) / nSides) * Math.PI * 2;
  const stepCos = Math.cos(aMid), stepSin = Math.sin(aMid);
  const stepTanX = -stepSin, stepTanZ = stepCos;
  const stepW = radius * 0.36;
  const apothem = radius * Math.cos(Math.PI / nSides);
  for (let s = 0; s < 3; s++) {
    const f = s / 3;
    const r0 = apothem * 0.96 + f * 0.72;
    const r1 = apothem * 0.96 + (f + 1 / 3) * 0.72;
    const sy = y + podiumH * (1 - f);
    const p00 = [x + stepCos * r0 - stepTanX * stepW, sy, z + stepSin * r0 - stepTanZ * stepW];
    const p10 = [x + stepCos * r0 + stepTanX * stepW, sy, z + stepSin * r0 + stepTanZ * stepW];
    const p11 = [x + stepCos * r1 + stepTanX * stepW, sy, z + stepSin * r1 + stepTanZ * stepW];
    const p01 = [x + stepCos * r1 - stepTanX * stepW, sy, z + stepSin * r1 - stepTanZ * stepW];
    b.pushQuad(0, p11, p01, p00, p10, '#c0bab0');
    b.pushQuad(0, [p11[0], y, p11[2]], [p01[0], y, p01[2]], p01, p11, '#9a9489');
  }

  // 3) Crimson columns on chuseok bases + wooden railings on closed bays.
  const colR = radius * 0.84;
  const yColTop = yDeck + colH;
  for (let i = 0; i < nSides; i++) {
    const cp = pt(i, colR, yDeck);
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.04, y1: yDeck + 0.22, r0: 0.20, r1: 0.16, sides: 6, hex: '#b6b0a4', capTop: false });
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.22, y1: yColTop, r0: 0.13, r1: 0.115, sides: 6, hex: PALETTE.crimson, capTop: false });

    if (i !== openIdx) {
      const j = (i + 1) % nSides;
      const pA = pt(i, colR, yDeck + 0.08);
      const pB = pt(j, colR, yDeck + 0.08);
      addStrut(b, [pA[0], yDeck + 0.74, pA[2]], [pB[0], yDeck + 0.74, pB[2]], 0.055, '#7a4d30', 0);
      addStrut(b, [pA[0], yDeck + 0.36, pA[2]], [pB[0], yDeck + 0.36, pB[2]], 0.045, '#6d4429', 0);
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const bx = pA[0] + (pB[0] - pA[0]) * t;
        const bz = pA[2] + (pB[2] - pA[2]) * t;
        addStrut(b, [bx, yDeck + 0.08, bz], [bx, yDeck + 0.74, bz], 0.032, '#764e32', 0);
      }
    }
  }

  // 4) 3-band dancheong eaves frieze.
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop - 0.18, y1: yColTop + 0.02, r0: colR * 1.04, r1: colR * 1.04, sides: nSides, hex: PALETTE.crimson, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop + 0.02, y1: yColTop + 0.22, r0: colR * 1.10, r1: colR * 1.10, sides: nSides, hex: PALETTE.celadon, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop + 0.22, y1: yColTop + 0.36, r0: colR * 1.15, r1: colR * 1.15, sides: nSides, hex: PALETTE.ochre, capTop: false, angleOff: off });

  // 5) Hanging warm traditional lantern under ceiling.
  if (glow) {
    addStrut(b, [x, yColTop + 0.20, z], [x, yColTop - 0.45, z], 0.03, '#3b281c', 0);
    addPolyFrustum(b, { cx: x, cz: z, y0: yColTop - 0.90, y1: yColTop - 0.45, r0: 0.26, r1: 0.22, sides: 6, hex: '#fce3a0', bucket: BUCKET.GLOW });
    addPolyFrustum(b, { cx: x, cz: z, y0: yColTop - 0.45, y1: yColTop - 0.36, r0: 0.28, r1: 0.16, sides: 6, hex: '#462f20', capTop: false });
  }

  // 6) Curved hexagonal/octagonal giwa roof + jeolbyeongtong finial.
  const eaveY = yColTop + 0.30;
  addOctagonalRoof(b, {
    cx: x, cz: z,
    eaveR: radius * 1.32,
    eaveY,
    apexY: eaveY + roofH,
    sides: nSides,
    rings: 2,
    angleOff: off,
    addGlow: glow,
  });
}

/**
 * 14) Sculpted Korean Memorial Stele (biseok: gwibu tortoise pedestal + inscribed bisin tablet + isu dragon capstone),
 *     with optional protective bigak gable pavilion (withPavilion = true).
 */
export function addMemorialStele(b, {
  x = 0, z = 0, y = 0, ry = 0, scale = 1, withPavilion = false, glow = true,
} = {}) {
  const s = scale;
  const xf = makeTransform(x, z, ry);
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex, bk = 0) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(bk, p00, p10, p11, p01, hex);
    b.pushQuad(bk, q00, q10, q11, q01, hex);
    b.pushQuad(bk, p10, q00, q01, p11, hex);
    b.pushQuad(bk, q10, p00, p01, q11, hex);
    b.pushQuad(bk, p01, p11, q01, q11, hex);
  };

  const baseY = withPavilion ? y + 0.42 * s : y;

  // Stepped granite footing + sculpted tortoise pedestal (gwibu).
  boxL(-0.78 * s, 0.78 * s, baseY, baseY + 0.22 * s, -0.62 * s, 0.62 * s, '#9c968b');
  boxL(-0.56 * s, 0.56 * s, baseY + 0.22 * s, baseY + 0.64 * s, -0.44 * s, 0.44 * s, '#b4aea2');
  // Tortoise head protrusion on +Z front.
  boxL(-0.18 * s, 0.18 * s, baseY + 0.26 * s, baseY + 0.54 * s, 0.44 * s, 0.68 * s, '#aea89d');
  // Socket seat + dark slate tablet (bisin).
  boxL(-0.42 * s, 0.42 * s, baseY + 0.64 * s, baseY + 0.78 * s, -0.24 * s, 0.24 * s, '#a6a094');
  boxL(-0.34 * s, 0.34 * s, baseY + 0.78 * s, baseY + 2.28 * s, -0.11 * s, 0.11 * s, '#47494e');
  // Overhanging stepped dragon capstone (isu).
  boxL(-0.48 * s, 0.48 * s, baseY + 2.28 * s, baseY + 2.52 * s, -0.22 * s, 0.22 * s, '#b2aca0');
  boxL(-0.36 * s, 0.36 * s, baseY + 2.52 * s, baseY + 2.74 * s, -0.16 * s, 0.16 * s, '#a59f94');

  if (withPavilion) {
    // 1x1-bay protective bigak pavilion with granite podium, 4 crimson pillars, half-height hongsal grille, and matbae roof.
    const hw = 1.65 * s;
    const colTop = y + 3.05 * s;
    boxL(-hw - 0.18 * s, hw + 0.18 * s, y, baseY, -hw - 0.18 * s, hw + 0.18 * s, '#a8a296');
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * (hw - 0.16 * s);
        const pz = sz * (hw - 0.16 * s);
        boxL(px - 0.11 * s, px + 0.11 * s, baseY, colTop, pz - 0.11 * s, pz + 0.11 * s, PALETTE.crimson);
      }
    }
    // Lower wall & red hongsal lattice bars on 3 sides + open front lintel.
    boxL(-hw + 0.08 * s, hw - 0.08 * s, baseY, baseY + 0.85 * s, -hw + 0.08 * s, -hw + 0.24 * s, PALETTE.plaster);
    for (let i = -2; i <= 2; i++) {
      const lx = i * 0.45 * s;
      boxL(lx - 0.03 * s, lx + 0.03 * s, baseY + 0.85 * s, colTop - 0.22 * s, -hw + 0.14 * s, -hw + 0.20 * s, PALETTE.crimson);
      boxL(-hw + 0.14 * s, -hw + 0.20 * s, baseY + 0.20 * s, colTop - 0.22 * s, lx - 0.03 * s, lx + 0.03 * s, PALETTE.crimson);
      boxL(hw - 0.20 * s, hw - 0.14 * s, baseY + 0.20 * s, colTop - 0.22 * s, lx - 0.03 * s, lx + 0.03 * s, PALETTE.crimson);
    }
    // Dancheong top tie-beam.
    boxL(-hw, hw, colTop - 0.24 * s, colTop, -hw, hw, PALETTE.celadon);

    addMatbaeRoof(b, {
      cx: x, cz: z,
      ridgeHalf: (hw + 0.55 * s),
      slopeHalf: (hw + 0.65 * s),
      eaveH: colTop - 0.05 * s,
      ridgeH: colTop + 1.15 * s,
      topH: colTop + 1.48 * s,
      axis: 'x',
      rSegs: 2,
      sSegs: 2,
      addGlow: glow,
      addJapsang: false,
      ry,
    });
  }
}

/**
 * 15) Heritage Park Resting Bench ('timber' cedar slats + bronze legs, or 'granite' carved stone bench).
 */
export function addParkBench(b, {
  x = 0, z = 0, y = 0, ry = 0, length = 1.8, style = 'timber',
} = {}) {
  const hl = length * 0.5;
  const xf = makeTransform(x, z, ry);
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(0, p00, p10, p11, p01, hex);
    b.pushQuad(0, q00, q10, q11, q01, hex);
    b.pushQuad(0, p10, q00, q01, p11, hex);
    b.pushQuad(0, q10, p00, p01, q11, hex);
    b.pushQuad(0, p01, p11, q01, q11, hex);
  };

  if (style === 'granite') {
    // 2 carved stone supports + beveled granite seat slab.
    for (const sx of [-1, 1]) {
      const lx = sx * (hl * 0.66);
      boxL(lx - 0.14, lx + 0.14, y, y + 0.38, -0.22, 0.22, '#948e84');
    }
    boxL(-hl, hl, y + 0.38, y + 0.48, -0.28, 0.28, '#bcb6aa');
    return;
  }

  // Cedar-slat 'timber' park bench with 3 dark-bronze leg frames + angled backrest slats.
  const legXs = [-hl * 0.78, 0, hl * 0.78];
  for (const lx of legXs) {
    boxL(lx - 0.04, lx + 0.04, y, y + 0.44, -0.24, 0.24, '#33312e');
    addStrut(b, xf(lx, y + 0.44, -0.22), xf(lx, y + 0.86, -0.32), 0.032, '#33312e', 0);
  }
  // 3 seat slats.
  const seatZs = [-0.15, 0.0, 0.15];
  for (let i = 0; i < seatZs.length; i++) {
    const sz = seatZs[i];
    boxL(-hl, hl, y + 0.44, y + 0.49, sz - 0.055, sz + 0.055, i % 2 === 0 ? PALETTE.cedarLight : PALETTE.cedarDark);
  }
  // 2 backrest slats.
  boxL(-hl, hl, y + 0.60, y + 0.70, -0.30, -0.24, PALETTE.cedarDark);
  boxL(-hl, hl, y + 0.74, y + 0.84, -0.34, -0.28, PALETTE.cedarLight);
}

/**
 * 16) Traditional Korean Heritage Entrance Gate supporting all 3 styles:
 *     'iljumun', 'sammun' (3-bay soseul-sammun), 'fortress-gate' (arched hongyemun bastion + munru pavilion).
 */
export function addParkGate(b, {
  x = 0, z = 0, y = 0, ry = 0, width = 5.4, height = 5.2,
  style = 'iljumun', glow = true,
} = {}) {
  const xf = makeTransform(x, z, ry);
  const hw = width * 0.5;
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex, bk = 0) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(bk, p00, p10, p11, p01, hex);
    b.pushQuad(bk, q00, q10, q11, q01, hex);
    b.pushQuad(bk, p10, q00, q01, p11, hex);
    b.pushQuad(bk, q10, p00, p01, q11, hex);
    b.pushQuad(bk, p01, p11, q01, q11, hex);
  };

  if (style === 'sammun') {
    // 3-bay soseul-sammun with raised central roof bay, 4 crimson pillars, timber doors, and 3 matbae roofs.
    const bayW = width / 3;
    const colXs = [-hw, -hw + bayW, hw - bayW, hw];
    const sideTop = y + height * 0.54;
    const midTop = y + height * 0.68;

    boxL(-hw - 0.35, hw + 0.35, y, y + 0.22, -0.75, 0.75, '#a8a296');
    for (let i = 0; i < 4; i++) {
      const colTop = (i === 1 || i === 2) ? midTop : sideTop;
      const cx = colXs[i];
      boxL(cx - 0.14, cx + 0.14, y + 0.22, colTop, -0.14, 0.14, PALETTE.crimson);
    }
    // Side bay wooden doors + upper crimson lintels.
    boxL(-hw + 0.12, -hw + bayW - 0.12, y + 0.22, sideTop - 0.32, -0.06, 0.06, '#6d4429');
    boxL(hw - bayW + 0.12, hw - 0.12, y + 0.22, sideTop - 0.32, -0.06, 0.06, '#6d4429');
    boxL(-hw, hw, sideTop - 0.32, sideTop, -0.16, 0.16, PALETTE.celadon);
    boxL(-hw + bayW, hw - bayW, midTop - 0.32, midTop, -0.18, 0.18, PALETTE.crimson);

    // Side wing roofs.
    for (const sx of [-1, 1]) {
      const wCenter = xf(sx * bayW, 0, 0);
      addMatbaeRoof(b, {
        cx: wCenter[0], cz: wCenter[2],
        ridgeHalf: bayW * 0.60, slopeHalf: 1.25,
        eaveH: sideTop - 0.06, ridgeH: sideTop + height * 0.22, topH: sideTop + height * 0.28,
        axis: 'x', rSegs: 2, sSegs: 2, addGlow: glow, addJapsang: false, ry,
      });
    }
    // Raised central bay roof.
    addMatbaeRoof(b, {
      cx: x, cz: z,
      ridgeHalf: bayW * 0.70, slopeHalf: 1.48,
      eaveH: midTop - 0.06, ridgeH: y + height - 0.24, topH: y + height,
      axis: 'x', rSegs: 2, sSegs: 2, addGlow: glow, addJapsang: false, ry,
    });
    return;
  }

  if (style === 'fortress-gate') {
    // Battered stone bastion (yukchuk) + vaulted hongyemun archway + merlons + 3-bay munru paljak pavilion.
    const bastionH = height * 0.48;
    const bastionD = 2.1;
    const archW = Math.min(width * 0.36, 2.4);
    const archH = bastionH * 0.72;
    const sideW = (width - archW) * 0.5;

    // Left and right stone piers flanking the arched passage.
    boxL(-hw, -archW * 0.5, y, y + bastionH, -bastionD, bastionD, '#8e887d');
    boxL(archW * 0.5, hw, y, y + bastionH, -bastionD, bastionD, '#8e887d');
    // Spandrel stone deck above arch crown.
    boxL(-archW * 0.5, archW * 0.5, y + archH, y + bastionH, -bastionD, bastionD, '#9a9488');
    // Vaulted arch soffit bevels.
    const archSegs = 6;
    for (let i = 0; i < archSegs; i++) {
      const a0 = (i / archSegs) * Math.PI;
      const a1 = ((i + 1) / archSegs) * Math.PI;
      const ax0 = Math.cos(a0) * (archW * 0.5);
      const ax1 = Math.cos(a1) * (archW * 0.5);
      const ay0 = y + archH * 0.55 + Math.sin(a0) * (archH * 0.45);
      const ay1 = y + archH * 0.55 + Math.sin(a1) * (archH * 0.45);
      b.pushQuad(0, xf(ax1, ay1, -bastionD), xf(ax0, ay0, -bastionD), xf(ax0, ay0, bastionD), xf(ax1, ay1, bastionD), '#746f66');
    }
    // Stone coping + front merlons.
    boxL(-hw - 0.12, hw + 0.12, y + bastionH - 0.16, y + bastionH, -bastionD - 0.12, bastionD + 0.12, '#b8b2a6');
    for (const sx of [-1, 1]) {
      const mx = sx * (archW * 0.5 + sideW * 0.5);
      boxL(mx - sideW * 0.40, mx + sideW * 0.40, y + bastionH, y + bastionH + 0.55, bastionD - 0.25, bastionD + 0.08, '#c4beb2');
    }

    // Upper munru 3-bay timber gatehouse pavilion.
    const yPav0 = y + bastionH;
    const yPavColTop = y + height * 0.72;
    const pavW = hw * 0.82;
    const pavD = bastionD * 0.64;
    for (const sx of [-1, -0.34, 0.34, 1]) {
      for (const sz of [-1, 1]) {
        boxL(sx * pavW - 0.11, sx * pavW + 0.11, yPav0, yPavColTop, sz * pavD - 0.11, sz * pavD + 0.11, PALETTE.crimson);
      }
    }
    boxL(-pavW - 0.10, pavW + 0.10, yPavColTop - 0.26, yPavColTop, -pavD - 0.10, pavD + 0.10, PALETTE.celadon);

    addPaljakRoof(b, {
      cx: x, cz: z,
      eaveX: pavW + 1.15, eaveZ: pavD + 1.05, ridgeX: pavW * 0.65,
      eaveH: yPavColTop - 0.06, ridgeH: y + height - 0.30, topH: y + height,
      xSegs: 4, zSegs: 2, addGlow: glow, ry,
    });
    return;
  }

  // Default 'iljumun' (One-Pillar Temple Gate): 2 crimson pillars + side brace posts + bracket lintel + signboard + curved paljak roof.
  const colTop = y + height * 0.62;
  const colX = hw * 0.64;
  for (const sx of [-1, 1]) {
    const px = sx * colX;
    // Granite pedestal + main pillar.
    boxL(px - 0.30, px + 0.30, y, y + 0.48, -0.30, 0.30, '#ada79b');
    boxL(px - 0.18, px + 0.18, y + 0.48, colTop, -0.18, 0.18, PALETTE.crimson);
    // Flanking auxiliary brace posts (hwalju).
    for (const sz of [-1, 1]) {
      boxL(px - 0.10, px + 0.10, y, colTop - 0.40, sz * 0.62 - 0.10, sz * 0.62 + 0.10, '#7d281f');
    }
  }
  // Dancheong lintel + bracket frieze + hanging signboard.
  boxL(-colX - 0.45, colX + 0.45, colTop - 0.56, colTop - 0.28, -0.22, 0.22, PALETTE.crimson);
  boxL(-colX - 0.55, colX + 0.55, colTop - 0.28, colTop, -0.32, 0.32, PALETTE.celadon);
  boxL(-0.85, 0.85, colTop - 0.92, colTop - 0.34, 0.24, 0.34, '#23201d');
  b.pushQuad(glow ? BUCKET.GLOW : 0, xf(-0.75, colTop - 0.84, 0.35), xf(0.75, colTop - 0.84, 0.35), xf(0.75, colTop - 0.42, 0.35), xf(-0.75, colTop - 0.42, 0.35), '#f7e0a0');

  addPaljakRoof(b, {
    cx: x, cz: z,
    eaveX: hw + 0.65, eaveZ: 1.85, ridgeX: hw * 0.68,
    eaveH: colTop - 0.04, ridgeH: y + height - 0.28, topH: y + height,
    xSegs: 4, zSegs: 2, addGlow: glow, ry,
  });
}

// ============================================================================
// 4. DEM & Coordinate Helpers
// ============================================================================

const _cachedOriginByPath = new Map();
export function getManifestOrigin(rootDir = REPO_ROOT) {
  const manifestPath = path.resolve(rootDir, 'public/chunks/manifest.json');
  const st = fs.statSync(manifestPath);
  const cached = _cachedOriginByPath.get(manifestPath);
  if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
    return cached.origin;
  }
  const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const origin = raw.origin;
  if (!origin || !Number.isFinite(origin.lat) || !Number.isFinite(origin.lon) || !Number.isFinite(origin.kx) || !Number.isFinite(origin.kz)) {
    throw new Error(`Invalid origin in ${manifestPath}`);
  }
  _cachedOriginByPath.set(manifestPath, { origin, mtimeMs: st.mtimeMs, size: st.size });
  return origin;
}

export function latLonToXZ(lat, lon, rootDir = REPO_ROOT) {
  const O = getManifestOrigin(rootDir);
  return [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
}

export function xzToLatLon(x, z, rootDir = REPO_ROOT) {
  const O = getManifestOrigin(rootDir);
  return [O.lat - z / O.kz, O.lon + x / O.kx];
}

export function sampleDemPoints(pointsXZ, cacheDir = '/tmp/terrarium_heritage') {
  if (!Array.isArray(pointsXZ)) {
    throw new Error('sampleDemPoints: pointsXZ must be an array of [x, z] coordinate pairs');
  }
  if (pointsXZ.length === 0) return [];
  const validated = [];
  for (let i = 0; i < pointsXZ.length; i++) {
    const pt = pointsXZ[i];
    if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
      throw new Error(`sampleDemPoints: pointsXZ[${i}] must be a [x, z] pair of finite numbers`);
    }
    validated.push([pt[0], pt[1]]);
  }
  const sampleDemPath = path.join(REPO_ROOT, 'scripts/palaces/sample-dem.mjs');
  const stdout = execFileSync(process.execPath, [sampleDemPath], {
    cwd: REPO_ROOT,
    input: JSON.stringify(validated),
    env: { ...process.env, TERRARIUM_CACHE: cacheDir || '/tmp/terrarium_heritage' },
    timeout: 30000,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(stdout);
  if (!Array.isArray(parsed) || parsed.length !== validated.length) {
    throw new Error(`sampleDemPoints: expected ${validated.length} values, got ${Array.isArray(parsed) ? parsed.length : typeof parsed}`);
  }
  return parsed;
}
