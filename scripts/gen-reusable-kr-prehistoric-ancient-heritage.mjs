// Generator for 3 reusable Korean Prehistoric and Ancient Heritage
// GLB archetypes plus a declarative 17-site nationwide placement catalog
// (outside Seoul 25-gu and baked chunks).
// Produces:
//   - public/models/heroes/shared-kr-ancient-reservoir-dyke.glb
//   - public/models/heroes/shared-kr-prehistoric-hut-site.glb
//   - public/models/heroes/shared-kr-stone-icehouse-monument.glb
//   - contributions/assets/shared-kr-{ancient-reservoir-dyke,prehistoric-hut-site,stone-icehouse-monument}.json
//   - scripts/regional-landmarks/reusable/prehistoric-ancient-heritage.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_prehistoric_ancient_heritage');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Korean Prehistoric & Ancient Heritage Palette (Strictly 2 Draw Calls)
// ============================================================================

const ANC_PAL = Object.freeze({
  // Dressed granite, megaliths, sluice monoliths, and icehouse vaults
  graniteBright: '#d4cec2',
  graniteLight: '#bfb8ab',
  graniteMid: '#9f988c',
  graniteDark: '#7b756b',
  graniteDeep: '#5b564e',
  basaltDark: '#3c3f44',
  plazaWarm: '#cec5b4',
  plazaGravel: '#bcb3a2',
  // Earthen dykes, berms, turf, and stratified archaeological soil
  turfShade: '#3c5429',
  turfMid: '#567038',
  turfSun: '#6f8c47',
  earthRam: '#8c7658',
  earthDark: '#695640',
  strataClay: '#a17f55',
  strataSilt: '#7c654b',
  soilDark: '#4d4135',
  // Prehistoric thatch, logs, boardwalk cedar, and stele pavilion timber
  thatchBright: '#c9a66b',
  thatchMid: '#b08b50',
  thatchDark: '#8c6b3a',
  cedarBright: '#ba844b',
  cedarLight: '#a6723e',
  cedarMid: '#86562d',
  cedarDark: '#613d20',
  walnut: '#4b3424',
  hanokDark: '#472e1a',
  plasterWarm: '#e4ddd0',
  crimson: '#963226',
  crimsonBright: '#aa3729',
  celadon: '#2f6d5a',
  ochre: '#c99b48',
  // Roof tiles and excavation shelter slate
  giwaDark: '#2f353e',
  giwaMid: '#3d4450',
  giwaRidge: '#22272f',
  giwaFascia: '#d6d0c4',
  slateRoofA: '#434952',
  slateRoofB: '#515862',
  // Matte reservoir water (emitted in BUCKET.MATTE so drawCalls stays strictly 2)
  waterDeep: '#1f4954',
  waterMid: '#2c5f6b',
  waterEdge: '#3e7480',
  reedStem: '#5d7a3c',
  reedPlume: '#b99f68',
  // Meadow trees and weeping willows
  willowBark: '#5c4e3e',
  willowShade: '#3d5c2b',
  willowMid: '#658a40',
  willowSun: '#8eb256',
  oakBark: '#59483b',
  oakShade: '#2e4a25',
  oakMid: '#4c7337',
  oakSun: '#6e9447',
  // Warm glow accents (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowSoft: '#f5d488',
  glowEmber: '#f3a44a',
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
 * Watertight closed 4-sided strut with outward CCW winding and closed end caps.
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
 * and watertight closed start/end caps (0.00 mm joint gap, 0 floating shells).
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
 * below y and terminating well inside the crown core (0 floating shells).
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
 * Grounded Weeping Willow (beodeulnamu) for reservoir embankments: welded
 * continuous tapered trunk + arched closed boughs + drooping willow foliage blobs.
 */
function addGroundedWillow(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.25, leanZ = 0.35, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.16, z];
  const pMid = [x + leanX * 0.45 * s, y + 2.20 * s, z + leanZ * 0.45 * s];
  const pTop = [x + leanX * 0.85 * s, y + 4.45 * s, z + leanZ * 0.85 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.32 * s },
      { pos: pMid, r: 0.23 * s },
      { pos: pTop, r: 0.14 * s },
    ],
    [ANC_PAL.willowBark, ANC_PAL.willowBark]
  );

  // Central arching willow crown deeply penetrated by pTop
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.65 * s, z: pTop[2],
    rx: 2.35 * s, ry: 2.05 * s, rz: 2.25 * s,
    shadeHex: ANC_PAL.willowShade, midHex: ANC_PAL.willowMid, sunHex: ANC_PAL.willowSun,
    jit: 0.09, sub: 0, flattenBottom: 0.92, seed: seed + 19,
  });

  // 2 drooping weeping curtains rooted on closed lateral boughs
  const a0 = rng() * 0.9;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const boughs = [
    { dx: 1.55, dy: 1.40, dz: 0.65, rx: 1.48, ry: 1.85, rz: 1.42 },
    { dx: -1.45, dy: 1.55, dz: -0.60, rx: 1.42, ry: 1.78, rz: 1.38 },
  ];
  for (let i = 0; i < boughs.length; i++) {
    const bg = boughs[i];
    const rx = (bg.dx * ca - bg.dz * sa) * s;
    const rz = (bg.dx * sa + bg.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + bg.dy * s, pMid[2] + rz];
    addClosedStrut(b, pMid, tip, 0.11 * s, ANC_PAL.willowBark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] - 0.15 * s, z: tip[2],
      rx: bg.rx * s, ry: bg.ry * s, rz: bg.rz * s,
      shadeHex: ANC_PAL.willowShade, midHex: ANC_PAL.willowMid, sunHex: ANC_PAL.willowSun,
      jit: 0.09, sub: 0, flattenBottom: 0.95, seed: seed + 53 + i * 31,
    });
  }
}

/**
 * Grounded Wild Korean Oak (chamnamu) for prehistoric meadow sites: welded
 * continuous tapered trunk + V-forked closed limbs + broad rounded oak foliage.
 */
function addGroundedOak(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.16, z];
  const pFork = [x + 0.08 * s, y + 2.35 * s, z - 0.06 * s];
  const pTop = [x + 0.12 * s, y + 4.30 * s, z - 0.08 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.30 * s },
      { pos: pFork, r: 0.21 * s },
      { pos: pTop, r: 0.13 * s },
    ],
    [ANC_PAL.oakBark, ANC_PAL.oakBark]
  );
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.55 * s, z: pTop[2],
    rx: 2.25 * s, ry: 1.55 * s, rz: 2.15 * s,
    shadeHex: ANC_PAL.oakShade, midHex: ANC_PAL.oakMid, sunHex: ANC_PAL.oakSun,
    jit: 0.09, sub: 0, flattenBottom: 0.72, seed: seed + 23,
  });
  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const limbs = [
    { dx: 1.40, dy: 1.55, dz: 0.55, rx: 1.55, ry: 1.15, rz: 1.48 },
    { dx: -1.35, dy: 1.48, dz: -0.52, rx: 1.48, ry: 1.10, rz: 1.42 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pFork[0] + rx, pFork[1] + lb.dy * s, pFork[2] + rz];
    addClosedStrut(b, pFork, tip, 0.105 * s, ANC_PAL.oakBark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.12 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: ANC_PAL.oakShade, midHex: ANC_PAL.oakMid, sunHex: ANC_PAL.oakSun,
      jit: 0.09, sub: 0, flattenBottom: 0.72, seed: seed + 61 + i * 29,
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
  eaveLift = 0.42, ridgeLift = 0.22,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = ANC_PAL.giwaDark,
  tileHexB = ANC_PAL.giwaMid,
  soffitHex = ANC_PAL.hanokDark,
  fasciaHex = ANC_PAL.giwaFascia,
  gableHex = ANC_PAL.plasterWarm,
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
    addClosedStrut(b, wp(gx, yPeak + 0.05, 0), wp(gx, yShTop + 0.05, sideZ0), 0.11, ANC_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yPeak + 0.05, 0), wp(gx, yShTop + 0.05, -sideZ0), 0.11, ANC_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.05, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.05, safeEaveZ), 0.12, ANC_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.05, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.05, -safeEaveZ), 0.12, ANC_PAL.giwaRidge, BUCKET.MATTE);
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
    const span = safeRidgeX - 0.12;
    const lx0 = -span + (i / 2) * (span * 2);
    const lx1 = -span + ((i + 1) / 2) * (span * 2);
    addClosedStrut(b, wp(lx0, roofTopY(lx0, 0) + 0.08, 0), wp(lx1, roofTopY(lx1, 0) + 0.08, 0), 0.14, ANC_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.36);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.24);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.18, cx + lx + 0.18, base - 0.06, chimiTop, cz - 0.18, cz + 0.18, tileHexA, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

/**
 * Watertight Closed Solid Gable Roof (matbae) along X-axis with exact
 * triangulated meshTopY / meshBotY evaluators for column & beam seating.
 */
function addClosedMatbaeRoof(b, {
  x0, x1, z0, z1,
  eaveY, ridgeY,
  roofThick = 0.34,
  tileHexA = ANC_PAL.slateRoofA,
  tileHexB = ANC_PAL.slateRoofB,
  soffitHex = ANC_PAL.walnut,
  fasciaHex = ANC_PAL.cedarMid,
  ridgeHex = ANC_PAL.giwaRidge,
} = {}) {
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
  addBox(b, x0 + 0.04, x1 - 0.04, ridgeY - 0.08, ridgeY + 0.12, cz - 0.15, cz + 0.15, ridgeHex, BUCKET.MATTE, { bottom: true });

  return { meshTopY, meshBotY };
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

function computeSeatedColTop(roof, px, pz, halfW) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-halfW, -halfW], [halfW, -halfW], [-halfW, halfW], [halfW, halfW]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
    minTop = Math.min(minTop, roof.meshTopY(px + ox, pz + oz));
  }
  const colTop = (maxSoff + minTop) * 0.5;
  if (colTop < maxSoff + 0.02 || colTop > minTop - 0.04) {
    throw new Error(`Column at (${px.toFixed(2)}, ${pz.toFixed(2)}) fails seating: maxSoff=${maxSoff.toFixed(3)}, minTop=${minTop.toFixed(3)}`);
  }
  return { colTop, maxSoff, minTop };
}

/**
 * Flush solid 3D granite/timber stairs starting directly at yBot (zero slits).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.80, steps = 4,
  dir = '+z',
  stepHex = ANC_PAL.graniteBright,
  altHex = ANC_PAL.graniteLight,
  cheekHex = ANC_PAL.graniteMid,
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
        addBox(b, cx0, cx1, yBot, yTop + 0.14, z0, z1 + (dir === '+z' ? 0.04 : 0), cheekHex, BUCKET.MATTE);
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
      addBox(b, x0 - (dir === '-x' ? 0.04 : 0), x1 + (dir === '+x' ? 0.04 : 0), yBot, yTop + 0.14, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Hanging Pavilion Lantern deeply anchored into beam/soffit (0% downward blockage).
 */
function addHangingLantern(b, { cx = 0, cz = 0, beamBotY, rodLen = 0.42, bodyH = 0.40 } = {}) {
  const rodTop = beamBotY + 0.08;
  const capTop = beamBotY - rodLen + 0.08;
  const capBot = beamBotY - rodLen;
  const glowBot = capBot - bodyH;
  addBox(b, cx - 0.038, cx + 0.038, capBot + 0.04, rodTop, cz - 0.038, cz + 0.038, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.24, cx + 0.24, capBot, capTop, cz - 0.24, cz + 0.24, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.17, cx + 0.17, glowBot, capBot + 0.02, cz - 0.17, cz + 0.17, ANC_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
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
    addBox(b, hx - 0.045, hx + 0.045, topY - 0.05, beamBotY + 0.08, z - 0.045, z + 0.045, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addBox(b, cx - hw, cx + hw, botY, topY, z - 0.075, z + 0.075, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw + 0.12, cx + hw - 0.12, botY + 0.10, topY - 0.10, z + 0.055, z + 0.105, ANC_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw + 0.28, cx + hw - 0.28, botY + 0.22, topY - 0.22, z + 0.095, z + 0.135, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
}

/**
 * Clean Korean square stone heritage lantern (banghyeong seokdeung, ~2.4 m tall).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.86 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, ANC_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.50 * s, r0: 0.40 * s, r1: 0.22 * s, sides: 4, hex: ANC_PAL.graniteMid, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.48 * s, y1: y + 1.38 * s, r0: 0.17 * s, r1: 0.15 * s, sides: 4, hex: ANC_PAL.graniteLight, capTop: false, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.36 * s, y1: y + 1.62 * s, r0: 0.21 * s, r1: 0.42 * s, sides: 4, hex: ANC_PAL.graniteBright, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.60 * s, y1: y + 2.14 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: ANC_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false, capBot: false });
  const cOff = 0.172 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.60 * s, y + 2.16 * s, mz - 0.042 * s, mz + 0.042 * s, ANC_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.24 * s, r0: 0.56 * s, r1: 0.58 * s, sides: 4, hex: ANC_PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.54 * s, r0: 0.58 * s, r1: 0.16 * s, sides: 4, hex: ANC_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.52 * s, y1: y + 2.74 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: ANC_PAL.graniteBright, capTop: false, capBot: false });
}

/**
 * Clean solid 3D Historic Stone Record Stele (giyeokbi) with embedded tablet (fl2 = 0).
 */
function addCleanHistoricStele(b, { x = 0, z = 0, y = 0, scale = 1.0 } = {}) {
  const s = scale;
  addBox(b, x - 1.15 * s, x + 1.15 * s, y, y + 0.34 * s, z - 0.98 * s, z + 0.98 * s, ANC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.82 * s, x + 0.82 * s, y + 0.32 * s, y + 0.70 * s, z - 0.68 * s, z + 0.68 * s, ANC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, x - 0.44 * s, x + 0.44 * s, y + 0.68 * s, y + 0.84 * s, z + 0.28 * s, z + 0.56 * s, ANC_PAL.glowAmber, BUCKET.GLOW);
  addTaperedBox(
    b,
    x - 0.62 * s, x + 0.62 * s, z - 0.24 * s, z + 0.24 * s,
    x - 0.50 * s, x + 0.50 * s, z - 0.19 * s, z + 0.19 * s,
    y + 0.68 * s, y + 3.08 * s, ANC_PAL.graniteLight, true, BUCKET.MATTE
  );
  addBox(b, x - 0.42 * s, x + 0.42 * s, y + 1.10 * s, y + 2.76 * s, z + 0.16 * s, z + 0.28 * s, ANC_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.28 * s, x + 0.28 * s, y + 2.42 * s, y + 2.54 * s, z + 0.25 * s, z + 0.315 * s, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.66 * s, x + 0.66 * s, y + 3.04 * s, y + 3.28 * s, z - 0.30 * s, z + 0.30 * s, ANC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.44 * s, x + 0.44 * s, y + 3.26 * s, y + 3.48 * s, z - 0.20 * s, z + 0.20 * s, ANC_PAL.graniteBright, BUCKET.MATTE);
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
      addLocalBox(b, xf, lx - 0.15, lx + 0.15, y, y + 0.40, -0.22, 0.22, ANC_PAL.graniteDark, BUCKET.MATTE);
    }
    addLocalBox(b, xf, -hl, hl, y + 0.38, y + 0.50, -0.28, 0.28, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.74;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.46, -0.24, 0.22, ANC_PAL.hanokDark, BUCKET.MATTE);
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.42, y + 0.86, -0.27, -0.19, ANC_PAL.hanokDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.21, 0.25, ANC_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.82, -0.24, -0.16, ANC_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded Low Boardwalk / Path Bollard Light embedded >= 40 mm into deck/ground.
 */
function addGroundedBollard(b, { x = 0, z = 0, y = 0, h = 0.86 } = {}) {
  addBox(b, x - 0.13, x + 0.13, y - 0.05, y + h - 0.26, z - 0.13, z + 0.13, ANC_PAL.hanokDark, BUCKET.MATTE);
  addBox(b, x - 0.10, x + 0.10, y + h - 0.28, y + h - 0.06, z - 0.10, z + 0.10, ANC_PAL.glowSoft, BUCKET.GLOW);
  addBox(b, x - 0.16, x + 0.16, y + h - 0.08, y + h, z - 0.16, z + 0.16, ANC_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Solid 3D Pavilion/Excavation Bay Railing trimmed cleanly between columns
 * (zero duplicate corner posts, >= 35 mm inset from column faces).
 */
function addBayRail(b, {
  x0, z0, x1, z1, yDeck, height = 0.78,
  railHex = ANC_PAL.cedarLight, postHex = ANC_PAL.hanokDark, accentHex = ANC_PAL.crimson,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const isX = Math.abs(dx) >= Math.abs(dz);
  const len = Math.hypot(dx, dz);
  if (len < 0.3) return;
  const nPosts = Math.max(1, Math.round(len / 1.45) - 1);
  // Strict >= 28 mm separation between top rail (+-0.080), posts (+-0.048), and mid rail (+-0.020)
  if (isX) {
    const xa = Math.min(x0, x1), xb = Math.max(x0, x1), cz = (z0 + z1) * 0.5;
    addBox(b, xa, xb, yDeck + height - 0.09, yDeck + height, cz - 0.080, cz + 0.080, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, xa, xb, yDeck + height * 0.44, yDeck + height * 0.56, cz - 0.020, cz + 0.020, accentHex, BUCKET.MATTE, { bottom: true });
    for (let i = 1; i <= nPosts; i++) {
      const px = xa + (i / (nPosts + 1)) * (xb - xa);
      addBox(b, px - 0.048, px + 0.048, yDeck - 0.02, yDeck + height - 0.06, cz - 0.048, cz + 0.048, postHex, BUCKET.MATTE);
    }
  } else {
    const za = Math.min(z0, z1), zb = Math.max(z0, z1), cx = (x0 + x1) * 0.5;
    addBox(b, cx - 0.080, cx + 0.080, yDeck + height - 0.09, yDeck + height, za, zb, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, cx - 0.020, cx + 0.020, yDeck + height * 0.44, yDeck + height * 0.56, za, zb, accentHex, BUCKET.MATTE, { bottom: true });
    for (let i = 1; i <= nPosts; i++) {
      const pz = za + (i / (nPosts + 1)) * (zb - za);
      addBox(b, cx - 0.048, cx + 0.048, yDeck - 0.02, yDeck + height - 0.06, pz - 0.048, pz + 0.048, postHex, BUCKET.MATTE);
    }
  }
}

/**
 * Watertight Welded Conical/Ovoid Prehistoric Pit-Dwelling (Umjip):
 * Single welded multi-ring thatch cone embedded below ground + solid stone/earth
 * rim + solid smoke-cap on embedded posts + grounded A-frame timber doorway
 * with warm glowing ember interior (0 floating shells, fl2 = 0).
 */
function addPrehistoricPitHut(b, {
  cx = 0, cz = 0, y = 0, rBase = 4.2, h = 5.2, doorDir = '+z',
} = {}) {
  const sides = 8;
  const off = Math.PI / sides;

  // 1) Grounded compacted earth/fieldstone collar bank seated flush below y = 0
  // Outer collar stands >= 220 mm clear of lower thatch ring to prevent sloped-face Z-fighting
  addPolyFrustum(b, {
    cx, cz, y0: y - 0.06, y1: y + 0.52,
    r0: rBase + 0.46, r1: rBase + 0.28, sides, angleOff: off,
    hex: ANC_PAL.earthDark, altHex: ANC_PAL.graniteDark, capTop: true, capBot: false,
  });

  // 2) Single welded multi-ring conical/ovoid reed thatch roof (exact shared ring vertices!)
  const ringSpecs = [
    { fracY: 0.0, r: rBase + 0.04, yAbs: y + 0.42 },
    { fracY: 0.28, r: rBase * 0.84, yAbs: y + h * 0.34 },
    { fracY: 0.58, r: rBase * 0.54, yAbs: y + h * 0.64 },
    { fracY: 0.86, r: rBase * 0.22, yAbs: y + h * 0.88 },
  ];
  const ringHex = [ANC_PAL.thatchDark, ANC_PAL.thatchMid, ANC_PAL.thatchBright];
  const rings = ringSpecs.map(sp => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = off + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * sp.r, sp.yAbs, cz + Math.sin(a) * sp.r]);
    }
    return pts;
  });
  for (let k = 0; k < rings.length - 1; k++) {
    const bot = rings[k];
    const top = rings[k + 1];
    const hexA = ringHex[k];
    const hexB = k === 0 ? ANC_PAL.thatchMid : ANC_PAL.thatchDark;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushQuad(BUCKET.MATTE, bot[j], bot[i], top[i], top[j], i % 2 === 0 ? hexA : hexB);
    }
  }
  // Close top thatch cone solidly to apex (zero open hole!)
  const topRing = rings[rings.length - 1];
  const apexPt = [cx, y + h - 0.16, cz];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushTri(BUCKET.MATTE, topRing[j], topRing[i], apexPt, ANC_PAL.thatchBright);
  }
  // Close bottom rim solidly inside earth bank so the shell is 100% closed manifold
  const botRing = rings[0];
  const botCtr = [cx, y + 0.40, cz];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushTri(BUCKET.MATTE, botCtr, botRing[i], botRing[j], ANC_PAL.earthDark, [0, -1, 0]);
  }

  // 3) Conical Reed Smoke-Vent Cap supported by 3 solid timber posts deeply embedded >= 120 mm
  const capBaseY = y + h - 0.44;
  const capTopY = y + h + 0.10;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.35;
    const px = cx + Math.cos(a) * 0.36;
    const pz = cz + Math.sin(a) * 0.36;
    addClosedStrut(b, [px, y + h - 0.88, pz], [px, capBaseY + 0.14, pz], 0.065, ANC_PAL.walnut, BUCKET.MATTE);
  }
  addPolyFrustum(b, {
    cx, cz, y0: capBaseY, y1: capTopY,
    r0: 0.88, r1: 0.0, sides: 6,
    hex: ANC_PAL.thatchDark, altHex: ANC_PAL.cedarDark, capTop: false, capBot: true,
  });

  // 4) Grounded Timber A-Frame Doorway facing central hearth (embedded >= 0.65 m into hut)
  const dirAngle = doorDir === '+x' ? Math.PI * 0.5 : doorDir === '-z' ? Math.PI : doorDir === '-x' ? -Math.PI * 0.5 : 0;
  const xf = makeLocalXf(cx, cz, dirAngle);
  const doorFrontZ = rBase + 0.42;
  const doorBackZ = rBase - 0.95;
  const doorW = Math.min(1.18, rBase * 0.30);
  const doorH = Math.min(2.05, h * 0.42);

  // Solid timber entry vestibule body embedded deeply into thatch cone
  addLocalBox(b, xf, -doorW, doorW, y - 0.04, y + doorH, doorBackZ, doorFrontZ - 0.16, ANC_PAL.cedarDark, BUCKET.MATTE);
  // Dark recessed doorway shadow + warm interior hearth glow (>= 30 mm proud/separated)
  addLocalBox(b, xf, -doorW + 0.24, doorW - 0.24, y + 0.04, y + doorH - 0.24, doorFrontZ - 0.22, doorFrontZ - 0.10, ANC_PAL.basaltDark, BUCKET.MATTE);
  addLocalBox(b, xf, -doorW + 0.44, doorW - 0.44, y + 0.26, y + doorH - 0.48, doorFrontZ - 0.13, doorFrontZ - 0.055, ANC_PAL.glowEmber, BUCKET.GLOW);
  // Sloped thatch vestibule gable roof over the doorway
  addLocalBox(b, xf, -doorW - 0.18, doorW + 0.18, y + doorH - 0.06, y + doorH + 0.22, doorBackZ - 0.12, doorFrontZ + 0.06, ANC_PAL.thatchMid, BUCKET.MATTE, { bottom: true });
  // Grounded A-frame log rafters rooted below y = 0 and crossing cleanly at ridge apex
  const pApex = xf(0, y + doorH + 0.56, doorFrontZ + 0.02);
  const pLeftFoot = xf(-doorW - 0.32, y - 0.08, doorFrontZ + 0.02);
  const pRightFoot = xf(doorW + 0.32, y - 0.08, doorFrontZ + 0.02);
  const pRidgeBack = xf(0, y + doorH + 0.48, doorBackZ - 0.35);
  addClosedStrut(b, pLeftFoot, pApex, 0.10, ANC_PAL.walnut, BUCKET.MATTE);
  addClosedStrut(b, pRightFoot, pApex, 0.10, ANC_PAL.walnut, BUCKET.MATTE);
  addClosedStrut(b, pApex, pRidgeBack, 0.10, ANC_PAL.walnut, BUCKET.MATTE);
  // Threshold log step seated flush at y = 0.0
  addLocalBox(b, xf, -doorW - 0.10, doorW + 0.10, y, y + 0.16, doorFrontZ - 0.14, doorFrontZ + 0.32, ANC_PAL.graniteMid, BUCKET.MATTE);
}

/**
 * Watertight Welded Barrel-Vaulted Grass-Bermed Seokbinggo Mound oriented along Z-axis.
 * Extrudes a 7-point arch cross-section cleanly from z0 to z1 with sloped front/rear
 * earthen cheeks and closed bottom cap embedded >= 150 mm into granite retaining wall.
 */
function addBarrelBerm(b, {
  cx = -6.5, z0 = -10.8, z1 = 0.6,
  yBase = 1.25, yPeak = 5.45,
  halfW = 6.9,
} = {}) {
  const prof = [
    [-halfW, yBase],
    [-halfW * 0.88, yBase + (yPeak - yBase) * 0.42],
    [-halfW * 0.54, yBase + (yPeak - yBase) * 0.82],
    [0, yPeak],
    [halfW * 0.54, yBase + (yPeak - yBase) * 0.82],
    [halfW * 0.88, yBase + (yPeak - yBase) * 0.42],
    [halfW, yBase],
  ];
  const n = prof.length;
  const zStations = [
    { z: z0, sx: 0.78, sy: 0.78 },
    { z: z0 + 1.4, sx: 1.0, sy: 1.0 },
    { z: (z0 + z1) * 0.5, sx: 1.0, sy: 1.0 },
    { z: z1 - 1.1, sx: 1.0, sy: 1.0 },
    { z: z1, sx: 0.88, sy: 0.90 },
  ];
  const rings = zStations.map(st =>
    prof.map(([px, py]) => [
      cx + px * st.sx,
      yBase + (py - yBase) * st.sy,
      st.z,
    ])
  );

  // Extruded arched flanks (outward CCW normals)
  const bandHex = [ANC_PAL.turfShade, ANC_PAL.turfMid, ANC_PAL.turfSun, ANC_PAL.turfSun, ANC_PAL.turfMid, ANC_PAL.turfShade];
  for (let k = 0; k < rings.length - 1; k++) {
    const r0 = rings[k];
    const r1 = rings[k + 1];
    for (let i = 0; i < n - 1; i++) {
      // Outward normal: r0[i] -> r1[i] -> r1[i+1] -> r0[i+1]
      b.pushQuad(BUCKET.MATTE, r0[i], r1[i], r1[i + 1], r0[i + 1], bandHex[i]);
    }
    // Bottom base closure quad (-Y normal)
    b.pushQuad(BUCKET.MATTE, r0[0], r0[n - 1], r1[n - 1], r1[0], ANC_PAL.earthDark);
  }

  // Front (+Z) and Back (-Z) fan caps from lower center point (strictly outward CCW)
  const frontRing = rings[rings.length - 1];
  const frontCtr = [cx, yBase, z1];
  for (let i = 0; i < n - 1; i++) {
    b.pushTri(BUCKET.MATTE, frontCtr, frontRing[i + 1], frontRing[i], ANC_PAL.turfMid);
  }
  const backRing = rings[0];
  const backCtr = [cx, yBase, z0];
  for (let i = 0; i < n - 1; i++) {
    b.pushTri(BUCKET.MATTE, backCtr, backRing[i], backRing[i + 1], ANC_PAL.turfShade);
  }
}

// ============================================================================
// Archetype 1: shared-kr-ancient-reservoir-dyke.glb
// Ancient Korean Monumental Earthen Reservoir Dyke, Twin Granite Sluice Monoliths,
// Single Matte Reed-Water Basin, Timber Archaeological Boardwalk & Weeping Willows
// Footprint: 44.0 x 34.0 m | Peak: ~8.4 m | Retaining Skirt: minY = -7.00 m
// ============================================================================

function buildAncientReservoirDyke() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.95, 0.78, 0.44],
    seed: 8101,
  });

  // 1) Broad Archaeological Site Plinth & Deep Retaining Skirt (44.0 x 34.0 m, minY = -7.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -16.4, z1: 16.4,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: ANC_PAL.turfMid,
    sideHex: ANC_PAL.graniteDark,
    copingHex: ANC_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded 3D dressed-stone south entrance plaza & central sluice channel apron (y = 0.0..0.045)
  addBox(b, -18.8, 18.8, 0.0, 0.045, 12.24, 15.8, ANC_PAL.plazaWarm, BUCKET.MATTE);
  addBox(b, -2.50, 2.50, 0.0, 0.055, -14.8, 1.76, ANC_PAL.graniteLight, BUCKET.MATTE);
  // Central sluice stone sill threshold embedded in channel apron (60 mm clear of pier inner faces)
  addBox(b, -2.24, 2.24, 0.04, 0.14, -7.6, -6.4, ANC_PAL.graniteMid, BUCKET.MATTE);

  // 2) Sweeping Grassy Rammed-Earth Embankment Dyke (West & East wings; central sluice open!)
  // Embankment inner ends stop at x = +-4.45 (embedded 150 mm inside granite piers at +-4.30)
  for (const sx of [-1, 1]) {
    const ex0 = sx < 0 ? -20.8 : 4.25;
    const ex1 = sx < 0 ? -4.25 : 20.8;
    const topX0 = sx < 0 ? -19.2 : 4.65;
    const topX1 = sx < 0 ? -4.65 : 19.2;
    // Lower rammed-earth battered embankment core (y = 0.0..1.45 m)
    addTaperedBox(
      b,
      ex0, ex1, -12.0, -2.6,
      ex0 + (sx < 0 ? 0.65 : 0.15), ex1 - (sx < 0 ? 0.15 : 0.65), -11.2, -3.4,
      0.0, 1.45, ANC_PAL.earthRam, true, BUCKET.MATTE
    );
    // Upper grassy dyke slope rising cleanly from lower core top (y = 1.45) to crest walk at y = 5.20 m
    addTaperedBox(
      b,
      ex0 + (sx < 0 ? 0.65 : 0.15), ex1 - (sx < 0 ? 0.15 : 0.65), -11.2, -3.4,
      topX0, topX1, -8.55, -6.05,
      1.45, 5.20, ANC_PAL.turfSun, true, BUCKET.MATTE
    );
    // Dressed granite toe revetment courses along south dyke face (clear of wing-walls)
    const revX0 = sx < 0 ? -19.8 : 5.1;
    const revX1 = sx < 0 ? -5.1 : 19.8;
    addBox(b, revX0, revX1, 0.0, 0.92, -2.85, -2.25, ANC_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, revX0 + 0.20, revX1 - 0.20, 0.88, 1.24, -3.05, -2.42, ANC_PAL.graniteMid, BUCKET.MATTE);
  }

  // 3) Monumental Twin Vertical Granite Sluice-Gate Monolith Pillars (Sugeo) & Stepped Wing-Walls
  // Matches coll [-4.4, -2.2, -9.5, -4.5, 6.4] and [2.2, 4.4, -9.5, -4.5, 6.4]
  for (const sx of [-1, 1]) {
    const px0 = sx < 0 ? -4.40 : 2.30;
    const px1 = sx < 0 ? -2.30 : 4.40;
    // Main cyclopean granite abutment pier
    addBox(b, px0, px1, 0.0, 4.45, -9.5, -4.5, ANC_PAL.graniteMid, BUCKET.MATTE);
    // Stone coping cornice band (>= 35 mm proud on all sides)
    addBox(b, px0 - 0.12, px1 + 0.12, 4.38, 4.66, -9.62, -4.38, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

    // Towering Byeokgolje vertical granite sluice monolith slab (y = 4.60..6.40 m)
    const mx0 = sx < 0 ? -3.65 : 2.52;
    const mx1 = sx < 0 ? -2.52 : 3.65;
    addTaperedBox(
      b,
      mx0, mx1, -7.85, -6.15,
      mx0 + 0.08, mx1 - 0.08, -7.72, -6.28,
      4.58, 6.40, ANC_PAL.graniteLight, true, BUCKET.MATTE
    );
    // Twin vertical stone groove-cheek ribs on channel-facing side (>= 40 mm proud, 0 Z-fighting)
    const ribX0 = sx < 0 ? -2.56 : 2.40;
    const ribX1 = sx < 0 ? -2.40 : 2.56;
    addBox(b, ribX0, ribX1, 0.0, 6.18, -7.65, -7.28, ANC_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, ribX0, ribX1, 0.0, 6.18, -6.72, -6.35, ANC_PAL.graniteDark, BUCKET.MATTE);

    // Stepped granite wing-walls flaring South (+Z) and North (-Z) from abutment pier
    const wx0 = sx < 0 ? -4.30 : 2.40;
    const wx1 = sx < 0 ? -2.40 : 4.30;
    addBox(b, wx0, wx1, 0.0, 2.95, -4.54, -3.20, ANC_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, wx0 + 0.12, wx1 - 0.12, 0.0, 1.65, -3.24, -1.95, ANC_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx0, wx1, 0.0, 2.95, -10.85, -9.46, ANC_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, wx0 + 0.12, wx1 - 0.12, 0.0, 1.65, -12.10, -10.81, ANC_PAL.graniteMid, BUCKET.MATTE);
  }

  // 4) Shallow Matte Reed-Water Reservoir Basin (BUCKET.MATTE, strictly 0 stacked water layers!)
  // Bounded cleanly by 4 non-overlapping granite basin rim walls at x: -18.6..18.6, z: 1.8..12.2
  const bX0 = -18.6;
  const bX1 = 18.6;
  const bZ0 = 1.8;
  const bZ1 = 12.2;
  const curbW = 0.56;
  const curbH = 0.44;
  // North and South curbs with open central bridge channel at x: -2.2..2.2
  addBox(b, bX0, -2.20, 0.0, curbH, bZ0, bZ0 + curbW, ANC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 2.20, bX1, 0.0, curbH, bZ0, bZ0 + curbW, ANC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, bX0, -2.20, 0.0, curbH, bZ1 - curbW, bZ1, ANC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 2.20, bX1, 0.0, curbH, bZ1 - curbW, bZ1, ANC_PAL.graniteMid, BUCKET.MATTE);
  // West and East basin curbs
  addBox(b, bX0, bX0 + curbW, 0.0, curbH, bZ0 + curbW, bZ1 - curbW, ANC_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, bX1 - curbW, bX1, 0.0, curbH, bZ0 + curbW, bZ1 - curbW, ANC_PAL.graniteLight, BUCKET.MATTE);
  // Subtle recessed basin stone lip beneath central bridge opening (40 mm inset from curb Z faces)
  addBox(b, -2.24, 2.24, 0.0, 0.30, bZ0 + 0.04, bZ0 + curbW - 0.04, ANC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.24, 2.24, 0.0, 0.30, bZ1 - curbW + 0.04, bZ1 - 0.04, ANC_PAL.graniteDark, BUCKET.MATTE);

  // Grounded non-overlapping solid matte water slabs from y = 0.0 to y = 0.26 m
  // Outer edges embed >= 40 mm into granite curbs & bridge lips -> 0 hovering sheets, 0.000 m^2 occlusion!
  const waterY = 0.26;
  const wX0 = bX0 + curbW - 0.04;
  const wX1 = bX1 - curbW + 0.04;
  const wZ0 = bZ0 + curbW - 0.08;
  const wZ1 = bZ1 - curbW + 0.08;
  const wZMidA = 4.2;
  const wZMidB = 9.8;
  // 3 clean non-overlapping grounded east-west slabs (North edge -> Deep center -> South edge)
  addBox(b, wX0, wX1, 0.0, waterY, wZ0, wZMidA, ANC_PAL.waterEdge, BUCKET.MATTE);
  addBox(b, wX0, wX1, 0.0, waterY, wZMidA, wZMidB, ANC_PAL.waterDeep, BUCKET.MATTE);
  addBox(b, wX0, wX1, 0.0, waterY, wZMidB, wZ1, ANC_PAL.waterMid, BUCKET.MATTE);

  // Solid 3D Reed Clusters rooted at y = 0.0 rising cleanly through basin corners
  const reedClusters = [
    [-16.2, 3.6], [-16.4, 10.6],
    [16.2, 3.6], [16.4, 10.6],
    [-8.6, 3.4], [8.6, 3.4],
  ];
  for (let i = 0; i < reedClusters.length; i++) {
    const [rx, rz] = reedClusters[i];
    addPolyFrustum(b, {
      cx: rx, cz: rz, y0: 0.0, y1: 0.34,
      r0: 0.56, r1: 0.44, sides: 5, hex: ANC_PAL.turfShade, capTop: true, capBot: false,
    });
    for (const [ox, oz, rh] of [[-0.16, -0.08, 1.32], [0.16, 0.10, 1.22]]) {
      addPolyFrustum(b, {
        cx: rx + ox, cz: rz + oz, y0: 0.20, y1: rh - 0.14,
        r0: 0.055, r1: 0.022, sides: 4, hex: ANC_PAL.reedStem, capTop: true, capBot: false,
      });
      addPolyFrustum(b, {
        cx: rx + ox, cz: rz + oz, y0: rh - 0.16, y1: rh + 0.18,
        r0: 0.065, r1: 0.032, sides: 4, angleOff: 0, hex: ANC_PAL.reedPlume, capTop: true, capBot: true,
      });
    }
  }

  // 5) Timber Archaeological Viewing Boardwalk Deck & Grounded Bollards
  // Deck sits cleanly at y = 0.68..0.82 m (420 mm above waterY = 0.26 m -> zero Z-fighting!)
  const deckBot = 0.68;
  const deckTop = 0.82;
  // East-West scenic boardwalk across water (split cleanly at central bridge x: -2.1..2.1 -> zero overlap!)
  addBox(b, -18.8, -2.10, deckBot, deckTop, 6.2, 8.8, ANC_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addBox(b, 2.10, 18.8, deckBot, deckTop, 6.2, 8.8, ANC_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // North-South central causeway bridge connecting south entrance plaza through sluice gate
  addBox(b, -2.10, 2.10, deckBot, deckTop, 1.4, 12.6, ANC_PAL.cedarBright, BUCKET.MATTE, { bottom: true });

  // Solid timber support pilings rooted at y = 0.0 embedding 40 mm into deck soffit
  for (const px of [-17.2, -10.8, -4.4, 4.4, 10.8, 17.2]) {
    for (const pz of [6.5, 8.5]) {
      addBox(b, px - 0.14, px + 0.14, 0.0, deckBot + 0.04, pz - 0.14, pz + 0.14, ANC_PAL.hanokDark, BUCKET.MATTE);
    }
  }
  for (const pz of [2.9, 5.2, 9.8, 11.2]) {
    for (const px of [-1.75, 1.75]) {
      addBox(b, px - 0.14, px + 0.14, 0.0, deckBot + 0.04, pz - 0.14, pz + 0.14, ANC_PAL.hanokDark, BUCKET.MATTE);
    }
  }

  // Low timber curb beams along boardwalk edges (>= 50 mm inset from deck outer Z edges)
  for (const [xa, xb] of [[-18.6, -2.25], [2.25, 18.6]]) {
    addBox(b, xa, xb, deckTop - 0.02, deckTop + 0.14, 6.26, 6.42, ANC_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, xa, xb, deckTop - 0.02, deckTop + 0.14, 8.58, 8.74, ANC_PAL.cedarDark, BUCKET.MATTE);
  }

  // Flush grounded approach stairs at all 4 boardwalk landings (zero slits at y = 0.0!)
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: 12.6, z1: 14.0, yBot: 0.0, yTop: deckTop, steps: 4,
    dir: '+z', stepHex: ANC_PAL.cedarLight, altHex: ANC_PAL.cedarMid, cheekHex: ANC_PAL.hanokDark,
  });
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: 0.0, z1: 1.4, yBot: 0.0, yTop: deckTop, steps: 4,
    dir: '-z', stepHex: ANC_PAL.cedarLight, altHex: ANC_PAL.cedarMid, cheekHex: ANC_PAL.hanokDark,
  });
  addFlushStairs(b, {
    x0: -20.1, x1: -18.8, z0: 6.3, z1: 8.7, yBot: 0.0, yTop: deckTop, steps: 4,
    dir: '-x', stepHex: ANC_PAL.cedarLight, altHex: ANC_PAL.cedarMid, cheekHex: ANC_PAL.hanokDark,
  });
  addFlushStairs(b, {
    x0: 18.8, x1: 20.1, z0: 6.3, z1: 8.7, yBot: 0.0, yTop: deckTop, steps: 4,
    dir: '+x', stepHex: ANC_PAL.cedarLight, altHex: ANC_PAL.cedarMid, cheekHex: ANC_PAL.hanokDark,
  });

  // Warm Grounded Heritage Bollard Lights along boardwalk & sluice entrance (>= 60 mm clear of curbs)
  for (const [bx, bz, by] of [
    [-13.5, 8.32, deckTop], [-6.5, 8.32, deckTop], [6.5, 8.32, deckTop], [13.5, 8.32, deckTop],
    [-1.80, 2.2, deckTop], [1.80, 2.2, deckTop],
  ]) {
    addGroundedBollard(b, { x: bx, z: bz, y: by, h: 0.86 });
  }

  // 6) Historic Stone Record Stele (Byeokgolje Jungsubi, matches coll [12.4, 15.2, 12.4, 15.2, 3.6])
  addCleanHistoricStele(b, { x: 13.8, z: 13.8, y: 0.0, scale: 1.02 });
  addCleanBench(b, { x: -7.5, z: 14.0, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  addCleanBench(b, { x: 7.5, z: 14.0, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });

  // 7) Lush Weeping Willows (beodeulnamu) flanking embankment & waterfront (peaking ~8.28 m)
  addGroundedWillow(b, { x: -16.8, z: -13.6, y: 0.0, scale: 1.20, leanX: 0.30, leanZ: 0.25, seed: 8117 });
  addGroundedWillow(b, { x: 16.8, z: -13.6, y: 0.0, scale: 1.14, leanX: -0.28, leanZ: 0.25, seed: 8131 });
  addGroundedWillow(b, { x: -15.8, z: 13.8, y: 0.0, scale: 1.06, leanX: 0.24, leanZ: -0.22, seed: 8149 });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-prehistoric-hut-site.glb
// Prehistoric Paleolithic / Neolithic / Bronze Age Archaeological Site:
// 3 Conical Pit-Dwellings (Umjip), Central Stone Hearth Ring, Timber & Slate
// Excavation Shelter Pavilion, Standing Granite Menhir & Oak/Pine Meadow
// Footprint: 40.0 x 34.0 m | Peak: ~7.8 m | Retaining Skirt: minY = -7.00 m
// ============================================================================

function buildPrehistoricHutSite() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.96, 0.72, 0.36],
    seed: 8201,
  });

  // 1) Meadow Archaeological Park Plinth & Deep Skirt (40.0 x 34.0 m, minY = -7.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -16.4, z1: 16.4,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: ANC_PAL.turfMid,
    sideHex: ANC_PAL.graniteDark,
    copingHex: ANC_PAL.earthDark,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded 3D compacted-earth village trails seated flush at y = 0.0 (non-overlapping at z = 5.8)
  addBox(b, -3.4, 1.4, 0.0, 0.035, 5.8, 15.6, ANC_PAL.plazaWarm, BUCKET.MATTE);
  addBox(b, -4.8, 5.2, 0.0, 0.035, -1.6, 5.8, ANC_PAL.plazaGravel, BUCKET.MATTE);

  // 2) Cluster of 3 Conical Thatched Prehistoric Pit-Dwellings (Umjip)
  // Large main pit-hut (coll [-14.5, -5.5, -10.5, -1.5, 5.4])
  addPrehistoricPitHut(b, { cx: -10.0, cz: -6.0, y: 0.0, rBase: 4.15, h: 5.30, doorDir: '+x' });
  // Medium SW pit-hut (coll [-13.5, -6.5, 3.0, 10.0, 4.6])
  addPrehistoricPitHut(b, { cx: -10.0, cz: 6.5, y: 0.0, rBase: 3.15, h: 4.50, doorDir: '+x' });
  // Small north kin/storage pit-hut (coll [-3.6, 2.0, -14.0, -8.4, 3.8])
  addPrehistoricPitHut(b, { cx: -0.8, cz: -11.2, y: 0.0, rBase: 2.45, h: 3.70, doorDir: '+z' });

  // 3) Central Stone Hearth Ring with Warm Glowing Ember Bed (open walkable plaza)
  const hCx = -1.2;
  const hCz = 2.2;
  addPolyFrustum(b, {
    cx: hCx, cz: hCz, y0: 0.0, y1: 0.08,
    r0: 2.35, r1: 2.20, sides: 8, hex: ANC_PAL.earthRam, capTop: true, capBot: false,
  });
  // Glowing charcoal/ember mound seated at center of hearth
  addPolyFrustum(b, {
    cx: hCx, cz: hCz, y0: 0.05, y1: 0.30,
    r0: 0.86, r1: 0.42, sides: 6, hex: ANC_PAL.glowEmber, bucket: BUCKET.GLOW, capTop: true, capBot: false,
  });
  // Crossed charred firewood logs seated directly on the ember mound
  addClosedStrut(b, [hCx - 0.65, 0.24, hCz - 0.25], [hCx + 0.62, 0.34, hCz + 0.28], 0.085, ANC_PAL.walnut, BUCKET.MATTE);
  addClosedStrut(b, [hCx - 0.30, 0.34, hCz + 0.58], [hCx + 0.34, 0.24, hCz - 0.56], 0.085, ANC_PAL.walnut, BUCKET.MATTE);
  // Ring of 6 rounded granite hearth boulders seated solidly into the earth disc
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = hCx + Math.cos(a) * 1.24;
    const sz = hCz + Math.sin(a) * 1.24;
    addPolyFrustum(b, {
      cx: sx, cz: sz, y0: 0.02, y1: 0.38 + (i % 2) * 0.06,
      r0: 0.34, r1: 0.24, sides: 5,
      hex: i % 2 === 0 ? ANC_PAL.graniteMid : ANC_PAL.graniteDark, capTop: true, capBot: false,
    });
  }

  // 4) Open Timber-and-Slate Archaeological Excavation Shelter Pavilion
  // Matches coll [4.5, 16.5, -9.5, 1.5, 5.8]
  const shX0 = 4.6;
  const shX1 = 16.4;
  const shZ0 = -9.4;
  const shZ1 = 1.4;
  const shYDeck = 0.36;

  // Perimeter dressed-stone excavation platform framing stratified archaeological trench
  addBox(b, shX0 + 0.4, shX1 - 0.4, 0.0, shYDeck, shZ0 + 0.4, shZ1 - 0.4, ANC_PAL.graniteMid, BUCKET.MATTE);
  // Stratified excavation soil blocks & exposed ancient hearth/posthole stones seated on platform
  addBox(b, 6.2, 14.8, shYDeck - 0.02, shYDeck + 0.14, -7.8, -0.2, ANC_PAL.strataSilt, BUCKET.MATTE);
  addBox(b, 6.8, 14.2, shYDeck + 0.12, shYDeck + 0.26, -7.2, -0.8, ANC_PAL.strataClay, BUCKET.MATTE);
  addBox(b, 7.6, 13.4, shYDeck + 0.24, shYDeck + 0.36, -6.4, -1.6, ANC_PAL.earthRam, BUCKET.MATTE);
  // Exposed prehistoric foundation boulders inside excavation pit
  for (const [bx, bz, br, bh] of [
    [8.8, -5.2, 0.46, 0.38], [10.6, -4.4, 0.52, 0.44], [12.1, -3.1, 0.44, 0.36],
    [9.4, -2.8, 0.38, 0.32], [11.8, -5.4, 0.40, 0.34],
  ]) {
    addPolyFrustum(b, {
      cx: bx, cz: bz, y0: shYDeck + 0.24, y1: shYDeck + 0.24 + bh,
      r0: br, r1: br * 0.72, sides: 6, hex: ANC_PAL.graniteLight, capTop: true, capBot: false,
    });
  }

  // Watertight Closed Slate Gable Roof (matbae, ridge along X-axis, peak 5.80 m)
  const shRoof = addClosedMatbaeRoof(b, {
    x0: shX0, x1: shX1, z0: shZ0, z1: shZ1,
    eaveY: 3.45, ridgeY: 5.68, roofThick: 0.34,
    tileHexA: ANC_PAL.slateRoofA, tileHexB: ANC_PAL.slateRoofB,
    soffitHex: ANC_PAL.walnut, fasciaHex: ANC_PAL.cedarMid, ridgeHex: ANC_PAL.giwaRidge,
  });

  // 8 Heavy Log Columns seated cleanly at all 4 corners inside shRoof.meshBotY .. shRoof.meshTopY
  const colXs = [5.6, 8.87, 12.13, 15.4];
  const colZs = [-8.1, 0.1];
  const colHalf = 0.15;
  let minColTop = Infinity;
  for (const px of colXs) {
    for (const pz of colZs) {
      const { colTop } = computeSeatedColTop(shRoof, px, pz, colHalf);
      minColTop = Math.min(minColTop, colTop);
      addBox(b, px - 0.24, px + 0.24, shYDeck - 0.04, shYDeck + 0.22, pz - 0.24, pz + 0.24, ANC_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, px - colHalf, px + colHalf, shYDeck + 0.18, colTop, pz - colHalf, pz + colHalf, ANC_PAL.cedarDark, BUCKET.MATTE);
    }
  }
  // Longitudinal timber tie beams inset >= 35 mm from column outer faces + warm work lanterns
  const beamTop = Math.min(minColTop - 0.08, minRoofTopOverRect(shRoof, 5.6, 15.4, -0.02, 0.22) - 0.12);
  for (const pz of colZs) {
    addBox(b, 5.6, 15.4, beamTop - 0.28, beamTop, pz - 0.105, pz + 0.105, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  // Cross tie beams at x = 5.6 and 15.4 spanning between north/south columns
  for (const px of [5.6, 15.4]) {
    addBox(b, px - 0.105, px + 0.105, beamTop - 0.28, beamTop, -7.94, -0.06, ANC_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  // Warm hanging archaeological shelter lanterns suspended from ridge soffit (0% blockage)
  const ridgeSoff = shRoof.meshBotY(10.5, -4.0);
  addHangingLantern(b, { cx: 8.6, cz: -4.0, beamBotY: ridgeSoff, rodLen: 1.35, bodyH: 0.42 });
  addHangingLantern(b, { cx: 12.4, cz: -4.0, beamBotY: ridgeSoff, rodLen: 1.35, bodyH: 0.42 });

  // Low timber viewing railings trimmed cleanly between shelter columns (zero duplicate corner posts!)
  for (let i = 0; i < colXs.length - 1; i++) {
    addBayRail(b, { x0: colXs[i] + 0.18, z0: 0.1, x1: colXs[i + 1] - 0.18, z1: 0.1, yDeck: shYDeck, height: 0.78, accentHex: ANC_PAL.cedarMid });
    addBayRail(b, { x0: colXs[i] + 0.18, z0: -8.1, x1: colXs[i + 1] - 0.18, z1: -8.1, yDeck: shYDeck, height: 0.78, accentHex: ANC_PAL.cedarMid });
  }
  addBayRail(b, { x0: 5.6, z0: -7.92, x1: 5.6, z1: -0.08, yDeck: shYDeck, height: 0.78, accentHex: ANC_PAL.cedarMid });

  // 5) Standing Granite Megalith Menhir (Seondol, matches coll [8.8, 11.6, 5.8, 8.6, 4.0])
  const mCx = 10.2;
  const mCz = 7.2;
  addPolyFrustum(b, {
    cx: mCx, cz: mCz, y0: 0.0, y1: 0.34,
    r0: 1.48, r1: 1.24, sides: 7, hex: ANC_PAL.graniteDark, capTop: true, capBot: false,
  });
  // Towering tapering weathered monolith slab rooted below y = 0.0 rising to 3.98 m
  addTaperedBox(
    b,
    mCx - 0.72, mCx + 0.72, mCz - 0.44, mCz + 0.44,
    mCx - 0.36, mCx + 0.38, mCz - 0.24, mCz + 0.22,
    -0.04, 3.68, ANC_PAL.graniteMid, true, BUCKET.MATTE
  );
  addTaperedBox(
    b,
    mCx - 0.36, mCx + 0.38, mCz - 0.24, mCz + 0.22,
    mCx - 0.14, mCx + 0.18, mCz - 0.10, mCz + 0.08,
    3.64, 3.98, ANC_PAL.graniteLight, true, BUCKET.MATTE
  );
  // Flanking seated fieldstone boulders
  addPolyFrustum(b, { cx: mCx - 1.05, cz: mCz + 0.65, y0: 0.0, y1: 0.72, r0: 0.54, r1: 0.34, sides: 5, hex: ANC_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: mCx + 1.12, cz: mCz - 0.45, y0: 0.0, y1: 0.84, r0: 0.58, r1: 0.38, sides: 5, hex: ANC_PAL.graniteDark, capTop: true, capBot: false });

  // 6) Interpretive Archaeological Stone Marker & Trail Bollards / Benches
  const iCx = 4.2;
  const iCz = 11.4;
  addBox(b, iCx - 0.96, iCx + 0.96, 0.0, 0.32, iCz - 0.56, iCz + 0.56, ANC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, iCx - 0.78, iCx + 0.78, 0.28, 1.88, iCz - 0.20, iCz + 0.20, ANC_PAL.graniteLight, BUCKET.MATTE);
  // Embedded dark interpretive panel + ochre title band (>= 30 mm proud, fl2 = 0)
  addBox(b, iCx - 0.62, iCx + 0.62, 0.64, 1.66, iCz + 0.16, iCz + 0.26, ANC_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, iCx - 0.46, iCx + 0.46, 1.44, 1.56, iCz + 0.24, iCz + 0.30, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, iCx - 0.52, iCx + 0.52, 1.84, 1.98, iCz - 0.12, iCz + 0.28, ANC_PAL.glowAmber, BUCKET.GLOW);
  addBox(b, iCx - 0.88, iCx + 0.88, 1.96, 2.14, iCz - 0.32, iCz + 0.34, ANC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });

  addGroundedBollard(b, { x: -3.2, z: 12.2, y: 0.0, h: 0.88 });
  addGroundedBollard(b, { x: 1.4, z: 12.2, y: 0.0, h: 0.88 });
  addCleanBench(b, { x: -5.4, z: 13.6, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });
  addCleanBench(b, { x: 7.4, z: 13.6, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });

  // 7) Wild Korean Oak & Pine Meadow Trees (peaking ~7.75 m)
  addGroundedOak(b, { x: -16.2, z: -13.0, y: 0.0, scale: 1.24, seed: 8219 });
  addGroundedOak(b, { x: 15.8, z: 12.2, y: 0.0, scale: 1.15, seed: 8237 });
  addGroundedPine(b, { x: -15.6, z: 12.8, y: 0.0, scale: 1.08, leanX: 0.36, leanZ: -0.24, seed: 8251 });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-stone-icehouse-monument.glb
// Joseon Arched Granite Stone Icehouse (Seokbinggo) Bermed in Grass Mound with
// 3 Granite Ventilation Hoods & Recessed Arched Portal + Ceremonial Granite
// Monument Plaza & Commemorative Stele Pavilion (Bigak)
// Footprint: 38.0 x 32.0 m | Peak: 9.60 m | Deep Retaining Skirt: minY = -8.60 m
// ============================================================================

function buildStoneIcehouseMonument() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8301,
  });

  // 1) Ceremonial Granite Terrace & Extra-Deep Retaining Skirt (38.0 x 32.0 m, minY = -8.60 m)
  // Covers ancient-andong-seokbinggo 7.32 m max corner drop with > 2.0 m burial margin!
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 8.6,
    topHex: ANC_PAL.plazaWarm,
    sideHex: ANC_PAL.graniteDark,
    copingHex: ANC_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded 3D flagstone axial avenues connecting south plaza to icehouse portal & stele pavilion
  addBox(b, -8.4, -4.6, 0.0, 0.035, 3.6, 14.8, ANC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 8.2, 11.8, 0.0, 0.035, 1.0, 14.8, ANC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -4.6, 8.2, 0.0, 0.035, 5.4, 8.4, ANC_PAL.graniteLight, BUCKET.MATTE);

  // North granite heritage enclosure wall (matches coll [-16.8, 16.8, -14.1, -13.0, 1.5])
  addBox(b, -16.8, 16.8, 0.0, 1.24, -13.90, -13.20, ANC_PAL.graniteMid, BUCKET.MATTE);
  addTaperedBox(
    b,
    -16.92, 16.92, -14.04, -13.06,
    -16.86, 16.86, -13.64, -13.46,
    1.20, 1.48, ANC_PAL.graniteBright, true, BUCKET.MATTE
  );
  b.pushQuad(BUCKET.MATTE, [-16.92, 1.20, -14.04], [16.92, 1.20, -14.04], [16.92, 1.20, -13.06], [-16.92, 1.20, -13.06], ANC_PAL.graniteDark);

  // 2) Grass-Bermed Arched Granite Stone Icehouse (Seokbinggo)
  // Matches coll [-14.5, 1.5, -11.5, 2.5, 6.4]
  const iceCx = -6.5;
  // Battered dressed-granite retaining podium base (y = 0.0..1.45 m)
  addTaperedBox(
    b,
    -14.2, 1.2, -11.3, 1.0,
    -13.7, 0.7, -10.9, 0.7,
    0.0, 1.45, ANC_PAL.graniteMid, true, BUCKET.MATTE
  );
  // Watertight welded grassy insulating barrel berm (yBase = 1.25 -> yPeak = 5.45 m)
  addBarrelBerm(b, {
    cx: iceCx, z0: -10.8, z1: 0.6,
    yBase: 1.25, yPeak: 5.45, halfW: 6.9,
  });

  // 3 Projecting Granite Ventilation Hoods (Hwangigoo) embedded >= 350 mm into berm crest!
  for (const vz of [-8.2, -5.0, -1.8]) {
    // Solid granite shaft penetrating deeply down to y = 5.05 inside berm (yPeak = 5.45)
    addBox(b, iceCx - 0.56, iceCx + 0.56, 5.05, 5.96, vz - 0.56, vz + 0.56, ANC_PAL.graniteLight, BUCKET.MATTE);
    // Dark recessed vent bands on E/W sides (>= 32 mm proud, 0 Z-fighting)
    addBox(b, iceCx - 0.62, iceCx - 0.52, 5.56, 5.82, vz - 0.34, vz + 0.34, ANC_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
    addBox(b, iceCx + 0.52, iceCx + 0.62, 5.56, 5.82, vz - 0.34, vz + 0.34, ANC_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
    // Beveled stone rain hood cap with solid bottom soffit
    addTaperedBox(
      b,
      iceCx - 0.78, iceCx + 0.78, vz - 0.78, vz + 0.78,
      iceCx - 0.36, iceCx + 0.36, vz - 0.36, vz + 0.36,
      5.92, 6.36, ANC_PAL.graniteBright, true, BUCKET.MATTE
    );
    b.pushQuad(
      BUCKET.MATTE,
      [iceCx - 0.78, 5.92, vz - 0.78],
      [iceCx + 0.78, 5.92, vz - 0.78],
      [iceCx + 0.78, 5.92, vz + 0.78],
      [iceCx - 0.78, 5.92, vz + 0.78],
      ANC_PAL.graniteDark
    );
  }

  // Recessed Arched Dressed-Granite Portal projecting boldly south from berm (z = +0.55..+2.18 m)
  // Left & right massive portal masonry wings (clear of recessed arch opening x: -8.0..-5.0)
  addBox(b, -9.8, -8.0, 0.0, 4.45, 0.45, 2.15, ANC_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -5.0, -3.2, 0.0, 4.45, 0.45, 2.15, ANC_PAL.graniteLight, BUCKET.MATTE);
  // Upper portal spandrel wall above arch opening (y = 3.25..4.45 m)
  addBox(b, -8.0, -5.0, 3.25, 4.45, 0.45, 2.15, ANC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  // Dressed portal cornice lintel cap (proud >= 140 mm on front & sides)
  addBox(b, -10.05, -2.95, 4.38, 4.80, 0.35, 2.30, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Recessed dark cool stone vault chamber interior wall (z = 1.65 -> 500 mm recessed behind +2.15!)
  addBox(b, -8.05, -4.95, 0.0, 3.30, 0.50, 1.65, ANC_PAL.basaltDark, BUCKET.MATTE);
  // Subtle warm interior stone-vault threshold glow & twin granite sconce lanterns (0% blocked bottom!)
  addBox(b, -7.45, -5.55, 0.44, 0.62, 1.60, 1.82, ANC_PAL.glowWarm, BUCKET.GLOW);
  for (const sx of [-1, 1]) {
    const jx = iceCx + sx * 1.95;
    addBox(b, jx - 0.16, jx + 0.16, 2.12, 2.54, 2.04, 2.28, ANC_PAL.glowWarm, BUCKET.GLOW);
    addBox(b, jx - 0.22, jx + 0.22, 2.50, 2.66, 1.98, 2.34, ANC_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
    addBox(b, jx - 0.20, jx + 0.20, 1.98, 2.14, 1.98, 2.32, ANC_PAL.graniteDark, BUCKET.MATTE, { bottom: true });
  }
  // Carved stepped granite voussoir arch framing the vaulted portal (non-overlapping Y spans & >= 30 mm stepped Z relief)
  addBox(b, -8.12, -7.72, 0.0, 2.70, 2.06, 2.26, ANC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -5.28, -4.88, 0.0, 2.70, 2.06, 2.26, ANC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -7.95, -7.25, 2.70, 3.10, 2.03, 2.29, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.75, -5.05, 2.70, 3.10, 2.03, 2.29, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.32, -5.68, 3.10, 3.52, 2.00, 2.32, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });

  // Flush 3-step stone threshold approach stair into portal (z = 2.15..3.60 m)
  addFlushStairs(b, {
    x0: -8.0, x1: -5.0, z0: 2.15, z1: 3.60, yBot: 0.0, yTop: 0.48, steps: 3,
    dir: '+z', stepHex: ANC_PAL.graniteBright, altHex: ANC_PAL.graniteLight, cheekHex: ANC_PAL.graniteDark,
  });

  // 3) Ceremonial Commemorative Stele Pavilion (Bigak, matches coll [5.5, 14.5, -9.5, -0.5, 9.6])
  const pavCx = 10.0;
  const pavCz = -5.0;
  const yDeck = 1.08;
  // Double-tiered dressed granite stylobate (upper core stops at yDeck - 0.10 -> 120 mm below cap top!)
  addBox(b, 5.7, 14.3, 0.0, 0.56, -9.3, -0.7, ANC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 6.1, 13.9, 0.54, yDeck - 0.10, -8.9, -1.1, ANC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 6.0, 14.0, yDeck - 0.14, yDeck + 0.02, -9.0, -1.0, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addFlushStairs(b, {
    x0: 8.2, x1: 11.8, z0: -1.0, z1: 1.0, yBot: 0.0, yTop: yDeck, steps: 4,
    dir: '+z', stepHex: ANC_PAL.graniteBright, altHex: ANC_PAL.graniteLight, cheekHex: ANC_PAL.graniteDark,
  });

  // Watertight Closed Paljak Giwa Roof peaking at exact 9.60 m
  const steleRoof = addClosedPaljakRoof(b, {
    cx: pavCx, cz: pavCz,
    eaveX: 4.95, eaveZ: 4.65, ridgeX: 2.65,
    eaveH: 5.45, ridgeH: 8.95, topH: 9.60,
    eaveLift: 0.42, ridgeLift: 0.22,
    roofThick: 0.36, xSegs: 3, zSegs: 2, gableSplit: 0.46,
  });

  // 4 Vermilion Columns seated cleanly at all 4 corners inside steleRoof.meshBotY..meshTopY
  const sColXs = [6.9, 13.1];
  const sColZs = [-8.0, -2.0];
  const sColHalf = 0.165;
  let minColTop = Infinity;
  for (const px of sColXs) {
    for (const pz of sColZs) {
      const { colTop } = computeSeatedColTop(steleRoof, px, pz, sColHalf);
      minColTop = Math.min(minColTop, colTop);
      addBox(b, px - 0.28, px + 0.28, yDeck - 0.02, yDeck + 0.24, pz - 0.28, pz + 0.28, ANC_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, px - sColHalf, px + sColHalf, yDeck + 0.20, colTop, pz - sColHalf, pz + sColHalf, ANC_PAL.crimsonBright, BUCKET.MATTE);
      const capMaxTop = minRoofTopOverRect(steleRoof, px - 0.25, px + 0.25, pz - 0.25, pz + 0.25);
      const capTop = Math.min(colTop - 0.06, capMaxTop - 0.09);
      addBox(b, px - 0.24, px + 0.24, capTop - 0.28, capTop, pz - 0.24, pz + 0.24, ANC_PAL.celadon, BUCKET.MATTE, { bottom: true });
    }
  }

  // Celadon & Ochre Dancheong Perimeter Tie Beams (>= 55 mm inset from column outer faces)
  const frBeamTop = Math.min(minColTop - 0.14, minRoofTopOverRect(steleRoof, 6.9, 13.1, -2.12, -1.88) - 0.14);
  const sdBeamTop = Math.min(minColTop - 0.14, minRoofTopOverRect(steleRoof, 12.98, 13.22, -8.0, -2.0) - 0.14);
  for (const sz of sColZs) {
    addBox(b, 6.9, 13.1, frBeamTop - 0.28, frBeamTop, sz - 0.11, sz + 0.11, ANC_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, 6.96, 13.04, frBeamTop - 0.48, frBeamTop - 0.26, sz - 0.08, sz + 0.08, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }
  for (const sx of sColXs) {
    addBox(b, sx - 0.11, sx + 0.11, sdBeamTop - 0.28, sdBeamTop, -7.84, -2.16, ANC_PAL.celadon, BUCKET.MATTE, { bottom: true });
    addBox(b, sx - 0.08, sx + 0.08, sdBeamTop - 0.48, sdBeamTop - 0.26, -7.78, -2.22, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
  }

  // Perimeter traditional red pavilion railings on W/N/E bays (open south stair entrance!)
  addBayRail(b, { x0: 7.08, z0: -8.0, x1: 12.92, z1: -8.0, yDeck, height: 0.88, railHex: ANC_PAL.crimson, accentHex: ANC_PAL.ochre });
  addBayRail(b, { x0: 6.9, z0: -7.82, x1: 6.9, z1: -2.18, yDeck, height: 0.88, railHex: ANC_PAL.crimson, accentHex: ANC_PAL.ochre });
  addBayRail(b, { x0: 13.1, z0: -7.82, x1: 13.1, z1: -2.18, yDeck, height: 0.88, railHex: ANC_PAL.crimson, accentHex: ANC_PAL.ochre });

  // Proud 3D Calligraphy Signboard & Warm Hanging Pavilion Lantern (0% downward blockage)
  const frBeamBot = frBeamTop - 0.48;
  addSolidSignboard(b, { cx: pavCx, z: -2.0, beamBotY: frBeamBot, width: 1.95, height: 0.60 });
  addHangingLantern(b, { cx: pavCx - 1.9, cz: -2.0, beamBotY: frBeamBot, rodLen: 0.38, bodyH: 0.38 });
  addHangingLantern(b, { cx: pavCx + 1.9, cz: -2.0, beamBotY: frBeamBot, rodLen: 0.38, bodyH: 0.38 });

  // Monumental Commemorative Stele (Bi) on Sculpted Granite Tortoise Pedestal (Gwibu) inside Pavilion
  addBox(b, pavCx - 1.32, pavCx + 1.32, yDeck - 0.02, yDeck + 0.32, pavCz - 1.12, pavCz + 1.12, ANC_PAL.graniteDark, BUCKET.MATTE);
  // Stylized faceted granite tortoise base (gwibu)
  addTaperedBox(
    b,
    pavCx - 0.96, pavCx + 0.96, pavCz - 0.84, pavCz + 0.84,
    pavCx - 0.72, pavCx + 0.72, pavCz - 0.62, pavCz + 0.62,
    yDeck + 0.30, yDeck + 0.88, ANC_PAL.graniteLight, true, BUCKET.MATTE
  );
  // Projecting tortoise head facing south (cleanly clear of uplight bar below/front)
  addBox(b, pavCx - 0.24, pavCx + 0.24, yDeck + 0.46, yDeck + 0.82, pavCz + 0.58, pavCz + 0.96, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Monumental dark-granite commemorative stele shaft + ochre inscription relief
  addTaperedBox(
    b,
    pavCx - 0.58, pavCx + 0.58, pavCz - 0.24, pavCz + 0.24,
    pavCx - 0.50, pavCx + 0.50, pavCz - 0.20, pavCz + 0.20,
    yDeck + 0.84, yDeck + 3.42, ANC_PAL.basaltDark, true, BUCKET.MATTE
  );
  addBox(b, pavCx - 0.34, pavCx + 0.34, yDeck + 1.32, yDeck + 3.04, pavCz + 0.18, pavCz + 0.28, ANC_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  addBox(b, pavCx - 0.24, pavCx + 0.24, yDeck + 2.66, yDeck + 2.80, pavCz + 0.25, pavCz + 0.315, ANC_PAL.ochre, BUCKET.MATTE, { bottom: true });
  // Carved dragon-cloud capstone (isu)
  addBox(b, pavCx - 0.68, pavCx + 0.68, yDeck + 3.38, yDeck + 3.74, pavCz - 0.32, pavCz + 0.32, ANC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addTaperedBox(
    b,
    pavCx - 0.52, pavCx + 0.52, pavCz - 0.24, pavCz + 0.24,
    pavCx - 0.22, pavCx + 0.22, pavCz - 0.12, pavCz + 0.12,
    yDeck + 3.72, yDeck + 4.02, ANC_PAL.graniteMid, true, BUCKET.MATTE
  );
  // Warm monument uplight strips at tortoise base (>= 60 mm inside plinth edge & 100 mm ahead of head)
  addBox(b, pavCx - 0.68, pavCx + 0.68, yDeck + 0.30, yDeck + 0.42, pavCz + 0.88, pavCz + 1.06, ANC_PAL.glowAmber, BUCKET.GLOW);

  // 4) Foreground Ceremonial Plaza Lanterns, Granite Benches & Sentinel Korean Pines
  addCleanStoneLantern(b, { x: -1.8, z: 8.6, y: 0.0, scale: 0.88 });
  addCleanStoneLantern(b, { x: 6.4, z: 8.6, y: 0.0, scale: 0.88 });
  addCleanBench(b, { x: -13.2, z: 10.6, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  addCleanBench(b, { x: 14.0, z: 10.6, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });

  addGroundedPine(b, { x: -15.4, z: -11.6, y: 0.0, scale: 1.06, leanX: 0.38, leanZ: 0.24, seed: 8323 });
  addGroundedPine(b, { x: 15.6, z: -11.4, y: 0.0, scale: 1.02, leanX: -0.36, leanZ: 0.22, seed: 8329 });
  addGroundedPine(b, { x: -15.2, z: 6.2, y: 0.0, scale: 0.96, leanX: 0.32, leanZ: -0.20, seed: 8347 });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'ancient-reservoir-dyke': {
    id: 'shared-kr-ancient-reservoir-dyke',
    prefix: 'kr_ancient_reservoir_dyke',
    name: 'Korean Ancient Reservoir Dyke and Earthen Engineering Archetype (한국 고대 저수지 제방 수거 유적 아키타입)',
    origin: [126.853382, 35.754488],
    exR: 26,
    tcR: 28,
    near: 1550,
    pre: 310,
    ev: 620,
    emissiveNight: 1.20,
    treePrefix: '고대제방',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean ancient earthen reservoir dykes and monumental tumulus embankments (modeled on Gimje Byeokgolje and Jeju Hangpaduri) with sweeping battered grassy embankments, twin vertical dressed-granite sluice monoliths (sugeo) and stepped wing-walls flanking a walkable sluice channel, single flush coplanar matte reed-water reservoir basin (0 stacked water layers, 2 draw calls), grounded cedar viewing boardwalk with warm heritage bollards, historic granite record stele, weeping willows, and deep retaining skirt (est, approxFacade, approxDims).',
    build: buildAncientReservoirDyke,
    makeBaseColl: () => [
      [-20.8, -4.4, -12.0, -2.5, 5.4],
      [4.4, 20.8, -12.0, -2.5, 5.4],
      [-4.4, -2.2, -9.5, -4.5, 6.4],
      [2.2, 4.4, -9.5, -4.5, 6.4],
      [12.4, 15.2, 12.4, 15.2, 3.6],
    ],
  },
  'prehistoric-hut-site': {
    id: 'shared-kr-prehistoric-hut-site',
    prefix: 'kr_prehistoric_hut_site',
    name: 'Korean Prehistoric Pit-Dwelling and Archaeological Excavation Site Archetype (한국 선사 움집 발굴 유적 아키타입)',
    origin: [127.060509, 38.015179],
    exR: 25,
    tcR: 27,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.22,
    treePrefix: '선사유적',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean Paleolithic, Neolithic, and Bronze Age archaeological parks (modeled on Yeoncheon Jeongokri, Gongju Seokjangri, and Buyeo Songgukri) with 3 welded conical reed-thatch pit-dwellings (umjip) with timber A-frame doorways and smoke-vent caps, central granite hearth ring with glowing ember bed, open timber-and-slate excavation shelter pavilion over stratified trench artifacts, standing granite megalith menhir (seondol), interpretive stone marker, wild oak and red pine meadow trees, and deep retaining skirt (est, approxFacade, approxDims).',
    build: buildPrehistoricHutSite,
    makeBaseColl: () => [
      [-14.5, -5.5, -10.5, -1.5, 5.4],
      [-13.5, -6.5, 3.0, 10.0, 4.6],
      [-3.6, 2.0, -14.0, -8.4, 3.8],
      [4.5, 16.5, -9.5, 1.5, 5.8],
      [8.8, 11.6, 5.8, 8.6, 4.0],
    ],
  },
  'stone-icehouse-monument': {
    id: 'shared-kr-stone-icehouse-monument',
    prefix: 'kr_stone_icehouse_monument',
    name: 'Korean Stone Icehouse Vault and Historic Monument Pavilion Archetype (한국 석빙고 역사 기념비각 아키타입)',
    origin: [129.223945, 35.833143],
    exR: 24,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.25,
    treePrefix: '석빙고유적',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean Joseon arched granite stone icehouses (seokbinggo) and historic battlefield or commemorative monument plazas with a grass-bermed barrel-vaulted stone chamber crowned by 3 granite ventilation hoods and a recessed arched granite portal, paired beside a ceremonial granite monument plaza with a 4-column vermilion stele pavilion (bigak) housing a tortoise-pedestal commemorative stele under a closed dark giwa paljak roof, stone lanterns, sentinel Korean pines, and an extra-deep 8.6 m terraced granite retaining skirt (est, approxFacade, approxDims).',
    build: buildStoneIcehouseMonument,
    makeBaseColl: (h) => [
      [-14.5, 1.5, -11.5, 2.5, 6.4],
      [5.5, 14.5, -9.5, -0.5, +h.toFixed(2)],
      [-16.8, 16.8, -14.1, -13.0, 1.5],
    ],
  },
};

// ============================================================================
// 17 Verified Regional Korean Prehistoric & Ancient Heritage Sites (5/4/8)
// Exact IDs, Korean/English names, gu keys, and verified coords from Survey 3
// ============================================================================

const PREHISTORIC_ANCIENT_SITES = [
  {
    id: 'ancient-gimje-byeokgolje',
    variant: 'ancient-reservoir-dyke',
    name: '김제 벽골제',
    enName: 'Gimje Byeokgolje Ancient Reservoir Dyke',
    gu: '전북 김제시',
    enGu: 'Gimje, Jeonbuk',
    lat: 35.754488,
    lon: 126.853382,
    scale: 1.04,
    ry: 0.15,
    tcLabel: '고대제방 김제 벽골제',
  },
  {
    id: 'ancient-yeoncheon-jeongokri',
    variant: 'prehistoric-hut-site',
    name: '연천 전곡리 구석기 유적',
    enName: 'Yeoncheon Jeongokri Paleolithic Site',
    gu: '경기 연천군',
    enGu: 'Yeoncheon, Gyeonggi',
    lat: 38.015179,
    lon: 127.060509,
    scale: 1.04,
    ry: -0.20,
    tcLabel: '선사유적 연천 전곡리 구석기 유적',
  },
  {
    id: 'ancient-gongju-seokjangri',
    variant: 'prehistoric-hut-site',
    name: '공주 석장리 구석기 유적',
    enName: 'Gongju Seokjangri Paleolithic Site',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.446623,
    lon: 127.190014,
    scale: 1.02,
    ry: 0.30,
    tcLabel: '선사유적 공주 석장리 구석기 유적',
  },
  {
    id: 'ancient-buyeo-songgukri',
    variant: 'prehistoric-hut-site',
    name: '부여 송국리 청동기 유적',
    enName: 'Buyeo Songgukri Bronze Age Site',
    gu: '충남 부여군',
    enGu: 'Buyeo, Chungnam',
    lat: 36.260745,
    lon: 127.031357,
    scale: 1.00,
    ry: -0.35,
    tcLabel: '선사유적 부여 송국리 청동기 유적',
  },
  {
    id: 'ancient-jeju-hangpaduri',
    variant: 'ancient-reservoir-dyke',
    name: '제주 항파두리 항몽유적지',
    enName: 'Jeju Hangpaduri Anti-Mongol Fortress Site',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.452280,
    lon: 126.409011,
    scale: 1.02,
    ry: -0.25,
    tcLabel: '고대제방 제주 항파두리 항몽유적지',
  },
  {
    id: 'ancient-jeju-gosanri-neolithic',
    variant: 'prehistoric-hut-site',
    name: '제주 고산리 신석기 유적',
    enName: 'Jeju Gosanri Neolithic Site',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.304545,
    lon: 126.166893,
    scale: 1.00,
    ry: 0.25,
    tcLabel: '선사유적 제주 고산리 신석기 유적',
  },
  {
    id: 'ancient-naju-bannam-tumuli',
    variant: 'ancient-reservoir-dyke',
    name: '나주 반남 고분군',
    enName: 'Naju Bannam Ancient Tombs',
    gu: '전남 나주시',
    enGu: 'Naju, Jeonnam',
    lat: 34.911609,
    lon: 126.656309,
    scale: 1.02,
    ry: 0.40,
    tcLabel: '고대제방 나주 반남 고분군',
  },
  {
    id: 'ancient-yeongam-sijong-tumuli',
    variant: 'ancient-reservoir-dyke',
    name: '영암 시종 고분군',
    enName: 'Yeongam Sijong Ancient Tombs',
    gu: '전남 영암군',
    enGu: 'Yeongam, Jeonnam',
    lat: 34.896308,
    lon: 126.589461,
    scale: 0.98,
    ry: -0.40,
    tcLabel: '고대제방 영암 시종 고분군',
  },
  {
    id: 'ancient-gwangju-sinchangdong',
    variant: 'ancient-reservoir-dyke',
    name: '광주 신창동 저습지 유적',
    enName: 'Gwangju Sinchangdong Wetland Archaeological Site',
    gu: '광주 광산구',
    enGu: 'Gwangsan-gu, Gwangju',
    lat: 35.195606,
    lon: 126.848610,
    scale: 1.00,
    ry: 0.20,
    tcLabel: '고대제방 광주 신창동 저습지 유적',
  },
  {
    id: 'ancient-gyeongju-seokbinggo',
    variant: 'stone-icehouse-monument',
    name: '경주 월성 석빙고',
    enName: 'Gyeongju Wolseong Stone Icehouse',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.833143,
    lon: 129.223945,
    scale: 1.02,
    ry: -0.15,
    tcLabel: '석빙고유적 경주 월성 석빙고',
  },
  {
    id: 'ancient-andong-seokbinggo',
    variant: 'stone-icehouse-monument',
    name: '안동 석빙고',
    enName: 'Andong Stone Icehouse',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.575077,
    lon: 128.762686,
    scale: 1.00,
    ry: -1.20,
    tcLabel: '석빙고유적 안동 석빙고',
  },
  {
    id: 'ancient-changnyeong-seokbinggo',
    variant: 'stone-icehouse-monument',
    name: '창녕 석빙고',
    enName: 'Changnyeong Stone Icehouse',
    gu: '경남 창녕군',
    enGu: 'Changnyeong, Gyeongnam',
    lat: 35.542571,
    lon: 128.498441,
    scale: 1.00,
    ry: -0.30,
    tcLabel: '석빙고유적 창녕 석빙고',
  },
  {
    id: 'ancient-miryang-pyochungbi',
    variant: 'stone-icehouse-monument',
    name: '밀양 표충비각',
    enName: 'Miryang Pyochungbi Monument Pavilion',
    gu: '경남 밀양시',
    enGu: 'Miryang, Gyeongnam',
    lat: 35.471766,
    lon: 128.651147,
    scale: 1.02,
    ry: 0.25,
    tcLabel: '석빙고유적 밀양 표충비각',
  },
  {
    id: 'ancient-cheonan-yugwansun-birthplace',
    variant: 'stone-icehouse-monument',
    name: '천안 아우내 유관순 열사 생가 유적',
    enName: 'Cheonan Aunae Yu Gwan-sun Birthplace Historic Site',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.757226,
    lon: 127.316794,
    scale: 1.00,
    ry: -0.25,
    tcLabel: '석빙고유적 천안 아우내 유관순 열사 생가 유적',
  },
  {
    id: 'ancient-jeongeup-hwangtohyeon',
    variant: 'stone-icehouse-monument',
    name: '정읍 황토현 동학 전적지',
    enName: 'Jeongeup Hwangtohyeon Donghak Battlefield',
    gu: '전북 정읍시',
    enGu: 'Jeongeup, Jeonbuk',
    lat: 35.633567,
    lon: 126.827601,
    scale: 1.04,
    ry: 0.40,
    tcLabel: '석빙고유적 정읍 황토현 동학 전적지',
  },
  {
    id: 'ancient-gongju-ugeumchi',
    variant: 'stone-icehouse-monument',
    name: '공주 우금치 전적지',
    enName: 'Gongju Ugeumchi Battlefield',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.433211,
    lon: 127.112287,
    scale: 1.00,
    ry: -0.45,
    tcLabel: '석빙고유적 공주 우금치 전적지',
  },
  {
    id: 'ancient-geoje-okpo-victory',
    variant: 'stone-icehouse-monument',
    name: '거제 옥포대첩 기념공원',
    enName: 'Geoje Okpo Great Victory Memorial Park',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.900732,
    lon: 128.713791,
    scale: 1.04,
    ry: 0.20,
    tcLabel: '석빙고유적 거제 옥포대첩 기념공원',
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
  const ownIds = new Set(PREHISTORIC_ANCIENT_SITES.map(s => s.id));
  const ownNames = new Set(PREHISTORIC_ANCIENT_SITES.map(s => s.name));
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
  for (const s of PREHISTORIC_ANCIENT_SITES) {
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
      category: 'prehistoric-ancient-heritage',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/prehistoric-ancient-heritage.json');
  const catalogDoc = {
    catalog: 'reusable-kr-prehistoric-ancient-heritage',
    batch: 'reusable-kr-prehistoric-ancient-heritage',
    testFile: 'tests/reusable-kr-prehistoric-ancient-heritage.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-prehistoric-ancient-heritage] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-prehistoric-ancient-heritage] Wrote declarative catalog with ${landmarks.length} regional sites:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
