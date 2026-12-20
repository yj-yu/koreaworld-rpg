import { markHeritageGlb } from './lib/heritage-watermark.mjs';
// Procedural GLB + CC-BY-SA-4.0 manifest + batch generator for Round 5 Wave G Batch G1:
// Korean Seowon UNESCO World Heritage Complexes (completes 9/9 Korean Seowon UNESCO):
//   1. hamyang-namgyeseowon    (Hamyang Namgye Seowon Myeongseongdang & Pungyeongnu Park)
//   2. gyeongju-oksanseowon    (Gyeongju Oksan Seowon Guindang & Jagyecheon Park)
//   3. jangseong-piramseowon   (Jangseong Piram Seowon Hwagyeonnu & Garden)
//   4. jeongeup-museongseowon  (Jeongeup Museong Seowon Hyeongaru & Ancient Tree Park)
//
// Produces:
//   - public/models/heroes/{hamyang-namgyeseowon,gyeongju-oksanseowon,jangseong-piramseowon,jeongeup-museongseowon}.glb
//   - contributions/assets/{hamyang-namgyeseowon,gyeongju-oksanseowon,jangseong-piramseowon,jeongeup-museongseowon}.json
//   - scripts/regional-landmarks/batches/seowon-unesco.json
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
  addTaperedBox,
  addPolyFrustum,
  addStrut,
  addBlob,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_unesco_seowon');
const DEM_BATCH_SIZE = 6;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Seowon Heritage Palette (Strict 2 Draw Calls: MATTE + GLOW)
// ============================================================================

const SEOWON_PAL = Object.freeze({
  // Dressed granite, courtyard gravel, earth, and stone walls
  graniteBright: '#d9d3c6',
  graniteLight: '#c6bfb2',
  graniteMid: '#a59e91',
  graniteDark: '#7c766d',
  graniteDeep: '#5c5750',
  basaltDark: '#3c3e42',
  gravelWarm: '#cfc6b3',
  gravelPale: '#d6cebe',
  earthYard: '#c2b69e',
  flagstone: '#b4ada0',
  flagstoneAlt: '#a39c8f',
  // Traditional lime plaster, timber, maru flooring, and shrine vermilion
  plasterWarm: '#e7e0d2',
  plasterShade: '#d5cdbd',
  pineWood: '#7f502a',
  pineDark: '#52331b',
  walnut: '#462e1c',
  maruWarm: '#be8b52',
  maruShade: '#9c6e3d',
  crimson: '#8f3024',
  crimsonDark: '#6b221a',
  ochreTrim: '#c79947',
  celadonTrim: '#346957',
  // Dark giwa roof tiles & eaves
  giwaDark: '#30363f',
  giwaMid: '#3f4651',
  giwaRidge: '#242931',
  giwaFascia: '#d5cfc3',
  // Matte water & lotus/stream accents (emitted to BUCKET.MATTE -> 2 draw calls total)
  waterDeep: '#1e434e',
  waterMid: '#2a5864',
  waterEdge: '#3b6e78',
  lotusPad: '#3e6d39',
  // Botanical accents
  lawnMid: '#4f7038',
  soilDark: '#4c443a',
  mapleShade: '#8c2e22',
  mapleMid: '#c44b2c',
  mapleSun: '#e07a38',
  crapeShade: '#a64764',
  crapeMid: '#d67895',
  crapeSun: '#f0adc2',
  bambooGreen: '#5e7c44',
  // Warm hanji sanctuary & porch lantern glow (BUCKET.GLOW)
  glowHanji: '#fbe19f',
  glowWarm: '#fce5a8',
  glowAmber: '#f4c76b',
});

// ============================================================================
// Geometry Helpers (12-Point Self-Audit Compliant)
// ============================================================================

function makeLocalXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addLocalBox(b, xf, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = BUCKET.MATTE, opts = {}) {
  const p00 = xf(lx0, y0, lz1);
  const p10 = xf(lx1, y0, lz1);
  const p11 = xf(lx1, y1, lz1);
  const p01 = xf(lx0, y1, lz1);
  const q00 = xf(lx1, y0, lz0);
  const q10 = xf(lx0, y0, lz0);
  const q11 = xf(lx0, y1, lz0);
  const q01 = xf(lx1, y1, lz0);
  b.pushQuad(bucket, p00, p10, p11, p01, hex);
  b.pushQuad(bucket, q00, q10, q11, q01, hex);
  b.pushQuad(bucket, p10, q00, q01, p11, hex);
  b.pushQuad(bucket, q10, p00, p01, q11, hex);
  if (opts.top !== false) b.pushQuad(bucket, p01, p11, q01, q11, hex);
  if (opts.bottom) b.pushQuad(bucket, q10, q00, p10, p00, hex);
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa roof).
 * Copied and preserved from scripts/gen-reusable-kr-art-craft-literature.mjs:503-677
 * with exact triangulated-chord meshTopY / meshBotY sampling.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.36, ridgeLift = 0.18,
  roofThick = 0.36,
  xSegs = 2, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = SEOWON_PAL.giwaDark,
  tileHexB = SEOWON_PAL.giwaMid,
  soffitHex = SEOWON_PAL.pineDark,
  fasciaHex = SEOWON_PAL.giwaFascia,
  gableHex = SEOWON_PAL.plasterWarm,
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
    const y0 = roofTopY(x0, sideZ0);
    const y1 = roofTopY(x1, safeEaveZ);
    const b0 = y0 - roofThick;
    const b1 = y1 - roofThick;
    if (sx > 0) {
      const st0 = wp(x1, y1, safeEaveZ), st1 = wp(x1, y1, -safeEaveZ), st2 = wp(x0, y0, -sideZ0), st3 = wp(x0, y0, sideZ0);
      const sb0 = wp(x0, b0, sideZ0), sb1 = wp(x0, b0, -sideZ0), sb2 = wp(x1, b1, -safeEaveZ), sb3 = wp(x1, b1, safeEaveZ);
      b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHexA);
      b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
      recordQuad(topTris, st0, st1, st2, st3);
      recordQuad(botTris, sb0, sb1, sb2, sb3);
    } else {
      const st0 = wp(x1, y1, -safeEaveZ), st1 = wp(x1, y1, safeEaveZ), st2 = wp(x0, y0, sideZ0), st3 = wp(x0, y0, -sideZ0);
      const sb0 = wp(x0, b0, -sideZ0), sb1 = wp(x0, b0, sideZ0), sb2 = wp(x1, b1, safeEaveZ), sb3 = wp(x1, b1, -safeEaveZ);
      b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHexB);
      b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
      recordQuad(topTris, st0, st1, st2, st3);
      recordQuad(botTris, sb0, sb1, sb2, sb3);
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
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.12, SEOWON_PAL.giwaRidge, BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.12, SEOWON_PAL.giwaRidge, BUCKET.MATTE);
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

  addStrut(b, wp(-safeRidgeX, roofTopY(-safeRidgeX, 0), 0), wp(safeRidgeX, roofTopY(safeRidgeX, 0), 0), 0.15, SEOWON_PAL.giwaRidge, BUCKET.MATTE);
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.30);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.15, cx + lx + 0.15, base - 0.08, chimiTop, cz - 0.14, cz + 0.14, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Watertight Closed Solid Korean Matbae (gable) Giwa Roof.
 * Supports axis = 'x' (ridge along X, eaves along +/-Z) or axis = 'z' (ridge along Z, eaves along +/-X).
 * Returns exact meshTopY / meshBotY so columns & gable walls embed cleanly without protrusion.
 */
function addClosedMatbaeRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ,
  eaveH, ridgeH, topH = null,
  roofThick = 0.34,
  axis = 'x',
  tileHexA = SEOWON_PAL.giwaDark,
  tileHexB = SEOWON_PAL.giwaMid,
  soffitHex = SEOWON_PAL.pineDark,
  fasciaHex = SEOWON_PAL.giwaFascia,
} = {}) {
  const x0 = cx - eaveX, x1 = cx + eaveX;
  const z0 = cz - eaveZ, z1 = cz + eaveZ;
  const t = roofThick;

  if (axis === 'x') {
    const meshTopY = (_wx, wz) => ridgeH - (ridgeH - eaveH) * Math.min(1, Math.abs(wz - cz) / Math.max(0.1, eaveZ));
    const meshBotY = (wx, wz) => meshTopY(wx, wz) - t;

    // Front (+Z) slope: top, soffit, front eave fascia, east/west gable fascia
    b.pushQuad(BUCKET.MATTE, [x0, eaveH, z1], [x1, eaveH, z1], [x1, ridgeH, cz], [x0, ridgeH, cz], tileHexA);
    b.pushQuad(BUCKET.MATTE, [x0, ridgeH - t, cz], [x1, ridgeH - t, cz], [x1, eaveH - t, z1], [x0, eaveH - t, z1], soffitHex);
    b.pushQuad(BUCKET.MATTE, [x0, eaveH - t, z1], [x1, eaveH - t, z1], [x1, eaveH, z1], [x0, eaveH, z1], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x1, eaveH - t, z1], [x1, ridgeH - t, cz], [x1, ridgeH, cz], [x1, eaveH, z1], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x0, ridgeH - t, cz], [x0, eaveH - t, z1], [x0, eaveH, z1], [x0, ridgeH, cz], fasciaHex);

    // Back (-Z) slope: top, soffit, back eave fascia, east/west gable fascia
    b.pushQuad(BUCKET.MATTE, [x1, eaveH, z0], [x0, eaveH, z0], [x0, ridgeH, cz], [x1, ridgeH, cz], tileHexB);
    b.pushQuad(BUCKET.MATTE, [x1, ridgeH - t, cz], [x0, ridgeH - t, cz], [x0, eaveH - t, z0], [x1, eaveH - t, z0], soffitHex);
    b.pushQuad(BUCKET.MATTE, [x1, eaveH - t, z0], [x0, eaveH - t, z0], [x0, eaveH, z0], [x1, eaveH, z0], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x1, ridgeH - t, cz], [x1, eaveH - t, z0], [x1, eaveH, z0], [x1, ridgeH, cz], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x0, eaveH - t, z0], [x0, ridgeH - t, cz], [x0, ridgeH, cz], [x0, eaveH, z0], fasciaHex);

    // Ridge beam (yongmaru) & optional chimi finials (30 mm proud of ridge beam -> 0 coplanar faces)
    addBox(b, x0 + 0.04, x1 - 0.04, ridgeH - 0.08, ridgeH + 0.12, cz - 0.14, cz + 0.14, SEOWON_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
    const finialTop = topH ?? (ridgeH + 0.28);
    if (finialTop > ridgeH + 0.12) {
      for (const fx of [x0 + 0.22, x1 - 0.22]) {
        addBox(b, fx - 0.16, fx + 0.16, ridgeH - 0.08, finialTop, cz - 0.17, cz + 0.17, tileHexA, BUCKET.MATTE);
      }
    }
    return { meshTopY, meshBotY };
  }

  // axis === 'z' (ridge along Z at x = cx, eaves at x0 / x1)
  const meshTopY = (wx, _wz) => ridgeH - (ridgeH - eaveH) * Math.min(1, Math.abs(wx - cx) / Math.max(0.1, eaveX));
  const meshBotY = (wx, wz) => meshTopY(wx, wz) - t;

  const emitSlope = (xa, xb, hex) => {
    const ta = meshTopY(xa, cz), tb = meshTopY(xb, cz);
    const ba = ta - t, bb = tb - t;
    b.pushQuad(BUCKET.MATTE, [xa, ta, z1], [xb, tb, z1], [xb, tb, z0], [xa, ta, z0], hex);
    b.pushQuad(BUCKET.MATTE, [xa, ba, z0], [xb, bb, z0], [xb, bb, z1], [xa, ba, z1], soffitHex);
    b.pushQuad(BUCKET.MATTE, [xa, ba, z1], [xb, bb, z1], [xb, tb, z1], [xa, ta, z1], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [xb, bb, z0], [xa, ba, z0], [xa, ta, z0], [xb, tb, z0], fasciaHex);
  };
  emitSlope(x0, cx, tileHexA);
  emitSlope(cx, x1, tileHexB);
  b.pushQuad(BUCKET.MATTE, [x0, eaveH - t, z0], [x0, eaveH - t, z1], [x0, eaveH, z1], [x0, eaveH, z0], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, eaveH - t, z1], [x1, eaveH - t, z0], [x1, eaveH, z0], [x1, eaveH, z1], fasciaHex);

  addBox(b, cx - 0.13, cx + 0.13, ridgeH - 0.08, ridgeH + 0.11, z0 + 0.04, z1 - 0.04, SEOWON_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
  const finialTop = topH ?? (ridgeH + 0.24);
  if (finialTop > ridgeH + 0.11) {
    for (const fz of [z0 + 0.20, z1 - 0.20]) {
      addBox(b, cx - 0.16, cx + 0.16, ridgeH - 0.08, finialTop, fz - 0.15, fz + 0.15, tileHexA, BUCKET.MATTE);
    }
  }
  return { meshTopY, meshBotY };
}

/**
 * Watertight 5-sided extruded pentagonal gable house core (zero internal seams,
 * zero open edges, strictly capped inside roof soffit via yEave / yPeak).
 */
function addGableHouseCore(b, { x0, x1, z0, z1, y0, yEave, yPeak, axis = 'x', ridgeCoord = null, hex = SEOWON_PAL.plasterWarm, bottom = false } = {}) {
  if (axis === 'x') {
    const cz = ridgeCoord ?? ((z0 + z1) * 0.5);
    b.pushQuad(BUCKET.MATTE, [x0, y0, z1], [x1, y0, z1], [x1, yEave, z1], [x0, yEave, z1], hex); // +Z
    b.pushQuad(BUCKET.MATTE, [x1, y0, z0], [x0, y0, z0], [x0, yEave, z0], [x1, yEave, z0], hex); // -Z
    b.pushQuad(BUCKET.MATTE, [x1, y0, z1], [x1, y0, z0], [x1, yEave, z0], [x1, yEave, z1], hex); // +X lower
    b.pushTri(BUCKET.MATTE, [x1, yEave, z1], [x1, yEave, z0], [x1, yPeak, cz], hex); // +X gable
    b.pushQuad(BUCKET.MATTE, [x0, y0, z0], [x0, y0, z1], [x0, yEave, z1], [x0, yEave, z0], hex); // -X lower
    b.pushTri(BUCKET.MATTE, [x0, yEave, z0], [x0, yEave, z1], [x0, yPeak, cz], hex); // -X gable
    b.pushQuad(BUCKET.MATTE, [x0, yEave, z1], [x1, yEave, z1], [x1, yPeak, cz], [x0, yPeak, cz], hex); // +Y/+Z
    b.pushQuad(BUCKET.MATTE, [x1, yEave, z0], [x0, yEave, z0], [x0, yPeak, cz], [x1, yPeak, cz], hex); // +Y/-Z
    if (bottom) b.pushQuad(BUCKET.MATTE, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
    return;
  }
  const cx = ridgeCoord ?? ((x0 + x1) * 0.5);
  b.pushQuad(BUCKET.MATTE, [x1, y0, z1], [x1, y0, z0], [x1, yEave, z0], [x1, yEave, z1], hex); // +X
  b.pushQuad(BUCKET.MATTE, [x0, y0, z0], [x0, y0, z1], [x0, yEave, z1], [x0, yEave, z0], hex); // -X
  b.pushQuad(BUCKET.MATTE, [x0, y0, z1], [x1, y0, z1], [x1, yEave, z1], [x0, yEave, z1], hex); // +Z lower
  b.pushTri(BUCKET.MATTE, [x0, yEave, z1], [x1, yEave, z1], [cx, yPeak, z1], hex); // +Z gable
  b.pushQuad(BUCKET.MATTE, [x1, y0, z0], [x0, y0, z0], [x0, yEave, z0], [x1, yEave, z0], hex); // -Z lower
  b.pushTri(BUCKET.MATTE, [x1, yEave, z0], [x0, yEave, z0], [cx, yPeak, z0], hex); // -Z gable
  b.pushQuad(BUCKET.MATTE, [x1, yEave, z1], [x1, yEave, z0], [cx, yPeak, z0], [cx, yPeak, z1], hex); // +Y/+X
  b.pushQuad(BUCKET.MATTE, [x0, yEave, z0], [x0, yEave, z1], [cx, yPeak, z1], [cx, yPeak, z0], hex); // +Y/-X
  if (bottom) b.pushQuad(BUCKET.MATTE, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
}

/**
 * Sample all 4 corners of a column against roof meshBotY / meshTopY and emit a
 * guaranteed-embedded, zero-protrusion pillar with optional granite base & wood cap.
 */
function addRoofEmbeddedColumn(b, roof, {
  cx, cz, yBase, hx = 0.14, hz = 0.14,
  hex = SEOWON_PAL.pineWood,
  stoneBase = true,
  stoneH = 0.24,
  cap = true,
  capHex = SEOWON_PAL.pineDark,
} = {}) {
  let maxSoff = -Infinity;
  let minRoofTop = Infinity;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      maxSoff = Math.max(maxSoff, roof.meshBotY(cx + sx * hx, cz + sz * hz));
      minRoofTop = Math.min(minRoofTop, roof.meshTopY(cx + sx * hx, cz + sz * hz));
    }
  }
  const colTop = (maxSoff + minRoofTop) * 0.5;
  if (colTop < maxSoff + 0.025 || colTop > minRoofTop - 0.045) {
    throw new Error(
      `Column at (${cx.toFixed(2)}, ${cz.toFixed(2)}) roof margin failed: `
      + `maxSoff=${maxSoff.toFixed(3)}, colTop=${colTop.toFixed(3)}, minRoofTop=${minRoofTop.toFixed(3)}`
    );
  }
  let pilY0 = yBase;
  if (stoneBase) {
    const sb = Math.max(hx, hz) + 0.08;
    addBox(b, cx - sb, cx + sb, yBase, yBase + stoneH, cz - sb, cz + sb, SEOWON_PAL.graniteDark, BUCKET.MATTE);
    pilY0 = yBase + stoneH - 0.02;
  }
  addPillar(b, cx - hx, cx + hx, pilY0, colTop, cz - hz, cz + hz, hex, BUCKET.MATTE);
  if (cap) {
    const chx = hx + 0.08;
    const chz = hz + 0.08;
    let minCapTop = Infinity;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        minCapTop = Math.min(minCapTop, roof.meshTopY(cx + sx * chx, cz + sz * chz));
      }
    }
    const capTop = Math.min(colTop - 0.06, minCapTop - 0.07);
    if (capTop > pilY0 + 0.50) {
      addBox(b, cx - chx, cx + chx, capTop - 0.24, capTop, cz - chz, cz + chz, capHex, BUCKET.MATTE, { bottom: true });
    }
  }
  return colTop;
}

/**
 * Flush stone steps starting directly at yBot (zero slits, zero Z-fighting).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.72, steps = 4,
  dir = '+z',
  stepHex = SEOWON_PAL.graniteBright,
  altHex = SEOWON_PAL.graniteLight,
  cheekHex = SEOWON_PAL.graniteMid,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  if (dir === '+z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      addBox(b, x0, x1, yBot, yBot + rise * f1, z1 - depth * f1, z1 - depth * f0, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.36 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.36;
        addBox(b, cx0, cx1, yBot, yTop + 0.14, z0, z1 + 0.06, cheekHex, BUCKET.MATTE);
      }
    }
    return;
  }
  if (dir === '-x') {
    const depth = x1 - x0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      addBox(b, x0 + depth * f0, x0 + depth * f1, yBot, yBot + rise * f1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    return;
  }
  if (dir === '+x') {
    const depth = x1 - x0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      addBox(b, x1 - depth * f1, x1 - depth * f0, yBot, yBot + rise * f1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Hanji Lattice Window / Door Assembly (ZERO floating 2-tri open quads!).
 * All slabs are 3D boxes embedded >= 20 mm into the host wall with >= 30 mm separation.
 */
function addSolidHanjiDoors(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 2,
  mullionHex = SEOWON_PAL.pineWood,
  frameHex = SEOWON_PAL.pineDark,
  backingHex = SEOWON_PAL.plasterShade,
  glowHex = SEOWON_PAL.glowHanji,
  litMask = null,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const mHalf = 0.07;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = false) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };
  const pushMullion = (ua, ub, va, vb, dBack, dFront, hex) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    if (isZ) addPillar(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, BUCKET.MATTE);
    else addPillar(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, BUCKET.MATTE);
  };

  // Top & bottom timber sill frames (+105 mm proud, embedded 45 mm into wall)
  pushSlab(u0 - mHalf - 0.04, u1 + mHalf + 0.04, y0 - 0.07, y0 + 0.07, -0.045, 0.105, frameHex, BUCKET.MATTE, false);
  pushSlab(u0 - mHalf - 0.04, u1 + mHalf + 0.04, y1 - 0.07, y1 + 0.07, -0.045, 0.105, frameHex, BUCKET.MATTE, true);

  // Warm hanji glow panes embedded 15 mm into wall (+56 mm proud -> 56 mm clear of wall, 30 mm clear of sills!)
  const gBot = y0 + 0.14;
  const gTop = y1 - 0.14;
  for (let i = 0; i < bays; i++) {
    const lit = litMask ? litMask(i, bays) : true;
    if (lit && gTop > gBot + 0.16) {
      const bu0 = u0 + i * bayW + mHalf + 0.05;
      const bu1 = u0 + (i + 1) * bayW - mHalf - 0.05;
      if (bu1 > bu0 + 0.14) {
        pushSlab(bu0, bu1, gBot, gTop, -0.015, 0.056, glowHex, BUCKET.GLOW, false);
      }
    }
  }
  // Vertical timber mullions embedded 75 mm into wall (+155 mm proud -> 30 mm back & 50 mm front clear of sills!)
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushMullion(mu - mHalf, mu + mHalf, y0, y1, -0.075, 0.155, mullionHex);
  }
}

/**
 * Hanging Hanji Porch Lantern anchored directly into an overhead beam (0.00 mm gap).
 * Vertical-only glow faces (addPillar) under dark timber cap -> 0% downward occlusion!
 */
function addHangingLantern(b, { x, z, yAnchor, glowHex = SEOWON_PAL.glowHanji } = {}) {
  addPillar(b, x - 0.035, x + 0.035, yAnchor - 0.28, yAnchor + 0.06, z - 0.035, z + 0.035, SEOWON_PAL.walnut, BUCKET.MATTE);
  addBox(b, x - 0.21, x + 0.21, yAnchor - 0.34, yAnchor - 0.26, z - 0.21, z + 0.21, SEOWON_PAL.walnut, BUCKET.MATTE, { bottom: true });
  addPillar(b, x - 0.15, x + 0.15, yAnchor - 0.74, yAnchor - 0.34, z - 0.15, z + 0.15, glowHex, BUCKET.GLOW);
}

/**
 * Solid 3D Embedded Seowon Signboard Plaque (Pyeon-aek) anchored into a beam face.
 * Uses 3D addBox embedded 30 mm into host beam with >= 30 mm step to inner tablet (fl2 = 0).
 */
function addEmbeddedPlaque(b, { cx, yCenter, wallZ, halfW = 0.88, halfH = 0.26, frameHex = SEOWON_PAL.walnut, tabletHex = SEOWON_PAL.basaltDark } = {}) {
  addBox(b, cx - halfW, cx + halfW, yCenter - halfH, yCenter + halfH, wallZ - 0.03, wallZ + 0.045, frameHex, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - halfW + 0.10, cx + halfW - 0.10, yCenter - halfH + 0.07, yCenter + halfH - 0.07, wallZ + 0.015, wallZ + 0.080, tabletHex, BUCKET.MATTE, { bottom: true });
}

/**
 * Clean Lean Korean Joseon Square Stone Lantern (Seokdeung, ~2.3 m tall, ~52 tris).
 * Vertical-only glow diffuser (addPillar) -> 0% downward occlusion.
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.84 } = {}) {
  const s = scale;
  addBox(b, x - 0.38 * s, x + 0.38 * s, y, y + 0.26 * s, z - 0.38 * s, z + 0.38 * s, SEOWON_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.38 * s, r0: 0.22 * s, r1: 0.16 * s, sides: 4, hex: SEOWON_PAL.graniteLight, capTop: false });
  addBox(b, x - 0.32 * s, x + 0.32 * s, y + 1.34 * s, y + 1.54 * s, z - 0.32 * s, z + 0.32 * s, SEOWON_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addPillar(b, x - 0.18 * s, x + 0.18 * s, y + 1.54 * s, y + 2.04 * s, z - 0.18 * s, z + 0.18 * s, SEOWON_PAL.glowHanji, BUCKET.GLOW);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.02 * s, y1: y + 2.52 * s, r0: 0.56 * s, r1: 0.04 * s, sides: 4, hex: SEOWON_PAL.graniteMid, capTop: true, capBot: true });
}

/**
 * Grounded granite monolith park bench (10 tris).
 */
function addSeowonBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -hl, hl, y, y + 0.48, -0.28, 0.28, SEOWON_PAL.graniteBright, BUCKET.MATTE);
}

/**
 * Grounded Courtyard Tree (zelkova, golden ginkgo, autumn maple, or crape myrtle).
 * Continuous trunk & lateral limb deeply penetrate every foliage addBlob center (0.00 mm gap).
 */
function addSeowonTree(b, {
  x = 0, z = 0, y = 0, scale = 0.95, seed = 1,
  planterW = 2.2, planterH = 0.36,
  barkHex = '#59483b',
  shadeHex = PALETTE.zelkovaShade,
  midHex = PALETTE.zelkovaMid,
  sunHex = PALETTE.zelkovaSun,
  withPlanter = true,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = planterW * 0.5;
    addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, SEOWON_PAL.graniteMid, BUCKET.MATTE);
    by = y + planterH;
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: by - 0.12, y1: by + 4.10 * s, r0: 0.24 * s, r1: 0.12 * s, sides: 5, hex: barkHex, capTop: false });
  addBlob(b, {
    x, y: by + 4.25 * s, z,
    rx: 2.15 * s, ry: 1.24 * s, rz: 2.05 * s,
    shadeHex, midHex, sunHex,
    jit: 0.12, sub: 0, flattenBottom: 0.66, seed: seed + 17,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, by + 2.05 * s, z];
  const rx = (1.18 * ca - 0.48 * sa) * s;
  const rz = (1.18 * sa + 0.48 * ca) * s;
  const tip = [pMid[0] + rx, pMid[1] + 1.36 * s, pMid[2] + rz];
  addStrut(b, pMid, tip, 0.10 * s, barkHex, BUCKET.MATTE);
  addBlob(b, {
    x: tip[0], y: tip[1] + 0.06 * s, z: tip[2],
    rx: 1.52 * s, ry: 0.90 * s, rz: 1.44 * s,
    shadeHex, midHex, sunHex,
    jit: 0.12, sub: 0, flattenBottom: 0.66, seed: seed + 43,
  });
}

/**
 * Grounded Sculpted Korean Red Pine (Sonamu).
 * Trunk & branch terminate squarely inside blob cores (0.00 mm gap, 0 grazing).
 */
function addSeowonRedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.92,
  leanX = 0.40, leanZ = 0.22, seed = 1,
  withPlanter = false, planterW = 2.2, planterH = 0.36,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = planterW * 0.5;
    addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, SEOWON_PAL.graniteMid, BUCKET.MATTE);
    by = y + planterH;
  }

  const p0 = [x, by - 0.12, z];
  const pCrown = [x + leanX * 0.96 * s, by + 4.10 * s, z + leanZ * 0.90 * s];
  addStrut(b, p0, pCrown, 0.15 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.06 * s, z: pCrown[2],
    rx: 1.88 * s, ry: 0.92 * s, rz: 1.74 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.52 * s, by + 2.25 * s, z + leanZ * 0.48 * s];
  const rx = (1.22 * ca - 0.50 * sa) * s;
  const rz = (1.22 * sa + 0.50 * ca) * s;
  const tip = [pB1[0] + rx, pB1[1] + 1.05 * s, pB1[2] + rz];
  addStrut(b, pB1, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  addBlob(b, {
    x: tip[0], y: tip[1] + 0.05 * s, z: tip[2],
    rx: 1.44 * s, ry: 0.76 * s, rz: 1.34 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 39,
  });
}

/**
 * Grounded Bamboo Grove Planter (3 slender bamboo culms deeply piercing twin foliage clouds).
 */
function addBambooPlanter(b, { x = 0, z = 0, y = 0, planterW = 2.4, planterH = 0.36, seed = 1 } = {}) {
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  const by = y + planterH;
  const culms = [
    [-0.36, -0.26, 3.65],
    [0.34, -0.20, 4.05],
    [0.02, 0.34, 3.75],
  ];
  for (const [dx, dz, h] of culms) {
    addPolyFrustum(b, { cx: x + dx, cz: z + dz, y0: by - 0.10, y1: by + h, r0: 0.07, r1: 0.048, sides: 4, hex: SEOWON_PAL.bambooGreen, capTop: false });
  }
  addBlob(b, {
    x: x - 0.14, y: by + 3.50, z: z + 0.05,
    rx: 1.48, ry: 0.90, rz: 1.38,
    shadeHex: '#3f5f32', midHex: '#567c41', sunHex: '#729954',
    jit: 0.12, sub: 0, flattenBottom: 0.60, seed: seed + 11,
  });
  addBlob(b, {
    x: x + 0.24, y: by + 3.92, z: z - 0.06,
    rx: 1.32, ry: 0.84, rz: 1.26,
    shadeHex: '#3f5f32', midHex: '#567c41', sunHex: '#729954',
    jit: 0.12, sub: 0, flattenBottom: 0.60, seed: seed + 29,
  });
}

// ============================================================================
// Seowon Architectural Assemblies (Lecture Hall, Two-Story Gatehouse, Dorms, Shrine)
// ============================================================================

/**
 * Clean Tile-Capped Stone Wall (Damjang) segment with zero overlapping caps at corners.
 */
function addDamjangRun(b, {
  x0, x1, z0, z1, yBase = 0.0, wallH = 1.42,
  wallHex = SEOWON_PAL.plasterShade,
  capPadX0 = 0.08, capPadX1 = 0.08,
  capPadZ0 = 0.08, capPadZ1 = 0.08,
} = {}) {
  addBox(b, x0, x1, yBase, yBase + wallH, z0, z1, wallHex, BUCKET.MATTE);
  addBox(
    b,
    x0 - capPadX0, x1 + capPadX1,
    yBase + wallH, yBase + wallH + 0.18,
    z0 - capPadZ0, z1 + capPadZ1,
    SEOWON_PAL.giwaDark, BUCKET.MATTE, { bottom: true }
  );
}

/**
 * Corner / Gate Pier for Damjang walls (emitted once per pier, zero duplicate posts!).
 */
function addDamjangPier(b, { cx, cz, yBase = 0.0, halfW = 0.34, h = 1.72 } = {}) {
  addBox(b, cx - halfW, cx + halfW, yBase, yBase + h, cz - halfW, cz + halfW, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, cx - halfW - 0.08, cx + halfW + 0.08, yBase + h - 0.02, yBase + h + 0.18, cz - halfW - 0.08, cz + halfW + 0.08, SEOWON_PAL.giwaDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Classic Seowon Two-Story Gate Pavilion (Numaru: Pungyeongnu, Mubyeonnu, Hwagyeonnu, Hyeongaru).
 */
function addSeowonPavilion(b, {
  cx = 0, cz = 11.4,
  halfW = 5.4, halfD = 2.6,
  deckY = 2.45,
  eaveH = 5.00, ridgeH = 7.45, topH = 7.80,
  eaveOverX = 1.35, eaveOverZ = 1.25,
  colXs = [-5.0, -2.5, 2.5, 5.0],
  pillarHex = SEOWON_PAL.pineWood,
  enclosed = false, painted = false,
  plaqueTabletHex = SEOWON_PAL.basaltDark,
  plaqueFrameHex = SEOWON_PAL.walnut,
  yBase = 0.0,
} = {}) {
  const roof = (enclosed ? addClosedMatbaeRoof : addClosedPaljakRoof)(b, {
    cx, cz,
    eaveX: halfW + eaveOverX,
    eaveZ: halfD + eaveOverZ,
    ridgeX: halfW * 0.72,
    eaveH, ridgeH, topH,
    eaveLift: 0.34, ridgeLift: 0.16,
    roofThick: 0.36, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const frontZ = cz + halfD - 0.25;
  const backZ = cz - halfD + 0.25;
  let minFrontTop = Infinity;
  for (const px of colXs) {
    const tf = addRoofEmbeddedColumn(b, roof, {
      cx: cx + px, cz: frontZ, yBase, hx: 0.14, hz: 0.14,
      hex: pillarHex, stoneBase: true, stoneH: 0.32, cap: false,
    });
    addRoofEmbeddedColumn(b, roof, {
      cx: cx + px, cz: backZ, yBase, hx: 0.14, hz: 0.14,
      hex: pillarHex, stoneBase: false, cap: false,
    });
    minFrontTop = Math.min(minFrontTop, tf);
  }

  // Elevated 2nd-story wooden maru floor slab (bottom: true for underpass view)
  addBox(b, cx - halfW - 0.16, cx + halfW + 0.16, deckY - 0.28, deckY + 0.08, cz - halfD - 0.16, cz + halfD + 0.16, SEOWON_PAL.maruWarm, BUCKET.MATTE, { bottom: true });

  // Upper walnut balustrade (nangan) around all 4 sides of elevated deck (zero overlapping corners!)
  const railZPos = cz + halfD + 0.04;
  const railZNeg = cz - halfD - 0.04;
  const railXNeg = cx - halfW - 0.04;
  const railXPos = cx + halfW + 0.04;
  const rY0 = deckY + 0.08;
  const rY1 = deckY + 0.84;
  for (const rz of [railZPos, railZNeg]) {
    addBox(b, railXNeg - 0.06, railXPos + 0.06, rY1 - 0.12, rY1, rz - 0.07, rz + 0.07, SEOWON_PAL.walnut, BUCKET.MATTE, { bottom: true });
  }
  for (const rx of [railXNeg, railXPos]) {
    addBox(b, rx - 0.07, rx + 0.07, rY1 - 0.12, rY1, railZNeg + 0.07, railZPos - 0.07, SEOWON_PAL.walnut, BUCKET.MATTE, { bottom: true });
  }
  for (const px of [colXs[0], colXs[colXs.length - 1]]) {
    for (const rz of [railZPos, railZNeg]) {
      addPillar(b, cx + px - 0.055, cx + px + 0.055, rY0 - 0.02, rY1 - 0.08, rz - 0.055, rz + 0.055, SEOWON_PAL.walnut, BUCKET.MATTE);
    }
  }

  // Vertical stiles in the long gallery, clear of the passage below.
  for (const rz of [railZNeg,railZPos]) {
    for(let i=-6;i<=6;i++) {
      const u=cx+i*halfW/7;
      b.pushQuad(BUCKET.MATTE,[u-.035,rY0,rz],[u+.035,rY0,rz],
        [u+.035,rY1-.1,rz],[u-.035,rY1-.1,rz],pillarHex);
    }
  }
  if (enclosed) {
    // Mubyeonru has enclosed outer bays and a through passage.
    for(const side of [-1,1]){
      const edge=cx+side*(halfW-.6), inner=cx+side*2.5;
      addGableHouseCore(b,{x0:Math.min(edge,inner),x1:Math.max(edge,inner),z0:backZ,z1:frontZ,
        y0:yBase,yEave:minFrontTop-.04,yPeak:ridgeH-.15,hex:'#9c432f'});
      // Inset paper screens paired on either side of the open central bay.
      for (const u of [3.75,6.3]) {
        const l=side*u-1,r=side*u+1,z=frontZ+.025;
        b.pushQuad(BUCKET.GLOW,[l,3.06,z],[r,3.06,z],[r,4.38,z],[l,4.38,z],SEOWON_PAL.glowWarm);
        b.pushQuad(BUCKET.MATTE,[l-.07,2.98,z-.01],[r+.07,2.98,z-.01],
          [r+.07,4.46,z-.01],[l-.07,4.46,z-.01],SEOWON_PAL.walnut);
      }
    }
  }
  const frontBeamTop = eaveH - .32;
  if (painted) {
    for(const u of colXs) {
      addBox(b,u-.33,u+.33,frontBeamTop-.54,frontBeamTop-.18,frontZ-.32,frontZ+.38,
        SEOWON_PAL.celadonTrim,BUCKET.MATTE,{bottom:true});
    }
  }
  // Front upper eave tie-beam (changbang) inset 30 mm from column faces -> 0 Z-fighting
  addBox(b, cx + colXs[0], cx + colXs[colXs.length - 1], frontBeamTop - 0.34, frontBeamTop, frontZ - 0.11, frontZ + 0.11, painted ? SEOWON_PAL.celadonTrim : SEOWON_PAL.pineDark, BUCKET.MATTE, { bottom: true });

  // Solid 3D embedded signboard plaque (pyeon-aek) on front (+Z) beam
  addEmbeddedPlaque(b, {
    cx, yCenter: eaveH - .81, wallZ: frontZ + 0.11,
    halfW: 1.18, halfH: .41, frameHex: plaqueFrameHex, tabletHex: plaqueTabletHex,
  });

  // Warm hanging hanji porch lanterns anchored into front beam (0.00 mm gap, 0% downward occlusion)
  const lanternSpan = enclosed ? 1.86 : halfW * .65;
  for (const sx of [-1, 1]) {
    addHangingLantern(b, { x: cx + sx * lanternSpan, z: frontZ, yAnchor: frontBeamTop - 0.30 });
  }

  return roof;
}

/**
 * Central Seowon Lecture Hall (Gangdang: Myeongseongdang, Guindang, Cheongjeoldang).
 */
function addSeowonLectureHall(b, {
  cx = 0, cz = 0.0,
  platHalfW = 7.8, platHalfD = 3.8, platH = 0.76,
  hallHalfW = 6.9, hallZBack = -3.1, hallZFront = 1.4,
  verandaZ = 2.85,
  eaveH = 4.60, ridgeH = 8.45, topH = 9.05,
  colXs = [-6.5, -2.2, 2.2, 6.5],
  doorBays = 3,
  pillarHex = SEOWON_PAL.pineWood,
  withLanterns = true,
  withPlaque = true, gable = false,
} = {}) {
  // Granite stylobate (gidan) + flush 3-step entry stairs
  addBox(b, cx - platHalfW, cx + platHalfW, 0.0, platH, cz - platHalfD, cz + platHalfD, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: cx - 2.1, x1: cx + 2.1,
    z0: cz + platHalfD, z1: cz + platHalfD + 1.35,
    yBot: 0.0, yTop: platH, steps: 3, dir: '+z',
  });

  // Solid 3D pine maru veranda deck seated flush on stylobate
  addBox(b, cx - hallHalfW - 0.45, cx + hallHalfW + 0.45, platH, platH + 0.20, cz + hallZFront - 0.15, cz + verandaZ + 0.55, SEOWON_PAL.maruWarm, BUCKET.MATTE);

  const roof = (gable ? addClosedMatbaeRoof : addClosedPaljakRoof)(b, {
    cx, cz,
    eaveX: platHalfW + 1.45,
    eaveZ: platHalfD + 1.50,
    ridgeX: platHalfW * 0.68,
    eaveH, ridgeH, topH,
    eaveLift: 0.36, ridgeLift: 0.18,
    roofThick: 0.36, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  const wx0 = cx - hallHalfW, wx1 = cx + hallHalfW;
  const wz0 = cz + hallZBack, wz1 = cz + hallZFront;
  const hallCornerTop = Math.min(
    roof.meshTopY(wx0, wz0),
    roof.meshTopY(wx1, wz0),
    roof.meshTopY(wx0, wz1),
    roof.meshTopY(wx1, wz1)
  );
  const wallTopY = hallCornerTop - 0.10;
  if (gable) {
    addGableHouseCore(b, {x0:wx0,x1:wx1,z0:wz0,z1:wz1,y0:platH,yEave:wallTopY,
      yPeak:ridgeH-.13,ridgeCoord:cz,hex:'#bf8143'});
  } else addBox(b, wx0, wx1, platH, wallTopY, wz0, wz1, SEOWON_PAL.plasterWarm, BUCKET.MATTE);

  // Front veranda columns (4-corner roof-embedded!) + tie-beam (changbang)
  const frontZ = cz + verandaZ;
  let minColTop = Infinity;
  for (const px of colXs) {
    const ct = addRoofEmbeddedColumn(b, roof, {
      cx: cx + px, cz: frontZ, yBase: platH, hx: 0.15, hz: 0.15,
      hex: pillarHex, stoneBase: false, cap: false,
    });
    minColTop = Math.min(minColTop, ct);
  }
  let minBeamRoof = Infinity;
  for (let bx = cx + colXs[0]; bx <= cx + colXs[colXs.length - 1] + 0.01; bx += 1.2) {
    minBeamRoof = Math.min(minBeamRoof, roof.meshTopY(bx, frontZ + 0.11));
  }
  const beamTop = Math.min(minColTop - 0.05, minBeamRoof - 0.10);
  addBox(b, cx + colXs[0], cx + colXs[colXs.length - 1], beamTop - 0.34, beamTop, frontZ - 0.11, frontZ + 0.11, SEOWON_PAL.pineDark, BUCKET.MATTE, { bottom: true });

  if (withPlaque) {
    addEmbeddedPlaque(b, {
      cx, yCenter: beamTop - 0.17, wallZ: frontZ + 0.11,
      halfW: 0.96, halfH: 0.24,
    });
  }
  if (withLanterns) {
    for (const sx of [-1, 1]) {
      addHangingLantern(b, { x: cx + sx * (hallHalfW * 0.38), z: frontZ, yAnchor: beamTop - 0.30 });
    }
  }

  addSolidHanjiDoors(b, {
    u0: wx0 + 0.70, u1: wx1 - 0.70,
    y0: platH + 0.28, y1: Math.min(wallTopY - 0.36, platH + 3.05),
    wallCoord: wz1, face: '+z', bays: doorBays,
  });

  return roof;
}

/**
 * Flanking Seowon Dormitory or Archive Wing (Dongjae / Seojae / Jangpangak).
 */
function addSeowonDormitory(b, {
  cx, cz,
  halfW = 2.3, halfD = 3.6,
  platH = 0.48,
  eaveH = 3.55, ridgeH = 5.45,
  face = '-x',
  wallHex = SEOWON_PAL.plasterWarm,
  pillarHex = SEOWON_PAL.pineWood,
  yBase = 0.0,
} = {}) {
  addBox(b, cx - halfW, cx + halfW, yBase, yBase + platH, cz - halfD, cz + halfD, SEOWON_PAL.graniteMid, BUCKET.MATTE);

  const roof = addClosedMatbaeRoof(b, {
    cx, cz,
    eaveX: halfW + 0.72,
    eaveZ: halfD + 0.58,
    eaveH: yBase + eaveH,
    ridgeH: yBase + ridgeH,
    topH: yBase + ridgeH + 0.11,
    roofThick: 0.34,
    axis: 'z',
  });

  const sign = face === '-x' ? -1 : 1;
  const maruX0 = sign < 0 ? cx - halfW + 0.12 : cx + halfW - 1.02;
  const maruX1 = sign < 0 ? cx - halfW + 1.02 : cx + halfW - 0.12;
  addBox(b, maruX0, maruX1, yBase + platH, yBase + platH + 0.16, cz - halfD + 0.25, cz + halfD - 0.25, SEOWON_PAL.maruWarm, BUCKET.MATTE);

  const coreX0 = sign < 0 ? cx - halfW + 0.96 : cx - halfW + 0.26;
  const coreX1 = sign < 0 ? cx + halfW - 0.26 : cx + halfW - 0.96;
  const coreZ0 = cz - halfD + 0.32;
  const coreZ1 = cz + halfD - 0.32;
  const yEaveCore = Math.min(roof.meshBotY(coreX0, cz), roof.meshBotY(coreX1, cz)) + 0.10;
  const yPeakCore = roof.meshBotY((coreX0 + coreX1) * 0.5, cz) + 0.10;
  addGableHouseCore(b, {
    x0: coreX0, x1: coreX1, z0: coreZ0, z1: coreZ1,
    y0: yBase + platH, yEave: yEaveCore, yPeak: yPeakCore,
    axis: 'z', hex: wallHex,
  });

  const colX = sign < 0 ? cx - halfW + 0.32 : cx + halfW - 0.32;
  const zSpan = halfD - 0.55;
  for (const pz of [cz - zSpan, cz + zSpan]) {
    addRoofEmbeddedColumn(b, roof, {
      cx: colX, cz: pz, yBase: yBase + platH, hx: 0.11, hz: 0.11,
      hex: pillarHex, stoneBase: false, cap: false,
    });
  }

  addSolidHanjiDoors(b, {
    u0: coreZ0 + 0.50, u1: coreZ1 - 0.50,
    y0: yBase + platH + 0.26, y1: Math.min(yEaveCore - 0.30, yBase + platH + 2.35),
    wallCoord: sign < 0 ? coreX0 : coreX1,
    face, bays: 1,
  });

  const stX0 = sign < 0 ? cx - halfW - 0.55 : cx + halfW;
  const stX1 = sign < 0 ? cx - halfW : cx + halfW + 0.55;
  addBox(b, stX0, stX1, yBase, yBase + platH * 0.52, cz - 0.85, cz + 0.85, SEOWON_PAL.graniteBright, BUCKET.MATTE);

  return roof;
}

/**
 * Rear Seowon Shrine (Sadang / Cheinmyo / Udongsa / Taesaengsa).
 */
function addSeowonShrine(b, {
  cx = 0, cz = -13.6,
  halfW = 4.8, halfD = 2.6,
  yBase = 0.0, platH = 0.66,
  eaveH = 4.10, ridgeH = 6.75, topH = 7.10,
  colXs = [-4.2, -1.4, 1.4, 4.2],
  bays = 2,
} = {}) {
  addBox(b, cx - halfW, cx + halfW, yBase, yBase + platH, cz - halfD, cz + halfD, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: cx - 1.55, x1: cx + 1.55,
    z0: cz + halfD, z1: cz + halfD + 0.95,
    yBot: yBase, yTop: yBase + platH, steps: 2, dir: '+z', cheeks: false,
  });

  const roof = addClosedMatbaeRoof(b, {
    cx, cz,
    eaveX: halfW + 0.90,
    eaveZ: halfD + 1.05,
    eaveH: yBase + eaveH,
    ridgeH: yBase + ridgeH,
    topH: yBase + topH,
    roofThick: 0.34,
    axis: 'x',
  });

  const coreX0 = cx - halfW + 0.45, coreX1 = cx + halfW - 0.45;
  const coreZ0 = cz - halfD + 0.36, coreZ1 = cz + halfD - 1.15;
  const yEaveCore = Math.min(
    roof.meshBotY(cx, coreZ0) + 0.10,
    roof.meshBotY(cx, coreZ1) + 0.10,
    roof.meshTopY(cx, coreZ0) - 0.16,
    roof.meshTopY(cx, coreZ1) - 0.16
  );
  const yPeakCore = Math.min(roof.meshBotY(cx, cz) + 0.10, roof.meshTopY(cx, cz) - 0.16);
  addGableHouseCore(b, {
    x0: coreX0, x1: coreX1, z0: coreZ0, z1: coreZ1,
    y0: yBase + platH, yEave: yEaveCore, yPeak: yPeakCore,
    axis: 'x', ridgeCoord: cz, hex: SEOWON_PAL.plasterWarm,
  });

  const frontZ = cz + halfD - 0.36;
  let minColTop = Infinity;
  for (const px of colXs) {
    const ct = addRoofEmbeddedColumn(b, roof, {
      cx: cx + px, cz: frontZ, yBase: yBase + platH, hx: 0.13, hz: 0.13,
      hex: SEOWON_PAL.crimson, stoneBase: false, cap: false,
    });
    minColTop = Math.min(minColTop, ct);
  }
  const beamTop = Math.min(minColTop - 0.05, roof.meshTopY(cx, frontZ + 0.10) - 0.09);
  addBox(b, cx + colXs[0], cx + colXs[colXs.length - 1], beamTop - 0.28, beamTop, frontZ - 0.10, frontZ + 0.10, SEOWON_PAL.crimsonDark, BUCKET.MATTE, { bottom: true });

  addSolidHanjiDoors(b, {
    u0: coreX0 + 0.45, u1: coreX1 - 0.45,
    y0: yBase + platH + 0.24, y1: Math.min(yEaveCore - 0.28, yBase + platH + 2.50),
    wallCoord: coreZ1, face: '+z', bays,
    mullionHex: SEOWON_PAL.crimson, frameHex: SEOWON_PAL.crimsonDark,
  });

  return roof;
}

/**
 * Traditional Joseon Three-Door Gate (Naesammun / Yeongnimun) with elevated center sot-eul bay.
 */
function addSammunGate(b, {
  cx = 0, cz = -7.6, yBase = 0.0,
  halfW = 3.2, openCenter = true,
} = {}) {
  const centerHalfW = 1.25;
  const eaveZ = 1.25;
  const sideRoof = addClosedMatbaeRoof(b, {
    cx, cz, eaveX: halfW + 0.42, eaveZ,
    eaveH: yBase + 2.65, ridgeH: yBase + 3.45, topH: yBase + 3.56,
    roofThick: 0.34, axis: 'x',
  });
  const centerRoof = addClosedMatbaeRoof(b, {
    cx, cz, eaveX: centerHalfW + 0.34, eaveZ: eaveZ + 0.12,
    eaveH: yBase + 3.25, ridgeH: yBase + 4.18, topH: yBase + 4.30,
    roofThick: 0.34, axis: 'x',
  });

  // Authentic single-row Joseon sammun gate posts embedded cleanly into their respective roofs
  for (const [px, rf] of [
    [-halfW + 0.25, sideRoof],
    [-centerHalfW + 0.12, centerRoof],
    [centerHalfW - 0.12, centerRoof],
    [halfW - 0.25, sideRoof],
  ]) {
    addRoofEmbeddedColumn(b, rf, {
      cx: cx + px, cz, yBase, hx: 0.11, hz: 0.11,
      hex: SEOWON_PAL.crimson, stoneBase: false, cap: false,
    });
  }
  addBox(b, cx - halfW + 0.36, cx - centerHalfW - 0.01, yBase, yBase + 2.28, cz - 0.14, cz + 0.14, SEOWON_PAL.crimson, BUCKET.MATTE);
  addBox(b, cx + centerHalfW + 0.01, cx + halfW - 0.36, yBase, yBase + 2.28, cz - 0.14, cz + 0.14, SEOWON_PAL.crimson, BUCKET.MATTE);
  if (!openCenter) {
    addBox(b, cx - centerHalfW + 0.24, cx + centerHalfW - 0.24, yBase, yBase + 2.75, cz - 0.14, cz + 0.14, SEOWON_PAL.crimson, BUCKET.MATTE);
  } else {
    addBox(b, cx - centerHalfW + 0.12, cx + centerHalfW - 0.12, yBase + 2.72, yBase + 2.98, cz - 0.16, cz + 0.16, SEOWON_PAL.crimsonDark, BUCKET.MATTE, { bottom: true });
  }
}

/**
 * Flush Matte Water Lotus Pond (Ae-ryeonji) with 4 non-overlapping granite coping curbs,
 * single flush matte water slab (y: 0.0..0.07), and bangji-wondo center stone island (BUCKET.MATTE).
 */
function addMatteLotusPond(b, { x0, x1, z0, z1, yBase = 0.0 } = {}) {
  const cw = 0.38;
  const curbH = 0.26;
  addBox(b, x0, x1, yBase, yBase + curbH, z0, z0 + cw, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x0, x1, yBase, yBase + curbH, z1 - cw, z1, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x0, x0 + cw, yBase, yBase + curbH, z0 + cw, z1 - cw, SEOWON_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x1 - cw, x1, yBase, yBase + curbH, z0 + cw, z1 - cw, SEOWON_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x0 + cw, x1 - cw, yBase, yBase + 0.07, z0 + cw, z1 - cw, SEOWON_PAL.waterDeep, BUCKET.MATTE);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  addBox(b, cx - 0.62, cx + 0.62, yBase + 0.06, yBase + 0.26, cz - 0.62, cz + 0.62, SEOWON_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, cx - 0.44, cx + 0.44, yBase + 0.26, yBase + 0.42, cz - 0.44, cz + 0.44, SEOWON_PAL.lotusPad, BUCKET.MATTE);
}

// ============================================================================
// Site 1: hamyang-namgyeseowon
// Hamyang Namgye Seowon Myeongseongdang & Pungyeongnu Park
// ============================================================================

async function buildHamyangNamgyeseowon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.92, 0.78, 0.44],
    seed: 7101,
  });

  addTerrainPlinthSkirt(b, {
    x0: -16.8, x1: 16.8, z0: -18.8, z1: 18.8,
    topY: 0.0, skirtDepth: 6.2,
    topHex: SEOWON_PAL.earthYard,
    sideHex: SEOWON_PAL.graniteDark,
    copingHex: SEOWON_PAL.graniteMid,
    batter: 0.55, courses: 2, topSurface: true,
  });

  addBox(b, -2.0, 2.0, 0.0, 0.04, 5.1, 18.2, SEOWON_PAL.flagstone, BUCKET.MATTE);
  addBox(b, -1.8, 1.8, 0.0, 0.04, -5.2, -3.9, SEOWON_PAL.flagstone, BUCKET.MATTE);

  addMatteLotusPond(b, { x0: -14.8, x1: -7.2, z0: 11.4, z1: 16.6 });
  addMatteLotusPond(b, { x0: 7.2, x1: 14.8, z0: 11.4, z1: 16.6 });

  addSeowonPavilion(b, {
    cx: 0.0, cz: 11.4,
    halfW: 5.2, halfD: 2.4,
    deckY: 2.50, eaveH: 5.10, ridgeH: 7.45, topH: 7.82,
    colXs: [-4.8, -2.4, 2.4, 4.8],
    pillarHex: SEOWON_PAL.pineWood,
  });

  addSeowonLectureHall(b, {
    cx: 0.0, cz: 0.2,
    platHalfW: 7.6, platHalfD: 3.7, platH: 0.78,
    hallHalfW: 6.6, hallZBack: -3.0, hallZFront: 1.3, verandaZ: 2.8,
    eaveH: 4.72, ridgeH: 8.58, topH: 9.20,
    colXs: [-6.4,-3.2,0,3.2,6.4],
    doorBays: 4,
  });

  addSeowonDormitory(b, {
    cx: 12.2, cz: 1.4, halfW: 2.2, halfD: 3.7,
    platH: 0.48, eaveH: 3.45, ridgeH: 5.30, face: '-x',
  });
  addSeowonDormitory(b, {
    cx: -12.2, cz: 1.4, halfW: 2.2, halfD: 3.7,
    platH: 0.48, eaveH: 3.45, ridgeH: 5.30, face: '+x',
  });

  addBox(b, -15.6, 15.6, 0.0, 0.96, -18.0, -6.6, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -15.4, 15.4, 0.96, 1.00, -17.8, -6.8, SEOWON_PAL.gravelWarm, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: -6.6, z1: -5.2,
    yBot: 0.0, yTop: 0.96, steps: 3, dir: '+z',
  });
  addSammunGate(b, { cx: 0.0, cz: -7.8, yBase: 1.00, halfW: 3.1, openCenter: false });
  addSeowonShrine(b, {
    cx: 0.0, cz: -13.8, halfW: 4.8, halfD: 2.5,
    yBase: 1.00, platH: 0.64, eaveH: 4.10, ridgeH: 6.70, topH: 7.04,
    colXs: [-4.2, -1.4, 1.4, 4.2], bays: 2,
  });

  // Perimeter damjang walls cleanly butted at 90-degree corners (zero overlapping caps!)
  for (const px of [-6.6, 6.6]) {
    addDamjangPier(b, { cx: px, cz: 9.2, yBase: 0.0, halfW: 0.34, h: 1.66 });
  }
  addDamjangRun(b, { x0: -16.20, x1: 16.20, z0: -18.40, z1: -18.00, yBase: 0.0, wallH: 1.90 });
  addDamjangRun(b, { x0: -16.20, x1: -15.80, z0: -17.92, z1: 8.92, yBase: 0.0, wallH: 1.42, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: 15.80, x1: 16.20, z0: -17.92, z1: 8.92, yBase: 0.0, wallH: 1.42, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: -16.20, x1: -6.94, z0: 9.00, z1: 9.40, yBase: 0.0, wallH: 1.38, capPadX1: 0 });
  addDamjangRun(b, { x0: 6.94, x1: 16.20, z0: 9.00, z1: 9.40, yBase: 0.0, wallH: 1.38, capPadX0: 0 });
  addDamjangRun(b, { x0: -15.40, x1: -3.52, z0: -8.00, z1: -7.60, yBase: 1.00, wallH: 1.32, capPadX0: 0, capPadX1: 0 });
  addDamjangRun(b, { x0: 3.52, x1: 15.40, z0: -8.00, z1: -7.60, yBase: 1.00, wallH: 1.32, capPadX0: 0, capPadX1: 0 });

  addSeowonRedPine(b, { x: -13.6, z: -13.2, y: 1.00, scale: 0.88, leanX: 0.35, leanZ: 0.25, seed: 7111 });
  addSeowonRedPine(b, { x: 13.6, z: -13.4, y: 1.00, scale: 0.88, leanX: -0.35, leanZ: 0.25, seed: 7129 });
  addSeowonTree(b, {
    x: -13.4, z: 7.0, y: 0.0, scale: 0.86, seed: 7141, withPlanter: false,
    shadeHex: SEOWON_PAL.mapleShade, midHex: SEOWON_PAL.mapleMid, sunHex: SEOWON_PAL.mapleSun,
  });
  addSeowonTree(b, {
    x: 13.4, z: 7.0, y: 0.0, scale: 0.86, seed: 7159, withPlanter: false,
    shadeHex: SEOWON_PAL.mapleShade, midHex: SEOWON_PAL.mapleMid, sunHex: SEOWON_PAL.mapleSun,
  });
  addCleanStoneLantern(b, { x: -4.2, z: 6.4, y: 0.0, scale: 0.82 });
  addCleanStoneLantern(b, { x: 4.2, z: 6.4, y: 0.0, scale: 0.82 });
  addSeowonBench(b, { x: -5.2, z: 16.4, y: 0.0, ry: 0 });
  addSeowonBench(b, { x: 5.2, z: 16.4, y: 0.0, ry: 0 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/hamyang-namgyeseowon.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'namgye', outPath, millimetres: true });
  stats.bytes = markHeritageGlb(path.basename(outPath, '.glb'), outPath);
  return stats;
}

// ============================================================================
// Site 2: gyeongju-oksanseowon
// Gyeongju Oksan Seowon Guindang & Jagyecheon Park
// ============================================================================

async function buildGyeongjuOksanseowon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.92, 0.78, 0.44],
    seed: 7201,
  });

  addTerrainPlinthSkirt(b, {
    x0: -16.8, x1: 16.8, z0: -18.8, z1: 18.8,
    topY: 0.0, skirtDepth: 6.0,
    topHex: SEOWON_PAL.gravelWarm,
    sideHex: SEOWON_PAL.graniteDark,
    copingHex: SEOWON_PAL.graniteMid,
    batter: 0.55, courses: 2, topSurface: true,
  });

  // Jagyecheon Rock-Bedded Stream Channel along south front (BUCKET.MATTE)
  addBox(b, -16.4, 16.4, 0.0, 0.07, 13.0, 17.2, SEOWON_PAL.waterDeep, BUCKET.MATTE);
  addBox(b, -16.4, -2.5, 0.0, 0.30, 12.5, 13.0, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 2.5, 16.4, 0.0, 0.30, 12.5, 13.0, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -16.4, -2.5, 0.0, 0.30, 17.2, 17.7, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 2.5, 16.4, 0.0, 0.30, 17.2, 17.7, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  const boulders = [
    [-11.8, 15.2, 2.2, 1.4, 0.68],
    [7.2, 15.4, 2.1, 1.3, 0.62],
    [12.4, 14.5, 2.4, 1.4, 0.74],
  ];
  for (const [bx, bz, rx, rz, bh] of boulders) {
    addTaperedBox(
      b,
      bx - rx, bx + rx, bz - rz, bz + rz,
      bx - rx * 0.78, bx + rx * 0.78, bz - rz * 0.74, bz + rz * 0.74,
      0.06, bh, SEOWON_PAL.graniteLight, true, BUCKET.MATTE
    );
  }
  // Solid Timber Footbridge spanning Jagyecheon (open walkable path x: -2.1..+2.1!)
  addBox(b, -2.2, 2.2, 0.0, 0.36, 12.1, 12.9, SEOWON_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.2, 2.2, 0.0, 0.36, 17.3, 18.1, SEOWON_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.1, 2.1, 0.36, 0.52, 12.1, 18.1, SEOWON_PAL.maruWarm, BUCKET.MATTE, { bottom: true });
  addBox(b, -2.0, 2.0, 0.0, 0.26, 18.1, 18.7, SEOWON_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -2.0, 2.0, 0.0, 0.26, 11.4, 12.1, SEOWON_PAL.graniteLight, BUCKET.MATTE);
  for (const sx of [-1.96, 1.96]) {
    addBox(b, sx - 0.07, sx + 0.07, 1.18, 1.28, 12.2, 18.0, SEOWON_PAL.walnut, BUCKET.MATTE, { bottom: true });
    for (const pz of [12.4, 17.8]) {
      addPillar(b, sx - 0.06, sx + 0.06, 0.50, 1.20, pz - 0.06, pz + 0.06, SEOWON_PAL.pineDark, BUCKET.MATTE);
    }
  }

  addSammunGate(b, { cx: 0.0, cz: 10.2, yBase: 0.0, halfW: 3.1, openCenter: true });

  addSeowonPavilion(b, {
    cx: 0.0, cz: 5.8,
    halfW: 8.2, halfD: 2.1,
    deckY: 2.40, eaveH: 4.88, ridgeH: 7.18, topH: 7.52,
    eaveOverX: 1.25, eaveOverZ: 1.15,
    colXs: [-7.6,-5,-2.5,2.5,5,7.6], enclosed: true,
    pillarHex: SEOWON_PAL.crimsonDark,
  });

  addBox(b, -2.0, 2.0, 0.0, 0.04, 1.9, 3.6, SEOWON_PAL.flagstone, BUCKET.MATTE);

  addSeowonLectureHall(b, {
    cx: 0.0, cz: -3.2,
    platHalfW: 8.2, platHalfD: 3.6, platH: 0.74,
    hallHalfW: 7.3, hallZBack: -2.9, hallZFront: 1.2, verandaZ: 2.7,
    eaveH: 4.62, ridgeH: 8.38, topH: 9.00,
    colXs: [-7,-4.2,-1.4,1.4,4.2,7], pillarHex: SEOWON_PAL.crimsonDark,
    gable: true, doorBays: 5,
  });

  addSeowonDormitory(b, {
    cx: 12.6, cz: -1.6, halfW: 2.1, halfD: 3.5,
    platH: 0.46, eaveH: 3.40, ridgeH: 5.20, face: '-x',
  });
  addSeowonDormitory(b, {
    cx: -12.6, cz: -1.6, halfW: 2.1, halfD: 3.5,
    platH: 0.46, eaveH: 3.40, ridgeH: 5.20, face: '+x',
  });

  addSeowonShrine(b, {
    cx: 0.0, cz: -14.2, halfW: 4.6, halfD: 2.4,
    yBase: 0.0, platH: 0.70, eaveH: 4.15, ridgeH: 6.72, topH: 7.04,
    colXs: [-4.0, -1.35, 1.35, 4.0], bays: 2,
  });
  addSammunGate(b, { cx: 0.0, cz: -9.8, yBase: 0.0, halfW: 2.9, openCenter: false });

  // Perimeter tile-capped walls cleanly butted at 90-degree corners
  addDamjangRun(b, { x0: -16.20, x1: 16.20, z0: -18.40, z1: -18.00, wallH: 1.56 });
  addDamjangRun(b, { x0: -16.20, x1: -15.80, z0: -17.92, z1: 9.92, wallH: 1.42, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: 15.80, x1: 16.20, z0: -17.92, z1: 9.92, wallH: 1.42, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: -16.20, x1: -3.52, z0: 10.00, z1: 10.40, wallH: 1.38, capPadX1: 0 });
  addDamjangRun(b, { x0: 3.52, x1: 16.20, z0: 10.00, z1: 10.40, wallH: 1.38, capPadX0: 0 });
  addDamjangRun(b, { x0: -15.72, x1: -3.32, z0: -10.00, z1: -9.60, wallH: 1.42, capPadX0: 0, capPadX1: 0 });
  addDamjangRun(b, { x0: 3.32, x1: 15.72, z0: -10.00, z1: -9.60, wallH: 1.42, capPadX0: 0, capPadX1: 0 });

  addSeowonTree(b, { x: -13.0, z: 7.4, y: 0.0, scale: 0.96, seed: 7211, withPlanter: false });
  addSeowonTree(b, { x: 13.0, z: 7.4, y: 0.0, scale: 0.96, seed: 7229, withPlanter: false });
  addSeowonRedPine(b, { x: -12.6, z: -14.2, y: 0.0, scale: 0.92, leanX: 0.40, leanZ: 0.20, seed: 7241 });
  addSeowonRedPine(b, { x: 12.6, z: -14.2, y: 0.0, scale: 0.92, leanX: -0.40, leanZ: 0.20, seed: 7259 });
  addCleanStoneLantern(b, { x: -5.4, z: 2.2, y: 0.0, scale: 0.82 });
  addCleanStoneLantern(b, { x: 5.4, z: 2.2, y: 0.0, scale: 0.82 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gyeongju-oksanseowon.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'oksan', outPath, millimetres: true });
  stats.bytes = markHeritageGlb(path.basename(outPath, '.glb'), outPath);
  return stats;
}

// ============================================================================
// Site 3: jangseong-piramseowon
// Jangseong Piram Seowon Hwagyeonnu & Garden
// ============================================================================

async function buildJangseongPiramseowon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.92, 0.78, 0.44],
    seed: 7301,
  });

  addTerrainPlinthSkirt(b, {
    x0: -16.2, x1: 16.2, z0: -18.2, z1: 18.2,
    topY: 0.0, skirtDepth: 6.0,
    topHex: SEOWON_PAL.gravelPale,
    sideHex: SEOWON_PAL.graniteDark,
    copingHex: SEOWON_PAL.graniteMid,
    batter: 0.50, courses: 2, topSurface: true,
  });

  addBox(b, -2.0, 2.0, 0.0, 0.04, 5.4, 17.6, SEOWON_PAL.flagstone, BUCKET.MATTE);
  addBox(b, -1.8, 1.8, 0.0, 0.04, -9.8, -3.2, SEOWON_PAL.flagstone, BUCKET.MATTE);

  addSeowonPavilion(b, {
    cx: 0.0, cz: 12.2,
    halfW: 6.0, halfD: 2.5,
    deckY: 2.55, eaveH: 5.20, ridgeH: 7.72, topH: 8.10,
    eaveOverX: 1.35, eaveOverZ: 1.25,
    colXs: [-5.6, -2.6, 2.6, 5.6], painted: true,
    pillarHex: '#b73822',
    plaqueFrameHex: SEOWON_PAL.ochreTrim,
    plaqueTabletHex: '#1c3048',
  });

  addSeowonTree(b, {
    x: 10.6, z: 6.4, y: 0.0, scale: 1.06, seed: 7311,
    withPlanter: true, planterW: 2.6, planterH: 0.36,
    shadeHex: PALETTE.ginkgoAutumnShade, midHex: PALETTE.ginkgoAutumnMid, sunHex: PALETTE.ginkgoAutumnSun,
  });
  addSeowonDormitory(b, {
    cx: -11.4, cz: 5.2, halfW: 2.1, halfD: 2.8,
    platH: 0.62, eaveH: 3.45, ridgeH: 5.15, face: '+x',
    wallHex: SEOWON_PAL.maruShade, pillarHex: SEOWON_PAL.pineDark,
  });

  addSeowonLectureHall(b, {
    cx: 0.0, cz: 0.4,
    platHalfW: 7.8, platHalfD: 3.5, platH: 0.72,
    hallHalfW: 6.9, hallZBack: -2.8, hallZFront: 1.3, verandaZ: 2.7,
    eaveH: 4.55, ridgeH: 8.20, topH: 8.80,
    colXs: [-6.6,-3.96,-1.32,1.32,3.96,6.6],
    doorBays: 5, gable: true,
  });

  addSeowonDormitory(b, {
    cx: 11.4, cz: -6.4, halfW: 2.1, halfD: 3.2,
    platH: 0.44, eaveH: 3.35, ridgeH: 5.05, face: '-x',
  });
  addSeowonDormitory(b, {
    cx: -11.4, cz: -6.4, halfW: 2.1, halfD: 3.2,
    platH: 0.44, eaveH: 3.35, ridgeH: 5.05, face: '+x',
  });

  addSammunGate(b, { cx: 0.0, cz: -10.2, yBase: 0.0, halfW: 2.9, openCenter: false });
  addSeowonShrine(b, {
    cx: 0.0, cz: -14.4, halfW: 4.5, halfD: 2.3,
    yBase: 0.0, platH: 0.66, eaveH: 4.05, ridgeH: 6.55, topH: 6.88,
    colXs: [-3.9, -1.3, 1.3, 3.9], bays: 2,
  });

  // Perimeter clay-tile walls cleanly butted at 90-degree corners
  for (const px of [-7.6, 7.6]) {
    addDamjangPier(b, { cx: px, cz: 12.2, yBase: 0.0, halfW: 0.34, h: 1.62 });
  }
  addDamjangRun(b, { x0: -15.60, x1: 15.60, z0: -17.80, z1: -17.40, wallH: 1.54 });
  addDamjangRun(b, { x0: -15.60, x1: -15.20, z0: -17.32, z1: 11.92, wallH: 1.40, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: 15.20, x1: 15.60, z0: -17.32, z1: 11.92, wallH: 1.40, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: -15.60, x1: -7.94, z0: 12.00, z1: 12.40, wallH: 1.36, capPadX1: 0 });
  addDamjangRun(b, { x0: 7.94, x1: 15.60, z0: 12.00, z1: 12.40, wallH: 1.36, capPadX0: 0 });
  addDamjangRun(b, { x0: -15.12, x1: -3.32, z0: -10.40, z1: -10.00, wallH: 1.40, capPadX0: 0, capPadX1: 0 });
  addDamjangRun(b, { x0: 3.32, x1: 15.12, z0: -10.40, z1: -10.00, wallH: 1.40, capPadX0: 0, capPadX1: 0 });

  addBambooPlanter(b, { x: -12.4, z: -14.4, y: 0.0, planterW: 2.3, seed: 7331 });
  addBambooPlanter(b, { x: 12.4, z: -14.4, y: 0.0, planterW: 2.3, seed: 7349 });
  addBambooPlanter(b, { x: 12.8, z: 0.4, y: 0.0, planterW: 2.3, seed: 7367 });
  addCleanStoneLantern(b, { x: -4.8, z: 6.8, y: 0.0, scale: 0.82 });
  addCleanStoneLantern(b, { x: 4.8, z: 6.8, y: 0.0, scale: 0.82 });
  addSeowonBench(b, { x: -11.4, z: 15.4, y: 0.0, ry: 0 });
  addSeowonBench(b, { x: 11.4, z: 15.4, y: 0.0, ry: 0 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/jangseong-piramseowon.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'piram', outPath, millimetres: true });
  stats.bytes = markHeritageGlb(path.basename(outPath, '.glb'), outPath);
  return stats;
}

// ============================================================================
// Site 4: jeongeup-museongseowon
// Jeongeup Museong Seowon Hyeongaru & Ancient Tree Park
// ============================================================================

async function buildJeongeupMuseongseowon() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.92, 0.78, 0.44],
    seed: 7401,
  });

  addTerrainPlinthSkirt(b, {
    x0: -16.2, x1: 16.2, z0: -18.2, z1: 18.2,
    topY: 0.0, skirtDepth: 6.0,
    topHex: SEOWON_PAL.earthYard,
    sideHex: SEOWON_PAL.graniteDark,
    copingHex: SEOWON_PAL.graniteMid,
    batter: 0.50, courses: 2, topSurface: true,
  });

  addBox(b, -2.0, 2.0, 0.0, 0.04, 5.95, 17.6, SEOWON_PAL.flagstone, BUCKET.MATTE);
  addBox(b, -7.8, -2.0, 0.0, 0.04, -2.8, -0.6, SEOWON_PAL.flagstoneAlt, BUCKET.MATTE);
  addBox(b, 2.0, 8.2, 0.0, 0.04, 3.8, 6.0, SEOWON_PAL.flagstoneAlt, BUCKET.MATTE);

  addSeowonPavilion(b, {
    cx: 0.0, cz: 10.6,
    halfW: 5.8, halfD: 2.5,
    deckY: 2.50, eaveH: 5.08, ridgeH: 7.56, topH: 7.94,
    eaveOverX: 1.35, eaveOverZ: 1.25,
    colXs: [-5.4, -2.5, 2.5, 5.4],
    pillarHex: SEOWON_PAL.pineWood,
  });

  // Framed central doors and open side entries in the Hyeongaru facade.
  for (const u of [-1.2,1.2]) addBox(b,u-1.17,u+1.17,0,2.22,12.72,12.9,SEOWON_PAL.pineDark,BUCKET.MATTE);
  addSeowonLectureHall(b,{cz:2.35,platHalfW:6.25,platHalfD:2.25,platH:.48,
    hallHalfW:5.7,hallZBack:-1.92,hallZFront:.76,verandaZ:1.7,
    colXs:[-5.4,-1.8,1.8,5.4],eaveH:3.72,ridgeH:6.32,topH:6.6,gable:true});
  // Monumental Ancient Tree Park (zelkova, crape-myrtle, golden ginkgo)
  addSeowonTree(b, {
    x: -11.6, z: 13.0, y: 0.0, scale: 1.12, seed: 7411,
    withPlanter: true, planterW: 2.6, planterH: 0.36,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
  });
  addSeowonTree(b, {
    x: 11.6, z: 13.0, y: 0.0, scale: 1.10, seed: 7429,
    withPlanter: true, planterW: 2.6, planterH: 0.36,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
  });
  addSeowonTree(b, {
    x: -11.6, z: 4.8, y: 0.0, scale: 0.90, seed: 7447,
    withPlanter: false,
    shadeHex: SEOWON_PAL.crapeShade, midHex: SEOWON_PAL.crapeMid, sunHex: SEOWON_PAL.crapeSun,
  });
  addSeowonTree(b, {
    x: 12.2, z: -2.6, y: 0.0, scale: 0.96, seed: 7463,
    withPlanter: false,
    shadeHex: PALETTE.ginkgoAutumnShade, midHex: PALETTE.ginkgoAutumnMid, sunHex: PALETTE.ginkgoAutumnSun,
  });

  // Commemorative Stone Stele (Biseok) under a Small Tiled Shelter (Bigak)
  const bx = 10.6, bz = 5.0;
  addBox(b, bx - 1.9, bx + 1.9, 0.0, 0.36, bz - 1.6, bz + 1.6, SEOWON_PAL.graniteMid, BUCKET.MATTE);
  const biRoof = addClosedMatbaeRoof(b, {
    cx: bx, cz: bz, eaveX: 2.35, eaveZ: 2.15,
    eaveH: 2.90, ridgeH: 4.18, topH: 4.30, roofThick: 0.32, axis: 'x',
  });
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-1.20, 1.20]) {
      addRoofEmbeddedColumn(b, biRoof, {
        cx: bx + sx, cz: bz + sz, yBase: 0.36, hx: 0.10, hz: 0.10,
        hex: SEOWON_PAL.crimson, stoneBase: false, cap: false,
      });
    }
  }
  addBox(b, bx - 0.68, bx + 0.68, 0.36, 0.72, bz - 0.42, bz + 0.42, SEOWON_PAL.graniteBright, BUCKET.MATTE);
  addTaperedBox(b, bx - 0.46, bx + 0.46, bz - 0.18, bz + 0.18, bx - 0.40, bx + 0.40, bz - 0.15, bz + 0.15, 0.72, 2.38, SEOWON_PAL.basaltDark, true, BUCKET.MATTE);
  addBox(b, bx - 0.56, bx + 0.56, 2.36, 2.58, bz - 0.26, bz + 0.26, SEOWON_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
  addPillar(b, bx - 0.34, bx + 0.34, 0.72, 0.86, bz + 0.24, bz + 0.38, SEOWON_PAL.glowAmber, BUCKET.GLOW);

  // Historic Taesaengsa (Taesansa) Main Shrine on Raised Two-Tier Granite Podium (cresting at 8.60 m)
  addBox(b, -8.0, 8.0, 0.0, 0.46, -15.6, -5.8, SEOWON_PAL.graniteDark, BUCKET.MATTE);
  addSeowonShrine(b, {
    cx: 0.0, cz: -10.8, halfW: 6.4, halfD: 3.1,
    yBase: 0.46, platH: 0.56,
    eaveH: 4.40, ridgeH: 7.72, topH: 8.14,
    colXs: [-5.6, -1.9, 1.9, 5.6], bays: 3,
  });
  addSammunGate(b, { cx: 0.0, cz: -3.2, yBase: 0.0, halfW: 3.0, openCenter: true });

  addSeowonDormitory(b, {
    cx: -11.4, cz: -3.6, halfW: 2.2, halfD: 4.0,
    platH: 0.48, eaveH: 3.45, ridgeH: 5.25, face: '+x',
  });

  // Low tile-capped village walls cleanly butted at 90-degree corners
  for (const px of [-7.2, 7.2]) {
    addDamjangPier(b, { cx: px, cz: 9.4, yBase: 0.0, halfW: 0.34, h: 1.54 });
  }
  addDamjangRun(b, { x0: -15.60, x1: 15.60, z0: -17.80, z1: -17.40, wallH: 1.46 });
  addDamjangRun(b, { x0: -15.60, x1: -15.20, z0: -17.32, z1: 9.12, wallH: 1.32, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: 15.20, x1: 15.60, z0: -17.32, z1: 9.12, wallH: 1.32, capPadZ0: 0, capPadZ1: 0 });
  addDamjangRun(b, { x0: -15.60, x1: -7.54, z0: 9.20, z1: 9.60, wallH: 1.28, capPadX1: 0 });
  addDamjangRun(b, { x0: 7.54, x1: 15.60, z0: 9.20, z1: 9.60, wallH: 1.28, capPadX0: 0 });
  addDamjangRun(b, { x0: -8.60, x1: -3.42, z0: -3.40, z1: -3.00, wallH: 1.24, capPadX0: 0, capPadX1: 0 });
  addDamjangRun(b, { x0: 3.42, x1: 15.12, z0: -3.40, z1: -3.00, wallH: 1.24, capPadX0: 0, capPadX1: 0 });

  addSeowonRedPine(b, { x: -11.6, z: -14.2, y: 0.0, scale: 0.90, leanX: 0.35, leanZ: 0.20, seed: 7481 });
  addSeowonRedPine(b, { x: 11.6, z: -14.2, y: 0.0, scale: 0.90, leanX: -0.35, leanZ: 0.20, seed: 7499 });
  addCleanStoneLantern(b, { x: -6.9, z: 5.8, y: 0.0, scale: 0.82 });
  addCleanStoneLantern(b, { x: 6.9, z: 5.8, y: 0.0, scale: 0.82 });
  addSeowonBench(b, { x: -5.4, z: 15.4, y: 0.0, ry: 0 });
  addSeowonBench(b, { x: 5.4, z: 15.4, y: 0.0, ry: 0 });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/jeongeup-museongseowon.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'museong', outPath, millimetres: true });
  stats.bytes = markHeritageGlb(path.basename(outPath, '.glb'), outPath);
  return stats;
}

// ============================================================================
// Quantization Packer & Batched DEM Sampler (Copy-First Proven Pipeline)
// ============================================================================

function sampleDemBatched(ptsXZ, cacheDir) {
  const out = [];
  for (let i = 0; i < ptsXZ.length; i += DEM_BATCH_SIZE) {
    const chunk = ptsXZ.slice(i, i + DEM_BATCH_SIZE);
    const vals = sampleDemPoints(chunk, cacheDir);
    out.push(...vals);
  }
  return out;
}

// Main Pipeline: Generate 4 Bespoke UNESCO Seowon GLBs, Manifests & Batch JSON
// ============================================================================

async function main() {
  const siteSpecs = [
    {
      id: 'hamyang-namgyeseowon',
      name: '함양 남계서원 명성당과 풍영루 공원',
      enName: 'Hamyang Namgye Seowon Myeongseongdang & Pungyeongnu Park',
      gu: '경남 함양군',
      enGu: 'Hamyang, Gyeongnam',
      lat: 35.54889,
      lon: 127.78361,
      hx: 17.0,
      hz: 19.0,
      yOff: 0.025,
      minSkirtY: -6.2,
      exclusionRadius: 28,
      metaR: 27,
      treeClearR: 29,
      coll: [
        [-5.6, -2.2, 8.8, 14.0, 7.8],
        [2.2, 5.6, 8.8, 14.0, 7.8],
        [-7.8, 7.8, -3.6, 4.0, 9.2],
        [-14.6, -9.8, -2.4, 5.2, 5.6],
        [9.8, 14.6, -2.4, 5.2, 5.6],
        [-5.2, 5.2, -16.6, -11.0, 8.0],
        [-14.8, -7.2, 11.4, 16.6, 1.0],
        [7.2, 14.8, 11.4, 16.6, 1.0],
      ],
      notes: 'Original procedural GLB exterior of Hamyang Namgye Seowon Myeongseongdang and Pungyeongnu Park (UNESCO World Heritage Seowon, Korean Neo-Confucian Academies, Historic Site No. 499) in Hamyang, Gyeongnam, generated by scripts/gen-seowon-unesco.mjs. Classic stepped jeonhak-humyo axial compound featuring twin south ae-ryeonji lotus ponds, elevated two-story Pungyeongnu gate pavilion with warm hanging hanji lanterns and open underpass, four-bay Myeongseongdang lecture hall with closed paljak giwa roof, flanking Yangjeongjae and Boinjae dormitories, raised upper terrace with Naesammun three-door gate and Sadang shrine, tile-capped perimeter walls, red pines, autumn maples, stone lanterns, and deep hillside plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildHamyangNamgyeseowon,
    },
    {
      id: 'gyeongju-oksanseowon',
      name: '경주 옥산서원 구인당과 자계천 공원',
      enName: 'Gyeongju Oksan Seowon Guindang & Jagyecheon Park',
      gu: '경북 경주시',
      enGu: 'Gyeongju, Gyeongbuk',
      // KR tile 385,344. The courtyard axis runs from features 53 to 51.
      lat: 36.0118898,
      lon: 129.163287,
      ry: -1.345,
      hx: 17.0,
      hz: 19.0,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 28,
      metaR: 27,
      treeClearR: 29,
      coll: [
        [-8.6, -2.3, 3.6, 8.0, 7.6],
        [2.3, 8.6, 3.6, 8.0, 7.6],
        [-8.4, 8.4, -7.0, 0.6, 9.0],
        [-14.8, -10.4, -5.2, 2.0, 5.5],
        [10.4, 14.8, -5.2, 2.0, 5.5],
        [-4.8, 4.8, -16.8, -11.6, 7.1],
        [-16.2, -2.4, 12.6, 17.6, 1.0],
        [2.4, 16.2, 12.6, 17.6, 1.0],
      ],
      notes: 'Original procedural GLB exterior of Gyeongju Oksan Seowon Guindang and Jagyecheon Park (UNESCO World Heritage Seowon, Korean Neo-Confucian Academies, Historic Site No. 154) in Gyeongju, Gyeongbuk, generated by scripts/gen-seowon-unesco.mjs. Stream-front scholarly sanctuary featuring Jagyecheon rock-bedded brook with Sesimdae bedrock boulders and timber footbridge, Yeongnimun main gate, two-story Mubyeonnu pavilion with enclosed wings and open center passage, broad five-bay Guindang lecture hall with a gabled roof and warm hanji doors, flanking Mingudang and Amsujae dormitories, rear Cheinmyo shrine enclosure, ancient zelkova and red pine grove, stone lanterns, and deep terrace skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildGyeongjuOksanseowon,
    },
    {
      id: 'jangseong-piramseowon',
      name: '장성 필암서원 확연루와 정원',
      enName: 'Jangseong Piram Seowon Hwagyeonnu & Garden',
      gu: '전남 장성군',
      enGu: 'Jangseong, Jeonnam',
      lat: 35.30806,
      lon: 126.75083,
      hx: 16.5,
      hz: 18.5,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 27,
      metaR: 26,
      treeClearR: 28,
      coll: [
        [-6.4, -2.4, 9.6, 14.8, 8.2],
        [2.4, 6.4, 9.6, 14.8, 8.2],
        [-13.8, -9.0, 2.2, 8.2, 5.5],
        [9.2, 12.0, 5.0, 7.8, 5.2],
        [-8.0, 8.0, -3.2, 4.0, 8.8],
        [-13.8, -9.0, -9.8, -3.0, 5.4],
        [9.0, 13.8, -9.8, -3.0, 5.4],
        [-4.8, 4.8, -16.8, -12.0, 7.0],
      ],
      notes: 'Original procedural GLB exterior of Jangseong Piram Seowon Hwagyeonnu and Garden (UNESCO World Heritage Seowon, Korean Neo-Confucian Academies, Historic Site No. 242) in Jangseong, Jeonnam, generated by scripts/gen-seowon-unesco.mjs. Flatland Honam seowon featuring the monumental two-story Hwagyeonnu entrance gatehouse with deep blue plaque, painted brackets and open underpass, wide gravel courtyard with signature golden ginkgo tree and Jangpangak woodblock archive pavilion, five-bay Cheongjeoldang lecture hall forward of Jindeokjae and Sunguisil dormitories, enclosed rear Udongsa shrine, Honam bamboo groves, clay-tile courtyard walls, stone lanterns, and deep plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildJangseongPiramseowon,
    },
    {
      id: 'jeongeup-museongseowon',
      name: '정읍 무성서원 현가루와 고목공원',
      enName: 'Jeongeup Museong Seowon Hyeongaru & Ancient Tree Park',
      gu: '전북 정읍시',
      enGu: 'Jeongeup, Jeonbuk',
      // Feature 37 on 1,435 follows the Hyeongaru gate line.
      lat: 35.6019214,
      lon: 126.9836552,
      ry: .644,
      hx: 16.5,
      hz: 18.5,
      yOff: 0.025,
      minSkirtY: -6.0,
      exclusionRadius: 27,
      metaR: 26,
      treeClearR: 28,
      coll: [
        [-5.7,-5.1,8,13.2,8],[5.1,5.7,8,13.2,8],
        [-2.7,2.7,8,13.2,8],[-6.25,6.25,.1,4.6,6.6],
        [-13.2, -10.0, 11.4, 14.6, 6.0],
        [10.0, 13.2, 11.4, 14.6, 6.0],
        [8.6, 12.6, 3.2, 6.8, 4.5],
        [-13.8, -9.0, -7.8, 0.6, 5.6],
        [-7.0, 7.0, -14.2, -7.4, 8.6],
      ],
      notes: 'Original procedural GLB exterior of Jeongeup Museong Seowon Hyeongaru and Ancient Tree Park (UNESCO World Heritage Seowon, Korean Neo-Confucian Academies, Historic Site No. 166) in Jeongeup, Jeonbuk, generated by scripts/gen-seowon-unesco.mjs. Village-integrated Honam academy dedicated to Choe Chi-won featuring the iconic two-story Hyeongaru gate pavilion with overhanging upper balcony and dark walnut railings, side entries, lecture hall, monumental ancient zelkova, crape-myrtle and golden ginkgo park trees, commemorative biseok stone stele under a tiled bigak shelter, raised Taesaengsa main shrine hall with crimson columns and warm hanji doors, Gangsujae study wing, low tile-capped village walls, stone benches, stone lanterns, and deep plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildJeongeupMuseongseowon,
    },
  ];

  // Verify outside Seoul 25-gu bbox & bakedChunks before sampling
  const chunksManifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const bakedChunks = chunksManifest.chunks || {};
  for (const s of siteSpecs) {
    if (isInsideSeoul25Gu(s.lat, s.lon)) {
      throw new Error(`${s.id}: coordinates lie inside Seoul 25-gu bbox`);
    }
    const [sx, sz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    const ck = `${Math.floor(sx / 500)},${Math.floor(sz / 500)}`;
    if (Object.prototype.hasOwnProperty.call(bakedChunks, ck)) {
      throw new Error(`${s.id}: lands inside baked chunk ${ck}`);
    }
  }

  // Sample 5 DEM points (center + 4 footprint corners) per landmark via portable DEM_CACHE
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
      throw new Error(`${s.id}: bytes=${stats.bytes} >= 102400 (100 KB lean budget)`);
    }
    if (stats.drawCalls !== 2) {
      throw new Error(`${s.id}: expected 2 draw calls, got ${stats.drawCalls}`);
    }
    if (stats.minY > s.minSkirtY + 0.01) {
      throw new Error(`${s.id}: minY=${stats.minY.toFixed(2)} > required ${s.minSkirtY}`);
    }

    const halfDiag = Math.hypot(stats.spanX, stats.spanZ) / 2;
    const hVal = Number(stats.maxY.toFixed(1));
    const rVal = Math.max(s.metaR, Math.ceil(halfDiag));
    const exclR = Math.max(s.exclusionRadius, rVal);
    const treeClearR = Math.max(s.treeClearR, rVal + 2);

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
      notes: s.notes + ' Facade references (Wikimedia Commons, 2026-12-20): ' +
        ['함양_남계서원2.jpg','경주_옥산서원_무변루.jpg and 경주_옥산서원_구인당.jpg',
         'Piramseowon_Confucian_Academy,_Hwakyeonru.jpg','무성서원.jpg'][i] +
        '. Compact courtyard, terrain, lighting and orientation estimated. No image pixels included.',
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
        exclusionRadius: exclR,
        kr: 1,
        est: 1,
      },
      demY: centerDemY,
      meta: {
        id: s.id,
        r: rVal,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 0.72,
        glb: `models/heroes/${s.id}.glb`,
        ry: s.ry ?? 0,
        coll: s.coll,
        yOff: s.yOff,
      },
      treeClear: [s.lat, s.lon, treeClearR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    console.log(
      `[OK] ${s.id}: tris=${stats.triangles}, bytes=${stats.bytes} (${(stats.bytes / 1024).toFixed(1)} KB), `
      + `draws=${stats.drawCalls}, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, `
      + `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], h=${hVal}, `
      + `demY=${centerDemY} (corners ${minCornerDem.toFixed(2)}..${maxCornerDem.toFixed(2)}), r=${rVal}`
    );
  }

  const batchDoc = {
    batch: 'seowon-unesco',
    testFile: 'tests/seowon-unesco.mjs',
    landmarks: batchLandmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/seowon-unesco.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

await main();
