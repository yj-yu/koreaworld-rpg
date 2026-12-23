// Generator for 3 reusable Korean Temple Ruins, Twin Stone Pagodas, Cliff
// Buddha Shrines, and Monastic Stupa / Stele Pavilion GLB archetypes plus a
// declarative 18-site nationwide placement catalog (strictly outside Seoul
// 25-gu and baked chunks).
// Produces:
//   - public/models/heroes/shared-kr-ruin-twin-pagoda.glb
//   - public/models/heroes/shared-kr-cliff-buddha-shrine.glb
//   - public/models/heroes/shared-kr-stupa-stele-pavilion.glb
//   - contributions/assets/shared-kr-{ruin-twin-pagoda,cliff-buddha-shrine,stupa-stele-pavilion}.json
//   - scripts/regional-landmarks/reusable/temple-ruins-stone-pagodas.json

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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_temple_ruins_stone_pagodas');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Korean Stone Heritage & Temple-Ruin Palette (Strict 2 Draw Calls)
// ============================================================================

const RUIN_PAL = Object.freeze({
  graniteBright: '#cfc9bc',
  graniteLight: '#bcb6a9',
  graniteMid: '#9f998c',
  graniteDark: '#7c776c',
  graniteFooting: '#615d55',
  graniteMoss: '#6e7262',
  cliffLight: '#979186',
  cliffMid: '#7d776d',
  cliffDark: '#605b53',
  cliffDeep: '#48443e',
  slateDark: '#42474e',
  slateMid: '#565c64',
  reliefGold: '#d8be89',
  reliefBright: '#e3cc9b',
  reliefHalo: '#c7aa74',
  bronzeDark: '#3f382e',
  bronzeMid: '#5d503d',
  plazaGravel: '#c4bcb0',
  plazaPath: '#aea698',
  plasterWarm: '#e3dbcc',
  plasterShade: '#cfc7b7',
  crimson: '#963126',
  crimsonDark: '#74231b',
  walnut: '#4c3625',
  cedarDark: '#694425',
  cedarMid: '#8a5b32',
  maruLight: '#b3814c',
  celadon: '#2f6d5a',
  ochre: '#c79a48',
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

/**
 * Watertight closed 4-sided strut with outward CCW winding and end caps.
 */
function addClosedStrut(b, p0, p1, r, hex, bucket = BUCKET.MATTE) {
  let dx = p1[0] - p0[0];
  let dy = p1[1] - p0[1];
  let dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return;
  dx /= len; dy /= len; dz /= len;
  const up = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ux = dy * up[2] - dz * up[1];
  let uy = dz * up[0] - dx * up[2];
  let uz = dx * up[1] - dy * up[0];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux = (ux / uLen) * r; uy = (uy / uLen) * r; uz = (uz / uLen) * r;
  let vx = dy * uz - dz * uy;
  let vy = dz * ux - dx * uz;
  let vz = dx * uy - dy * ux;
  const vLen = Math.hypot(vx, vy, vz) || 1;
  vx = (vx / vLen) * r; vy = (vy / vLen) * r; vz = (vz / vLen) * r;
  const ring = p => [
    [p[0] + ux, p[1] + uy, p[2] + uz],
    [p[0] + vx, p[1] + vy, p[2] + vz],
    [p[0] - ux, p[1] - uy, p[2] - uz],
    [p[0] - vx, p[1] - vy, p[2] - vz],
  ];
  const a = ring(p0);
  const e = ring(p1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.pushQuad(bucket, a[i], a[j], e[j], e[i], hex);
  }
  b.pushQuad(bucket, a[0], a[3], a[2], a[1], hex);
  b.pushQuad(bucket, e[0], e[1], e[2], e[3], hex);
}

/**
 * Continuous multi-ring 4-sided tapered trunk with exact shared ring vertices
 * and closed start/end caps (0.00 mm joint gap, 0 floating shells).
 */
function addContinuousTaperedTrunk(b, rings, segHexes) {
  const p0 = rings[0].pos;
  const pEnd = rings[rings.length - 1].pos;
  let dx = pEnd[0] - p0[0];
  let dy = pEnd[1] - p0[1];
  let dz = pEnd[2] - p0[2];
  const dLen = Math.hypot(dx, dy, dz) || 1;
  dx /= dLen; dy /= dLen; dz /= dLen;
  const up = Math.abs(dy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ux = dy * up[2] - dz * up[1];
  let uy = dz * up[0] - dx * up[2];
  let uz = dx * up[1] - dy * up[0];
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  let vx = dy * uz - dz * uy;
  let vy = dz * ux - dx * uz;
  let vz = dx * uy - dy * ux;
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
    const a = pts[k];
    const e = pts[k + 1];
    const hex = segHexes[Math.min(k, segHexes.length - 1)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.pushQuad(BUCKET.MATTE, a[i], a[j], e[j], e[i], hex);
    }
  }
  const first = pts[0];
  const last = pts[pts.length - 1];
  b.pushQuad(BUCKET.MATTE, first[0], first[3], first[2], first[1], segHexes[0]);
  b.pushQuad(BUCKET.MATTE, last[0], last[1], last[2], last[3], segHexes[segHexes.length - 1]);
}

/**
 * Grounded Korean Red Pine (sonamu): welded tapered trunk rooted below y and
 * terminating cleanly inside the crown interior (0 floating shells, 0 grazing).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.40, leanZ = 0.20, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.26, z];
  const pLower = [x + leanX * 0.40 * s, y + 1.85 * s, z + leanZ * 0.38 * s];
  const pCrown = [x + leanX * 0.92 * s, y + 4.10 * s, z + leanZ * 0.86 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.24 * s },
      { pos: pLower, r: 0.17 * s },
      { pos: pCrown, r: 0.12 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.34 * s, z: pCrown[2],
    rx: 1.90 * s, ry: 0.98 * s, rz: 1.78 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.48 * s, y + 2.30 * s, z + leanZ * 0.45 * s];
  const pB2 = [x + leanX * 0.74 * s, y + 3.35 * s, z + leanZ * 0.68 * s];
  const branches = [
    { from: pB1, dx: 1.24, dy: 1.04, dz: 0.50, rx: 1.42, ry: 0.72, rz: 1.32 },
    { from: pB2, dx: -1.16, dy: 0.56, dz: -0.46, rx: 1.34, ry: 0.68, rz: 1.26 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addClosedStrut(b, br.from, tip, 0.090 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.70, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded Autumn Ginkgo Tree (eunhaeng-namu) for monastic stupa / stele parks.
 */
function addGroundedGinkgo(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
} = {}) {
  const s = scale;
  const p0 = [x, y - 0.16, z];
  const pMid = [x + 0.08 * s, y + 2.15 * s, z - 0.06 * s];
  const pTop = [x + 0.04 * s, y + 4.35 * s, z + 0.04 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.25 * s },
      { pos: pMid, r: 0.18 * s },
      { pos: pTop, r: 0.125 * s },
    ],
    ['#5c5244', '#6c604f']
  );
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.42 * s, z: pTop[2],
    rx: 2.02 * s, ry: 1.45 * s, rz: 1.92 * s,
    shadeHex: PALETTE.ginkgoAutumnShade, midHex: PALETTE.ginkgoAutumnMid, sunHex: PALETTE.ginkgoAutumnSun,
    jit: 0.09, sub: 0, flattenBottom: 0.78, seed: seed + 19,
  });
  for (const [i, br] of [[0, [1.22, 1.05, 0.52]], [1, [-1.18, 0.92, -0.54]]]) {
    const tip = [pMid[0] + br[0] * s, pMid[1] + br[1] * s + 0.85 * s, pMid[2] + br[2] * s];
    addClosedStrut(b, pMid, tip, 0.095 * s, '#655949', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.18 * s, z: tip[2],
      rx: 1.46 * s, ry: 1.04 * s, rz: 1.38 * s,
      shadeHex: PALETTE.ginkgoAutumnShade, midHex: PALETTE.ginkgoAutumnMid, sunHex: PALETTE.ginkgoAutumnSun,
      jit: 0.09, sub: 0, flattenBottom: 0.78, seed: seed + 53 + i * 23,
    });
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

function computeSeatedColTop(roof, px, pz, hx, hz = hx) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
    minTop = Math.min(minTop, roof.meshTopY(px + ox, pz + oz));
  }
  return (maxSoff + minTop) * 0.5;
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa roof)
 * with triangulated meshTopY / meshBotY evaluators (0 roof protrusions).
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.36, ridgeLift = 0.18,
  roofThick = 0.36,
  xSegs = 2, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = RUIN_PAL.giwaDark,
  tileHexB = RUIN_PAL.giwaMid,
  soffitHex = RUIN_PAL.walnut,
  fasciaHex = RUIN_PAL.giwaFascia,
  gableHex = RUIN_PAL.plasterWarm,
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
    addClosedStrut(b, wp(gx, yPeak + 0.08, 0), wp(gx, yShTop + 0.08, sideZ0), 0.10, RUIN_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yPeak + 0.08, 0), wp(gx, yShTop + 0.08, -sideZ0), 0.10, RUIN_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.08, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.08, safeEaveZ), 0.12, RUIN_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.08, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.08, -safeEaveZ), 0.12, RUIN_PAL.giwaRidge, BUCKET.MATTE);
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

  const rInset = Math.max(0.15, safeRidgeX - 0.08);
  const rMidY = roofTopY(0, 0);
  addBox(b, cx - rInset, cx + rInset, rMidY - 0.06, rMidY + 0.24, cz - 0.10, cz + 0.10, RUIN_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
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
 * Watertight Closed Solid Korean Gable Roof (matbae-jibung) along X axis
 * with closed soffit, perimeter fascia, closed gable triangles, windboard
 * struts, and exact triangulated meshTopY / meshBotY evaluators.
 */
function addClosedMatbaeRoof(b, {
  cx = 0, cz = 0,
  ridgeHalf, slopeHalf,
  eaveH, ridgeH, topH,
  eaveLift = 0.22, ridgeLift = 0.14,
  roofThick = 0.34,
  rSegs = 2, sSegs = 2,
  tileHexA = RUIN_PAL.giwaDark,
  tileHexB = RUIN_PAL.giwaMid,
  soffitHex = RUIN_PAL.walnut,
  fasciaHex = RUIN_PAL.giwaFascia,
  gableHex = RUIN_PAL.plasterWarm,
} = {}) {
  const safeR = Math.max(0.2, ridgeHalf);
  const safeS = Math.max(0.2, slopeHalf);

  const roofTopY = (lx, lzAbs) => {
    const ur = Math.min(1, Math.abs(lx) / safeR);
    const us = Math.min(1, lzAbs / safeS);
    const rh = ridgeH + ridgeLift * ur * ur;
    const eh = eaveH + eaveLift * ur * ur;
    const slope = Math.pow(1 - us, 1.38);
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

  for (let is = 0; is < sSegs; is++) {
    const s0 = (is / sSegs) * safeS;
    const s1 = ((is + 1) / sSegs) * safeS;
    for (let ir = 0; ir < rSegs; ir++) {
      const r0 = -safeR + (ir / rSegs) * (safeR * 2);
      const r1 = -safeR + ((ir + 1) / rSegs) * (safeR * 2);
      const y00 = roofTopY(r0, s0), y10 = roofTopY(r1, s0);
      const y01 = roofTopY(r0, s1), y11 = roofTopY(r1, s1);
      const b00 = y00 - roofThick, b10 = y10 - roofThick;
      const b01 = y01 - roofThick, b11 = y11 - roofThick;
      const tileHex = (ir + is) % 2 === 0 ? tileHexA : tileHexB;

      const ft0 = wp(r0, y01, s1), ft1 = wp(r1, y11, s1), ft2 = wp(r1, y10, s0), ft3 = wp(r0, y00, s0);
      const fb0 = wp(r0, b00, s0), fb1 = wp(r1, b10, s0), fb2 = wp(r1, b11, s1), fb3 = wp(r0, b01, s1);
      b.pushQuad(BUCKET.MATTE, ft0, ft1, ft2, ft3, tileHex);
      b.pushQuad(BUCKET.MATTE, fb0, fb1, fb2, fb3, soffitHex);
      recordQuad(topTris, ft0, ft1, ft2, ft3);
      recordQuad(botTris, fb0, fb1, fb2, fb3);

      const bt0 = wp(r1, y11, -s1), bt1 = wp(r0, y01, -s1), bt2 = wp(r0, y00, -s0), bt3 = wp(r1, y10, -s0);
      const bb0 = wp(r1, b10, -s0), bb1 = wp(r0, b00, -s0), bb2 = wp(r0, b01, -s1), bb3 = wp(r1, b11, -s1);
      b.pushQuad(BUCKET.MATTE, bt0, bt1, bt2, bt3, tileHex);
      b.pushQuad(BUCKET.MATTE, bb0, bb1, bb2, bb3, soffitHex);
      recordQuad(topTris, bt0, bt1, bt2, bt3);
      recordQuad(botTris, bb0, bb1, bb2, bb3);
    }
  }

  // Front and rear eave fascia closing top-to-soffit perimeter
  for (let ir = 0; ir < rSegs; ir++) {
    const r0 = -safeR + (ir / rSegs) * (safeR * 2);
    const r1 = -safeR + ((ir + 1) / rSegs) * (safeR * 2);
    const y0 = roofTopY(r0, safeS), y1 = roofTopY(r1, safeS);
    b.pushQuad(BUCKET.MATTE, wp(r0, y0 - roofThick, safeS), wp(r1, y1 - roofThick, safeS), wp(r1, y1, safeS), wp(r0, y0, safeS), fasciaHex);
    b.pushQuad(BUCKET.MATTE, wp(r1, y1 - roofThick, -safeS), wp(r0, y0 - roofThick, -safeS), wp(r0, y0, -safeS), wp(r1, y1, -safeS), fasciaHex);
  }

  // Left and right gable ends (closed slab edge along roof slopes + inset gable tympanum below soffit)
  for (const sx of [-1, 1]) {
    const gx = sx * safeR;
    for (let is = 0; is < sSegs; is++) {
      const s0 = (is / sSegs) * safeS;
      const s1 = ((is + 1) / sSegs) * safeS;
      const y0 = roofTopY(gx, s0), y1 = roofTopY(gx, s1);
      const b0 = y0 - roofThick, b1 = y1 - roofThick;
      if (sx > 0) {
        b.pushQuad(BUCKET.MATTE, wp(gx, b1, s1), wp(gx, b0, s0), wp(gx, y0, s0), wp(gx, y1, s1), tileHexA);
        b.pushQuad(BUCKET.MATTE, wp(gx, b0, -s0), wp(gx, b1, -s1), wp(gx, y1, -s1), wp(gx, y0, -s0), tileHexA);
      } else {
        b.pushQuad(BUCKET.MATTE, wp(gx, b0, s0), wp(gx, b1, s1), wp(gx, y1, s1), wp(gx, y0, s0), tileHexA);
        b.pushQuad(BUCKET.MATTE, wp(gx, b1, -s1), wp(gx, b0, -s0), wp(gx, y0, -s0), wp(gx, y1, -s1), tileHexA);
      }
    }
    const yPeak = roofTopY(gx, 0);
    const yMid = roofTopY(gx, safeS * 0.5);
    const yEave = roofTopY(gx, safeS);
    const yPeakBot = yPeak - roofThick;
    const yMidBot = yMid - roofThick;
    const yEaveBot = yEave - roofThick;
    const sMid = safeS * 0.5;
    // Closed gable tympanum matching the exact curved sSegs=2 soffit polyline (zero slab overlap, welded)
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, wp(gx, yMidBot, sMid), wp(gx, yMidBot, -sMid), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yEaveBot, safeS), wp(gx, yEaveBot, -safeS), wp(gx, yMidBot, -sMid), wp(gx, yMidBot, sMid), gableHex);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yMidBot, -sMid), wp(gx, yMidBot, sMid), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yEaveBot, -safeS), wp(gx, yEaveBot, safeS), wp(gx, yMidBot, sMid), wp(gx, yMidBot, -sMid), gableHex);
    }
    // Windboards (bakgongpan) along gable slope ridges (lifted +80 mm to stay >= 30 mm clear of sloped tile planes)
    addClosedStrut(b, wp(gx, yPeak + 0.08, 0), wp(gx, yEave + 0.08, safeS), 0.12, RUIN_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yPeak + 0.08, 0), wp(gx, yEave + 0.08, -safeS), 0.12, RUIN_PAL.giwaRidge, BUCKET.MATTE);
  }

  const mInset = Math.max(0.15, safeR - 0.06);
  addClosedStrut(b, wp(-mInset, roofTopY(0, 0) + 0.08, 0), wp(mInset, roofTopY(0, 0) + 0.08, 0), 0.14, RUIN_PAL.giwaRidge, BUCKET.MATTE);
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.34);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeR - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.15, cx + lx + 0.15, base - 0.08, chimiTop, cz - 0.14, cz + 0.14, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Flush solid 3D granite stairs seated solidly at yBot.
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 1.0, steps = 5,
  dir = '+z',
  stepHex = RUIN_PAL.graniteBright,
  altHex = RUIN_PAL.graniteLight,
  cheekHex = RUIN_PAL.graniteDark,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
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
      const cx0 = sx < 0 ? x0 - 0.34 : x1;
      const cx1 = sx < 0 ? x0 : x1 + 0.34;
      addBox(b, cx0, cx1, yBot, yTop + 0.12, z0, z1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Watertight 4-sided Korean Stone Lantern (seokdeung) with capped overlapping frustums.
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.92 } = {}) {
  const s = scale;
  addBox(b, x - 0.44 * s, x + 0.44 * s, y - 0.04, y + 0.28 * s, z - 0.44 * s, z + 0.44 * s, RUIN_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.40 * s, r0: 0.24 * s, r1: 0.16 * s, sides: 4, hex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.35 * s, y1: y + 1.64 * s, r0: 0.20 * s, r1: 0.44 * s, sides: 4, hex: RUIN_PAL.graniteBright, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.60 * s, y1: y + 2.16 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: RUIN_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: true, capBot: false });
  const cOff = 0.18 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.044 * s, mx + 0.044 * s, y + 1.58 * s, y + 2.18 * s, mz - 0.044 * s, mz + 0.044 * s, RUIN_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.54 * s, r0: 0.60 * s, r1: 0.16 * s, sides: 4, hex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.50 * s, y1: y + 2.78 * s, r0: 0.14 * s, r1: 0.0, sides: 4, hex: RUIN_PAL.graniteBright, capTop: false, capBot: true });
}

/**
 * Watertight Square Silla Stone Pagoda Tier (oksin + 2-step corbel + closed
 * upturned okgaeseok roof). Every sub-part overlaps >= 30 mm vertically so
 * floatingShells === 0 and 0 open gaps exist.
 */
function addWatertightPagodaTier(b, {
  cx = 0, cz = 0, y0 = 0,
  bodyW = 2.20, bodyH = 1.70,
  corbelH = 0.42, eaveW = 3.80, roofH = 0.54, topW = 1.72,
  eaveLift = 0.12,
  bodyHex = RUIN_PAL.graniteLight,
  corbelHex = RUIN_PAL.graniteMid,
  roofHex = RUIN_PAL.graniteBright,
} = {}) {
  const bw = bodyW * 0.5;
  const ew = eaveW * 0.5;
  const tw = topW * 0.5;
  const yBodyTop = y0 + bodyH;
  const yC1 = yBodyTop + corbelH * 0.48;
  const yC2 = yBodyTop + corbelH;
  const yRoofTop = yC2 + roofH;

  // Solid square pagoda body embedded 40 mm below y0
  addBox(b, cx - bw, cx + bw, y0 - 0.04, yBodyTop + 0.04, cz - bw, cz + bw, bodyHex, BUCKET.MATTE, { bottom: true });

  // 2-step solid granite corbel (okgaebatchim) with bottom soffits
  const c1w = bw + (ew - bw) * 0.36;
  const c2w = bw + (ew - bw) * 0.72;
  addBox(b, cx - c1w, cx + c1w, yBodyTop - 0.02, yC1 + 0.03, cz - c1w, cz + c1w, corbelHex, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - c2w, cx + c2w, yC1 - 0.02, yC2 + 0.04, cz - c2w, cz + c2w, corbelHex, BUCKET.MATTE, { bottom: true });

  // Welded watertight 4-sided upturned stone roof (okgaeseok):
  // closed flat underside at yC2 -> vertical fascia up to yFascia -> sloped upper roof -> flat top cap
  const yBot = yC2;
  const fasciaBase = yC2 + 0.14;
  const cornersBot = [
    [cx - ew, yBot, cz + ew],
    [cx + ew, yBot, cz + ew],
    [cx + ew, yBot, cz - ew],
    [cx - ew, yBot, cz - ew],
  ];
  const midsBot = [
    [cx, yBot, cz + ew],
    [cx + ew, yBot, cz],
    [cx, yBot, cz - ew],
    [cx - ew, yBot, cz],
  ];
  const cornersTop = [
    [cx - ew, fasciaBase + eaveLift, cz + ew],
    [cx + ew, fasciaBase + eaveLift, cz + ew],
    [cx + ew, fasciaBase + eaveLift, cz - ew],
    [cx - ew, fasciaBase + eaveLift, cz - ew],
  ];
  const midsTop = [
    [cx, fasciaBase, cz + ew],
    [cx + ew, fasciaBase, cz],
    [cx, fasciaBase, cz - ew],
    [cx - ew, fasciaBase, cz],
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

  // Closed -Y underside soffit of okgaeseok
  b.pushQuad(BUCKET.MATTE, cornersBot[3], cornersBot[2], cornersBot[1], cornersBot[0], corbelHex);

  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const bA = cornersBot[i], bM = midsBot[i], bB = cornersBot[j];
    const fA = cornersTop[i], fM = midsTop[i], fB = cornersTop[j];
    const tA = tops[i], tM = topMids[i], tB = tops[j];
    // Vertical fascia
    b.pushQuad(BUCKET.MATTE, bA, bM, fM, fA, bodyHex);
    b.pushQuad(BUCKET.MATTE, bM, bB, fB, fM, bodyHex);
    // Sloped top roof halves
    b.pushQuad(BUCKET.MATTE, fA, fM, tM, tA, i % 2 === 0 ? roofHex : bodyHex);
    b.pushQuad(BUCKET.MATTE, fM, fB, tB, tM, i % 2 === 0 ? bodyHex : roofHex);
  }
  // Flat top cap receiving next story
  b.pushQuad(BUCKET.MATTE, tops[0], tops[1], tops[2], tops[3], roofHex);

  return yRoofTop;
}

/**
 * Watertight Complete 3-Story Silla Granite Stone Pagoda (Gameunsaji style, h = 12.20 m).
 */
function addSillaThreeStoryPagoda(b, { cx = 0, cz = 0, yBase = 0 } = {}) {
  // Lower stylobate (hacheung-gidan)
  addBox(b, cx - 2.40, cx + 2.40, yBase - 0.04, yBase + 0.44, cz - 2.40, cz + 2.40, RUIN_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, cx - 2.08, cx + 2.08, yBase + 0.40, yBase + 1.24, cz - 2.08, cz + 2.08, RUIN_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, cx - 2.30, cx + 2.30, yBase + 1.20, yBase + 1.54, cz - 2.30, cz + 2.30, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // Upper stylobate (sangcheung-gidan) with corner/mid relief piers proud 60 mm (top buried in cornice cap -> top: false)
  addBox(b, cx - 1.68, cx + 1.68, yBase + 1.50, yBase + 2.68, cz - 1.68, cz + 1.68, RUIN_PAL.graniteLight, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    addBox(b, cx + sx * 1.56 - 0.18, cx + sx * 1.56 + 0.18, yBase + 1.52, yBase + 2.66, cz - 1.74, cz + 1.74, RUIN_PAL.graniteMid, BUCKET.MATTE, { top: false });
  }
  addBox(b, cx - 1.92, cx + 1.92, yBase + 2.64, yBase + 3.04, cz - 1.92, cz + 1.92, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 1.32, cx + 1.32, yBase + 3.00, yBase + 3.30, cz - 1.32, cz + 1.32, RUIN_PAL.graniteMid, BUCKET.MATTE);

  // 3 tapering pagoda tiers
  let y = addWatertightPagodaTier(b, {
    cx, cz, y0: yBase + 3.28,
    bodyW: 2.24, bodyH: 1.72, corbelH: 0.42, eaveW: 3.84, roofH: 0.56, topW: 1.76, eaveLift: 0.14,
  });
  y = addWatertightPagodaTier(b, {
    cx, cz, y0: y - 0.02,
    bodyW: 1.66, bodyH: 1.14, corbelH: 0.34, eaveW: 3.10, roofH: 0.46, topW: 1.32, eaveLift: 0.12,
  });
  y = addWatertightPagodaTier(b, {
    cx, cz, y0: y - 0.02,
    bodyW: 1.24, bodyH: 0.88, corbelH: 0.28, eaveW: 2.46, roofH: 0.40, topW: 0.96, eaveLift: 0.10,
  });

  // Solid overlapping bronze-dark finial assembly (sangryun / chalju, up to 12.20 m)
  addBox(b, cx - 0.44, cx + 0.44, y - 0.04, y + 0.34, cz - 0.44, cz + 0.44, RUIN_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
  addPolyFrustum(b, { cx, cz, y0: y + 0.30, y1: y + 0.72, r0: 0.34, r1: 0.20, sides: 6, hex: RUIN_PAL.bronzeDark, capTop: true, capBot: true });
  // Central bronze mast embedded deeply into bokbal and rising to boju
  const mastTop = yBase + 11.88;
  addPolyFrustum(b, { cx, cz, y0: y + 0.58, y1: mastTop, r0: 0.088, r1: 0.068, sides: 6, hex: RUIN_PAL.bronzeDark, capTop: true, capBot: true });
  // 3 solid bronze sacred rings (boryun) mounted around the mast
  for (let i = 0; i < 3; i++) {
    const ry0 = y + 0.92 + i * 0.42;
    const rr = 0.23 - i * 0.025;
    addPolyFrustum(b, { cx, cz, y0: ry0, y1: ry0 + 0.15, r0: rr, r1: rr * 0.92, sides: 6, hex: RUIN_PAL.bronzeMid, capTop: true, capBot: true });
  }
  // Crowning lotus flame jewel (boju) reaching exact peak yBase + 12.20 m
  addPolyFrustum(b, { cx, cz, y0: mastTop - 0.12, y1: yBase + 12.20, r0: 0.16, r1: 0.0, sides: 6, hex: RUIN_PAL.bronzeMid, capTop: false, capBot: true });
}

/**
 * Watertight Twin Granite Flagpole Supports (danggannjiju) seated in a shared plinth.
 */
function addDanggannjiju(b, { cx = 0, cz = 0, yBase = 0 } = {}) {
  // Shared granite base plinth
  addBox(b, cx - 1.05, cx + 1.05, yBase - 0.04, yBase + 0.36, cz - 0.62, cz + 0.62, RUIN_PAL.graniteDark, BUCKET.MATTE);
  // Central stone flagpole socket (gandae)
  addBox(b, cx - 0.30, cx + 0.30, yBase + 0.32, yBase + 0.78, cz - 0.30, cz + 0.30, RUIN_PAL.graniteMid, BUCKET.MATTE);
  // Twin vertical dressed monolith pillars embedded 60 mm into base plinth
  for (const sx of [-1, 1]) {
    const px = cx + sx * 0.56;
    addTaperedBox(
      b,
      px - 0.22, px + 0.22, cz - 0.28, cz + 0.28,
      px - 0.17, px + 0.17, cz - 0.22, cz + 0.22,
      yBase + 0.30, yBase + 3.85,
      RUIN_PAL.graniteLight, true, BUCKET.MATTE
    );
  }
}

/**
 * Watertight Octagonal Monastic Stupa (Goryeo seungtap, h ~ 6.25 m above terrace).
 */
function addWatertightOctagonalStupa(b, { cx = 0, cz = 0, yBase = 1.18 } = {}) {
  // Square stone base terrace pad
  addBox(b, cx - 2.35, cx + 2.35, yBase - 0.04, yBase + 0.32, cz - 2.35, cz + 2.35, RUIN_PAL.graniteDark, BUCKET.MATTE);
  // Lower octagonal lotus pedestal (hacheung-daeseok)
  addPolyFrustum(b, { cx, cz, y0: yBase + 0.28, y1: yBase + 0.90, r0: 1.82, r1: 1.46, sides: 8, hex: RUIN_PAL.graniteMid, altHex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
  // Carved octagonal middle shaft (jungdaeseok)
  addPolyFrustum(b, { cx, cz, y0: yBase + 0.86, y1: yBase + 1.62, r0: 0.98, r1: 1.10, sides: 8, hex: RUIN_PAL.graniteDark, altHex: RUIN_PAL.graniteMid, capTop: true, capBot: true });
  // Flared upper upturned-lotus pedestal (sangdaeseok)
  addPolyFrustum(b, { cx, cz, y0: yBase + 1.58, y1: yBase + 2.18, r0: 1.08, r1: 1.60, sides: 8, hex: RUIN_PAL.graniteLight, altHex: RUIN_PAL.graniteBright, capTop: true, capBot: true });
  // Octagonal stupa chamber (tapsin)
  addPolyFrustum(b, { cx, cz, y0: yBase + 2.14, y1: yBase + 3.48, r0: 1.10, r1: 1.04, sides: 8, hex: RUIN_PAL.graniteBright, altHex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
  // Carved front relic door relief slab embedded into +Z facet (proud 55 mm, 0 Z-fighting)
  addBox(b, cx - 0.32, cx + 0.32, yBase + 2.32, yBase + 3.24, cz + 0.84, cz + 1.14, RUIN_PAL.reliefGold, BUCKET.MATTE, { bottom: true });

  // Watertight octagonal roof stone (okgaeseok) with closed bottom + fascia + hipped top
  addPolyFrustum(b, { cx, cz, y0: yBase + 3.42, y1: yBase + 3.74, r0: 1.04, r1: 1.88, sides: 8, hex: RUIN_PAL.graniteMid, capTop: true, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: yBase + 3.70, y1: yBase + 4.00, r0: 1.88, r1: 1.94, sides: 8, hex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: yBase + 3.96, y1: yBase + 4.78, r0: 1.94, r1: 0.62, sides: 8, hex: RUIN_PAL.graniteBright, altHex: RUIN_PAL.graniteLight, capTop: true, capBot: true });

  // Carved lotus jewel finial (sangryun)
  addPolyFrustum(b, { cx, cz, y0: yBase + 4.74, y1: yBase + 5.14, r0: 0.56, r1: 0.34, sides: 8, hex: RUIN_PAL.graniteMid, capTop: true, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: yBase + 5.10, y1: yBase + 5.62, r0: 0.30, r1: 0.42, sides: 8, hex: RUIN_PAL.bronzeDark, capTop: true, capBot: true });
  addPolyFrustum(b, { cx, cz, y0: yBase + 5.58, y1: yBase + 6.26, r0: 0.36, r1: 0.0, sides: 8, hex: RUIN_PAL.bronzeMid, capTop: false, capBot: true });
}

// ============================================================================
// Archetype 1: shared-kr-ruin-twin-pagoda.glb (6 sites)
// Silla/Goryeo Temple-Site Archaeological Park with Twin 3-Story Stone Pagodas
// Footprint: 40.0 x 36.0 m | Peak: 12.20 m | Skirt: minY = -8.80 m
// ============================================================================

function buildRuinTwinPagoda() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8501,
  });

  // 1) Closed Grounded Perimeter Terrain Skirt (40.0 x 36.0 m, minY = -8.80 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -17.4, z1: 17.4,
    topY: 0.0,
    skirtDepth: 8.8,
    topHex: RUIN_PAL.turfMid,
    sideHex: RUIN_PAL.graniteDark,
    copingHex: RUIN_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // 2) Grounded 3D Archaeological Gravel Paths & Pagoda Courts (non-overlapping, y = 0.0..0.045)
  addBox(b, -3.4, 3.4, 0.0, 0.045, -4.4, 16.4, RUIN_PAL.plazaGravel, BUCKET.MATTE);
  for (const [xa, xb] of [[-12.8, -3.45], [3.45, 12.8]]) {
    addBox(b, xa, xb, 0.0, 0.045, 1.8, 9.2, RUIN_PAL.plazaPath, BUCKET.MATTE);
  }
  for (const [xa, xb] of [[-8.6, -3.45], [3.45, 8.6]]) {
    addBox(b, xa, xb, 0.0, 0.045, 11.6, 15.6, RUIN_PAL.plazaPath, BUCKET.MATTE);
  }

  // 3) Excavated Main Hall Granite Podium Terrace (geumdang-ji) & Column Foundation Stones (choseok)
  addBox(b, -10.6, 10.6, -0.04, 0.94, -13.4, -4.6, RUIN_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -9.8, 9.8, 0.90, 1.48, -12.6, -5.4, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Front axial granite steps ascending to excavated hall podium
  addFlushStairs(b, {
    x0: -2.4, x1: 2.4, z0: -4.6, z1: -2.2,
    yBot: 0.0, yTop: 1.48, steps: 5, dir: '+z',
  });
  // Exposed archaeological circular foundation stones (choseok) on podium deck
  for (const cx of [-7.2, -3.6, 3.6, 7.2]) {
    for (const cz of [-11.0, -6.8]) {
      addPolyFrustum(b, { cx, cz, y0: 1.44, y1: 1.86, r0: 0.56, r1: 0.46, sides: 6, hex: RUIN_PAL.graniteLight, capTop: true, capBot: true });
    }
  }
  // Excavated central Buddha altar foundation (buldan)
  addBox(b, -2.4, 2.4, 1.44, 2.12, -10.6, -7.8, RUIN_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.0, 2.0, 2.08, 2.38, -10.2, -8.2, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // 4) Paired Monumental Silla Three-Story Granite Stone Pagodas (West & East, h = 12.20 m)
  addSillaThreeStoryPagoda(b, { cx: -9.0, cz: 5.5, yBase: 0.0 });
  addSillaThreeStoryPagoda(b, { cx: 9.0, cz: 5.5, yBase: 0.0 });

  // 5) Central Carved Stone Lantern (seokdeung) on axial court
  addCleanStoneLantern(b, { x: 0, z: 0.9, y: 0.0, scale: 1.26 });

  // 6) Twin Entrance Granite Flagpole Supports (danggannjiju) & Warm Path Lantern Bollards
  addDanggannjiju(b, { cx: -5.6, cz: 13.8, yBase: 0.0 });
  addDanggannjiju(b, { cx: 5.6, cz: 13.8, yBase: 0.0 });
  for (const lx of [-3.9, 3.9]) {
    addBox(b, lx - 0.24, lx + 0.24, -0.04, 0.72, 14.3, 14.8, RUIN_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, lx - 0.16, lx + 0.16, 0.68, 1.06, 14.38, 14.72, RUIN_PAL.glowSoft, BUCKET.GLOW);
    addBox(b, lx - 0.28, lx + 0.28, 1.04, 1.22, 14.26, 14.84, RUIN_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  }

  // 7) Grounded Framing Korean Red Pines (4 specimen trees)
  addGroundedPine(b, { x: -15.4, z: -12.0, y: 0.0, scale: 1.06, leanX: 0.48, leanZ: 0.22, seed: 8511 });
  addGroundedPine(b, { x: 15.4, z: -12.0, y: 0.0, scale: 1.04, leanX: -0.46, leanZ: 0.24, seed: 8523 });
  addGroundedPine(b, { x: -15.2, z: 12.2, y: 0.0, scale: 0.94, leanX: 0.36, leanZ: -0.20, seed: 8537 });
  addGroundedPine(b, { x: 15.2, z: 12.2, y: 0.0, scale: 0.96, leanX: -0.38, leanZ: -0.18, seed: 8549 });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-cliff-buddha-shrine.glb (6 sites)
// Rock-Cut Cliff Buddha Triad Relief (Maae-bul) with Cantilevered Bogak Canopy
// Footprint: 30.0 x 28.0 m | Peak: 12.60 m | Extra-Deep Skirt: minY = -12.80 m
// ============================================================================

function buildCliffBuddhaShrine() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.97, 0.80, 0.44],
    seed: 8601,
  });

  // 1) Extra-Deep Mountain Cliff Granite Plinth Skirt (30.0 x 28.0 m, minY = -12.80 m)
  // Handles Gyeongju Namsan Chilbulam 14.08 m cliff drop cleanly with yOff = -3.4 m.
  addTerrainPlinthSkirt(b, {
    x0: -14.4, x1: 14.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 12.8,
    topHex: RUIN_PAL.turfShade,
    sideHex: RUIN_PAL.cliffDark,
    copingHex: RUIN_PAL.cliffLight,
    batter: 0.60,
    courses: 4,
    topSurface: true,
  });

  // 2) Grounded Entrance Flagstone Court & Elevated Granite Prayer Terrace (y = 0.86 m)
  addBox(b, -4.4, 4.4, 0.0, 0.045, 9.8, 12.8, RUIN_PAL.plazaGravel, BUCKET.MATTE);
  addBox(b, -8.8, 8.8, -0.04, 0.86, -4.9, 6.4, RUIN_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -7.8, 7.8, 0.82, 0.90, -4.2, 5.8, RUIN_PAL.plazaGravel, BUCKET.MATTE);
  // Central ascending granite prayer steps
  addFlushStairs(b, {
    x0: -2.6, x1: 2.6, z0: 6.4, z1: 10.0,
    yBot: 0.0, yTop: 0.86, steps: 4, dir: '+z',
  });
  // Low stone terrace parapet curbs flanking the top of stairs (inset 100 mm from terrace front edge -> 0 coplanar Z-fight)
  for (const [xa, xb] of [[-8.55, -3.05], [3.05, 8.55]]) {
    addBox(b, xa, xb, 0.82, 1.38, 5.75, 6.28, RUIN_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, xa - 0.05, xb + 0.05, 1.34, 1.50, 5.68, 6.35, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 3) Towering Sculpted Granite Cliff Massif (z <= -4.90, strictly behind bogak canopy roof!)
  // Rear cliff face starts at z = -4.90 so bogak canopy rear eave (z = -4.70) has 200 mm clean air gap
  // and ZERO rock intersects or protrudes through the canopy roof!
  addTaperedBox(b, -9.2, 9.2, -12.0, -4.90, -8.2, 8.2, -11.4, -5.05, -0.06, 9.40, RUIN_PAL.cliffMid, true, BUCKET.MATTE);
  addTaperedBox(b, -7.4, 7.4, -11.4, -5.15, -5.2, 5.2, -10.6, -5.55, 9.20, 11.75, RUIN_PAL.cliffLight, true, BUCKET.MATTE);
  addTaperedBox(b, -4.2, 4.2, -10.4, -5.90, -2.4, 2.4, -9.5, -6.50, 11.55, 12.60, RUIN_PAL.graniteMid, true, BUCKET.MATTE);

  // Flanking natural mountain cliff buttresses framing West and East sides of the prayer court
  addTaperedBox(b, -13.2, -8.4, -11.2, 1.2, -12.4, -8.8, -10.4, 0.2, -0.06, 6.80, RUIN_PAL.cliffDark, true, BUCKET.MATTE);
  addTaperedBox(b, -12.6, -8.6, 0.4, 5.2, -11.8, -9.0, 0.9, 4.4, -0.06, 3.85, RUIN_PAL.cliffMid, true, BUCKET.MATTE);
  addTaperedBox(b, 8.4, 13.2, -11.2, 1.2, 8.8, 12.4, -10.4, 0.2, -0.06, 6.50, RUIN_PAL.cliffDark, true, BUCKET.MATTE);
  addTaperedBox(b, 8.6, 12.6, 0.4, 5.2, 9.0, 11.8, 0.9, 4.4, -0.06, 3.65, RUIN_PAL.cliffMid, true, BUCKET.MATTE);

  // Carved granite niche backing slab & lotus altar ledge embedded cleanly into cliff front face
  addBox(b, -4.6, 4.6, 0.84, 6.10, -5.32, -4.74, RUIN_PAL.cliffDeep, BUCKET.MATTE);
  addBox(b, -4.2, 4.2, 0.84, 1.56, -5.22, -3.96, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // 4) Carved 3D Rock-Cut Buddha Triad Relief (Seosan / Chilbulam style)
  // Every element is a solid 3D volume embedded into cliff with staggered back planes (>= 35 mm apart) and >= 50 mm proud front steps (0 fl2, 0 Z-fighting)
  // Central Standing Buddha (x = 0)
  addBox(b, -1.22, 1.22, 1.72, 5.42, -5.14, -4.56, RUIN_PAL.reliefHalo, BUCKET.MATTE, { bottom: true }); // Mandorla halo proud 180 mm
  addBox(b, -0.82, 0.82, 1.52, 2.02, -5.06, -4.22, RUIN_PAL.graniteLight, BUCKET.MATTE, { bottom: true }); // Lotus base
  addBox(b, -0.68, 0.68, 1.98, 4.30, -4.98, -4.34, RUIN_PAL.reliefGold, BUCKET.MATTE, { bottom: true }); // Robed torso
  addBox(b, -0.46, 0.46, 3.16, 3.82, -4.42, -4.18, RUIN_PAL.reliefBright, BUCKET.MATTE, { bottom: true }); // Mudra hands & chest fold
  addBox(b, -0.38, 0.38, 4.26, 5.02, -4.88, -4.28, RUIN_PAL.reliefBright, BUCKET.MATTE, { bottom: true }); // Serene head
  addBox(b, -0.22, 0.22, 4.98, 5.26, -4.78, -4.34, RUIN_PAL.reliefGold, BUCKET.MATTE, { bottom: true }); // Ushnisha crown

  // Flanking Left & Right Standing Bodhisattvas (x = -2.45, +2.45)
  for (const bx of [-2.45, 2.45]) {
    addBox(b, bx - 0.82, bx + 0.82, 1.70, 4.58, -5.12, -4.60, RUIN_PAL.reliefHalo, BUCKET.MATTE, { bottom: true });
    addBox(b, bx - 0.56, bx + 0.56, 1.52, 1.92, -5.04, -4.30, RUIN_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
    addBox(b, bx - 0.46, bx + 0.46, 1.88, 3.76, -4.96, -4.38, RUIN_PAL.reliefGold, BUCKET.MATTE, { bottom: true });
    addBox(b, bx - 0.30, bx + 0.30, 3.72, 4.38, -4.86, -4.32, RUIN_PAL.reliefBright, BUCKET.MATTE, { bottom: true });
  }

  // 5) Open-Front Traditional Timber Protective Canopy (bogak) with Watertight Matbae Roof
  // Positioned cleanly in front of cliff massif (cz = -2.15, slopeHalf = 2.55 => z = -4.70..+0.40)
  const canopyRoof = addClosedMatbaeRoof(b, {
    cx: 0, cz: -2.15,
    ridgeHalf: 5.95, slopeHalf: 2.55,
    eaveH: 5.95, ridgeH: 7.70, topH: 8.10,
    eaveLift: 0.20, ridgeLift: 0.12,
    roofThick: 0.34, rSegs: 2, sSegs: 2,
    gableHex: RUIN_PAL.plasterWarm,
  });

  // 4 Front + 4 Rear crimson timber columns seated cleanly into canopyRoof meshBotY
  const colXs = [-5.0, -2.6, 2.6, 5.0];
  const frontColZ = -0.20;
  const rearColZ = -4.05;
  const colHalf = 0.16;
  let minFrontColTop = Infinity;
  let minRearColTop = Infinity;

  for (const px of colXs) {
    const fTop = computeSeatedColTop(canopyRoof, px, frontColZ, colHalf);
    minFrontColTop = Math.min(minFrontColTop, fTop);
    addBox(b, px - 0.24, px + 0.24, 0.84, 1.06, frontColZ - 0.24, frontColZ + 0.24, RUIN_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - colHalf, px + colHalf, 1.02, fTop, frontColZ - colHalf, frontColZ + colHalf, RUIN_PAL.crimson, BUCKET.MATTE);
  }
  for (const px of [-5.0, 5.0]) {
    const rTop = computeSeatedColTop(canopyRoof, px, rearColZ, colHalf);
    minRearColTop = Math.min(minRearColTop, rTop);
    addBox(b, px - 0.24, px + 0.24, 0.84, 1.06, rearColZ - 0.24, rearColZ + 0.24, RUIN_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - colHalf, px + colHalf, 1.02, rTop, rearColZ - colHalf, rearColZ + colHalf, RUIN_PAL.crimson, BUCKET.MATTE);
  }

  // Dancheong front & side tie beams (inset 35 mm inside column faces -> 0 Z-fighting)
  const frontRoofMin = minRoofTopOverRect(canopyRoof, -5.0, 5.0, frontColZ - 0.12, frontColZ + 0.12);
  const fBeamTop = Math.min(minFrontColTop - 0.06, frontRoofMin - 0.14);
  addBox(b, -5.0, 5.0, fBeamTop - 0.30, fBeamTop, frontColZ - 0.11, frontColZ + 0.11, RUIN_PAL.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.85, 4.85, fBeamTop - 0.44, fBeamTop - 0.28, frontColZ - 0.08, frontColZ + 0.08, RUIN_PAL.ochre, BUCKET.MATTE, { bottom: true });

  // Side tie beams bridging front columns to rear columns and anchoring into the cliff massif (offset 60 mm below front beam -> 0 Z-fighting)
  const sideBeamTop = Math.min(fBeamTop - 0.06, minRearColTop - 0.06);
  for (const px of [-5.0, 5.0]) {
    addBox(b, px - 0.11, px + 0.11, sideBeamTop - 0.30, sideBeamTop, -5.05, frontColZ, RUIN_PAL.walnut, BUCKET.MATTE, { bottom: true });
  }

  // Hanging warm sanctuary lanterns anchored to the front tie beam (0% downward block)
  const lTop = fBeamTop - 0.42;
  for (const lx of [-1.45, 1.45]) {
    addBox(b, lx - 0.04, lx + 0.04, lTop - 0.28, lTop + 0.08, frontColZ - 0.04, frontColZ + 0.04, RUIN_PAL.walnut, BUCKET.MATTE);
    addBox(b, lx - 0.22, lx + 0.22, lTop - 0.34, lTop - 0.24, frontColZ - 0.22, frontColZ + 0.22, RUIN_PAL.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, lx - 0.16, lx + 0.16, lTop - 0.72, lTop - 0.32, frontColZ - 0.16, frontColZ + 0.16, RUIN_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  }

  // 6) Stone Incense Burner (hyangno) & Flanking Altar Stone Lanterns
  addBox(b, -0.58, 0.58, 0.84, 1.16, 1.32, 2.48, RUIN_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0, cz: 1.90, y0: 1.12, y1: 1.72, r0: 0.36, r1: 0.48, sides: 6, hex: RUIN_PAL.graniteMid, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: 0, cz: 1.90, y0: 1.68, y1: 1.96, r0: 0.34, r1: 0.18, sides: 6, hex: RUIN_PAL.glowEmber, bucket: BUCKET.GLOW, capTop: true, capBot: false });

  addCleanStoneLantern(b, { x: -5.4, z: 3.6, y: 0.86, scale: 0.86 });
  addCleanStoneLantern(b, { x: 5.4, z: 3.6, y: 0.86, scale: 0.86 });

  // 7) Mountain Red Pines anchored into flanking crags and foreground corners
  addGroundedPine(b, { x: -10.8, z: -8.6, y: 6.45, scale: 0.86, leanX: 0.42, leanZ: 0.26, seed: 8611 });
  addGroundedPine(b, { x: 10.8, z: -8.4, y: 6.20, scale: 0.84, leanX: -0.40, leanZ: 0.24, seed: 8623 });
  addGroundedPine(b, { x: -10.4, z: 9.6, y: 0.0, scale: 0.96, leanX: 0.36, leanZ: -0.20, seed: 8639 });
  addGroundedPine(b, { x: 10.4, z: 9.6, y: 0.0, scale: 0.94, leanX: -0.34, leanZ: -0.22, seed: 8651 });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-stupa-stele-pavilion.glb (6 sites)
// Goryeo/Silla Monastic Octagonal Stupa (Seungtap) & Royal Tortoise Stele Pavilion (Bigak)
// Footprint: 36.0 x 32.0 m | Peak: 9.80 m | Skirt: minY = -8.80 m
// ============================================================================

function buildStupaStelePavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8701,
  });

  // 1) Closed Grounded Perimeter Terrain Skirt (36.0 x 32.0 m, minY = -8.80 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 8.8,
    topHex: RUIN_PAL.turfMid,
    sideHex: RUIN_PAL.graniteDark,
    copingHex: RUIN_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // 2) Grounded Foreground Flagstone Plaza & Upper Dressed Retaining Terrace (y = 1.18 m)
  addBox(b, -11.4, 11.4, 0.0, 0.045, 5.0, 14.2, RUIN_PAL.plazaGravel, BUCKET.MATTE);
  addBox(b, -14.2, 14.2, -0.04, 1.08, -12.6, 2.2, RUIN_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -14.26, 14.26, 1.04, 1.18, -12.66, 2.26, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Central grand granite stairway ascending onto sacred stupa/stele terrace (starts cleanly at coping edge z0 = 2.26)
  addFlushStairs(b, {
    x0: -2.8, x1: 2.8, z0: 2.26, z1: 5.20,
    yBot: 0.0, yTop: 1.18, steps: 5, dir: '+z',
  });

  // Low traditional rear stone boundary wall with solid overhanging giwa coping roof (solid -Y soffit!)
  addBox(b, -14.0, 14.0, 1.14, 2.48, -12.50, -11.90, RUIN_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -14.12, 14.12, 2.42, 2.74, -12.66, -11.74, RUIN_PAL.giwaDark, BUCKET.MATTE, { bottom: true });

  // 3) Left Monument: Carved Octagonal Granite Monastic Stupa (seungtap, x = -7.6, z = -4.2)
  addWatertightOctagonalStupa(b, { cx: -7.6, cz: -4.2, yBase: 1.18 });

  // 4) Right Monument: Open Four-Sided Royal Stele Pavilion (bigak, x = 6.8, z = -4.0, peak 9.80 m)
  const bx = 6.8;
  const bz = -4.0;
  const yStyl = 1.66;
  // Granite podium + front stone steps
  addBox(b, bx - 4.2, bx + 4.2, 1.14, yStyl, bz - 3.8, bz + 3.8, RUIN_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, bx - 3.9, bx + 3.9, yStyl - 0.02, yStyl + 0.06, bz - 3.5, bz + 3.5, RUIN_PAL.plazaGravel, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: bx - 1.5, x1: bx + 1.5, z0: bz + 3.8, z1: bz + 4.9,
    yBot: 1.14, yTop: yStyl, steps: 3, dir: '+z',
  });

  // Sweeping closed paljak roof over stele pavilion
  const bigakRoof = addClosedPaljakRoof(b, {
    cx: bx, cz: bz,
    eaveX: 5.15, eaveZ: 4.65, ridgeX: 3.35,
    eaveH: 5.60, ridgeH: 8.95, topH: 9.80,
    eaveLift: 0.34, ridgeLift: 0.18,
    roofThick: 0.42, xSegs: 2, zSegs: 2, gableSplit: 0.46,
    gableHex: RUIN_PAL.plasterWarm,
  });

  // 7 perimeter crimson columns on stone bases, seated strictly into bigakRoof meshBotY
  const bColXs = [bx - 3.0, bx, bx + 3.0];
  const bColZs = [bz - 2.8, bz, bz + 2.8];
  const colHalf = 0.16;
  let minColTop = Infinity;
  for (const px of bColXs) {
    for (const pz of bColZs) {
      if (px === bx && pz === bz) continue; // Interior center open for tortoise stele
      if (px === bx && pz === bz + 2.8) continue; // Front center open entrance
      const colTop = computeSeatedColTop(bigakRoof, px, pz, colHalf);
      minColTop = Math.min(minColTop, colTop);
      addBox(b, px - 0.24, px + 0.24, yStyl, yStyl + 0.18, pz - 0.24, pz + 0.24, RUIN_PAL.graniteDark, BUCKET.MATTE);
      addPillar(b, px - colHalf, px + colHalf, yStyl + 0.14, colTop, pz - colHalf, pz + colHalf, RUIN_PAL.crimson, BUCKET.MATTE);
    }
  }

  // Dancheong perimeter tie beams (changbang), inset 35 mm inside column faces -> 0 Z-fighting
  const beamRoofMin = Math.min(
    minRoofTopOverRect(bigakRoof, bx - 3.0, bx + 3.0, bz + 2.8 - 0.11, bz + 2.8 + 0.11),
    minRoofTopOverRect(bigakRoof, bx - 3.0, bx + 3.0, bz - 2.8 - 0.11, bz - 2.8 + 0.11)
  );
  const beamTop = Math.min(minColTop - 0.06, beamRoofMin - 0.14);
  for (const pz of [bz - 2.8, bz + 2.8]) {
    addBox(b, bx - 3.0, bx + 3.0, beamTop - 0.30, beamTop, pz - 0.11, pz + 0.11, RUIN_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, bx - 2.8, bx + 2.8, beamTop - 0.44, beamTop - 0.28, pz - 0.08, pz + 0.08, RUIN_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }
  for (const px of [bx - 3.0, bx + 3.0]) {
    addBox(b, px - 0.11, px + 0.11, beamTop - 0.36, beamTop - 0.06, bz - 2.8, bz + 2.8, RUIN_PAL.celadon, BUCKET.MATTE, { bottom: true });
  }

  // Low wooden balustrade on W/E/N sides (inset 45 mm inside column outer faces)
  addBox(b, bx - 2.88, bx + 2.88, yStyl + 0.72, yStyl + 0.88, bz - 2.88, bz - 2.72, RUIN_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  for (const px of [bx - 3.0, bx + 3.0]) {
    addBox(b, px - 0.08, px + 0.08, yStyl + 0.72, yStyl + 0.88, bz - 2.68, bz + 2.68, RUIN_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }

  // Hanging warm pavilion interior lanterns anchored to front tie beam (0% downward block)
  const lTop = beamTop - 0.42;
  for (const lx of [bx - 1.55, bx + 1.55]) {
    addBox(b, lx - 0.04, lx + 0.04, lTop - 0.28, lTop + 0.08, bz + 2.76, bz + 2.84, RUIN_PAL.walnut, BUCKET.MATTE);
    addBox(b, lx - 0.22, lx + 0.22, lTop - 0.34, lTop - 0.24, bz + 2.58, bz + 3.02, RUIN_PAL.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, lx - 0.16, lx + 0.16, lTop - 0.72, lTop - 0.32, bz + 2.64, bz + 2.96, RUIN_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  }

  // 5) Sculpted Royal Tortoise Stele (gwibu + bisin + isu) centered inside bigak
  // Tortoise base (gwibu): stepped granite carapace + projecting head + 4 solid corner feet
  addTaperedBox(b, bx - 1.28, bx + 1.28, bz - 1.48, bz + 1.48, bx - 0.98, bx + 0.98, bz - 1.18, bz + 1.18, yStyl + 0.02, yStyl + 0.78, RUIN_PAL.graniteMid, true, BUCKET.MATTE);
  addBox(b, bx - 0.40, bx + 0.40, yStyl + 0.16, yStyl + 0.88, bz + 1.30, bz + 2.08, RUIN_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(b, bx + sx * 1.10 - 0.24, bx + sx * 1.10 + 0.24, yStyl, yStyl + 0.42, bz + sz * 1.15 - 0.26, bz + sz * 1.15 + 0.26, RUIN_PAL.graniteDark, BUCKET.MATTE);
    }
  }
  // Tall dark-slate stele body (bisin) embedded 60 mm into carapace
  addBox(b, bx - 0.78, bx + 0.78, yStyl + 0.72, yStyl + 2.88, bz - 0.24, bz + 0.24, RUIN_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  // Carved front inscription tablet relief embedded 40 mm into slab, proud 60 mm (0 fl2, 0 Z-fighting)
  addBox(b, bx - 0.60, bx + 0.60, yStyl + 0.94, yStyl + 2.66, bz + 0.20, bz + 0.30, RUIN_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Carved dragon-cloud capstone (isu) firmly seated on stele body
  addBox(b, bx - 1.04, bx + 1.04, yStyl + 2.82, yStyl + 3.58, bz - 0.48, bz + 0.48, RUIN_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  addTaperedBox(b, bx - 0.94, bx + 0.94, bz - 0.42, bz + 0.42, bx - 0.56, bx + 0.56, bz - 0.26, bz + 0.26, yStyl + 3.54, yStyl + 3.92, RUIN_PAL.graniteBright, true, BUCKET.MATTE);

  // 6) Twin Carved Stone Lanterns flanking foreground approach
  addCleanStoneLantern(b, { x: -4.6, z: 6.4, y: 0.0, scale: 0.96 });
  addCleanStoneLantern(b, { x: 4.6, z: 6.4, y: 0.0, scale: 0.96 });

  // 7) Autumn Ginkgo & Korean Red Pine Specimen Trees (4 trees)
  addGroundedGinkgo(b, { x: -13.4, z: 8.6, y: 0.0, scale: 1.02, seed: 8711 });
  addGroundedGinkgo(b, { x: 13.4, z: 8.6, y: 0.0, scale: 0.98, seed: 8723 });
  addGroundedPine(b, { x: -13.6, z: -8.6, y: 1.18, scale: 0.88, leanX: 0.38, leanZ: 0.22, seed: 8737 });
  addGroundedPine(b, { x: 13.6, z: -9.8, y: 1.18, scale: 0.86, leanX: -0.38, leanZ: 0.22, seed: 8749 });

  return b;
}

// ============================================================================
// Archetype Registry & 18 Verified Regional Korean Temple-Ruin Heritage Sites
// ============================================================================

const ARCHETYPES = {
  'ruin-twin-pagoda': {
    id: 'shared-kr-ruin-twin-pagoda',
    prefix: 'shared_kr_ruin_twin_pagoda',
    name: 'Reusable Korean Temple-Site Twin Stone Pagodas Archetype',
    origin: [129.477007, 35.748140],
    notes: 'Procedural CC-BY-SA-4.0 reusable Silla/Goryeo temple-site archaeological park with excavated hall podium, exposed foundation stones, twin three-story granite pagodas with bronze finials, stone lantern, flagpole supports, and deep 8.8 m skirt. Strictly 2 draw calls (panel + glow), 0 textures.',
    exR: 25,
    tcR: 28,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.25,
    treePrefix: '사지',
    build: buildRuinTwinPagoda,
    makeBaseColl: peakH => [
      [-11.6, -6.4, 2.9, 8.1, peakH],
      [6.4, 11.6, 2.9, 8.1, peakH],
      [-10.6, 10.6, -13.4, -4.6, 2.4],
      [-1.1, 1.1, -0.2, 2.0, 3.6],
      [-6.8, -4.4, 13.0, 14.6, 3.9],
      [4.4, 6.8, 13.0, 14.6, 3.9],
    ],
  },
  'cliff-buddha-shrine': {
    id: 'shared-kr-cliff-buddha-shrine',
    prefix: 'shared_kr_cliff_buddha_shrine',
    name: 'Reusable Korean Rock-Carved Cliff Buddha Shrine Archetype',
    origin: [126.605230, 36.773806],
    notes: 'Procedural CC-BY-SA-4.0 reusable rock-cut cliff Buddha triad shrine (maae-bul) with sculpted faceted granite cliff, recessed relief niche, open-front cantilevered timber protective canopy (bogak), prayer terrace, incense burner, stone lanterns, and extra-deep 12.8 m crag skirt. Strictly 2 draw calls (panel + glow), 0 textures.',
    exR: 23,
    tcR: 26,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '마애불',
    build: buildCliffBuddhaShrine,
    makeBaseColl: peakH => [
      [-9.2, 9.2, -11.8, -4.1, peakH],
      [-13.2, -8.4, -11.2, 5.2, 6.9],
      [8.4, 13.2, -11.2, 5.2, 6.6],
      [-6.1, -4.6, -0.6, 4.4, 7.6],
      [4.6, 6.1, -0.6, 4.4, 7.6],
    ],
  },
  'stupa-stele-pavilion': {
    id: 'shared-kr-stupa-stele-pavilion',
    prefix: 'shared_kr_stupa_stele_pavilion',
    name: 'Reusable Korean Monastic Stupa and Royal Stele Pavilion Archetype',
    origin: [127.764709, 37.209620],
    notes: 'Procedural CC-BY-SA-4.0 reusable Goryeo/Silla monastic stupa (seungtap) and royal tortoise stele pavilion (bigak) ruin park with multi-tiered retaining terrace, octagonal granite stupa, paljak stele pavilion, tortoise-base stele, stone lanterns, autumn ginkgo trees, and deep 8.8 m skirt. Strictly 2 draw calls (panel + glow), 0 textures.',
    exR: 24,
    tcR: 27,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '승탑지',
    build: buildStupaStelePavilion,
    makeBaseColl: peakH => [
      [2.6, 11.0, -7.8, -0.2, peakH],
      [-10.0, -5.2, -6.6, -1.8, 7.5],
      [-14.1, 14.1, -12.7, -11.7, 2.8],
      [-5.3, -3.9, 5.7, 7.1, 2.8],
      [3.9, 5.3, 5.7, 7.1, 2.8],
    ],
  },
};

const RUIN_SITES = [
  {
    id: 'ruin-gyeongju-gameunsaji',
    variant: 'ruin-twin-pagoda',
    name: '경주 감은사지 동서 삼층석탑',
    enName: 'Gyeongju Gameunsa Site Twin Three-Story Pagodas',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.748140,
    lon: 129.477007,
    ry: 0.08,
    scale: 1.06,
    yOff: -1.5,
  },
  {
    id: 'ruin-seosan-yonghyeonri-buddha',
    variant: 'cliff-buddha-shrine',
    name: '서산 용현리 마애여래삼존상',
    enName: 'Seosan Yonghyeonri Rock-Carved Buddha Triad',
    gu: '충남 서산시',
    enGu: 'Seosan, Chungnam',
    lat: 36.773806,
    lon: 126.605230,
    ry: 0.42,
    scale: 1.02,
    yOff: -1.8,
  },
  {
    id: 'ruin-taean-dongmunri-buddha',
    variant: 'cliff-buddha-shrine',
    name: '태안 동문리 마애삼존불',
    enName: 'Taean Dongmunri Rock-Carved Buddha Triad',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.767061,
    lon: 126.298986,
    ry: -0.30,
    scale: 0.98,
    yOff: -1.6,
  },
  {
    id: 'ruin-andong-icheondong-buddha',
    variant: 'cliff-buddha-shrine',
    name: '안동 이천동 마애여래입상',
    enName: 'Andong Icheondong Rock-Carved Standing Buddha',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.606555,
    lon: 128.705249,
    ry: 0.25,
    scale: 1.04,
    yOff: -2.0,
  },
  {
    id: 'ruin-wonju-beopcheonsaji',
    variant: 'stupa-stele-pavilion',
    name: '원주 법천사지 지광국사탑비',
    enName: 'Wonju Beopcheonsa Site Jigwang National Preceptor Stele',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.209620,
    lon: 127.764709,
    ry: -0.18,
    scale: 1.02,
    yOff: -1.8,
  },
  {
    id: 'ruin-wonju-geodonsaji',
    variant: 'stupa-stele-pavilion',
    name: '원주 거돈사지 원공국사탑비',
    enName: 'Wonju Geodonsa Site Wongong National Preceptor Stele',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.193435,
    lon: 127.793276,
    ry: 0.22,
    scale: 1.00,
    yOff: -1.5,
  },
  {
    id: 'ruin-yeoju-godalsaji',
    variant: 'stupa-stele-pavilion',
    name: '여주 고달사지 승탑',
    enName: 'Yeoju Godalsa Site Monastic Stupa',
    gu: '경기 여주시',
    enGu: 'Yeoju, Gyeonggi',
    lat: 37.393907,
    lon: 127.652161,
    ry: -0.35,
    scale: 1.04,
    yOff: -1.8,
  },
  {
    id: 'ruin-hapcheon-yeongamsaji',
    variant: 'stupa-stele-pavilion',
    name: '합천 영암사지 쌍사자석등',
    enName: 'Hapcheon Yeongamsa Site Twin Lion Stone Lantern',
    gu: '경남 합천군',
    enGu: 'Hapcheon, Gyeongnam',
    lat: 35.474308,
    lon: 128.002736,
    ry: 0.14,
    scale: 1.00,
    yOff: -1.8,
  },
  {
    id: 'ruin-yangyang-jinjeonsaji',
    variant: 'ruin-twin-pagoda',
    name: '양양 진전사지 삼층석탑',
    enName: 'Yangyang Jinjeonsa Site Three-Story Stone Pagoda',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.121110,
    lon: 128.549707,
    ry: -0.22,
    scale: 0.96,
    yOff: -1.8,
  },
  {
    id: 'ruin-buyeo-wangheungsaji',
    variant: 'stupa-stele-pavilion',
    name: '부여 왕흥사지 유적',
    enName: 'Buyeo Wangheungsa Temple Site',
    gu: '충남 부여군',
    enGu: 'Buyeo, Chungnam',
    lat: 36.296022,
    lon: 126.906268,
    ry: 0.30,
    scale: 0.98,
    yOff: -1.4,
  },
  {
    id: 'ruin-chungju-cheongnyongsaji',
    variant: 'stupa-stele-pavilion',
    name: '충주 청룡사지 보각국사탑',
    enName: 'Chungju Cheongnyongsa Site Bogak National Preceptor Stupa',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 37.130876,
    lon: 127.838116,
    ry: -0.28,
    scale: 1.00,
    yOff: -1.6,
  },
  {
    id: 'ruin-gyeongju-sacheonwangsaji',
    variant: 'ruin-twin-pagoda',
    name: '경주 사천왕사지 유적',
    enName: 'Gyeongju Sacheonwangsa Temple Site',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.819446,
    lon: 129.242755,
    ry: 0.0,
    scale: 1.02,
    yOff: -1.4,
  },
  {
    id: 'ruin-gyeongju-chilbulam',
    variant: 'cliff-buddha-shrine',
    name: '경주 남산 칠불암 마애불상군',
    enName: 'Gyeongju Namsan Chilbulam Rock-Carved Buddhas',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.771456,
    lon: 129.235351,
    ry: -0.15,
    scale: 1.00,
    yOff: -3.5,
  },
  {
    id: 'ruin-yeongcheon-geojoam',
    variant: 'cliff-buddha-shrine',
    name: '영천 거조암 영산전',
    enName: 'Yeongcheon Geojoam Yeongsanjeon Hall',
    gu: '경북 영천시',
    enGu: 'Yeongcheon, Gyeongbuk',
    lat: 36.020096,
    lon: 128.764592,
    ry: 0.18,
    scale: 1.00,
    yOff: -2.0,
  },
  {
    id: 'ruin-gyeongju-gulbulsaji',
    variant: 'cliff-buddha-shrine',
    name: '경주 굴불사지 석조사면불상',
    enName: 'Gyeongju Gulbulsa Site Four-Sided Stone Buddha',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.857778,
    lon: 129.230076,
    ry: -0.45,
    scale: 0.96,
    yOff: -1.6,
  },
  {
    id: 'ruin-andong-beopheungsaji-pagoda',
    variant: 'ruin-twin-pagoda',
    name: '안동 법흥사지 칠층전탑',
    enName: 'Andong Beopheungsa Site Seven-Story Brick Pagoda',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.565975,
    lon: 128.746392,
    ry: 0.12,
    scale: 1.04,
    yOff: -1.6,
  },
  {
    id: 'ruin-gyeongju-janghangri-saji',
    variant: 'ruin-twin-pagoda',
    name: '경주 장항리 사지 서 오층석탑',
    enName: 'Gyeongju Janghangri Temple Site West Five-Story Pagoda',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.774956,
    lon: 129.372924,
    ry: -0.32,
    scale: 0.98,
    yOff: -1.8,
  },
  {
    id: 'ruin-uiseong-bingsansaji',
    variant: 'ruin-twin-pagoda',
    name: '의성 빙산사지 오층석탑',
    enName: 'Uiseong Bingsansa Site Five-Story Stone Pagoda',
    gu: '경북 의성군',
    enGu: 'Uiseong, Gyeongbuk',
    lat: 36.230803,
    lon: 128.755647,
    ry: 0.24,
    scale: 0.96,
    yOff: -2.0,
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
  const ownIds = new Set(RUIN_SITES.map(s => s.id));
  const ownNames = new Set(RUIN_SITES.map(s => s.name));
  const externalHeroes = allHeroes.filter(h => !ownIds.has(h.id));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

  // 1) Build all 3 shared temple-ruin/pagoda GLB archetypes and write CC-BY-SA-4.0 manifests.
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

  // 2) Verify clearance >= 250 m, temple-bell invariant, and Seoul/bakedChunk exclusion on all 18 sites.
  const resolvedSites = [];
  for (const s of RUIN_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" triggers templeName()`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, bakedChunks, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample live Terrarium DEM at center + 4 rotated footprint corners for ALL 18 sites.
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
      category: 'temple-ruins-stone-pagodas',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/temple-ruins-stone-pagodas.json');
  const catalogDoc = {
    catalog: 'reusable-kr-temple-ruins-stone-pagodas',
    batch: 'reusable-kr-temple-ruins-stone-pagodas',
    testFile: 'tests/reusable-kr-temple-ruins-stone-pagodas.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-temple-ruins-stone-pagodas] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-temple-ruins-stone-pagodas] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/temple-ruins-stone-pagodas.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
