// Procedural GLB + CC-BY-SA-4.0 manifest + declarative catalog generator for Round 5 Wave H1a:
// Korean Joseon and Ancient Royal Tombs (3 shared GLBs -> 18 regional heritage sites).
//
// Shared GLB Archetypes (strictly 2 draw calls panel+glow, 0 textures, < 100 KB quantized,
// deep hillside terrain skirts minY = -7.5 m, 0 floating shells, 0 roof protrusions, 0 Z-fighting):
// 1. shared-kr-royal-tomb-neung.glb   (7 Joseon royal tomb sites)
// 2. shared-kr-royal-tomb-emperor.glb (5 imperial / grand ringed royal mausoleum sites)
// 3. shared-kr-ancient-royal-tomb.glb (6 Three Kingdoms / Gaya / Goryeo royal tumulus sites)
//
// Zero runtime JS overhead: offline build-time generator using heritage-park-kit.mjs
// + KHR_mesh_quantization lean packing.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { templeName } from '../public/journey/bell-core.js';
import { withoutOwn } from './lib/own-models.mjs';
import {
  BUCKET,
  PALETTE,
  mulberry32,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
  addPillar,
  addTaperedBox,
  addStrut,
  addPolyFrustum,
  addBlob,
  addTumulusMound,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_joseon_royal_tombs');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

// Exact Seoul 25-gu bounding box (strictly excludes Seoul 25-gu while allowing
// Namyangju Hongyureung and Sareung strictly east of 127.184; paired with bakedChunks check).
function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

const TOMB_PAL = Object.freeze({
  turfShade: '#395227',
  turfMid: '#526f37',
  turfSun: '#6e8c48',
  lawnPlinth: '#5a723d',
  lawnEmperor: '#566d3b',
  lawnAncient: '#5f7642',
  graniteBright: '#c6c0b4',
  graniteLight: '#b4aea2',
  graniteMid: '#9a9488',
  graniteDark: '#7c776d',
  graniteSkirt: '#6a655d',
  graniteMoss: '#848874',
  slateTablet: '#3e4249',
  ochreRelief: '#c49848',
  plasterWarm: '#e3dbcc',
  plasterShade: '#cec5b6',
  crimson: '#963025',
  crimsonBright: '#ab3528',
  crimsonDark: '#7a251c',
  hanokPine: '#8b5d35',
  hanokDark: '#4f3725',
  maruLight: '#a67648',
  cedarLight: '#9f6b3d',
  cedarDark: '#744b28',
  celadon: '#2f6d5a',
  ochre: '#c99b49',
  giwaDark: '#2e343d',
  giwaMid: '#3c434f',
  giwaRidge: '#21262e',
  giwaFascia: '#d2ccc1',
  bronzeDark: '#383430',
  gravelLight: '#c5bcb0',
  gravelMid: '#b0a698',
  soilDark: '#4f4336',
  glowWarm: '#fce29c',
  glowSoft: '#f6d68c',
  taegukBlue: '#2f578b',
  taegukRed: '#b6342a',
});

// ============================================================================
// 1. Lean Quantization Packer & Shared Watertight 3D Architectural Primitives
// ============================================================================

async function packLeanGlb(outPath) {
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  const doc = await io.read(outPath);
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const posAcc = prim.getAttribute('POSITION');
      const normAcc = prim.getAttribute('NORMAL');
      const colAcc = prim.getAttribute('COLOR_0');
      const idxAcc = prim.getIndices();
      const pos = posAcc.getArray();
      const norm = normAcc.getArray();
      const col = colAcc.getArray();
      const idx = idxAcc.getArray();
      const vMap = new Map();
      const newPos = [];
      const newNorm = [];
      const newCol = [];
      const newIdx = [];
      for (let i = 0; i < idx.length; i++) {
        const vi = idx[i] * 3;
        const px = pos[vi];
        const py = pos[vi + 1];
        const pz = pos[vi + 2];
        const nx = Math.max(-127, Math.min(127, Math.round(norm[vi] * 127)));
        const ny = Math.max(-127, Math.min(127, Math.round(norm[vi + 1] * 127)));
        const nz = Math.max(-127, Math.min(127, Math.round(norm[vi + 2] * 127)));
        const cr = Math.round(Math.min(1, Math.max(0, col[vi])) * 255);
        const cg = Math.round(Math.min(1, Math.max(0, col[vi + 1])) * 255);
        const cb = Math.round(Math.min(1, Math.max(0, col[vi + 2])) * 255);
        const key = `${px.toFixed(4)},${py.toFixed(4)},${pz.toFixed(4)}|${nx},${ny},${nz}|${cr},${cg},${cb}`;
        let ni = vMap.get(key);
        if (ni === undefined) {
          ni = newPos.length / 3;
          vMap.set(key, ni);
          newPos.push(px, py, pz);
          newNorm.push(nx, ny, nz);
          newCol.push(cr, cg, cb);
        }
        newIdx.push(ni);
      }
      posAcc.setArray(new Float32Array(newPos));
      normAcc.setArray(new Int8Array(newNorm)).setNormalized(true);
      colAcc.setArray(new Uint8Array(newCol)).setNormalized(true);
      const IndexArr = newPos.length / 3 > 65535 ? Uint32Array : Uint16Array;
      idxAcc.setArray(new IndexArr(newIdx));
    }
  }
  await io.write(outPath, doc);
  return fs.statSync(outPath).size;
}

function makeXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

/**
 * Watertight oriented 3D solid box with exact outward CCW winding.
 */
function addBoxRot(b, cx, cz, ry, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = 0, opts = {}) {
  const xa = Math.min(lx0, lx1);
  const xb = Math.max(lx0, lx1);
  const ya = Math.min(y0, y1);
  const yb = Math.max(y0, y1);
  const za = Math.min(lz0, lz1);
  const zb = Math.max(lz0, lz1);
  const xf = makeXf(cx, cz, ry);
  b.pushQuad(bucket, xf(xa, ya, zb), xf(xb, ya, zb), xf(xb, yb, zb), xf(xa, yb, zb), hex);
  b.pushQuad(bucket, xf(xb, ya, za), xf(xa, ya, za), xf(xa, yb, za), xf(xb, yb, za), hex);
  b.pushQuad(bucket, xf(xb, ya, zb), xf(xb, ya, za), xf(xb, yb, za), xf(xb, yb, zb), hex);
  b.pushQuad(bucket, xf(xa, ya, za), xf(xa, ya, zb), xf(xa, yb, zb), xf(xa, yb, za), hex);
  if (opts.top !== false) {
    b.pushQuad(bucket, xf(xa, yb, zb), xf(xb, yb, zb), xf(xb, yb, za), xf(xa, yb, za), hex);
  }
  if (opts.bottom) {
    b.pushQuad(bucket, xf(xa, ya, za), xf(xb, ya, za), xf(xb, ya, zb), xf(xa, ya, zb), hex);
  }
}

function evalTriSurfaceY(tris, wx, wz, mode) {
  let best = null;
  for (const [p0, p1, p2] of tris) {
    const x0 = p0[0], z0 = p0[2], x1 = p1[0], z1 = p1[2], x2 = p2[0], z2 = p2[2];
    const det = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
    if (Math.abs(det) < 1e-10) continue;
    const l0 = ((z1 - z2) * (wx - x2) + (x2 - x1) * (wz - z2)) / det;
    const l1 = ((z2 - z0) * (wx - x2) + (x0 - x2) * (wz - z2)) / det;
    const l2 = 1 - l0 - l1;
    if (l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4) {
      const y = l0 * p0[1] + l1 * p1[1] + l2 * p2[1];
      if (best === null || (mode === 'max' ? y > best : y < best)) best = y;
    }
  }
  return best;
}

function minRoofTopOverRect(roof, x0, x1, z0, z1) {
  let minY = Infinity;
  for (let ix = 0; ix <= 8; ix++) {
    const wx = x0 + ((x1 - x0) * ix) / 8;
    for (let iz = 0; iz <= 4; iz++) {
      const wz = z0 + ((z1 - z0) * iz) / 4;
      const y = roof.meshTopY(wx, wz);
      if (y < minY) minY = y;
    }
  }
  return minY;
}

function maxRoofBotOverRect(roof, x0, x1, z0, z1) {
  let maxY = -Infinity;
  for (let ix = 0; ix <= 8; ix++) {
    const wx = x0 + ((x1 - x0) * ix) / 8;
    for (let iz = 0; iz <= 4; iz++) {
      const wz = z0 + ((z1 - z0) * iz) / 4;
      const y = roof.meshBotY(wx, wz);
      if (y > maxY) maxY = y;
    }
  }
  return maxY;
}

/**
 * Watertight Closed Solid Korean Paljak (hip-and-gable) Giwa Roof with exact
 * triangulated-chord meshTopY / meshBotY sampling.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.38, ridgeLift = 0.20,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = TOMB_PAL.giwaDark,
  tileHexB = TOMB_PAL.giwaMid,
  soffitHex = TOMB_PAL.hanokDark,
  fasciaHex = TOMB_PAL.giwaFascia,
  gableHex = TOMB_PAL.plasterWarm,
} = {}) {
  const safeEaveX = Math.max(0.2, eaveX);
  const safeEaveZ = Math.max(0.2, eaveZ);
  const safeRidgeX = Math.max(0.2, Math.min(ridgeX, safeEaveX - 0.15));

  const roofTopY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / safeEaveZ);
    const ux = Math.min(1, Math.abs(lx) / safeEaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / safeRidgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.42);
    return eh + (rh - eh) * slope;
  };
  const roofBotY = (lx, lzAbs) => roofTopY(lx, lzAbs) - roofThick;
  const wp = (lx, y, lz) => [cx + lx, y, cz + lz];

  const topTris = [];
  const botTris = [];
  const recordQuad = (arr, p0, p1, p2, p3) => {
    arr.push([p0, p1, p2], [p0, p2, p3]);
  };
  const meshTopY = (wx, wz) => evalTriSurfaceY(topTris, wx, wz, 'min') ?? roofTopY(wx - cx, Math.abs(wz - cz));
  const meshBotY = (wx, wz) => evalTriSurfaceY(botTris, wx, wz, 'max') ?? roofBotY(wx - cx, Math.abs(wz - cz));

  const halfSpan = t => (t < gableSplit
    ? safeRidgeX
    : safeRidgeX + ((t - gableSplit) / (1 - gableSplit)) * (safeEaveX - safeRidgeX));

  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * safeEaveZ;
    const z1 = t1 * safeEaveZ;
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofTopY(x00, z0), y10 = roofTopY(x10, z0);
      const y01 = roofTopY(x01, z1), y11 = roofTopY(x11, z1);
      const b00 = y00 - roofThick, b10 = y10 - roofThick;
      const b01 = y01 - roofThick, b11 = y11 - roofThick;
      const tileHex = (ix + iz) % 2 === 0 ? tileHexA : tileHexB;

      const ft0 = wp(x01, y01, z1), ft1 = wp(x11, y11, z1), ft2 = wp(x10, y10, z0), ft3 = wp(x00, y00, z0);
      const fb0 = wp(x00, b00, z0), fb1 = wp(x10, b10, z0), fb2 = wp(x11, b11, z1), fb3 = wp(x01, b01, z1);
      b.pushQuad(BUCKET.MATTE, ft0, ft1, ft2, ft3, tileHex);
      b.pushQuad(BUCKET.MATTE, fb0, fb1, fb2, fb3, soffitHex);
      recordQuad(topTris, ft0, ft1, ft2, ft3);
      recordQuad(botTris, fb0, fb1, fb2, fb3);

      const bt0 = wp(x11, y11, -z1), bt1 = wp(x01, y01, -z1), bt2 = wp(x00, y00, -z0), bt3 = wp(x10, y10, -z0);
      const bb0 = wp(x10, b10, -z0), bb1 = wp(x00, b00, -z0), bb2 = wp(x01, b01, -z1), bb3 = wp(x11, b11, -z1);
      b.pushQuad(BUCKET.MATTE, bt0, bt1, bt2, bt3, tileHex);
      b.pushQuad(BUCKET.MATTE, bb0, bb1, bb2, bb3, soffitHex);
      recordQuad(topTris, bt0, bt1, bt2, bt3);
      recordQuad(botTris, bb0, bb1, bb2, bb3);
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
      const y0 = roofTopY(x0, sideZ0);
      const y1 = roofTopY(x1, safeEaveZ);
      const b0 = y0 - roofThick;
      const b1 = y1 - roofThick;
      const tileHex = j % 2 === 0 ? tileHexA : tileHexB;
      if (sx > 0) {
        const st0 = wp(x1, y1, z11), st1 = wp(x1, y1, z01), st2 = wp(x0, y0, z00), st3 = wp(x0, y0, z10);
        const sb0 = wp(x0, b0, z10), sb1 = wp(x0, b0, z00), sb2 = wp(x1, b1, z01), sb3 = wp(x1, b1, z11);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      } else {
        const st0 = wp(x1, y1, z01), st1 = wp(x1, y1, z11), st2 = wp(x0, y0, z10), st3 = wp(x0, y0, z00);
        const sb0 = wp(x0, b0, z00), sb1 = wp(x0, b0, z10), sb2 = wp(x1, b1, z11), sb3 = wp(x1, b1, z01);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      }
    }

    const gx = sx * safeRidgeX;
    const yPeak = roofTopY(gx, 0);
    const yPeakBot = yPeak - roofThick;
    const yShTop = roofTopY(gx, sideZ0);
    const yShBot = yShTop - roofThick;
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), tileHexA);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), tileHexA);
    }
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.11, TOMB_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.11, TOMB_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.13, TOMB_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.13, TOMB_PAL.giwaRidge, BUCKET.MATTE);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -safeEaveX + (ix / xSegs) * (safeEaveX * 2);
    const lx1 = -safeEaveX + ((ix + 1) / xSegs) * (safeEaveX * 2);
    const y0 = roofTopY(lx0, safeEaveZ), y1 = roofTopY(lx1, safeEaveZ);
    b.pushQuad(BUCKET.MATTE, wp(lx0, y0 - roofThick, safeEaveZ), wp(lx1, y1 - roofThick, safeEaveZ), wp(lx1, y1, safeEaveZ), wp(lx0, y0, safeEaveZ), fasciaHex);
    b.pushQuad(BUCKET.MATTE, wp(lx1, y1 - roofThick, -safeEaveZ), wp(lx0, y0 - roofThick, -safeEaveZ), wp(lx0, y0, -safeEaveZ), wp(lx1, y1, -safeEaveZ), fasciaHex);
  }
  const yePos = roofTopY(safeEaveX, safeEaveZ);
  b.pushQuad(BUCKET.MATTE, wp(safeEaveX, yePos - roofThick, safeEaveZ), wp(safeEaveX, yePos - roofThick, -safeEaveZ), wp(safeEaveX, yePos, -safeEaveZ), wp(safeEaveX, yePos, safeEaveZ), fasciaHex);
  b.pushQuad(BUCKET.MATTE, wp(-safeEaveX, yePos - roofThick, -safeEaveZ), wp(-safeEaveX, yePos - roofThick, safeEaveZ), wp(-safeEaveX, yePos, safeEaveZ), wp(-safeEaveX, yePos, -safeEaveZ), fasciaHex);

  for (let i = 0; i < 2; i++) {
    const lx0 = -safeRidgeX + (i / 2) * (safeRidgeX * 2);
    const lx1 = -safeRidgeX + ((i + 1) / 2) * (safeRidgeX * 2);
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.16, TOMB_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.34);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.12);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.16, cx + lx + 0.16, base - 0.08, chimiTop, cz - 0.14, cz + 0.14, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Watertight Closed Solid Gable Roof (matbae-jibung) along X or Z ridge axis.
 * Returns { meshTopY, meshBotY } functions matching addClosedPaljakRoof interface.
 */
function addClosedMatbaeRoof(b, {
  x0, x1, z0, z1,
  eaveY, ridgeY, finialTopY = null,
  axis = 'x',
  roofThick = 0.34,
  closeBack = true,
  tileHexA = TOMB_PAL.giwaDark,
  tileHexB = TOMB_PAL.giwaMid,
  soffitHex = TOMB_PAL.hanokDark,
  fasciaHex = TOMB_PAL.giwaFascia,
} = {}) {
  if (axis === 'z') {
    const cx = (x0 + x1) * 0.5;
    const halfW = (x1 - x0) * 0.5;
    const meshTopY = (wx) => ridgeY - (ridgeY - eaveY) * Math.min(1, Math.abs(wx - cx) / halfW);
    const meshBotY = (wx) => meshTopY(wx) - roofThick;
    const emitSlope = (xa, xb, hex) => {
      const ta = meshTopY(xa), tb = meshTopY(xb);
      const ba = ta - roofThick, bb = tb - roofThick;
      b.pushQuad(BUCKET.MATTE, [xa, ta, z1], [xb, tb, z1], [xb, tb, z0], [xa, ta, z0], hex);
      b.pushQuad(BUCKET.MATTE, [xa, ba, z0], [xb, bb, z0], [xb, bb, z1], [xa, ba, z1], soffitHex);
      b.pushQuad(BUCKET.MATTE, [xa, ba, z1], [xb, bb, z1], [xb, tb, z1], [xa, ta, z1], fasciaHex);
      if (closeBack) {
        b.pushQuad(BUCKET.MATTE, [xb, bb, z0], [xa, ba, z0], [xa, ta, z0], [xb, tb, z0], fasciaHex);
      }
    };
    emitSlope(x0, cx, tileHexA);
    emitSlope(cx, x1, tileHexB);
    b.pushQuad(BUCKET.MATTE, [x0, eaveY - roofThick, z0], [x0, eaveY - roofThick, z1], [x0, eaveY, z1], [x0, eaveY, z0], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x1, eaveY - roofThick, z1], [x1, eaveY - roofThick, z0], [x1, eaveY, z0], [x1, eaveY, z1], fasciaHex);
    addBox(b, cx - 0.13, cx + 0.13, ridgeY - 0.08, ridgeY + 0.10, z0 + 0.04, z1 - 0.04, TOMB_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
    if (finialTopY && finialTopY > ridgeY + 0.12) {
      const ends = closeBack ? [z0 + 0.24, z1 - 0.24] : [z1 - 0.24];
      for (const fz of ends) {
        addBox(b, cx - 0.15, cx + 0.15, ridgeY - 0.08, finialTopY, fz - 0.15, fz + 0.15, tileHexA, BUCKET.MATTE);
      }
    }
    return { meshTopY, meshBotY };
  }

  const cz = (z0 + z1) * 0.5;
  const halfD = (z1 - z0) * 0.5;
  const meshTopY = (_wx, wz) => ridgeY - (ridgeY - eaveY) * Math.min(1, Math.abs(wz - cz) / halfD);
  const meshBotY = (wx, wz) => meshTopY(wx, wz) - roofThick;
  const emitSlope = (za, zb, hex) => {
    const ta = meshTopY(0, za), tb = meshTopY(0, zb);
    const ba = ta - roofThick, bb = tb - roofThick;
    b.pushQuad(BUCKET.MATTE, [x0, tb, zb], [x1, tb, zb], [x1, ta, za], [x0, ta, za], hex);
    b.pushQuad(BUCKET.MATTE, [x0, ba, za], [x1, ba, za], [x1, bb, zb], [x0, bb, zb], soffitHex);
    b.pushQuad(BUCKET.MATTE, [x1, bb, zb], [x1, ba, za], [x1, ta, za], [x1, tb, zb], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x0, ba, za], [x0, bb, zb], [x0, tb, zb], [x0, ta, za], fasciaHex);
  };
  emitSlope(z0, cz, tileHexA);
  emitSlope(cz, z1, tileHexB);
  b.pushQuad(BUCKET.MATTE, [x0, eaveY - roofThick, z1], [x1, eaveY - roofThick, z1], [x1, eaveY, z1], [x0, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY - roofThick, z0], [x0, eaveY - roofThick, z0], [x0, eaveY, z0], [x1, eaveY, z0], fasciaHex);
  addBox(b, x0 + 0.04, x1 - 0.04, ridgeY - 0.08, ridgeY + 0.10, cz - 0.14, cz + 0.14, TOMB_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
  if (finialTopY && finialTopY > ridgeY + 0.12) {
    for (const fx of [x0 + 0.24, x1 - 0.24]) {
      addBox(b, fx - 0.15, fx + 0.15, ridgeY - 0.08, finialTopY, cz - 0.16, cz + 0.16, tileHexA, BUCKET.MATTE);
    }
  }
  return { meshTopY, meshBotY };
}

/**
 * Helper to place a crimson column seated cleanly in the podium/deck and embedded
 * >= +30 mm into roof.meshBotY while staying >= +50 mm below roof.meshTopY at all 4 corners.
 */
function addRoofSeatedColumn(b, roof, {
  x, z, yBase, colHalf = 0.14, plinthHalf = 0.23, plinthH = 0.20,
  colHex = TOMB_PAL.crimson, plinthHex = TOMB_PAL.graniteBright,
} = {}) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-colHalf, -colHalf], [colHalf, -colHalf], [-colHalf, colHalf], [colHalf, colHalf]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(x + ox, z + oz));
    minTop = Math.min(minTop, roof.meshTopY(x + ox, z + oz));
  }
  const colTop = Math.min(minTop - 0.06, Math.max(maxSoff + 0.04, (maxSoff + minTop) * 0.5));
  if (colTop < maxSoff + 0.02 || colTop > minTop - 0.04) {
    throw new Error(`Column at (${x.toFixed(2)}, ${z.toFixed(2)}) cannot seat cleanly: maxSoff=${maxSoff.toFixed(3)}, minTop=${minTop.toFixed(3)}`);
  }
  addBox(b, x - plinthHalf, x + plinthHalf, yBase - 0.04, yBase + plinthH, z - plinthHalf, z + plinthHalf, plinthHex, BUCKET.MATTE);
  addPillar(b, x - colHalf, x + colHalf, yBase + plinthH - 0.04, colTop, z - colHalf, z + colHalf, colHex, BUCKET.MATTE);
  return { colTop, maxSoff, minTop };
}

/**
 * Flush solid 3D granite stairs grounded cleanly at yBot - 0.03 (zero floating steps).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.72, steps = 4,
  dir = '+z',
  stepHex = TOMB_PAL.graniteBright,
  altHex = TOMB_PAL.graniteLight,
  cheekHex = TOMB_PAL.graniteMid,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  const gBot = yBot - 0.03;
  if (dir === '+z' || dir === '-z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy1 = yBot + rise * f1;
      const sz0 = dir === '+z' ? z1 - depth * f1 : z0 + depth * f0;
      const sz1 = dir === '+z' ? z1 - depth * f0 : z0 + depth * f1;
      addBox(b, x0, x1, gBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.38 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.38;
        addBox(b, cx0, cx1, gBot, yTop + 0.14, z0 - 0.04, z1 + 0.04, cheekHex, BUCKET.MATTE);
      }
    }
    return;
  }
  const depth = x1 - x0;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sx0 = dir === '-x' ? x0 + depth * f0 : x1 - depth * f1;
    const sx1 = dir === '-x' ? x0 + depth * f1 : x1 - depth * f0;
    addBox(b, sx0, sx1, gBot, sy1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
  }
  if (cheeks) {
    for (const sz of [-1, 1]) {
      const cz0 = sz < 0 ? z0 - 0.36 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.36;
      addBox(b, x0 - 0.04, x1 + 0.04, gBot, yTop + 0.14, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Anchored Hanji-Lattice Doors / Windows (fl2 = 0, >= 35 mm Z-fighting clearance).
 * Glow panes embed 25 mm directly into host plaster wall and project proud +55 mm;
 * solid timber lintel/sill/mullions project +125/+175 mm for crisp architectural relief.
 */
function addSolidHanjiDoors(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 3,
  mullionHex = TOMB_PAL.crimson,
  frameHex = TOMB_PAL.hanokDark,
  glowHex = TOMB_PAL.glowWarm,
  litMask = null,
  mullionProj = 0.17,
  frameProj = 0.12,
  mullionHalfW = 0.075,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = true) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.07, y0 + 0.07, -0.054, frameProj, frameHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.07, y1 + 0.07, -0.054, frameProj, frameHex, BUCKET.MATTE, true);

  const gBot = y0 + 0.16;
  const gTop = y1 - 0.16;
  for (let i = 0; i < bays; i++) {
    const lit = litMask ? litMask(i, bays) : true;
    if (lit && gTop > gBot + 0.18) {
      const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
      const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
      if (bu1 > bu0 + 0.16) {
        pushSlab(bu0, bu1, gBot, gTop, -0.022, 0.058, glowHex, BUCKET.GLOW, false);
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.086, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Clean solid 3D Korean Wall (gokjang or stone enclosure) with pitched giwa coping AND
 * explicit outward -Y bottom soffit quad pierced 50 mm by the wall top (0 floating caps).
 */
function addSolidHanokWall(b, {
  x0, x1, z0, z1, y = 0, height = 1.65, axis = 'x',
  plinthHex = TOMB_PAL.graniteMid, wallHex = TOMB_PAL.plasterWarm, capHex = TOMB_PAL.giwaDark,
} = {}) {
  const yBase = y - 0.04;
  const yPlinth = y + height * 0.30;
  const yBody = y + height * 0.80;
  const yPeak = y + height;
  if (axis === 'x') {
    const cz = (z0 + z1) * 0.5;
    const ht = (z1 - z0) * 0.5;
    const capY0 = yBody - 0.05;
    const cx0 = x0 - 0.03, cx1 = x1 + 0.03;
    const cz0 = cz - ht - 0.15, cz1 = cz + ht + 0.15;
    addBox(b, x0, x1, yBase, yPlinth, cz - ht - 0.05, cz + ht + 0.05, plinthHex, BUCKET.MATTE);
    addBox(b, x0 + 0.03, x1 - 0.03, yPlinth - 0.03, yBody, cz - ht, cz + ht, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx0, cx1, cz - 0.06, cz + 0.06, capY0, yPeak, capHex, true, BUCKET.MATTE);
    // Outward -Y bottom soffit pierced 50 mm by wall body
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], TOMB_PAL.hanokDark);
  } else {
    const cx = (x0 + x1) * 0.5;
    const ht = (x1 - x0) * 0.5;
    const capY0 = yBody - 0.05;
    const cx0 = cx - ht - 0.15, cx1 = cx + ht + 0.15;
    const cz0 = z0 - 0.03, cz1 = z1 + 0.03;
    addBox(b, cx - ht - 0.05, cx + ht + 0.05, yBase, yPlinth, z0, z1, plinthHex, BUCKET.MATTE);
    addBox(b, cx - ht, cx + ht, yPlinth - 0.03, yBody, z0 + 0.03, z1 - 0.03, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx - 0.06, cx + 0.06, cz0, cz1, capY0, yPeak, capHex, true, BUCKET.MATTE);
    // Outward -Y bottom soffit pierced 50 mm by wall body
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], TOMB_PAL.hanokDark);
  }
}

/**
 * Compact solid 3D corner pier capping intersections of gokjang / perimeter walls (zero Z-fighting).
 */
function addWallCornerPier(b, { x, z, y = 0, halfW = 0.40, height = 1.78, capHex = TOMB_PAL.giwaDark } = {}) {
  const yBase = y - 0.04;
  addBox(b, x - halfW, x + halfW, yBase, y + height * 0.84, z - halfW, z + halfW, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x - halfW - 0.10, x + halfW + 0.10, y + height * 0.80, y + height, z - halfW - 0.10, z + halfW + 0.10, capHex, BUCKET.MATTE, { bottom: true });
}

/**
 * Clean solid 3D Crimson Spiked Ceremonial Gate (Hongsalmun) with >= 36 mm emblem separation
 * and stepped granite pedestals.
 */
function addCleanHongsalmun(b, { cx = 0, cz = 0, y = 0, width = 4.6, height = 4.8, spikes = 5 } = {}) {
  const hw = width * 0.5;
  const gBot = y - 0.04;
  for (const sx of [-1, 1]) {
    const px = cx + sx * hw;
    addBox(b, px - 0.34, px + 0.34, gBot, y + 0.62, cz - 0.54, cz + 0.54, TOMB_PAL.graniteBright, BUCKET.MATTE);
    addBox(b, px - 0.16, px + 0.16, y + 0.56, y + height, cz - 0.16, cz + 0.16, TOMB_PAL.crimson, BUCKET.MATTE);
  }
  const barY1 = y + height * 0.78;
  const barY2 = y + height * 0.90;
  addBox(b, cx - hw - 0.55, cx + hw + 0.55, barY1 - 0.11, barY1 + 0.11, cz - 0.12, cz + 0.12, TOMB_PAL.crimsonBright, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw - 0.46, cx + hw + 0.46, barY2 - 0.10, barY2 + 0.10, cz - 0.11, cz + 0.11, TOMB_PAL.crimsonBright, BUCKET.MATTE, { bottom: true });
  for (let i = 0; i < spikes; i++) {
    const t = -0.78 + (i / (spikes - 1)) * 1.56;
    const lx = cx + t * hw;
    addBox(b, lx - 0.055, lx + 0.055, barY1 - 0.08, y + height + 0.62, cz - 0.055, cz + 0.055, TOMB_PAL.crimsonDark, BUCKET.MATTE);
  }
  // Central sam-taeguk emblem with 36 mm Z clearance on each side
  const tY = y + height + 0.24;
  addBox(b, cx - 0.32, cx + 0.32, tY - 0.32, tY + 0.32, cz - 0.09, cz + 0.09, TOMB_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.20, cx - 0.015, tY - 0.20, tY + 0.20, cz - 0.128, cz + 0.128, TOMB_PAL.taegukBlue, BUCKET.MATTE, { bottom: true });
  addBox(b, cx + 0.015, cx + 0.20, tY - 0.20, tY + 0.20, cz - 0.128, cz + 0.128, TOMB_PAL.taegukRed, BUCKET.MATTE, { bottom: true });
}

/**
 * Watertight 4-sided Korean Royal Tomb Lantern (Jangmyeongdeung / Seokdeung).
 * Every tier is capped and overlapped >= 35 mm (0 floating shells, >= 30 mm Z-fight safety).
 */
function addCleanTombLantern(b, { x = 0, z = 0, y = 0, scale = 0.92, glowHex = TOMB_PAL.glowWarm } = {}) {
  const s = scale;
  addBox(b, x - 0.44 * s, x + 0.44 * s, y - 0.04, y + 0.36 * s, z - 0.44 * s, z + 0.44 * s, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.15 * s, x + 0.15 * s, y + 0.31 * s, y + 1.44 * s, z - 0.15 * s, z + 0.15 * s, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.38 * s, y1: y + 1.66 * s, r0: 0.22 * s, r1: 0.44 * s, sides: 4, hex: TOMB_PAL.graniteBright, capTop: true, capBot: true });
  addBox(b, x - 0.19 * s, x + 0.19 * s, y + 1.60 * s, y + 2.20 * s, z - 0.19 * s, z + 0.19 * s, glowHex, BUCKET.GLOW);
  const cOff = 0.21 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.58 * s, y + 2.22 * s, mz - 0.042 * s, mz + 0.042 * s, TOMB_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.15 * s, y1: y + 2.29 * s, r0: 0.58 * s, r1: 0.60 * s, sides: 4, hex: TOMB_PAL.graniteDark, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.25 * s, y1: y + 2.74 * s, r0: 0.56 * s, r1: 0.0, sides: 4, hex: TOMB_PAL.graniteLight, capTop: false, capBot: false });
}

/**
 * Sculpted Royal Tomb Tortoise-Pedestal Stele (Gwibu + Bisin + Isu Capstone).
 * All parts solid 3D boxes overlapped >= 35 mm (fl2 = 0, floatingShells = 0).
 */
function addRoyalTortoiseStele(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1.0 } = {}) {
  const s = scale;
  addBoxRot(b, x, z, ry, -0.82 * s, 0.82 * s, y - 0.04, y + 0.28 * s, -0.64 * s, 0.64 * s, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.58 * s, 0.58 * s, y + 0.24 * s, y + 0.72 * s, -0.46 * s, 0.46 * s, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.20 * s, 0.20 * s, y + 0.30 * s, y + 0.58 * s, 0.40 * s, 0.72 * s, TOMB_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  addBoxRot(b, x, z, ry, -0.38 * s, 0.38 * s, y + 0.68 * s, y + 2.48 * s, -0.14 * s, 0.14 * s, TOMB_PAL.slateTablet, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.26 * s, 0.26 * s, y + 0.98 * s, y + 2.18 * s, 0.11 * s, 0.175 * s, TOMB_PAL.ochreRelief, BUCKET.MATTE, { bottom: true });
  addBoxRot(b, x, z, ry, -0.54 * s, 0.54 * s, y + 2.44 * s, y + 2.84 * s, -0.26 * s, 0.26 * s, TOMB_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
}

/**
 * Royal Tomb Stone Spirit Table (Sangseok) on 4 drum feet (Goseok).
 */
function addSangseokTable(b, { cx = 0, cz = 0, y = 0, halfX = 1.25, halfZ = 0.72, h = 0.84 } = {}) {
  const slabY0 = y + h - 0.26;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = cx + sx * (halfX - 0.30);
      const fz = cz + sz * (halfZ - 0.22);
      addPillar(b, fx - 0.18, fx + 0.18, y - 0.04, slabY0 + 0.05, fz - 0.18, fz + 0.18, TOMB_PAL.graniteDark, BUCKET.MATTE);
    }
  }
  addBox(b, cx - halfX, cx + halfX, slabY0, y + h, cz - halfZ, cz + halfZ, TOMB_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
}

/**
 * Twin Royal Tomb Beacon Pillars (Mangjuseok) flanking the mound.
 */
function addMangjuseok(b, { x = 0, z = 0, y = 0, scale = 1.0 } = {}) {
  const s = scale;
  addBox(b, x - 0.36 * s, x + 0.36 * s, y - 0.04, y + 0.32 * s, z - 0.36 * s, z + 0.36 * s, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.17 * s, x + 0.17 * s, y + 0.28 * s, y + 2.12 * s, z - 0.17 * s, z + 0.17 * s, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.08 * s, y1: y + 2.56 * s, r0: 0.24 * s, r1: 0.0, sides: 4, hex: TOMB_PAL.graniteBright, capTop: false, capBot: true });
}

/**
 * Sculpted Royal Tomb Scholar / Military Official Statue (Muninseok / Muinseok).
 */
function addTombOfficialStatue(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1.0, hex = TOMB_PAL.graniteLight } = {}) {
  const s = scale;
  addBoxRot(b, x, z, ry, -0.34 * s, 0.34 * s, y - 0.04, y + 0.30 * s, -0.32 * s, 0.32 * s, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.28 * s, 0.28 * s, y + 0.26 * s, y + 1.62 * s, -0.22 * s, 0.22 * s, hex, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.20 * s, 0.20 * s, y + 1.58 * s, y + 2.22 * s, -0.18 * s, 0.18 * s, TOMB_PAL.graniteBright, BUCKET.MATTE);
}

/**
 * Sculpted Royal Tomb Stone Guardian Animal (Seokyang / Seokho / Imperial Horse / Lion).
 */
function addTombStoneAnimal(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1.0, hex = TOMB_PAL.graniteMid } = {}) {
  const s = scale;
  addBoxRot(b, x, z, ry, -0.34 * s, 0.34 * s, y - 0.04, y + 0.26 * s, -0.58 * s, 0.58 * s, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.25 * s, 0.25 * s, y + 0.22 * s, y + 1.02 * s, -0.44 * s, 0.42 * s, hex, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.18 * s, 0.18 * s, y + 0.80 * s, y + 1.30 * s, 0.28 * s, 0.64 * s, TOMB_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
}

/**
 * Welded polygonal granite retaining ring (Byeongpungseok / Hoyeokseok) around a tumulus.
 */
function addGraniteMoundRing(b, {
  cx = 0, cz = 0, y = 0, radius = 6.2, height = 0.82, sides = 12,
  thick = 0.40, capOverhang = 0.09, pilasterStep = 0,
  hexA = TOMB_PAL.graniteLight, hexB = TOMB_PAL.graniteMid, capHex = TOMB_PAL.graniteBright,
} = {}) {
  const rOut = radius + thick * 0.5;
  addPolyFrustum(b, {
    cx, cz, y0: y - 0.08, y1: y + height - 0.14,
    r0: rOut + 0.06, r1: rOut, sides, hex: hexA, altHex: hexB, capTop: true,
  });
  addPolyFrustum(b, {
    cx, cz, y0: y + height - 0.18, y1: y + height,
    r0: rOut + capOverhang, r1: rOut + capOverhang - 0.03, sides, hex: capHex, capTop: true, capBot: true,
  });
  if (pilasterStep > 0) {
    for (let i = 0; i < sides; i += pilasterStep) {
      const a = (i / sides) * Math.PI * 2;
      const vx = cx + Math.cos(a) * (rOut + 0.02);
      const vz = cz + Math.sin(a) * (rOut + 0.02);
      addBoxRot(b, vx, vz, -a + Math.PI * 0.5, -0.16, 0.16, y - 0.06, y + height + 0.08, -0.16, 0.16, TOMB_PAL.graniteDark, BUCKET.MATTE);
    }
  }
}

/**
 * Clean granite park bench (solid supports + slab, zero floating parts).
 */
function addGraniteBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0 } = {}) {
  const hl = length * 0.5;
  for (const sx of [-1, 1]) {
    const lx = sx * (hl * 0.66);
    addBoxRot(b, x, z, ry, lx - 0.16, lx + 0.16, y - 0.04, y + 0.40, -0.22, 0.22, TOMB_PAL.graniteDark, BUCKET.MATTE);
  }
  addBoxRot(b, x, z, ry, -hl, hl, y + 0.36, y + 0.49, -0.29, 0.29, TOMB_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
}

/**
 * Continuous welded 4-sided tapered trunk (exact shared vertices between rings, 0.00 mm joint gap).
 */
function addContinuousTaperedTrunk(b, rings, segHexes) {
  const p0 = rings[0].pos;
  const pEnd = rings[rings.length - 1].pos;
  let dx = pEnd[0] - p0[0], dy = pEnd[1] - p0[1], dz = pEnd[2] - p0[2];
  const dLen = Math.hypot(dx, dy, dz) || 1;
  dx /= dLen; dy /= dLen; dz /= dLen;
  const up = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ux = dy * up[2] - dz * up[1], uy = dz * up[0] - dx * up[2], uz = dx * up[1] - dy * up[0];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  vx /= vLen; vy /= vLen; vz /= vLen;
  const makeRing = ({ pos, r }) => [
    [pos[0] + ux * r, pos[1] + uy * r, pos[2] + uz * r],
    [pos[0] + vx * r, pos[1] + vy * r, pos[2] + vz * r],
    [pos[0] - ux * r, pos[1] - uy * r, pos[2] - uz * r],
    [pos[0] - vx * r, pos[1] - vy * r, pos[2] - vz * r],
  ];
  const pts = rings.map(makeRing);
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], e = pts[k + 1];
    const hex = segHexes[Math.min(k, segHexes.length - 1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.pushQuad(BUCKET.MATTE, a[i], a[j], e[j], e[i], hex);
    }
  }
}

/**
 * Grounded Korean Red Pine (Sonamu): continuous welded trunk rooted deeply below y = 0
 * and terminating cleanly inside crown blob center; lateral branches pierce both trunk and blobs.
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.42, leanZ = 0.22, seed = 1, twoBranch = true,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.18, z];
  const pLower = [x + leanX * 0.40 * s, y + 2.10 * s, z + leanZ * 0.38 * s];
  const pCrown = [x + leanX * 1.00 * s, y + 4.95 * s, z + leanZ * 0.94 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.25 * s },
      { pos: pLower, r: 0.18 * s },
      { pos: pCrown, r: 0.13 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.14 * s, z: pCrown[2],
    rx: 2.02 * s, ry: 0.96 * s, rz: 1.88 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.50 * s, y + 2.55 * s, z + leanZ * 0.46 * s];
  const pB2 = [x + leanX * 0.76 * s, y + 3.70 * s, z + leanZ * 0.72 * s];
  const branches = twoBranch
    ? [
        { from: pB1, dx: 1.32, dy: 1.15, dz: 0.54, rx: 1.48, ry: 0.76, rz: 1.38 },
        { from: pB2, dx: -1.24, dy: 0.62, dz: -0.50, rx: 1.40, ry: 0.72, rz: 1.32 },
      ]
    : [
        { from: pB1, dx: 1.32, dy: 1.15, dz: 0.54, rx: 1.54, ry: 0.78, rz: 1.44 },
      ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded Ancient Korean Zelkova Tree (Neutinamu): continuous welded trunk + penetrating limbs.
 */
function addGroundedZelkova(b, { x = 0, z = 0, y = 0, scale = 1.0, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.18, z];
  const pMid = [x, y + 2.40 * s, z];
  const pTop = [x, y + 4.90 * s, z];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.28 * s },
      { pos: pMid, r: 0.20 * s },
      { pos: pTop, r: 0.13 * s },
    ],
    ['#594d40', '#6a5c4d']
  );
  addBlob(b, {
    x, y: pTop[1] + 0.18 * s, z,
    rx: 2.20 * s, ry: 1.28 * s, rz: 2.08 * s,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
    jit: 0.10, sub: 0, flattenBottom: 0.72, seed: seed + 17,
  });
  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const limbs = [
    { dx: 1.38, dy: 1.32, dz: 0.56, rx: 1.54, ry: 0.92, rz: 1.44 },
    { dx: -1.32, dy: 1.56, dz: -0.52, rx: 1.46, ry: 0.88, rz: 1.40 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.105 * s, '#635647', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.10, sub: 0, flattenBottom: 0.72, seed: seed + 53 + i * 31,
    });
  }
}

// ============================================================================
// 2. Three Shared Reusable Royal Tomb GLB Builders
// ============================================================================

/**
 * GLB 1: shared-kr-royal-tomb-neung.glb (36 x 42 m, peak ~9.4 m, minY = -7.5 m)
 * Classic UNESCO Joseon Royal Tomb sacred axis.
 */
function buildRoyalTombNeung() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.76, 0.60, 0.30],
    seed: 5101,
  });

  // 1) Deep closed hillside plinth skirt (36 x 42 m, minY = -7.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.88, x1: 17.88, z0: -20.88, z1: 20.88,
    topY: 0.0, skirtDepth: 7.5,
    topHex: TOMB_PAL.lawnPlinth, sideHex: TOMB_PAL.graniteSkirt, copingHex: TOMB_PAL.graniteMid,
    batter: 0.42, courses: 2, topSurface: true,
  });

  // 2) Dual-level Chamdo spirit road (raised sindo on west, lower eodo on east, non-overlapping flush on y=0)
  addBox(b, -1.65, -0.05, -0.03, 0.16, 8.64, 20.2, TOMB_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 0.05, 1.55, -0.03, 0.09, 8.64, 20.2, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 7.24, 10.2, -0.03, 0.08, 6.9, 8.1, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -7.2, 7.2, -0.03, 0.06, 0.8, 8.6, TOMB_PAL.gravelLight, BUCKET.MATTE);

  // 3) Crimson Spiked Hongsalmun Spirit Gate at z = +16.5 (open 4.8 m passage)
  addCleanHongsalmun(b, { cx: 0, cz: 16.5, y: 0.0, width: 4.8, height: 4.9, spikes: 5 });

  // 4) T-Shaped Ritual Hall (Jeongjagak, z = 1.4 .. 8.2)
  const podY = 0.72;
  addBox(b, -6.15, 6.15, -0.04, podY, 1.45, 5.75, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -2.80, 2.80, -0.04, podY - 0.04, 5.72, 8.15, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -5.65, 5.65, podY - 0.02, podY + 0.12, 1.85, 5.35, TOMB_PAL.maruLight, BUCKET.MATTE);
  addBox(b, -2.42, 2.42, podY - 0.04, podY + 0.08, 5.35, 7.82, TOMB_PAL.maruLight, BUCKET.MATTE);
  addFlushStairs(b, { x0: 2.80, x1: 3.85, z0: 6.15, z1: 7.75, yBot: 0.0, yTop: podY - 0.04, steps: 3, dir: '+x', cheeks: false });
  addFlushStairs(b, { x0: -3.85, x1: -2.80, z0: 6.15, z1: 7.75, yBot: 0.0, yTop: podY - 0.04, steps: 3, dir: '-x', cheeks: false });

  // Main X-ridge closed Matbae gable roof (ridge along X at z = 3.60)
  const mainRoof = addClosedMatbaeRoof(b, {
    x0: -6.85, x1: 6.85, z0: 0.55, z1: 6.65,
    eaveY: 4.22, ridgeY: 6.42, finialTopY: 6.82,
    axis: 'x', roofThick: 0.36,
  });
  // Projecting front Z-ridge Matbae roof tucked cleanly under main front slope (starts at z0 = 4.90)
  const frontRoof = addClosedMatbaeRoof(b, {
    x0: -2.95, x1: 2.95, z0: 4.90, z1: 8.85,
    eaveY: 4.10, ridgeY: 5.52, finialTopY: 5.88,
    axis: 'z', roofThick: 0.34, closeBack: false,
  });

  // Main hall interior plaster walls trimmed strictly below BOTH mainRoof & frontRoof eaves (0 protrusion)
  const wallX0 = -5.20, wallX1 = 5.20, wallZ0 = 2.18, wallZ1 = 5.02;
  const mainWallTop = 3.94;
  addBox(b, wallX0, wallX1, podY + 0.08, mainWallTop, wallZ0, wallZ1, TOMB_PAL.plasterWarm, BUCKET.MATTE);
  const gableBaseY = mainWallTop - 0.04;
  const gMidY = mainRoof.meshBotY(0, 3.60) + 0.10;
  for (const sx of [-1, 1]) {
    const gx = sx < 0 ? wallX0 + 0.06 : wallX1 - 0.06;
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, [gx, gableBaseY, wallZ1], [gx, gableBaseY, wallZ0], [gx, gMidY, 3.60], TOMB_PAL.plasterWarm);
    } else {
      b.pushTri(BUCKET.MATTE, [gx, gableBaseY, wallZ0], [gx, gableBaseY, wallZ1], [gx, gMidY, 3.60], TOMB_PAL.plasterWarm);
    }
  }

  // Crimson perimeter columns of main hall & front worship wing (inner front pair seated to frontRoof)
  for (const cx of [-5.40, -2.28, 2.28, 5.40]) {
    for (const cz of [1.95, 5.25]) {
      const targetRoof = (cz > 4.90 && Math.abs(cx) < 2.95) ? frontRoof : mainRoof;
      addRoofSeatedColumn(b, targetRoof, { x: cx, z: cz, yBase: podY + 0.08, colHalf: 0.14, plinthHalf: 0.22, plinthH: 0.18 });
    }
  }
  addBox(b, -5.36, 5.36, 3.66, 3.98, 1.85, 2.05, TOMB_PAL.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.36, 5.36, 3.66, 3.98, 5.15, 5.35, TOMB_PAL.celadon, BUCKET.MATTE, { bottom: true });

  for (const fx of [-2.28, 2.28]) {
    addRoofSeatedColumn(b, frontRoof, { x: fx, z: 7.65, yBase: podY + 0.04, colHalf: 0.135, plinthHalf: 0.21, plinthH: 0.16 });
  }
  addBox(b, -2.28, 2.28, 3.66, 3.98, 7.58, 7.74, TOMB_PAL.ochre, BUCKET.MATTE, { bottom: true });

  // Solid 3D glowing hanji lattice doors on front (+Z) & rear (-Z)
  addSolidHanjiDoors(b, { u0: -4.20, u1: 4.20, y0: podY + 0.28, y1: 3.40, wallCoord: wallZ1, face: '+z', bays: 3 });
  addSolidHanjiDoors(b, { u0: -1.80, u1: 1.80, y0: podY + 0.42, y1: 3.20, wallCoord: wallZ0, face: '-z', bays: 2 });

  // 5) Square Royal Stele Pavilion (Bigak) on East Flank (x = 10.2, z = 4.2)
  const bx = 10.2, bz = 4.2;
  const bPodY = 0.46;
  addBox(b, bx - 1.98, bx + 1.98, -0.04, bPodY, bz - 1.98, bz + 1.98, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, { x0: bx - 0.72, x1: bx + 0.72, z0: bz + 1.98, z1: bz + 2.68, yBot: 0.0, yTop: bPodY, steps: 2, dir: '+z', cheeks: false });

  const bigakRoof = addClosedMatbaeRoof(b, {
    x0: bx - 2.55, x1: bx + 2.55, z0: bz - 2.65, z1: bz + 2.65,
    eaveY: 3.48, ridgeY: 4.92, finialTopY: 5.22,
    axis: 'x', roofThick: 0.32,
  });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addRoofSeatedColumn(b, bigakRoof, {
        x: bx + sx * 1.56, z: bz + sz * 1.56, yBase: bPodY,
        colHalf: 0.115, plinthHalf: 0.19, plinthH: 0.14,
      });
    }
  }
  addBox(b, bx - 1.54, bx + 1.54, bPodY - 0.02, bPodY + 0.78, bz - 1.60, bz - 1.48, TOMB_PAL.plasterWarm, BUCKET.MATTE);
  addBox(b, bx - 1.54, bx + 1.54, 3.24, 3.52, bz + 1.50, bz + 1.60, TOMB_PAL.celadon, BUCKET.MATTE, { bottom: true });
  addRoyalTortoiseStele(b, { x: bx, z: bz, y: bPodY, ry: 0, scale: 0.80 });

  // 6) Stepped Upper Tomb Terrace (Neungchim) + 3-Sided Gokjang Wall (z = -17.4 .. -3.4)
  const tY1 = 0.72;
  const tY2 = 1.44;
  addBox(b, -10.8, 10.8, -0.04, tY1, -17.6, -3.4, TOMB_PAL.lawnPlinth, BUCKET.MATTE);
  addBox(b, -10.95, 10.95, -0.04, tY1 + 0.04, -3.55, -3.28, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -9.2, 9.2, tY1 - 0.04, tY2, -17.4, -5.8, TOMB_PAL.turfMid, BUCKET.MATTE);
  addBox(b, -9.35, 9.35, tY1 - 0.04, tY2 + 0.04, -5.95, -5.68, TOMB_PAL.graniteBright, BUCKET.MATTE);
  addFlushStairs(b, { x0: -1.45, x1: 1.45, z0: -3.28, z1: -1.95, yBot: 0.0, yTop: tY1 + 0.04, steps: 3, dir: '+z', cheeks: false });
  addFlushStairs(b, { x0: -1.35, x1: 1.35, z0: -5.68, z1: -4.55, yBot: tY1, yTop: tY2 + 0.04, steps: 3, dir: '+z', cheeks: false });

  const gokH = 1.62;
  addSolidHanokWall(b, { x0: -8.35, x1: 8.35, z0: -17.18, z1: -16.66, y: tY2, height: gokH, axis: 'x' });
  addSolidHanokWall(b, { x0: -8.95, x1: -8.43, z0: -16.45, z1: -8.40, y: tY2, height: gokH, axis: 'z' });
  addSolidHanokWall(b, { x0: 8.43, x1: 8.95, z0: -16.45, z1: -8.40, y: tY2, height: gokH, axis: 'z' });
  for (const [px, pz] of [[-8.68, -16.92], [8.68, -16.92], [-8.68, -8.15], [8.68, -8.15]]) {
    addWallCornerPier(b, { x: px, z: pz, y: tY2, halfW: 0.38, height: gokH + 0.14 });
  }

  // 7) Hemispherical Grass Royal Mound (r = 6.2 m, h = 5.45 m) + Welded Granite Retaining Ring
  const mZ = -11.45;
  addTumulusMound(b, {
    x: 0, z: mZ, y: tY2, rx: 6.15, rz: 6.15, h: 5.45,
    exponent: 0.74, segs: 14, rings: 4, baseCurb: false,
    grassHex: TOMB_PAL.turfMid, sunHex: TOMB_PAL.turfSun, shadeHex: TOMB_PAL.turfShade,
    sink: 0.28, seed: 5117,
  });
  addGraniteMoundRing(b, {
    cx: 0, cz: mZ, y: tY2, radius: 6.18, height: 0.72, sides: 12,
    thick: 0.38, capOverhang: 0.08, pilasterStep: 0,
  });

  // 8) Spirit Table (Sangseok), Tomb Stone Lantern (Jangmyeongdeung), Mangjuseok & Guardians
  addSangseokTable(b, { cx: 0, cz: -4.85, y: tY1, halfX: 1.25, halfZ: 0.68, h: 0.84 });
  addCleanTombLantern(b, { x: 0, z: -2.05, y: 0.0, scale: 0.94 });
  addMangjuseok(b, { x: -7.1, z: -6.9, y: tY2, scale: 1.02 });
  addMangjuseok(b, { x: 7.1, z: -6.9, y: tY2, scale: 1.02 });
  for (const sx of [-1, 1]) {
    addTombStoneAnimal(b, { x: sx * 5.2, z: -6.7, y: tY2, ry: sx < 0 ? Math.PI * 0.45 : -Math.PI * 0.45, scale: 0.94 });
    addTombStoneAnimal(b, { x: sx * 6.8, z: -9.8, y: tY2, ry: sx < 0 ? Math.PI * 0.50 : -Math.PI * 0.50, scale: 0.94, hex: TOMB_PAL.graniteLight });
    addTombOfficialStatue(b, { x: sx * 5.0, z: -4.5, y: tY1, ry: sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, scale: 1.06 });
  }

  // 9) Four Gnarled Korean Red Pines framing the sacred valley (peak ~9.4 m)
  addGroundedPine(b, { x: -13.6, z: -14.8, y: 0.0, scale: 1.58, leanX: 0.55, leanZ: 0.30, seed: 5131, twoBranch: false });
  addGroundedPine(b, { x: 13.8, z: -14.2, y: 0.0, scale: 1.54, leanX: -0.52, leanZ: 0.25, seed: 5147, twoBranch: false });
  addGroundedPine(b, { x: -13.4, z: 12.2, y: 0.0, scale: 1.28, leanX: 0.45, leanZ: -0.25, seed: 5167, twoBranch: false });
  addGroundedPine(b, { x: 13.4, z: 12.6, y: 0.0, scale: 1.32, leanX: -0.45, leanZ: -0.22, seed: 5179, twoBranch: false });

  return b;
}

/**
 * GLB 2: shared-kr-royal-tomb-emperor.glb (40 x 46 m, peak ~11.2 m, minY = -7.5 m)
 * Imperial Korean Empire / Grand Royal Mausoleum modeled on Hongyureung and Gwaereung.
 */
function buildRoyalTombEmperor() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    emissive: [0.78, 0.62, 0.30],
    seed: 5201,
  });

  // 1) Deep closed hillside plinth skirt (40 x 46 m, minY = -7.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.88, x1: 19.88, z0: -22.88, z1: 22.88,
    topY: 0.0, skirtDepth: 7.5,
    topHex: TOMB_PAL.lawnEmperor, sideHex: TOMB_PAL.graniteSkirt, copingHex: TOMB_PAL.graniteMid,
    batter: 0.44, courses: 2, topSurface: true,
  });

  // 2) Wide Ceremonial Imperial Courtyard & Raised Triple-Lane Stone Avenue (flush on y = 0)
  addBox(b, -12.6, 12.6, -0.03, 0.05, 8.6, 20.6, TOMB_PAL.gravelLight, BUCKET.MATTE);
  addBox(b, -1.25, 1.25, -0.03, 0.16, 8.8, 22.2, TOMB_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -2.75, -1.30, -0.03, 0.10, 8.8, 22.2, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 1.30, 2.75, -0.03, 0.10, 8.8, 22.2, TOMB_PAL.graniteLight, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -12.1 : 8.7;
    const x1 = sx < 0 ? -8.7 : 12.1;
    addBox(b, x0, x1, -0.03, 0.22, 9.8, 17.8, TOMB_PAL.graniteMid, BUCKET.MATTE);
  }

  // 3) Grand Imperial Hongsalmun Gate at z = +20.2 (open 5.4 m avenue)
  addCleanHongsalmun(b, { cx: 0, cz: 20.2, y: 0.0, width: 5.4, height: 5.2, spikes: 5 });

  // 4) Twin Imperial Colonnades of Stone Guardians (Scholars, Generals, Lions, Horses)
  for (const sx of [-1, 1]) {
    const gx = sx * 10.4;
    const faceRy = sx < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    addTombOfficialStatue(b, { x: gx, z: 11.2, y: 0.22, ry: faceRy, scale: 1.20, hex: TOMB_PAL.graniteBright });
    addTombOfficialStatue(b, { x: gx, z: 13.8, y: 0.22, ry: faceRy, scale: 1.12, hex: TOMB_PAL.graniteLight });
    addTombStoneAnimal(b, { x: gx, z: 16.4, y: 0.22, ry: faceRy, scale: 1.18, hex: TOMB_PAL.graniteBright });
    addCleanTombLantern(b, { x: sx * 5.6, z: 13.8, y: 0.0, scale: 1.00 });
  }

  // 5) Monumental 5-Bay Imperial Shrine Hall (Chimjeon, z = 1.0 .. 8.6)
  const podY = 0.96;
  const hallCz = 4.75;
  addBox(b, -8.45, 8.45, -0.04, podY, 1.10, 8.40, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -7.85, 7.85, podY - 0.02, podY + 0.12, 1.55, 7.95, TOMB_PAL.maruLight, BUCKET.MATTE);
  addFlushStairs(b, { x0: -2.20, x1: 2.20, z0: 8.40, z1: 9.75, yBot: 0.0, yTop: podY, steps: 3, dir: '+z', cheeks: true });
  addFlushStairs(b, { x0: -1.80, x1: 1.80, z0: -0.15, z1: 1.10, yBot: 0.0, yTop: podY, steps: 2, dir: '-z', cheeks: false });

  // Closed Paljak Hip-and-Gable Roof (eaveH = 5.42, ridgeH = 8.78, topH = 9.36 m)
  const chimRoof = addClosedPaljakRoof(b, {
    cx: 0, cz: hallCz,
    eaveX: 9.65, eaveZ: 5.10, ridgeX: 6.10,
    eaveH: 5.42, ridgeH: 8.78, topH: 9.36,
    eaveLift: 0.44, ridgeLift: 0.22,
    roofThick: 0.40, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  // Interior imperial plaster hall body trimmed strictly inside chimRoof
  const cwX0 = -6.85, cwX1 = 6.85, cwZ0 = 2.50, cwZ1 = 7.00;
  const chimWallTop = Math.min(minRoofTopOverRect(chimRoof, cwX0, cwX1, cwZ0, cwZ1) - 0.16, 6.20);
  addBox(b, cwX0, cwX1, podY + 0.08, chimWallTop, cwZ0, cwZ1, TOMB_PAL.plasterWarm, BUCKET.MATTE);

  // Monumental vermilion colonnade (4 x 2 exterior pillars)
  for (const cx of [-7.35, -2.45, 2.45, 7.35]) {
    for (const cz of [2.05, 7.45]) {
      addRoofSeatedColumn(b, chimRoof, {
        x: cx, z: cz, yBase: podY + 0.08,
        colHalf: 0.165, plinthHalf: 0.26, plinthH: 0.22,
        colHex: TOMB_PAL.crimsonBright,
      });
    }
  }
  // Imperial ochre / celadon dancheong frieze inset 35 mm from column outer faces
  addBox(b, -7.28, 7.28, 4.86, 5.42, 1.93, 2.17, TOMB_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.28, 7.28, 4.86, 5.42, 7.33, 7.57, TOMB_PAL.ochre, BUCKET.MATTE, { bottom: true });

  // Solid 3D glowing imperial hanji lattice doors on front (+Z) & back (-Z)
  addSolidHanjiDoors(b, { u0: -5.4, u1: 5.4, y0: podY + 0.28, y1: 4.30, wallCoord: cwZ1, face: '+z', bays: 3, mullionHex: TOMB_PAL.crimsonBright });
  addSolidHanjiDoors(b, { u0: -1.8, u1: 1.8, y0: podY + 0.45, y1: 4.05, wallCoord: cwZ0, face: '-z', bays: 1, mullionHex: TOMB_PAL.crimsonBright });

  // 6) Grand Stepped Imperial Tumulus Terrace (z = -21.4 .. -3.6)
  const eY1 = 0.92;
  const eY2 = 1.84;
  addBox(b, -12.2, 12.2, -0.04, eY1, -21.65, -3.6, TOMB_PAL.lawnEmperor, BUCKET.MATTE);
  addBox(b, -12.36, 12.36, -0.04, eY1 + 0.05, -3.76, -3.46, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -10.8, 10.8, eY1 - 0.04, eY2, -21.40, -6.0, TOMB_PAL.turfMid, BUCKET.MATTE);
  addBox(b, -10.96, 10.96, eY1 - 0.04, eY2 + 0.05, -6.16, -5.86, TOMB_PAL.graniteBright, BUCKET.MATTE);
  addFlushStairs(b, { x0: -1.85, x1: 1.85, z0: -3.46, z1: -1.85, yBot: 0.0, yTop: eY1 + 0.05, steps: 2, dir: '+z', cheeks: false });
  addFlushStairs(b, { x0: -1.70, x1: 1.70, z0: -5.86, z1: -4.45, yBot: eY1, yTop: eY2 + 0.05, steps: 2, dir: '+z', cheeks: false });

  const eGokH = 1.78;
  addSolidHanokWall(b, { x0: -10.0, x1: 10.0, z0: -21.05, z1: -20.50, y: eY2, height: eGokH, axis: 'x' });
  addSolidHanokWall(b, { x0: -10.60, x1: -10.05, z0: -20.30, z1: -9.60, y: eY2, height: eGokH, axis: 'z' });
  addSolidHanokWall(b, { x0: 10.05, x1: 10.60, z0: -20.30, z1: -9.60, y: eY2, height: eGokH, axis: 'z' });
  for (const [px, pz] of [[-10.32, -20.78], [10.32, -20.78], [-10.32, -9.32], [10.32, -9.32]]) {
    addWallCornerPier(b, { x: px, z: pz, y: eY2, halfW: 0.42, height: eGokH + 0.16 });
  }

  // 7) Grand Ringed Imperial Tumulus (r = 6.75 m, h = 6.75 m) + Byeongpungseok + Nanganseok Balustrade
  const emZ = -13.1;
  addTumulusMound(b, {
    x: 0, z: emZ, y: eY2, rx: 6.72, rz: 6.72, h: 6.75,
    exponent: 0.72, segs: 14, rings: 4, baseCurb: false,
    grassHex: TOMB_PAL.turfMid, sunHex: TOMB_PAL.turfSun, shadeHex: TOMB_PAL.turfShade,
    sink: 0.30, seed: 5219,
  });
  addGraniteMoundRing(b, {
    cx: 0, cz: emZ, y: eY2, radius: 6.75, height: 1.08, sides: 12,
    thick: 0.44, capOverhang: 0.08, pilasterStep: 3,
  });
  // Outer 6-post granite balustrade (nanganseok) safely inside terrace & gokjang wall
  const balR = 7.65;
  const balN = 6;
  for (let i = 0; i < balN; i++) {
    const a0 = (i / balN) * Math.PI * 2 + Math.PI / balN;
    const a1 = ((i + 1) / balN) * Math.PI * 2 + Math.PI / balN;
    const px = Math.cos(a0) * balR;
    const pz = emZ + Math.sin(a0) * balR;
    addBox(b, px - 0.16, px + 0.16, eY2 - 0.04, eY2 + 1.12, pz - 0.16, pz + 0.16, TOMB_PAL.graniteBright, BUCKET.MATTE);
    if (i !== 1) {
      const mx = (Math.cos(a0) + Math.cos(a1)) * 0.5 * balR;
      const mz = emZ + (Math.sin(a0) + Math.sin(a1)) * 0.5 * balR;
      const segDx = (Math.cos(a1) - Math.cos(a0)) * balR;
      const segDz = (Math.sin(a1) - Math.sin(a0)) * balR;
      const hl = Math.hypot(segDx, segDz) * 0.5 - 0.06;
      const segRy = Math.atan2(-segDz, segDx);
      addBoxRot(b, mx, mz, segRy, -hl, hl, eY2 + 0.72, eY2 + 0.90, -0.075, 0.075, TOMB_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
    }
  }

  addSangseokTable(b, { cx: 0, cz: -4.90, y: eY1, halfX: 1.45, halfZ: 0.78, h: 0.92 });
  addMangjuseok(b, { x: -8.6, z: -7.5, y: eY2, scale: 1.16 });
  addMangjuseok(b, { x: 8.6, z: -7.5, y: eY2, scale: 1.16 });

  // 8) Four Tall Flanking Imperial Korean Red Pines (peak ~11.2 m)
  addGroundedPine(b, { x: -15.6, z: -16.2, y: 0.0, scale: 1.88, leanX: 0.52, leanZ: 0.28, seed: 5231, twoBranch: false });
  addGroundedPine(b, { x: 15.8, z: -15.8, y: 0.0, scale: 1.84, leanX: -0.50, leanZ: 0.24, seed: 5249, twoBranch: false });
  addGroundedPine(b, { x: -15.4, z: 14.5, y: 0.0, scale: 1.44, leanX: 0.44, leanZ: -0.25, seed: 5263, twoBranch: false });
  addGroundedPine(b, { x: 15.4, z: 14.8, y: 0.0, scale: 1.40, leanX: -0.44, leanZ: -0.20, seed: 5279, twoBranch: false });

  return b;
}

/**
 * GLB 3: shared-kr-ancient-royal-tomb.glb (38 x 38 m, peak ~10.2 m pines / 8.4 m mound, minY = -7.5 m)
 * Three Kingdoms Silla / Gaya / Goryeo Monumental Royal Tumulus Park.
 */
function buildAncientRoyalTomb() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.74, 0.58, 0.28],
    seed: 5301,
  });

  // 1) Deep closed hillside plinth skirt (38 x 38 m, minY = -7.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.88, x1: 18.88, z0: -18.88, z1: 18.88,
    topY: 0.0, skirtDepth: 7.5,
    topHex: TOMB_PAL.lawnAncient, sideHex: TOMB_PAL.graniteSkirt, copingHex: TOMB_PAL.graniteMid,
    batter: 0.42, courses: 2, topSurface: true,
  });

  // 2) Circumferential Flagstone Viewing Promenade around the Tumulus (non-overlapping stepping slabs at y = 0)
  const mZ = -2.0;
  const walkR = 12.6;
  const nWalk = 12;
  const walkSegLen = 2 * walkR * Math.sin(Math.PI / nWalk);
  for (let i = 0; i < nWalk; i++) {
    const a = ((i + 0.5) / nWalk) * Math.PI * 2;
    const wx = Math.cos(a) * walkR;
    const wz = mZ + Math.sin(a) * walkR;
    const ry = -a + Math.PI * 0.5;
    // Skip segment overlapping the southern stele terrace (z = 10.6..14.4)
    if (wz > 9.4 && Math.abs(wx) < 4.4) continue;
    addBoxRot(b, wx, wz, ry, -walkSegLen * 0.42, walkSegLen * 0.42, -0.03, 0.06, -1.08, 1.08, i % 2 === 0 ? TOMB_PAL.graniteLight : TOMB_PAL.gravelLight, BUCKET.MATTE);
  }
  addBox(b, -2.15, 2.15, -0.03, 0.07, 15.38, 18.4, TOMB_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -2.38, -2.18, -0.03, 0.14, 15.38, 18.4, TOMB_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 2.18, 2.38, -0.03, 0.14, 15.38, 18.4, TOMB_PAL.graniteDark, BUCKET.MATTE);

  // 3) Commanding Monumental Silla / Gaya / Goryeo Royal Tumulus (r = 9.4 m, h = 8.40 m)
  addTumulusMound(b, {
    x: 0, z: mZ, y: 0.0, rx: 9.40, rz: 9.40, h: 8.40,
    exponent: 0.76, segs: 18, rings: 5, baseCurb: false,
    grassHex: TOMB_PAL.turfMid, sunHex: TOMB_PAL.turfSun, shadeHex: TOMB_PAL.turfShade,
    sink: 0.32, seed: 5317,
  });
  // Exposed 16-sided dressed granite retaining ring (Hoyeokseok) with carved zodiac pilasters
  addGraniteMoundRing(b, {
    cx: 0, cz: mZ, y: 0.0, radius: 9.48, height: 1.24, sides: 16,
    thick: 0.52, capOverhang: 0.09, pilasterStep: 2,
    hexA: TOMB_PAL.graniteMid, hexB: TOMB_PAL.graniteMoss, capHex: TOMB_PAL.graniteBright,
  });

  // 4) Southern Stele & Altar Terrace (coll [-3.4, 3.4, 10.5, 14.5, 4.2])
  const altY = 0.42;
  addBox(b, -3.35, 3.35, -0.04, altY, 10.60, 14.40, TOMB_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, { x0: -1.45, x1: 1.45, z0: 14.40, z1: 15.35, yBot: 0.0, yTop: altY, steps: 3, dir: '+z', cheeks: false });
  addRoyalTortoiseStele(b, { x: -1.95, z: 12.45, y: altY, ry: 0.08, scale: 1.06 });
  addRoyalTortoiseStele(b, { x: 1.95, z: 12.45, y: altY, ry: -0.08, scale: 1.06 });
  addSangseokTable(b, { cx: 0, cz: 11.75, y: altY, halfX: 0.92, halfZ: 0.56, h: 0.78 });

  // 5) Low Weathered Granite Perimeter Park Walls (wide open southern entry)
  const wH = 1.42;
  addSolidHanokWall(b, { x0: -16.8, x1: 16.8, z0: -17.86, z1: -17.34, y: 0.0, height: wH, axis: 'x', wallHex: TOMB_PAL.graniteLight, capHex: TOMB_PAL.graniteDark });
  addSolidHanokWall(b, { x0: -16.8, x1: -4.2, z0: 17.34, z1: 17.86, y: 0.0, height: wH, axis: 'x', wallHex: TOMB_PAL.graniteLight, capHex: TOMB_PAL.graniteDark });
  addSolidHanokWall(b, { x0: 4.2, x1: 16.8, z0: 17.34, z1: 17.86, y: 0.0, height: wH, axis: 'x', wallHex: TOMB_PAL.graniteLight, capHex: TOMB_PAL.graniteDark });
  addSolidHanokWall(b, { x0: -17.86, x1: -17.34, z0: -16.9, z1: 16.9, y: 0.0, height: wH, axis: 'z', wallHex: TOMB_PAL.graniteLight, capHex: TOMB_PAL.graniteDark });
  addSolidHanokWall(b, { x0: 17.34, x1: 17.86, z0: -16.9, z1: 16.9, y: 0.0, height: wH, axis: 'z', wallHex: TOMB_PAL.graniteLight, capHex: TOMB_PAL.graniteDark });
  for (const [px, pz] of [
    [-17.60, -17.60], [17.60, -17.60],
    [-17.60, 17.60], [17.60, 17.60],
    [-3.95, 17.60], [3.95, 17.60],
  ]) {
    addWallCornerPier(b, { x: px, z: pz, y: 0.0, halfW: 0.40, height: wH + 0.16, capHex: TOMB_PAL.graniteDark });
  }

  // 6) Four Ancient Stone Garden Lanterns (warm soft glow) & Two Granite Benches
  for (const [lx, lz] of [[-5.6, 13.8], [5.6, 13.8], [-11.8, -11.4], [11.8, -11.4]]) {
    addCleanTombLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.88, glowHex: TOMB_PAL.glowSoft });
  }
  addGraniteBench(b, { x: -14.8, z: 4.5, y: 0.0, ry: Math.PI * 0.5, length: 2.1 });
  addGraniteBench(b, { x: 14.8, z: 4.5, y: 0.0, ry: -Math.PI * 0.5, length: 2.1 });

  // 7) Specimen Korean Red Pines (peak ~10.2 m) & Ancient Korean Zelkova Trees
  addGroundedPine(b, { x: -13.8, z: -13.8, y: 0.0, scale: 1.72, leanX: 0.52, leanZ: 0.28, seed: 5333 });
  addGroundedPine(b, { x: 13.8, z: -13.6, y: 0.0, scale: 1.66, leanX: -0.48, leanZ: 0.24, seed: 5347 });
  addGroundedPine(b, { x: 13.6, z: 12.6, y: 0.0, scale: 1.32, leanX: -0.40, leanZ: -0.22, seed: 5363 });
  addGroundedZelkova(b, { x: -13.6, z: 12.6, y: 0.0, scale: 1.34, seed: 5381 });
  addGroundedZelkova(b, { x: 0.0, z: -14.8, y: 0.0, scale: 1.24, seed: 5399 });

  return b;
}

// ============================================================================
// 3. Archetype Metadata & Manifest Definitions (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'royal-tomb-neung': {
    id: 'shared-kr-royal-tomb-neung',
    prefix: 'kr_royal_tomb_neung',
    name: 'Joseon Royal Tomb Sacred Axis and Jeongjagak Ritual Hall Archetype (조선 왕릉 홍살문 참도 정자각과 능침 아키타입)',
    origin: [127.175810, 37.748303],
    exR: 25,
    tcR: 27,
    near: 1600,
    pre: 320,
    ev: 640,
    emissiveNight: 1.25,
    treePrefix: '왕릉',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing UNESCO Joseon royal tombs with crimson spiked hongsalmun gate, dual-level chamdo spirit road, T-shaped jeongjagak ritual hall with closed matbae giwa roofs and glowing hanji lattice doors, flanking square bigak stele pavilion with tortoise-pedestal stele, stepped earthen terraces, 3-sided gokjang wall, hemispherical grass tumulus with granite retaining curb, sangseok spirit table, glowing jangmyeongdeung tomb lantern, mangjuseok pillars, muninseok statues, stone guardian animals, Korean red pines, and deep -7.5 m hillside skirt (est, approxFacade, approxDims).',
    build: buildRoyalTombNeung,
    makeBaseColl: () => [
      [-7.5, 7.5, -17.0, -4.5, 7.2],
      [-6.2, 6.2, 1.4, 8.2, 6.8],
      [8.2, 12.2, 2.2, 6.2, 5.2],
    ],
  },
  'royal-tomb-emperor': {
    id: 'shared-kr-royal-tomb-emperor',
    prefix: 'kr_royal_tomb_emperor',
    name: 'Imperial and Grand Ringed Korean Royal Mausoleum Archetype (황제릉 및 대형 호석 왕릉 침전과 석물 아키타입)',
    origin: [127.207986, 37.632279],
    exR: 27,
    tcR: 29,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.28,
    treePrefix: '왕릉',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean Empire and grand royal mausoleums modeled on Hongyureung and Gwaereung with wide ceremonial stone avenue, front hongsalmun gate, twin rows of sculpted stone guardian officials and animals on granite plinths, monumental 5-bay rectangular chimjeon shrine hall with closed paljak hip-and-gable giwa roof, dancheong frieze, and glowing hanji doors, grand stepped terrace with 3-sided gokjang wall, ringed imperial tumulus encircled by 12-sided byeongpungseok slabs and nanganseok stone balustrade, glowing tomb lanterns, Korean red pines, and deep -7.5 m hillside skirt (est, approxFacade, approxDims).',
    build: buildRoyalTombEmperor,
    makeBaseColl: () => [
      [-9.2, 9.2, -19.5, -4.8, 8.8],
      [-8.6, 8.6, 1.0, 8.6, 9.4],
      [-12.4, -8.4, 9.8, 17.8, 3.2],
      [8.4, 12.4, 9.8, 17.8, 3.2],
    ],
  },
  'ancient-royal-tomb': {
    id: 'shared-kr-ancient-royal-tomb',
    prefix: 'kr_ancient_royal_tomb',
    name: 'Three Kingdoms and Goryeo Monumental Royal Tumulus Park Archetype (삼국 및 고려 시대 왕릉 호석 고분과 비석 공원 아키타입)',
    origin: [129.191472, 35.845141],
    exR: 25,
    tcR: 27,
    near: 1600,
    pre: 320,
    ev: 640,
    emissiveNight: 1.22,
    treePrefix: '왕릉',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Silla, Gaya, and Goryeo royal tumulus parks with commanding grass burial mound anchored by a 16-sided dressed granite hoyeokseok retaining ring with carved pilasters, southern memorial altar with paired tortoise-pedestal steles and spirit table, circumferential flagstone viewing promenade, low weathered granite perimeter walls with open entry, glowing stone lanterns, granite benches, specimen Korean red pines and zelkova trees, and deep -7.5 m hillside skirt (est, approxFacade, approxDims).',
    build: buildAncientRoyalTomb,
    makeBaseColl: () => [
      [-10.2, 10.2, -11.5, 7.5, 8.4],
      [-3.4, 3.4, 10.5, 14.5, 4.2],
    ],
  },
};

// ============================================================================
// 4. 18 Verified Regional Royal Tomb Sites (7 neung / 5 emperor / 6 ancient)
// Strictly outside Seoul 25-gu bbox & baked chunks; >= 250 m clearance; templeName === null
// ============================================================================

const ROYAL_TOMB_SITES = [
  {
    id: 'tomb-namyangju-hongyureung',
    variant: 'royal-tomb-emperor',
    name: '남양주 홍유릉',
    enName: 'Namyangju Hongneung and Yureung Royal Tombs',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.632279,
    lon: 127.207986,
    scale: 1.04,
    ry: 0.08,
  },
  {
    id: 'tomb-namyangju-gwangneung',
    variant: 'royal-tomb-neung',
    name: '남양주 광릉',
    enName: 'Namyangju Gwangneung Royal Tomb',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.748303,
    lon: 127.175810,
    scale: 1.02,
    ry: -0.18,
  },
  {
    id: 'tomb-namyangju-sareung',
    variant: 'royal-tomb-neung',
    name: '남양주 사릉',
    enName: 'Namyangju Sareung Royal Tomb',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.645048,
    lon: 127.196197,
    scale: 0.98,
    ry: 0.24,
  },
  {
    id: 'tomb-paju-soryeongwon',
    variant: 'royal-tomb-neung',
    name: '파주 소령원',
    enName: 'Paju Soryeongwon Royal Tomb',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.778156,
    lon: 126.900837,
    scale: 0.98,
    ry: -0.32,
  },
  {
    id: 'tomb-namyangju-hwigyeongwon',
    variant: 'royal-tomb-neung',
    name: '남양주 휘경원',
    enName: 'Namyangju Hwigyeongwon Royal Tomb',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.752568,
    lon: 127.189868,
    scale: 0.98,
    ry: 0.14,
  },
  {
    id: 'tomb-paju-samneung',
    variant: 'royal-tomb-neung',
    name: '파주 삼릉',
    enName: 'Paju Samneung Royal Tombs',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.741497,
    lon: 126.828889,
    scale: 1.04,
    ry: -0.12,
  },
  {
    id: 'tomb-paju-jangneung',
    variant: 'royal-tomb-neung',
    name: '파주 장릉',
    enName: 'Paju Jangneung Royal Tomb',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.772524,
    lon: 126.709235,
    scale: 1.02,
    ry: 0.28,
  },
  {
    id: 'tomb-yangju-olleung',
    variant: 'royal-tomb-neung',
    name: '양주 온릉',
    enName: 'Yangju Olleung Royal Tomb',
    gu: '경기 양주시',
    enGu: 'Yangju, Gyeonggi',
    lat: 37.718951,
    lon: 126.948901,
    scale: 1.00,
    ry: -0.22,
  },
  {
    id: 'tomb-yeoju-nyeongneung',
    variant: 'royal-tomb-emperor',
    name: '여주 효종 영릉',
    enName: 'Yeoju Nyeongneung Royal Tomb of King Hyojong',
    gu: '경기 여주시',
    enGu: 'Yeoju, Gyeonggi',
    lat: 37.304933,
    lon: 127.611333,
    scale: 1.02,
    ry: 0.16,
  },
  {
    id: 'tomb-gyeongju-muyeol',
    variant: 'royal-tomb-emperor',
    name: '경주 태종무열왕릉',
    enName: 'Gyeongju Tomb of King Taejong Muyeol',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.825134,
    lon: 129.188548,
    scale: 1.02,
    ry: -0.25,
  },
  {
    id: 'tomb-gyeongju-kimyusin',
    variant: 'ancient-royal-tomb',
    name: '경주 김유신묘',
    enName: 'Gyeongju Tomb of General Kim Yu-sin',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.845141,
    lon: 129.191472,
    scale: 1.02,
    ry: 0.34,
  },
  {
    id: 'tomb-gyeongju-munmu-igyeondae',
    variant: 'ancient-royal-tomb',
    name: '경주 문무대왕릉 이견대 전망공원',
    enName: 'Gyeongju King Munmu Tomb Igyeondae Outlook Park',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.744279,
    lon: 129.483840,
    scale: 0.98,
    ry: 1.15,
  },
  {
    id: 'tomb-gyeongju-heungdeok',
    variant: 'royal-tomb-emperor',
    name: '경주 흥덕왕릉',
    enName: 'Gyeongju Tomb of King Heungdeok',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 36.019039,
    lon: 129.207525,
    scale: 1.00,
    ry: 0.18,
  },
  {
    id: 'tomb-gyeongju-wonseong',
    variant: 'royal-tomb-emperor',
    name: '경주 원성왕릉 괘릉',
    enName: 'Gyeongju Tomb of King Wonseong (Gwaereung)',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.758790,
    lon: 129.320295,
    scale: 1.04,
    ry: -0.14,
  },
  {
    id: 'tomb-gyeongju-seondeok',
    variant: 'ancient-royal-tomb',
    name: '경주 선덕여왕릉',
    enName: 'Gyeongju Tomb of Queen Seondeok',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.823481,
    lon: 129.242388,
    scale: 1.02,
    ry: -0.28,
  },
  {
    id: 'tomb-gimhae-suro-queen',
    variant: 'ancient-royal-tomb',
    name: '김해 수로왕비릉',
    enName: 'Gimhae Tomb of Queen Heo Hwang-ok',
    gu: '경남 김해시',
    enGu: 'Gimhae, Gyeongnam',
    lat: 35.244250,
    lon: 128.877472,
    scale: 1.00,
    ry: 0.22,
  },
  {
    id: 'tomb-ganghwa-hongneung',
    variant: 'ancient-royal-tomb',
    name: '강화 고려 홍릉',
    enName: 'Ganghwa Goryeo Hongneung Royal Tomb',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.739807,
    lon: 126.445600,
    scale: 0.98,
    ry: -0.36,
  },
  {
    id: 'tomb-gyeongju-jindeok',
    variant: 'ancient-royal-tomb',
    name: '경주 진덕여왕릉',
    enName: 'Gyeongju Tomb of Queen Jindeok',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.886935,
    lon: 129.201662,
    scale: 1.00,
    ry: 0.12,
  },
];

function scaleColl(boxes, scale) {
  return boxes.map(([x0, x1, z0, z1, h]) => [
    +(x0 * scale).toFixed(2),
    +(x1 * scale).toFixed(2),
    +(z0 * scale).toFixed(2),
    +(z1 * scale).toFixed(2),
    +(h * scale).toFixed(2),
  ]);
}

function sampleDemBatched(ptsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < ptsXZ.length; i += DEM_BATCH_SIZE) {
    const chunk = ptsXZ.slice(i, i + DEM_BATCH_SIZE);
    out.push(...sampleDemPoints(chunk, cacheDir));
  }
  return out;
}

function resolveClearedCoord(site, externalHeroes, acceptedSites, bakedChunks, distM, minClearM = MIN_CLEARANCE_M) {
  const isClearChunk = (lat, lon) => {
    const [sx, sz] = latLonToXZ(lat, lon, REPO_ROOT);
    const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
    return !Object.prototype.hasOwnProperty.call(bakedChunks, ck);
  };
  const nearestDist = (lat, lon) => {
    let minD = Infinity;
    let minId = null;
    for (const h of externalHeroes) {
      const d = distM(lat, lon, h.lat, h.lon);
      if (d < minD) { minD = d; minId = h.id; }
    }
    for (const o of acceptedSites) {
      const d = distM(lat, lon, o.lat, o.lon);
      if (d < minD) { minD = d; minId = o.id; }
    }
    return { minD, minId };
  };

  const initial = nearestDist(site.lat, site.lon);
  if (initial.minD >= minClearM && !isInsideSeoul25Gu(site.lat, site.lon) && isClearChunk(site.lat, site.lon)) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      if (isInsideSeoul25Gu(cLat, cLon) || !isClearChunk(cLat, cLon)) continue;
      const chk = nearestDist(cLat, cLon);
      if (chk.minD >= minClearM) {
        return {
          lat: +cLat.toFixed(6),
          lon: +cLon.toFixed(6),
          nearestDist: chk.minD,
          nearestId: chk.minId,
          nudgedM: r,
        };
      }
    }
  }
  throw new Error(`${site.id}: unable to achieve >= ${minClearM} m clearance (nearest ${initial.minId} at ${initial.minD.toFixed(1)} m)`);
}

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const manifestJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const bakedChunks = manifestJson.chunks || {};
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(ROYAL_TOMB_SITES.map(s => s.id));
  const ownNames = new Set(ROYAL_TOMB_SITES.map(s => s.name));
  // Exclude own IDs so the generator stays strictly idempotent before and after integration.
  const externalHeroes = allHeroes.filter(h => !ownIds.has(h.id));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

  // 1) Build the 3 shared reusable GLB archetypes and write their CC-BY-SA-4.0 manifests.
  const archStats = {};
  const archetypeCatalog = [];
  for (const [variant, spec] of Object.entries(ARCHETYPES)) {
    const builder = spec.build();
    const glbRel = `models/heroes/${spec.id}.glb`;
    const outPath = path.join(REPO_ROOT, 'public', glbRel);
    const stat = await exportHeritageGlb(builder, { prefix: spec.prefix, outPath });
    stat.bytes = await packLeanGlb(outPath);
    if (stat.bytes >= 100 * 1024) {
      throw new Error(`${spec.id}: quantized GLB size ${stat.bytes} B exceeds 100 KB budget`);
    }
    if (stat.drawCalls !== 2) {
      throw new Error(`${spec.id}: expected 2 draw calls, got ${stat.drawCalls}`);
    }
    if (stat.minY > -7.0) {
      throw new Error(`${spec.id}: minY=${stat.minY} must be <= -7.0 m`);
    }

    const baseHeight = +stat.maxY.toFixed(2);
    const halfDiag = Math.hypot(stat.spanX, stat.spanZ) / 2;
    const baseColl = spec.makeBaseColl(baseHeight);

    archStats[variant] = {
      ...spec,
      glbRel,
      stat,
      baseHeight,
      halfDiag,
      baseColl,
    };

    const manifestRel = `contributions/assets/${spec.id}.json`;
    const manifestDoc = {
      id: spec.id,
      kind: 'landmark',
      name: spec.name,
      files: [glbRel],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: spec.origin,
      notes: spec.notes,
    };
    const manifestPath = path.join(REPO_ROOT, manifestRel);
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifestDoc, null, 2) + '\n', 'utf8');

    archetypeCatalog.push({
      variant,
      id: spec.id,
      glb: glbRel,
      manifest: manifestRel,
      triangles: stat.triangles,
      bytes: stat.bytes,
      drawCalls: stat.drawCalls,
      baseHeight,
      minY: +stat.minY.toFixed(2),
      footprint: [+stat.spanX.toFixed(2), +stat.spanZ.toFixed(2)],
    });
  }

  // 2) Resolve >= 250 m clearance against world-static.json heroLandmarks and sibling sites.
  const resolvedSites = [];
  for (const s of ROYAL_TOMB_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" falsely triggers bell-core templeName()`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, bakedChunks, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for center + all 4 rotated footprint corners per site.
  fs.mkdirSync(DEM_CACHE, { recursive: true });
  const samplePtsXZ = [];
  for (const s of resolvedSites) {
    const arch = archStats[s.variant];
    const [cx, cz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    const hx = (arch.stat.spanX * 0.5) * s.scale;
    const hz = (arch.stat.spanZ * 0.5) * s.scale;
    const cosR = Math.cos(s.ry);
    const sinR = Math.sin(s.ry);
    samplePtsXZ.push([cx, cz]);
    for (const [lx, lz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
      samplePtsXZ.push([cx + lx * cosR + lz * sinR, cz - lx * sinR + lz * cosR]);
    }
  }
  const allDemYs = sampleDemBatched(samplePtsXZ, DEM_CACHE);

  // 4) Validate IDs, Korean/English names, baked chunks, gu consistency, DEM corner burial, and emit catalog.
  const landmarks = [];
  const siteSummary = [];
  const externalIds = new Set(externalHeroes.map(h => h.id));
  const externalNames = new Set(externalHeroes.map(h => h.name));
  const externalEnNames = new Set(Object.entries(enJson).filter(([k]) => !ownNames.has(k)).map(([, v]) => v));
  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();

  for (let i = 0; i < resolvedSites.length; i++) {
    const s = resolvedSites[i];
    const arch = archStats[s.variant];
    if (!arch) throw new Error(`Unknown variant "${s.variant}" for ${s.id}`);
    if (isInsideSeoul25Gu(s.lat, s.lon)) throw new Error(`${s.id}: inside Seoul 25-gu bounding box`);
    const [sx, sz] = samplePtsXZ[i * 5];
    const ckComma = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
    if (Object.prototype.hasOwnProperty.call(bakedChunks, ckComma)) {
      throw new Error(`${s.id}: lands inside baked Seoul chunk ${ckComma}`);
    }
    if (externalIds.has(s.id) || seenIds.has(s.id)) throw new Error(`Duplicate landmark ID: ${s.id}`);
    if (externalNames.has(s.name) || seenNames.has(s.name)) throw new Error(`Duplicate Korean name: ${s.name}`);
    if (externalEnNames.has(s.enName) || seenEnNames.has(s.enName)) throw new Error(`Duplicate English name: ${s.enName}`);
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const demY = allDemYs[i * 5];
    const cornerYs = allDemYs.slice(i * 5 + 1, i * 5 + 5);
    if (!Number.isFinite(demY) || cornerYs.some(v => !Number.isFinite(v))) {
      throw new Error(`Invalid DEM elevation for ${s.id}`);
    }
    const maxCornerDrop = Math.max(0, ...cornerYs.map(cy => demY - cy));

    // Size yOff so every site's 4 corners stay buried (yOff + minY * scale <= -maxCornerDrop - 0.5)
    let yOff = -1.5;
    const minSkirtWorld = yOff + arch.stat.minY * s.scale;
    if (minSkirtWorld > -maxCornerDrop - 0.5) {
      yOff = -Math.ceil((maxCornerDrop + 0.6 + arch.stat.minY * s.scale) * 4) / 4;
    }
    if (yOff + arch.stat.minY * s.scale > -maxCornerDrop - 0.5) {
      throw new Error(`${s.id}: corner drop ${maxCornerDrop.toFixed(2)} m exceeds skirt burial ${(yOff + arch.stat.minY * s.scale).toFixed(2)} m`);
    }

    for (let j = 0; j < resolvedSites.length; j++) {
      if (i === j) continue;
      const d = distM(s.lat, s.lon, resolvedSites[j].lat, resolvedSites[j].lon);
      if (d < MIN_CLEARANCE_M) {
        throw new Error(`${s.id}: too close to sibling ${resolvedSites[j].id} (${d.toFixed(1)} m < ${MIN_CLEARANCE_M} m)`);
      }
    }

    if (Object.prototype.hasOwnProperty.call(enJson, s.gu) && enJson[s.gu] !== s.enGu) {
      throw new Error(`${s.id}: enGu "${s.enGu}" conflicts with existing en.json "${enJson[s.gu]}" for "${s.gu}"`);
    }

    const scaledH = +(arch.baseHeight * s.scale).toFixed(2);
    const scaledHalfDiag = arch.halfDiag * s.scale;
    const metaR = Math.ceil(scaledHalfDiag) + 1;
    const exclusionRadius = arch.exR;
    const coll = scaleColl(arch.baseColl, s.scale);
    const tcLabel = `${arch.treePrefix} ${s.name}`;

    landmarks.push({
      category: 'joseon-royal-tombs',
      variant: s.variant,
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: scaledH,
        exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: +demY.toFixed(2),
      meta: {
        id: s.id,
        r: metaR,
        far: false,
        near: arch.near,
        pre: arch.pre,
        ev: arch.ev,
        approxFacade: true,
        approxDims: true,
        emissiveNight: arch.emissiveNight,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff,
      },
      treeClear: [s.lat, s.lon, arch.tcR, tcLabel],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    siteSummary.push({
      id: s.id,
      variant: s.variant,
      scale: s.scale,
      ry: s.ry,
      demY: +demY.toFixed(2),
      maxDrop: +maxCornerDrop.toFixed(2),
      yOff,
      h: scaledH,
      exR: exclusionRadius,
      nearestM: Math.round(s.nearestDist),
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/joseon-royal-tombs.json');
  const catalogDoc = {
    catalog: 'reusable-kr-joseon-royal-tombs',
    batch: 'reusable-kr-joseon-royal-tombs',
    testFile: 'tests/reusable-kr-joseon-royal-tombs.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-joseon-royal-tombs] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-joseon-royal-tombs] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/joseon-royal-tombs.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
