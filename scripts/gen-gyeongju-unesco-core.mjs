// Procedural GLB + manifest + batch generator for Round 5 Wave G4:
// Gyeongju Historic Areas UNESCO World Heritage Core Complexes (3 bespoke sites):
// 1. gyeongju-daereungwon-cheonmachong (Gyeongju Daereungwon Cheonmachong & Hwangnamdaechong Park)
// 2. gyeongju-hwangryongsa-site (Gyeongju Hwangnyongsa Nine-story Pagoda Site Park)
// 3. gyeongju-poseokjeong (Gyeongju Poseokjeong Water Channel & Pine Park)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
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
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_unesco_gyeongju');
const DEM_BATCH_SIZE = 6;

const GJ_PAL = Object.freeze({
  graniteBright: '#c2bbb0',
  graniteLight: '#b3aca0',
  graniteMid: '#9c9589',
  graniteDark: '#827b70',
  graniteDeep: '#6a645a',
  gravelPale: '#cec6b6',
  gravelWarm: '#c2b8a5',
  flagstone: '#b6afa2',
  plasterWarm: '#e2dacb',
  plasterShade: '#d2c9b8',
  sillaEarth: '#c2ae8f',
  sillaBrick: '#8d533e',
  hanokPine: '#8e5d34',
  hanokCrimson: '#8c3326',
  hanokDark: '#4c3423',
  maruLight: '#9f7042',
  giwaDark: '#2e343d',
  giwaMid: '#3a414c',
  giwaRidge: '#22272f',
  giwaFascia: '#d5d0c4',
  slateDark: '#3c4148',
  bronzeDark: '#47423c',
  steelDark: '#363a40',
  cedarLight: '#a66e3d',
  cedarMid: '#8a5931',
  lawnShade: '#3d5628',
  lawnMid: '#516f35',
  lawnSun: '#688643',
  mossLawn: '#47632f',
  soilDark: '#5b4b3c',
  waterDeep: '#1e434e',
  waterMid: '#2a5864',
  waterEdge: '#3b6e78',
  glassWarm: '#7a8a90',
  glowWarm: '#fce29c',
  glowSoft: '#f5d488',
  magnoliaShade: '#d8d0c7',
  magnoliaMid: '#f2ece3',
  magnoliaSun: '#fcfaf5',
});

// ============================================================================
// Shared Watertight Architectural & Landscape Helpers (12-Point Audit Clean)
// ============================================================================

function makeLocalXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addLocalBox(b, xf, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = BUCKET.MATTE, opts = {}) {
  const xa = Math.min(lx0, lx1);
  const xb = Math.max(lx0, lx1);
  const ya = Math.min(y0, y1);
  const yb = Math.max(y0, y1);
  const za = Math.min(lz0, lz1);
  const zb = Math.max(lz0, lz1);
  const p00 = xf(xa, ya, zb);
  const p10 = xf(xb, ya, zb);
  const p11 = xf(xb, yb, zb);
  const p01 = xf(xa, yb, zb);
  const q00 = xf(xb, ya, za);
  const q10 = xf(xa, ya, za);
  const q11 = xf(xa, yb, za);
  const q01 = xf(xb, yb, za);
  b.pushQuad(bucket, p00, p10, p11, p01, hex);
  b.pushQuad(bucket, q00, q10, q11, q01, hex);
  b.pushQuad(bucket, p10, q00, q01, p11, hex);
  b.pushQuad(bucket, q10, p00, p01, q11, hex);
  if (opts.top !== false) b.pushQuad(bucket, p01, p11, q01, q11, hex);
  if (opts.bottom) b.pushQuad(bucket, q10, q00, p10, p00, hex);
}

function addLocalTaperedBox(b, xf, bx0, bx1, bz0, bz1, tx0, tx1, tz0, tz1, y0, y1, hex, topCap = true, botCap = false) {
  const p00 = xf(bx0, y0, bz1);
  const p10 = xf(bx1, y0, bz1);
  const p11 = xf(tx1, y1, tz1);
  const p01 = xf(tx0, y1, tz1);
  const q00 = xf(bx1, y0, bz0);
  const q10 = xf(bx0, y0, bz0);
  const q11 = xf(tx0, y1, tz0);
  const q01 = xf(tx1, y1, tz0);
  b.pushQuad(BUCKET.MATTE, p00, p10, p11, p01, hex);
  b.pushQuad(BUCKET.MATTE, q00, q10, q11, q01, hex);
  b.pushQuad(BUCKET.MATTE, p10, q00, q01, p11, hex);
  b.pushQuad(BUCKET.MATTE, q10, p00, p01, q11, hex);
  if (topCap) b.pushQuad(BUCKET.MATTE, p01, p11, q01, q11, hex);
  if (botCap) b.pushQuad(BUCKET.MATTE, q10, q00, p10, p00, hex);
}

/**
 * Flush ceremonial granite steps starting directly at yBot = 0.0 (zero slits).
 * Supports dir: '+z', '-z', '+x', '-x'.
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.60, steps = 3,
  dir = '+z',
  stepHex = GJ_PAL.graniteBright,
  altHex = GJ_PAL.graniteLight,
  cheekHex = GJ_PAL.graniteDark,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  if (dir === '+z' || dir === '-z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy1 = yBot + rise * f1;
      const szA = dir === '+z' ? z1 - depth * f1 : z0 + depth * f0;
      const szB = dir === '+z' ? z1 - depth * f0 : z0 + depth * f1;
      addBox(b, x0, x1, yBot, sy1, szA, szB, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.36 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.36;
        addBox(b, cx0, cx1, yBot, yTop + 0.14, z0 - (dir === '-z' ? 0.06 : 0), z1 + (dir === '+z' ? 0.06 : 0), cheekHex, BUCKET.MATTE);
      }
    }
    return;
  }
  const depth = x1 - x0;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sxA = dir === '-x' ? x0 + depth * f0 : x1 - depth * f1;
    const sxB = dir === '-x' ? x0 + depth * f1 : x1 - depth * f0;
    addBox(b, sxA, sxB, yBot, sy1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
  }
  if (cheeks) {
    for (const sz of [-1, 1]) {
      const cz0 = sz < 0 ? z0 - 0.34 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.34;
      addBox(b, x0 - (dir === '-x' ? 0.06 : 0), x1 + (dir === '+x' ? 0.06 : 0), yBot, yTop + 0.14, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof with triangulated-chord
 * meshTopY(x, z) and meshBotY(x, z) sampling (reused from Wave F proven helper).
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.36, ridgeLift = 0.18,
  roofThick = 0.32,
  xSegs = 2, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = GJ_PAL.giwaDark,
  tileHexB = GJ_PAL.giwaMid,
  soffitHex = GJ_PAL.hanokDark,
  fasciaHex = GJ_PAL.giwaFascia,
  gableHex = GJ_PAL.plasterWarm,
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
  const evalTriY = (tris, wx, wz, mode) => {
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
  };
  const meshTopY = (wx, wz) => evalTriY(topTris, wx, wz, 'min') ?? roofTopY(wx - cx, Math.abs(wz - cz));
  const meshBotY = (wx, wz) => evalTriY(botTris, wx, wz, 'max') ?? roofBotY(wx - cx, Math.abs(wz - cz));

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
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), GJ_PAL.giwaDark);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), GJ_PAL.giwaDark);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), GJ_PAL.giwaDark);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), GJ_PAL.giwaDark);
    }
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.10, GJ_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.10, GJ_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.12, GJ_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.12, GJ_PAL.giwaRidge, BUCKET.MATTE);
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
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.15, GJ_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.30);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.08);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.15, cx + lx + 0.15, base - 0.08, chimiTop, cz - 0.14, cz + 0.14, GJ_PAL.giwaDark, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Compute exact safe column top Y by sampling all 4 corners on triangulated paljak roof.
 * Guarantees >= +20 mm soffit embed and >= +40 mm clearance below outer roof tiles.
 */
function sampleRoofColumnTop(roof, x, z, halfW, halfD) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [dx, dz] of [[-halfW, -halfD], [halfW, -halfD], [-halfW, halfD], [halfW, halfD]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(x + dx, z + dz));
    minTop = Math.min(minTop, roof.meshTopY(x + dx, z + dz));
  }
  const mid = (maxSoff + minTop) * 0.5;
  const colTop = Math.min(minTop - 0.05, Math.max(maxSoff + 0.03, mid));
  if (colTop - maxSoff < 0.025 || minTop - colTop < 0.045) {
    throw new Error(
      `Roof column embed/clearance violation at (${x.toFixed(2)}, ${z.toFixed(2)}): `
      + `embed=${((colTop - maxSoff) * 1000).toFixed(1)}mm, clearTop=${((minTop - colTop) * 1000).toFixed(1)}mm`
    );
  }
  return { colTop, maxSoff, minTop };
}

/**
 * Solid 3D Anchored Window / Exhibition Facade Assembly (ZERO 2-tri open quads!).
 */
function addSolidCurtainWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 3,
  floors = 1,
  mullionHex = GJ_PAL.hanokPine,
  spandrelHex = GJ_PAL.hanokDark,
  glassHex = GJ_PAL.glassWarm,
  glowHex = GJ_PAL.glowWarm,
  litMask = null,
  mullionProj = 0.18,
  spandrelProj = 0.12,
  mullionHalfW = 0.075,
  spandrelH = 0.24,
  addFrameTopBot = true,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = true, withTop = true) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = { top: withTop, bottom: withBottom };
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.022, 0.034, glassHex, BUCKET.MATTE, false, false);

  if (addFrameTopBot) {
    pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.07, y0 + 0.07, -0.048, spandrelProj, mullionHex, BUCKET.MATTE, true, true);
    pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.07, y1 + 0.07, -0.048, spandrelProj, mullionHex, BUCKET.MATTE, true, true);
  }
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    if (f > 0) {
      pushSlab(u0 + 0.08, u1 - 0.08, fy0 - spandrelH * 0.5, fy0 + spandrelH * 0.5, -0.048, spandrelProj, spandrelHex, BUCKET.MATTE, true, true);
    }
    const gBot = f === 0 ? fy0 + 0.16 : fy0 + spandrelH * 0.5 + 0.10;
    const gTop = f === floors - 1 ? fy1 - 0.16 : fy1 - spandrelH * 0.5 - 0.10;
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : true;
      if (lit && gTop > gBot + 0.18) {
        const bu0 = u0 + i * bayW + mullionHalfW + 0.055;
        const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.055;
        if (bu1 > bu0 + 0.14) {
          pushSlab(bu0, bu1, gBot, gTop, 0.010, 0.068, glowHex, BUCKET.GLOW, false, false);
        }
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.074, mullionProj, mullionHex, BUCKET.MATTE, false, true);
  }
}

/**
 * Solid watertight Gyeongju Silla earthen-and-stone tile-capped perimeter wall (doldam).
 * Supports skipFirstPost / skipLastPost so joined corners share one pier with ZERO duplicate geometry.
 */
function addSillaTileWall(b, {
  x0, z0, x1, z1, y = 0,
  height = 1.60, thick = 0.50,
  skipFirstPost = false, skipLastPost = false,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (!Number.isFinite(len) || len < 0.4) return;
  const ry = Math.atan2(-dz, dx);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const xf = makeLocalXf(cx, cz, ry);
  const hl = len * 0.5;
  const ht = thick * 0.5;

  const yPlinth = y + 0.42;
  const yWallTop = y + height - 0.30;
  const yPeak = y + height;

  const pierHW = ht + 0.10;
  const bodyL0 = -hl + (skipFirstPost ? pierHW : pierHW - 0.04);
  const bodyL1 = hl - (skipLastPost ? pierHW : pierHW - 0.04);

  addLocalBox(b, xf, bodyL0, bodyL1, y, yPlinth, -ht - 0.04, ht + 0.04, GJ_PAL.graniteDark, BUCKET.MATTE);
  addLocalBox(b, xf, bodyL0, bodyL1, yPlinth, yWallTop, -ht, ht, GJ_PAL.sillaEarth, BUCKET.MATTE);

  const capW = ht + 0.18;
  const capL0 = -hl + pierHW + 0.085;
  const capL1 = hl - pierHW - 0.085;
  if (capL1 > capL0 + 0.1) {
    addLocalTaperedBox(b, xf, capL0, capL1, -capW, capW, capL0 + 0.04, capL1 - 0.04, -0.08, 0.08, yWallTop, yPeak, GJ_PAL.giwaDark, true, true);
  }

  const addEndPier = lx => {
    addLocalBox(b, xf, lx - pierHW, lx + pierHW, y, yWallTop + 0.05, -pierHW, pierHW, GJ_PAL.graniteMid, BUCKET.MATTE);
    addLocalTaperedBox(b, xf, lx - pierHW - 0.10, lx + pierHW + 0.10, -pierHW - 0.10, pierHW + 0.10, lx - 0.12, lx + 0.12, -0.12, 0.12, yWallTop + 0.05, yPeak + 0.08, GJ_PAL.giwaDark, true, true);
  };
  if (!skipFirstPost) addEndPier(-hl);
  if (!skipLastPost) addEndPier(hl);
}

/**
 * Clean Silla Square Granite Garden Lantern (banghyeong seokdeung, lean watertight build).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.86 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, 0);
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, GJ_PAL.graniteDark, BUCKET.MATTE);
  addTaperedBox(b, x - 0.36 * s, x + 0.36 * s, z - 0.36 * s, z + 0.36 * s, x - 0.16 * s, x + 0.16 * s, z - 0.16 * s, z + 0.16 * s, y + 0.22 * s, y + 0.56 * s, GJ_PAL.graniteMid, true);
  addPillar(b, x - 0.15 * s, x + 0.15 * s, y + 0.54 * s, y + 1.46 * s, z - 0.15 * s, z + 0.15 * s, GJ_PAL.graniteLight, BUCKET.MATTE);
  addLocalTaperedBox(b, xf, -0.17 * s, 0.17 * s, -0.17 * s, 0.17 * s, -0.38 * s, 0.38 * s, -0.38 * s, 0.38 * s, y + 1.44 * s, y + 1.68 * s, GJ_PAL.graniteBright, true, true);
  // Glowing firebox + 4 solid stone corner mullions (36 mm proud of firebox faces, embedded into tray & cap)
  addPillar(b, x - 0.18 * s, x + 0.18 * s, y + 1.66 * s, y + 2.20 * s, z - 0.18 * s, z + 0.18 * s, GJ_PAL.glowWarm, BUCKET.GLOW);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * 0.18 * s;
      const mz = z + sz * 0.18 * s;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.66 * s, y + 2.20 * s, mz - 0.042 * s, mz + 0.042 * s, GJ_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  // Closed solid stone pagoda cap + finial (embedded into cap top)
  addBox(b, x - 0.48 * s, x + 0.48 * s, y + 2.18 * s, y + 2.28 * s, z - 0.48 * s, z + 0.48 * s, GJ_PAL.graniteDark, BUCKET.MATTE, { top: false, bottom: true });
  addTaperedBox(b, x - 0.48 * s, x + 0.48 * s, z - 0.48 * s, z + 0.48 * s, x - 0.12 * s, x + 0.12 * s, z - 0.12 * s, z + 0.12 * s, y + 2.28 * s, y + 2.64 * s, GJ_PAL.graniteLight, true);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.62 * s, y1: y + 2.86 * s, r0: 0.11 * s, r1: 0.0, sides: 4, hex: GJ_PAL.graniteBright, capTop: false });
}

/**
 * Compact Granite Heritage Park Bollard Lamp (zero Z-fighting, warm glowing head).
 */
function addGraniteBollardLamp(b, { x = 0, z = 0, y = 0, height = 1.08 } = {}) {
  addBox(b, x - 0.16, x + 0.16, y, y + 0.12, z - 0.16, z + 0.16, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.11, x + 0.11, y + 0.10, y + height - 0.28, z - 0.11, z + 0.11, GJ_PAL.graniteMid, BUCKET.MATTE, { top: true });
  addPillar(b, x - 0.085, x + 0.085, y + height - 0.295, y + height - 0.065, z - 0.085, z + 0.085, GJ_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.15, x + 0.15, y + height - 0.08, y + height, z - 0.15, z + 0.15, GJ_PAL.giwaDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded park bench (solid granite slab or timber/steel with embedded backrest).
 */
function addParkBenchSolid(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'granite' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.25, 0.25, GJ_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, GJ_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, GJ_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.82, -0.30, -0.22, GJ_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.23, 0.23, GJ_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.79, -0.24, -0.15, GJ_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Solid 3D Heritage Interpretive Sign Stand (ZERO 2-tri open quads!).
 * Recessed display plate embeds 20 mm into bronze frame housing, proud by 28 mm.
 */
function addSolidInfoStand(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.76, 0.76, y, y + 0.16, -0.24, 0.24, GJ_PAL.graniteDark, BUCKET.MATTE);
  for (const sx of [-0.44, 0.44]) {
    addLocalBox(b, xf, sx - 0.05, sx + 0.05, y + 0.14, y + 0.94, -0.05, 0.05, GJ_PAL.bronzeDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -0.70, 0.70, y + 0.92, y + 1.70, -0.075, 0.075, GJ_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -0.60, 0.60, y + 1.00, y + 1.62, -0.105, 0.105, GJ_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -0.76, 0.76, y + 1.70, y + 1.80, -0.14, 0.14, GJ_PAL.giwaDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Continuous multi-ring 4-sided tapered tube with exact shared ring vertices (0.00 mm joint gap).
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
 * Grounded Silla Korean Red Pine (sonamu): single continuous gnarled leaning trunk penetrating deeply
 * into central crown blob + 2 crooked limbs penetrating lateral needle pads (0.00 mm gap).
 */
function addGroundedRedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0,
  leanX = 0.45, leanZ = 0.25, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.10, z];
  const pMid = [x + leanX * 0.45 * s, y + 2.25 * s, z + leanZ * 0.42 * s];
  const pCrown = [x + leanX * 1.00 * s, y + 5.15 * s, z + leanZ * 0.92 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.24 * s },
      { pos: pMid, r: 0.17 * s },
      { pos: pCrown, r: 0.135 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.14 * s, z: pCrown[2],
    rx: 1.88 * s, ry: 0.86 * s, rz: 1.76 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 1.2;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.56 * s, y + 2.85 * s, z + leanZ * 0.52 * s];
  const pB2 = [x + leanX * 0.80 * s, y + 3.95 * s, z + leanZ * 0.74 * s];
  const branches = [
    { from: pB1, dx: 1.48, dy: 0.95, dz: 0.58, rx: 1.54, ry: 0.70, rz: 1.42 },
    { from: pB2, dx: -1.36, dy: 0.52, dz: -0.54, rx: 1.44, ry: 0.66, rz: 1.34 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.092 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 37 + i * 29,
    });
  }
}

/**
 * Grounded Park Tree (zelkova, magnolia photo tree, or cherry blossom).
 * Main trunk penetrates deep into central crown interior; every branch penetrates its lateral blob.
 */
function addGroundedParkTree(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
  palette = 'zelkova', limbsCount = 2,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const palMap = {
    zelkova: { bark: '#5b4f42', shade: PALETTE.zelkovaShade, mid: PALETTE.zelkovaMid, sun: PALETTE.zelkovaSun },
    magnolia: { bark: '#5d5247', shade: GJ_PAL.magnoliaShade, mid: GJ_PAL.magnoliaMid, sun: GJ_PAL.magnoliaSun },
    cherry: { bark: '#4a3833', shade: PALETTE.cherryPinkShade, mid: PALETTE.cherryPinkMid, sun: PALETTE.cherryPinkSun },
  };
  const pal = palMap[palette] || palMap.zelkova;

  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.10, y1: y + 4.45 * s, r0: 0.26 * s, r1: 0.12 * s, sides: 5, hex: pal.bark });

  addBlob(b, {
    x, y: y + 4.65 * s, z,
    rx: 2.15 * s, ry: 1.25 * s, rz: 2.05 * s,
    shadeHex: pal.shade, midHex: pal.mid, sunHex: pal.sun,
    jit: 0.12, sub: 0, flattenBottom: 0.68, seed: seed + 19,
  });

  const a0 = rng() * Math.PI * 2;
  const pFork = [x, y + 2.25 * s, z];
  const nLimbs = Math.max(2, Math.min(3, limbsCount));
  for (let i = 0; i < nLimbs; i++) {
    const a = a0 + (i / nLimbs) * Math.PI * 2;
    const dist = (1.35 + (i % 2) * 0.18) * s;
    const tip = [
      pFork[0] + Math.cos(a) * dist,
      pFork[1] + (1.42 + (i % 2) * 0.15) * s,
      pFork[2] + Math.sin(a) * dist,
    ];
    addStrut(b, pFork, tip, 0.10 * s, pal.bark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.12 * s, z: tip[2],
      rx: 1.52 * s, ry: 0.94 * s, rz: 1.46 * s,
      shadeHex: pal.shade, midHex: pal.mid, sunHex: pal.sun,
      jit: 0.12, sub: 0, flattenBottom: 0.68, seed: seed + 53 + i * 31,
    });
  }
}

// ============================================================================
// Site 1: gyeongju-daereungwon-cheonmachong.glb
// Gyeongju Daereungwon Cheonmachong & Hwangnamdaechong Royal Tumulus Park
// Footprint: 41.0 x 37.0 m (+ batter -> ~41.9 x 37.9 m) | h ~ 12.60 m | minY = -6.20 m
// ============================================================================

async function buildDaereungwon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.85, 0.68, 0.34],
    seed: 5401,
  });

  // 1) Closed Terrain Plinth Skirt (topSurface: true, minY = -6.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.5, x1: 20.5, z0: -18.5, z1: 18.5,
    topY: 0.0, skirtDepth: 6.2,
    topHex: GJ_PAL.lawnMid, sideHex: '#7d776d', copingHex: GJ_PAL.graniteMid,
    batter: 0.45, courses: 2, topSurface: true,
  });

  // 2) Solid Ground Walkways & Central Photo Clearing (strictly non-overlapping, seated flush at y = 0.0)
  addBox(b, -3.4, 3.4, 0.0, 0.05, 12.2, 18.4, GJ_PAL.gravelPale, BUCKET.MATTE);
  addBox(b, -12.6, 12.8, 0.0, 0.05, 8.8, 12.2, GJ_PAL.gravelPale, BUCKET.MATTE);
  addBox(b, -3.2, 3.2, 0.0, 0.05, 0.8, 8.8, GJ_PAL.gravelWarm, BUCKET.MATTE);
  addBox(b, 3.4, 10.6, 0.0, 0.05, 5.2, 8.8, GJ_PAL.flagstone, BUCKET.MATTE);
  // Granite walkway edging curbs (clean 20 mm masonry joint at corners -> 0 non-manifold edges)
  addBox(b, -3.66, -3.40, 0.0, 0.11, 12.2, 17.6, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 3.40, 3.66, 0.0, 0.11, 12.2, 17.6, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -12.6, -3.68, 0.0, 0.11, 12.2, 12.46, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 3.68, 12.8, 0.0, 0.11, 12.2, 12.46, GJ_PAL.graniteLight, BUCKET.MATTE);

  // 3) Hwangnamdaechong (Iconic Double-Humped Gourd-Shaped Twin Royal Mound, Peak 12.60 m)
  addTumulusMound(b, {
    x: -8.8, z: -7.6, y: 0.0,
    rx: 8.5, rz: 8.1, h: 12.60,
    exponent: 0.72, segs: 14, rings: 4,
    baseCurb: false, sink: 0.25,
    grassHex: GJ_PAL.lawnMid, sunHex: GJ_PAL.lawnSun, shadeHex: GJ_PAL.lawnShade,
    seed: 5411,
  });
  addTumulusMound(b, {
    x: -7.9, z: 0.4, y: 0.0,
    rx: 7.5, rz: 7.1, h: 10.50,
    exponent: 0.72, segs: 14, rings: 4,
    baseCurb: false, sink: 0.25,
    grassHex: '#557438', sunHex: '#6c8b46', shadeHex: GJ_PAL.lawnShade,
    seed: 5412,
  });
  // Ceremonial offering granite table (honryuseok) at the south foot of Hwangnamdaechong
  addBox(b, -9.2, -6.6, 0.0, 0.34, 7.6, 8.6, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -8.9, -6.9, 0.34, 0.72, 7.8, 8.4, GJ_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -9.3, -6.5, 0.72, 0.90, 7.5, 8.7, GJ_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // 4) Cheonmachong (East Grand Royal Tomb with Arched Stone-and-Timber Exhibition Entrance Portal)
  addTumulusMound(b, {
    x: 9.0, z: -2.2, y: 0.0,
    rx: 8.6, rz: 8.4, h: 10.20,
    exponent: 0.74, segs: 14, rings: 4,
    baseCurb: false, sink: 0.25,
    grassHex: GJ_PAL.lawnMid, sunHex: GJ_PAL.lawnSun, shadeHex: GJ_PAL.lawnShade,
    seed: 5413,
  });
  const vx = 7.0;
  addBox(b, vx - 2.6, vx + 2.6, 0.0, 0.14, 4.6, 7.4, GJ_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, vx - 2.35, vx + 2.35, 0.12, 3.25, 2.0, 6.25, GJ_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, vx - 2.55, vx - 1.55, 0.14, 3.45, 6.15, 6.55, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, vx + 1.55, vx + 2.55, 0.14, 3.45, 6.15, 6.55, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, vx - 2.65, vx + 2.65, 3.05, 3.68, 6.12, 6.66, GJ_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  addTaperedBox(b, vx - 2.75, vx + 2.75, 2.2, 6.72, vx - 2.25, vx + 2.25, 2.5, 6.10, 3.68, 4.18, GJ_PAL.giwaDark, true);
  addSolidCurtainWall(b, {
    u0: vx - 1.52, u1: vx + 1.52, y0: 0.24, y1: 2.94, wallCoord: 6.25,
    face: '+z', bays: 3, floors: 1,
    mullionHex: GJ_PAL.hanokDark, spandrelHex: GJ_PAL.bronzeDark,
    glassHex: GJ_PAL.glassWarm, glowHex: GJ_PAL.glowWarm,
    litMask: () => true,
    mullionProj: 0.16, spandrelProj: 0.11, mullionHalfW: 0.065, spandrelH: 0.20,
  });
  addBox(b, vx - 1.05, vx + 1.05, 3.16, 3.58, 6.60, 6.76, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, vx - 0.94, vx + 0.94, 3.22, 3.52, 6.72, 6.80, GJ_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });

  // 5) Third Royal Mound (Northeast Background Silhouette)
  addTumulusMound(b, {
    x: 12.6, z: -12.6, y: 0.0,
    rx: 5.4, rz: 4.9, h: 5.60,
    exponent: 0.75, segs: 12, rings: 4,
    baseCurb: false, sink: 0.25,
    grassHex: '#4c6a32', sunHex: GJ_PAL.lawnSun, shadeHex: GJ_PAL.lawnShade,
    seed: 5414,
  });

  // 6) Famous Daereungwon Magnolia Photo-Zone Tree nestled between the mounds
  addGroundedParkTree(b, {
    x: 0.1, z: -2.4, y: 0.0, scale: 1.08, seed: 5420,
    palette: 'magnolia', limbsCount: 3,
  });

  // 7) Perimeter Silla Tile-Capped Walls (doldam) with Wide Open South Entrance
  addSillaTileWall(b, { x0: -19.6, z0: 17.6, x1: -4.2, z1: 17.6, y: 0.0, height: 1.65, thick: 0.50, skipFirstPost: false, skipLastPost: false });
  addSillaTileWall(b, { x0: 4.2, z0: 17.6, x1: 19.6, z1: 17.6, y: 0.0, height: 1.65, thick: 0.50, skipFirstPost: false, skipLastPost: false });
  addSillaTileWall(b, { x0: -19.6, z0: 9.2, x1: -19.6, z1: 17.6, y: 0.0, height: 1.65, thick: 0.50, skipFirstPost: false, skipLastPost: true });
  addSillaTileWall(b, { x0: 19.6, z0: 9.2, x1: 19.6, z1: 17.6, y: 0.0, height: 1.65, thick: 0.50, skipFirstPost: false, skipLastPost: true });

  // 8) Sculptural Silla Red Pines, Cherry Blossom, Stone Lanterns, Info Stand & Benches
  const pines = [
    { x: -16.8, z: -14.8, s: 1.18, lx: 0.55, lz: 0.25, seed: 5431 },
    { x: 1.6, z: -15.4, s: 1.12, lx: -0.45, lz: 0.35, seed: 5432 },
    { x: 17.2, z: -6.4, s: 1.16, lx: -0.52, lz: 0.20, seed: 5433 },
    { x: -16.6, z: 5.4, s: 1.06, lx: 0.42, lz: -0.25, seed: 5434 },
  ];
  for (const p of pines) {
    addGroundedRedPine(b, { x: p.x, z: p.z, y: 0.0, scale: p.s, leanX: p.lx, leanZ: p.lz, seed: p.seed });
  }
  addGroundedParkTree(b, { x: 16.0, z: 13.8, y: 0.0, scale: 0.96, seed: 5435, palette: 'cherry', limbsCount: 2 });

  addCleanStoneLantern(b, { x: 3.6, z: 8.2, y: 0.0, scale: 0.86 });
  addCleanStoneLantern(b, { x: 10.8, z: 8.2, y: 0.0, scale: 0.86 });
  addGraniteBollardLamp(b, { x: -4.1, z: 14.8, y: 0.0 });
  addGraniteBollardLamp(b, { x: 4.1, z: 14.8, y: 0.0 });
  addSolidInfoStand(b, { x: 2.2, z: 10.6, y: 0.0, ry: -0.25 });
  addParkBenchSolid(b, { x: -8.4, z: 13.4, y: 0.0, ry: Math.PI, length: 2.1, style: 'granite' });
  addParkBenchSolid(b, { x: 8.6, z: 13.4, y: 0.0, ry: Math.PI, length: 2.1, style: 'granite' });
  addParkBenchSolid(b, { x: -13.6, z: 10.6, y: 0.0, ry: Math.PI / 2, length: 2.0, style: 'timber' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gyeongju-daereungwon-cheonmachong.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'gj_daereungwon', outPath });
  stats.bytes = await packLeanGlb(outPath);
  return stats;
}

// ============================================================================
// Site 2: gyeongju-hwangryongsa-site.glb
// Gyeongju Hwangnyongsa Nine-story Wooden Pagoda Site Archaeological Park
// Footprint: 41.0 x 35.0 m (+ batter -> ~41.9 x 35.9 m) | h ~ 9.80 m | minY = -6.20 m
// ============================================================================

/**
 * Shared-vertex 8-vert beveled Silla granite pillar-base stone (juchutdol).
 * Strict outward CCW winding on all 5 faces, ~220 B packed per stone.
 */
function addBeveledJuchutdol(b, x, z, y0, y1, hw, hex) {
  const tw = hw * 0.82;
  const col = hex === GJ_PAL.graniteLight ? [0.46, 0.42, 0.36] : [0.34, 0.31, 0.27];
  const topCol = [Math.min(1, col[0] * 1.12), Math.min(1, col[1] * 1.12), Math.min(1, col[2] * 1.12)];
  const positions = [
    x - hw, y0, z + hw,
    x + hw, y0, z + hw,
    x + hw, y0, z - hw,
    x - hw, y0, z - hw,
    x - tw, y1, z + tw,
    x + tw, y1, z + tw,
    x + tw, y1, z - tw,
    x - tw, y1, z - tw,
  ];
  const normals = [
    -0.68, 0.27, 0.68,
    0.68, 0.27, 0.68,
    0.68, 0.27, -0.68,
    -0.68, 0.27, -0.68,
    -0.38, 0.84, 0.38,
    0.38, 0.84, 0.38,
    0.38, 0.84, -0.38,
    -0.38, 0.84, -0.38,
  ];
  const colors = [
    ...col, ...col, ...col, ...col,
    ...topCol, ...topCol, ...topCol, ...topCol,
  ];
  const indices = [
    0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5,
    2, 3, 7, 2, 7, 6,
    3, 0, 4, 3, 4, 7,
    4, 5, 6, 4, 6, 7,
  ];
  b.pushIndexedMesh(BUCKET.MATTE, positions, normals, colors, indices);
}

async function buildHwangnyongsaSite() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.85, 0.68, 0.34],
    seed: 5451,
  });

  // 1) Closed Terrain Plinth Skirt (topSurface: true, minY = -6.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.5, x1: 20.5, z0: -17.5, z1: 17.5,
    topY: 0.0, skirtDepth: 6.2,
    topHex: GJ_PAL.lawnMid, sideHex: '#7d776d', copingHex: GJ_PAL.graniteMid,
    batter: 0.45, courses: 2, topSurface: true,
  });

  // 2) Pale Gravel Archaeological Precinct & Ceremonial Axial Path (solid 3D slabs flush at y = 0.0)
  addBox(b, -15.6, 10.6, 0.0, 0.05, -14.6, 14.6, GJ_PAL.gravelPale, BUCKET.MATTE);
  addBox(b, -4.6, 0.2, 0.0, 0.055, 14.6, 17.4, GJ_PAL.flagstone, BUCKET.MATTE);
  addBox(b, -15.85, -15.6, 0.0, 0.11, -14.6, 14.85, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -15.58, -4.6, 0.0, 0.11, 14.6, 14.85, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 0.2, 10.6, 0.0, 0.11, 14.6, 14.85, GJ_PAL.graniteLight, BUCKET.MATTE);

  // 3) Monumental Square Nine-Story Wooden Pagoda Foundation Stylobate (moktapji)
  const px = -2.4;
  const pz = 4.4;
  addBox(b, px - 7.2, px + 7.2, 0.0, 0.44, pz - 7.2, pz + 7.2, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, px - 6.95, px + 6.95, 0.44, 0.58, pz - 6.95, pz + 6.95, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, px - 6.55, px + 6.55, 0.58, 0.64, pz - 6.55, pz + 6.55, GJ_PAL.gravelWarm, BUCKET.MATTE);

  // Four axial granite staircases starting flush at y = 0.0
  addFlushStairs(b, { x0: px - 1.5, x1: px + 1.5, z0: pz + 7.2, z1: pz + 8.5, yBot: 0.0, yTop: 0.58, steps: 2, dir: '+z', cheeks: true });
  addFlushStairs(b, { x0: px - 1.5, x1: px + 1.5, z0: pz - 8.5, z1: pz - 7.2, yBot: 0.0, yTop: 0.58, steps: 2, dir: '-z', cheeks: false });
  addFlushStairs(b, { x0: px + 7.2, x1: px + 8.5, z0: pz - 1.5, z1: pz + 1.5, yBot: 0.0, yTop: 0.58, steps: 2, dir: '+x', cheeks: false });
  addFlushStairs(b, { x0: px - 8.5, x1: px - 7.2, z0: pz - 1.5, z1: pz + 1.5, yBot: 0.0, yTop: 0.58, steps: 2, dir: '-x', cheeks: false });

  // Historically faithful 7x7 grid of 48 exposed granite pillar-base stones (juchutdol)
  // around the monumental central Simchoseok heart-pillar stone
  const gridStep = 1.92;
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (gx === 0 && gz === 0) continue;
      const sx = px + gx * gridStep;
      const sz = pz + gz * gridStep;
      const isOuter = Math.abs(gx) === 3 || Math.abs(gz) === 3;
      const hw = isOuter ? 0.36 : 0.40;
      const sh = isOuter ? 0.25 : 0.29;
      addBeveledJuchutdol(b, sx, sz, 0.62, 0.64 + sh, hw, (gx + gz) % 2 === 0 ? GJ_PAL.graniteLight : GJ_PAL.graniteMid);
    }
  }

  // Iconic Central Simchoseok (Massive Heart-Pillar Foundation Stone + Reliquary Curb)
  addBox(b, px - 1.32, px + 1.32, 0.62, 1.18, pz - 1.32, pz + 1.32, GJ_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, px - 1.04, px + 1.04, 1.18, 1.48, pz - 1.04, pz + 1.04, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, px - 0.58, px + 0.58, 1.48, 1.62, pz - 0.58, pz + 0.58, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, px - 0.36, px + 0.36, 1.62, 1.70, pz - 0.36, pz + 0.36, GJ_PAL.glowSoft, BUCKET.GLOW);

  // 4) Raised Stone Foundation Terrace of Junggeumdang (Main Golden Buddha Hall, North Axis)
  const jx = -2.4;
  const jz = -10.2;
  addBox(b, jx - 10.6, jx + 10.6, 0.0, 0.72, jz - 3.6, jz + 3.6, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, jx - 10.35, jx + 10.35, 0.72, 0.88, jz - 3.35, jz + 3.35, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, jx - 9.95, jx + 9.95, 0.88, 0.94, jz - 2.95, jz + 2.95, GJ_PAL.gravelWarm, BUCKET.MATTE);
  addFlushStairs(b, { x0: jx - 5.2, x1: jx - 2.6, z0: jz + 3.6, z1: jz + 5.0, yBot: 0.0, yTop: 0.88, steps: 3, dir: '+z', cheeks: true });
  addFlushStairs(b, { x0: jx + 2.6, x1: jx + 5.2, z0: jz + 3.6, z1: jz + 5.0, yBot: 0.0, yTop: 0.88, steps: 3, dir: '+z', cheeks: true });

  // Colossal Silla Sixteen-Foot Buddha Triad Granite Pedestal Bases (Jangnyukjonsang daejwa)
  for (const [bx, bw, bh] of [[jx - 4.4, 1.35, 0.68], [jx, 1.85, 0.86], [jx + 4.4, 1.35, 0.68]]) {
    addBox(b, bx - bw, bx + bw, 0.92, 0.94 + bh * 0.62, jz - 1.25, jz + 0.85, GJ_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, bx - bw * 0.78, bx + bw * 0.78, 0.94 + bh * 0.62, 0.94 + bh, jz - 0.98, jz + 0.58, GJ_PAL.graniteBright, BUCKET.MATTE);
  }
  for (const cx of [-8.0, -4.0, 0.0, 4.0, 8.0]) {
    addBeveledJuchutdol(b, jx + cx, jz + 2.21, 0.92, 1.20, 0.38, GJ_PAL.graniteLight);
  }

  // 5) Timber-and-Glass Scale-Model Interpretive Memorial Pavilion (East Edge, h = 9.80 m)
  const kx = 14.0;
  const kz = -0.8;
  addBox(b, kx - 4.0, kx + 4.0, 0.0, 0.68, kz - 4.8, kz + 4.8, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, kx - 3.82, kx + 3.82, 0.68, 0.82, kz - 4.62, kz + 4.62, GJ_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, kx - 3.55, kx + 3.55, 0.82, 0.96, kz - 4.35, kz + 4.35, GJ_PAL.maruLight, BUCKET.MATTE);
  addFlushStairs(b, { x0: kx - 5.2, x1: kx - 4.0, z0: kz - 1.5, z1: kz + 1.5, yBot: 0.0, yTop: 0.82, steps: 3, dir: '-x', cheeks: true });

  const kioskRoof = addClosedPaljakRoof(b, {
    cx: kx, cz: kz,
    eaveX: 4.85, eaveZ: 5.45, ridgeX: 2.55,
    eaveH: 5.05, ridgeH: 9.20, topH: 9.80,
    eaveLift: 0.36, ridgeLift: 0.18,
    roofThick: 0.34, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const coreX0 = kx - 2.35;
  const coreX1 = kx + 2.75;
  const coreZ0 = kz - 3.35;
  const coreZ1 = kz + 3.35;
  const coreCornerMinTop = Math.min(
    kioskRoof.meshTopY(coreX0, coreZ0),
    kioskRoof.meshTopY(coreX1, coreZ0),
    kioskRoof.meshTopY(coreX0, coreZ1),
    kioskRoof.meshTopY(coreX1, coreZ1)
  );
  const coreTopY = coreCornerMinTop - 0.14;
  addBox(b, coreX0, coreX1, 0.94, coreTopY, coreZ0, coreZ1, GJ_PAL.plasterWarm, BUCKET.MATTE);
  addBox(b, kx - 1.4, kx + 1.4, coreTopY - 0.06, kioskRoof.meshBotY(kx + 1.4, kz + 1.8) + 0.08, kz - 1.8, kz + 1.8, GJ_PAL.plasterShade, BUCKET.MATTE);

  // West 3-bay grand display facade + compact solid 3D showcase windows on South & North facades
  addSolidCurtainWall(b, {
    u0: kz - 2.65, u1: kz + 2.65, y0: 1.24, y1: 4.18, wallCoord: coreX0,
    face: '-x', bays: 3, floors: 1,
    mullionHex: GJ_PAL.hanokPine, spandrelHex: GJ_PAL.hanokDark,
    glassHex: GJ_PAL.glassWarm, glowHex: GJ_PAL.glowWarm,
    litMask: () => true,
  });
  for (const [wz, sign] of [[coreZ1, 1], [coreZ0, -1]]) {
    const f0 = wz - sign * 0.03;
    const f1 = wz + sign * 0.07;
    const g0 = wz + sign * 0.04;
    const g1 = wz + sign * 0.11;
    addBox(b, coreX0 + 0.65, coreX1 - 0.65, 1.42, 4.08, Math.min(f0, f1), Math.max(f0, f1), GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
    addBox(b, coreX0 + 0.84, coreX1 - 0.84, 1.60, 3.90, Math.min(g0, g1), Math.max(g0, g1), GJ_PAL.glowSoft, BUCKET.GLOW, { top: false, bottom: false });
  }

  // Perimeter Veranda Columns with 4-corner triangulated roof embed
  const westColX = kx - 3.35;
  const colZs = [kz - 3.95, kz - 1.35, kz + 1.35, kz + 3.95];
  let minWestColTop = Infinity;
  for (const cz of colZs) {
    const { colTop } = sampleRoofColumnTop(kioskRoof, westColX, cz, 0.15, 0.15);
    minWestColTop = Math.min(minWestColTop, colTop);
    addBox(b, westColX - 0.24, westColX + 0.24, 0.82, 1.12, cz - 0.24, cz + 0.24, GJ_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, westColX - 0.15, westColX + 0.15, 1.10, colTop, cz - 0.15, cz + 0.15, GJ_PAL.hanokCrimson, BUCKET.MATTE);
  }
  const eastColX = kx + 3.35;
  for (const cz of [kz - 3.95, kz + 3.95]) {
    const { colTop } = sampleRoofColumnTop(kioskRoof, eastColX, cz, 0.15, 0.15);
    addBox(b, eastColX - 0.24, eastColX + 0.24, 0.82, 1.12, cz - 0.24, cz + 0.24, GJ_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, eastColX - 0.15, eastColX + 0.15, 1.10, colTop, cz - 0.15, cz + 0.15, GJ_PAL.hanokCrimson, BUCKET.MATTE);
  }
  let minWestBeamRoof = Infinity;
  for (let bz = kz - 3.95; bz <= kz + 3.96; bz += 0.65) {
    minWestBeamRoof = Math.min(minWestBeamRoof, kioskRoof.meshTopY(westColX - 0.12, bz));
  }
  const westBeamTop = Math.min(minWestColTop - 0.04, minWestBeamRoof - 0.10);
  addBox(b, westColX - 0.12, westColX + 0.12, westBeamTop - 0.34, westBeamTop, kz - 3.95, kz + 3.95, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });

  for (const lz of [kz - 2.65, kz + 2.65]) {
    const lTop = westBeamTop - 0.30;
    addPillar(b, westColX - 0.04, westColX + 0.04, lTop - 0.32, lTop + 0.06, lz - 0.04, lz + 0.04, GJ_PAL.hanokDark, BUCKET.MATTE);
    addBox(b, westColX - 0.17, westColX + 0.17, lTop - 0.72, lTop - 0.30, lz - 0.17, lz + 0.17, GJ_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
    addBox(b, westColX - 0.24, westColX + 0.24, lTop - 0.34, lTop - 0.26, lz - 0.24, lz + 0.24, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }

  // 6) Perimeter Low Silla Wall Framing, Pines, Cherry, Lanterns, Info Stand & Benches
  addSillaTileWall(b, { x0: -19.6, z0: -16.6, x1: -19.6, z1: 16.6, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: false, skipLastPost: false });
  addSillaTileWall(b, { x0: -19.6, z0: -16.6, x1: 19.6, z1: -16.6, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: true, skipLastPost: false });

  const pines = [
    { x: -17.2, z: -14.2, s: 1.05, lx: 0.45, lz: 0.25, seed: 5461 },
    { x: 16.4, z: -13.6, s: 1.08, lx: -0.42, lz: 0.32, seed: 5462 },
    { x: -17.2, z: 13.6, s: 1.02, lx: 0.40, lz: -0.22, seed: 5463 },
  ];
  for (const p of pines) {
    addGroundedRedPine(b, { x: p.x, z: p.z, y: 0.0, scale: p.s, leanX: p.lx, leanZ: p.lz, seed: p.seed });
  }
  addGroundedParkTree(b, { x: 16.0, z: 11.8, y: 0.0, scale: 0.96, seed: 5465, palette: 'cherry', limbsCount: 2 });

  addCleanStoneLantern(b, { x: -5.6, z: 15.6, y: 0.0, scale: 0.84 });
  addCleanStoneLantern(b, { x: 1.2, z: 15.6, y: 0.0, scale: 0.84 });
  addGraniteBollardLamp(b, { x: 7.8, z: 3.8, y: 0.0 });
  addGraniteBollardLamp(b, { x: 7.8, z: -5.4, y: 0.0 });
  addSolidInfoStand(b, { x: 3.4, z: 14.8, y: 0.0, ry: 0.0 });
  addParkBenchSolid(b, { x: -11.4, z: 15.8, y: 0.0, ry: Math.PI, length: 2.0, style: 'granite' });
  addParkBenchSolid(b, { x: 7.8, z: 15.8, y: 0.0, ry: Math.PI, length: 2.0, style: 'granite' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gyeongju-hwangryongsa-site.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'gj_hwangryongsa', outPath });
  stats.bytes = await packLeanGlb(outPath);
  return stats;
}

// ============================================================================
// Site 3: gyeongju-poseokjeong.glb
// Gyeongju Poseokjeong Abalone Granite Water Channel & Namsan Pine Park
// Footprint: 35.0 x 31.0 m (+ batter -> ~35.9 x 31.9 m) | h ~ 8.60 m | minY = -6.20 m
// ============================================================================

/**
 * Sculpted closed abalone-shell-shaped granite water channel (goksugyeo).
 * Emits 20 fitted granite blocks (outer rim, inner rim) and a single flush matte
 * blue-teal water rill in BUCKET.MATTE (zero Z-fighting, zero extra water draw call).
 */
function addPoseokjeongChannel(b, { cx = 0, cz = -1.6, y = 0.08 } = {}) {
  const N = 16;
  const curvePt = t => {
    const lx = 4.65 * Math.cos(t) + 0.65 * Math.cos(2 * t) - 0.30 * Math.sin(3 * t);
    const lz = 3.15 * Math.sin(t) + 0.50 * Math.sin(2 * t) + 0.25 * Math.cos(2 * t);
    return [cx + lx, cz + lz];
  };

  const centers = [];
  for (let i = 0; i < N; i++) {
    centers.push(curvePt((i / N) * Math.PI * 2));
  }
  const normals = [];
  for (let i = 0; i < N; i++) {
    const prev = centers[(i + N - 1) % N];
    const next = centers[(i + 1) % N];
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const len = Math.hypot(tx, tz) || 1;
    let nx = tz / len;
    let nz = -tx / len;
    if (nx * (centers[i][0] - cx) + nz * (centers[i][1] - cz) < 0) {
      nx = -nx;
      nz = -nz;
    }
    normals.push([nx, nz]);
  }

  const rOuter = 0.62;
  const rChan = 0.26;
  const yBot = y - 0.04;
  const yWater = y + 0.34;
  const yRim = y + 0.48;

  const ptAt = (i, off, py) => [
    centers[i][0] + normals[i][0] * off,
    py,
    centers[i][1] + normals[i][1] * off,
  ];

  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const stoneTop = i % 2 === 0 ? GJ_PAL.graniteBright : GJ_PAL.graniteLight;
    const stoneSide = i % 2 === 0 ? GJ_PAL.graniteMid : GJ_PAL.graniteDark;
    const waterHex = i % 3 === 0 ? GJ_PAL.waterEdge : GJ_PAL.waterMid;

    const ooB0 = ptAt(i, rOuter, yBot), ooB1 = ptAt(j, rOuter, yBot);
    const ooT0 = ptAt(i, rOuter, yRim), ooT1 = ptAt(j, rOuter, yRim);
    const ocT0 = ptAt(i, rChan, yRim), ocT1 = ptAt(j, rChan, yRim);
    const ocW0 = ptAt(i, rChan, yWater), ocW1 = ptAt(j, rChan, yWater);

    const icT0 = ptAt(i, -rChan, yRim), icT1 = ptAt(j, -rChan, yRim);
    const icW0 = ptAt(i, -rChan, yWater), icW1 = ptAt(j, -rChan, yWater);
    const iiT0 = ptAt(i, -rOuter, yRim), iiT1 = ptAt(j, -rOuter, yRim);
    const iiB0 = ptAt(i, -rOuter, yBot), iiB1 = ptAt(j, -rOuter, yBot);

    b.pushQuad(BUCKET.MATTE, ooB1, ooB0, ooT0, ooT1, stoneSide);
    b.pushQuad(BUCKET.MATTE, ooT1, ooT0, ocT0, ocT1, stoneTop);
    b.pushQuad(BUCKET.MATTE, ocT1, ocT0, ocW0, ocW1, GJ_PAL.graniteDeep);
    b.pushQuad(BUCKET.MATTE, ocW1, ocW0, icW0, icW1, waterHex);
    b.pushQuad(BUCKET.MATTE, icW1, icW0, icT0, icT1, GJ_PAL.graniteDeep);
    b.pushQuad(BUCKET.MATTE, icT1, icT0, iiT0, iiT1, stoneTop);
    b.pushQuad(BUCKET.MATTE, iiT1, iiT0, iiB0, iiB1, stoneSide);
  }

  // Carved stone tortoise-head spring inlet spout on the northeast shoulder
  const inPt = curvePt(Math.PI * 1.82);
  const ix = inPt[0] + 0.85;
  const iz = inPt[1] - 0.55;
  addBox(b, ix - 0.85, ix + 0.85, y - 0.04, y + 0.42, iz - 0.72, iz + 0.72, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, ix - 0.62, ix + 0.62, y + 0.42, y + 0.68, iz - 0.52, iz + 0.52, GJ_PAL.graniteBright, BUCKET.MATTE);
  addStrut(b, [ix - 0.40, y + 0.52, iz + 0.30], [inPt[0] + 0.15, yWater + 0.06, inPt[1] - 0.10], 0.14, GJ_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, ix - 0.20, ix + 0.20, y + 0.68, y + 0.86, iz - 0.20, iz + 0.20, GJ_PAL.glowSoft, BUCKET.GLOW);
  addBox(b, ix - 0.30, ix + 0.30, y + 0.86, y + 0.96, iz - 0.30, iz + 0.30, GJ_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
}

async function buildPoseokjeong() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.85, 0.68, 0.34],
    seed: 5481,
  });

  // 1) Closed Terrain Plinth Skirt (topSurface: true, minY = -6.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.5, x1: 17.5, z0: -15.5, z1: 15.5,
    topY: 0.0, skirtDepth: 6.2,
    topHex: GJ_PAL.mossLawn, sideHex: '#767066', copingHex: GJ_PAL.graniteMid,
    batter: 0.45, courses: 2, topSurface: true,
  });

  // 2) Sanctuary Clearing Pad (y = 0.08 m, 30 mm step above 0.05 m approach paths -> 0 Z-fighting!)
  addPolyFrustum(b, { cx: 0.0, cz: -1.6, y0: 0.0, y1: 0.08, r0: 7.5, r1: 7.45, sides: 14, hex: GJ_PAL.gravelPale });
  addBox(b, -2.0, 2.0, 0.0, 0.05, 5.4, 15.3, GJ_PAL.flagstone, BUCKET.MATTE);
  addBox(b, -9.0, -2.0, 0.0, 0.05, 3.8, 5.6, GJ_PAL.gravelWarm, BUCKET.MATTE);

  // 3) Iconic Abalone-Shell Granite Water Channel (goksugyeo) + Spring Spout
  addPoseokjeongChannel(b, { cx: 0.0, cz: -1.6, y: 0.08 });

  // 4) Traditional Three-Bay Tiled Entrance Gate (Oesammun, South Entrance)
  const gx = 0.0;
  const gz = 11.8;
  addBox(b, -5.4, -1.75, 0.0, 0.36, gz - 1.35, gz + 1.35, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 1.75, 5.4, 0.0, 0.36, gz - 1.35, gz + 1.35, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -1.75, 1.75, 0.0, 0.11, gz - 0.95, gz + 0.95, GJ_PAL.graniteLight, BUCKET.MATTE);

  const gateRoof = addClosedPaljakRoof(b, {
    cx: gx, cz: gz,
    eaveX: 6.25, eaveZ: 2.65, ridgeX: 3.95,
    eaveH: 3.85, ridgeH: 6.10, topH: 6.58,
    eaveLift: 0.28, ridgeLift: 0.14,
    roofThick: 0.44, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const gateColXs = [-4.95, -1.85, 1.85, 4.95];
  const gateColZs = [gz - 1.05, gz + 1.05];
  let minFrontColTop = Infinity;
  for (const colX of gateColXs) {
    for (const colZ of gateColZs) {
      const { colTop } = sampleRoofColumnTop(gateRoof, colX, colZ, 0.13, 0.13);
      if (colZ > gz) minFrontColTop = Math.min(minFrontColTop, colTop);
      addPillar(b, colX - 0.13, colX + 0.13, 0.34, colTop, colZ - 0.13, colZ + 0.13, GJ_PAL.hanokCrimson, BUCKET.MATTE);
    }
  }
  for (const [wx0, wx1] of [[-4.90, -1.90], [1.90, 4.90]]) {
    const wTop = Math.min(gateRoof.meshTopY(wx0, gz), gateRoof.meshTopY(wx1, gz)) - 0.25;
    addBox(b, wx0, wx1, 0.36, 1.32, gz - 0.16, gz + 0.16, GJ_PAL.hanokDark, BUCKET.MATTE);
    addBox(b, wx0, wx1, 1.32, Math.min(3.55, wTop), gz - 0.14, gz + 0.14, GJ_PAL.plasterWarm, BUCKET.MATTE);
  }
  let minGateBeamRoof = Infinity;
  for (let bx = -4.95; bx <= 4.96; bx += 0.62) {
    minGateBeamRoof = Math.min(minGateBeamRoof, gateRoof.meshTopY(bx, gz + 1.15));
  }
  const gateBeamTop = Math.min(minFrontColTop - 0.04, minGateBeamRoof - 0.10);
  addBox(b, -4.95, 4.95, gateBeamTop - 0.30, gateBeamTop, gz + 0.96, gz + 1.14, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.95, 4.95, gateBeamTop - 0.30, gateBeamTop, gz - 1.14, gz - 0.96, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });

  // Solid 3D Oesammun Signboard Plaque (hyeonpan) embedded into front tie beam (fl2 = 0!)
  addBox(b, -1.18, 1.18, gateBeamTop - 0.42, gateBeamTop + 0.12, gz + 1.10, gz + 1.26, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -1.04, 1.04, gateBeamTop - 0.34, gateBeamTop + 0.04, gz + 1.22, gz + 1.30, GJ_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });

  for (const lx of [-3.40, 3.40]) {
    const lTop = gateBeamTop - 0.26;
    addPillar(b, lx - 0.035, lx + 0.035, lTop - 0.30, lTop + 0.06, gz + 1.01, gz + 1.09, GJ_PAL.hanokDark, BUCKET.MATTE);
    addBox(b, lx - 0.16, lx + 0.16, lTop - 0.68, lTop - 0.28, gz + 0.89, gz + 1.21, GJ_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
    addBox(b, lx - 0.22, lx + 0.22, lTop - 0.32, lTop - 0.24, gz + 0.83, gz + 1.27, GJ_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }

  // 5) Interpretive Stele Shelter (Bigak, West-Southwest Lawn)
  const bx = -10.8;
  const bz = 4.6;
  addBox(b, bx - 1.75, bx + 1.75, 0.0, 0.48, bz - 1.75, bz + 1.75, GJ_PAL.graniteMid, BUCKET.MATTE);

  const steleRoof = addClosedPaljakRoof(b, {
    cx: bx, cz: bz,
    eaveX: 2.45, eaveZ: 2.45, ridgeX: 1.35,
    eaveH: 3.05, ridgeH: 4.65, topH: 5.00,
    eaveLift: 0.16, ridgeLift: 0.10,
    roofThick: 0.36, xSegs: 2, zSegs: 1, gableSplit: 0.46,
  });
  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-1.10, 1.10]) {
      const cx = bx + sx;
      const cz = bz + sz;
      const { colTop } = sampleRoofColumnTop(steleRoof, cx, cz, 0.11, 0.11);
      addPillar(b, cx - 0.11, cx + 0.11, 0.46, colTop, cz - 0.11, cz + 0.11, GJ_PAL.hanokCrimson, BUCKET.MATTE);
    }
  }
  addBox(b, bx - 0.58, bx + 0.58, 0.48, 0.90, bz - 0.36, bz + 0.36, GJ_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, bx - 0.38, bx + 0.38, 0.90, 2.38, bz - 0.14, bz + 0.14, GJ_PAL.slateDark, BUCKET.MATTE);
  addBox(b, bx - 0.48, bx + 0.48, 2.38, 2.66, bz - 0.24, bz + 0.24, GJ_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  const sRoofBot = steleRoof.meshBotY(bx, bz);
  addPillar(b, bx - 0.04, bx + 0.04, sRoofBot - 0.38, sRoofBot + 0.10, bz - 0.04, bz + 0.04, GJ_PAL.hanokDark, BUCKET.MATTE);
  addBox(b, bx - 0.20, bx + 0.20, sRoofBot - 0.64, sRoofBot - 0.34, bz - 0.20, bz + 0.20, GJ_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // 6) Low Silla Stone-and-Mud Tile-Capped Perimeter Walls (zero duplicate corner posts!)
  addSillaTileWall(b, { x0: -16.6, z0: 11.8, x1: -5.5, z1: 11.8, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: false, skipLastPost: false });
  addSillaTileWall(b, { x0: 5.5, z0: 11.8, x1: 16.6, z1: 11.8, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: false, skipLastPost: false });
  addSillaTileWall(b, { x0: -16.6, z0: -14.6, x1: -16.6, z1: 11.8, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: false, skipLastPost: true });
  addSillaTileWall(b, { x0: 16.6, z0: -14.6, x1: 16.6, z1: 11.8, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: false, skipLastPost: true });
  addSillaTileWall(b, { x0: -16.6, z0: -14.6, x1: 16.6, z1: -14.6, y: 0.0, height: 1.50, thick: 0.46, skipFirstPost: true, skipLastPost: true });

  // 7) Ancient Namsan Twisted Red-Pine & Zelkova Grove (tallest pines cresting at ~8.60 m!)
  const pines = [
    { x: -12.6, z: -10.4, s: 1.36, lx: 0.52, lz: 0.30, seed: 5491 },
    { x: -2.8, z: -11.4, s: 1.44, lx: 0.35, lz: 0.25, seed: 5492 },
    { x: 6.2, z: -10.8, s: 1.34, lx: -0.45, lz: 0.28, seed: 5493 },
    { x: 12.8, z: -7.8, s: 1.28, lx: -0.50, lz: 0.22, seed: 5494 },
    { x: 13.0, z: 3.6, s: 1.22, lx: -0.48, lz: -0.20, seed: 5495 },
    { x: -13.2, z: -2.2, s: 1.20, lx: 0.46, lz: 0.18, seed: 5496 },
  ];
  for (const p of pines) {
    addGroundedRedPine(b, { x: p.x, z: p.z, y: 0.0, scale: p.s, leanX: p.lx, leanZ: p.lz, seed: p.seed });
  }
  addGroundedParkTree(b, { x: -12.8, z: 9.2, y: 0.0, scale: 1.02, seed: 5498, palette: 'zelkova', limbsCount: 2 });

  // 8) Silla Stone Lanterns, Bollard Lamps, Info Stand & Granite Benches
  addCleanStoneLantern(b, { x: -4.4, z: 6.2, y: 0.0, scale: 0.84 });
  addCleanStoneLantern(b, { x: 4.4, z: 6.2, y: 0.0, scale: 0.84 });
  addGraniteBollardLamp(b, { x: -2.8, z: 14.0, y: 0.0 });
  addGraniteBollardLamp(b, { x: 2.8, z: 14.0, y: 0.0 });
  addSolidInfoStand(b, { x: 4.8, z: 8.6, y: 0.0, ry: -0.35 });
  addParkBenchSolid(b, { x: -6.8, z: 8.8, y: 0.0, ry: Math.PI, length: 2.0, style: 'granite' });
  addParkBenchSolid(b, { x: 8.6, z: 6.2, y: 0.0, ry: -Math.PI / 2, length: 2.0, style: 'granite' });
  addParkBenchSolid(b, { x: 0.0, z: -8.6, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gyeongju-poseokjeong.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'gj_poseokjeong', outPath });
  stats.bytes = await packLeanGlb(outPath);
  return stats;
}

// ============================================================================
// Lean Quantized GLB Packer (Float32 POSITION, Int8 NORMAL, Uint8 COLOR_0)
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

function sampleDemBatched(ptsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < ptsXZ.length; i += DEM_BATCH_SIZE) {
    const chunk = ptsXZ.slice(i, i + DEM_BATCH_SIZE);
    const vals = sampleDemPoints(chunk, cacheDir);
    out.push(...vals);
  }
  return out;
}

// ============================================================================
// Main Pipeline: Generate 3 GLBs, Sample Live DEM, Write Manifests & Batch JSON
// ============================================================================

async function main() {
  const siteSpecs = [
    {
      id: 'gyeongju-daereungwon-cheonmachong',
      name: '경주 대릉원 천마총과 황남대총 공원',
      enName: 'Gyeongju Daereungwon Cheonmachong & Hwangnamdaechong Park',
      gu: '경북 경주시',
      enGu: 'Gyeongju, Gyeongbuk',
      lat: 35.83870,
      lon: 129.21460,
      hx: 20.5,
      hz: 18.5,
      yOff: -0.20,
      exclusionRadius: 32,
      metaR: 31,
      treeClearR: 33,
      coll: [
        [-15.8, -1.4, -14.8, -1.2, 12.6],
        [-14.4, -1.2, -1.2, 6.6, 10.5],
        [1.2, 16.4, -9.6, 4.4, 10.2],
        [7.6, 16.8, -16.8, -8.4, 5.6],
        [-19.8, -4.2, 17.1, 18.1, 1.8],
        [4.2, 19.8, 17.1, 18.1, 1.8],
      ],
      notes: 'Original procedural GLB exterior of Gyeongju Daereungwon Cheonmachong and Hwangnamdaechong Royal Tumulus Park (UNESCO World Heritage Gyeongju Historic Areas, Historic Site No. 512) in Gyeongju, Gyeongbuk, generated by scripts/gen-gyeongju-unesco-core.mjs. Double-humped gourd-shaped Hwangnamdaechong twin royal tumulus, Cheonmachong royal mound with arched stone-and-timber exhibition entrance vestibule and recessed warm doorway glow, northeast royal mound, iconic magnolia photo-zone tree, decomposed-granite walkways with granite curbs, tile-capped Silla perimeter doldam walls, red pines, stone lanterns, benches, and deep terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildDaereungwon,
    },
    {
      id: 'gyeongju-hwangryongsa-site',
      name: '경주 황룡사지 구층목탑터 유적공원',
      enName: 'Gyeongju Hwangnyongsa Nine-story Pagoda Site Park',
      gu: '경북 경주시',
      enGu: 'Gyeongju, Gyeongbuk',
      lat: 35.83694,
      lon: 129.23250,
      hx: 20.5,
      hz: 17.5,
      yOff: -0.20,
      exclusionRadius: 31,
      metaR: 30,
      treeClearR: 32,
      coll: [
        [9.2, 18.2, -6.2, 4.6, 9.8],
        [-3.8, -1.0, 3.0, 5.8, 1.8],
        [-8.4, 3.6, -11.6, -9.2, 1.8],
        [-20.0, -19.2, -17.0, 17.0, 1.6],
        [-19.2, 19.8, -17.0, -16.2, 1.6],
        [-19.0, -15.4, -15.6, -12.2, 5.8],
        [14.2, 18.8, -15.6, -11.6, 5.8],
        [-19.0, -15.4, 11.8, 15.4, 5.6],
        [14.2, 18.8, 10.2, 14.0, 5.6],
      ],
      notes: 'Original procedural GLB exterior of Gyeongju Hwangnyongsa Nine-story Wooden Pagoda Site Archaeological Park (UNESCO World Heritage Gyeongju Historic Areas, Historic Site No. 6) in Gyeongju, Gyeongbuk, generated by scripts/gen-gyeongju-unesco-core.mjs. Historically faithful square granite pagoda foundation stylobate (moktapji) with 4 axial staircases, central Simchoseok heart-pillar stone and 7x7 exposed granite juchutdol column-base grid, raised Junggeumdang Golden Hall foundation terrace with triad Buddha pedestal stones, east-edge timber-and-glass interpretive memorial pavilion with closed paljak giwa roof and glowing scale-model display windows, Silla perimeter walls, pines, stone lanterns, info stand, benches, and deep terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildHwangnyongsaSite,
    },
    {
      id: 'gyeongju-poseokjeong',
      name: '경주 포석정지 곡수거 소나무공원',
      enName: 'Gyeongju Poseokjeong Water Channel & Pine Park',
      gu: '경북 경주시',
      enGu: 'Gyeongju, Gyeongbuk',
      lat: 35.80750,
      lon: 129.21111,
      hx: 17.5,
      hz: 15.5,
      yOff: -0.20,
      exclusionRadius: 27,
      metaR: 26,
      treeClearR: 28,
      coll: [
        [-5.6, -1.6, 10.4, 13.2, 6.9],
        [1.6, 5.6, 10.4, 13.2, 6.9],
        [-12.8, -8.8, 2.6, 6.6, 5.4],
        [-17.0, -5.6, 11.4, 12.2, 1.6],
        [5.6, 17.0, 11.4, 12.2, 1.6],
        [-17.0, -16.2, -15.0, 12.2, 1.6],
        [16.2, 17.0, -15.0, 12.2, 1.6],
        [-17.0, 17.0, -15.0, -14.2, 1.6],
        [-15.2, -9.8, -13.4, -7.2, 8.4],
        [-5.2, 6.8, -13.6, -9.2, 8.6],
        [10.2, 15.4, -11.4, -5.8, 8.2],
        [10.8, 15.2, 1.2, 6.0, 7.8],
      ],
      notes: 'Original procedural GLB exterior of Gyeongju Poseokjeong Water Channel and Pine Park (UNESCO World Heritage Gyeongju Historic Areas, Historic Site No. 1) in Gyeongju, Gyeongbuk, generated by scripts/gen-gyeongju-unesco-core.mjs. Iconic abalone-shell-shaped granite water channel (goksugyeo) with flush matte water rill and northeast stone spring inlet spout, traditional three-bay Oesammun tiled entrance gate with closed paljak roof and hanging lanterns, interpretive Bigak stele shelter, low Silla tile-capped perimeter doldam walls, ancient Namsan twisted red-pine and zelkova grove, flagstone walkways, stone lanterns, granite benches, and deep terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildPoseokjeong,
    },
  // Hwangnyongsa site and Poseokjeong now come from scripts/gen-r6-gyeongju-details.mjs.
  ].filter(s => s.id === 'gyeongju-daereungwon-cheonmachong');

  // Sample 5 live Terrarium z14 DEM points (center + 4 corners) per site in batched calls
  const demPts = [];
  for (const s of siteSpecs) {
    const [cx, cz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    demPts.push(
      [cx, cz],
      [cx - s.hx, cz - s.hz],
      [cx + s.hx, cz - s.hz],
      [cx - s.hx, cz + s.hz],
      [cx + s.hx, cz + s.hz]
    );
  }
  const demVals = sampleDemBatched(demPts, DEM_CACHE);

  const batchLandmarks = [];
  for (let i = 0; i < siteSpecs.length; i++) {
    const s = siteSpecs[i];
    const stats = await s.build();
    const subDem = demVals.slice(i * 5, i * 5 + 5);
    const centerDemY = Number(subDem[0].toFixed(2));
    const minCornerDem = Math.min(...subDem);
    const maxCornerDem = Math.max(...subDem);

    if (stats.bytes >= 100 * 1024) {
      throw new Error(`${s.id}: packed GLB ${stats.bytes} bytes exceeds 100 KB budget`);
    }
    if (stats.drawCalls !== 2) {
      throw new Error(`${s.id}: expected 2 draw calls, got ${stats.drawCalls}`);
    }
    if (stats.minY > -6.0) {
      throw new Error(`${s.id}: minY ${stats.minY} must be <= -6.0`);
    }

    const hVal = Number(stats.maxY.toFixed(1));

    // Write contributions/assets/<id>.json (origin is [lon, lat], longitude FIRST!)
    const manifestDoc = {
      id: s.id,
      kind: 'landmark',
      name: `${s.enName} (${s.name})`,
      files: [`models/heroes/${s.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [s.lon, s.lat],
      notes: s.notes,
    };
    const manifestPath = path.join(REPO_ROOT, 'contributions/assets', `${s.id}.json`);
    fs.writeFileSync(manifestPath, JSON.stringify(manifestDoc, null, 2) + '\n', 'utf8');

    batchLandmarks.push({
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: hVal,
        exclusionRadius: s.exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: centerDemY,
      meta: {
        id: s.id,
        r: s.metaR,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${s.id}.glb`,
        ry: 0,
        coll: s.coll,
        yOff: s.yOff,
      },
      treeClear: [s.lat, s.lon, s.treeClearR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    console.log(
      `[OK] ${s.id}: tris=${stats.triangles}, bytes=${stats.bytes} (${(stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${stats.drawCalls}, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, `
      + `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], h=${hVal}, `
      + `demY=${centerDemY} (corners ${minCornerDem.toFixed(2)}..${maxCornerDem.toFixed(2)}), r=${s.metaR}`
    );
  }

  const batchDoc = {
    batch: 'gyeongju-unesco-core',
    testFile: 'tests/gyeongju-unesco-core.mjs',
    landmarks: batchLandmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/gyeongju-unesco-core.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

await main();
