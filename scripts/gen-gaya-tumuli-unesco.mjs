import { addGayaRidge } from './lib/gaya-ridges.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
// Procedural GLB + CC-BY-SA-4.0 manifest + batch generator for Wave G Batch G2:
// Gaya Tumuli UNESCO World Heritage Parks (5 sites, completes 7/7 Gaya Tumuli UNESCO):
// 1. gimhae-daeseongdong-tumuli (Gimhae Daeseong-dong Tumuli Park)
// 2. hapcheon-okjeon-tumuli (Hapcheon Okjeon Tumuli Park)
// 3. goseong-songhakdong-tumuli (Goseong Songhak-dong Tumuli Park)
// 4. namwon-yugok-durak-tumuli (Namwon Yugok-ri & Durak-ri Tumuli Park)
// 5. changnyeong-gyodong-tumuli (Changnyeong Gyo-dong & Songhyeon-dong Tumuli Park)
//
// Zero runtime JS overhead: strictly 2 draw calls (*_panel + *_glow), 0 textures,
// < 100 KB quantized GLB (Int16 POSITION, Int8 NORMAL, Uint8 COLOR_0, KHRMeshQuantization),
// deep closed hillside skirts (minY <= -6.0 m), fl2 = 0, >= 22 mm Z-fighting separation.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUCKET,
  PALETTE,
  mulberry32,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
  addPillar,
  addStrut,
  addPolyFrustum,
  addBlob,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_unesco_gaya');
const DEM_BATCH_SIZE = 6;

const GAYA_PAL = Object.freeze({
  turfRichShade: '#385026',
  turfRichMid: '#526f37',
  turfRichSun: '#6d8b46',
  turfUplandShade: '#3d5125',
  turfUplandMid: '#597036',
  turfUplandSun: '#778f48',
  turfCoastalShade: '#354f2a',
  turfCoastalMid: '#4f6d3b',
  turfCoastalSun: '#698a4c',
  plinthGrass: '#5c723f',
  plinthUpland: '#586a3a',
  plinthLawn: '#617843',
  graniteBright: '#c4beb3',
  graniteLight: '#b3ada1',
  graniteMid: '#9a9488',
  graniteDark: '#7c776d',
  graniteSkirt: '#6a655d',
  slateRoofA: '#323842',
  slateRoofB: '#3e4551',
  slateDark: '#262b33',
  fasciaLight: '#cbc5ba',
  hanokPine: '#8b5d36',
  hanokDark: '#4f3726',
  maruLight: '#a07246',
  cedarLight: '#9e693b',
  cedarDark: '#754b28',
  plasterWarm: '#e2dacc',
  plasterShade: '#cfc7b8',
  bronzeDark: '#36322e',
  bronzeMid: '#594b3b',
  bronzeAccent: '#7d6647',
  glassCool: '#5b7280',
  glowWarm: '#fce29c',
  glowSoft: '#f6d488',
  glowExhibit: '#ffe5a8',
  soilDark: '#4e4135',
});

// ============================================================================
// 1. Shared Watertight 3D Architectural Helpers
// ============================================================================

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

/**
 * Solid 3D granite walkway segment seated flush at y (zero hovering 2D sheets).
 * Curbs are spaced cleanly around the slab with >= 60 mm vertical and >= 30 mm horizontal separation.
 */
function addSolidWalkway(b, {
  x0, z0, x1, z1, width = 2.4, y = 0, thick = 0.045,
  border = true, curbH = null, curbW = 0.14,
  slabHex = GAYA_PAL.graniteLight, curbHex = GAYA_PAL.graniteDark,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.08) return;
  const effCurbH = curbH ?? (thick + 0.065);
  const ry = Math.atan2(-dz, dx);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const hl = len * 0.5;
  const hw = width * 0.5;
  addBoxRot(b, cx, cz, ry, -hl, hl, y, y + thick, -hw - 0.03, hw + 0.03, slabHex, BUCKET.MATTE);
  if (border) {
    addBoxRot(b, cx, cz, ry, -hl, hl, y, y + effCurbH, hw + 0.03, hw + 0.03 + curbW, curbHex, BUCKET.MATTE);
    addBoxRot(b, cx, cz, ry, -hl, hl, y, y + effCurbH, -hw - 0.03 - curbW, -hw - 0.03, curbHex, BUCKET.MATTE);
  }
}

/**
 * Connected timber lookout railing path with corner post deduplication
 * (skipFirstPost on consecutive segments -> zero coincident corner posts).
 */
function addSolidRailingPath(b, pts, {
  y = 0, height = 0.88, maxSpan = 2.3, postHalf = 0.055,
  postHex = GAYA_PAL.hanokDark, railHex = GAYA_PAL.cedarLight,
} = {}) {
  if (!Array.isArray(pts) || pts.length < 2) return;
  const postTop = y + height + 0.06;
  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, z0] = pts[s];
    const [x1, z1] = pts[s + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.1) continue;
    const ry = Math.atan2(-dz, dx);
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const hl = Math.max(0.05, len * 0.5 - postHalf);
    const skipFirstPost = s > 0;
    const nSegs = Math.max(1, Math.ceil(len / maxSpan));
    for (let i = skipFirstPost ? 1 : 0; i <= nSegs; i++) {
      const t = i / nSegs;
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      addBox(b, px - postHalf, px + postHalf, y, postTop, pz - postHalf, pz + postHalf, postHex, BUCKET.MATTE);
    }
    // Top handrail and mid rail trimmed inside corner post faces (>= 60 mm below post top, zero corner overlap)
    addBoxRot(b, cx, cz, ry, -hl, hl, y + height - 0.08, y + height - 0.01, -0.028, 0.028, railHex, BUCKET.MATTE, { bottom: true });
    addBoxRot(b, cx, cz, ry, -hl, hl, y + height * 0.48, y + height * 0.48 + 0.055, -0.025, 0.025, railHex, BUCKET.MATTE, { bottom: true });
  }
}

/**
 * Solid 3D Curtain Wall with embedded glass backing, solid mullions, and
 * 3D glowing panes (fl2 = 0, >= 25 mm separation between contrasting faces).
 */
function addSolidCurtainWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z', bays = 4, floors = 1,
  mullionHex = GAYA_PAL.bronzeDark,
  spandrelHex = GAYA_PAL.graniteDark,
  glassHex = GAYA_PAL.glassCool,
  glowHex = GAYA_PAL.glowExhibit,
  litMask = null,
  mullionProj = 0.18, spandrelProj = 0.12, mullionHalfW = 0.075, spandrelH = 0.24,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = true) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.025, 0.035, glassHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.08, y0 + 0.08, -0.05, spandrelProj, mullionHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.08, y1 + 0.08, -0.05, spandrelProj, mullionHex, BUCKET.MATTE, true);

  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    if (f > 0) {
      pushSlab(u0 + 0.08, u1 - 0.08, fy0 - spandrelH * 0.5, fy0 + spandrelH * 0.5, -0.05, spandrelProj, spandrelHex, BUCKET.MATTE, true);
    }
    const gBot = f === 0 ? fy0 + 0.18 : fy0 + spandrelH * 0.5 + 0.10;
    const gTop = f === floors - 1 ? fy1 - 0.18 : fy1 - spandrelH * 0.5 - 0.10;
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : true;
      if (lit && gTop > gBot + 0.18) {
        const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
        const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
        if (bu1 > bu0 + 0.16) {
          pushSlab(bu0, bu1, gBot, gTop, 0.010, 0.072, glowHex, BUCKET.GLOW, false);
        }
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.075, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof with exact triangulated-chord
 * meshTopY(wx, wz) / meshBotY(wx, wz) sampling for zero-gap, zero-protrusion posts.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.34, ridgeLift = 0.16,
  roofThick = 0.32,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = GAYA_PAL.slateRoofA,
  tileHexB = GAYA_PAL.slateRoofB,
  soffitHex = GAYA_PAL.hanokDark,
  fasciaHex = GAYA_PAL.fasciaLight,
  gableHex = GAYA_PAL.plasterWarm,
} = {}) {
  const safeEaveX = Math.max(0.2, eaveX);
  const safeEaveZ = Math.max(0.2, eaveZ);
  const safeRidgeX = Math.max(0.2, Math.min(ridgeX, safeEaveX - 0.15));

  const roofTopY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / safeEaveZ);
    const ux = Math.min(1, Math.abs(lx) / safeEaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / safeRidgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.40);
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
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), tileHexA);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), tileHexA);
    }
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.09, GAYA_PAL.slateDark, BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.09, GAYA_PAL.slateDark, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.10, GAYA_PAL.slateDark, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.10, GAYA_PAL.slateDark, BUCKET.MATTE);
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
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.13, GAYA_PAL.slateDark, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.30);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.14, cx + lx + 0.14, base - 0.08, chimiTop, cz - 0.12, cz + 0.12, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Watertight Closed Octagonal Korean Jeongja Lookout Pavilion (Hapcheon Okjeon).
 * Closed curved top giwa roof + closed underside timber soffit + outer fascia ring,
 * triangulated-chord column embed (>= +40 mm into meshBotY, >= +50 mm below meshTopY),
 * unblocked downward hanging lantern glow, flush 3D stone steps, zero fl2 quads.
 */
function addClosedOctagonalJeongja(b, {
  cx = 0, cz = 0, y = 0, radius = 3.2, podiumH = 0.65,
  colH = 2.65, roofH = 2.35, openBay = 2, roofThick = 0.34,
} = {}) {
  const nSides = 8;
  const off = Math.PI / nSides;
  const pt = (i, r, py) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [cx + Math.cos(a) * r, py, cz + Math.sin(a) * r];
  };

  // 1) Solid octagonal granite podium & pine maru floor deck
  const yDeck = y + podiumH;
  addPolyFrustum(b, { cx, cz, y0: y, y1: yDeck - 0.14, r0: radius * 1.04, r1: radius * 1.00, sides: nSides, hex: GAYA_PAL.graniteMid, altHex: '#8d877c', angleOff: off });
  addPolyFrustum(b, { cx, cz, y0: yDeck - 0.14, y1: yDeck, r0: radius * 1.06, r1: radius * 1.06, sides: nSides, hex: GAYA_PAL.graniteBright, angleOff: off, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: yDeck, y1: yDeck + 0.09, r0: radius * 0.90, r1: radius * 0.90, sides: nSides, hex: GAYA_PAL.maruLight, angleOff: off });

  // 2) Flush 3D stone entry steps at openBay starting cleanly at y (distinct heights & widths -> 0 Z-fighting)
  const openIdx = ((openBay % nSides) + nSides) % nSides;
  const aMid = off + ((openIdx + 0.5) / nSides) * Math.PI * 2;
  const stepRy = -aMid + Math.PI / 2;
  const apothem = radius * Math.cos(Math.PI / nSides);
  const stepW = radius * 0.34;
  for (let s = 0; s < 3; s++) {
    const r0 = apothem * 0.98 + s * 0.30;
    const r1 = r0 + 0.30;
    const sy = y + podiumH * (3 - s) / 4;
    const sx = cx + Math.cos(aMid) * ((r0 + r1) * 0.5);
    const sz = cz + Math.sin(aMid) * ((r0 + r1) * 0.5);
    const sw = stepW + s * 0.05;
    addBoxRot(b, sx, sz, stepRy, -sw, sw, y, sy, -0.15, 0.15, s % 2 === 0 ? GAYA_PAL.graniteBright : GAYA_PAL.graniteLight, BUCKET.MATTE);
  }

  // 3) Closed watertight 8-sided curved giwa roof + underside timber soffit + triangulated chord evaluator
  const eaveR = radius * 1.32;
  const eaveY = yDeck + colH + 0.12;
  const apexY = eaveY + roofH;
  const eaveLift = 0.24;
  const roofTopFn = u => eaveY + (apexY - eaveY) * Math.pow(1 - u, 1.40) + eaveLift * Math.pow(u, 2.5);
  const topTris = [];
  const botTris = [];
  const recQuad = (arr, p0, p1, p2, p3) => arr.push([p0, p1, p2], [p0, p2, p3]);
  const recTri = (arr, p0, p1, p2) => arr.push([p0, p1, p2]);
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
        const yv = l0 * p0[1] + l1 * p1[1] + l2 * p2[1];
        if (best === null || (mode === 'max' ? yv > best : yv < best)) best = yv;
      }
    }
    return best;
  };

  const apexTop = [cx, apexY, cz];
  const apexBot = [cx, apexY - roofThick, cz];
  const rMid = eaveR * 0.54;
  const yMidTop = roofTopFn(0.54);
  const yMidBot = yMidTop - roofThick;
  const yEaveTop = roofTopFn(1.0);
  const yEaveBot = yEaveTop - roofThick;

  for (let i = 0; i < nSides; i++) {
    const j = (i + 1) % nSides;
    const tA = i % 2 === 0 ? GAYA_PAL.slateRoofA : GAYA_PAL.slateRoofB;
    const tB = i % 2 === 0 ? GAYA_PAL.slateRoofB : GAYA_PAL.slateRoofA;
    // Upper ring (apex -> mid): outward +Y on top, outward -Y on soffit
    const m0 = pt(i, rMid, yMidTop);
    const m1 = pt(j, rMid, yMidTop);
    b.pushTri(BUCKET.MATTE, apexTop, m1, m0, tA);
    recTri(topTris, apexTop, m1, m0);
    const mb0 = pt(i, rMid, yMidBot);
    const mb1 = pt(j, rMid, yMidBot);
    b.pushTri(BUCKET.MATTE, apexBot, mb0, mb1, GAYA_PAL.hanokDark);
    recTri(botTris, apexBot, mb0, mb1);
    // Lower ring (mid -> eave)
    const e0 = pt(i, eaveR, yEaveTop);
    const e1 = pt(j, eaveR, yEaveTop);
    b.pushQuad(BUCKET.MATTE, e1, e0, m0, m1, tB);
    recQuad(topTris, e1, e0, m0, m1);
    const eb0 = pt(i, eaveR, yEaveBot);
    const eb1 = pt(j, eaveR, yEaveBot);
    b.pushQuad(BUCKET.MATTE, mb0, eb0, eb1, mb1, GAYA_PAL.hanokDark);
    recQuad(botTris, mb0, eb0, eb1, mb1);
    // Outer fascia closing eave top to eave soffit
    b.pushQuad(BUCKET.MATTE, eb1, eb0, e0, e1, GAYA_PAL.fasciaLight);
    // Hip ridge struts along upper and lower hip segments
    addStrut(b, [apexTop[0], apexTop[1] + 0.03, apexTop[2]], [m0[0], m0[1] + 0.04, m0[2]], 0.075, GAYA_PAL.slateDark, BUCKET.MATTE);
    addStrut(b, [m0[0], m0[1] + 0.04, m0[2]], [e0[0], e0[1] + 0.04, e0[2]], 0.085, GAYA_PAL.slateDark, BUCKET.MATTE);
  }

  // Ceramic jeolbyeongtong lotus finial seated deeply into apex (capped lower collar + embedded cone -> 0.00 mm gap)
  const finBase = apexY - 0.10;
  addPolyFrustum(b, { cx, cz, y0: finBase, y1: finBase + 0.34, r0: 0.28, r1: 0.22, sides: 6, hex: GAYA_PAL.slateDark, capTop: true });
  addPolyFrustum(b, { cx, cz, y0: finBase + 0.32, y1: finBase + 0.80, r0: 0.21, r1: 0, sides: 6, hex: '#55606b', capTop: false });

  const meshTopY = (wx, wz) => evalTriY(topTris, wx, wz, 'min') ?? yEaveTop;
  const meshBotY = (wx, wz) => evalTriY(botTris, wx, wz, 'max') ?? yEaveBot;

  // 4) 8 crimson pillars on granite chuseok bases, sampled at 4 corners for exact soffit embed
  const colR = radius * 0.82;
  const colHalf = 0.115;
  let minColTop = Infinity;
  for (let i = 0; i < nSides; i++) {
    const cp = pt(i, colR, yDeck);
    let maxSoff = -Infinity;
    let minRoofT = Infinity;
    for (const [ox, oz] of [[-colHalf, -colHalf], [colHalf, -colHalf], [-colHalf, colHalf], [colHalf, colHalf]]) {
      maxSoff = Math.max(maxSoff, meshBotY(cp[0] + ox, cp[2] + oz));
      minRoofT = Math.min(minRoofT, meshTopY(cp[0] + ox, cp[2] + oz));
    }
    const colTop = (maxSoff + minRoofT) * 0.5;
    minColTop = Math.min(minColTop, colTop);
    addBox(b, cp[0] - 0.18, cp[0] + 0.18, yDeck + 0.04, yDeck + 0.22, cp[2] - 0.18, cp[2] + 0.18, GAYA_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, cp[0] - colHalf, cp[0] + colHalf, yDeck + 0.18, colTop, cp[2] - colHalf, cp[2] + colHalf, PALETTE.crimson, BUCKET.MATTE);

    // Closed bay timber railings (skip openBay)
    if (i !== openIdx) {
      const j = (i + 1) % nSides;
      const pA = pt(i, colR, yDeck);
      const pB = pt(j, colR, yDeck);
      const mx = (pA[0] + pB[0]) * 0.5;
      const mz = (pA[2] + pB[2]) * 0.5;
      const segDx = pB[0] - pA[0];
      const segDz = pB[2] - pA[2];
      const segLen = Math.hypot(segDx, segDz);
      const segRy = Math.atan2(-segDz, segDx);
      const hl = segLen * 0.5 - 0.04;
      addBoxRot(b, mx, mz, segRy, -hl, hl, yDeck + 0.66, yDeck + 0.78, -0.055, 0.055, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
      addBox(b, mx - 0.026, mx + 0.026, yDeck + 0.08, yDeck + 0.66, mz - 0.026, mz + 0.026, GAYA_PAL.hanokDark, BUCKET.MATTE);
    }
  }

  // 5) Inset dancheong perimeter tie beams cleanly below roof soffit (25 mm inset from column outer face)
  const beamY1 = Math.min(minColTop - 0.10, yEaveBot + 0.08);
  const beamY0 = beamY1 - 0.28;
  for (let i = 0; i < nSides; i++) {
    const j = (i + 1) % nSides;
    const pA = pt(i, colR, 0);
    const pB = pt(j, colR, 0);
    const mx = (pA[0] + pB[0]) * 0.5;
    const mz = (pA[2] + pB[2]) * 0.5;
    const segDx = pB[0] - pA[0];
    const segDz = pB[2] - pA[2];
    const segLen = Math.hypot(segDx, segDz);
    const segRy = Math.atan2(-segDz, segDx);
    const hl = segLen * 0.5 - 0.03;
    addBoxRot(b, mx, mz, segRy, -hl, hl, beamY0, beamY1, -0.080, 0.080, i % 2 === 0 ? PALETTE.celadon : PALETTE.crimson, BUCKET.MATTE, { bottom: true });
  }

  // 6) Solid 3D hanging warm traditional lantern deeply anchored into roof apex soffit (0% downward occlusion)
  const rodTop = apexY - roofThick + 0.12;
  const lantTop = yDeck + colH - 0.10;
  const lantBot = lantTop - 0.52;
  addBox(b, cx - 0.035, cx + 0.035, lantTop - 0.02, rodTop, cz - 0.035, cz + 0.035, GAYA_PAL.hanokDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx, cz, y0: lantTop - 0.06, y1: lantTop + 0.08, r0: 0.34, r1: 0.14, sides: 6, hex: GAYA_PAL.hanokDark, capTop: true, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: lantBot, y1: lantTop - 0.06, r0: 0.25, r1: 0.28, sides: 6, hex: GAYA_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false, capBot: true });
}

/**
 * Watertight Monopitch Shed Canopy Roof (used for Gimhae Exhibition Hall & Changnyeong Interpretive Shelter).
 * Slopes cleanly from backH at z = cz - halfZ to frontH at z = cz + halfZ.
 * Returns exact meshTopY(wx, wz) / meshBotY(wx, wz) for zero-gap, zero-protrusion posts & walls.
 */
function addClosedShedRoof(b, {
  cx = 0, cz = 0, halfX = 5.0, halfZ = 3.2,
  frontH = 3.6, backH = 4.4, roofThick = 0.32,
  topHex = GAYA_PAL.slateRoofA, soffitHex = GAYA_PAL.hanokDark, fasciaHex = GAYA_PAL.bronzeDark,
} = {}) {
  const x0 = cx - halfX;
  const x1 = cx + halfX;
  const z0 = cz - halfZ;
  const z1 = cz + halfZ;
  const meshTopY = (_wx, wz) => {
    const t = Math.min(1, Math.max(0, (wz - z0) / (z1 - z0)));
    return backH + (frontH - backH) * t;
  };
  const meshBotY = (wx, wz) => meshTopY(wx, wz) - roofThick;

  const tFL = [x0, frontH, z1], tFR = [x1, frontH, z1], tBR = [x1, backH, z0], tBL = [x0, backH, z0];
  const bFL = [x0, frontH - roofThick, z1], bFR = [x1, frontH - roofThick, z1];
  const bBR = [x1, backH - roofThick, z0], bBL = [x0, backH - roofThick, z0];

  // Top surface (+Y/+Z outward) & closed underside soffit (-Y/-Z outward)
  b.pushQuad(BUCKET.MATTE, tFL, tFR, tBR, tBL, topHex);
  b.pushQuad(BUCKET.MATTE, bBL, bBR, bFR, bFL, soffitHex);
  // 4 perimeter fascia faces
  b.pushQuad(BUCKET.MATTE, bFL, bFR, tFR, tFL, fasciaHex);
  b.pushQuad(BUCKET.MATTE, bBR, bBL, tBL, tBR, fasciaHex);
  b.pushQuad(BUCKET.MATTE, bFR, bBR, tBR, tFR, fasciaHex);
  b.pushQuad(BUCKET.MATTE, bBL, bFL, tFL, tBL, fasciaHex);

  // Subtle standing-seam slate ribs seated on roof top (+25 mm clear)
  const ribCount = Math.max(3, Math.round(halfX * 0.9));
  for (let i = 1; i < ribCount; i++) {
    const rx = x0 + (i / ribCount) * (x1 - x0);
    addStrut(b, [rx, backH + 0.04, z0 + 0.10], [rx, frontH + 0.04, z1 - 0.10], 0.042, GAYA_PAL.slateDark, BUCKET.MATTE);
  }
  return { meshTopY, meshBotY };
}

/**
 * Watertight 4-sided Korean Stone Lantern (seokdeung) with >= 35 mm clearances and warm glow.
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.88 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, GAYA_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.50 * s, r0: 0.40 * s, r1: 0.22 * s, sides: 4, hex: GAYA_PAL.graniteMid });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.48 * s, y1: y + 1.38 * s, r0: 0.17 * s, r1: 0.15 * s, sides: 4, hex: GAYA_PAL.graniteLight, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.36 * s, y1: y + 1.62 * s, r0: 0.21 * s, r1: 0.42 * s, sides: 4, hex: GAYA_PAL.graniteBright, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.60 * s, y1: y + 2.14 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: GAYA_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  const cOff = 0.172 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.60 * s, y + 2.16 * s, mz - 0.042 * s, mz + 0.042 * s, GAYA_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.24 * s, r0: 0.56 * s, r1: 0.58 * s, sides: 4, hex: GAYA_PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.54 * s, r0: 0.58 * s, r1: 0.16 * s, sides: 4, hex: GAYA_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.52 * s, y1: y + 2.74 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: GAYA_PAL.graniteBright, capTop: false });
}

/**
 * Watertight 3D Gaya Heritage Monument Stele with embedded bronze plaque box (fl2 = 0).
 */
function addCleanHeritageStele(b, {
  x = 0, z = 0, y = 0, ry = 0, scale = 1.0, glowPlaque = true,
} = {}) {
  const s = scale;
  addBoxRot(b, x, z, ry, -0.82 * s, 0.82 * s, y, y + 0.24 * s, -0.52 * s, 0.52 * s, GAYA_PAL.graniteDark, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.62 * s, 0.62 * s, y + 0.24 * s, y + 0.54 * s, -0.38 * s, 0.38 * s, GAYA_PAL.graniteMid, BUCKET.MATTE);
  addBoxRot(b, x, z, ry, -0.44 * s, 0.44 * s, y + 0.54 * s, y + 2.18 * s, -0.16 * s, 0.16 * s, '#43464b', BUCKET.MATTE);
  // Solid 3D bronze-tone plaque embedded 30 mm into tablet front (+Z) and proud by 30 mm (zero fl2!)
  addBoxRot(
    b, x, z, ry,
    -0.32 * s, 0.32 * s, y + 0.86 * s, y + 1.88 * s, 0.13 * s, 0.195 * s,
    glowPlaque ? GAYA_PAL.glowSoft : GAYA_PAL.bronzeAccent,
    glowPlaque ? BUCKET.GLOW : BUCKET.MATTE,
    { bottom: false }
  );
  // Overhanging granite capstone
  addBoxRot(b, x, z, ry, -0.58 * s, 0.58 * s, y + 2.18 * s, y + 2.40 * s, -0.28 * s, 0.28 * s, GAYA_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBoxRot(b, x, z, ry, -0.40 * s, 0.40 * s, y + 2.40 * s, y + 2.58 * s, -0.18 * s, 0.18 * s, GAYA_PAL.graniteLight, BUCKET.MATTE);
}

/**
 * Watertight 3D Park Bench (granite or cedar timber with backrests embedded >= 25 mm into solid posts).
 */
function addCleanParkBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 1.9, style = 'timber' } = {}) {
  const hl = length * 0.5;
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * (hl * 0.66);
      addBoxRot(b, x, z, ry, lx - 0.15, lx + 0.15, y, y + 0.38, -0.22, 0.22, GAYA_PAL.graniteDark, BUCKET.MATTE);
    }
    addBoxRot(b, x, z, ry, -hl, hl, y + 0.38, y + 0.49, -0.29, 0.29, GAYA_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  const legXs = [-hl * 0.78, 0, hl * 0.78];
  for (const lx of legXs) {
    // Solid leg frame + continuous vertical backrest post (z = -0.26..-0.18)
    addBoxRot(b, x, z, ry, lx - 0.045, lx + 0.045, y, y + 0.44, -0.24, 0.24, GAYA_PAL.bronzeDark, BUCKET.MATTE);
    addBoxRot(b, x, z, ry, lx - 0.042, lx + 0.042, y + 0.42, y + 0.88, -0.26, -0.18, GAYA_PAL.bronzeDark, BUCKET.MATTE);
  }
  // Solid cedar seat slab
  addBoxRot(b, x, z, ry, -hl, hl, y + 0.44, y + 0.50, -0.19, 0.25, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // 2 solid cedar backrest planks embedding 30 mm cleanly into vertical posts (-0.23..-0.15 vs post -0.26..-0.18)
  addBoxRot(b, x, z, ry, -hl, hl, y + 0.58, y + 0.69, -0.22, -0.15, GAYA_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  addBoxRot(b, x, z, ry, -hl, hl, y + 0.73, y + 0.84, -0.22, -0.15, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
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
 * Grounded Korean Red Pine (sonamu): single continuous trunk rooted below y = 0 and deeply piercing crown interior;
 * lateral boughs start inside trunk and terminate inside each foliage blob center (0.00 mm gap).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.42, leanZ = 0.20, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.14, z];
  const pLower = [x + leanX * 0.40 * s, y + 2.05 * s, z + leanZ * 0.38 * s];
  const pCrown = [x + leanX * 1.02 * s, y + 4.95 * s, z + leanZ * 0.96 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.25 * s },
      { pos: pLower, r: 0.18 * s },
      { pos: pCrown, r: 0.135 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.16 * s, z: pCrown[2],
    rx: 1.92 * s, ry: 0.94 * s, rz: 1.78 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.48 * s, y + 2.45 * s, z + leanZ * 0.45 * s];
  const pB2 = [x + leanX * 0.76 * s, y + 3.65 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.32, dy: 1.15, dz: 0.56, rx: 1.48, ry: 0.72, rz: 1.38 },
    { from: pB2, dx: -1.24, dy: 0.58, dz: -0.52, rx: 1.38, ry: 0.68, rz: 1.30 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.70, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded Korean Zelkova or Spring Cherry Blossom Tree (continuous trunk + penetrating limbs).
 */
function addGroundedBroadleaf(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1, kind = 'zelkova',
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const isCherry = kind === 'cherry';
  const isAutumn = kind === 'autumn';
  const bark = isCherry ? '#4a3733' : '#5c5043';
  const cShade = isCherry ? PALETTE.cherryPinkShade : (isAutumn ? '#9b6e20' : PALETTE.zelkovaShade);
  const cMid = isCherry ? PALETTE.cherryPinkMid : (isAutumn ? '#c9932c' : PALETTE.zelkovaMid);
  const cSun = isCherry ? PALETTE.cherryPinkSun : (isAutumn ? '#e4b445' : PALETTE.zelkovaSun);

  const crownY = y + (isCherry ? 4.35 : 4.85) * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.14, y1: crownY, r0: 0.25 * s, r1: 0.12 * s, sides: 5, hex: bark });
  addBlob(b, {
    x, y: crownY + 0.20 * s, z,
    rx: 2.10 * s, ry: 1.24 * s, rz: 1.98 * s,
    shadeHex: cShade, midHex: cMid, sunHex: cSun,
    jit: 0.29, sub: 1, flattenBottom: 0.68, seed: seed + 17,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, y + 2.35 * s, z];
  const limbs = [
    { dx: 1.32, dy: 1.24, dz: 0.56, rx: 1.48, ry: 0.88, rz: 1.40 },
    { dx: -1.26, dy: 1.54, dz: -0.52, rx: 1.42, ry: 0.86, rz: 1.36 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.095 * s, bark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.12 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: cShade, midHex: cMid, sunHex: cSun,
      jit: 0.31, sub: 1, flattenBottom: 0.65, seed: seed + 43 + i * 31,
    });
  }
}

/**
 * Helper: Build a traditional 2-bay open timber park pavilion/shelter with closed paljak roof,
 * chord-sampled posts (zero gap, zero protrusion), and warm hanging lantern.
 */
function addPaljakParkShelter(b, {
  cx = 0, cz = 0, y = 0, halfX = 3.2, halfZ = 2.2,
  podiumH = 0.42, colH = 2.65, ridgeRise = 2.05,
  withBackDisplay = false,
} = {}) {
  const yDeck = y + podiumH;
  // Solid granite podium + flush south entry step + pine maru floor deck (zero coplanar overlaps)
  addBox(b, cx - halfX - 0.35, cx + halfX + 0.35, y, yDeck - 0.10, cz - halfZ - 0.35, cz + halfZ + 0.35, GAYA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, cx - halfX - 0.40, cx + halfX + 0.40, yDeck - 0.10, yDeck + 0.03, cz - halfZ - 0.40, cz + halfZ + 0.40, GAYA_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - halfX + 0.18, cx + halfX - 0.18, yDeck + 0.03, yDeck + 0.11, cz - halfZ + 0.18, cz + halfZ - 0.18, GAYA_PAL.maruLight, BUCKET.MATTE);
  // Flush 2-step front stone stairs starting at y = 0.0 (non-overlapping Z, distinct widths & heights)
  addBox(b, cx - 1.38, cx + 1.38, y, y + podiumH * 0.38, cz + halfZ + 0.82, cz + halfZ + 1.24, GAYA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, cx - 1.32, cx + 1.32, y, y + podiumH * 0.72, cz + halfZ + 0.40, cz + halfZ + 0.82, GAYA_PAL.graniteBright, BUCKET.MATTE);

  // Closed watertight paljak giwa roof
  const eaveH = yDeck + colH + 0.08;
  const ridgeH = eaveH + ridgeRise;
  const roof = addClosedPaljakRoof(b, {
    cx, cz,
    eaveX: halfX + 1.15, eaveZ: halfZ + 1.05, ridgeX: halfX * 0.68,
    eaveH, ridgeH, topH: ridgeH + 0.46,
    eaveLift: 0.30, ridgeLift: 0.14, roofThick: 0.32, xSegs: 3, zSegs: 2,
  });

  // 6 timber columns sampled at all 4 corners against triangulated roof soffit/top
  const colXs = [cx - halfX + 0.25, cx, cx + halfX - 0.25];
  const colZs = [cz - halfZ + 0.25, cz + halfZ - 0.25];
  const colHalf = 0.13;
  let minColTop = Infinity;
  for (const px of colXs) {
    for (const pz of colZs) {
      let maxSoff = -Infinity;
      let minRoofT = Infinity;
      for (const [ox, oz] of [[-colHalf, -colHalf], [colHalf, -colHalf], [-colHalf, colHalf], [colHalf, colHalf]]) {
        maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
        minRoofT = Math.min(minRoofT, roof.meshTopY(px + ox, pz + oz));
      }
      const colTop = (maxSoff + minRoofT) * 0.5;
      minColTop = Math.min(minColTop, colTop);
      addBox(b, px - 0.20, px + 0.20, yDeck + 0.03, yDeck + 0.21, pz - 0.20, pz + 0.20, GAYA_PAL.graniteDark, BUCKET.MATTE);
      addBox(b, px - colHalf, px + colHalf, yDeck + 0.20, colTop, pz - colHalf, pz + colHalf, GAYA_PAL.hanokPine, BUCKET.MATTE);
    }
  }

  // Eave tie beams cleanly inset inside column faces & trimmed at corners (zero beam-beam overlap)
  let minBeamTop = Infinity;
  for (let bx = colXs[0]; bx <= colXs[2] + 0.01; bx += 0.6) {
    minBeamTop = Math.min(minBeamTop, roof.meshTopY(bx, colZs[1] + 0.09), roof.meshTopY(bx, colZs[0] - 0.09));
  }
  const beamTop = Math.min(minColTop - 0.06, minBeamTop - 0.10);
  for (const pz of colZs) {
    addBox(b, colXs[0], colXs[2], beamTop - 0.28, beamTop, pz - 0.09, pz + 0.09, GAYA_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  for (const px of [colXs[0], colXs[2]]) {
    addBox(b, px - 0.09, px + 0.09, beamTop - 0.28, beamTop, colZs[0] + 0.09, colZs[1] - 0.09, GAYA_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }

  // Optional rear stone interpretive wall with embedded 3D warm-lit display panels (fl2 = 0!)
  if (withBackDisplay) {
    const wz = colZs[0];
    addBox(b, colXs[0] + 0.14, colXs[2] - 0.14, yDeck + 0.11, yDeck + 2.15, wz - 0.09, wz + 0.09, GAYA_PAL.graniteMid, BUCKET.MATTE);
    for (const sx of [-1, 1]) {
      const bx0 = sx < 0 ? colXs[0] + 0.42 : cx + 0.28;
      const bx1 = sx < 0 ? cx - 0.28 : colXs[2] - 0.42;
      addBox(b, bx0 - 0.07, bx1 + 0.07, yDeck + 0.82, yDeck + 1.92, wz + 0.06, wz + 0.16, GAYA_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
      addBox(b, bx0, bx1, yDeck + 0.90, yDeck + 1.84, wz + 0.13, wz + 0.21, GAYA_PAL.glowExhibit, BUCKET.GLOW, { bottom: false });
    }
  } else {
    // Low pine balustrade on west, north, and east sides (trimmed at corners -> zero overlap)
    addBox(b, colXs[0], colXs[2], yDeck + 0.64, yDeck + 0.74, colZs[0] - 0.05, colZs[0] + 0.05, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
    addBox(b, colXs[0] - 0.05, colXs[0] + 0.05, yDeck + 0.64, yDeck + 0.74, colZs[0] + 0.06, colZs[1] - 0.06, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
    addBox(b, colXs[2] - 0.05, colXs[2] + 0.05, yDeck + 0.64, yDeck + 0.74, colZs[0] + 0.06, colZs[1] - 0.06, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }

  // Hanging warm shelter lantern anchored cleanly into central roof soffit
  const soffCenter = roof.meshBotY(cx, cz);
  const lantTop = beamTop - 0.22;
  addBox(b, cx - 0.035, cx + 0.035, lantTop - 0.02, soffCenter + 0.10, cz - 0.035, cz + 0.035, GAYA_PAL.hanokDark, BUCKET.MATTE);
  addBox(b, cx - 0.26, cx + 0.26, lantTop - 0.06, lantTop + 0.04, cz - 0.26, cz + 0.26, GAYA_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.20, cx + 0.20, lantTop - 0.50, lantTop - 0.06, cz - 0.20, cz + 0.20, GAYA_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
}

// ============================================================================
// 2. Site 1: gimhae-daeseongdong-tumuli (Geumgwan Gaya Royal Burial Hill)
// ============================================================================

async function buildGimhaeDaeseongdong() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.06 },
    emissive: [0.46, 0.31, 0.13],
    seed: 7201,
  });

  // 1) Broad Sculpted Park Plinth & Deep Retaining Skirt (minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.0, x1: 18.0, z0: -16.0, z1: 16.0,
    topY: 0.0, skirtDepth: 6.0,
    topHex: GAYA_PAL.plinthGrass, sideHex: GAYA_PAL.graniteSkirt, copingHex: GAYA_PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  addGayaRidge(b, 'daeseongdong');

  // 3) Glass-and-Stone Excavation Exhibition Pavilion (Tomb No. 29/88 Display Hall)
  const exCx = 8.0, exCz = 6.8, exHX = 5.4, exHZ = 3.2;
  addBox(b, exCx - exHX - 0.5, exCx + exHX + 0.5, 0.0, 0.38, exCz - exHZ - 0.4, exCz + exHZ + 0.5, GAYA_PAL.graniteMid, BUCKET.MATTE);
  // Flush front entry steps seated at y = 0.0 (non-overlapping Z, distinct widths & heights)
  addBox(b, exCx - 2.24, exCx + 2.24, 0.0, 0.14, exCz + exHZ + 0.92, exCz + exHZ + 1.38, GAYA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, exCx - 2.18, exCx + 2.18, 0.0, 0.27, exCz + exHZ + 0.50, exCz + exHZ + 0.92, GAYA_PAL.graniteBright, BUCKET.MATTE);

  const exRoof = addClosedShedRoof(b, {
    cx: exCx, cz: exCz, halfX: exHX + 0.85, halfZ: exHZ + 0.85,
    frontH: 4.65, backH: 5.95, roofThick: 0.34,
    topHex: GAYA_PAL.slateRoofA, soffitHex: GAYA_PAL.hanokDark, fasciaHex: GAYA_PAL.bronzeDark,
  });

  // Main stone rear & east gallery walls capped strictly inside shed roof soffit
  const wallBackTop = exRoof.meshBotY(exCx, exCz - exHZ + 0.20) + 0.08;
  const wallFrontTop = exRoof.meshBotY(exCx, exCz + exHZ - 0.20) + 0.08;
  const hallCoreTop = Math.min(wallBackTop, wallFrontTop) - 0.02;
  addBox(b, exCx - exHX + 0.25, exCx + exHX - 0.25, 0.38, hallCoreTop, exCz - exHZ + 0.20, exCz + exHZ - 0.20, '#968f83', BUCKET.MATTE);
  // Upper clerestory masonry wall sloped parallel to shed roof, embedded +100 mm into soffit and >= 240 mm below roof top
  const uX0 = exCx - exHX + 0.32, uX1 = exCx + exHX - 0.32;
  const uZ0 = exCz - exHZ + 0.28, uZ1 = exCz - 0.45;
  const uYBot = hallCoreTop - 0.04;
  const uYTop0 = Math.min(exRoof.meshBotY(exCx, uZ0) + 0.10, exRoof.meshTopY(exCx, uZ0) - 0.16);
  const uYTop1 = Math.min(exRoof.meshBotY(exCx, uZ1) + 0.10, exRoof.meshTopY(exCx, uZ1) - 0.16);
  b.pushQuad(BUCKET.MATTE, [uX0, uYBot, uZ1], [uX1, uYBot, uZ1], [uX1, uYTop1, uZ1], [uX0, uYTop1, uZ1], '#8a8378'); // +Z
  b.pushQuad(BUCKET.MATTE, [uX1, uYBot, uZ0], [uX0, uYBot, uZ0], [uX0, uYTop0, uZ0], [uX1, uYTop0, uZ0], '#8a8378'); // -Z
  b.pushQuad(BUCKET.MATTE, [uX1, uYBot, uZ1], [uX1, uYBot, uZ0], [uX1, uYTop0, uZ0], [uX1, uYTop1, uZ1], '#8a8378'); // +X
  b.pushQuad(BUCKET.MATTE, [uX0, uYBot, uZ0], [uX0, uYBot, uZ1], [uX0, uYTop1, uZ1], [uX0, uYTop0, uZ0], '#8a8378'); // -X
  b.pushQuad(BUCKET.MATTE, [uX0, uYTop1, uZ1], [uX1, uYTop1, uZ1], [uX1, uYTop0, uZ0], [uX0, uYTop0, uZ0], '#8a8378'); // +Y sloped top

  // Solid 3D glass curtain wall + warm recessed exhibition glow boxes on south (+Z) & west (-X)
  addSolidCurtainWall(b, {
    u0: exCx - exHX + 0.70, u1: exCx + exHX - 0.70, y0: 0.65, y1: 3.75,
    wallCoord: exCz + exHZ - 0.20, face: "+z", bays: 7, floors: 2, litMask: (f,i) => f===0 ? i===2 || i===4 : i%2===1,
    mullionHex: GAYA_PAL.bronzeDark, glassHex: GAYA_PAL.glassCool, glowHex: GAYA_PAL.glowExhibit,
  });
  addSolidCurtainWall(b, {
    u0: exCz - exHZ + 0.65, u1: exCz + exHZ - 0.65, y0: 0.75, y1: 3.75,
    wallCoord: exCx - exHX + 0.25, face: "-x", bays: 3, floors: 2, litMask: (f,i) => f===0 && i===1,
    mullionHex: GAYA_PAL.bronzeDark, glassHex: GAYA_PAL.glassCool, glowHex: GAYA_PAL.glowExhibit,
  });

  // Front steel-and-timber canopy columns sampled at all 4 corners against shed roof soffit/top
  for (const px of [exCx - exHX + 0.35, exCx, exCx + exHX - 0.35]) {
    const pz = exCz + exHZ + 0.32;
    const soff = Math.max(exRoof.meshBotY(px, pz - 0.12), exRoof.meshBotY(px, pz + 0.12));
    const top = Math.min(exRoof.meshTopY(px, pz - 0.12), exRoof.meshTopY(px, pz + 0.12));
    addBox(b, px - 0.12, px + 0.12, 0.36, (soff + top) * 0.5, pz - 0.12, pz + 0.12, GAYA_PAL.bronzeDark, BUCKET.MATTE);
  }

  // 4) Winding Solid 3D Flagstone Hilltop Promenade (stepped Y where segments meet -> 0 Z-fighting!)
  addSolidWalkway(b, { x0: -2.2, z0: 15.6, x1: -2.2, z1: 8.6, width: 2.8, y: 0.0, thick: 0.045 });
  addSolidWalkway(b, { x0: -2.2, z0: 8.4, x1: -0.6, z1: 2.2, width: 2.4, y: 0.0, thick: 0.072 });
  addSolidWalkway(b, { x0: -0.4, z0: 2.2, x1: 7.4, z1: 1.6, width: 2.2, y: 0.0, thick: 0.045 });
  addSolidWalkway(b, { x0: -0.8, z0: 11.4, x1: 7.6, z1: 11.4, width: 2.2, y: 0.0, thick: 0.072 });

  // 5) Low Timber Lookout Railing (deduped corner posts)
  addSolidRailingPath(b, [
    [-15.6, 13.6],
    [-5.8, 13.6],
    [-5.8, 7.8],
  ], { y: 0.0, height: 0.88, maxSpan: 2.4 });

  // 6) Bronze-Tone Heritage Stele, Stone Lanterns, Park Benches
  addCleanHeritageStele(b, { x: -4.6, z: 10.6, y: 0.0, ry: 0.25, scale: 1.0, glowPlaque: true });
  for (const [lx, lz] of [[-4.2, 14.5], [0.2, 14.5], [-3.2, 4.6], [3.0, 1.0]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.86 });
  }
  addCleanParkBench(b, { x: -10.8, z: 11.8, y: 0.0, ry: 0.0, style: 'timber' });
  addCleanParkBench(b, { x: 1.8, z: 13.6, y: 0.0, ry: Math.PI, style: 'granite' });

  // 7) Grounded Korean Red Pines & Spring Cherry Trees (maxY ~ 8.5 m)
  addGroundedPine(b, { x: -14.8, z: -11.4, y: 0.0, scale: 1.38, leanX: 0.55, leanZ: 0.25, seed: 7231 });
  addGroundedPine(b, { x: 14.8, z: -11.8, y: 0.0, scale: 1.34, leanX: -0.45, leanZ: 0.30, seed: 7232 });
  addGroundedBroadleaf(b, { x: -14.6, z: 8.6, y: 0.0, scale: 1.15, seed: 7233, kind: 'cherry' });
  addGroundedBroadleaf(b, { x: 15.2, z: 12.6, y: 0.0, scale: 1.10, seed: 7234, kind: 'cherry' });
  addGroundedPine(b, { x: 0.8, z: -13.6, y: 0.0, scale: 1.18, leanX: 0.30, leanZ: -0.25, seed: 7235 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gimhae-daeseongdong-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'gimhae_daeseongdong', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('gimhae-daeseongdong-tumuli', outPath);

  return stats;
}

// ============================================================================
// 3. Site 2: hapcheon-okjeon-tumuli (Dara-guk High-Ridge Linear Chain)
// ============================================================================

async function buildHapcheonOkjeon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.06 },
    emissive: [0.46, 0.31, 0.13],
    seed: 7301,
  });

  // 1) High-Ridge Park Plinth & Deep Retaining Skirt (minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.5, x1: 18.5, z0: -15.5, z1: 15.5,
    topY: 0.0, skirtDepth: 6.0,
    topHex: GAYA_PAL.plinthGrass, sideHex: GAYA_PAL.graniteSkirt, copingHex: GAYA_PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  // 2) Terraced Earthen-and-Granite Ridge Spine supporting 4 Linear Tumuli (M1, M3, M4, M6)
  addBox(b, -17.0, 16.4, 0.0, 0.56, -13.6, -1.6, GAYA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -16.8, 16.2, 0.56, 0.62, -13.4, -1.8, GAYA_PAL.plinthLawn, BUCKET.MATTE);

  addGayaRidge(b, 'okjeon');

  // 3) Octagonal Wooden Hilltop Jeongja Lookout Pavilion on Elevated Granite Overlook (SE)
  addBox(b, 5.0, 14.2, 0.0, 0.56, 1.8, 10.6, GAYA_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 5.2, 14.0, 0.56, 0.64, 2.0, 10.4, GAYA_PAL.graniteBright, BUCKET.MATTE);
  addClosedOctagonalJeongja(b, {
    cx: 9.6, cz: 6.2, y: 0.64, radius: 3.15, podiumH: 0.66, colH: 2.75, roofH: 2.45, openBay: 2,
  });

  // 4) Rustic Timber Boardwalk Stairs & Ridge Promenade (solid 3D decks seated flush at y = 0.0)
  addSolidWalkway(b, { x0: -1.2, z0: 15.0, x1: -1.2, z1: 1.4, width: 2.8, y: 0.0, thick: 0.055, slabHex: GAYA_PAL.maruLight, curbHex: GAYA_PAL.hanokDark });
  // Stepped timber boardwalk stairs ascending onto north ridge spine (z: 1.4..-1.6, zero Z overlap)
  for (let s = 0; s < 3; s++) {
    const sy = 0.16 * (s + 1);
    const sz1 = 1.4 - s * 1.0;
    const sz0 = sz1 - 1.0;
    const dx = s * 0.04;
    addBox(b, -2.6 + dx, 0.2 - dx, 0.0, sy, sz0, sz1, s % 2 === 0 ? GAYA_PAL.cedarLight : GAYA_PAL.maruLight, BUCKET.MATTE);
  }
  // Lateral boardwalk branch east to Jeongja overlook terrace + flush 2-step timber stair
  addSolidWalkway(b, { x0: 0.2, z0: 6.2, x1: 4.1, z1: 6.2, width: 2.2, y: 0.0, thick: 0.082, slabHex: GAYA_PAL.maruLight, curbHex: GAYA_PAL.hanokDark });
  addBox(b, 4.10, 4.55, 0.0, 0.20, 5.06, 7.34, GAYA_PAL.cedarLight, BUCKET.MATTE);
  addBox(b, 4.55, 5.00, 0.0, 0.42, 5.12, 7.28, GAYA_PAL.maruLight, BUCKET.MATTE);
  // Ridge trail running E-W in front of the terrace
  addSolidWalkway(b, { x0: -15.6, z0: 0.2, x1: -2.8, z1: 0.2, width: 2.0, y: 0.0, thick: 0.045, border: false });
  addSolidWalkway(b, { x0: 0.4, z0: 0.2, x1: 15.4, z1: 0.2, width: 2.0, y: 0.0, thick: 0.045, border: false });

  // Timber lookout guardrail along south-east cliff overlook (corner deduped)
  addSolidRailingPath(b, [
    [3.2, 13.6],
    [15.6, 13.6],
    [15.6, 2.2],
  ], { y: 0.0, height: 0.88, maxSpan: 3.2 });

  // 5) Heritage Stele, Stone Lanterns, Park Benches
  addCleanHeritageStele(b, { x: -4.4, z: 11.4, y: 0.0, ry: 0.22, scale: 1.0, glowPlaque: true });
  for (const [lx, lz] of [[-3.4, 14.0], [1.0, 14.0], [-3.4, 2.4]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.85 });
  }
  addCleanParkBench(b, { x: -6.8, z: 12.6, y: 0.0, ry: 0.0, style: 'granite' });
  addCleanParkBench(b, { x: 2.2, z: 11.4, y: 0.0, ry: Math.PI, style: 'granite' });

  // 6) Wind-Sculpted Korean Pines & Autumn Zelkova Accents (maxY ~ 8.4 m)
  addGroundedPine(b, { x: -15.6, z: -12.6, y: 0.62, scale: 1.32, leanX: 0.65, leanZ: 0.25, seed: 7331 });
  addGroundedPine(b, { x: 15.6, z: -12.4, y: 0.62, scale: 1.26, leanX: -0.60, leanZ: 0.22, seed: 7332 });
  addGroundedBroadleaf(b, { x: -15.2, z: 11.4, y: 0.0, scale: 1.24, seed: 7333, kind: 'autumn' });
  addGroundedPine(b, { x: 15.4, z: 11.4, y: 0.0, scale: 1.30, leanX: -0.45, leanZ: -0.20, seed: 7334 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/hapcheon-okjeon-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'hapcheon_okjeon', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('hapcheon-okjeon-tumuli', outPath);

  return stats;
}

// ============================================================================
// 4. Site 3: goseong-songhakdong-tumuli (Sogaya Three-Lobed Mega-Mound)
// ============================================================================

async function buildGoseongSonghakdong() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.06 },
    emissive: [0.46, 0.31, 0.13],
    seed: 7401,
  });

  // 1) Coastal Park Plinth & Deep Retaining Skirt (minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.0, x1: 18.0, z0: -16.0, z1: 16.0,
    topY: 0.0, skirtDepth: 6.0,
    topHex: GAYA_PAL.plinthGrass, sideHex: GAYA_PAL.graniteSkirt, copingHex: GAYA_PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  // 2) Iconic Tomb No. 1 Three-Lobed Coalesced Mega-Mound on Unified Dressed Granite Terrace
  addBox(b, -15.2, 6.8, 0.0, 0.36, -13.4, 2.0, GAYA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -15.0, 6.6, 0.36, 0.42, -13.2, 1.8, GAYA_PAL.plinthLawn, BUCKET.MATTE);

  addGayaRidge(b, 'songhakdong');

  // 4) Traditional Stone-and-Timber Exhibition Gate Shelter (with closed paljak roof & backlit display panels)
  addPaljakParkShelter(b, {
    cx: -5.4, cz: 8.6, y: 0.0, halfX: 3.4, halfZ: 2.2,
    podiumH: 0.42, colH: 2.65, ridgeRise: 2.05, withBackDisplay: true,
  });

  // 5) Stone-Edged Perimeter Trail (solid 3D slabs, stepped joints -> 0 Z-fighting)
  addSolidWalkway(b, { x0: 2.0, z0: 15.6, x1: 2.0, z1: 3.6, width: 2.8, y: 0.0, thick: 0.045 });
  addSolidWalkway(b, { x0: 2.0, z0: 3.6, x1: 6.6, z1: -0.4, width: 2.2, y: 0.0, thick: 0.072 });
  addSolidWalkway(b, { x0: -13.6, z0: 3.8, x1: 0.4, z1: 3.8, width: 2.2, y: 0.0, thick: 0.072 });
  addSolidWalkway(b, { x0: -5.4, z0: 14.8, x1: 0.4, z1: 14.8, width: 2.4, y: 0.0, thick: 0.072 });
  addSolidWalkway(b, { x0: -5.4, z0: 14.6, x1: -5.4, z1: 12.04, width: 2.4, y: 0.0, thick: 0.045 });

  // 6) Heritage Stele, Stone Lanterns, Park Benches
  addCleanHeritageStele(b, { x: 5.2, z: 11.8, y: 0.0, ry: -0.25, scale: 1.0, glowPlaque: true });
  for (const [lx, lz] of [[-0.2, 14.2], [4.2, 14.2], [-0.4, 5.2], [6.2, 2.2]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.86 });
  }
  addCleanParkBench(b, { x: 5.4, z: 7.4, y: 0.0, ry: -Math.PI / 2, style: 'timber' });
  addCleanParkBench(b, { x: -12.6, z: 9.6, y: 0.0, ry: 0.0, style: 'granite' });

  // 7) Coastal Korean Pines & Spring Cherry Trees (maxY ~ 8.6 m)
  addGroundedPine(b, { x: -15.2, z: -13.2, y: 0.42, scale: 1.32, leanX: 0.55, leanZ: 0.28, seed: 7431 });
  addGroundedPine(b, { x: 15.2, z: -13.0, y: 0.0, scale: 1.36, leanX: -0.50, leanZ: 0.24, seed: 7432 });
  addGroundedBroadleaf(b, { x: -14.8, z: 12.6, y: 0.0, scale: 1.22, seed: 7433, kind: 'cherry' });
  addGroundedBroadleaf(b, { x: 14.8, z: 12.2, y: 0.0, scale: 1.16, seed: 7434, kind: 'cherry' });
  addGroundedPine(b, { x: 7.6, z: -13.4, y: 0.0, scale: 1.20, leanX: 0.25, leanZ: 0.25, seed: 7435 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/goseong-songhakdong-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'goseong_songhakdong', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('goseong-songhakdong-tumuli', outPath);

  return stats;
}

// ============================================================================
// 5. Site 4: namwon-yugok-durak-tumuli (Unbong Plateau Highland Necropolis)
// ============================================================================

async function buildNamwonYugokDurak() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.76, metal: 0.05 },
    emissive: [0.46, 0.31, 0.13],
    seed: 7501,
  });

  // 1) High-Altitude Ridge Plinth & Deep Hillside Skirt (minY = -6.25 m <= -6.20 m exact in Float32!)
  addTerrainPlinthSkirt(b, {
    x0: -18.0, x1: 18.0, z0: -16.0, z1: 16.0,
    topY: 0.0, skirtDepth: 6.25,
    topHex: GAYA_PAL.plinthUpland, sideHex: '#666058', copingHex: GAYA_PAL.graniteMid,
    batter: 0.65, courses: 3, topSurface: true,
  });

  addGayaRidge(b, 'yugok');

  // 3) Timber Mountain Ridge Rest Pavilion (closed paljak roof, pine balustrades, warm lantern glow)
  addPaljakParkShelter(b, {
    cx: 6.8, cz: 7.4, y: 0.0, halfX: 3.1, halfZ: 2.2,
    podiumH: 0.44, colH: 2.65, ridgeRise: 1.98, withBackDisplay: false,
  });

  // 4) Highland Ridge Walking Loop (solid 3D stone slabs, stepped joints -> 0 Z-fighting)
  addSolidWalkway(b, { x0: -2.0, z0: 15.6, x1: -2.0, z1: 3.4, width: 2.6, y: 0.0, thick: 0.045 });
  addSolidWalkway(b, { x0: -2.0, z0: 3.2, x1: 6.4, z1: -0.4, width: 2.2, y: 0.0, thick: 0.072 });
  addSolidWalkway(b, { x0: -0.6, z0: 11.4, x1: 6.8, z1: 11.4, width: 2.2, y: 0.0, thick: 0.072 });

  // Timber trail guideposts & granite boundary markers along ridge trail
  for (const [px, pz] of [[-5.6, 13.8], [1.6, 13.8], [1.8, 3.6], [7.8, 1.4], [-6.2, 8.8]]) {
    addBox(b, px - 0.08, px + 0.08, 0.0, 0.96, pz - 0.08, pz + 0.08, GAYA_PAL.hanokDark, BUCKET.MATTE);
    addBox(b, px - 0.11, px + 0.11, 0.96, 1.04, pz - 0.11, pz + 0.11, GAYA_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }
  for (const [bx, bz] of [[-14.4, 10.6], [-13.4, -12.4], [14.2, -11.4]]) {
    addBox(b, bx - 0.24, bx + 0.24, 0.0, 0.88, bz - 0.24, bz + 0.24, GAYA_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, bx - 0.20, bx + 0.20, 0.88, 1.06, bz - 0.20, bz + 0.20, GAYA_PAL.graniteBright, BUCKET.MATTE);
  }

  // 5) Heritage Stele, Stone Lanterns, Granite Benches
  addCleanHeritageStele(b, { x: -4.8, z: 11.0, y: 0.0, ry: 0.28, scale: 1.0, glowPlaque: true });
  for (const [lx, lz] of [[-4.0, 14.4], [0.2, 14.4], [2.4, 7.6], [11.2, 7.6]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.84 });
  }
  addCleanParkBench(b, { x: -8.6, z: 12.8, y: 0.0, ry: 0.0, style: 'granite' });
  addCleanParkBench(b, { x: 3.2, z: 13.8, y: 0.0, ry: Math.PI, style: 'granite' });

  // 6) Dense Mountain Korean Red Pines framing Jirisan Views (maxY ~ 8.2 m)
  addGroundedPine(b, { x: -15.2, z: -12.4, y: 0.0, scale: 1.32, leanX: 0.50, leanZ: 0.28, seed: 7531 });
  addGroundedPine(b, { x: 0.4, z: -13.6, y: 0.0, scale: 1.24, leanX: -0.35, leanZ: 0.25, seed: 7532 });
  addGroundedPine(b, { x: 14.8, z: -12.6, y: 0.0, scale: 1.30, leanX: -0.52, leanZ: 0.22, seed: 7533 });
  addGroundedPine(b, { x: -14.8, z: 12.6, y: 0.0, scale: 1.18, leanX: 0.44, leanZ: -0.26, seed: 7534 });
  addGroundedPine(b, { x: 14.8, z: 12.4, y: 0.0, scale: 1.22, leanX: -0.42, leanZ: -0.28, seed: 7535 });
  addGroundedPine(b, { x: -15.4, z: -3.2, y: 0.0, scale: 1.14, leanX: 0.36, leanZ: 0.20, seed: 7536 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/namwon-yugok-durak-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'namwon_yugok_durak', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('namwon-yugok-durak-tumuli', outPath);

  return stats;
}

// ============================================================================
// 6. Site 5: changnyeong-gyodong-tumuli (Bihwa Gaya Monumental Tumulus Field)
// ============================================================================

async function buildChangnyeongGyodong() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.06 },
    emissive: [0.46, 0.31, 0.13],
    seed: 7601,
  });

  // 1) Broad Amphitheater Plinth & Deep Retaining Skirt (minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.5, x1: 18.5, z0: -16.0, z1: 16.0,
    topY: 0.0, skirtDepth: 6.0,
    topHex: GAYA_PAL.plinthLawn, sideHex: GAYA_PAL.graniteSkirt, copingHex: GAYA_PAL.graniteMid,
    batter: 0.60, courses: 3, topSurface: true,
  });

  addGayaRidge(b, 'gyodong');

  // 3) Stone-Stepped Front Memorial Plaza with Granite Bollards (solid 3D slabs seated flush at y = 0.0)
  addBox(b, -4.6, 4.6, 0.0, 0.055, 6.2, 15.4, GAYA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -3.4, 3.4, 0.055, 0.14, 6.4, 9.8, GAYA_PAL.graniteBright, BUCKET.MATTE);
  // Central ceremonial walkway continuing north between Tombs 7 & 11
  addSolidWalkway(b, { x0: 0.0, z0: 6.1, x1: 0.0, z1: -5.8, width: 2.4, y: 0.0, thick: 0.045 });
  // Granite plaza bollards flanking the memorial entrance
  for (const bx of [-4.2, -2.6, 2.6, 4.2]) {
    addBox(b, bx - 0.16, bx + 0.16, 0.055, 0.74, 14.5, 14.82, GAYA_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, bx - 0.18, bx + 0.18, 0.74, 0.84, 14.48, 14.84, GAYA_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 4) Sleek Low-Slung Bihwa Gaya Interpretive Shelter (SE) with chord-sampled posts & 3D lit info panels
  const shCx = 9.2, shCz = 10.4, shHX = 4.2, shHZ = 2.4;
  addBox(b, shCx - shHX - 0.35, shCx + shHX + 0.35, 0.0, 0.34, shCz - shHZ - 0.35, shCz + shHZ + 0.35, GAYA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, shCx - 2.0, shCx + 2.0, 0.0, 0.18, shCz + shHZ + 0.35, shCz + shHZ + 0.90, GAYA_PAL.graniteBright, BUCKET.MATTE);
  const shRoof = addClosedShedRoof(b, {
    cx: shCx, cz: shCz, halfX: shHX + 0.75, halfZ: shHZ + 0.75,
    frontH: 3.45, backH: 4.25, roofThick: 0.30,
    topHex: GAYA_PAL.slateRoofB, soffitHex: GAYA_PAL.cedarDark, fasciaHex: GAYA_PAL.hanokDark,
  });
  // 6 timber posts sampled at 4 corners against sloped shelter roof soffit/top
  for (const px of [shCx - shHX + 0.28, shCx, shCx + shHX - 0.28]) {
    for (const pz of [shCz - shHZ + 0.25, shCz + shHZ - 0.25]) {
      const soff = Math.max(shRoof.meshBotY(px, pz - 0.11), shRoof.meshBotY(px, pz + 0.11));
      const top = Math.min(shRoof.meshTopY(px, pz - 0.11), shRoof.meshTopY(px, pz + 0.11));
      addBox(b, px - 0.11, px + 0.11, 0.32, (soff + top) * 0.5, pz - 0.11, pz + 0.11, GAYA_PAL.hanokPine, BUCKET.MATTE);
    }
  }
  // Solid granite interpretive rear wall inset 30 mm inside posts + 3 embedded 3D glowing info panels
  const shWallZ = shCz - shHZ + 0.25;
  const shWallTop = Math.min(shRoof.meshBotY(shCx, shWallZ - 0.08), shRoof.meshBotY(shCx, shWallZ + 0.08)) + 0.06;
  addBox(b, shCx - shHX + 0.40, shCx + shHX - 0.40, 0.34, shWallTop, shWallZ - 0.08, shWallZ + 0.08, GAYA_PAL.graniteDark, BUCKET.MATTE);
  for (const ix of [shCx - 2.35, shCx, shCx + 2.35]) {
    addBox(b, ix - 0.86, ix + 0.86, 1.02, 2.32, shWallZ + 0.05, shWallZ + 0.16, GAYA_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
    addBox(b, ix - 0.78, ix + 0.78, 1.10, 2.24, shWallZ + 0.13, shWallZ + 0.21, GAYA_PAL.glowExhibit, BUCKET.GLOW, { bottom: false });
  }
  // Unblocked downward ceiling glow diffuser strip flush under shelter soffit
  const diffY = shRoof.meshBotY(shCx, shCz + 0.45);
  addBox(b, shCx - 2.6, shCx + 2.6, diffY - 0.09, diffY - 0.02, shCz + 0.32, shCz + 0.58, GAYA_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // Connecting walkway from memorial plaza to Bihwa Gaya shelter
  addSolidWalkway(b, { x0: 4.6, z0: 10.4, x1: 4.85, z1: 10.4, width: 2.2, y: 0.0, thick: 0.045, border: false });

  // 5) Heritage Stele, Stone Lanterns, Granite Benches
  addCleanHeritageStele(b, { x: -7.8, z: 10.8, y: 0.0, ry: 0.28, scale: 1.04, glowPlaque: true });
  for (const [lx, lz] of [[-5.2, 13.4], [5.2, 13.4], [-3.8, 5.2], [3.8, 5.2]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.88 });
  }
  addCleanParkBench(b, { x: -9.8, z: 13.4, y: 0.0, ry: 0.0, style: 'granite' });
  addCleanParkBench(b, { x: -7.4, z: 7.6, y: 0.0, ry: Math.PI / 2, style: 'timber' });

  // 6) Monumental Korean Red Pines & Zelkova Trees (maxY ~ 8.8 m)
  addGroundedPine(b, { x: -15.2, z: -12.6, y: 0.0, scale: 1.42, leanX: 0.55, leanZ: 0.28, seed: 7631 });
  addGroundedPine(b, { x: 15.2, z: -12.6, y: 0.0, scale: 1.40, leanX: -0.52, leanZ: 0.25, seed: 7632 });
  addGroundedBroadleaf(b, { x: -14.8, z: 12.2, y: 0.0, scale: 1.24, seed: 7633, kind: 'zelkova' });
  addGroundedBroadleaf(b, { x: 15.2, z: 12.6, y: 0.0, scale: 1.18, seed: 7634, kind: 'zelkova' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/changnyeong-gyodong-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'changnyeong_gyodong', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('changnyeong-gyodong-tumuli', outPath);

  return stats;
}

// ============================================================================
// 7. Main Pipeline: Live DEM Sampling, Validation, Manifests & Batch JSON
// ============================================================================

function sampleDemBatched(ptsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < ptsXZ.length; i += DEM_BATCH_SIZE) {
    const chunk = ptsXZ.slice(i, i + DEM_BATCH_SIZE);
    out.push(...sampleDemPoints(chunk, cacheDir));
  }
  return out;
}

async function main() {
  const manifestDoc = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const bakedChunks = manifestDoc.chunks || {};

  const siteSpecs = [
    {
      id: 'gimhae-daeseongdong-tumuli',
      name: '김해 대성동 고분군 공원',
      enName: 'Gimhae Daeseong-dong Tumuli Park',
      gu: '경남 김해시',
      enGu: 'Gimhae, Gyeongnam',
      lat: 35.23744,
      lon: 128.87239,
      hx: 18.0,
      hz: 16.0,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 29,
      metaR: 28,
      tcR: 30,
      coll: [
        [-12.6, 10.0, -12.6, 0.5, 3.24],
        [-15.6, -7.2, -3.0, 5.0, 1.58],
        [7.0, 15.8, -7.8, 0.2, 1.94],
        [2.2, 13.8, 3.2, 10.4, 6.0],
      ],
      notes: 'Broad low grass ridge. Original park-scale model generated by scripts/gen-gaya-tumuli-unesco.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons 김해_대성동_고분군Ancient_Tombs_in_Daeseong-dong,_Gimhae_01.JPG. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
      build: buildGimhaeDaeseongdong,
    },
    {
      id: 'hapcheon-okjeon-tumuli',
      name: '합천 옥전 고분군 공원',
      enName: 'Hapcheon Okjeon Tumuli Park',
      gu: '경남 합천군',
      enGu: 'Hapcheon, Gyeongnam',
      lat: 35.58167,
      lon: 128.27917,
      hx: 18.5,
      hz: 15.5,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 29,
      metaR: 28,
      tcR: 30,
      coll: [
        [-16.4, -0.2, -12.2, -2.8, 3.74],
        [0.0, 15.8, -12.0, -3.0, 3.47],
        [-15.6, -7.2, 1.2, 9.2, 2.45],
        [5.2, 14.0, 2.0, 10.4, 7.6],
      ],
      notes: 'Two rows of different sized mounds. Original park-scale model generated by scripts/gen-gaya-tumuli-unesco.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons 합천_옥전_고분군.jpg. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
      build: buildHapcheonOkjeon,
    },
    {
      id: 'goseong-songhakdong-tumuli',
      name: '고성 송학동 고분군 공원',
      enName: 'Goseong Songhak-dong Tumuli Park',
      gu: '경남 고성군',
      enGu: 'Goseong, Gyeongnam',
      lat: 34.98028,
      lon: 128.32028,
      hx: 18.0,
      hz: 16.0,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 29,
      metaR: 28,
      tcR: 30,
      coll: [
        [-11.0, 6.4, -12.8, 0.2, 4.55],
        [-14.8, -5.2, -7.0, 1.8, 3.38],
        [7.4, 16.2, -10.8, -2.4, 2.56],
        [7.8, 15.8, 0.4, 8.0, 2.37],
        [-9.2, -1.6, 6.2, 11.0, 6.0],
      ],
      notes: 'Continuous three-lobed relief with low rope boundary. Original park-scale model generated by scripts/gen-gaya-tumuli-unesco.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons Goseong_Seonghak_Tomb_01.JPG. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
      build: buildGoseongSonghakdong,
    },
    {
      id: 'namwon-yugok-durak-tumuli',
      name: '남원 유곡리와 두락리 고분군 공원',
      enName: 'Namwon Yugok-ri & Durak-ri Tumuli Park',
      gu: '전북 남원시',
      enGu: 'Namwon, Jeonbuk',
      lat: 35.50798,
      lon: 127.62022,
      hx: 18.0,
      hz: 16.0,
      yOff: 0.025,
      minSkirtY: -6.2,
      exclusionRadius: 29,
      metaR: 28,
      tcR: 30,
      coll: [
        [-12.0, 1.2, -12.0, 0.4, 4.02],
        [1.6, 11.2, -12.0, -3.0, 3.18],
        [-15.6, -7.2, -0.6, 7.2, 2.89],
        [3.4, 10.2, 4.8, 10.0, 6.0],
        [9.3, 16, -4.5, 2.1, 2.41],
      ],
      notes: 'Four upland mounds. Original park-scale model generated by scripts/gen-gaya-tumuli-unesco.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons 남원_유곡리와_두락리_고분군.jpg. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
      build: buildNamwonYugokDurak,
    },
    {
      id: 'changnyeong-gyodong-tumuli',
      name: '창녕 교동과 송현동 고분군 공원',
      enName: 'Changnyeong Gyo-dong & Songhyeon-dong Tumuli Park',
      gu: '경남 창녕군',
      enGu: 'Changnyeong, Gyeongnam',
      lat: 35.54639,
      lon: 128.50333,
      hx: 18.5,
      hz: 16.0,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 29,
      metaR: 28,
      tcR: 30,
      coll: [
        [-13.0, -0.6, -11.4, 0.8, 5.18],
        [0.8, 12.8, -11.0, 0.6, 4.66],
        [-17.6, -10.4, -1.4, 5.4, 2.49],
        [10.4, 17.6, -1.4, 5.4, 2.56],
        [4.8, 13.6, 7.8, 13.0, 4.6],
        [-3.5, 3.5, -14.8, -8.1, 2.54],
      ],
      notes: 'Stone-faced twin mounds with a rope boundary. Original park-scale model generated by scripts/gen-gaya-tumuli-unesco.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons Changnyeong_royal_graves.JPG. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
      build: buildChangnyeongGyodong,
    },
  ];

  // Live Terrarium z14 DEM sampling (center + 4 footprint corners per site)
  const demPts = [];
  for (const s of siteSpecs) {
    const inSeoul25Gu = s.lat > 37.413 && s.lat < 37.715 && s.lon > 126.764 && s.lon < 127.184;
    if (inSeoul25Gu) throw new Error(`${s.id}: inside Seoul 25-gu bbox`);
    const [cx, cz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    const ck = `${Math.floor(cx / 500)},${Math.floor(cz / 500)}`;
    if (Object.prototype.hasOwnProperty.call(bakedChunks, ck)) {
      throw new Error(`${s.id}: collides with baked chunk ${ck}`);
    }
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
    if (stats.bytes >= 100 * 1024) {
      throw new Error(`${s.id}: packed GLB ${stats.bytes} bytes >= 100 KB budget`);
    }
    if (stats.drawCalls !== 2) {
      throw new Error(`${s.id}: expected strictly 2 draw calls, got ${stats.drawCalls}`);
    }
    if (stats.minY > s.minSkirtY + 0.01) {
      throw new Error(`${s.id}: minY=${stats.minY.toFixed(2)} > required ${s.minSkirtY}`);
    }

    const subDem = demVals.slice(i * 5, i * 5 + 5);
    const centerDemY = Number(subDem[0].toFixed(2));
    const minCornerDem = Math.min(...subDem);
    const maxCornerDem = Math.max(...subDem);
    const hVal = Number(stats.maxY.toFixed(1));

    const manifestJson = {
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
    fs.writeFileSync(manifestPath, JSON.stringify(manifestJson, null, 2) + '\n', 'utf8');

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
      treeClear: [s.lat, s.lon, s.tcR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    console.log(
      `[OK] ${s.id}: tris=${stats.triangles}, bytes=${stats.bytes} (${(stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${stats.drawCalls}, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, `
      + `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], h=${hVal}, `
      + `demY=${centerDemY} (corners ${minCornerDem.toFixed(2)}..${maxCornerDem.toFixed(2)})`
    );
  }

  const batchDoc = {
    batch: 'gaya-tumuli-unesco',
    testFile: 'tests/gaya-tumuli-unesco.mjs',
    landmarks: batchLandmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/gaya-tumuli-unesco.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

if (process.argv.includes('--models-only')) {
  for (const build of [buildGimhaeDaeseongdong, buildHapcheonOkjeon, buildGoseongSonghakdong,
    buildNamwonYugokDurak, buildChangnyeongGyodong]) console.log(await build());
} else await main();
