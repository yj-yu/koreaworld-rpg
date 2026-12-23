// Generator for 3 reusable Korean Fortress, Eupseong Gate, and Coastal Dondae
// GLB archetypes plus a declarative 18-site nationwide placement catalog
// (strictly outside Seoul 25-gu and baked chunks).
// Produces:
//   - public/models/heroes/shared-kr-eupseong-gate.glb
//   - public/models/heroes/shared-kr-mountain-fortress-gate.glb
//   - public/models/heroes/shared-kr-coastal-dondae.glb
//   - contributions/assets/shared-kr-{eupseong-gate,mountain-fortress-gate,coastal-dondae}.json
//   - scripts/regional-landmarks/reusable/fortresses-eupseong.json

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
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
  addPolyFrustum,
  addStrut,
  addBlob,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';
import { templeName } from '../public/journey/bell-core.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_fortresses_eupseong');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Korean Fortress Architecture Palette (Strict 2 Draw Calls: panel+glow)
// ============================================================================

const FORT_PAL = Object.freeze({
  graniteBright: '#c5bfb3',
  graniteLight: '#b3ada1',
  graniteMid: '#989286',
  graniteDark: '#78736a',
  graniteFooting: '#5e5a53',
  graniteWeathered: '#6c6860',
  basaltDark: '#36393e',
  basaltMid: '#484c52',
  plazaLight: '#c8c1b4',
  plazaPath: '#aba497',
  plasterWarm: '#e3dbcc',
  plasterShade: '#cfc7b7',
  crimson: '#963126',
  crimsonBright: '#aa372a',
  crimsonDark: '#74231b',
  walnut: '#4c3625',
  cedarDark: '#694425',
  cedarMid: '#8a5b32',
  cedarLight: '#a67241',
  maruLight: '#b58450',
  celadon: '#2f6d5a',
  ochre: '#c79a48',
  bronzeDark: '#3b352d',
  bronzeMid: '#594c3c',
  ironDark: '#2c3036',
  giwaDark: '#2f353e',
  giwaMid: '#3d4450',
  giwaRidge: '#22272f',
  giwaFascia: '#d1cbc0',
  turfMid: '#546e38',
  turfShade: '#3d5328',
  glowWarm: '#fce29c',
  glowEmber: '#f7aa4a',
  glowSoft: '#f6d68b',
});

// ============================================================================
// Watertight Zero-Defect Geometry Helpers
// ============================================================================

function makeLocalXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addBoxRot(b, cx, cz, ry, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = 0, opts = {}) {
  const xa = Math.min(lx0, lx1);
  const xb = Math.max(lx0, lx1);
  const ya = Math.min(y0, y1);
  const yb = Math.max(y0, y1);
  const za = Math.min(lz0, lz1);
  const zb = Math.max(lz0, lz1);
  const xf = makeLocalXf(cx, cz, ry);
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

/**
 * Sample a dense 9x5 grid across [x0, x1] x [z0, z1] to find the true minimum
 * outer roof height over a rectangle (accounts for curved paljak eave sag).
 */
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

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa roof).
 * Emits outer tile surface, closed soffit, perimeter fascia, closed gable triangles,
 * ridge/hip struts, and solid chimi finials. Returns triangulated meshTopY / meshBotY.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.40, ridgeLift = 0.20,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = FORT_PAL.giwaDark,
  tileHexB = FORT_PAL.giwaMid,
  soffitHex = FORT_PAL.walnut,
  fasciaHex = FORT_PAL.giwaFascia,
  gableHex = FORT_PAL.plasterWarm,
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
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.10, FORT_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.10, FORT_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.12, FORT_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.12, FORT_PAL.giwaRidge, BUCKET.MATTE);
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
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.14, FORT_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.34);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.16, cx + lx + 0.16, base - 0.08, chimiTop, cz - 0.14, cz + 0.14, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Sample column top so all 4 corners embed >= +25 mm into meshBotY and stay >= +45 mm below meshTopY.
 */
function computeSeatedColTop(roof, px, pz, hx, hz) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
    minTop = Math.min(minTop, roof.meshTopY(px + ox, pz + oz));
  }
  return (maxSoff + minTop) * 0.5;
}

/**
 * Flush solid 3D granite stairs (ZERO open quads, seated at yBot).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 1.0, steps = 5,
  dir = '+z',
  stepHex = FORT_PAL.graniteLight,
  altHex = FORT_PAL.graniteMid,
  cheekHex = FORT_PAL.graniteDark,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  if (dir === '+z' || dir === '-z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy1 = yBot + rise * f1;
      const sz0 = dir === '+z' ? z1 - depth * f1 : z0 + depth * f0;
      const sz1 = dir === '+z' ? z1 - depth * f0 : z0 + depth * f1;
      addBox(b, x0, x1, yBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.36 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.36;
        addBox(b, cx0, cx1, yBot, yTop + 0.14, z0, z1, cheekHex, BUCKET.MATTE);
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
    addBox(b, sx0, sx1, yBot, sy1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
  }
  if (cheeks) {
    for (const sz of [-1, 1]) {
      const cz0 = sz < 0 ? z0 - 0.34 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.34;
      addBox(b, x0, x1, yBot, yTop + 0.14, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Anchored Hanji-Lattice Doors / Window Wall (ZERO fl2 quads, >= 25 mm face separation).
 */
function addSolidHanjiDoors(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 3,
  mullionHex = FORT_PAL.cedarMid,
  frameHex = FORT_PAL.walnut,
  backingHex = FORT_PAL.plasterShade,
  glowHex = FORT_PAL.glowWarm,
  litMask = null,
  mullionProj = 0.16,
  frameProj = 0.11,
  mullionHalfW = 0.07,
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

  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.024, 0.032, backingHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.07, y0 + 0.07, -0.056, frameProj, frameHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.07, y1 + 0.07, -0.056, frameProj, frameHex, BUCKET.MATTE, true);

  const gBot = y0 + 0.16;
  const gTop = y1 - 0.16;
  for (let i = 0; i < bays; i++) {
    const lit = litMask ? litMask(i, bays) : true;
    if (lit && gTop > gBot + 0.16) {
      const bu0 = u0 + i * bayW + mullionHalfW + 0.055;
      const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.055;
      if (bu1 > bu0 + 0.14) {
        pushSlab(bu0, bu1, gBot, gTop, 0.006, 0.068, glowHex, BUCKET.GLOW, false);
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.088, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Watertight 4-sided Korean Stone Lantern (seokdeung) with capped overlapping frustums (~96 tris).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.88 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.28 * s, z - 0.42 * s, z + 0.42 * s, FORT_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.38 * s, r0: 0.24 * s, r1: 0.16 * s, sides: 4, hex: FORT_PAL.graniteLight, capTop: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.34 * s, y1: y + 1.62 * s, r0: 0.20 * s, r1: 0.42 * s, sides: 4, hex: FORT_PAL.graniteBright, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.58 * s, y1: y + 2.14 * s, r0: 0.25 * s, r1: 0.25 * s, sides: 4, hex: FORT_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: true });
  const cOff = 0.175 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.58 * s, y + 2.16 * s, mz - 0.042 * s, mz + 0.042 * s, FORT_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.52 * s, r0: 0.58 * s, r1: 0.16 * s, sides: 4, hex: FORT_PAL.graniteLight, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.48 * s, y1: y + 2.74 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: FORT_PAL.graniteBright, capTop: false });
}

/**
 * Watertight Fortress Beacon Brazier (bongsu fire-signal pedestal) with solid overlapping tiers.
 */
function addFortressBrazier(b, { x = 0, z = 0, y = 0, scale = 1.0 } = {}) {
  const s = scale;
  addBox(b, x - 0.85 * s, x + 0.85 * s, y - 0.04, y + 0.36 * s, z - 0.85 * s, z + 0.85 * s, FORT_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.62 * s, x + 0.62 * s, y + 0.32 * s, y + 0.82 * s, z - 0.62 * s, z + 0.62 * s, FORT_PAL.graniteMid, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.78 * s, y1: y + 1.24 * s, r0: 0.44 * s, r1: 0.66 * s, sides: 6, hex: FORT_PAL.ironDark, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.18 * s, y1: y + 1.56 * s, r0: 0.48 * s, r1: 0.22 * s, sides: 6, hex: FORT_PAL.glowEmber, bucket: BUCKET.GLOW, capTop: true });
}

/**
 * Continuous multi-ring 4-sided tapered tube with exact shared ring vertices (0.00 mm joint gap).
 */
function addContinuousTaperedTrunk(b, rings, segHexes, { capStart = false, capEnd = false } = {}) {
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
  if (capStart) {
    const a = pts[0];
    b.pushQuad(BUCKET.MATTE, a[3], a[2], a[1], a[0], segHexes[0]);
  }
  if (capEnd) {
    const e = pts[pts.length - 1];
    b.pushQuad(BUCKET.MATTE, e[0], e[1], e[2], e[3], segHexes[segHexes.length - 1]);
  }
}

/**
 * Grounded Korean Red Pine (sonamu): welded continuous tapered trunk rooted below y = 0
 * and deeply penetrating crown interior; lateral boughs start inside trunk and terminate
 * deeply inside each canopy blob center without grazing the canopy skin.
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.42, leanZ = 0.20, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.14, z];
  const pLower = [x + leanX * 0.40 * s, y + 2.00 * s, z + leanZ * 0.38 * s];
  const pCrown = [x + leanX * 1.00 * s, y + 4.65 * s, z + leanZ * 0.94 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.24 * s },
      { pos: pLower, r: 0.17 * s },
      { pos: pCrown, r: 0.125 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.18 * s, z: pCrown[2],
    rx: 1.88 * s, ry: 0.92 * s, rz: 1.76 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.48 * s, y + 2.35 * s, z + leanZ * 0.45 * s];
  const pB2 = [x + leanX * 0.76 * s, y + 3.45 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.26, dy: 1.08, dz: 0.54, rx: 1.44, ry: 0.72, rz: 1.34 },
    { from: pB2, dx: -1.18, dy: 0.54, dz: -0.50, rx: 1.36, ry: 0.68, rz: 1.28 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.092 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.12 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.70, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded Korean Zelkova Courtyard Tree (single tapered trunk + deep canopy penetration).
 */
function addGroundedZelkova(b, { x = 0, z = 0, y = 0, scale = 1.0, seed = 1 } = {}) {
  const s = scale;
  const p0 = [x, y - 0.14, z];
  const pMid = [x + 0.10 * s, y + 2.15 * s, z - 0.06 * s];
  const pTop = [x + 0.04 * s, y + 4.30 * s, z + 0.06 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.26 * s },
      { pos: pMid, r: 0.19 * s },
      { pos: pTop, r: 0.13 * s },
    ],
    ['#5b4f42', '#6a5b4c']
  );
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.24 * s, z: pTop[2],
    rx: 2.15 * s, ry: 1.28 * s, rz: 2.02 * s,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
    jit: 0.08, sub: 0, flattenBottom: 0.76, seed: seed + 17,
  });
  for (const [i, br] of [[0, [1.28, 0.85, 0.56]], [1, [-1.22, 0.72, -0.58]]]) {
    const tip = [pMid[0] + br[0] * s, pMid[1] + br[1] * s + 1.10 * s, pMid[2] + br[2] * s];
    addStrut(b, pMid, tip, 0.10 * s, '#635547', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.14 * s, z: tip[2],
      rx: 1.50 * s, ry: 0.94 * s, rz: 1.42 * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.08, sub: 0, flattenBottom: 0.76, seed: seed + 51 + i * 23,
    });
  }
}

/**
 * Watertight Joseon Crenellated Parapet Row (yeojang) along X or Z.
 * Each merlon has a solid white-plaster or stone core topped by an overhanging
 * dark-giwa coping cap with solid -Y soffit (30 mm vertical embed, >= 30 mm overhang).
 */
function addParapetMerlons(b, {
  axis = 'x',
  u0, u1, fixedCoord,
  yBase,
  count = 4,
  gap = 0.50,
  thick = 0.52,
  merlonH = 0.92,
  bodyHex = FORT_PAL.plasterWarm,
  capHex = FORT_PAL.giwaDark,
} = {}) {
  const totalLen = u1 - u0;
  const segLen = (totalLen - gap * (count - 1)) / count;
  if (segLen < 0.4) return;
  const ht = thick * 0.5;
  for (let i = 0; i < count; i++) {
    const a = u0 + i * (segLen + gap);
    const e = a + segLen;
    if (axis === 'x') {
      addBox(b, a, e, yBase - 0.05, yBase + merlonH, fixedCoord - ht, fixedCoord + ht, bodyHex, BUCKET.MATTE);
      addBox(
        b,
        a - 0.06, e + 0.06,
        yBase + merlonH - 0.03, yBase + merlonH + 0.15,
        fixedCoord - ht - 0.07, fixedCoord + ht + 0.07,
        capHex, BUCKET.MATTE, { bottom: true }
      );
    } else {
      addBox(b, fixedCoord - ht, fixedCoord + ht, yBase - 0.05, yBase + merlonH, a, e, bodyHex, BUCKET.MATTE);
      addBox(
        b,
        fixedCoord - ht - 0.07, fixedCoord + ht + 0.07,
        yBase + merlonH - 0.03, yBase + merlonH + 0.15,
        a - 0.06, e + 0.06,
        capHex, BUCKET.MATTE, { bottom: true }
      );
    }
  }
}

/**
 * Solid 3D Korean Gatehouse Pavilion (munnu) built atop a fortress rampart.
 * Uses triangulated meshBotY / meshTopY & minRoofTopOverRect so every column
 * embeds cleanly into the paljak soffit with 0 protrusions and 0 air gaps.
 */
function addFortressGatehouse(b, {
  cx = 0, cz = 0, baseY = 4.60,
  deckHalfX = 7.4, deckHalfZ = 3.2,
  coreHalfX = 5.4, coreHalfZ = 2.0,
  eaveX = 8.4, eaveZ = 4.2, ridgeX = 4.9,
  colH = 3.20, roofRise = 3.70, peakY = 12.40,
  colHex = FORT_PAL.crimson,
  beamHex = FORT_PAL.celadon,
  beamAltHex = FORT_PAL.ochre,
  wallHex = FORT_PAL.plasterWarm,
  railHex = FORT_PAL.cedarMid,
  withLanterns = true,
  withSignboard = true,
} = {}) {
  const yStyl = baseY + 0.34;
  const yMaru = yStyl + 0.16;
  // Granite stylobate pad + solid 3D pine maru veranda floor
  addBox(b, cx - deckHalfX, cx + deckHalfX, baseY - 0.06, yStyl, cz - deckHalfZ, cz + deckHalfZ, FORT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, cx - deckHalfX + 0.24, cx + deckHalfX - 0.24, yStyl, yMaru, cz - deckHalfZ + 0.22, cz + deckHalfZ - 0.22, FORT_PAL.maruLight, BUCKET.MATTE);

  const eaveH = yMaru + colH;
  const ridgeH = eaveH + roofRise;
  const roof = addClosedPaljakRoof(b, {
    cx, cz,
    eaveX, eaveZ, ridgeX,
    eaveH, ridgeH, topH: peakY,
    eaveLift: 0.38, ridgeLift: 0.18,
    roofThick: 0.38, xSegs: 2, zSegs: 2, gableSplit: 0.46,
    gableHex: wallHex,
  });

  // Recessed timber & plaster upper gatehouse core capped strictly below outer roof tiles
  const coreRoofMinY = minRoofTopOverRect(roof, cx - coreHalfX, cx + coreHalfX, cz - coreHalfZ, cz + coreHalfZ);
  const coreTopY = Math.min(coreRoofMinY - 0.16, eaveH + 0.85);
  addBox(b, cx - coreHalfX, cx + coreHalfX, yStyl, coreTopY, cz - coreHalfZ, cz + coreHalfZ, wallHex, BUCKET.MATTE);

  // Warm glowing hanji lattice windows on South (+Z) and North (-Z) core walls
  addSolidHanjiDoors(b, {
    u0: cx - coreHalfX + 0.65, u1: cx + coreHalfX - 0.65,
    y0: yMaru + 0.14, y1: Math.min(coreTopY - 0.42, yMaru + 2.55),
    wallCoord: cz + coreHalfZ,
    face: '+z', bays: 3,
    mullionHex: FORT_PAL.cedarDark, frameHex: FORT_PAL.walnut,
    glowHex: FORT_PAL.glowWarm,
  });
  addSolidHanjiDoors(b, {
    u0: cx - coreHalfX + 1.05, u1: cx + coreHalfX - 1.05,
    y0: yMaru + 0.22, y1: Math.min(coreTopY - 0.46, yMaru + 2.45),
    wallCoord: cz - coreHalfZ,
    face: '-z', bays: 2,
    mullionHex: FORT_PAL.cedarDark, frameHex: FORT_PAL.walnut,
    glowHex: FORT_PAL.glowSoft,
  });

  // Perimeter colonnade (4 front + 4 rear + 2 mid-side columns) seated directly into roof soffit
  const colZ = deckHalfZ - 0.56;
  const colXs = [
    cx - deckHalfX + 0.70,
    cx - (deckHalfX - 0.70) * 0.34,
    cx + (deckHalfX - 0.70) * 0.34,
    cx + deckHalfX - 0.70,
  ];
  const colHalf = 0.16;
  let minFrontColTop = Infinity;
  let minRearColTop = Infinity;

  for (const sz of [-1, 1]) {
    const pz = cz + sz * colZ;
    for (const px of colXs) {
      const colTop = computeSeatedColTop(roof, px, pz, colHalf, colHalf);
      if (sz > 0) minFrontColTop = Math.min(minFrontColTop, colTop);
      else minRearColTop = Math.min(minRearColTop, colTop);
      addBox(b, px - 0.24, px + 0.24, yStyl, yMaru + 0.12, pz - 0.24, pz + 0.24, FORT_PAL.graniteDark, BUCKET.MATTE);
      addPillar(b, px - colHalf, px + colHalf, yMaru + 0.08, colTop, pz - colHalf, pz + colHalf, colHex, BUCKET.MATTE);
    }
  }
  // Mid-side columns on W and E ends
  for (const sx of [-1, 1]) {
    const px = sx < 0 ? colXs[0] : colXs[colXs.length - 1];
    const colTop = computeSeatedColTop(roof, px, cz, colHalf, colHalf);
    addBox(b, px - 0.24, px + 0.24, yStyl, yMaru + 0.12, cz - 0.24, cz + 0.24, FORT_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - colHalf, px + colHalf, yMaru + 0.08, colTop, cz - colHalf, cz + colHalf, colHex, BUCKET.MATTE);
  }

  // Dancheong perimeter tie beams (changbang), inset 35 mm inside column outer faces (0 Z-fighting)
  const frontBeamRoofMin = minRoofTopOverRect(roof, colXs[0], colXs[colXs.length - 1], cz + colZ - 0.12, cz + colZ + 0.12);
  const fBeamTop = Math.min(minFrontColTop - 0.06, frontBeamRoofMin - 0.14);
  addBox(b, colXs[0], colXs[colXs.length - 1], fBeamTop - 0.34, fBeamTop, cz + colZ - 0.12, cz + colZ + 0.12, beamHex, BUCKET.MATTE, { bottom: true });
  addBox(b, colXs[0] + 0.20, colXs[colXs.length - 1] - 0.20, fBeamTop - 0.50, fBeamTop - 0.32, cz + colZ - 0.09, cz + colZ + 0.09, beamAltHex, BUCKET.MATTE, { bottom: true });

  const rearBeamRoofMin = minRoofTopOverRect(roof, colXs[0], colXs[colXs.length - 1], cz - colZ - 0.12, cz - colZ + 0.12);
  const rBeamTop = Math.min(minRearColTop - 0.06, rearBeamRoofMin - 0.14);
  addBox(b, colXs[0], colXs[colXs.length - 1], rBeamTop - 0.34, rBeamTop, cz - colZ - 0.12, cz - colZ + 0.12, beamHex, BUCKET.MATTE, { bottom: true });

  // Side tie beams along Z on W and E ends
  const sideBeamTop = Math.min(fBeamTop, rBeamTop) - 0.06;
  for (const sx of [-1, 1]) {
    const px = sx < 0 ? colXs[0] : colXs[colXs.length - 1];
    addBox(b, px - 0.11, px + 0.11, sideBeamTop - 0.30, sideBeamTop, cz - colZ, cz + colZ, beamHex, BUCKET.MATTE, { bottom: true });
  }

  // Continuous gallery railing along front, rear, and sides (inset 45 mm inside column faces -> 0 Z-fighting)
  for (const sz of [-1, 1]) {
    const pz = cz + sz * colZ;
    addBox(b, colXs[0] + 0.12, colXs[colXs.length - 1] - 0.12, yMaru + 0.64, yMaru + 0.78, pz - 0.08, pz + 0.08, railHex, BUCKET.MATTE, { bottom: true });
  }
  for (const sx of [-1, 1]) {
    const px = sx < 0 ? colXs[0] : colXs[colXs.length - 1];
    addBox(b, px - 0.08, px + 0.08, yMaru + 0.64, yMaru + 0.78, cz - colZ + 0.12, cz + colZ - 0.12, railHex, BUCKET.MATTE, { bottom: true });
  }

  // Solid 3D Calligraphy Signboard Plaque (hyeonpan) anchored cleanly into front tie beam
  if (withSignboard) {
    const signZ0 = cz + colZ + 0.06;
    const signZ1 = cz + colZ + 0.24;
    addBox(b, cx - 1.45, cx + 1.45, fBeamTop - 0.88, fBeamTop - 0.08, signZ0, signZ1, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, cx - 1.24, cx + 1.24, fBeamTop - 0.76, fBeamTop - 0.20, signZ1 - 0.02, signZ1 + 0.045, FORT_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });
  }

  // Solid 3D Hanging Gatehouse Lanterns anchored directly to front tie beam (0% downward block)
  if (withLanterns) {
    const lTop = fBeamTop - 0.46;
    const pz = cz + colZ;
    for (const lx of [cx - 3.6, cx + 3.6]) {
      addBox(b, lx - 0.045, lx + 0.045, lTop - 0.32, lTop + 0.08, pz - 0.045, pz + 0.045, FORT_PAL.walnut, BUCKET.MATTE);
      addBox(b, lx - 0.24, lx + 0.24, lTop - 0.38, lTop - 0.28, pz - 0.24, pz + 0.24, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
      addBox(b, lx - 0.18, lx + 0.18, lTop - 0.78, lTop - 0.36, pz - 0.18, pz + 0.18, FORT_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
    }
  }

  return roof;
}

// ============================================================================
// Archetype 1: shared-kr-eupseong-gate.glb (4 sites)
// Joseon Walled-Town Fortress Main Gate (Hongyemun), Munnu Pavilion & Crescent Ongseong
// Footprint: 42.0 x 32.0 m | Peak: 12.40 m | Skirt: minY = -7.20 m
// ============================================================================

function buildEupseongGate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.06 },
    emissive: [0.96, 0.80, 0.45],
    seed: 7101,
  });

  // 1) Closed Grounded Perimeter Terrain Skirt (42.0 x 32.0 m, minY = -7.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 7.2,
    topHex: FORT_PAL.turfMid,
    sideHex: FORT_PAL.graniteDark,
    copingHex: FORT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // 2) Grounded 3D Flagstone Axial Gate Road & Non-Overlapping Flanking Plazas (y: 0.0..0.04 m)
  addBox(b, -3.5, 3.5, 0.0, 0.04, -14.8, 14.8, FORT_PAL.plazaLight, BUCKET.MATTE);
  for (const [xa, xb] of [[-11.0, -3.54], [3.54, 11.0]]) {
    addBox(b, xa, xb, 0.0, 0.04, 4.2, 14.2, FORT_PAL.plazaPath, BUCKET.MATTE);
  }
  for (const [xa, xb] of [[-10.0, -3.54], [3.54, 10.0]]) {
    addBox(b, xa, xb, 0.0, 0.04, -13.6, -5.0, FORT_PAL.plazaPath, BUCKET.MATTE);
  }

  // 3) Single Continuous Battered Ashlar Granite Rampart Wings (West x:-19.6..-3.4, East x:3.4..19.6, h = 4.60 m)
  const wallH = 4.60;
  for (const [xa, xb] of [[-19.6, -3.4], [3.4, 19.6]]) {
    addTaperedBox(
      b,
      xa - 0.24, xb + 0.24, -4.90, 3.90,
      xa + 0.10, xb - 0.10, -4.25, 3.25,
      0.0, wallH - 0.06,
      FORT_PAL.graniteMid, true, BUCKET.MATTE
    );
    // Proud mid-height granite stringcourse (inset from central gate passage) & top cornice wrapping rampart crown
    const scX0 = xa < 0 ? xa - 0.14 : xa + 0.06;
    const scX1 = xa < 0 ? xb - 0.06 : xb + 0.14;
    addBox(b, scX0, scX1, 2.22, 2.46, -4.64, 3.64, FORT_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
    addBox(b, xa + 0.04, xb - 0.04, wallH - 0.18, wallH + 0.04, -4.34, 3.34, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 4) Central Rainbow Stone Arch Bridge (hongyemun, x: -3.5..3.5, clear walkable opening y: 0..3.15 m)
  // Solid overlapping voussoir spandrel blocks capped 60 mm below rampart cornice top
  const archBlocks = [
    [-3.55, -2.55, 2.65, wallH - 0.08],
    [-2.62, -1.55, 3.10, wallH - 0.08],
    [-1.62, 1.62, 3.38, wallH - 0.08],
    [1.55, 2.62, 3.10, wallH - 0.08],
    [2.55, 3.55, 2.65, wallH - 0.08],
  ];
  for (const [ax0, ax1, ay0, ay1] of archBlocks) {
    addBox(b, ax0, ax1, ay0, ay1, -4.20, 3.20, FORT_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  }
  // Proud granite keystone & arch ring trim on south (+Z) and north (-Z) facades
  addBox(b, -0.58, 0.58, 3.32, 4.42, 3.12, 3.34, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -0.58, 0.58, 3.32, 4.42, -4.34, -4.12, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // Heavy Open Iron-Studded Wooden Gate Leaves seated against inner passage piers (clear of battered stone wall)
  for (const sx of [-1, 1]) {
    const gx0 = sx < 0 ? -3.22 : 3.02;
    const gx1 = sx < 0 ? -3.02 : 3.22;
    addBox(b, gx0, gx1, 0.00, 3.05, -1.90, 0.90, FORT_PAL.crimsonDark, BUCKET.MATTE);
    for (const barY of [0.85, 1.65, 2.45]) {
      const bx0 = sx < 0 ? -3.06 : 2.96;
      const bx1 = sx < 0 ? -2.96 : 3.06;
      addBox(b, bx0, bx1, barY - 0.08, barY + 0.08, -1.78, 0.78, FORT_PAL.ironDark, BUCKET.MATTE, { bottom: true });
    }
  }

  // 5) Crenellated Lime-Plaster & Giwa Parapets (yeojang) on West and East Ramparts
  addParapetMerlons(b, { axis: 'x', u0: -19.2, u1: -8.2, fixedCoord: 2.95, yBase: wallH + 0.04, count: 3, gap: 0.45, bodyHex: FORT_PAL.plasterWarm });
  addParapetMerlons(b, { axis: 'x', u0: 8.2, u1: 19.2, fixedCoord: 2.95, yBase: wallH + 0.04, count: 3, gap: 0.45, bodyHex: FORT_PAL.plasterWarm });
  addParapetMerlons(b, { axis: 'z', u0: -3.9, u1: 2.5, fixedCoord: -19.15, yBase: wallH + 0.04, count: 2, gap: 0.45, bodyHex: FORT_PAL.plasterWarm });
  addParapetMerlons(b, { axis: 'z', u0: -3.9, u1: 2.5, fixedCoord: 19.15, yBase: wallH + 0.04, count: 2, gap: 0.45, bodyHex: FORT_PAL.plasterWarm });

  // 6) Two-Tier Gatehouse Pavilion (munnu) atop the central rainbow arch (peak = 12.40 m)
  addFortressGatehouse(b, {
    cx: 0, cz: -0.50, baseY: wallH,
    deckHalfX: 7.4, deckHalfZ: 3.2,
    coreHalfX: 5.2, coreHalfZ: 1.9,
    eaveX: 8.5, eaveZ: 4.3, ridgeX: 5.0,
    colH: 3.15, roofRise: 3.65, peakY: 12.40,
    colHex: FORT_PAL.crimson,
    beamHex: FORT_PAL.celadon,
    beamAltHex: FORT_PAL.ochre,
  });

  // 7) Crescent Barbican Walls (ongseong) flanking front approach (x: -11.4..-5.8 and 5.8..11.4, z: 3.8..11.0)
  for (const sx of [-1, 1]) {
    const ox0 = sx < 0 ? -11.6 : 5.8;
    const ox1 = sx < 0 ? -5.8 : 11.6;
    const outerX = sx < 0 ? -10.6 : 10.6;
    // Side barbican wing terminating cleanly inside rear face of front return wall (60 mm vertical step -> 0 Z-fight)
    addTaperedBox(
      b,
      outerX - 1.15, outerX + 1.15, 3.6, 9.0,
      outerX - 0.92, outerX + 0.92, 3.8, 9.0,
      0.0, 3.14, FORT_PAL.graniteMid, true, BUCKET.MATTE
    );
    // Front curved-inward barbican return wall along X
    addTaperedBox(
      b,
      ox0, ox1, 8.8, 11.1,
      ox0 + 0.16, ox1 - 0.16, 9.0, 10.9,
      0.0, 3.20, FORT_PAL.graniteLight, true, BUCKET.MATTE
    );
    addParapetMerlons(b, {
      axis: 'x', u0: ox0 + 0.34, u1: ox1 - 0.34, fixedCoord: 10.52,
      yBase: 3.20, count: 2, gap: 0.38, merlonH: 0.72, bodyHex: FORT_PAL.plasterWarm,
    });
  }

  // 8) Rear Granite Rampart Stairs ascending the inner north rampart (-Z)
  addFlushStairs(b, {
    x0: -14.8, x1: -9.8, z0: -8.6, z1: -4.7,
    yBot: 0.0, yTop: wallH, steps: 6, dir: '-z',
  });
  addFlushStairs(b, {
    x0: 9.8, x1: 14.8, z0: -8.6, z1: -4.7,
    yBot: 0.0, yTop: wallH, steps: 6, dir: '-z',
  });

  // 9) Rampart Beacon Brazier, Approach Stone Lanterns & Grounded Plaza Trees
  addFortressBrazier(b, { x: -13.8, z: -0.4, y: wallH, scale: 0.96 });
  addCleanStoneLantern(b, { x: -5.2, z: 12.6, y: 0.0, scale: 0.90 });
  addCleanStoneLantern(b, { x: 5.2, z: 12.6, y: 0.0, scale: 0.90 });

  addGroundedPine(b, { x: -16.4, z: 11.2, y: 0.0, scale: 0.96, leanX: 0.45, leanZ: 0.20, seed: 7111 });
  addGroundedZelkova(b, { x: 16.4, z: 11.0, y: 0.0, scale: 0.94, seed: 7129 });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-mountain-fortress-gate.glb (7 sites)
// Mountain Pass Fortress Gatehouse (Sanseong Gwammun) & Elevated Watchtower (Jangdae)
// Footprint: 40.0 x 30.0 m | Peak: 13.00 m | Deep Mountain Skirt: minY = -11.00 m
// ============================================================================

function buildMountainFortressGate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.05 },
    emissive: [0.96, 0.78, 0.42],
    seed: 7201,
  });

  // 1) Extra-Deep Mountain Ridge Terrain Skirt (40.0 x 30.0 m, minY = -11.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.2, x1: 19.2, z0: -14.2, z1: 14.2,
    topY: 0.0,
    skirtDepth: 11.0,
    topHex: FORT_PAL.turfShade,
    sideHex: FORT_PAL.graniteFooting,
    copingHex: FORT_PAL.graniteDark,
    batter: 0.80,
    courses: 4,
    topSurface: true,
  });

  // 2) Rugged Cobblestone Mountain Pass Road & Non-Overlapping Flanking Aprons (y: 0.0..0.04 m)
  addBox(b, -3.3, 3.3, 0.0, 0.04, -13.6, 13.6, FORT_PAL.plazaPath, BUCKET.MATTE);
  for (const [xa, xb] of [[-7.8, -3.34], [3.34, 7.8]]) {
    addBox(b, xa, xb, 0.0, 0.04, 5.2, 13.0, FORT_PAL.graniteMid, BUCKET.MATTE);
  }

  // 3) Single Continuous Steep Cyclopean Granite Mountain Bastions (h = 6.00 m)
  const wallH = 6.00;
  // West Bastion (x: -18.6..-3.2, z: -4.8..4.8)
  addTaperedBox(b, -18.8, -3.15, -5.0, 5.0, -18.0, -3.25, -4.2, 4.2, 0.0, wallH, FORT_PAL.graniteDark, true, BUCKET.MATTE);
  // Protruding West Corner Buttress (chi, +60 mm taller stepped turret cap -> 0 Z-fighting)
  addTaperedBox(b, -18.4, -14.2, 4.4, 6.2, -18.1, -14.5, 4.2, 5.9, 0.0, wallH + 0.06, FORT_PAL.graniteWeathered, true, BUCKET.MATTE);

  // East Bastion (x: 3.2..18.6, z: -5.4..5.2) carrying the Commander's Watchtower
  addTaperedBox(b, 3.15, 18.8, -5.6, 5.4, 3.25, 18.0, -4.8, 4.6, 0.0, wallH, FORT_PAL.graniteDark, true, BUCKET.MATTE);
  // Protruding East Corner Buttress (chi, +60 mm taller stepped turret cap -> 0 Z-fighting)
  addTaperedBox(b, 14.0, 18.4, 4.6, 6.4, 14.3, 18.1, 4.4, 6.1, 0.0, wallH + 0.06, FORT_PAL.graniteWeathered, true, BUCKET.MATTE);

  // 4) Heavy Timber-Lintel Mountain Pass Gate (gwammun, clear opening x: -3.1..3.1, y: 0..3.95 m)
  // Granite corbel shoulders
  addBox(b, -3.40, -2.55, 3.20, 4.10, -4.25, 4.15, FORT_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, 2.55, 3.40, 3.20, 4.10, -4.25, 4.15, FORT_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  // Massive weathered walnut timber lintel beam + upper stone bridge wall (capped 60 mm below bastion top)
  addBox(b, -3.45, 3.45, 3.95, 4.48, -4.28, 4.28, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
  addBox(b, -3.40, 3.40, 4.44, wallH - 0.06, -4.20, 4.20, FORT_PAL.graniteDark, BUCKET.MATTE, { bottom: true });

  // Iron-studded heavy wooden double doors wedged wide open against inner pass walls
  for (const sx of [-1, 1]) {
    const gx0 = sx < 0 ? -3.22 : 3.02;
    const gx1 = sx < 0 ? -3.02 : 3.22;
    addBox(b, gx0, gx1, 0.04, 3.70, -2.20, 1.40, FORT_PAL.cedarDark, BUCKET.MATTE);
    for (const barY of [1.10, 2.55]) {
      const bx0 = sx < 0 ? -3.06 : 2.96;
      const bx1 = sx < 0 ? -2.96 : 3.06;
      addBox(b, bx0, bx1, barY - 0.09, barY + 0.09, -2.05, 1.25, FORT_PAL.ironDark, BUCKET.MATTE, { bottom: true });
    }
  }

  // 5) Stone Crenellated Parapets along West Bastion & Front Buttresses
  addParapetMerlons(b, { axis: 'x', u0: -17.6, u1: -7.8, fixedCoord: 3.90, yBase: wallH, count: 3, gap: 0.42, merlonH: 0.88, bodyHex: FORT_PAL.graniteMid, capHex: FORT_PAL.basaltDark });
  addParapetMerlons(b, { axis: 'z', u0: -3.8, u1: 3.6, fixedCoord: -17.7, yBase: wallH, count: 2, gap: 0.40, merlonH: 0.88, bodyHex: FORT_PAL.graniteMid, capHex: FORT_PAL.basaltDark });
  addParapetMerlons(b, { axis: 'x', u0: 14.5, u1: 17.8, fixedCoord: 5.75, yBase: wallH + 0.06, count: 1, gap: 0.36, merlonH: 0.82, bodyHex: FORT_PAL.graniteMid, capHex: FORT_PAL.basaltDark });
  addParapetMerlons(b, { axis: 'x', u0: -17.8, u1: -14.7, fixedCoord: 5.55, yBase: wallH + 0.06, count: 1, gap: 0.36, merlonH: 0.82, bodyHex: FORT_PAL.graniteMid, capHex: FORT_PAL.basaltDark });

  // 6) Single-Tier Mountain Pass Gatehouse Pavilion (center x = 0, peak = 13.00 m)
  addFortressGatehouse(b, {
    cx: 0, cz: 0.0, baseY: wallH,
    deckHalfX: 7.0, deckHalfZ: 3.1,
    coreHalfX: 4.8, coreHalfZ: 1.85,
    eaveX: 7.9, eaveZ: 4.1, ridgeX: 4.6,
    colH: 2.95, roofRise: 3.05, peakY: 13.00,
    colHex: FORT_PAL.cedarDark,
    beamHex: FORT_PAL.walnut,
    beamAltHex: FORT_PAL.cedarMid,
    wallHex: FORT_PAL.plasterShade,
    railHex: FORT_PAL.walnut,
  });

  // 7) Elevated Commander's Watchtower (jangdae) on East Bastion (x: 10.0..16.4, z: -3.2..3.0, baseY = 6.00 m)
  const wtCx = 13.2;
  const wtCz = -0.1;
  const wtDeckY = wallH + 0.52;
  addBox(b, wtCx - 3.1, wtCx + 3.1, wallH - 0.06, wtDeckY, wtCz - 3.0, wtCz + 3.0, FORT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, wtCx - 2.85, wtCx + 2.85, wtDeckY, wtDeckY + 0.14, wtCz - 2.75, wtCz + 2.75, FORT_PAL.maruLight, BUCKET.MATTE);
  const wtRoof = addClosedPaljakRoof(b, {
    cx: wtCx, cz: wtCz,
    eaveX: 3.8, eaveZ: 3.6, ridgeX: 2.0,
    eaveH: wtDeckY + 2.80, ridgeH: wtDeckY + 4.75, topH: 11.75,
    eaveLift: 0.30, ridgeLift: 0.14, roofThick: 0.32,
    xSegs: 2, zSegs: 2, gableSplit: 0.45,
    gableHex: FORT_PAL.walnut,
  });
  // 4 corner watchtower columns seated into triangulated soffit
  const wtColHalf = 0.15;
  const wtOffsets = [[-2.35, -2.25], [2.35, -2.25], [-2.35, 2.25], [2.35, 2.25]];
  let minWtColTop = Infinity;
  for (const [ox, oz] of wtOffsets) {
    const px = wtCx + ox, pz = wtCz + oz;
    const cTop = computeSeatedColTop(wtRoof, px, pz, wtColHalf, wtColHalf);
    minWtColTop = Math.min(minWtColTop, cTop);
    addBox(b, px - 0.22, px + 0.22, wtDeckY, wtDeckY + 0.24, pz - 0.22, pz + 0.22, FORT_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - wtColHalf, px + wtColHalf, wtDeckY + 0.20, cTop, pz - wtColHalf, pz + wtColHalf, FORT_PAL.cedarDark, BUCKET.MATTE);
  }
  const wtBeamTop = Math.min(minWtColTop - 0.06, minRoofTopOverRect(wtRoof, wtCx - 2.35, wtCx + 2.35, wtCz - 2.25, wtCz + 2.25) - 0.14);
  for (const sz of [-1, 1]) {
    const pz = wtCz + sz * 2.25;
    addBox(b, wtCx - 2.35, wtCx + 2.35, wtBeamTop - 0.28, wtBeamTop, pz - 0.10, pz + 0.10, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, wtCx - 2.20, wtCx + 2.20, wtDeckY + 0.68, wtDeckY + 0.80, pz - 0.06, pz + 0.06, FORT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }
  for (const sx of [-1, 1]) {
    const px = wtCx + sx * 2.35;
    addBox(b, px - 0.10, px + 0.10, wtBeamTop - 0.28, wtBeamTop, wtCz - 2.25, wtCz + 2.25, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, px - 0.06, px + 0.06, wtDeckY + 0.68, wtDeckY + 0.80, wtCz - 2.10, wtCz + 2.10, FORT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }
  // Signal Drum on Solid Wooden Cradle Stand on rear side of Watchtower (clear of front lantern)
  const dmY = wtDeckY + 0.14;
  const dmCz = wtCz - 0.85;
  addBox(b, wtCx - 0.56, wtCx + 0.56, dmY, dmY + 0.72, dmCz - 0.28, dmCz + 0.28, FORT_PAL.walnut, BUCKET.MATTE);
  addBox(b, wtCx - 0.46, wtCx + 0.46, dmY + 0.68, dmY + 1.48, dmCz - 0.46, dmCz + 0.46, FORT_PAL.crimson, BUCKET.MATTE, { bottom: true });
  addBox(b, wtCx - 0.34, wtCx + 0.34, dmY + 0.80, dmY + 1.36, dmCz - 0.52, dmCz + 0.52, FORT_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });
  // Watchtower Hanging Lantern on forward bay (0% blocked downward!)
  const wLTop = wtDeckY + 2.55;
  const wLCz = wtCz + 0.95;
  addBox(b, wtCx - 0.04, wtCx + 0.04, wLTop - 0.06, wtRoof.meshBotY(wtCx, wLCz) + 0.10, wLCz - 0.04, wLCz + 0.04, FORT_PAL.walnut, BUCKET.MATTE);
  addBox(b, wtCx - 0.22, wtCx + 0.22, wLTop - 0.10, wLTop, wLCz - 0.22, wLCz + 0.22, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
  addBox(b, wtCx - 0.17, wtCx + 0.17, wLTop - 0.48, wLTop - 0.08, wLCz - 0.17, wLCz + 0.17, FORT_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // 8) Solid Commander's Flagstaff & Battle Pennant on East Buttress + Signal Brazier on West Bastion
  const fx = 16.4, fz = 4.6;
  addBox(b, fx - 0.48, fx + 0.48, wallH, wallH + 0.46, fz - 0.48, fz + 0.48, FORT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, fx - 0.09, fx + 0.09, wallH + 0.38, wallH + 5.75, fz - 0.09, fz + 0.09, FORT_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, fx - 0.15, fx + 0.15, wallH + 5.68, wallH + 5.96, fz - 0.15, fz + 0.15, FORT_PAL.ochre, BUCKET.MATTE, { bottom: true });
  // Solid 3D pennant embedded 30 mm into flagstaff (zero fl2, zero gap)
  addBox(b, fx + 0.06, fx + 1.86, wallH + 4.25, wallH + 5.45, fz - 0.04, fz + 0.04, FORT_PAL.crimsonBright, BUCKET.MATTE, { bottom: true });

  addFortressBrazier(b, { x: -13.2, z: 0.4, y: wallH, scale: 1.02 });

  // 9) Rugged Inner Mountain Stone Stairs (-Z) & Mountain Red Pines
  addFlushStairs(b, {
    x0: -14.2, x1: -9.0, z0: -10.4, z1: -4.8,
    yBot: 0.0, yTop: wallH, steps: 5, dir: '-z',
    stepHex: FORT_PAL.graniteMid, altHex: FORT_PAL.graniteDark, cheekHex: FORT_PAL.graniteFooting,
  });
  addFlushStairs(b, {
    x0: 8.6, x1: 13.6, z0: -10.6, z1: -5.2,
    yBot: 0.0, yTop: wallH, steps: 5, dir: '-z',
    stepHex: FORT_PAL.graniteMid, altHex: FORT_PAL.graniteDark, cheekHex: FORT_PAL.graniteFooting,
  });

  // Compact solid granite entry bollards framing south pass road
  for (const bx of [-4.6, 4.6]) {
    addBox(b, bx - 0.36, bx + 0.36, 0.0, 1.38, 10.24, 10.96, FORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, bx - 0.24, bx + 0.24, 1.36, 1.92, 10.36, 10.84, FORT_PAL.glowWarm, BUCKET.GLOW);
    addBox(b, bx - 0.44, bx + 0.44, 1.90, 2.18, 10.16, 11.04, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  addGroundedPine(b, { x: -15.4, z: 10.2, y: 0.0, scale: 1.02, leanX: 0.50, leanZ: 0.24, seed: 7211 });
  addGroundedPine(b, { x: 15.2, z: 10.4, y: 0.0, scale: 0.96, leanX: -0.46, leanZ: 0.22, seed: 7229 });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-coastal-dondae.glb (6 sites)
// Joseon Coastal Stone Bastion Fort (Dondae / Jin / Summit Altar Platform)
// Footprint: 34.0 x 34.0 m | Peak: 11.40 m | Extra-Deep Bluff Skirt: minY = -12.50 m
// ============================================================================

/**
 * Watertight Joseon Coastal Cannon (Hongipo) on Solid Wooden Carriage aiming -Z seaward.
 * Welded continuous tapered barrel + capped breech/muzzle rings embedded deeply into solid cheeks.
 */
function addCoastalCannon(b, { cx = 0, cz = -11.0, y = 4.35 } = {}) {
  // Solid timber naval gun carriage bed & cheeks resting flush on rampart stone deck
  addBox(b, cx - 0.56, cx + 0.56, y - 0.04, y + 0.22, cz - 0.62, cz + 0.80, FORT_PAL.walnut, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const kx0 = sx < 0 ? cx - 0.44 : cx + 0.24;
    const kx1 = sx < 0 ? cx - 0.24 : cx + 0.44;
    addBox(b, kx0, kx1, y + 0.18, y + 0.72, cz - 0.54, cz + 0.64, FORT_PAL.cedarMid, BUCKET.MATTE);
  }
  addBox(b, cx - 0.28, cx + 0.28, y + 0.20, y + 0.56, cz - 0.34, cz + 0.42, FORT_PAL.cedarDark, BUCKET.MATTE);

  // Single continuous welded tapered iron-bronze cannon barrel aiming -Z seaward
  const bY = y + 0.68;
  addContinuousTaperedTrunk(
    b,
    [
      { pos: [cx, bY - 0.02, cz + 0.72], r: 0.24 },
      { pos: [cx, bY + 0.02, cz - 0.28], r: 0.19 },
      { pos: [cx, bY + 0.06, cz - 1.38], r: 0.145 },
    ],
    [FORT_PAL.ironDark, FORT_PAL.basaltDark],
    { capStart: true, capEnd: true }
  );
  // Breech knob + trunnion bar (+45 mm proud of cheeks -> 0 Z-fighting) + muzzle collar
  addBox(b, cx - 0.14, cx + 0.14, bY - 0.14, bY + 0.12, cz + 0.68, cz + 0.94, FORT_PAL.basaltMid, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.485, cx + 0.485, bY - 0.08, bY + 0.10, cz - 0.22, cz - 0.02, FORT_PAL.ironDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.18, cx + 0.18, bY - 0.12, bY + 0.24, cz - 1.44, cz - 1.24, FORT_PAL.basaltMid, BUCKET.MATTE, { bottom: true });
}

function buildCoastalDondae() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.96, 0.80, 0.45],
    seed: 7301,
  });

  // 1) Extra-Deep Summit / Coastal Bluff Skirt (34.0 x 34.0 m, minY = -12.50 m)
  // Handles Manisan Chamseongdan 14.82 m drop (with yOff = -3.8 m => -16.30 m burial!)
  // and Ganghwa Gwangseongbo 8.01 m drop cleanly.
  addTerrainPlinthSkirt(b, {
    x0: -16.2, x1: 16.2, z0: -16.2, z1: 16.2,
    topY: 0.0,
    skirtDepth: 12.5,
    topHex: FORT_PAL.turfMid,
    sideHex: FORT_PAL.graniteFooting,
    copingHex: FORT_PAL.graniteDark,
    batter: 0.80,
    courses: 4,
    topSurface: true,
  });

  // 2) Grounded 3D Inner Fort Flagstone Courtyard & Non-Overlapping Southern Entrance Apron (y: 0.0..0.04 m)
  addBox(b, -9.45, 9.45, 0.0, 0.04, -9.45, 7.95, FORT_PAL.plazaLight, BUCKET.MATTE);
  addBox(b, -4.6, 4.6, 0.0, 0.04, 8.00, 15.6, FORT_PAL.plazaPath, BUCKET.MATTE);

  // 3) Single Continuous Battered Sea-Weathered Granite Bastion Perimeter (North, West, East edges, h = 4.35 m)
  // Leaves southern entrance (z > 8.0, x: -9.5..9.5) and inner courtyard wide open and walkable!
  const wallH = 4.35;
  // North seaward bastion wall (x: -13.0..13.0, z: -13.0..-9.5)
  addTaperedBox(b, -13.0, 13.0, -13.0, -9.5, -12.3, 12.3, -12.3, -9.7, 0.0, wallH - 0.06, FORT_PAL.graniteDark, true, BUCKET.MATTE);
  addBox(b, -12.38, 12.38, wallH - 0.18, wallH + 0.04, -12.38, -9.62, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // West bastion wall (x: -13.0..-9.5, z: -9.5..8.0, stepped 40 mm below North coping -> 0 Z-fighting)
  addTaperedBox(b, -13.0, -9.5, -9.55, 8.0, -12.3, -9.7, -9.55, 7.6, 0.0, wallH - 0.10, FORT_PAL.graniteDark, true, BUCKET.MATTE);
  addBox(b, -12.38, -9.62, wallH - 0.22, wallH, -9.58, 7.68, FORT_PAL.graniteMid, BUCKET.MATTE, { bottom: true });

  // East bastion wall (x: 9.5..13.0, z: -9.5..8.0, stepped 40 mm below North coping -> 0 Z-fighting)
  addTaperedBox(b, 9.5, 13.0, -9.55, 8.0, 9.7, 12.3, -9.55, 7.6, 0.0, wallH - 0.10, FORT_PAL.graniteDark, true, BUCKET.MATTE);
  addBox(b, 9.62, 12.38, wallH - 0.22, wallH, -9.58, 7.68, FORT_PAL.graniteMid, BUCKET.MATTE, { bottom: true });

  // Low South Flanking Portal Wing Walls framing the wide 9.0 m entrance (x: -12.4..-4.6 and 4.6..12.4, z: 7.4..8.4)
  for (const [wx0, wx1] of [[-12.4, -4.6], [4.6, 12.4]]) {
    addBox(b, wx0, wx1, 0.0, 2.15, 7.45, 8.35, FORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx0 - 0.08, wx1 + 0.08, 2.10, 2.30, 7.37, 8.43, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }
  // Monumental granite entrance piers framing south opening
  for (const px of [-4.6, 4.6]) {
    addBox(b, px - 0.56, px + 0.56, 0.0, 2.72, 7.28, 8.52, FORT_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, px - 0.68, px + 0.68, 2.68, 2.94, 7.16, 8.64, FORT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 4) Crenellated Coastal Gun Embrasure Parapets (pogwa) along N, W, E edges
  // North seaward merlons spaced cleanly around the 3 coastal cannons at x = -6.8, 0.0, +6.8
  for (const [u0, u1] of [[-12.1, -8.3], [-5.3, -1.5], [1.5, 5.3], [8.3, 12.1]]) {
    addBox(b, u0, u1, wallH, wallH + 0.92, -12.32, -11.74, FORT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, u0 - 0.06, u1 + 0.06, wallH + 0.89, wallH + 1.07, -12.40, -11.66, FORT_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  }
  addParapetMerlons(b, { axis: 'z', u0: -11.4, u1: 7.2, fixedCoord: -12.02, yBase: wallH, count: 4, gap: 0.48, merlonH: 0.88, bodyHex: FORT_PAL.graniteLight, capHex: FORT_PAL.basaltDark });
  addParapetMerlons(b, { axis: 'z', u0: -11.4, u1: 7.2, fixedCoord: 12.02, yBase: wallH, count: 4, gap: 0.48, merlonH: 0.88, bodyHex: FORT_PAL.graniteLight, capHex: FORT_PAL.basaltDark });

  // 5) 3 Bronze-Dark Coastal Cannons on Wooden Carriages aimed Seaward (-Z)
  for (const cx of [-6.8, 0.0, 6.8]) {
    addCoastalCannon(b, { cx, cz: -10.95, y: wallH + 0.04 });
  }

  // 6) Elevated Command Pavilion / Sacred Altar Shrine (coll [-4.5, 4.5, -8.5, -2.0, 9.4])
  const pCz = -5.25;
  const podH = 1.25;
  // Stepped dressed-granite altar/command podium
  addBox(b, -4.45, 4.45, 0.0, 0.62, pCz - 3.15, pCz + 3.15, FORT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -4.05, 4.05, 0.60, podH, pCz - 2.75, pCz + 2.75, FORT_PAL.graniteBright, BUCKET.MATTE);
  // Flush south entrance stairs ascending podium (step risers clear pCz + 3.15 by >= 50 mm -> 0 Z-fighting!)
  addFlushStairs(b, {
    x0: -1.85, x1: 1.85, z0: pCz + 2.75, z1: pCz + 4.55,
    yBot: 0.0, yTop: podH, steps: 4, dir: '+z',
    stepHex: FORT_PAL.graniteBright, altHex: FORT_PAL.graniteLight, cheekHex: FORT_PAL.graniteDark,
  });
  // Pine maru deck seated on podium
  const pMaruY = podH + 0.16;
  addBox(b, -3.72, 3.72, podH, pMaruY, pCz - 2.42, pCz + 2.42, FORT_PAL.maruLight, BUCKET.MATTE);

  // Closed Paljak Roof over Command Pavilion (peak = 9.40 m)
  const cmdRoof = addClosedPaljakRoof(b, {
    cx: 0, cz: pCz,
    eaveX: 4.85, eaveZ: 3.65, ridgeX: 2.55,
    eaveH: pMaruY + 3.15, ridgeH: pMaruY + 7.25, topH: 9.40,
    eaveLift: 0.34, ridgeLift: 0.16, roofThick: 0.34,
    xSegs: 2, zSegs: 2, gableSplit: 0.45,
    gableHex: FORT_PAL.plasterWarm,
  });
  // 8 vermilion columns seated cleanly into triangulated soffit
  const pColHalf = 0.145;
  const pColXs = [-3.25, -1.10, 1.10, 3.25];
  const pColZs = [pCz - 2.02, pCz + 2.02];
  let minPColTop = Infinity;
  for (const pz of pColZs) {
    for (const px of pColXs) {
      const cTop = computeSeatedColTop(cmdRoof, px, pz, pColHalf, pColHalf);
      minPColTop = Math.min(minPColTop, cTop);
      addBox(b, px - 0.22, px + 0.22, podH, pMaruY + 0.12, pz - 0.22, pz + 0.22, FORT_PAL.graniteDark, BUCKET.MATTE);
      addPillar(b, px - pColHalf, px + pColHalf, pMaruY + 0.08, cTop, pz - pColHalf, pz + pColHalf, FORT_PAL.crimson, BUCKET.MATTE);
    }
  }
  const pBeamTop = Math.min(minPColTop - 0.06, minRoofTopOverRect(cmdRoof, -3.25, 3.25, pCz - 2.02, pCz + 2.02) - 0.14);
  for (const pz of pColZs) {
    addBox(b, -3.25, 3.25, pBeamTop - 0.30, pBeamTop, pz - 0.105, pz + 0.105, FORT_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, -3.10, 3.10, pBeamTop - 0.44, pBeamTop - 0.28, pz - 0.08, pz + 0.08, FORT_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }
  for (const px of [-3.25, 3.25]) {
    addBox(b, px - 0.105, px + 0.105, pBeamTop - 0.30, pBeamTop, pCz - 2.02, pCz + 2.02, FORT_PAL.celadon, BUCKET.MATTE, { bottom: true });
  }
  // Open timber railings anchored deeply into pavilion columns (leaving south center bay open for entry stairs!)
  for (const [xa, xb] of [[-3.22, -1.12], [1.12, 3.22]]) {
    addBox(b, xa, xb, pMaruY + 0.64, pMaruY + 0.76, pCz + 2.02 - 0.06, pCz + 2.02 + 0.06, FORT_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }
  addBox(b, -3.22, 3.22, pMaruY + 0.64, pMaruY + 0.76, pCz - 2.02 - 0.06, pCz - 2.02 + 0.06, FORT_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  for (const px of [-3.25, 3.25]) {
    addBox(b, px - 0.06, px + 0.06, pMaruY + 0.64, pMaruY + 0.76, pCz - 2.00, pCz + 2.00, FORT_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }
  // Central Hanging Warm Coastal Beacon Lantern inside Command Pavilion (0% blocked downward)
  const cLanTop = pBeamTop - 0.10;
  addBox(b, -0.045, 0.045, cLanTop - 0.06, cmdRoof.meshBotY(0, pCz) + 0.12, pCz - 0.045, pCz + 0.045, FORT_PAL.walnut, BUCKET.MATTE);
  addBox(b, -0.26, 0.26, cLanTop - 0.12, cLanTop, pCz - 0.26, pCz + 0.26, FORT_PAL.walnut, BUCKET.MATTE, { bottom: true });
  addBox(b, -0.20, 0.20, cLanTop - 0.62, cLanTop - 0.10, pCz - 0.20, pCz + 0.20, FORT_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // 7) Towering Battle Pennant Flagpole (NW Bastion Corner -> exact peak 11.40 m!) & Coastal Beacon Brazier (NE Corner)
  const fx = -10.8, fz = -10.8;
  addBox(b, fx - 0.54, fx + 0.54, wallH - 0.04, wallH + 0.54, fz - 0.54, fz + 0.54, FORT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, fx - 0.10, fx + 0.10, wallH + 0.48, 11.12, fz - 0.10, fz + 0.10, FORT_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, fx - 0.16, fx + 0.16, 11.06, 11.40, fz - 0.16, fz + 0.16, FORT_PAL.ochre, BUCKET.MATTE, { bottom: true });
  // Solid 3D Crimson Commander's Battle Flag embedded 35 mm into mast
  addBox(b, fx + 0.065, fx + 2.25, 9.35, 10.82, fz - 0.045, fz + 0.045, FORT_PAL.crimsonBright, BUCKET.MATTE, { bottom: true });

  addFortressBrazier(b, { x: 10.8, z: -10.8, y: wallH + 0.04, scale: 1.05 });

  // 8) Inner Stone Rampart Stairs climbing up W and E fort walls from inner courtyard (clear of x = +-9.45 courtyard edge!)
  addFlushStairs(b, {
    x0: -9.38, x1: -7.50, z0: 0.2, z1: 6.4,
    yBot: 0.0, yTop: wallH, steps: 6, dir: '+z',
    stepHex: FORT_PAL.graniteLight, altHex: FORT_PAL.graniteMid, cheekHex: FORT_PAL.graniteDark,
  });
  addFlushStairs(b, {
    x0: 7.50, x1: 9.38, z0: 0.2, z1: 6.4,
    yBot: 0.0, yTop: wallH, steps: 6, dir: '+z',
    stepHex: FORT_PAL.graniteLight, altHex: FORT_PAL.graniteMid, cheekHex: FORT_PAL.graniteDark,
  });

  // 9) Entrance Stone Lanterns & Wind-Sculpted Coastal Red Pines outside fort walls
  addCleanStoneLantern(b, { x: -5.4, z: 12.2, y: 0.0, scale: 0.88 });
  addCleanStoneLantern(b, { x: 5.4, z: 12.2, y: 0.0, scale: 0.88 });

  addGroundedPine(b, { x: -14.0, z: 12.4, y: 0.0, scale: 0.90, leanX: 0.56, leanZ: 0.26, seed: 7311 });
  addGroundedPine(b, { x: 14.0, z: 12.0, y: 0.0, scale: 0.88, leanX: -0.52, leanZ: 0.24, seed: 7329 });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'eupseong-gate': {
    id: 'shared-kr-eupseong-gate',
    prefix: 'kr_eupseong_gate',
    name: 'Korean Joseon Eupseong Fortress Main Gate and Crescent Barbican Archetype (한국 조선 읍성 홍예문 성루와 옹성 아키타입)',
    origin: [126.704622, 35.430776],
    exR: 25,
    tcR: 28,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '읍성',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Joseon walled-town eupseong fortress gates with battered ashlar granite ramparts, central rainbow stone arch passage (hongyemun), two-tier hip-and-gable gatehouse pavilion (munnu) with dancheong beams and hanging lanterns, crenellated lime-plaster parapets (yeojang), flanking crescent barbican walls (ongseong), beacon brazier, stone lanterns, red pine and zelkova plaza trees, and deep -7.2 m hillside skirt (est, approxFacade, approxDims).',
    build: buildEupseongGate,
    makeBaseColl: () => [
      [-19.6, -3.4, -4.9, 3.9, 5.7],
      [3.4, 19.6, -4.9, 3.9, 5.7],
      [-11.6, -5.8, 4.0, 11.1, 4.0],
      [5.8, 11.6, 4.0, 11.1, 4.0],
    ],
  },
  'mountain-fortress-gate': {
    id: 'shared-kr-mountain-fortress-gate',
    prefix: 'kr_sanseong_gate',
    name: 'Korean Mountain Pass Fortress Gatehouse and Watchtower Archetype (한국 산성 관문 성루와 장대 아키타입)',
    origin: [128.075219, 36.768430],
    exR: 25,
    tcR: 28,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.25,
    treePrefix: '산성',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean mountain ridge fortresses (sanseong) with steep cyclopean granite bastions and corner buttresses, heavy timber-lintel mountain pass gate (gwammun) with iron-studded double doors, single-tier hip-and-gable gatehouse pavilion, elevated east bastion commander watchtower (jangdae) with signal drum and battle pennant flagstaff, beacon brazier, rugged stone stairs, mountain red pines, and extra-deep -11.0 m mountain ridge skirt (est, approxFacade, approxDims).',
    build: buildMountainFortressGate,
    makeBaseColl: () => [
      [-18.8, -3.2, -5.0, 5.0, 7.0],
      [3.2, 18.8, -5.6, 5.4, 11.8],
    ],
  },
  'coastal-dondae': {
    id: 'shared-kr-coastal-dondae',
    prefix: 'kr_coastal_dondae',
    name: 'Korean Coastal Stone Fort Dondae Battery and Command Pavilion Archetype (한국 해안 돈대 포대와 장대 정자 아키타입)',
    origin: [126.530093, 37.664984],
    exR: 23,
    tcR: 26,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '돈대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Joseon coastal stone bastion forts (dondae), naval defense posts (jin), and summit stone altar platforms with battered sea-weathered granite walls, crenellated gun embrasures (pogwa), three coastal cannons on wooden carriages aimed seaward, elevated stone-podium command pavilion with paljak roof and hanging beacon lantern, towering battle pennant flagstaff, signal brazier, inner rampart stairs, coastal pines, and extra-deep -12.5 m summit/bluff skirt (est, approxFacade, approxDims).',
    build: buildCoastalDondae,
    makeBaseColl: () => [
      [-13.0, 13.0, -13.0, -9.5, 5.4],
      [-13.0, -9.5, -9.5, 8.0, 5.4],
      [9.5, 13.0, -9.5, 8.0, 5.4],
      [-4.5, 4.5, -8.5, -2.0, 9.4],
    ],
  },
};

// ============================================================================
// 17 Verified Regional Korean Fortress / Eupseong / Dondae Sites
// Exact IDs, Korean/English names, gu keys, and KHS/OSM coordinates from Survey 3
// ============================================================================

const FORTRESS_SITES = [
  // fort-gochang-eupseong: dedicated model, scripts/gen-fort-gochang-eupseong.mjs.
  {
    id: 'fort-mungyeong-juheulgwan',
    variant: 'mountain-fortress-gate',
    name: '문경새재 주흘관',
    enName: 'Mungyeong Saejae Juheulgwan First Gate',
    gu: '경북 문경시',
    enGu: 'Mungyeong, Gyeongbuk',
    lat: 36.768430,
    lon: 128.075219,
    ry: 0.22,
    scale: 1.04,
    yOff: -1.5,
  },
  {
    id: 'fort-cheongju-sangdang',
    variant: 'mountain-fortress-gate',
    name: '청주 상당산성',
    enName: 'Cheongju Sangdangsanseong Mountain Fortress',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.659509,
    lon: 127.541487,
    ry: -0.18,
    scale: 1.02,
    yOff: -1.5,
  },
  {
    id: 'fort-danyang-ondal',
    variant: 'mountain-fortress-gate',
    name: '단양 온달산성',
    enName: 'Danyang Ondalsanseong Mountain Fortress',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 37.061319,
    lon: 128.493295,
    ry: 0.45,
    scale: 0.98,
    yOff: -1.8,
  },
  {
    id: 'fort-busan-dongnae-eupseong',
    variant: 'eupseong-gate',
    name: '부산 동래읍성 북장대',
    enName: 'Busan Dongnae Eupseong Fortress Bukjangdae',
    gu: '부산 동래구',
    enGu: 'Dongnae-gu, Busan',
    lat: 35.207536,
    lon: 129.092241,
    ry: 0.15,
    scale: 1.02,
    yOff: -1.8,
  },
  {
    id: 'fort-ulsan-eonyang-eupseong',
    variant: 'eupseong-gate',
    name: '울산 언양읍성',
    enName: 'Ulsan Eonyang Eupseong Fortress',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.569939,
    lon: 129.122603,
    ry: -0.12,
    scale: 1.00,
    yOff: -1.5,
  },
  {
    id: 'fort-pohang-janggi-eupseong',
    variant: 'eupseong-gate',
    name: '포항 장기읍성',
    enName: 'Pohang Janggi Eupseong Fortress',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 35.896304,
    lon: 129.488821,
    ry: 0.35,
    scale: 0.96,
    yOff: -1.5,
  },
  {
    id: 'fort-wanju-wibong',
    variant: 'mountain-fortress-gate',
    name: '완주 위봉산성',
    enName: 'Wanju Wibongsanseong Mountain Fortress',
    gu: '전북 완주군',
    enGu: 'Wanju, Jeonbuk',
    lat: 35.905879,
    lon: 127.258421,
    ry: -0.32,
    scale: 0.96,
    yOff: -1.5,
  },
  {
    id: 'fort-jindo-yongjangseong',
    variant: 'eupseong-gate',
    name: '진도 용장성',
    enName: 'Jindo Yongjangseong Fortress',
    gu: '전남 진도군',
    enGu: 'Jindo, Jeonnam',
    lat: 34.516306,
    lon: 126.337605,
    ry: -0.40,
    scale: 0.96,
    yOff: -1.5,
  },
  {
    id: 'fort-ganghwa-gwangseongbo',
    variant: 'coastal-dondae',
    name: '강화 광성보',
    enName: 'Ganghwa Gwangseongbo Fort',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.664984,
    lon: 126.530093,
    ry: -1.40,
    scale: 1.04,
    yOff: -1.8,
  },
  {
    id: 'fort-ganghwa-chojijin',
    variant: 'coastal-dondae',
    name: '강화 초지진',
    enName: 'Ganghwa Chojijin Fort',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.632749,
    lon: 126.532535,
    ry: -1.35,
    scale: 1.00,
    yOff: -1.5,
  },
  {
    id: 'fort-ganghwa-gapgot-dondae',
    variant: 'coastal-dondae',
    name: '강화 갑곶돈대',
    enName: 'Ganghwa Gapgot Dondae Battery',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.733140,
    lon: 126.516568,
    ry: -1.55,
    scale: 0.98,
    yOff: -1.5,
  },
  {
    id: 'fort-boeun-samnyeon',
    variant: 'mountain-fortress-gate',
    name: '보은 삼년산성',
    enName: 'Boeun Samnyeonsanseong Mountain Fortress',
    gu: '충북 보은군',
    enGu: 'Boeun, Chungbuk',
    lat: 36.488570,
    lon: 127.742316,
    ry: 0.52,
    scale: 1.02,
    yOff: -2.0,
  },
  {
    id: 'fort-chilgok-gasan',
    variant: 'mountain-fortress-gate',
    name: '칠곡 가산산성',
    enName: 'Chilgok Gasansanseong Mountain Fortress',
    gu: '경북 칠곡군',
    enGu: 'Chilgok, Gyeongbuk',
    lat: 36.019401,
    lon: 128.589423,
    ry: -0.25,
    scale: 1.00,
    yOff: -1.5,
  },
  {
    id: 'fort-sacheon-seonjinri',
    variant: 'coastal-dondae',
    name: '사천 선진리성',
    enName: 'Sacheon Seonjinri Fortress',
    gu: '경남 사천시',
    enGu: 'Sacheon, Gyeongnam',
    lat: 35.041474,
    lon: 128.047786,
    ry: 2.35,
    scale: 0.98,
    yOff: -1.5,
  },
  {
    id: 'fort-tongyeong-jeseungdang',
    variant: 'coastal-dondae',
    name: '통영 한산도 제승당',
    enName: 'Tongyeong Hansando Jeseungdang Shrine',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.793894,
    lon: 128.472033,
    ry: 1.85,
    scale: 1.04,
    yOff: -1.5,
  },
  {
    id: 'fort-namwon-gyoryong',
    variant: 'mountain-fortress-gate',
    name: '남원 교룡산성',
    enName: 'Namwon Gyoryongsanseong Mountain Fortress',
    gu: '전북 남원시',
    enGu: 'Namwon, Jeonbuk',
    lat: 35.429305,
    lon: 127.356596,
    ry: -0.58,
    scale: 0.98,
    yOff: -1.8,
  },
  {
    id: 'fort-ganghwa-chamseongdan',
    variant: 'coastal-dondae',
    name: '강화 마니산 참성단',
    enName: 'Ganghwa Manisan Chamseongdan Altar',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.616096,
    lon: 126.430194,
    ry: 0.0,
    scale: 1.00,
    yOff: -3.8,
  },
];

// ============================================================================
// Quantization Packer, Batched DEM Sampling & Clearance Helpers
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
    out.push(...sampleDemPoints(chunk, cacheDir));
  }
  return out;
}

function scaleColl(baseColl, scale) {
  return baseColl.map(([x0, x1, z0, z1, h]) => [
    +(x0 * scale).toFixed(2),
    +(x1 * scale).toFixed(2),
    +(z0 * scale).toFixed(2),
    +(z1 * scale).toFixed(2),
    +(h * scale).toFixed(2),
  ]);
}

function resolveClearedCoord(site, externalHeroes, acceptedSites, bakedChunks, distM, minClearM = MIN_CLEARANCE_M) {
  const isBlockedChunk = (lat, lon) => {
    const [sx, sz] = latLonToXZ(lat, lon, REPO_ROOT);
    const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
    return Object.prototype.hasOwnProperty.call(bakedChunks, ck);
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
  if (initial.minD >= minClearM && !isInsideSeoul25Gu(site.lat, site.lon) && !isBlockedChunk(site.lat, site.lon)) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      if (isInsideSeoul25Gu(cLat, cLon) || isBlockedChunk(cLat, cLon)) continue;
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
  const ownIds = new Set(FORTRESS_SITES.map(s => s.id));
  const ownNames = new Set(FORTRESS_SITES.map(s => s.name));
  const externalHeroes = allHeroes.filter(h => !ownIds.has(h.id));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

  // 1) Build all 3 shared fortress GLB archetypes and write CC-BY-SA-4.0 manifests.
  const archStats = {};
  const archetypeCatalog = [];
  for (const [variant, spec] of Object.entries(ARCHETYPES)) {
    const builder = spec.build();
    const glbRel = `models/heroes/${spec.id}.glb`;
    const outPath = path.join(REPO_ROOT, 'public', glbRel);
    const stat = await exportHeritageGlb(builder, { prefix: spec.prefix, outPath });
    stat.bytes = await packLeanGlb(outPath);
    if (stat.bytes >= 100 * 1024) {
      throw new Error(`${spec.id}: ${stat.bytes} bytes exceeds 100 KB lean budget`);
    }
    if (stat.drawCalls !== 2) {
      throw new Error(`${spec.id}: expected 2 draw calls, got ${stat.drawCalls}`);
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

  // 2) Verify clearance >= 250 m and Seoul/bakedChunk exclusion on all sites.
  const resolvedSites = [];
  for (const s of FORTRESS_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" triggers templeName()`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, bakedChunks, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample live Terrarium DEM at center + 4 rotated footprint corners for ALL sites.
  fs.mkdirSync(DEM_CACHE, { recursive: true });
  const centerPtsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const allSamplePts = [];
  for (let i = 0; i < resolvedSites.length; i++) {
    const s = resolvedSites[i];
    const arch = archStats[s.variant];
    const [cx, cz] = centerPtsXZ[i];
    const hx = arch.stat.spanX * 0.5 * s.scale;
    const hz = arch.stat.spanZ * 0.5 * s.scale;
    const c = Math.cos(s.ry);
    const sn = Math.sin(s.ry);
    allSamplePts.push([cx, cz]);
    for (const [lx, lz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
      allSamplePts.push([cx + lx * c + lz * sn, cz - lx * sn + lz * c]);
    }
  }
  const allDemYs = sampleDemBatched(allSamplePts, DEM_CACHE);

  // 4) Validate all invariants, dynamically verify skirt burial against corner drops, and write catalog.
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
    const [sx, sz] = centerPtsXZ[i];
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

    const baseIdx = i * 5;
    const demY = allDemYs[baseIdx];
    const cornerYs = allDemYs.slice(baseIdx + 1, baseIdx + 5);
    if (!Number.isFinite(demY) || cornerYs.some(v => !Number.isFinite(v))) {
      throw new Error(`Invalid DEM elevation for ${s.id}: center=${demY}, corners=${JSON.stringify(cornerYs)}`);
    }
    const minCornerY = Math.min(...cornerYs);
    const maxCornerDrop = Math.max(0, demY - minCornerY);
    const skirtBottomRel = s.yOff + arch.stat.minY * s.scale;
    const burialMarginM = -skirtBottomRel - maxCornerDrop;
    if (skirtBottomRel > -maxCornerDrop - 0.5) {
      throw new Error(
        `${s.id}: skirt burial insufficient! yOff(${s.yOff}) + minY(${arch.stat.minY.toFixed(2)}) * scale(${s.scale}) = ${skirtBottomRel.toFixed(2)} m > -maxCornerDrop(${maxCornerDrop.toFixed(2)}) - 0.50 m`
      );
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

    landmarks.push({
      category: 'fortresses-eupseong',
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
        yOff: s.yOff,
      },
      treeClear: [s.lat, s.lon, arch.tcR, `${arch.treePrefix} ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    siteSummary.push({
      id: s.id,
      variant: s.variant,
      scale: s.scale,
      yOff: s.yOff,
      demY: +demY.toFixed(2),
      dropM: +maxCornerDrop.toFixed(2),
      burialM: +burialMarginM.toFixed(2),
      h: scaledH,
      nearestM: Math.round(s.nearestDist),
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/fortresses-eupseong.json');
  const catalogDoc = {
    catalog: 'reusable-kr-fortresses-eupseong',
    batch: 'reusable-kr-fortresses-eupseong',
    testFile: 'tests/reusable-kr-fortresses-eupseong.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-fortresses-eupseong] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-fortresses-eupseong] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/fortresses-eupseong.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
