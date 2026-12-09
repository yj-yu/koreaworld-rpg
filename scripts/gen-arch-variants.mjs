#!/usr/bin/env node
/**
 * scripts/gen-arch-variants.mjs
 *
 * Generates diversified architectural GLB variants (<id>_v1.glb, <id>_v2.glb)
 * for all 20 active building archetypes in public/data/building-archetypes.json,
 * with modular attachable facade details (`detail` node) + varied roof silhouettes,
 * strictly within the ARCH-2/ARCH-3 contract (<= 300 tris, 0 extra Draw Calls).
 *
 * Also enriches public/data/building-archetypes.json with `variants: 2` and expanded
 * Seoul-authentic `facadePaletteSrgb` palettes (preserving index [0] for style-hlod.mjs).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARCH_DIR = path.join(ROOT, 'public/models/arch');
const CAT_PATH = path.join(ROOT, 'public/data/building-archetypes.json');

// Linear RGB colors for normalized body / roof / attachable details
const C = {
  wall: [0.92, 0.91, 0.89],
  plinth: [0.46, 0.45, 0.44],
  trim: [0.95, 0.94, 0.92],
  trimDark: [0.24, 0.27, 0.31],
  trimWarm: [0.68, 0.58, 0.46],
  awningA: [0.22, 0.34, 0.48],
  awningB: [0.58, 0.24, 0.20],
  awningC: [0.20, 0.42, 0.30],
  balc: [0.80, 0.80, 0.78],
  roofGreen: [0.34, 0.46, 0.38],
  roofGrey: [0.52, 0.53, 0.54],
  parapet: [0.82, 0.81, 0.78],
  pent: [0.86, 0.85, 0.82],
  tankBlue: [0.16, 0.34, 0.62],
  tankSteel: [0.66, 0.69, 0.72],
  acUnit: [0.60, 0.62, 0.64],
  tileSlate: [0.22, 0.25, 0.30],
  tileRed: [0.48, 0.20, 0.14],
  tileBrown: [0.36, 0.24, 0.18],
  metalRoof: [0.36, 0.44, 0.52],
  solar: [0.10, 0.16, 0.28],
  signPanel: [0.92, 0.84, 0.42],
  signFrame: [0.20, 0.22, 0.25],
};

class MeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.uv = [];
    this.col = [];
    this.idx = [];
  }
  get triCount() { return this.idx.length / 3; }
  quad(p0, p1, p2, p3, nx, ny, nz, col, uv0 = [0.06, 0.06]) {
    const base = this.pos.length / 3;
    const pts = [p0, p1, p2, p3];
    for (const p of pts) {
      this.pos.push(p[0], p[1], p[2]);
      this.norm.push(nx, ny, nz);
      this.uv.push(uv0[0], uv0[1]);
      this.col.push(col[0], col[1], col[2]);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  tri(p0, p1, p2, col) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    const base = this.pos.length / 3;
    for (const p of [p0, p1, p2]) {
      this.pos.push(p[0], p[1], p[2]);
      this.norm.push(nx, ny, nz);
      this.uv.push(0.06, 0.06);
      this.col.push(col[0], col[1], col[2]);
    }
    this.idx.push(base, base + 1, base + 2);
  }
  box(x0, y0, z0, x1, y1, z1, col, topCol = null, skipBottom = true) {
    const tc = topCol || col;
    // +Z front
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, col);
    // -Z back
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, col);
    // +X right
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, col);
    // -X left
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, col);
    // +Y top
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, tc);
    if (!skipBottom) {
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 0, -1, 0, col.map(v => v * 0.72));
    }
  }
  // Gable roof (ridge along X axis, height h)
  gable(x0, z0, x1, z1, y0, h, roofCol, gableCol) {
    const zm = (z0 + z1) * 0.5, y1 = y0 + h;
    // Sloped faces
    const dz = (z1 - z0) * 0.5;
    const len = Math.hypot(dz, h) || 1;
    const ny = dz / len, nz = h / len;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, zm], [x0, y1, zm], 0, ny, nz, roofCol);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, zm], [x1, y1, zm], 0, ny, -nz, roofCol);
    // Gable ends
    this.tri([x1, y0, z1], [x1, y0, z0], [x1, y1, zm], gableCol);
    this.tri([x0, y0, z0], [x0, y0, z1], [x0, y1, zm], gableCol);
  }
  // Mansard / hipped frustum roof
  hipped(x0, z0, x1, z1, y0, h, insetX, insetZ, col, topCol) {
    const y1 = y0 + h;
    const ix0 = x0 + insetX, ix1 = x1 - insetX, iz0 = z0 + insetZ, iz1 = z1 - insetZ;
    const q = (a, b, c, d) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      this.quad(a, b, c, d, nx / l, ny / l, nz / l, col);
    };
    q([x0, y0, z1], [x1, y0, z1], [ix1, y1, iz1], [ix0, y1, iz1]);
    q([x1, y0, z0], [x0, y0, z0], [ix0, y1, iz0], [ix1, y1, iz0]);
    q([x1, y0, z1], [x1, y0, z0], [ix1, y1, iz0], [ix1, y1, iz1]);
    q([x0, y0, z0], [x0, y0, z1], [ix0, y1, iz1], [ix0, y1, iz0]);
    this.quad([ix0, y1, iz1], [ix1, y1, iz1], [ix1, y1, iz0], [ix0, y1, iz0], 0, 1, 0, topCol || col);
  }
  // Flat roof slab + 4 parapet rim walls (thickness t, height ph)
  parapetRoof(ph = 0.75, t = 0.045, slabCol = C.roofGreen, rimCol = C.parapet) {
    this.quad([-0.5, 0.02, 0.5], [0.5, 0.02, 0.5], [0.5, 0.02, -0.5], [-0.5, 0.02, -0.5], 0, 1, 0, slabCol);
    this.box(-0.5, 0, 0.5 - t, 0.5, ph, 0.5, rimCol);
    this.box(-0.5, 0, -0.5, 0.5, ph, -0.5 + t, rimCol);
    this.box(-0.5, 0, -0.5 + t, -0.5 + t, ph, 0.5 - t, rimCol);
    this.box(0.5 - t, 0, -0.5 + t, 0.5, ph, 0.5 - t, rimCol);
  }
  maxY() {
    let m = 0;
    for (let i = 1; i < this.pos.length; i += 3) if (this.pos[i] > m) m = this.pos[i];
    return +m.toFixed(2);
  }
}

// Pack 2 or 3 meshes (body, roof, optional detail) into a compliant glTF 2.0 binary GLB
function packGlb(id, variant, bodyM, roofM, detailM, roofType) {
  const parts = [
    { name: 'body', m: bodyM, node: { name: 'body', mesh: 0, extras: { archetype: id, variant } } },
    { name: 'roof', m: roofM, node: { name: 'roof', mesh: 1, translation: [0, 1, 0], extras: { scaleY: false, roofH: roofM.maxY(), roofType } } },
  ];
  if (detailM && detailM.idx.length > 0) {
    parts.push({ name: 'detail', m: detailM, node: { name: 'detail', mesh: 2, extras: { archetype: id, variant, attachable: true } } });
  }
  const totalTris = parts.reduce((s, p) => s + p.m.triCount, 0);
  if (totalTris > 300) throw new Error(`Archetype ${id}_v${variant} exceeded 300 tris (${totalTris})`);

  const chunks = [];
  const bufferViews = [];
  const accessors = [];
  const meshes = [];
  let offset = 0;

  const pushBuf = (typed, target) => {
    const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (bytes.length % 4)) % 4;
    const bvIdx = bufferViews.length;
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
    chunks.push(bytes);
    if (pad) chunks.push(Buffer.alloc(pad));
    offset += bytes.length + pad;
    return bvIdx;
  };

  const bounds3 = arr => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < arr.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (arr[i + k] < mn[k]) mn[k] = arr[i + k];
        if (arr[i + k] > mx[k]) mx[k] = arr[i + k];
      }
    }
    return { min: mn, max: mx };
  };

  for (const part of parts) {
    const { m, name } = part;
    const fPos = new Float32Array(m.pos);
    const fNorm = new Float32Array(m.norm);
    const fUv = new Float32Array(m.uv);
    const fCol = new Float32Array(m.col);
    const uIdx = new Uint16Array(m.idx);
    const vc = fPos.length / 3;
    const b = bounds3(fPos);

    const aPos = accessors.length;
    accessors.push({ bufferView: pushBuf(fPos, 34962), componentType: 5126, count: vc, type: 'VEC3', min: b.min, max: b.max });
    const aNorm = accessors.length;
    accessors.push({ bufferView: pushBuf(fNorm, 34962), componentType: 5126, count: vc, type: 'VEC3' });
    const aUv = accessors.length;
    accessors.push({ bufferView: pushBuf(fUv, 34962), componentType: 5126, count: vc, type: 'VEC2' });
    const aCol = accessors.length;
    accessors.push({ bufferView: pushBuf(fCol, 34962), componentType: 5126, count: vc, type: 'VEC3' });
    const aIdx = accessors.length;
    accessors.push({ bufferView: pushBuf(uIdx, 34963), componentType: 5123, count: uIdx.length, type: 'SCALAR' });

    meshes.push({
      name,
      primitives: [{ attributes: { POSITION: aPos, NORMAL: aNorm, TEXCOORD_0: aUv, COLOR_0: aCol }, indices: aIdx, material: 0 }],
    });
  }

  const binBuf = Buffer.concat(chunks);
  const gltf = {
    asset: { generator: 'seoulworld-arch-variants-v1', version: '2.0' },
    scene: 0,
    scenes: [{ name: 'Scene', nodes: parts.map((_, i) => i) }],
    nodes: parts.map(p => p.node),
    materials: [{ doubleSided: true, name: 'arch_vc', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.85 } }],
    meshes,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binBuf.length }],
  };
  let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jHdr = Buffer.alloc(8);
  jHdr.writeUInt32LE(jsonBuf.length, 0);
  jHdr.writeUInt32LE(0x4e4f534a, 4); // JSON

  const bHdr = Buffer.alloc(8);
  bHdr.writeUInt32LE(binBuf.length, 0);
  bHdr.writeUInt32LE(0x004e4942, 4); // BIN

  return { glb: Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]), tris: totalTris };
}

// Attachable facade detail helpers (normalized body coordinates: x,z in [-0.5, 0.5], y in [0, 1])
function addBodyShell(b) {
  b.box(-0.5, 0, -0.5, 0.5, 1, 0.5, C.wall);
}
function addCornice(d, y = 0.96, h = 0.04, out = 0.02, col = C.trim) {
  d.box(-0.5 - out, y, -0.5 - out, 0.5 + out, y + h, 0.5 + out, col, col, false);
}
function addBand(d, y, h = 0.035, out = 0.014, col = C.trimDark) {
  d.box(-0.5 - out, y, -0.5 - out, 0.5 + out, y + h, 0.5 + out, col, col, false);
}
function addAwning(d, y = 0.22, h = 0.045, w = 0.56, out = 0.03, side = 1, col = C.awningA) {
  const hw = w * 0.5;
  if (side > 0) d.box(-hw, y, 0.5, hw, y + h, 0.5 + out, col, col, false);
  else d.box(-hw, y, -0.5 - out, hw, y + h, -0.5, col, col, false);
}
function addCornerFins(d, y0 = 0.08, y1 = 0.98, w = 0.06, out = 0.014, col = C.trimDark) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx < 0 ? -0.5 - out : 0.5 - w, x1 = sx < 0 ? -0.5 + w : 0.5 + out;
    const z0 = sz < 0 ? -0.5 - out : 0.5 - w, z1 = sz < 0 ? -0.5 + w : 0.5 + out;
    d.box(x0, y0, z0, x1, y1, z1, col);
  }
}
function addBalconyLedges(d, levels, out = 0.022, col = C.balc) {
  for (const y of levels) {
    d.box(-0.36, y, 0.5, 0.36, y + 0.045, 0.5 + out, col, col, false);
    d.box(-0.36, y, -0.5 - out, 0.36, y + 0.045, -0.5, col, col, false);
  }
}

function buildVariant(arch, variant) {
  const { id, kind } = arch;
  const body = new MeshBuilder();
  const roof = new MeshBuilder();
  const detail = new MeshBuilder();
  addBodyShell(body);
  let roofType = 'flat-parapet';

  if (kind === 2) {
    // Low-rise residential / multi-family villas (IDs 1,2,4,5,6,7,8,9)
    if (variant === 1) {
      roofType = 'penthouse-villa';
      roof.parapetRoof(0.85, 0.05, id % 2 ? C.roofGreen : C.roofGrey, C.parapet);
      // Corner stairwell penthouse (옥탑방) + rooftop AC condenser
      const px = (id % 2 ? 1 : -1) * 0.18, pz = (id % 3 === 0 ? -0.14 : 0.14);
      roof.box(px - 0.18, 0.02, pz - 0.18, px + 0.18, 2.35, pz + 0.18, C.pent, C.roofGrey);
      roof.box(-px - 0.08, 0.02, -pz - 0.06, -px + 0.08, 0.85, -pz + 0.06, C.acUnit);
      addCornice(detail, 0.955, 0.045, 0.02, C.trim);
      addBand(detail, 0.25, 0.03, 0.012, C.trimWarm);
      addAwning(detail, 0.23, 0.045, 0.48, 0.032, 1, id % 3 === 0 ? C.awningB : id % 3 === 1 ? C.awningA : C.awningC);
    } else {
      // [ARCH-QA] 폭 8m 미만 협소 다세대(ID 6)는 경사 지붕 대신 평지붕 + 물탱크 — 6m 폭 위 박공,맨사드는 뾰족 지붕 단독주택처럼 보임
      const narrow = arch.stats?.w?.p50 < 8;
      roofType = narrow ? 'flat-tank-villa' : id % 2 ? 'mansard-villa' : 'gable-villa';
      const tileCol = id % 3 === 0 ? C.tileRed : id % 3 === 1 ? C.tileSlate : C.tileBrown;
      if (narrow) {
        roof.parapetRoof(0.9, 0.05, C.roofGrey, C.parapet);
        roof.box(-0.3, 0.02, -0.25, 0.05, 1.3, 0.1, id % 4 === 1 ? C.tankBlue : C.tankSteel);
      } else if (id % 2) {
        roof.hipped(-0.5, -0.5, 0.5, 0.5, 0, 1.85, 0.15, 0.15, tileCol, C.roofGrey);
        // Rooftop water tank tucked behind mansard ridge
        roof.box(-0.14, 1.85, -0.14, 0.14, 2.75, 0.14, id % 4 === 1 ? C.tankBlue : C.tankSteel);
      } else {
        roof.gable(-0.5, -0.5, 0.5, 0.5, 0, 2.1, tileCol, C.parapet);
      }
      addBalconyLedges(detail, [0.42, 0.68], 0.022, C.balc);
      addCornerFins(detail, 0.05, 0.96, 0.05, 0.012, C.trimWarm);
    }
  } else if (kind === 3) {
    // Commercial / mixed-use (IDs 3,10,11,12,13)
    if (variant === 1) {
      roofType = 'commercial-crown';
      roof.parapetRoof(1.15, 0.055, C.roofGrey, C.trimDark);
      // Rooftop HVAC chiller deck
      roof.box(-0.22, 0.02, -0.18, 0.22, 1.65, 0.18, C.acUnit, C.roofGrey);
      // [ARCH-QA6] 몸체 상단 6% 진한 코니스 제거: 높이에 비례해 최상층 창 띠(셰이더 층고 기준)를 덮었다(종로 10_v1 8.5m → 0.5m).
      // 진한 파라펫(위 parapetRoof, 미터 단위로 벽 위에만 놓임)이 같은 캡 역할을 한다. 층 띠 돌출 1.5% → 0.4%.
      addBand(detail, 0.56, 0.035, 0.004, C.trimDark);
      addAwning(detail, 0.24, 0.05, 0.78, 0.032, 1, id % 2 ? C.awningA : C.awningB);
      addAwning(detail, 0.24, 0.05, 0.78, 0.032, -1, id % 2 ? C.awningA : C.awningB);
    } else {
      roofType = 'commercial-sign';
      roof.parapetRoof(0.95, 0.05, C.roofGrey, C.parapet);
      // Rooftop architectural signboard frame + support posts
      roof.box(-0.34, 0.75, -0.04, 0.34, 2.65, 0.04, C.signPanel, C.signFrame);
      roof.box(-0.36, 2.65, -0.055, 0.36, 2.9, 0.055, C.signFrame);
      roof.box(-0.24, 0.02, -0.03, -0.18, 0.75, 0.03, C.signFrame);
      roof.box(0.18, 0.02, -0.03, 0.24, 0.75, 0.03, C.signFrame);
      // [ARCH-QA6] 모서리 핀 + 하단 띠가 정면 ㄷ자 회색 프레임으로 벽 밖 1.5~1.8%(13m 폭 약 0.2m, ID 12 27m 폭 0.4m 이상) 돌출해
      // 모서리 밖으로 튀어나와 보였다(관악 3_v2). 돌출 0.4%, 핀 폭 6.5% → 4%로 벽면에 붙은 얇은 테두리로 줄인다.
      addCornerFins(detail, 0.22, 0.98, 0.04, 0.004, C.trimDark);
      addBand(detail, 0.22, 0.04, 0.004, C.trimDark);
    }
  } else if (kind === 1) {
    // Apartments (IDs 14,15,16)
    if (variant === 1) {
      roofType = 'apt-twin-core';
      roof.parapetRoof(1.1, 0.04, C.roofGrey, C.parapet);
      // Twin elevator cores + classic Korean APT pediment ornament
      roof.box(-0.32, 0.02, -0.16, -0.12, 2.8, 0.16, C.pent, C.roofGrey);
      roof.box(0.12, 0.02, -0.16, 0.32, 2.8, 0.16, C.pent, C.roofGrey);
      roof.gable(-0.18, -0.48, 0.18, 0.48, 1.1, 1.5, C.tileSlate, C.parapet);
      addBalconyLedges(detail, [0.22, 0.40, 0.58, 0.76], 0.02, C.balc);
      addCornice(detail, 0.96, 0.04, 0.018, C.trim);
    } else {
      roofType = 'apt-sky-crown';
      roof.parapetRoof(1.35, 0.045, C.roofGrey, C.trimDark);
      roof.box(-0.28, 0.02, -0.22, 0.28, 2.35, 0.22, C.pent, C.trimDark);
      addBand(detail, 0.35, 0.025, 0.012, C.trimDark);
      addBand(detail, 0.72, 0.025, 0.012, C.trimDark);
      addCornerFins(detail, 0.04, 0.98, 0.055, 0.014, C.trim);
    }
  } else if (kind === 4) {
    // School (ID 17)
    if (variant === 1) {
      roofType = 'school-pediment';
      roof.parapetRoof(0.95, 0.045, C.roofGreen, C.parapet);
      roof.gable(-0.22, -0.45, 0.22, 0.45, 0.95, 1.75, C.tileRed, C.trim);
      addAwning(detail, 0.24, 0.05, 0.36, 0.035, 1, C.trim);
      addBand(detail, 0.52, 0.03, 0.014, C.trim);
      addCornice(detail, 0.95, 0.05, 0.02, C.trim);
    } else {
      roofType = 'school-solar';
      roof.parapetRoof(0.85, 0.045, C.roofGrey, C.parapet);
      // Rooftop solar panel racks
      for (const rz of [-0.22, 0.16]) {
        roof.box(-0.34, 0.25, rz - 0.1, 0.34, 0.85, rz + 0.1, C.solar, C.solar);
      }
      addCornerFins(detail, 0.06, 0.96, 0.06, 0.014, C.trimWarm);
      addCornice(detail, 0.95, 0.05, 0.018, C.trim);
    }
  } else if (kind === 7) {
    // Public / Civic (ID 18)
    if (variant === 1) {
      roofType = 'civic-crown';
      roof.parapetRoof(1.2, 0.05, C.roofGrey, C.trim);
      roof.box(-0.24, 0.02, -0.2, 0.24, 2.0, 0.2, C.pent, C.roofGrey);
      addAwning(detail, 0.24, 0.055, 0.44, 0.035, 1, C.trimDark);
      addCornice(detail, 0.94, 0.06, 0.022, C.trim);
    } else {
      roofType = 'civic-zinc';
      roof.hipped(-0.5, -0.5, 0.5, 0.5, 0, 1.9, 0.18, 0.18, C.metalRoof, C.roofGrey);
      addCornerFins(detail, 0.04, 0.97, 0.065, 0.015, C.trimDark);
      addBand(detail, 0.48, 0.03, 0.014, C.trim);
    }
  } else if (kind === 6) {
    // Industrial / Warehouse (ID 19)
    if (variant === 1) {
      roofType = 'industrial-sawtooth';
      roof.gable(-0.5, -0.5, 0.5, 0.0, 0, 1.85, C.metalRoof, C.parapet);
      roof.gable(-0.5, 0.0, 0.5, 0.5, 0, 1.85, C.metalRoof, C.parapet);
      addAwning(detail, 0.34, 0.045, 0.64, 0.035, 1, C.trimDark);
      addCornerFins(detail, 0.02, 0.98, 0.055, 0.014, C.trimDark);
    } else {
      roofType = 'industrial-monitor';
      roof.gable(-0.5, -0.5, 0.5, 0.5, 0, 1.65, C.metalRoof, C.parapet);
      roof.box(-0.36, 1.45, -0.12, 0.36, 2.35, 0.12, C.acUnit, C.metalRoof);
      addBand(detail, 0.72, 0.035, 0.014, C.trimDark);
    }
  } else {
    // Religious / Special (ID 20)
    if (variant === 1) {
      roofType = 'chapel-spire';
      roof.gable(-0.5, -0.5, 0.5, 0.5, 0, 2.4, C.tileSlate, C.parapet);
      roof.box(-0.08, 2.1, -0.08, 0.08, 4.2, 0.08, C.trim, C.trim);
      addAwning(detail, 0.25, 0.05, 0.36, 0.035, 1, C.trimWarm);
    } else {
      roofType = 'sanctuary-modern';
      roof.parapetRoof(1.25, 0.05, C.roofGrey, C.trimWarm);
      roof.box(-0.18, 0.02, -0.18, 0.18, 2.4, 0.18, C.trim, C.tileSlate);
      addCornerFins(detail, 0.04, 0.98, 0.06, 0.016, C.trimWarm);
      addCornice(detail, 0.94, 0.06, 0.02, C.trim);
    }
  }

  // [ARCH-QA] 저층 주거 지붕 높이 상한 = 중앙 높이 × 0.43 (단층 ID 7: 3.5m 위 2.35~2.75m 지붕 → 1.5m, 추정)
  const cap = kind === 2 && arch.stats?.h?.p50 ? 0.43 * arch.stats.h.p50 : Infinity, top = roof.maxY();
  if (top > cap) {
    const k = cap / top;
    for (let i = 0; i < roof.pos.length; i += 3) {
      roof.pos[i + 1] *= k; // 법선은 역스케일(경사면 기울기 보존)
      const nx = roof.norm[i], ny = roof.norm[i + 1] / k, nz = roof.norm[i + 2], l = Math.hypot(nx, ny, nz);
      roof.norm[i] = nx / l; roof.norm[i + 1] = ny / l; roof.norm[i + 2] = nz / l;
    }
  }
  return packGlb(id, variant, body, roof, detail, roofType);
}

// Expanded Seoul-authentic facade swatches per kind (appended after existing [0..3], keeping [0] intact for style-hlod.mjs)
const EXTRA_SWATCHES = {
  1: ['#e5e2da', '#d8dce2', '#e8dfd2', '#cfd4d8'],
  2: ['#c9a98e', '#b3765c', '#d8cbb8', '#a05d47'],
  3: ['#cfd5dc', '#dfd5c3', '#aebbc8', '#c6b49e'],
  4: ['#c99e85', '#d6cfc2', '#b8876d', '#c2b9a9'],
  5: ['#d9d2c4', '#ba866f', '#c9c2b6', '#a87d68'],
  6: ['#b8c2cc', '#c6c1b6', '#9eaab6', '#b5b2a8'],
  7: ['#d6d0c4', '#bcc4cc', '#cfc9be', '#b2bac4'],
};

const catalog = JSON.parse(fs.readFileSync(CAT_PATH, 'utf8'));
let generated = 0, maxTris = 0, totalBytes = 0;

for (const arch of catalog.archetypes) {
  // Existing variants can extend beyond the box audited for residual models.
  if (arch.status === 'proposed' || arch.modelSpec?.facade?.maxFootprintOverhang === 0) continue;
  for (const v of [1, 2]) {
    const { glb, tris } = buildVariant(arch, v);
    const outPath = path.join(ARCH_DIR, `${arch.id}_v${v}.glb`);
    fs.writeFileSync(outPath, glb);
    generated++;
    if (tris > maxTris) maxTris = tris;
    totalBytes += glb.length;
  }
  arch.variants = Math.max(2, arch.variants | 0); // [ARCH-2c-merge] gen_arch_models.py의 _v3+ 변형 수를 줄이지 않음
  const pal = arch.style?.facadePaletteSrgb;
  if (Array.isArray(pal) && pal.length <= 4) {
    const extras = EXTRA_SWATCHES[arch.kind] || EXTRA_SWATCHES[2];
    for (const hex of extras) if (!pal.includes(hex)) pal.push(hex);
  }
}

fs.writeFileSync(CAT_PATH, JSON.stringify(catalog, null, 2) + '\n');
console.log(`[gen-arch-variants] generated=${generated} GLBs, maxTris=${maxTris}/300, totalKB=${(totalBytes / 1024).toFixed(1)}, updated building-archetypes.json`);
