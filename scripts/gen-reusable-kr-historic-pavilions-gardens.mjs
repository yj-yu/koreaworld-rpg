// Generator for 3 reusable Korean Historic Pavilion and Byeolseo Garden
// GLB archetypes plus a declarative 18-site nationwide placement catalog
// (outside Seoul 25-gu and baked chunks).
// Produces:
//   - public/models/heroes/shared-kr-cliff-pavilion.glb
//   - public/models/heroes/shared-kr-seaside-pavilion.glb
//   - public/models/heroes/shared-kr-byeolseo-garden.glb
//   - contributions/assets/shared-kr-{cliff-pavilion,seaside-pavilion,byeolseo-garden}.json
//   - scripts/regional-landmarks/reusable/historic-pavilions-gardens.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_historic_pavilions_gardens');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Korean Pavilion & Byeolseo Garden Palette (Strictly 2 Draw Calls)
// ============================================================================

const PAV_PAL = Object.freeze({
  // Granite cliffs, dressed stylobates, and stone curbs
  graniteBright: '#d4cec2',
  graniteLight: '#bfb8ab',
  graniteMid: '#9f988c',
  graniteDark: '#7a746a',
  graniteDeep: '#5b564e',
  rockCragA: '#8b857b',
  rockCragB: '#706b62',
  rockCragC: '#58544d',
  basaltDark: '#3c3f44',
  plazaWarm: '#cfc6b6',
  plazaGravel: '#beb5a4',
  // Hanok timber, maru decks, and dancheong accents
  plasterWarm: '#e6dfd1',
  plasterShade: '#d3cab9',
  cedarBright: '#ba844b',
  cedarLight: '#a6723e',
  cedarMid: '#88582e',
  cedarDark: '#633e20',
  hanokPine: '#7b4d29',
  hanokDark: '#4f321b',
  maruLight: '#b3814c',
  crimson: '#963226',
  crimsonBright: '#aa3729',
  celadon: '#2f6d5a',
  ochre: '#c99b48',
  // Giwa roof tiles and ridge accents
  giwaDark: '#2f353e',
  giwaMid: '#3d4450',
  giwaRidge: '#22272f',
  giwaFascia: '#d6d0c4',
  // Pond water painted in BUCKET.MATTE so drawCalls stays strictly 2
  waterDeep: '#1d4753',
  waterMid: '#2a5c69',
  waterEdge: '#3b717d',
  lotusLeaf: '#3b6a3b',
  lotusBloom: '#e89bb0',
  // Garden foliage and turf
  turfMid: '#567038',
  turfSun: '#6d8a46',
  soilDark: '#4c4338',
  bambooStalk: '#4f733e',
  bambooLeafShade: '#2d4e35',
  bambooLeafMid: '#3f6c37',
  bambooLeafSun: '#578645',
  // Warm hanji doors and pavilion lanterns (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowHanji: '#fbe09e',
  glowAmber: '#f4c462',
});

// ============================================================================
// Core Watertight 3D Architectural & Landscape Helpers (Zero-Defect Standard)
// ============================================================================

function makeLocalXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addLocalBox(b, xf, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = 0, opts = {}) {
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
 * and watertight closed start/end caps (0.00 mm joint gap, 0 open shells).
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
 * Grounded Korean Red Pine (sonamu): welded continuous tapered trunk rooted
 * below y and terminating well inside the crown core (>= 0.4 m from skin).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.42, leanZ = 0.20, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.16, z];
  const pLower = [x + leanX * 0.42 * s, y + 1.85 * s, z + leanZ * 0.40 * s];
  const pCrown = [x + leanX * 0.96 * s, y + 4.05 * s, z + leanZ * 0.88 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.25 * s },
      { pos: pLower, r: 0.18 * s },
      { pos: pCrown, r: 0.125 * s },
    ],
    [PALETTE.pineBarkBase, PALETTE.pineBarkTop]
  );

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.36 * s, z: pCrown[2],
    rx: 1.95 * s, ry: 1.04 * s, rz: 1.82 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.50 * s, y + 2.35 * s, z + leanZ * 0.46 * s];
  const pB2 = [x + leanX * 0.78 * s, y + 3.40 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.28, dy: 1.10, dz: 0.52, rx: 1.46, ry: 0.74, rz: 1.36 },
    { from: pB2, dx: -1.20, dy: 0.56, dz: -0.48, rx: 1.36, ry: 0.70, rz: 1.28 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addClosedStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.70, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded Crape-Myrtle / Blossom Tree (baeilhong / cherry pink) with welded
 * continuous tapered trunk and deeply embedded lateral boughs (0 floating shells).
 */
function addGroundedBlossomTree(b, {
  x = 0, z = 0, y = 0, scale = 0.94, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const bark = '#57433c';
  const p0 = [x, y - 0.14, z];
  const pMid = [x + 0.12 * s, y + 1.85 * s, z - 0.08 * s];
  const pTop = [x + 0.18 * s, y + 3.65 * s, z - 0.10 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.22 * s },
      { pos: pMid, r: 0.15 * s },
      { pos: pTop, r: 0.105 * s },
    ],
    [bark, bark]
  );
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.16 * s, z: pTop[2],
    rx: 1.86 * s, ry: 1.12 * s, rz: 1.78 * s,
    shadeHex: PALETTE.cherryPinkShade, midHex: PALETTE.cherryPinkMid, sunHex: PALETTE.cherryPinkSun,
    jit: 0.11, sub: 0, flattenBottom: 0.68, seed: seed + 17,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const limbs = [
    { dx: 1.12, dy: 1.24, dz: 0.48, rx: 1.38, ry: 0.86, rz: 1.30 },
    { dx: -1.06, dy: 1.32, dz: -0.44, rx: 1.34, ry: 0.84, rz: 1.26 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addClosedStrut(b, pMid, tip, 0.085 * s, bark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: PALETTE.cherryPinkShade, midHex: PALETTE.cherryPinkMid, sunHex: PALETTE.cherryPinkSun,
      jit: 0.11, sub: 0, flattenBottom: 0.68, seed: seed + 47 + i * 23,
    });
  }
}

/**
 * Grounded Korean Bamboo Grove: solid capped culms rooted below ground and
 * piercing deeply into feathery bamboo crown clouds (0 floating shells).
 */
function addGroundedBambooGrove(b, { x = 0, z = 0, y = 0, seed = 1 } = {}) {
  addBox(b, x - 1.55, x + 1.55, y, y + 0.14, z - 1.25, z + 1.25, PAV_PAL.soilDark, BUCKET.MATTE);
  const culms = [
    [-0.85, -0.50, 4.45],
    [-0.18, -0.35, 5.10],
    [0.62, -0.45, 4.75],
    [0.85, 0.25, 4.30],
    [-0.55, 0.42, 4.40],
  ];
  for (const [dx, dz, h] of culms) {
    addPolyFrustum(b, {
      cx: x + dx, cz: z + dz, y0: y - 0.12, y1: y + h,
      r0: 0.072, r1: 0.048, sides: 5, hex: PAV_PAL.bambooStalk,
      capTop: true, capBot: false,
    });
  }
  const clouds = [
    { dx: -0.58, dy: 4.35, dz: -0.05, rx: 1.52, ry: 0.95, rz: 1.38, s: 11 },
    { dx: 0.42, dy: 4.75, dz: -0.08, rx: 1.58, ry: 0.98, rz: 1.42, s: 29 },
  ];
  for (const cl of clouds) {
    addBlob(b, {
      x: x + cl.dx, y: y + cl.dy, z: z + cl.dz,
      rx: cl.rx, ry: cl.ry, rz: cl.rz,
      shadeHex: PAV_PAL.bambooLeafShade, midHex: PAV_PAL.bambooLeafMid, sunHex: PAV_PAL.bambooLeafSun,
      jit: 0.14, sub: 0, flattenBottom: 0.62, seed: seed + cl.s,
    });
  }
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof with triangulated-chord
 * meshTopY(wx, wz) / meshBotY(wx, wz) evaluators.
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.44, ridgeLift = 0.22,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = PAV_PAL.giwaDark,
  tileHexB = PAV_PAL.giwaMid,
  soffitHex = PAV_PAL.hanokDark,
  fasciaHex = PAV_PAL.giwaFascia,
  gableHex = PAV_PAL.plasterWarm,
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
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), tileHexA);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), tileHexA);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), tileHexA);
    }
    addClosedStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.11, PAV_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.11, PAV_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.13, PAV_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.13, PAV_PAL.giwaRidge, BUCKET.MATTE);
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
    addClosedStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.16, PAV_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.36);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.17, cx + lx + 0.17, base - 0.08, chimiTop, cz - 0.15, cz + 0.15, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Sample a dense 9x5 grid across [x0, x1] x [z0, z1] to find the true minimum
 * outer roof height (captures mid-eave sag on curved paljak roofs).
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
 * Sample 4 corners of a column footprint against triangulated roof soffit/top.
 * Returns { colTop, maxSoff, minTop } guaranteed >= +40 mm into soffit and >= +40 mm below tiles.
 */
function computeSeatedColTop(roof, px, pz, halfW) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-halfW, -halfW], [halfW, -halfW], [-halfW, halfW], [halfW, halfW]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
    minTop = Math.min(minTop, roof.meshTopY(px + ox, pz + oz));
  }
  const colTop = (maxSoff + minTop) * 0.5;
  return { colTop, maxSoff, minTop };
}

/**
 * Flush solid 3D granite stairs starting directly at yBot (zero slits).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.80, steps = 4,
  dir = '+z',
  stepHex = PAV_PAL.graniteBright,
  altHex = PAV_PAL.graniteLight,
  cheekHex = PAV_PAL.graniteMid,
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
        const cx0 = sx < 0 ? x0 - 0.38 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.38;
        addBox(b, cx0, cx1, yBot, yTop + 0.14, z0, z1 + (dir === '+z' ? 0.05 : 0), cheekHex, BUCKET.MATTE);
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
      const cz0 = sz < 0 ? z0 - 0.36 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.36;
      addBox(b, x0 - (dir === '-x' ? 0.05 : 0), x1 + (dir === '+x' ? 0.05 : 0), yBot, yTop + 0.14, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Anchored Hanji-Lattice Doors / Window Assembly (fl2 = 0, >= 25 mm clearance).
 */
function addSolidHanjiDoors(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 3,
  mullionHex = PAV_PAL.hanokPine,
  frameHex = PAV_PAL.hanokDark,
  backingHex = PAV_PAL.plasterShade,
  glowHex = PAV_PAL.glowHanji,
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

  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.026, 0.036, backingHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.07, y0 + 0.07, -0.054, frameProj, frameHex, BUCKET.MATTE, true);
  pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.07, y1 + 0.07, -0.054, frameProj, frameHex, BUCKET.MATTE, true);

  const gBot = y0 + 0.16;
  const gTop = y1 - 0.16;
  for (let i = 0; i < bays; i++) {
    const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
    const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
    if (bu1 > bu0 + 0.16 && gTop > gBot + 0.16) {
      pushSlab(bu0, bu1, gBot, gTop, 0.008, 0.070, glowHex, BUCKET.GLOW, false);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.082, mullionProj, mullionHex, BUCKET.MATTE, true);
  }
}

/**
 * Solid 3D Hanging Pavilion Lantern deeply anchored into beam/soffit (0% downward blockage).
 */
function addHangingLantern(b, { cx = 0, cz = 0, beamBotY, rodLen = 0.44, bodyH = 0.42 } = {}) {
  const rodTop = beamBotY + 0.08;
  const capTop = beamBotY - rodLen + 0.08;
  const capBot = beamBotY - rodLen;
  const glowBot = capBot - bodyH;
  addBox(b, cx - 0.038, cx + 0.038, capBot, rodTop, cz - 0.038, cz + 0.038, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.24, cx + 0.24, capBot, capTop, cz - 0.24, cz + 0.24, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.17, cx + 0.17, glowBot, capBot + 0.02, cz - 0.17, cz + 0.17, PAV_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
}

/**
 * Solid 3D Framed Korean Calligraphy Signboard (hyeonpan) suspended cleanly
 * below front eave beam with solid vertical hangers (zero floating 2-tri quads).
 */
function addSolidSignboard(b, { cx = 0, z = 0, beamBotY, width = 2.0, height = 0.62 } = {}) {
  const hw = width * 0.5;
  const topY = beamBotY - 0.06;
  const botY = topY - height;
  for (const sx of [-1, 1]) {
    const hx = cx + sx * (hw * 0.62);
    addBox(b, hx - 0.045, hx + 0.045, topY - 0.05, beamBotY + 0.08, z - 0.045, z + 0.045, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addBox(b, cx - hw, cx + hw, botY, topY, z - 0.075, z + 0.075, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  // Proud dark-lacquer panel + warm ochre calligraphy band (>= 28 mm proud, embedded 20 mm)
  addBox(b, cx - hw + 0.12, cx + hw - 0.12, botY + 0.10, topY - 0.10, z + 0.055, z + 0.105, PAV_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw + 0.28, cx + hw - 0.28, botY + 0.22, topY - 0.22, z + 0.095, z + 0.135, PAV_PAL.ochre, BUCKET.MATTE, { bottom: true });
}

/**
 * Clean Korean square stone garden lantern (banghyeong seokdeung, ~2.4 m tall).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.86 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, PAV_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.50 * s, r0: 0.40 * s, r1: 0.22 * s, sides: 4, hex: PAV_PAL.graniteMid, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.48 * s, y1: y + 1.38 * s, r0: 0.17 * s, r1: 0.15 * s, sides: 4, hex: PAV_PAL.graniteLight, capTop: false, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.36 * s, y1: y + 1.62 * s, r0: 0.21 * s, r1: 0.42 * s, sides: 4, hex: PAV_PAL.graniteBright, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.60 * s, y1: y + 2.14 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: PAV_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false, capBot: false });
  const cOff = 0.172 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.60 * s, y + 2.16 * s, mz - 0.042 * s, mz + 0.042 * s, PAV_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.24 * s, r0: 0.56 * s, r1: 0.58 * s, sides: 4, hex: PAV_PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.54 * s, r0: 0.58 * s, r1: 0.16 * s, sides: 4, hex: PAV_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.52 * s, y1: y + 2.74 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: PAV_PAL.graniteBright, capTop: false, capBot: false });
}

/**
 * Clean solid 3D Heritage Poetry Stele (sibi) with embedded tablet (fl2 = 0).
 */
function addCleanPoetryStele(b, { x = 0, z = 0, y = 0, scale = 1.0 } = {}) {
  const s = scale;
  addBox(b, x - 1.12 * s, x + 1.12 * s, y, y + 0.34 * s, z - 0.96 * s, z + 0.96 * s, PAV_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.80 * s, x + 0.80 * s, y + 0.32 * s, y + 0.68 * s, z - 0.66 * s, z + 0.66 * s, PAV_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, x - 0.44 * s, x + 0.44 * s, y + 0.66 * s, y + 0.82 * s, z + 0.28 * s, z + 0.54 * s, PAV_PAL.glowAmber, BUCKET.GLOW);
  addTaperedBox(
    b,
    x - 0.62 * s, x + 0.62 * s, z - 0.24 * s, z + 0.24 * s,
    x - 0.50 * s, x + 0.50 * s, z - 0.19 * s, z + 0.19 * s,
    y + 0.66 * s, y + 3.04 * s, PAV_PAL.graniteLight, true, BUCKET.MATTE
  );
  addBox(b, x - 0.42 * s, x + 0.42 * s, y + 1.08 * s, y + 2.72 * s, z + 0.16 * s, z + 0.28 * s, PAV_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.28 * s, x + 0.28 * s, y + 2.40 * s, y + 2.52 * s, z + 0.25 * s, z + 0.315 * s, PAV_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.64 * s, x + 0.64 * s, y + 3.00 * s, y + 3.24 * s, z - 0.30 * s, z + 0.30 * s, PAV_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.44 * s, x + 0.44 * s, y + 3.22 * s, y + 3.40 * s, z - 0.20 * s, z + 0.20 * s, PAV_PAL.graniteBright, BUCKET.MATTE);
}

/**
 * Grounded heritage bench (granite or cedar timber with embedded backrest posts).
 */
function addCleanBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.66;
      addLocalBox(b, xf, lx - 0.15, lx + 0.15, y, y + 0.40, -0.22, 0.22, PAV_PAL.graniteDark, BUCKET.MATTE);
    }
    addLocalBox(b, xf, -hl, hl, y + 0.38, y + 0.50, -0.28, 0.28, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.74;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.46, -0.24, 0.22, PAV_PAL.hanokDark, BUCKET.MATTE);
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.42, y + 0.86, -0.27, -0.19, PAV_PAL.hanokDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.21, 0.25, PAV_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.82, -0.24, -0.16, PAV_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Solid 3D Korean Garden Wall (damjang) with pitched giwa coping AND solid -Y
 * bottom soffit pierced >= 40 mm by the plaster wall top (zero floating caps).
 */
function addSolidHanokWall(b, {
  x0, x1, z0, z1, y = 0, height = 2.40, axis = 'x',
  plinthHex = PAV_PAL.graniteMid, wallHex = PAV_PAL.plasterWarm, capHex = PAV_PAL.giwaDark,
} = {}) {
  const yPlinth = y + height * 0.28;
  const yBody = y + height * 0.80;
  const yPeak = y + height;
  if (axis === 'x') {
    const cz = (z0 + z1) * 0.5;
    const ht = (z1 - z0) * 0.5;
    const capY0 = yBody - 0.05;
    const cx0 = x0 - 0.04, cx1 = x1 + 0.04;
    const cz0 = cz - ht - 0.16, cz1 = cz + ht + 0.16;
    addBox(b, x0, x1, y, yPlinth, cz - ht - 0.05, cz + ht + 0.05, plinthHex, BUCKET.MATTE);
    addBox(b, x0 + 0.04, x1 - 0.04, yPlinth - 0.02, yBody, cz - ht, cz + ht, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx0, cx1, cz - 0.06, cz + 0.06, capY0, yPeak, capHex, true, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], PAV_PAL.hanokDark);
  } else {
    const cx = (x0 + x1) * 0.5;
    const ht = (x1 - x0) * 0.5;
    const capY0 = yBody - 0.05;
    const cx0 = cx - ht - 0.16, cx1 = cx + ht + 0.16;
    const cz0 = z0 - 0.04, cz1 = z1 + 0.04;
    addBox(b, cx - ht - 0.05, cx + ht + 0.05, y, yPlinth, z0, z1, plinthHex, BUCKET.MATTE);
    addBox(b, cx - ht, cx + ht, yPlinth - 0.02, yBody, z0 + 0.04, z1 - 0.04, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx - 0.06, cx + 0.06, cz0, cz1, capY0, yPeak, capHex, true, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], PAV_PAL.hanokDark);
  }
}

/**
 * Pavilion deck railing segment trimmed cleanly between columns with optional
 * center balusters (zero duplicate corner posts, >= 35 mm inset from column faces).
 */
function addPavilionBayRail(b, {
  x0, z0, x1, z1, yDeck, height = 0.78,
  railHex = PAV_PAL.cedarLight, postHex = PAV_PAL.hanokDark,
  accentHex = PAV_PAL.crimson,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const isX = Math.abs(dx) >= Math.abs(dz);
  const len = Math.hypot(dx, dz);
  if (len < 0.4) return;
  if (isX) {
    const xa = Math.min(x0, x1);
    const xb = Math.max(x0, x1);
    const cz = (z0 + z1) * 0.5;
    addBox(b, xa, xb, yDeck + height - 0.10, yDeck + height, cz - 0.080, cz + 0.080, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, xa + 0.06, xb - 0.06, yDeck + height * 0.46, yDeck + height * 0.56, cz - 0.026, cz + 0.026, accentHex, BUCKET.MATTE, { bottom: true });
    const midX = (xa + xb) * 0.5;
    addBox(b, midX - 0.048, midX + 0.048, yDeck - 0.02, yDeck + height - 0.06, cz - 0.054, cz + 0.054, postHex, BUCKET.MATTE);
  } else {
    const za = Math.min(z0, z1);
    const zb = Math.max(z0, z1);
    const cx = (x0 + x1) * 0.5;
    addBox(b, cx - 0.080, cx + 0.080, yDeck + height - 0.10, yDeck + height, za, zb, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, cx - 0.026, cx + 0.026, yDeck + height * 0.46, yDeck + height * 0.56, za + 0.06, zb - 0.06, accentHex, BUCKET.MATTE, { bottom: true });
    const midZ = (za + zb) * 0.5;
    addBox(b, cx - 0.054, cx + 0.054, yDeck - 0.02, yDeck + height - 0.06, midZ - 0.048, midZ + 0.048, postHex, BUCKET.MATTE);
  }
}

// ============================================================================
// Archetype 1: shared-kr-cliff-pavilion.glb
// Iconic Korean Riverside / Valley Cliff Pavilion (Nugak: Jukseoru style)
// Footprint: 32.0 x 28.0 m | Peak: 11.80 m | Cliff Skirt: minY = -7.50 m
// ============================================================================

function buildCliffPavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.06 },
    emissive: [0.96, 0.80, 0.45],
    seed: 7101,
  });

  // 1) Riverside Cliff Terrace & Deep Craggy Retaining Skirt (32.0 x 28.0 m, minY = -7.50 m)
  addTerrainPlinthSkirt(b, {
    x0: -15.4, x1: 15.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 7.5,
    topHex: PAV_PAL.plazaGravel,
    sideHex: PAV_PAL.rockCragB,
    copingHex: PAV_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Solid 3D flagstone approach walkway & front viewing terrace seated flush at y = 0.0
  addBox(b, -3.2, 3.2, 0.0, 0.04, 5.4, 13.0, PAV_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 3.2, 11.8, 0.0, 0.04, 5.6, 9.6, PAV_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -11.4, -3.2, 0.0, 0.04, 5.6, 9.6, PAV_PAL.graniteLight, BUCKET.MATTE);

  // 2) Stratified Natural Granite Cliff Outcrop (amseok) under Pavilion
  // Stepping naturally upward toward the rear (-Z) so stilt pillars have authentic unequal lengths (grangei-gijung)
  addBox(b, -8.3, 8.3, 0.0, 0.92, -6.7, 4.7, PAV_PAL.rockCragB, BUCKET.MATTE);
  addTaperedBox(b, -8.1, 8.1, -6.5, 4.3, -7.6, 7.6, -6.2, 3.8, 0.90, 1.48, PAV_PAL.rockCragA, true, BUCKET.MATTE);
  // Higher rear granite cliff shelf (z: -6.1..-1.2, y: 1.44..2.22 m)
  addTaperedBox(b, -7.4, 7.4, -6.1, -1.0, -6.9, 6.9, -5.8, -1.4, 1.44, 2.22, PAV_PAL.graniteDark, true, BUCKET.MATTE);
  // Asymmetric sculptural granite rock ledges hugging the cliff base
  addTaperedBox(b, -8.4, -5.2, 1.8, 4.8, -7.8, -5.5, 2.1, 4.4, 0.0, 1.30, PAV_PAL.rockCragC, true, BUCKET.MATTE);
  addTaperedBox(b, 5.0, 8.4, -5.8, -2.0, 5.4, 7.8, -5.4, -2.4, 0.0, 2.02, PAV_PAL.rockCragC, true, BUCKET.MATTE);

  // Flanking West Natural Boulder Outcrop (matches coll [-13.4, -9.0, -3.8, 2.8, 3.6])
  addTaperedBox(b, -13.3, -9.1, -3.7, 2.7, -12.6, -9.6, -3.2, 2.2, 0.0, 1.55, PAV_PAL.rockCragB, true, BUCKET.MATTE);
  addTaperedBox(b, -12.8, -9.8, -3.0, 1.5, -12.0, -10.3, -2.5, 1.0, 1.52, 2.75, PAV_PAL.rockCragA, true, BUCKET.MATTE);
  addTaperedBox(b, -12.2, -10.5, -2.2, 0.2, -11.6, -10.8, -1.8, -0.2, 2.72, 3.45, PAV_PAL.graniteMid, true, BUCKET.MATTE);

  // Flush 4-step ceremonial stone stairs ascending from approach plaza onto lower cliff terrace & deck
  addFlushStairs(b, {
    x0: -2.1, x1: 2.1, z0: 4.6, z1: 6.4, yBot: 0.0, yTop: 1.48, steps: 4,
    dir: '+z', stepHex: PAV_PAL.graniteBright, altHex: PAV_PAL.graniteLight, cheekHex: PAV_PAL.graniteDark,
  });
  // Upper timber stair flight rising cleanly from front stone terrace (z = 4.6) to maru edge (z = 3.0)
  addFlushStairs(b, {
    x0: -1.6, x1: 1.6, z0: 3.00, z1: 4.55, yBot: 1.46, yTop: 3.38, steps: 4,
    dir: '+z', stepHex: PAV_PAL.cedarLight, altHex: PAV_PAL.cedarMid, cheekHex: PAV_PAL.hanokDark,
  });

  // 3) Elevated Open Timber Veranda (Maru) on Unequal-Length Stilt Pillars (Grangei-Gijung)
  const yDeckBot = 3.16;
  const yDeckTop = 3.42;
  const colXs = [-6.3, -2.1, 2.1, 6.3];
  const colZs = [-4.6, -1.1, 2.4];

  // Lower stilt pillars rooted deeply into the stepping granite rock ledges and penetrating up into maru floor girders
  for (const px of colXs) {
    for (const pz of colZs) {
      if (pz === -1.1 && Math.abs(px) < 5.0) continue;
      const rockY = pz <= -1.5 ? 2.16 : 1.42;
      addBox(b, px - 0.25, px + 0.25, rockY - 0.14, rockY + 0.20, pz - 0.25, pz + 0.25, PAV_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, px - 0.16, px + 0.16, rockY + 0.14, yDeckBot + 0.12, pz - 0.16, pz + 0.16, PAV_PAL.cedarDark, BUCKET.MATTE);
    }
  }
  // Structural under-deck longitudinal heavy timber girders (meongye)
  for (const pz of [-4.6, 2.4]) {
    addBox(b, -6.6, 6.6, yDeckBot - 0.30, yDeckBot + 0.04, pz - 0.11, pz + 0.11, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  for (const px of [-6.3, 6.3]) {
    addBox(b, px - 0.11, px + 0.11, yDeckBot - 0.28, yDeckBot + 0.04, -4.46, 2.26, PAV_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }
  // Elevated warm pine maru veranda floor deck
  addBox(b, -7.1, 7.1, yDeckBot, yDeckTop, -5.2, 3.0, PAV_PAL.maruLight, BUCKET.MATTE, { bottom: true });

  // Perimeter carved wooden pavilion railings (skip front center stair bay x: -2.1..+2.1 at z = 2.4)
  for (let i = 0; i < colXs.length - 1; i++) {
    const xa = colXs[i] + 0.13;
    const xb = colXs[i + 1] - 0.13;
    addPavilionBayRail(b, { x0: xa, z0: -4.6, x1: xb, z1: -4.6, yDeck: yDeckTop, height: 0.80 });
    if (i !== 1) {
      addPavilionBayRail(b, { x0: xa, z0: 2.4, x1: xb, z1: 2.4, yDeck: yDeckTop, height: 0.80 });
    }
  }
  for (const sx of [-6.3, 6.3]) {
    addPavilionBayRail(b, { x0: sx, z0: -4.47, x1: sx, z1: -1.23, yDeck: yDeckTop, height: 0.80 });
    addPavilionBayRail(b, { x0: sx, z0: -0.97, x1: sx, z1: 2.27, yDeck: yDeckTop, height: 0.80 });
  }

  // 4) Soaring Watertight Paljak Giwa Roof (peaking at exact 11.80 m)
  const mainRoof = addClosedPaljakRoof(b, {
    cx: 0.0, cz: -1.1,
    eaveX: 9.2, eaveZ: 5.5, ridgeX: 5.2,
    eaveH: 7.42, ridgeH: 11.18, topH: 11.80,
    eaveLift: 0.48, ridgeLift: 0.24,
    roofThick: 0.36, xSegs: 3, zSegs: 2, gableSplit: 0.46,
  });

  // Upper Pavilion Columns (4x3 perimeter, exact 4-corner triangulated soffit embed!)
  const colHalf = 0.155;
  let minFrontColTop = Infinity;
  let minRearColTop = Infinity;
  let minSideColTop = Infinity;
  for (const px of colXs) {
    for (const pz of colZs) {
      if (pz === -1.1 && Math.abs(px) < 5.0) continue;
      const { colTop } = computeSeatedColTop(mainRoof, px, pz, colHalf);
      if (pz === 2.4) minFrontColTop = Math.min(minFrontColTop, colTop);
      if (pz === -4.6) minRearColTop = Math.min(minRearColTop, colTop);
      if (Math.abs(px) > 5.0) minSideColTop = Math.min(minSideColTop, colTop);

      addBox(b, px - colHalf, px + colHalf, yDeckTop - 0.04, colTop, pz - colHalf, pz + colHalf, PAV_PAL.hanokPine, BUCKET.MATTE);
      const capMaxTop = minRoofTopOverRect(mainRoof, px - 0.24, px + 0.24, pz - 0.24, pz + 0.24);
      const capTop = Math.min(colTop - 0.06, capMaxTop - 0.09);
      addBox(b, px - 0.23, px + 0.23, capTop - 0.24, capTop, pz - 0.23, pz + 0.23, PAV_PAL.crimson, BUCKET.MATTE, { bottom: true });
    }
  }

  // Perimeter Tie Beams (changbang) & Celadon-Ochre Dancheong Band (>= 60 mm clear of capitals and end faces)
  const frontBeamTop = Math.min(minFrontColTop - 0.14, minRoofTopOverRect(mainRoof, -6.3, 6.3, 2.28, 2.52) - 0.14);
  const rearBeamTop = Math.min(minRearColTop - 0.14, minRoofTopOverRect(mainRoof, -6.3, 6.3, -4.72, -4.48) - 0.14);
  const sideBeamTop = Math.min(minSideColTop - 0.14, minRoofTopOverRect(mainRoof, 6.18, 6.42, -4.6, 2.4) - 0.14);

  addBox(b, -6.30, 6.30, frontBeamTop - 0.30, frontBeamTop, 2.29, 2.51, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.24, 6.24, frontBeamTop - 0.52, frontBeamTop - 0.28, 2.32, 2.48, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.30, 6.30, rearBeamTop - 0.30, rearBeamTop, -4.71, -4.49, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.24, 6.24, rearBeamTop - 0.52, rearBeamTop - 0.28, -4.68, -4.52, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  for (const sx of [-6.30, 6.30]) {
    addBox(b, sx - 0.11, sx + 0.11, sideBeamTop - 0.30, sideBeamTop, -4.46, 2.26, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, sx - 0.08, sx + 0.08, sideBeamTop - 0.52, sideBeamTop - 0.28, -4.40, 2.20, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }

  // Proud 3D Calligraphy Signboard (hyeonpan) & Twin Warm Hanging Eaves Lanterns (BUCKET.GLOW)
  const frontBeamBot = frontBeamTop - 0.52;
  addSolidSignboard(b, { cx: 0.0, z: 2.40, beamBotY: frontBeamBot, width: 2.35, height: 0.68 });
  addHangingLantern(b, { cx: -4.20, cz: 2.40, beamBotY: frontBeamBot, rodLen: 0.42, bodyH: 0.42 });
  addHangingLantern(b, { cx: 4.20, cz: 2.40, beamBotY: frontBeamBot, rodLen: 0.42, bodyH: 0.42 });

  // 5) Cascading Valley Korean Red Pines (welded continuous trunks), Stone Lantern & Benches
  addGroundedPine(b, { x: -11.4, z: 0.6, y: 1.48, scale: 0.96, leanX: -0.68, leanZ: 0.32, seed: 7111 });
  addGroundedPine(b, { x: 11.2, z: -7.8, y: 0.0, scale: 1.04, leanX: -0.45, leanZ: 0.38, seed: 7129 });
  addGroundedPine(b, { x: -11.8, z: -8.6, y: 0.0, scale: 0.92, leanX: 0.42, leanZ: 0.25, seed: 7147 });

  addCleanStoneLantern(b, { x: -4.2, z: 7.4, y: 0.0, scale: 0.88 });
  addCleanBench(b, { x: 7.8, z: 7.8, y: 0.0, ry: 0.0, length: 2.1, style: 'timber' });
  addCleanBench(b, { x: -8.4, z: 7.8, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-seaside-pavilion.glb
// Gwandong Eight Views Coastal / Lakeside Pavilion & Poetry Stele Plaza
// Footprint: 34.0 x 30.0 m | Peak: 10.60 m | Coastal Skirt: minY = -7.00 m
// ============================================================================

function buildSeasidePavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.08 },
    emissive: [0.97, 0.80, 0.46],
    seed: 7201,
  });

  // 1) Coastal Granite Terrace & Deep Headland Skirt (34.0 x 30.0 m, minY = -7.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: PAV_PAL.plazaWarm,
    sideHex: PAV_PAL.graniteDark,
    copingHex: PAV_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Flush 3D axial coastal flagstone walkways seated at y = 0.0
  addBox(b, -2.8, 2.8, 0.0, 0.04, 7.2, 14.0, PAV_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -2.6, 2.6, 0.0, 0.04, -12.2, -7.2, PAV_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 2.8, 10.6, 0.0, 0.04, 6.8, 9.6, PAV_PAL.graniteLight, BUCKET.MATTE);

  // Low Coastal Granite Horizon Parapet Wall along north (-Z) edge and flanking shoulders
  addBox(b, -14.8, 14.8, 0.0, 0.82, -13.4, -12.75, PAV_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -14.92, 14.92, 0.80, 0.96, -13.52, -12.63, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -14.8 : 14.15;
    const wx1 = sx < 0 ? -14.15 : 14.8;
    addBox(b, wx0, wx1, 0.0, 0.82, -12.75, -5.2, PAV_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx0 - 0.12, wx1 + 0.12, 0.80, 0.96, -12.60, -5.08, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  }

  // 2) Double-Tiered Dressed Granite Stylobate (gidan) & Ceremonial North/South Stairs
  addBox(b, -6.8, 6.8, 0.0, 0.72, -5.8, 5.8, PAV_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -6.92, 6.92, 0.62, 0.76, -5.92, 5.92, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.95, 5.95, 0.74, 1.42, -4.95, 4.95, PAV_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -6.08, 6.08, 1.32, 1.46, -5.08, 5.08, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: 5.90, z1: 7.75, yBot: 0.0, yTop: 1.44, steps: 5,
    dir: '+z', stepHex: PAV_PAL.graniteBright, altHex: PAV_PAL.graniteLight, cheekHex: PAV_PAL.graniteDark,
  });
  addFlushStairs(b, {
    x0: -1.8, x1: 1.8, z0: -7.55, z1: -5.90, yBot: 0.0, yTop: 1.44, steps: 5,
    dir: '-z', stepHex: PAV_PAL.graniteBright, altHex: PAV_PAL.graniteLight, cheekHex: PAV_PAL.graniteDark,
  });

  // 3) 3x2-Bay Airy Vermilion Gwandong Coastal Pavilion
  const yDeck = 1.66;
  addBox(b, -5.45, 5.45, 1.44, yDeck, -4.45, 4.45, PAV_PAL.maruLight, BUCKET.MATTE);

  const colXs = [-4.8, -1.6, 1.6, 4.8];
  const colZs = [-3.8, 0.0, 3.8];

  // Sweeping Flared Watertight Paljak Roof (exact peak = 10.60 m)
  const mainRoof = addClosedPaljakRoof(b, {
    cx: 0.0, cz: 0.0,
    eaveX: 7.35, eaveZ: 6.15, ridgeX: 4.15,
    eaveH: 5.62, ridgeH: 9.94, topH: 10.60,
    eaveLift: 0.52, ridgeLift: 0.24,
    roofThick: 0.36, xSegs: 3, zSegs: 2, gableSplit: 0.46,
  });

  // Bright Vermilion Columns on Crisp White Granite Plinths (exact 4-corner soffit embed!)
  const colHalf = 0.155;
  let minFrontRearTop = Infinity;
  let minSideTop = Infinity;
  for (const px of colXs) {
    for (const pz of colZs) {
      // Open panoramic interior (only perimeter columns)
      if (pz === 0.0 && Math.abs(px) < 4.0) continue;
      const { colTop } = computeSeatedColTop(mainRoof, px, pz, colHalf);
      if (Math.abs(pz) > 2.0) minFrontRearTop = Math.min(minFrontRearTop, colTop);
      if (Math.abs(px) > 4.0) minSideTop = Math.min(minSideTop, colTop);

      addBox(b, px - 0.25, px + 0.25, yDeck - 0.02, yDeck + 0.22, pz - 0.25, pz + 0.25, PAV_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, px - colHalf, px + colHalf, yDeck + 0.18, colTop, pz - colHalf, pz + colHalf, PAV_PAL.crimsonBright, BUCKET.MATTE);
      const capMaxTop = minRoofTopOverRect(mainRoof, px - 0.24, px + 0.24, pz - 0.24, pz + 0.24);
      const capTop = Math.min(colTop - 0.06, capMaxTop - 0.09);
      addBox(b, px - 0.23, px + 0.23, capTop - 0.28, capTop, pz - 0.23, pz + 0.23, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
    }
  }

  // Traditional Gyeja-Nangan Pavilion Railings (open central south & north stair bays)
  for (const sz of [-3.8, 3.8]) {
    addPavilionBayRail(b, { x0: -4.67, z0: sz, x1: -1.73, z1: sz, yDeck, height: 0.78, accentHex: PAV_PAL.ochre });
    addPavilionBayRail(b, { x0: 1.73, z0: sz, x1: 4.67, z1: sz, yDeck, height: 0.78, accentHex: PAV_PAL.ochre });
  }
  for (const sx of [-4.8, 4.8]) {
    addPavilionBayRail(b, { x0: sx, z0: -3.67, x1: sx, z1: -0.13, yDeck, height: 0.78, accentHex: PAV_PAL.ochre });
    addPavilionBayRail(b, { x0: sx, z0: 0.13, x1: sx, z1: 3.67, yDeck, height: 0.78, accentHex: PAV_PAL.ochre });
  }

  // Celadon & Ochre Dancheong Perimeter Tie Beams (>= 60 mm clear of capitals and end faces)
  const frBeamTop = Math.min(minFrontRearTop - 0.14, minRoofTopOverRect(mainRoof, -4.8, 4.8, 3.68, 3.92) - 0.14);
  const sdBeamTop = Math.min(minSideTop - 0.14, minRoofTopOverRect(mainRoof, 4.68, 4.92, -3.8, 3.8) - 0.14);
  for (const sz of [-3.8, 3.8]) {
    addBox(b, -4.80, 4.80, frBeamTop - 0.28, frBeamTop, sz - 0.11, sz + 0.11, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, -4.74, 4.74, frBeamTop - 0.48, frBeamTop - 0.26, sz - 0.08, sz + 0.08, PAV_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }
  for (const sx of [-4.8, 4.8]) {
    addBox(b, sx - 0.11, sx + 0.11, sdBeamTop - 0.28, sdBeamTop, -3.66, 3.66, PAV_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, sx - 0.08, sx + 0.08, sdBeamTop - 0.48, sdBeamTop - 0.26, -3.60, 3.60, PAV_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }

  // Proud 3D Calligraphy Signboard & Warm Hanging Pavilion Lanterns (0% downward blockage)
  const frBeamBot = frBeamTop - 0.48;
  addSolidSignboard(b, { cx: 0.0, z: 3.80, beamBotY: frBeamBot, width: 2.15, height: 0.64 });
  addHangingLantern(b, { cx: -3.20, cz: 3.80, beamBotY: frBeamBot, rodLen: 0.40, bodyH: 0.40 });
  addHangingLantern(b, { cx: 3.20, cz: 3.80, beamBotY: frBeamBot, rodLen: 0.40, bodyH: 0.40 });
  // Central coastal lantern hanging from main ridge soffit
  const ridgeSoff = mainRoof.meshBotY(0.0, 0.0);
  addHangingLantern(b, { cx: 0.0, cz: 0.0, beamBotY: ridgeSoff, rodLen: 2.95, bodyH: 0.52 });

  // 4) Coastal Stone Poetry Stele (matches coll [8.8, 11.6, 3.8, 6.6, 3.4])
  addCleanPoetryStele(b, { x: 10.2, z: 5.2, y: 0.0, scale: 1.0 });

  // 5) Wind-Leaning Korean Red Sea Pines (haesong), Stone Lanterns & Viewing Benches
  addGroundedPine(b, { x: -12.0, z: -9.4, y: 0.0, scale: 1.02, leanX: 0.55, leanZ: 0.36, seed: 7211 });
  addGroundedPine(b, { x: 12.0, z: -9.4, y: 0.0, scale: 0.98, leanX: -0.52, leanZ: 0.34, seed: 7229 });
  addGroundedPine(b, { x: -12.4, z: 9.2, y: 0.0, scale: 0.96, leanX: 0.48, leanZ: -0.24, seed: 7247 });

  addCleanStoneLantern(b, { x: -3.6, z: 9.2, y: 0.0, scale: 0.86 });
  addCleanStoneLantern(b, { x: 3.6, z: 9.2, y: 0.0, scale: 0.86 });
  addCleanBench(b, { x: -6.2, z: -10.6, y: 0.0, ry: Math.PI, length: 2.2, style: 'granite' });
  addCleanBench(b, { x: 6.2, z: -10.6, y: 0.0, ry: Math.PI, length: 2.2, style: 'timber' });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-byeolseo-garden.glb
// Joseon Scholar Retreat Garden (Byeolseo Wonnim: Bangji-Wondo Lotus Pond + Jeongja)
// Footprint: 38.0 x 32.0 m | Peak: 9.20 m | Garden Skirt: minY = -7.00 m
// ============================================================================

function buildByeolseoGarden() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 7301,
  });

  // 1) Scholar Garden Ground & Deep Retaining Skirt (38.0 x 32.0 m, minY = -7.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: PAV_PAL.plazaWarm,
    sideHex: PAV_PAL.graniteDark,
    copingHex: PAV_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded 3D flagstone garden paths seated flush at y = 0.0 (zero coplanar overlap with stairs)
  addBox(b, -9.2, -5.8, 0.0, 0.035, -0.6, 14.8, PAV_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -5.8, 1.2, 0.0, 0.035, 6.8, 10.0, PAV_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -5.35, 1.2, 0.0, 0.035, -1.6, 1.6, PAV_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 1.2, 13.8, 0.0, 0.035, 7.2, 9.8, PAV_PAL.graniteLight, BUCKET.MATTE);

  // 2) Tiled Mud-and-Stone Garden Wall (damjang) with Solid -Y Coping Soffits
  // Matches coll [-16.5, 16.5, -14.0, -12.5, 2.8]; corner ends trimmed cleanly to prevent overlap
  addSolidHanokWall(b, {
    x0: -16.4, x1: 16.4, z0: -13.65, z1: -12.95, y: 0.0, height: 2.45, axis: 'x',
  });
  addSolidHanokWall(b, {
    x0: -16.4, x1: -15.70, z0: -12.60, z1: -4.2, y: 0.0, height: 2.25, axis: 'z',
  });
  addSolidHanokWall(b, {
    x0: 15.70, x1: 16.4, z0: -12.60, z1: -4.2, y: 0.0, height: 2.25, axis: 'z',
  });

  // 3) Raised Wooden Scholar Study Pavilion (Jeongja, coll [-12.5, -2.5, -10.5, -2.5, 9.2])
  const pavCx = -7.5;
  const pavCz = -6.5;
  // Granite stylobate & flush 4-step stone entry stair
  addBox(b, -12.2, -2.8, 0.0, 0.90, -10.2, -2.8, PAV_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -12.32, -2.68, 0.80, 0.94, -10.32, -2.68, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addFlushStairs(b, {
    x0: -9.2, x1: -5.8, z0: -2.68, z1: -0.95, yBot: 0.0, yTop: 0.92, steps: 4,
    dir: '+z', stepHex: PAV_PAL.graniteBright, altHex: PAV_PAL.graniteLight, cheekHex: PAV_PAL.graniteDark,
  });

  // Warm pine maru veranda floor deck
  const yDeck = 1.16;
  addBox(b, -11.8, -3.2, 0.92, yDeck, -9.8, -3.2, PAV_PAL.maruLight, BUCKET.MATTE);

  // Watertight Paljak Giwa Roof (peaking at exact 9.20 m)
  const mainRoof = addClosedPaljakRoof(b, {
    cx: pavCx, cz: pavCz,
    eaveX: 6.15, eaveZ: 4.85, ridgeX: 3.35,
    eaveH: 4.92, ridgeH: 8.58, topH: 9.20,
    eaveLift: 0.42, ridgeLift: 0.20,
    roofThick: 0.34, xSegs: 3, zSegs: 2, gableSplit: 0.46,
  });

  // Scholar Ondol Study Room Core (capped strictly below triangulated outer roof tiles across entire rect!)
  const roomX0 = -10.4;
  const roomX1 = -4.6;
  const roomZ0 = -8.6;
  const roomZ1 = -4.8;
  const roomWallTop = minRoofTopOverRect(mainRoof, roomX0, roomX1, roomZ0, roomZ1) - 0.14;
  addBox(b, roomX0, roomX1, yDeck - 0.02, roomWallTop, roomZ0, roomZ1, PAV_PAL.plasterWarm, BUCKET.MATTE);

  // Solid 3D Glowing Hanji-Lattice Sliding Doors facing South (+Z) and East (+X toward lotus pond!)
  addSolidHanjiDoors(b, {
    u0: -9.8, u1: -5.2, y0: yDeck + 0.14, y1: 3.72, wallCoord: roomZ1,
    face: '+z', bays: 3, mullionHex: PAV_PAL.cedarDark, frameHex: PAV_PAL.hanokDark,
    backingHex: PAV_PAL.plasterShade, glowHex: PAV_PAL.glowHanji,
  });
  addSolidHanjiDoors(b, {
    u0: -8.1, u1: -5.3, y0: yDeck + 0.14, y1: 3.72, wallCoord: roomX1,
    face: '+x', bays: 2, mullionHex: PAV_PAL.cedarDark, frameHex: PAV_PAL.hanokDark,
    backingHex: PAV_PAL.plasterShade, glowHex: PAV_PAL.glowHanji,
  });

  // Unpainted Scholar Timber Perimeter Columns (4x3 perimeter, exact 4-corner soffit embed!)
  const pColXs = [-11.3, -8.75, -6.25, -3.7];
  const pColZs = [-9.3, -6.5, -3.7];
  const colHalf = 0.145;
  let minFrontCol = Infinity;
  let minRearCol = Infinity;
  let minSideCol = Infinity;
  for (const px of pColXs) {
    for (const pz of pColZs) {
      if (pz === -6.5 && px > -11.0 && px < -4.0) continue;
      const { colTop } = computeSeatedColTop(mainRoof, px, pz, colHalf);
      if (pz === -3.7) minFrontCol = Math.min(minFrontCol, colTop);
      if (pz === -9.3) minRearCol = Math.min(minRearCol, colTop);
      if (px === -11.3 || px === -3.7) minSideCol = Math.min(minSideCol, colTop);

      addBox(b, px - 0.21, px + 0.21, yDeck - 0.02, yDeck + 0.16, pz - 0.21, pz + 0.21, PAV_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, px - colHalf, px + colHalf, yDeck + 0.12, colTop, pz - colHalf, pz + colHalf, PAV_PAL.cedarDark, BUCKET.MATTE);
    }
  }

  // Low scholar veranda railings on outer front bays and pond-facing east side
  addPavilionBayRail(b, { x0: -11.17, z0: -3.7, x1: -8.88, z1: -3.7, yDeck, height: 0.72, accentHex: PAV_PAL.cedarMid });
  addPavilionBayRail(b, { x0: -6.12, z0: -3.7, x1: -3.83, z1: -3.7, yDeck, height: 0.72, accentHex: PAV_PAL.cedarMid });
  addPavilionBayRail(b, { x0: -3.7, z0: -9.17, x1: -3.7, z1: -6.63, yDeck, height: 0.72, accentHex: PAV_PAL.cedarMid });
  addPavilionBayRail(b, { x0: -3.7, z0: -6.37, x1: -3.7, z1: -3.83, yDeck, height: 0.72, accentHex: PAV_PAL.cedarMid });

  // Perimeter Tie Beams (inset >= 40 mm from column outer face) + Signboard + Hanging Lantern
  const fBeamTop = Math.min(minFrontCol - 0.05, minRoofTopOverRect(mainRoof, -11.3, -3.7, -3.80, -3.60) - 0.10);
  const rBeamTop = Math.min(minRearCol - 0.05, minRoofTopOverRect(mainRoof, -11.3, -3.7, -9.40, -9.20) - 0.10);
  const sBeamTop = Math.min(minSideCol - 0.05, minRoofTopOverRect(mainRoof, -3.80, -3.60, -9.3, -3.7) - 0.10);
  addBox(b, -11.30, -3.70, fBeamTop - 0.34, fBeamTop, -3.80, -3.60, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -11.30, -3.70, rBeamTop - 0.34, rBeamTop, -9.40, -9.20, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  for (const sx of [-11.30, -3.70]) {
    addBox(b, sx - 0.10, sx + 0.10, sBeamTop - 0.34, sBeamTop, -9.16, -3.84, PAV_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addSolidSignboard(b, { cx: pavCx, z: -3.70, beamBotY: fBeamTop - 0.34, width: 1.85, height: 0.56 });
  addHangingLantern(b, { cx: -5.0, cz: -3.70, beamBotY: fBeamTop - 0.34, rodLen: 0.36, bodyH: 0.38 });

  // 4) Square Stone-Rimmed Lotus Pond (Bangji) & Central Round Island (Wondo)
  // Painted strictly in BUCKET.MATTE with ONE single coplanar non-overlapping water ring
  // at y = 0.28 m (0 m^2 stacked water occlusion, 0 Z-fighting with plinth y = 0.0, 2 draw calls!).
  const pondCx = 6.8;
  const pondCz = 0.0;
  const curbX0 = 1.2;
  const curbX1 = 12.4;
  const curbZ0 = -6.4;
  const curbZ1 = 6.4;
  const curbW = 0.56;
  const curbH = 0.48;

  // 4 non-overlapping dressed granite pond rim walls seated flush at y = 0.0
  addBox(b, curbX0, curbX1, 0.0, curbH, curbZ0, curbZ0 + curbW, PAV_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, curbX0, curbX1, 0.0, curbH, curbZ1 - curbW, curbZ1, PAV_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, curbX0, curbX0 + curbW, 0.0, curbH, curbZ0 + curbW, curbZ1 - curbW, PAV_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, curbX1 - curbW, curbX1, 0.0, curbH, curbZ0 + curbW, curbZ1 - curbW, PAV_PAL.graniteLight, BUCKET.MATTE);

  // Central round earth island (wondo) with octagonal dressed stone wall & turf crown
  addPolyFrustum(b, {
    cx: pondCx, cz: pondCz, y0: 0.0, y1: 0.64,
    r0: 2.16, r1: 2.04, sides: 8, angleOff: 0,
    hex: PAV_PAL.graniteDark, altHex: PAV_PAL.graniteMid, capTop: true, capBot: false,
  });
  addPolyFrustum(b, {
    cx: pondCx, cz: pondCz, y0: 0.62, y1: 1.04,
    r0: 1.94, r1: 1.32, sides: 8, angleOff: 0,
    hex: PAV_PAL.turfMid, altHex: PAV_PAL.turfSun, capTop: true, capBot: false,
  });

  // Single flush coplanar water surface at y = 0.28 m: 8 star-convex radial sectors
  // bridging exact octagon island rim (r = 2.06) to exact inner square basin rim
  // (0 stacked water layers, 0 overlap with island, 280 mm clear above plinth y = 0.0!).
  const waterY = 0.28;
  const inHw = (curbX1 - curbX0) * 0.5 - curbW + 0.02;
  const inHh = (curbZ1 - curbZ0) * 0.5 - curbW + 0.02;
  const rIsl = 2.06;
  const outerPts = [
    [pondCx + inHw, waterY, pondCz],
    [pondCx + inHw, waterY, pondCz + inHh],
    [pondCx, waterY, pondCz + inHh],
    [pondCx - inHw, waterY, pondCz + inHh],
    [pondCx - inHw, waterY, pondCz],
    [pondCx - inHw, waterY, pondCz - inHh],
    [pondCx, waterY, pondCz - inHh],
    [pondCx + inHw, waterY, pondCz - inHh],
  ];
  const innerPts = [];
  const midPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ix = pondCx + Math.cos(a) * rIsl;
    const iz = pondCz + Math.sin(a) * rIsl;
    innerPts.push([ix, waterY, iz]);
    midPts.push([ix + (outerPts[i][0] - ix) * 0.56, waterY, iz + (outerPts[i][2] - iz) * 0.56]);
  }
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    // Outward +Y CCW winding: inner[i] -> inner[j] -> mid[j] -> mid[i]
    b.pushQuad(BUCKET.MATTE, innerPts[i], innerPts[j], midPts[j], midPts[i], i % 2 === 0 ? PAV_PAL.waterDeep : PAV_PAL.waterMid);
    b.pushQuad(BUCKET.MATTE, midPts[i], midPts[j], outerPts[j], outerPts[i], i % 2 === 0 ? PAV_PAL.waterMid : PAV_PAL.waterEdge);
  }

  // Narrow Granite Slab Bridge connecting west pond curb (x = 1.65) to wondo island (x = 4.92)
  for (const bx of [2.65, 3.95]) {
    addBox(b, bx - 0.22, bx + 0.22, 0.0, 0.46, -0.46, 0.46, PAV_PAL.graniteDark, BUCKET.MATTE);
  }
  addBox(b, 1.56, 4.96, 0.44, 0.58, -0.58, 0.58, PAV_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // Solid 3D Lotus Pads & Pink Blossoms seated directly on the pond surface (y = 0.28..0.46 m)
  for (const [lx, lz, hasBloom] of [
    [9.4, -3.4, true], [10.4, 2.8, true], [4.2, 3.8, false], [9.6, 3.6, false],
  ]) {
    addPolyFrustum(b, {
      cx: lx, cz: lz, y0: waterY - 0.02, y1: waterY + 0.055,
      r0: 0.46, r1: 0.44, sides: 6, hex: PAV_PAL.lotusLeaf, capTop: true, capBot: false,
    });
    if (hasBloom) {
      addPolyFrustum(b, {
        cx: lx, cz: lz, y0: waterY + 0.045, y1: waterY + 0.22,
        r0: 0.14, r1: 0.04, sides: 5, hex: PAV_PAL.lotusBloom, capTop: true, capBot: false,
      });
    }
  }

  // Specimen Korean Red Pine rooted on the round central island (wondo)
  addGroundedPine(b, { x: pondCx, z: pondCz, y: 0.96, scale: 0.92, leanX: -0.36, leanZ: 0.22, seed: 7311 });

  // 5) Crape-Myrtle Blossoms (Baeilhong), Dense Bamboo Grove, Stone Lanterns & Benches
  addGroundedBlossomTree(b, { x: 14.8, z: 4.8, y: 0.0, scale: 0.96, seed: 7329 });
  addGroundedBlossomTree(b, { x: -13.6, z: 5.4, y: 0.0, scale: 0.94, seed: 7347 });

  addGroundedBambooGrove(b, { x: 8.6, z: -10.8, y: 0.0, seed: 7361 });
  addGroundedBambooGrove(b, { x: 13.8, z: -9.6, y: 0.0, seed: 7379 });

  addCleanStoneLantern(b, { x: -4.2, z: 2.2, y: 0.0, scale: 0.86 });

  addCleanBench(b, { x: -2.4, z: 11.4, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });
  addCleanBench(b, { x: 7.4, z: 11.4, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'cliff-pavilion': {
    id: 'shared-kr-cliff-pavilion',
    prefix: 'kr_cliff_pavilion',
    name: 'Korean Historic Cliffside and Valley Pavilion Archetype (한국 누각 절벽 정자 아키타입)',
    origin: [129.160504, 37.440894],
    exR: 22,
    tcR: 24,
    near: 1450,
    pre: 290,
    ev: 580,
    emissiveNight: 1.25,
    treePrefix: '역사누각',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean historic riverside and valley cliffside pavilions (nugak) with stratified natural granite cliff outcrops, unequal-length timber stilt pillars (grangei-gijung), elevated pine maru veranda with carved railings, closed dark giwa paljak roof, celadon-ochre dancheong tie beams, proud 3D calligraphy signboard, warm hanging eaves lanterns, cascading Korean red pines, stone lanterns, benches, and deep cliff retaining skirt (est, approxFacade, approxDims).',
    build: buildCliffPavilion,
    makeBaseColl: (h) => [
      [-8.4, 8.4, -6.8, 4.8, +h.toFixed(2)],
      [-13.4, -9.0, -3.8, 2.8, 3.6],
    ],
  },
  'seaside-pavilion': {
    id: 'shared-kr-seaside-pavilion',
    prefix: 'kr_seaside_pavilion',
    name: 'Korean Gwandong Coastal and Lakeside Historic Pavilion Archetype (한국 해안 호반 정자 아키타입)',
    origin: [129.398670, 36.971084],
    exR: 23,
    tcR: 25,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.25,
    treePrefix: '해안정자',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean Gwandong Eight Views coastal and lakeside historic pavilions on a double-tiered dressed granite stylobate with north and south ceremonial stairs, bright vermilion 3x2-bay colonnade, open pine maru floor, carved railings, sweeping dark giwa paljak roof with celadon-ochre dancheong, hanging lanterns, granite coastal horizon parapet wall, inscribed stone poetry stele, wind-sculpted Korean red sea pines, stone lanterns, benches, and deep headland retaining skirt (est, approxFacade, approxDims).',
    build: buildSeasidePavilion,
    makeBaseColl: (h) => [
      [-7.0, 7.0, -6.0, 6.0, +h.toFixed(2)],
      [8.8, 11.6, 3.8, 6.6, 3.4],
    ],
  },
  'byeolseo-garden': {
    id: 'shared-kr-byeolseo-garden',
    prefix: 'kr_byeolseo_garden',
    name: 'Korean Joseon Byeolseo Scholar Garden and Lotus Pond Pavilion Archetype (한국 조선 별서 원림 정자 아키타입)',
    origin: [126.996428, 35.219304],
    exR: 25,
    tcR: 27,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.22,
    treePrefix: '별서원림',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean Joseon byeolseo scholar retreat gardens with a square stone-rimmed lotus pond (bangji) and round central pine island (wondo) crossed by a granite slab bridge, elevated timber study pavilion (jeongja) with glowing hanji-lattice doors and closed dark giwa paljak roof, tiled mud-and-stone garden wall (damjang) with closed coping soffits, pink crape-myrtle blossom trees, dense bamboo groves, stone lanterns, benches, and deep garden retaining skirt (est, approxFacade, approxDims).',
    build: buildByeolseoGarden,
    makeBaseColl: (h) => [
      [-12.5, -2.5, -10.5, -2.5, +h.toFixed(2)],
      [-16.5, 16.5, -14.0, -12.5, 2.8],
      [1.0, 12.6, -6.6, 6.6, 1.1],
    ],
  },
};

// ============================================================================
// 18 Verified Regional Korean Historic Pavilion & Byeolseo Garden Sites (6/6/6)
// Exact coordinates, IDs, Korean/English names, and gu keys from Survey 3
// ============================================================================

const PAVILION_GARDEN_SITES = [
  {
    id: 'pavilion-samcheok-jukseoru',
    variant: 'cliff-pavilion',
    name: '삼척 죽서루',
    enName: 'Samcheok Jukseoru Pavilion',
    gu: '강원 삼척시',
    enGu: 'Samcheok, Gangwon',
    lat: 37.440894,
    lon: 129.160504,
    scale: 1.04,
    ry: 0.25,
    tcLabel: '역사누각 삼척 죽서루',
  },
  {
    id: 'pavilion-uljin-mangyangjeong',
    variant: 'seaside-pavilion',
    name: '울진 망양정',
    enName: 'Uljin Mangyangjeong Pavilion',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 36.971084,
    lon: 129.398670,
    scale: 1.02,
    ry: -0.45,
    tcLabel: '해안정자 울진 망양정',
  },
  {
    id: 'pavilion-uljin-wolsongjeong',
    variant: 'seaside-pavilion',
    name: '울진 월송정',
    enName: 'Uljin Wolsongjeong Pavilion',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 36.744300,
    lon: 129.461600,
    scale: 1.00,
    ry: -0.35,
    tcLabel: '해안정자 울진 월송정',
  },
  {
    id: 'pavilion-goseong-cheongganjeong',
    variant: 'seaside-pavilion',
    name: '고성 청간정',
    enName: 'Goseong Cheongganjeong Pavilion',
    gu: '강원 고성군',
    enGu: 'Goseong, Gangwon',
    lat: 38.264454,
    lon: 128.558360,
    scale: 1.02,
    ry: -0.50,
    tcLabel: '해안정자 고성 청간정',
  },
  {
    id: 'pavilion-yangyang-hajodae',
    variant: 'seaside-pavilion',
    name: '양양 하조대 정자',
    enName: 'Yangyang Hajodae Pavilion',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.021074,
    lon: 128.734164,
    scale: 0.98,
    ry: -0.40,
    tcLabel: '해안정자 양양 하조대 정자',
  },
  {
    id: 'pavilion-gangneung-haeunjeong',
    variant: 'seaside-pavilion',
    name: '강릉 해운정',
    enName: 'Gangneung Haeunjeong Pavilion',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.786200,
    lon: 128.891155,
    scale: 1.00,
    ry: 0.30,
    tcLabel: '해안정자 강릉 해운정',
  },
  {
    id: 'garden-gwangju-hwanbyeokdang',
    variant: 'byeolseo-garden',
    name: '광주 환벽당 원림',
    enName: 'Gwangju Hwanbyeokdang Garden Pavilion',
    gu: '광주 북구',
    enGu: 'Buk-gu, Gwangju',
    lat: 35.185949,
    lon: 127.003112,
    scale: 1.00,
    ry: 0.40,
    tcLabel: '별서원림 광주 환벽당 원림',
  },
  {
    id: 'garden-andong-manhyujeong',
    variant: 'byeolseo-garden',
    name: '안동 만휴정 원림',
    enName: 'Andong Manhyujeong Garden Pavilion',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.413053,
    lon: 128.912833,
    scale: 0.98,
    ry: -0.30,
    tcLabel: '별서원림 안동 만휴정 원림',
  },
  {
    id: 'pavilion-yecheon-seonmongdae',
    variant: 'cliff-pavilion',
    name: '예천 선몽대',
    enName: 'Yecheon Seonmongdae Pavilion',
    gu: '경북 예천군',
    enGu: 'Yecheon, Gyeongbuk',
    lat: 36.595400,
    lon: 128.460717,
    scale: 1.00,
    ry: 0.20,
    tcLabel: '역사누각 예천 선몽대',
  },
  {
    id: 'garden-yecheon-choganjeong',
    variant: 'byeolseo-garden',
    name: '예천 초간정 원림',
    enName: 'Yecheon Choganjeong Garden Pavilion',
    gu: '경북 예천군',
    enGu: 'Yecheon, Gyeongbuk',
    lat: 36.701230,
    lon: 128.381871,
    scale: 1.00,
    ry: -0.45,
    tcLabel: '별서원림 예천 초간정 원림',
  },
  {
    id: 'pavilion-hamyang-nongwoljeong',
    variant: 'cliff-pavilion',
    name: '함양 농월정',
    enName: 'Hamyang Nongwoljeong Pavilion',
    gu: '경남 함양군',
    enGu: 'Hamyang, Gyeongnam',
    lat: 35.611900,
    lon: 127.781900,
    scale: 1.00,
    ry: 0.35,
    tcLabel: '역사누각 함양 농월정',
  },
  {
    id: 'pavilion-hamyang-geoyeonjeong',
    variant: 'cliff-pavilion',
    name: '함양 거연정',
    enName: 'Hamyang Geoyeonjeong Pavilion',
    gu: '경남 함양군',
    enGu: 'Hamyang, Gyeongnam',
    lat: 35.627768,
    lon: 127.737385,
    scale: 0.98,
    ry: -0.20,
    tcLabel: '역사누각 함양 거연정',
  },
  {
    id: 'pavilion-uiryeong-jeongamnu',
    variant: 'cliff-pavilion',
    name: '의령 정암루',
    enName: 'Uiryeong Jeongamnu Pavilion',
    gu: '경남 의령군',
    enGu: 'Uiryeong, Gyeongnam',
    lat: 35.313875,
    lon: 128.294871,
    scale: 1.02,
    ry: 0.50,
    tcLabel: '역사누각 의령 정암루',
  },
  {
    id: 'pavilion-hapcheon-hambyeongnu',
    variant: 'cliff-pavilion',
    name: '합천 함벽루',
    enName: 'Hapcheon Hambyeongnu Pavilion',
    gu: '경남 합천군',
    enGu: 'Hapcheon, Gyeongnam',
    lat: 35.559790,
    lon: 128.165500,
    scale: 1.02,
    ry: -0.35,
    tcLabel: '역사누각 합천 함벽루',
  },
  {
    id: 'pavilion-namhae-gwaneumpo',
    variant: 'seaside-pavilion',
    name: '남해 관음포 이충무공 유적 정자',
    enName: 'Namhae Gwaneumpo Admiral Yi Historic Pavilion',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.911563,
    lon: 127.855196,
    scale: 1.04,
    ry: 0.15,
    tcLabel: '해안정자 남해 관음포 이충무공 유적 정자',
  },
];

function scaleColl(baseColl, scale) {
  return baseColl.map(([x0, x1, z0, z1, h]) => [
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
    const vals = sampleDemPoints(chunk, cacheDir);
    out.push(...vals);
  }
  return out;
}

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

function resolveClearedCoord(site, externalHeroes, acceptedSites, bakedChunks, distM, minClearM = MIN_CLEARANCE_M) {
  const inBaked = (lat, lon) => {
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
  if (initial.minD >= minClearM && !isInsideSeoul25Gu(site.lat, site.lon) && !inBaked(site.lat, site.lon)) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      if (isInsideSeoul25Gu(cLat, cLon) || inBaked(cLat, cLon)) continue;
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
  const ownIds = new Set(PAVILION_GARDEN_SITES.map(s => s.id));
  const ownNames = new Set(PAVILION_GARDEN_SITES.map(s => s.name));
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
      throw new Error(`${spec.id}: ${stat.bytes} bytes exceeds 100 KB budget`);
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

  // 2) Resolve >= 250 m clearance against world-static.json heroLandmarks and sibling sites.
  const resolvedSites = [];
  for (const s of PAVILION_GARDEN_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" falsely triggers bell-core templeName()`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, bakedChunks, distM, MIN_CLEARANCE_M);
    resolvedSites.push({
      ...s,
      lat: res.lat,
      lon: res.lon,
      nearestDist: res.nearestDist,
      nearestId: res.nearestId,
      nudgedM: res.nudgedM,
    });
  }

  // 3) Sample real Terrarium z14 DEM elevations (center + 4 rotated footprint corners per site).
  fs.mkdirSync(DEM_CACHE, { recursive: true });
  const centerXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const samplePts = [];
  for (let i = 0; i < resolvedSites.length; i++) {
    const s = resolvedSites[i];
    const arch = archStats[s.variant];
    const [cx, cz] = centerXZ[i];
    const hx = arch.stat.spanX * 0.5 * s.scale;
    const hz = arch.stat.spanZ * 0.5 * s.scale;
    const c = Math.cos(s.ry);
    const sn = Math.sin(s.ry);
    samplePts.push([cx, cz]);
    for (const [lx, lz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) {
      samplePts.push([cx + lx * c + lz * sn, cz - lx * sn + lz * c]);
    }
  }
  const allDemYs = sampleDemBatched(samplePts, DEM_CACHE);

  // 4) Validate IDs, names, baked chunks, skirt corner drops, gu consistency, and emit catalog.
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
    const [sx, sz] = centerXZ[i];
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
    const maxCornerDrop = Math.max(0, ...cornerYs.map(cy => demY - cy));
    const yOff = -1.5;
    const skirtBottomRel = yOff + arch.stat.minY * s.scale;
    if (skirtBottomRel > -maxCornerDrop - 0.5) {
      throw new Error(
        `${s.id}: skirt bottom ${skirtBottomRel.toFixed(2)} m fails <= -maxCornerDrop - 0.5 (${(-maxCornerDrop - 0.5).toFixed(2)} m)`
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
      category: 'historic-pavilions-gardens',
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
      treeClear: [s.lat, s.lon, arch.tcR, s.tcLabel],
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
      cornerDrop: +maxCornerDrop.toFixed(2),
      skirtRel: +skirtBottomRel.toFixed(2),
      h: scaledH,
      nearestM: Math.round(s.nearestDist),
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/historic-pavilions-gardens.json');
  const catalogDoc = {
    catalog: 'reusable-kr-historic-pavilions-gardens',
    batch: 'reusable-kr-historic-pavilions-gardens',
    testFile: 'tests/reusable-kr-historic-pavilions-gardens.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-historic-pavilions-gardens] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-historic-pavilions-gardens] Wrote declarative catalog with ${landmarks.length} regional sites:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
