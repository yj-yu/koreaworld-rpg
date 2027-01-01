// Generator for 3 reusable Korean Historic Folk Village and Scholar House
// GLB archetypes plus a declarative 18-site nationwide placement catalog
// (outside Seoul 25-gu and baked chunks).
// Produces:
//   - public/models/heroes/shared-kr-yangban-gotaek.glb
//   - public/models/heroes/shared-kr-folk-village-cluster.glb
//   - public/models/heroes/shared-kr-scholar-house.glb
//   - contributions/assets/shared-kr-{yangban-gotaek,folk-village-cluster,scholar-house}.json
//   - scripts/regional-landmarks/reusable/historic-folk-villages.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_historic_folk_villages');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.764 && lon < 127.184;
}

// ============================================================================
// Shared Korean Folk Village & Gotaek Palette (Strictly 2 Draw Calls)
// ============================================================================

const FOLK_PAL = Object.freeze({
  // Dressed granite, fieldstone walls, and courtyard gravel
  graniteBright: '#d4cec2',
  graniteLight: '#bfb8ab',
  graniteMid: '#9f988c',
  graniteDark: '#7a746a',
  stoneDark: '#645f57',
  basaltDark: '#3c3f44',
  madangWarm: '#d3c5ad',
  earthLane: '#c5b498',
  plazaWarm: '#cfc6b6',
  // Lime plaster, earthen clay walls, and unpainted scholar timber
  plasterWarm: '#e7e0d2',
  plasterShade: '#d4cbb9',
  clayWall: '#cbb896',
  clayDark: '#a89474',
  cedarLight: '#a6723e',
  cedarMid: '#86562d',
  cedarDark: '#623d1f',
  walnut: '#553721',
  hanokDark: '#482e1a',
  maruLight: '#b5834e',
  ochre: '#c99b48',
  // Giwa roof tiles and golden choga thatched straw
  giwaDark: '#2f353e',
  giwaMid: '#3d4450',
  giwaRidge: '#22272f',
  giwaFascia: '#d6d0c4',
  thatchSun: '#c8a35a',
  thatchMid: '#b58f48',
  thatchShade: '#987538',
  thatchRidge: '#80612d',
  // Earthenware jangdok jars
  onggiDark: '#3e271c',
  onggiMid: '#523424',
  onggiRim: '#65412c',
  // Matte lotus pool & well water (painted in BUCKET.MATTE -> strictly 2 draw calls)
  waterDeep: '#1d4753',
  waterMid: '#2a5c69',
  waterEdge: '#3b717d',
  lotusLeaf: '#3b6a3b',
  lotusBloom: '#e89bb0',
  // Traditional Korean trees and groves
  soilDark: '#4c4338',
  turfMid: '#567038',
  ginkgoShade: '#b8861e',
  ginkgoMid: '#d9a72c',
  ginkgoSun: '#ecc246',
  zelkovaBark: '#4f4236',
  zelkovaShade: '#2f5228',
  zelkovaMid: '#436e36',
  zelkovaSun: '#5c8c46',
  plumShade: '#c47b8c',
  plumMid: '#df9aa9',
  plumSun: '#f1c2cc',
  bambooStalk: '#4f733e',
  bambooLeafShade: '#2d4e35',
  bambooLeafMid: '#3f6c37',
  bambooLeafSun: '#578645',
  // Warm hanji doors and courtyard lanterns (BUCKET.GLOW)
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
 * Watertight continuous multi-ring rotational solid (lathe) with exact shared
 * ring vertices and closed outward-CCW top/bottom caps (0 open shells).
 */
function addWeldedLathe(b, {
  cx, cz, rings, sides = 6, segHexes, capBot = true, capTop = true, bucket = BUCKET.MATTE,
}) {
  const ringPts = rings.map(({ y, r }) => {
    const arr = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      arr.push([cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]);
    }
    return arr;
  });
  for (let k = 0; k < ringPts.length - 1; k++) {
    const a = ringPts[k];
    const e = ringPts[k + 1];
    const hex = segHexes[Math.min(k, segHexes.length - 1)];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushQuad(bucket, a[i], a[j], e[j], e[i], hex);
    }
  }
  if (capBot && rings[0].r > 1e-4) {
    const c = [cx, rings[0].y, cz];
    const bot = ringPts[0];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushTri(bucket, c, bot[j], bot[i], segHexes[0]);
    }
  }
  if (capTop && rings[rings.length - 1].r > 1e-4) {
    const c = [cx, rings[rings.length - 1].y, cz];
    const top = ringPts[ringPts.length - 1];
    const topHex = segHexes[segHexes.length - 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushTri(bucket, c, top[i], top[j], topHex);
    }
  }
}

/**
 * Authentic Korean earthenware jangdok (onggi jar) as a single watertight
 * welded lathe solid rooted deeply into the terrace (0 floating lids).
 */
function addSolidJangdok(b, { x, z, y, scale = 1.0 } = {}) {
  const s = scale;
  addWeldedLathe(b, {
    cx: x,
    cz: z,
    sides: 6,
    rings: [
      { y: y - 0.03, r: 0.24 * s },
      { y: y + 0.45 * s, r: 0.40 * s },
      { y: y + 0.84 * s, r: 0.28 * s },
      { y: y + 0.94 * s, r: 0.30 * s },
    ],
    segHexes: [FOLK_PAL.onggiDark, FOLK_PAL.onggiMid, FOLK_PAL.onggiRim],
    capBot: true,
    capTop: true,
  });
}

/**
 * Grounded Korean Red Pine (sonamu): welded continuous tapered trunk rooted
 * below y and terminating deeply inside crown core (>= 0.35 m from skin).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 1.0, leanX = 0.40, leanZ = 0.22, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const p0 = [x, y - 0.16, z];
  const pLower = [x + leanX * 0.42 * s, y + 1.85 * s, z + leanZ * 0.40 * s];
  const pCrown = [x + leanX * 0.96 * s, y + 4.00 * s, z + leanZ * 0.88 * s];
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
    x: pCrown[0], y: pCrown[1] + 0.38 * s, z: pCrown[2],
    rx: 1.95 * s, ry: 1.04 * s, rz: 1.82 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.72, seed: seed + 13,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.50 * s, y + 2.35 * s, z + leanZ * 0.46 * s];
  const pB2 = [x + leanX * 0.78 * s, y + 3.35 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.24, dy: 1.08, dz: 0.50, rx: 1.44, ry: 0.74, rz: 1.34 },
    { from: pB2, dx: -1.16, dy: 0.54, dz: -0.46, rx: 1.34, ry: 0.70, rz: 1.26 },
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
 * Grounded Ancient Korean Ginkgo Tree (eunhaengnamu) with golden autumn crown
 * and welded continuous tapered trunk (0 floating shells, 0 skin grazing).
 */
function addGroundedGinkgo(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const bark = '#5a4e42';
  const p0 = [x, y - 0.16, z];
  const pMid = [x + 0.08 * s, y + 2.40 * s, z - 0.06 * s];
  const pTop = [x + 0.12 * s, y + 5.10 * s, z - 0.08 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.34 * s },
      { pos: pMid, r: 0.24 * s },
      { pos: pTop, r: 0.14 * s },
    ],
    [bark, bark]
  );
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.55 * s, z: pTop[2],
    rx: 2.35 * s, ry: 2.25 * s, rz: 2.25 * s,
    shadeHex: FOLK_PAL.ginkgoShade, midHex: FOLK_PAL.ginkgoMid, sunHex: FOLK_PAL.ginkgoSun,
    jit: 0.09, sub: 0, flattenBottom: 0.76, seed: seed + 19,
  });
  const a0 = rng() * 0.6;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const boughs = [
    { dx: 1.25, dy: 1.45, dz: 0.55, rx: 1.55, ry: 1.25, rz: 1.50 },
    { dx: -1.20, dy: 1.55, dz: -0.52, rx: 1.50, ry: 1.22, rz: 1.45 },
  ];
  for (let i = 0; i < boughs.length; i++) {
    const bg = boughs[i];
    const rx = (bg.dx * ca - bg.dz * sa) * s;
    const rz = (bg.dx * sa + bg.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + bg.dy * s, pMid[2] + rz];
    addClosedStrut(b, pMid, tip, 0.11 * s, bark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.15 * s, z: tip[2],
      rx: bg.rx * s, ry: bg.ry * s, rz: bg.rz * s,
      shadeHex: FOLK_PAL.ginkgoShade, midHex: FOLK_PAL.ginkgoMid, sunHex: FOLK_PAL.ginkgoSun,
      jit: 0.09, sub: 0, flattenBottom: 0.74, seed: seed + 47 + i * 29,
    });
  }
}

/**
 * Monumental Village Zelkova Tree (dangsan-namu): thick buttressed trunk
 * splitting into spreading boughs inside a grand umbrella crown (height ~10.3 m).
 */
function addGroundedZelkova(b, {
  x = 0, z = 0, y = 0, scale = 1.0, seed = 1,
} = {}) {
  const s = scale;
  const p0 = [x, y - 0.18, z];
  const pSplit = [x, y + 2.95 * s, z];
  const pCrown = [x + 0.10 * s, y + 5.95 * s, z - 0.08 * s];
  addContinuousTaperedTrunk(
    b,
    [
      { pos: p0, r: 0.52 * s },
      { pos: pSplit, r: 0.36 * s },
      { pos: pCrown, r: 0.20 * s },
    ],
    [FOLK_PAL.zelkovaBark, FOLK_PAL.zelkovaBark]
  );
  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 1.45 * s, z: pCrown[2],
    rx: 3.45 * s, ry: 2.25 * s, rz: 3.35 * s,
    shadeHex: FOLK_PAL.zelkovaShade, midHex: FOLK_PAL.zelkovaMid, sunHex: FOLK_PAL.zelkovaSun,
    jit: 0.09, sub: 0, flattenBottom: 0.76, seed: seed + 11,
  });
  const limbs = [
    { dx: 2.35, dy: 2.35, dz: 1.15, rx: 2.25, ry: 1.45, rz: 2.15 },
    { dx: -2.25, dy: 2.45, dz: 0.95, rx: 2.20, ry: 1.42, rz: 2.10 },
    { dx: 0.15, dy: 2.55, dz: -2.25, rx: 2.30, ry: 1.48, rz: 2.15 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const start = [pSplit[0], pSplit[1] + i * 0.22 * s, pSplit[2]];
    const tip = [pSplit[0] + lb.dx * s, pSplit[1] + lb.dy * s, pSplit[2] + lb.dz * s];
    addClosedStrut(b, start, tip, 0.16 * s, FOLK_PAL.zelkovaBark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.24 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: FOLK_PAL.zelkovaShade, midHex: FOLK_PAL.zelkovaMid, sunHex: FOLK_PAL.zelkovaSun,
      jit: 0.09, sub: 0, flattenBottom: 0.74, seed: seed + 41 + i * 31,
    });
  }
}

/**
 * Grounded Flowering Plum Tree (maehwa) for scholar residences.
 */
function addGroundedPlumTree(b, {
  x = 0, z = 0, y = 0, scale = 0.92, seed = 1,
} = {}) {
  const s = scale;
  const bark = '#554139';
  const p0 = [x, y - 0.14, z];
  const pMid = [x + 0.14 * s, y + 1.80 * s, z - 0.08 * s];
  const pTop = [x + 0.20 * s, y + 3.55 * s, z - 0.10 * s];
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
    x: pTop[0], y: pTop[1] + 0.18 * s, z: pTop[2],
    rx: 1.80 * s, ry: 1.08 * s, rz: 1.72 * s,
    shadeHex: FOLK_PAL.plumShade, midHex: FOLK_PAL.plumMid, sunHex: FOLK_PAL.plumSun,
    jit: 0.10, sub: 0, flattenBottom: 0.68, seed: seed + 17,
  });
  const limbs = [
    { dx: 1.05, dy: 1.22, dz: 0.45, rx: 1.32, ry: 0.84, rz: 1.26 },
    { dx: -1.08, dy: 1.22, dz: -0.46, rx: 1.28, ry: 0.82, rz: 1.22 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const tip = [pMid[0] + lb.dx * s, pMid[1] + lb.dy * s, pMid[2] + lb.dz * s];
    addClosedStrut(b, pMid, tip, 0.085 * s, bark, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: FOLK_PAL.plumShade, midHex: FOLK_PAL.plumMid, sunHex: FOLK_PAL.plumSun,
      jit: 0.10, sub: 0, flattenBottom: 0.68, seed: seed + 43 + i * 23,
    });
  }
}

/**
 * Grounded Korean Bamboo Grove: solid capped culms rooted below ground and
 * piercing deeply into bamboo foliage clouds.
 */
function addGroundedBambooGrove(b, { x = 0, z = 0, y = 0, seed = 1 } = {}) {
  addBox(b, x - 1.50, x + 1.50, y, y + 0.14, z - 1.20, z + 1.20, FOLK_PAL.soilDark, BUCKET.MATTE);
  const culms = [
    [-0.82, -0.48, 4.40],
    [-0.16, -0.32, 5.05],
    [0.60, -0.44, 4.70],
    [0.82, 0.24, 4.25],
    [-0.52, 0.40, 4.35],
  ];
  for (const [dx, dz, h] of culms) {
    addPolyFrustum(b, {
      cx: x + dx, cz: z + dz, y0: y - 0.12, y1: y + h,
      r0: 0.072, r1: 0.048, sides: 5, hex: FOLK_PAL.bambooStalk,
      capTop: true, capBot: false,
    });
  }
  const clouds = [
    { dx: -0.56, dy: 4.30, dz: -0.05, rx: 1.50, ry: 0.94, rz: 1.36, s: 11 },
    { dx: 0.42, dy: 4.70, dz: -0.08, rx: 1.56, ry: 0.96, rz: 1.40, s: 29 },
  ];
  for (const cl of clouds) {
    addBlob(b, {
      x: x + cl.dx, y: y + cl.dy, z: z + cl.dz,
      rx: cl.rx, ry: cl.ry, rz: cl.rz,
      shadeHex: FOLK_PAL.bambooLeafShade, midHex: FOLK_PAL.bambooLeafMid, sunHex: FOLK_PAL.bambooLeafSun,
      jit: 0.12, sub: 0, flattenBottom: 0.62, seed: seed + cl.s,
    });
  }
}

// ============================================================================
// Watertight Roof Helpers with Exact Triangulated-Chord Surface Evaluators
// ============================================================================

function evalTriY(tris, wx, wz, mode) {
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

function computeSeatedColTop(roof, px, pz, halfW) {
  let maxSoff = -Infinity;
  let minTop = Infinity;
  for (const [ox, oz] of [[-halfW, -halfW], [halfW, -halfW], [-halfW, halfW], [halfW, halfW]]) {
    maxSoff = Math.max(maxSoff, roof.meshBotY(px + ox, pz + oz));
    minTop = Math.min(minTop, roof.meshTopY(px + ox, pz + oz));
  }
  const colTop = (maxSoff + minTop) * 0.5;
  if (colTop < maxSoff + 0.02 || colTop > minTop - 0.04) {
    throw new Error(`Column at (${px.toFixed(2)}, ${pz.toFixed(2)}) cannot seat cleanly: maxSoff=${maxSoff.toFixed(3)}, minTop=${minTop.toFixed(3)}`);
  }
  return { colTop, maxSoff, minTop };
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa).
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.40, ridgeLift = 0.20,
  roofThick = 0.36,
  xSegs = 3, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = FOLK_PAL.giwaDark,
  tileHexB = FOLK_PAL.giwaMid,
  soffitHex = FOLK_PAL.hanokDark,
  fasciaHex = FOLK_PAL.giwaFascia,
  gableHex = FOLK_PAL.plasterWarm,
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
    addClosedStrut(b, wp(gx, yPeak + 0.05, 0), wp(gx, yShTop + 0.05, sideZ0), 0.11, FOLK_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yPeak + 0.05, 0), wp(gx, yShTop + 0.05, -sideZ0), 0.11, FOLK_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.05, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.05, safeEaveZ), 0.12, FOLK_PAL.giwaRidge, BUCKET.MATTE);
    addClosedStrut(b, wp(gx, yShTop + 0.05, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ) + 0.05, -safeEaveZ), 0.12, FOLK_PAL.giwaRidge, BUCKET.MATTE);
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
    addClosedStrut(b, wp(lx0, roofTopY(lx0, 0) + 0.08, 0), wp(lx1, roofTopY(lx1, 0) + 0.08, 0), 0.14, FOLK_PAL.giwaRidge, BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.34);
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
 * Watertight Closed Solid Gable Roof (matbae-jibung) along X or Z ridge axis.
 */
function addClosedMatbaeRoof(b, {
  x0, x1, z0, z1,
  eaveY, ridgeY, finialTopY = null,
  axis = 'x',
  roofThick = 0.32,
  tileHexA = FOLK_PAL.giwaDark,
  tileHexB = FOLK_PAL.giwaMid,
  soffitHex = FOLK_PAL.hanokDark,
  fasciaHex = FOLK_PAL.giwaFascia,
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
      b.pushQuad(BUCKET.MATTE, [xb, bb, z0], [xa, ba, z0], [xa, ta, z0], [xb, tb, z0], fasciaHex);
    };
    emitSlope(x0, cx, tileHexA);
    emitSlope(cx, x1, tileHexB);
    b.pushQuad(BUCKET.MATTE, [x0, eaveY - roofThick, z0], [x0, eaveY - roofThick, z1], [x0, eaveY, z1], [x0, eaveY, z0], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [x1, eaveY - roofThick, z1], [x1, eaveY - roofThick, z0], [x1, eaveY, z0], [x1, eaveY, z1], fasciaHex);
    addBox(b, cx - 0.13, cx + 0.13, ridgeY - 0.08, ridgeY + 0.10, z0 + 0.04, z1 - 0.04, FOLK_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
    if (finialTopY && finialTopY > ridgeY + 0.12) {
      for (const fz of [z0 + 0.26, z1 - 0.26]) {
        addBox(b, cx - 0.18, cx + 0.18, ridgeY - 0.06, finialTopY, fz - 0.18, fz + 0.18, tileHexA, BUCKET.MATTE);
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
  addBox(b, x0 + 0.04, x1 - 0.04, ridgeY - 0.08, ridgeY + 0.10, cz - 0.14, cz + 0.14, FOLK_PAL.giwaRidge, BUCKET.MATTE, { bottom: true });
  if (finialTopY && finialTopY > ridgeY + 0.12) {
    for (const fx of [x0 + 0.26, x1 - 0.26]) {
      addBox(b, fx - 0.18, fx + 0.18, ridgeY - 0.06, finialTopY, cz - 0.19, cz + 0.19, tileHexA, BUCKET.MATTE);
    }
  }
  return { meshTopY, meshBotY };
}

/**
 * Watertight Rounded Golden-Straw Thatched Roof (choga-jibung) with 8-gon
 * organic hipped-dome silhouette, closed thick eaves, and triangulated-chord
 * meshTopY / meshBotY evaluators (0 open shells, 0 roof protrusions).
 */
function addClosedChogaRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ,
  eaveH, ridgeH,
  roofThick = 0.36,
  ridgeAxis = 'z',
  strawHexA = FOLK_PAL.thatchMid,
  strawHexB = FOLK_PAL.thatchSun,
  eaveHex = FOLK_PAL.thatchShade,
  ridgeHex = FOLK_PAL.thatchRidge,
  soffitHex = FOLK_PAL.hanokDark,
} = {}) {
  // 8-point rounded-rectangle loop ordered CCW around +Y (+Z -> +X -> -Z -> -X)
  const makeLoop = (rx, rz, y, cornerCut = 0.26) => {
    const ix = rx * (1 - cornerCut);
    const iz = rz * (1 - cornerCut);
    return [
      [cx - ix, y, cz + rz],
      [cx + ix, y, cz + rz],
      [cx + rx, y, cz + iz],
      [cx + rx, y, cz - iz],
      [cx + ix, y, cz - rz],
      [cx - ix, y, cz - rz],
      [cx - rx, y, cz - iz],
      [cx - rx, y, cz + iz],
    ];
  };

  const midH = eaveH + (ridgeH - eaveH) * 0.64;
  const r0Top = makeLoop(eaveX, eaveZ, eaveH, 0.22);
  const r1Top = makeLoop(eaveX * 0.64, eaveZ * 0.64, midH, 0.26);
  const r2Top = ridgeAxis === 'z'
    ? makeLoop(eaveX * 0.16, eaveZ * 0.42, ridgeH, 0.28)
    : makeLoop(eaveX * 0.42, eaveZ * 0.16, ridgeH, 0.28);

  const shiftDown = ring => ring.map(p => [p[0], p[1] - roofThick, p[2]]);
  const r0Bot = shiftDown(r0Top);
  const r1Bot = shiftDown(r1Top);
  const r2Bot = shiftDown(r2Top);

  const topTris = [];
  const botTris = [];
  const recordQuad = (arr, p0, p1, p2, p3) => {
    arr.push([p0, p1, p2], [p0, p2, p3]);
  };
  const recordTri = (arr, p0, p1, p2) => {
    arr.push([p0, p1, p2]);
  };

  const emitTier = (loT, hiT, loB, hiB, hexA, hexB) => {
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const hex = i % 2 === 0 ? hexA : hexB;
      b.pushQuad(BUCKET.MATTE, loT[i], loT[j], hiT[j], hiT[i], hex);
      b.pushQuad(BUCKET.MATTE, hiB[i], hiB[j], loB[j], loB[i], soffitHex);
      recordQuad(topTris, loT[i], loT[j], hiT[j], hiT[i]);
      recordQuad(botTris, hiB[i], hiB[j], loB[j], loB[i]);
    }
  };
  emitTier(r0Top, r1Top, r0Bot, r1Bot, strawHexA, strawHexB);
  emitTier(r1Top, r2Top, r1Bot, r2Bot, strawHexB, strawHexA);

  // Thick rounded straw eave rim fascia
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    b.pushQuad(BUCKET.MATTE, r0Bot[i], r0Bot[j], r0Top[j], r0Top[i], eaveHex);
  }

  // Closed crown cap (+Y) and soffit cap (-Y)
  const cTop = [cx, ridgeH + 0.08, cz];
  const cBot = [cx, ridgeH + 0.08 - roofThick, cz];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    b.pushTri(BUCKET.MATTE, cTop, r2Top[i], r2Top[j], ridgeHex);
    b.pushTri(BUCKET.MATTE, cBot, r2Bot[j], r2Bot[i], soffitHex);
    recordTri(topTris, cTop, r2Top[i], r2Top[j]);
    recordTri(botTris, cBot, r2Bot[j], r2Bot[i]);
  }

  // Braided straw ridge bolster (yongmaru) embedded cleanly into ridge crown
  if (ridgeAxis === 'z') {
    const rz = eaveZ * 0.44;
    addTaperedBox(
      b,
      cx - 0.44, cx + 0.44, cz - rz, cz + rz,
      cx - 0.24, cx + 0.24, cz - rz + 0.14, cz + rz - 0.14,
      ridgeH - 0.08, ridgeH + 0.26, ridgeHex, true, BUCKET.MATTE
    );
  } else {
    const rx = eaveX * 0.44;
    addTaperedBox(
      b,
      cx - rx, cx + rx, cz - 0.44, cz + 0.44,
      cx - rx + 0.14, cx + rx - 0.14, cz - 0.24, cz + 0.24,
      ridgeH - 0.08, ridgeH + 0.26, ridgeHex, true, BUCKET.MATTE
    );
  }

  const meshTopY = (wx, wz) => evalTriY(topTris, wx, wz, 'min') ?? eaveH;
  const meshBotY = (wx, wz) => evalTriY(botTris, wx, wz, 'max') ?? (eaveH - roofThick);
  return { meshTopY, meshBotY };
}

/**
 * Flush solid 3D granite stairs starting directly at yBot (zero slits).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.80, steps = 4,
  dir = '+z',
  stepHex = FOLK_PAL.graniteBright,
  altHex = FOLK_PAL.graniteLight,
  cheekHex = FOLK_PAL.graniteMid,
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
        const cx0 = sx < 0 ? x0 - 0.34 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.34;
        addBox(b, cx0, cx1, yBot, yTop + 0.12, z0, z1 + (dir === '+z' ? 0.04 : 0), cheekHex, BUCKET.MATTE);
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
      const cz0 = sz < 0 ? z0 - 0.32 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.32;
      addBox(b, x0 - (dir === '-x' ? 0.04 : 0), x1 + (dir === '+x' ? 0.04 : 0), yBot, yTop + 0.12, cz0, cz1, cheekHex, BUCKET.MATTE);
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
  mullionHex = FOLK_PAL.cedarDark,
  frameHex = FOLK_PAL.hanokDark,
  backingHex = FOLK_PAL.plasterShade,
  glowHex = FOLK_PAL.glowHanji,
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
    const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
    const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
    if (bu1 > bu0 + 0.14 && gTop > gBot + 0.14) {
      pushSlab(bu0, bu1, gBot, gTop, -0.015, 0.070, glowHex, BUCKET.GLOW, false);
    }
  }
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.082, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Solid 3D Hanging Eave Lantern deeply anchored into beam/soffit (0% downward blockage).
 */
function addHangingLantern(b, { cx = 0, cz = 0, beamBotY, rodLen = 0.36, bodyH = 0.38 } = {}) {
  const rodTop = beamBotY + 0.08;
  const capTop = beamBotY - rodLen + 0.08;
  const capBot = beamBotY - rodLen;
  const glowBot = capBot - bodyH;
  addBox(b, cx - 0.038, cx + 0.038, capBot + 0.04, rodTop, cz - 0.038, cz + 0.038, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.22, cx + 0.22, capBot, capTop, cz - 0.22, cz + 0.22, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.16, cx + 0.16, glowBot, capBot + 0.02, cz - 0.16, cz + 0.16, FOLK_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
}

/**
 * Solid 3D Framed Calligraphy Signboard (hyeonpan) suspended cleanly below beam.
 */
function addSolidSignboard(b, { cx = 0, z = 0, beamBotY, width = 1.95, height = 0.58 } = {}) {
  const hw = width * 0.5;
  const topY = beamBotY - 0.06;
  const botY = topY - height;
  for (const sx of [-1, 1]) {
    const hx = cx + sx * (hw * 0.62);
    addBox(b, hx - 0.045, hx + 0.045, topY - 0.05, beamBotY + 0.08, z - 0.045, z + 0.045, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addBox(b, cx - hw, cx + hw, botY, topY, z - 0.075, z + 0.075, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw + 0.12, cx + hw - 0.12, botY + 0.10, topY - 0.10, z + 0.055, z + 0.105, FOLK_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - hw + 0.26, cx + hw - 0.26, botY + 0.20, topY - 0.20, z + 0.095, z + 0.135, FOLK_PAL.ochre, BUCKET.MATTE, { bottom: true });
}

/**
 * Clean Korean square stone garden lantern (banghyeong seokdeung).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.84 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, FOLK_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.50 * s, r0: 0.40 * s, r1: 0.22 * s, sides: 4, hex: FOLK_PAL.graniteMid, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.48 * s, y1: y + 1.38 * s, r0: 0.17 * s, r1: 0.15 * s, sides: 4, hex: FOLK_PAL.graniteLight, capTop: false, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.36 * s, y1: y + 1.62 * s, r0: 0.21 * s, r1: 0.42 * s, sides: 4, hex: FOLK_PAL.graniteBright, capTop: true, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.60 * s, y1: y + 2.14 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: FOLK_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false, capBot: false });
  const cOff = 0.172 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.60 * s, y + 2.16 * s, mz - 0.042 * s, mz + 0.042 * s, FOLK_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.12 * s, y1: y + 2.24 * s, r0: 0.56 * s, r1: 0.58 * s, sides: 4, hex: FOLK_PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.54 * s, r0: 0.58 * s, r1: 0.16 * s, sides: 4, hex: FOLK_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.52 * s, y1: y + 2.74 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: FOLK_PAL.graniteBright, capTop: false, capBot: false });
}

/**
 * Clean solid 3D Heritage Scholar Memorial Stele (fl2 = 0).
 */
function addCleanScholarStele(b, { x = 0, z = 0, y = 0, scale = 0.92 } = {}) {
  const s = scale;
  addBox(b, x - 1.05 * s, x + 1.05 * s, y, y + 0.30 * s, z - 0.88 * s, z + 0.88 * s, FOLK_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.74 * s, x + 0.74 * s, y + 0.28 * s, y + 0.62 * s, z - 0.60 * s, z + 0.60 * s, FOLK_PAL.graniteBright, BUCKET.MATTE);
  addTaperedBox(
    b,
    x - 0.58 * s, x + 0.58 * s, z - 0.22 * s, z + 0.22 * s,
    x - 0.48 * s, x + 0.48 * s, z - 0.18 * s, z + 0.18 * s,
    y + 0.60 * s, y + 2.86 * s, FOLK_PAL.graniteLight, true, BUCKET.MATTE
  );
  addBox(b, x - 0.38 * s, x + 0.38 * s, y + 1.02 * s, y + 2.56 * s, z + 0.14 * s, z + 0.26 * s, FOLK_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.26 * s, x + 0.26 * s, y + 2.26 * s, y + 2.38 * s, z + 0.23 * s, z + 0.295 * s, FOLK_PAL.ochre, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.62 * s, x + 0.62 * s, y + 2.82 * s, y + 3.04 * s, z - 0.28 * s, z + 0.28 * s, FOLK_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, x - 0.42 * s, x + 0.42 * s, y + 3.02 * s, y + 3.18 * s, z - 0.18 * s, z + 0.18 * s, FOLK_PAL.graniteBright, BUCKET.MATTE);
}

/**
 * Grounded heritage bench (granite or cedar timber).
 */
function addCleanBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'granite' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.66;
      addLocalBox(b, xf, lx - 0.15, lx + 0.15, y, y + 0.40, -0.22, 0.22, FOLK_PAL.graniteDark, BUCKET.MATTE);
    }
    addLocalBox(b, xf, -hl, hl, y + 0.38, y + 0.50, -0.28, 0.28, FOLK_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.74;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.46, -0.24, 0.22, FOLK_PAL.hanokDark, BUCKET.MATTE);
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.42, y + 0.86, -0.27, -0.19, FOLK_PAL.hanokDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.21, 0.25, FOLK_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.82, -0.24, -0.16, FOLK_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Solid 3D Korean Courtyard Wall (damjang / doldam) with pitched giwa or
 * stone coping AND solid -Y bottom soffit pierced >= 40 mm by the wall top.
 */
function addSolidHanokWall(b, {
  x0, x1, z0, z1, y = 0, height = 2.25, axis = 'x',
  plinthHex = FOLK_PAL.graniteMid, wallHex = FOLK_PAL.plasterWarm, capHex = FOLK_PAL.giwaDark,
} = {}) {
  const yPlinth = y + height * 0.32;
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
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], FOLK_PAL.hanokDark);
  } else {
    const cx = (x0 + x1) * 0.5;
    const ht = (x1 - x0) * 0.5;
    const capY0 = yBody - 0.05;
    const cx0 = cx - ht - 0.16, cx1 = cx + ht + 0.16;
    const cz0 = z0 - 0.04, cz1 = z1 + 0.04;
    addBox(b, cx - ht - 0.05, cx + ht + 0.05, y, yPlinth, z0, z1, plinthHex, BUCKET.MATTE);
    addBox(b, cx - ht, cx + ht, yPlinth - 0.02, yBody, z0 + 0.04, z1 - 0.04, wallHex, BUCKET.MATTE);
    addTaperedBox(b, cx0, cx1, cz0, cz1, cx - 0.06, cx + 0.06, cz0, cz1, capY0, yPeak, capHex, true, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [cx0, capY0, cz0], [cx1, capY0, cz0], [cx1, capY0, cz1], [cx0, capY0, cz1], FOLK_PAL.hanokDark);
  }
}

/**
 * Veranda railing trimmed cleanly between columns (>= 35 mm inset from faces).
 */
function addPavilionBayRail(b, {
  x0, z0, x1, z1, yDeck, height = 0.72,
  railHex = FOLK_PAL.cedarLight, postHex = FOLK_PAL.hanokDark,
  accentHex = FOLK_PAL.cedarMid,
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
    addBox(b, xa, xb, yDeck + height - 0.10, yDeck + height, cz - 0.084, cz + 0.084, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, xa + 0.06, xb - 0.06, yDeck + height * 0.46, yDeck + height * 0.56, cz - 0.024, cz + 0.024, accentHex, BUCKET.MATTE, { bottom: true });
    const midX = (xa + xb) * 0.5;
    addBox(b, midX - 0.046, midX + 0.046, yDeck - 0.02, yDeck + height - 0.06, cz - 0.050, cz + 0.050, postHex, BUCKET.MATTE);
  } else {
    const za = Math.min(z0, z1);
    const zb = Math.max(z0, z1);
    const cx = (x0 + x1) * 0.5;
    addBox(b, cx - 0.084, cx + 0.084, yDeck + height - 0.10, yDeck + height, za, zb, railHex, BUCKET.MATTE, { bottom: true });
    addBox(b, cx - 0.024, cx + 0.024, yDeck + height * 0.46, yDeck + height * 0.56, za + 0.06, zb - 0.06, accentHex, BUCKET.MATTE, { bottom: true });
    const midZ = (za + zb) * 0.5;
    addBox(b, cx - 0.050, cx + 0.050, yDeck - 0.02, yDeck + height - 0.06, midZ - 0.046, midZ + 0.046, postHex, BUCKET.MATTE);
  }
}

// ============================================================================
// Archetype 1: shared-kr-yangban-gotaek.glb
// Grand 99-Kan Joseon Aristocratic Manor (Seongyojang / Unjoru / Nogudang style)
// Footprint: 44.0 x 36.0 m | Peak: 9.80 m | Skirt: minY = -7.50 m
// ============================================================================

function buildYangbanGotaek() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8101,
  });

  // 1) Spacious Raked-Earth Courtyard (Madang) & Deep Stone Skirt (44.0 x 36.0 m, minY = -7.50 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -17.4, z1: 17.4,
    topY: 0.0,
    skirtDepth: 7.5,
    topHex: FOLK_PAL.madangWarm,
    sideHex: FOLK_PAL.graniteDark,
    copingHex: FOLK_PAL.graniteMid,
    batter: 0.60,
    courses: 2,
    topSurface: true,
  });

  // Solid 3D granite axial approach path through open 5.6 m sotdaemun gate into madang
  addBox(b, -2.6, 2.6, 0.0, 0.04, -2.6, 17.0, FOLK_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -11.4, -2.6, 0.0, 0.04, 0.2, 2.8, FOLK_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 2.6, 11.4, 0.0, 0.04, -1.6, 1.0, FOLK_PAL.graniteLight, BUCKET.MATTE);

  // 2) Commanding Elevated Master's Hall (Sarangchae, coll [-12.0, 12.0, -13.0, -4.5, 9.8])
  addBox(b, -11.8, 11.8, 0.0, 0.62, -12.8, -4.7, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -11.2, 11.2, 0.60, 1.18, -12.3, -5.0, FOLK_PAL.graniteLight, BUCKET.MATTE);

  addFlushStairs(b, {
    x0: -2.4, x1: 2.4, z0: -4.85, z1: -2.75, yBot: 0.0, yTop: 1.20, steps: 3,
    dir: '+z', stepHex: FOLK_PAL.graniteBright, altHex: FOLK_PAL.graniteLight, cheekHex: FOLK_PAL.graniteDark,
  });

  const sDeck = 1.44;
  addBox(b, -10.8, 10.8, 1.16, sDeck, -11.8, -5.3, FOLK_PAL.maruLight, BUCKET.MATTE);

  const mainRoof = addClosedPaljakRoof(b, {
    cx: 0.0, cz: -8.6,
    eaveX: 12.5, eaveZ: 5.2, ridgeX: 7.4,
    eaveH: 5.42, ridgeH: 9.20, topH: 9.80,
    eaveLift: 0.42, ridgeLift: 0.20,
    roofThick: 0.36, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  // Master's hall plaster room core strictly below outer roof tiles across entire rect
  const sRoomX0 = -8.6, sRoomX1 = 8.6, sRoomZ0 = -10.8, sRoomZ1 = -6.6;
  const sWallTop = minRoofTopOverRect(mainRoof, sRoomX0, sRoomX1, sRoomZ0, sRoomZ1) - 0.14;
  addBox(b, sRoomX0, sRoomX1, sDeck - 0.02, sWallTop, sRoomZ0, sRoomZ1, FOLK_PAL.plasterWarm, BUCKET.MATTE);

  // Glowing 3D hanji-lattice doors on front (+Z) 3 grand bays
  addSolidHanjiDoors(b, {
    u0: -7.6, u1: 7.6, y0: sDeck + 0.14, y1: 4.18, wallCoord: sRoomZ1,
    face: '+z', bays: 3, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });

  // Unpainted noble timber columns (4x2 perimeter) seated into roof soffit
  const sColXs = [-10.2, -3.4, 3.4, 10.2];
  const sColZs = [-11.3, -5.8];
  const colHalf = 0.15;
  let minSFront = Infinity, minSSide = Infinity;
  for (const px of sColXs) {
    for (const pz of sColZs) {
      const { colTop } = computeSeatedColTop(mainRoof, px, pz, colHalf);
      if (pz === -5.8) minSFront = Math.min(minSFront, colTop);
      if (Math.abs(px) > 9.0) minSSide = Math.min(minSSide, colTop);
      if (pz === -5.8) {
        addBox(b, px - 0.22, px + 0.22, sDeck - 0.02, sDeck + 0.18, pz - 0.22, pz + 0.22, FOLK_PAL.graniteBright, BUCKET.MATTE);
      }
      addBox(b, px - colHalf, px + colHalf, sDeck - 0.02, colTop, pz - colHalf, pz + colHalf, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }

  // Carved maru veranda railings on outer front bays (center stair bay open)
  addPavilionBayRail(b, { x0: -10.05, z0: -5.8, x1: -3.55, z1: -5.8, yDeck: sDeck, height: 0.74 });
  addPavilionBayRail(b, { x0: 3.55, z0: -5.8, x1: 10.05, z1: -5.8, yDeck: sDeck, height: 0.74 });

  // Perimeter tie beams (inset >= 40 mm from column faces) + hyeonpan signboard + hanging lanterns
  const sfBeamTop = Math.min(minSFront - 0.06, minRoofTopOverRect(mainRoof, -10.2, 10.2, -5.90, -5.70) - 0.10);
  const ssBeamTop = Math.min(minSSide - 0.06, minRoofTopOverRect(mainRoof, 10.10, 10.30, -11.3, -5.8) - 0.10);
  addBox(b, -10.20, 10.20, sfBeamTop - 0.34, sfBeamTop, -5.90, -5.70, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  for (const sx of [-10.20, 10.20]) {
    addBox(b, sx - 0.10, sx + 0.10, ssBeamTop - 0.34, ssBeamTop, -11.16, -5.94, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addSolidSignboard(b, { cx: 0.0, z: -5.80, beamBotY: sfBeamTop - 0.34, width: 2.30, height: 0.62 });
  addHangingLantern(b, { cx: -6.80, cz: -5.80, beamBotY: sfBeamTop - 0.34, rodLen: 0.38, bodyH: 0.40 });
  addHangingLantern(b, { cx: 6.80, cz: -5.80, beamBotY: sfBeamTop - 0.34, rodLen: 0.38, bodyH: 0.40 });

  // 3) West Inner Wing (Anchae Quarters, coll [-17.8, -12.0, -4.0, 7.8, 5.4])
  addBox(b, -17.5, -12.3, 0.0, 0.68, -3.7, 7.5, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -17.2, -12.6, 0.66, 0.84, -3.4, 7.2, FOLK_PAL.maruLight, BUCKET.MATTE);
  const wRoof = addClosedMatbaeRoof(b, {
    x0: -17.85, x1: -11.95, z0: -4.1, z1: 7.9,
    eaveY: 3.46, ridgeY: 5.20, finialTopY: 5.42, axis: 'z', roofThick: 0.32,
  });
  const wWallTop = minRoofTopOverRect(wRoof, -16.8, -13.6, -2.9, 6.7) - 0.14;
  addBox(b, -16.8, -13.6, 0.82, wWallTop, -2.9, 6.7, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: -2.0, u1: 5.8, y0: 1.00, y1: 2.86, wallCoord: -13.6,
    face: '+x', bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  for (const wz of [-3.0, 6.8]) {
    for (const wx of [-17.0, -12.8]) {
      const { colTop } = computeSeatedColTop(wRoof, wx, wz, 0.13);
      addBox(b, wx - 0.13, wx + 0.13, 0.82, colTop, wz - 0.13, wz + 0.13, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }
  // Tiled dividing wall (damjang) joining west wing toward rear corner
  addSolidHanokWall(b, {
    x0: -15.3, x1: -14.7, z0: -12.6, z1: -4.4, y: 0.0, height: 2.35, axis: 'z',
  });

  // 4) East Wing: Projecting Hwalraejeong Viewing Pavilion & Corner Lotus Pool (coll [12.0, 18.0, -4.0, 8.6, 5.6])
  addBox(b, 12.4, 17.6, 0.0, 0.72, -3.7, 2.7, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 12.7, 17.3, 0.70, 0.90, -3.4, 2.4, FOLK_PAL.maruLight, BUCKET.MATTE);
  const eRoof = addClosedMatbaeRoof(b, {
    x0: 11.95, x1: 18.05, z0: -4.1, z1: 3.1,
    eaveY: 3.55, ridgeY: 5.25, finialTopY: 5.56, axis: 'z', roofThick: 0.30,
  });
  const eWallTop = minRoofTopOverRect(eRoof, 13.8, 16.6, -2.5, 1.5) - 0.14;
  addBox(b, 13.8, 16.6, 0.88, eWallTop, -2.5, 1.5, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: -1.6, u1: 0.6, y0: 1.06, y1: 2.84, wallCoord: 13.8,
    face: '-x', bays: 1, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  for (const ex of [13.0, 17.0]) {
    for (const ez of [-3.0, 2.0]) {
      const { colTop } = computeSeatedColTop(eRoof, ex, ez, 0.13);
      addBox(b, ex - 0.13, ex + 0.13, 0.88, colTop, ez - 0.13, ez + 0.13, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }
  addPavilionBayRail(b, { x0: 13.15, z0: 2.0, x1: 16.85, z1: 2.0, yDeck: 0.90, height: 0.68 });

  // Corner Lotus Pool directly south of east viewing pavilion: single flush matte water surface (BUCKET.MATTE)
  const pX0 = 12.2, pX1 = 17.8, pZ0 = 3.0, pZ1 = 8.4, cw = 0.44, ch = 0.42;
  addBox(b, pX0, pX1, 0.0, ch, pZ0, pZ0 + cw, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, pX0, pX1, 0.0, ch, pZ1 - cw, pZ1, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, pX0, pX0 + cw, 0.0, ch, pZ0 + cw, pZ1 - cw, FOLK_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, pX1 - cw, pX1, 0.0, ch, pZ0 + cw, pZ1 - cw, FOLK_PAL.graniteLight, BUCKET.MATTE);
  const wY = 0.24;
  addBox(
    b,
    pX0 + cw - 0.04, pX1 - cw + 0.04,
    0.0, wY,
    pZ0 + cw - 0.04, pZ1 - cw + 0.04,
    FOLK_PAL.waterMid, BUCKET.MATTE
  );
  for (const [lx, lz, hasBloom] of [[14.3, 5.2, true], [15.9, 6.5, false]]) {
    addPolyFrustum(b, {
      cx: lx, cz: lz, y0: wY - 0.02, y1: wY + 0.055,
      r0: 0.44, r1: 0.42, sides: 6, hex: FOLK_PAL.lotusLeaf, capTop: true, capBot: false,
    });
    if (hasBloom) {
      addPolyFrustum(b, {
        cx: lx, cz: lz, y0: wY + 0.045, y1: wY + 0.21,
        r0: 0.13, r1: 0.04, sides: 5, hex: FOLK_PAL.lotusBloom, capTop: true, capBot: false,
      });
    }
  }

  // 5) Elevated Formal Outer Gatehouse (Sotdaemun) & Servants' Wing (Haengnangchae)
  for (const sx of [-1, 1]) {
    const xA = sx < 0 ? -14.8 : 3.55;
    const xB = sx < 0 ? -3.55 : 14.8;
    addBox(b, xA, xB, 0.0, 0.44, 12.1, 14.9, FOLK_PAL.graniteMid, BUCKET.MATTE);
    const rX0 = sx < 0 ? xA - 0.35 : xA - 0.12;
    const rX1 = sx < 0 ? xB + 0.12 : xB + 0.35;
    const wingRoof = addClosedMatbaeRoof(b, {
      x0: rX0, x1: rX1, z0: 11.65, z1: 15.35,
      eaveY: 3.16, ridgeY: 4.42, axis: 'x', roofThick: 0.30,
    });
    const wingWallTop = minRoofTopOverRect(wingRoof, xA + 0.2, xB - 0.2, 12.35, 14.65) - 0.14;
    addBox(b, xA + 0.2, xB - 0.2, 0.42, wingWallTop, 12.35, 14.65, FOLK_PAL.plasterWarm, BUCKET.MATTE);
    addSolidHanjiDoors(b, {
      u0: xA + 2.4, u1: xB - 2.4, y0: 0.96, y1: 2.38, wallCoord: 14.65,
      face: '+z', bays: 1, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
      glowHex: FOLK_PAL.glowHanji,
    });
  }

  // Elevated Central Sotdaemun Gate Roof (open 5.6 m walkable archway at x: -2.8..2.8)
  const gateRoof = addClosedMatbaeRoof(b, {
    x0: -3.65, x1: 3.65, z0: 11.55, z1: 15.45,
    eaveY: 4.18, ridgeY: 5.56, finialTopY: 5.82, axis: 'x', roofThick: 0.32,
  });
  let minGateCol = Infinity;
  for (const gx of [-3.05, 3.05]) {
    for (const gz of [12.35, 14.65]) {
      const { colTop } = computeSeatedColTop(gateRoof, gx, gz, 0.16);
      minGateCol = Math.min(minGateCol, colTop);
      addBox(b, gx - 0.16, gx + 0.16, 0.0, colTop, gz - 0.16, gz + 0.16, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }
  const gateBeamTop = Math.min(minGateCol - 0.06, minRoofTopOverRect(gateRoof, -3.05, 3.05, 14.54, 14.76) - 0.10);
  addBox(b, -3.05, 3.05, gateBeamTop - 0.32, gateBeamTop, 14.55, 14.75, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addSolidSignboard(b, { cx: 0.0, z: 14.65, beamBotY: gateBeamTop - 0.32, width: 1.90, height: 0.54 });

  // Open timber double gate leaves grounded into threshold sockets and hinged to piers (>= 80 mm panel clearance)
  for (const sx of [-1, 1]) {
    const px = sx * 2.75;
    const gx = sx * 3.05;
    addBox(b, px - 0.06, px + 0.06, 0.0, 3.10, 11.45, 13.25, FOLK_PAL.cedarDark, BUCKET.MATTE);
    for (const hy of [0.65, 2.35]) {
      addBox(b, Math.min(px, gx), Math.max(px, gx), hy, hy + 0.10, 12.28, 12.42, FOLK_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
    }
  }

  // 6) Specimen Ancient Ginkgo, Korean Red Pine, Courtyard Lantern & Bench
  addGroundedGinkgo(b, { x: -17.6, z: 12.6, y: 0.0, scale: 1.04, seed: 8113 });
  addGroundedPine(b, { x: 17.4, z: -12.6, y: 0.0, scale: 1.02, leanX: -0.45, leanZ: 0.28, seed: 8129 });
  addCleanStoneLantern(b, { x: -4.2, z: 4.8, y: 0.0, scale: 0.86 });
  addCleanBench(b, { x: 7.4, z: 6.4, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-folk-village-cluster.glb
// Authentic Korean Historic Folk Village Hamlet (Oeam / Museom / Wanggok style)
// Footprint: 44.0 x 38.0 m | Peak: 10.40 m (Zelkova) | Skirt: minY = -7.20 m
// ============================================================================

function buildFolkVillageCluster() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8201,
  });

  // 1) Village Ground & Deep Fieldstone Skirt (44.0 x 38.0 m, minY = -7.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -18.4, z1: 18.4,
    topY: 0.0,
    skirtDepth: 7.2,
    topHex: FOLK_PAL.earthLane,
    sideHex: FOLK_PAL.stoneDark,
    copingHex: FOLK_PAL.graniteMid,
    batter: 0.60,
    courses: 2,
    topSurface: true,
  });

  // Non-overlapping winding stone-flagged village lanes seated flush at y = 0.0..0.035 m
  addBox(b, -2.2, 2.2, 0.0, 0.035, 6.2, 18.0, FOLK_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -2.2, 2.2, 0.0, 0.035, -4.0, 1.8, FOLK_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -9.2, -2.2, 0.0, 0.035, 2.4, 5.4, FOLK_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 2.2, 9.2, 0.0, 0.035, 1.2, 4.2, FOLK_PAL.graniteBright, BUCKET.MATTE);

  // 2) Central Tiled Courtyard Hanok (Giwa-jip, coll [-7.5, 7.5, -13.5, -5.0, 6.9])
  addBox(b, -7.2, 7.2, 0.0, 0.66, -13.2, -5.4, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -6.9, 6.9, 0.64, 0.84, -12.9, -5.7, FOLK_PAL.maruLight, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -1.8, x1: 1.8, z0: -5.4, z1: -4.1, yBot: 0.0, yTop: 0.72, steps: 3,
    dir: '+z', stepHex: FOLK_PAL.graniteBright, altHex: FOLK_PAL.graniteLight, cheekHex: FOLK_PAL.graniteDark,
  });

  const cRoof = addClosedPaljakRoof(b, {
    cx: 0.0, cz: -9.3,
    eaveX: 7.65, eaveZ: 4.35, ridgeX: 4.45,
    eaveH: 3.84, ridgeH: 6.40, topH: 6.86,
    eaveLift: 0.34, ridgeLift: 0.16,
    roofThick: 0.32, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });
  const cWallTop = minRoofTopOverRect(cRoof, -5.5, 5.5, -11.5, -7.4) - 0.14;
  addBox(b, -5.5, 5.5, 0.82, cWallTop, -11.5, -7.4, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: -4.8, u1: 4.8, y0: 1.00, y1: 2.95, wallCoord: -7.4,
    face: '+z', bays: 3, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  let minCFront = Infinity;
  for (const px of [-6.4, -2.1, 2.1, 6.4]) {
    for (const pz of [-12.4, -6.2]) {
      const { colTop } = computeSeatedColTop(cRoof, px, pz, 0.135);
      if (pz === -6.2) minCFront = Math.min(minCFront, colTop);
      addBox(b, px - 0.135, px + 0.135, 0.82, colTop, pz - 0.135, pz + 0.135, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }
  const cBeamTop = Math.min(minCFront - 0.06, minRoofTopOverRect(cRoof, -6.4, 6.4, -6.30, -6.10) - 0.10);
  addBox(b, -6.4, 6.4, cBeamTop - 0.28, cBeamTop, -6.29, -6.11, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addHangingLantern(b, { cx: 0.0, cz: -6.20, beamBotY: cBeamTop - 0.28, rodLen: 0.32, bodyH: 0.36 });

  // 3) West & East Golden-Straw Thatched Farmhouses (Choga-jip)
  const buildChogaHouse = ({ cx, cz, faceDir }) => {
    addBox(b, cx - 3.9, cx + 3.9, 0.0, 0.48, cz - 4.5, cz + 4.5, FOLK_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, cx - 3.6, cx + 3.6, 0.46, 0.64, cz - 4.2, cz + 4.2, FOLK_PAL.maruLight, BUCKET.MATTE);
    const chRoof = addClosedChogaRoof(b, {
      cx, cz, eaveX: 4.35, eaveZ: 4.95, eaveH: 2.74, ridgeH: 4.98, roofThick: 0.34, ridgeAxis: 'z',
    });
    const wX0 = faceDir === '+x' ? cx - 2.6 : cx - 1.6;
    const wX1 = faceDir === '+x' ? cx + 1.6 : cx + 2.6;
    const wZ0 = cz - 3.0;
    const wZ1 = cz + 3.0;
    const wallTop = minRoofTopOverRect(chRoof, wX0, wX1, wZ0, wZ1) - 0.14;
    addBox(b, wX0, wX1, 0.62, wallTop, wZ0, wZ1, FOLK_PAL.clayWall, BUCKET.MATTE);
    const doorWallX = faceDir === '+x' ? wX1 : wX0;
    addSolidHanjiDoors(b, {
      u0: cz - 2.1, u1: cz + 2.1, y0: 0.80, y1: 2.24, wallCoord: doorWallX,
      face: faceDir, bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
      glowHex: FOLK_PAL.glowHanji,
    });
    const porchX = faceDir === '+x' ? cx + 3.1 : cx - 3.1;
    const backX = faceDir === '+x' ? cx - 3.1 : cx + 3.1;
    for (const pz of [cz - 3.1, cz + 3.1]) {
      for (const px of [porchX, backX]) {
        const { colTop } = computeSeatedColTop(chRoof, px, pz, 0.12);
        addBox(b, px - 0.12, px + 0.12, 0.62, colTop, pz - 0.12, pz + 0.12, FOLK_PAL.cedarDark, BUCKET.MATTE);
      }
    }
  };
  buildChogaHouse({ cx: -13.9, cz: 3.4, faceDir: '+x' });
  buildChogaHouse({ cx: 13.9, cz: 2.4, faceDir: '-x' });

  // 4) Low Fieldstone-and-Earth Village Walls (Doldam) with closed -Y coping soffits
  addSolidHanokWall(b, {
    x0: -19.2, x1: -9.0, z0: -15.4, z1: -14.8, y: 0.0, height: 1.55, axis: 'x',
    plinthHex: FOLK_PAL.graniteDark, wallHex: FOLK_PAL.clayWall, capHex: FOLK_PAL.graniteMid,
  });
  addSolidHanokWall(b, {
    x0: 9.0, x1: 19.2, z0: -15.4, z1: -14.8, y: 0.0, height: 1.55, axis: 'x',
    plinthHex: FOLK_PAL.graniteDark, wallHex: FOLK_PAL.clayWall, capHex: FOLK_PAL.graniteMid,
  });
  addSolidHanokWall(b, {
    x0: -18.2, x1: -8.6, z0: 11.4, z1: 12.0, y: 0.0, height: 1.45, axis: 'x',
    plinthHex: FOLK_PAL.graniteDark, wallHex: FOLK_PAL.clayWall, capHex: FOLK_PAL.graniteMid,
  });
  addSolidHanokWall(b, {
    x0: 8.6, x1: 18.2, z0: 11.4, z1: 12.0, y: 0.0, height: 1.45, axis: 'x',
    plinthHex: FOLK_PAL.graniteDark, wallHex: FOLK_PAL.clayWall, capHex: FOLK_PAL.graniteMid,
  });

  // 5) Terraced Jangdokdae Earthenware Jar Platform (coll [-14.5, -9.7, -11.5, -7.5, 1.8])
  addBox(b, -14.4, -9.8, 0.0, 0.36, -11.4, -7.6, FOLK_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -14.1, -10.1, 0.34, 0.62, -11.1, -7.9, FOLK_PAL.graniteLight, BUCKET.MATTE);
  const jars = [
    [-13.4, -10.3, 0.96], [-12.1, -10.3, 1.04], [-10.8, -10.3, 0.90],
    [-12.8, -8.8, 0.86], [-11.3, -8.8, 0.82],
  ];
  for (const [jx, jz, js] of jars) {
    addSolidJangdok(b, { x: jx, z: jz, y: 0.62, scale: js });
  }

  // 6) Traditional Village Stone Well (Umul) in Northeast Yard (x: 12.6, z: -10.2)
  const wellX = 12.6, wellZ = -10.2;
  addWeldedLathe(b, {
    cx: wellX, cz: wellZ, sides: 8,
    rings: [
      { y: 0.0, r: 1.18 },
      { y: 0.76, r: 1.12 },
      { y: 0.82, r: 0.94 },
    ],
    segHexes: [FOLK_PAL.graniteDark, FOLK_PAL.graniteBright],
    capBot: false, capTop: true,
  });
  addPolyFrustum(b, {
    cx: wellX, cz: wellZ, y0: 0.81, y1: 0.86, r0: 0.76, r1: 0.76, sides: 8,
    hex: FOLK_PAL.waterDeep, capTop: true, capBot: false,
  });

  // 7) Monumental Village Zelkova Tree (Dangsan-namu, coll [-1.5, 1.9, 2.1, 5.5, 10.4])
  const zTreeX = 0.2, zTreeZ = 3.8;
  addPolyFrustum(b, {
    cx: zTreeX, cz: zTreeZ, y0: 0.0, y1: 0.56, r0: 1.68, r1: 1.56, sides: 8,
    hex: FOLK_PAL.graniteMid, altHex: FOLK_PAL.graniteDark, capTop: true, capBot: false,
  });
  addPolyFrustum(b, {
    cx: zTreeX, cz: zTreeZ, y0: 0.54, y1: 0.72, r0: 1.42, r1: 1.24, sides: 8,
    hex: FOLK_PAL.turfMid, capTop: true, capBot: false,
  });
  addGroundedZelkova(b, { x: zTreeX, z: zTreeZ, y: 0.66, scale: 1.0, seed: 8213 });

  // 8) Wooden Village Spirit Pole (Sotdae) on Stone Cairn + Entrance Lantern + Pyeongsang Bench
  const sotX = 5.0, sotZ = 14.4;
  addPolyFrustum(b, {
    cx: sotX, cz: sotZ, y0: 0.0, y1: 0.72, r0: 0.92, r1: 0.42, sides: 6,
    hex: FOLK_PAL.graniteDark, altHex: FOLK_PAL.graniteMid, capTop: true, capBot: false,
  });
  addContinuousTaperedTrunk(
    b,
    [
      { pos: [sotX, 0.35, sotZ], r: 0.11 },
      { pos: [sotX, 4.15, sotZ], r: 0.075 },
    ],
    [FOLK_PAL.cedarDark]
  );
  addBox(b, sotX - 0.12, sotX + 0.12, 4.08, 4.30, sotZ - 0.42, sotZ + 0.36, FOLK_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addBox(b, sotX - 0.08, sotX + 0.08, 4.24, 4.46, sotZ + 0.18, sotZ + 0.48, FOLK_PAL.cedarMid, BUCKET.MATTE, { bottom: true });

  addCleanStoneLantern(b, { x: -3.4, z: 14.8, y: 0.0, scale: 0.86 });
  addCleanBench(b, { x: 4.8, z: 6.2, y: 0.0, ry: -0.35, length: 2.2, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-scholar-house.glb
// Austere Joseon Scholar Residence & Exile House (Myeongjae / Yeoyudang / Chusa)
// Footprint: 36.0 x 30.0 m | Peak: 8.80 m | Skirt: minY = -7.20 m
// ============================================================================

function buildScholarHouse() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.05 },
    emissive: [0.96, 0.80, 0.46],
    seed: 8301,
  });

  // 1) Scholar Courtyard Ground & Deep Dressed-Stone Skirt (36.0 x 30.0 m, minY = -7.20 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 7.2,
    topHex: FOLK_PAL.plazaWarm,
    sideHex: FOLK_PAL.graniteDark,
    copingHex: FOLK_PAL.graniteMid,
    batter: 0.60,
    courses: 2,
    topSurface: true,
  });

  // Crisp flush 3D granite courtyard walkway through central gate
  addBox(b, -2.3, 2.3, 0.0, 0.035, -1.0, 14.0, FOLK_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 2.3, 9.2, 0.0, 0.035, 0.8, 3.4, FOLK_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -6.2, -2.3, 0.0, 0.035, 2.2, 4.6, FOLK_PAL.graniteLight, BUCKET.MATTE);

  // 2) Austere Unpainted Timber Main Scholar Hall (coll [-9.6, 9.6, -10.5, -2.5, 8.8])
  addBox(b, -9.4, 9.4, 0.0, 0.88, -10.3, -2.7, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -2.0, x1: 2.0, z0: -2.58, z1: -1.05, yBot: 0.0, yTop: 0.90, steps: 3,
    dir: '+z', stepHex: FOLK_PAL.graniteBright, altHex: FOLK_PAL.graniteLight, cheekHex: FOLK_PAL.graniteDark,
  });

  const yDeck = 1.14;
  addBox(b, -9.0, 9.0, 0.86, yDeck, -9.9, -3.1, FOLK_PAL.maruLight, BUCKET.MATTE);

  const mainRoof = addClosedPaljakRoof(b, {
    cx: 0.0, cz: -6.5,
    eaveX: 10.2, eaveZ: 4.8, ridgeX: 5.8,
    eaveH: 4.74, ridgeH: 8.20, topH: 8.80,
    eaveLift: 0.36, ridgeLift: 0.18,
    roofThick: 0.34, xSegs: 2, zSegs: 2, gableSplit: 0.46,
  });

  // Authentic scholar floor plan: open central daecheong wood hall flanked by two warm ondol study wings
  const wingTopL = minRoofTopOverRect(mainRoof, -7.9, -2.4, -8.8, -4.6) - 0.14;
  const wingTopR = minRoofTopOverRect(mainRoof, 2.4, 7.9, -8.8, -4.6) - 0.14;
  addBox(b, -7.9, -2.4, yDeck - 0.02, wingTopL, -8.8, -4.6, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  addBox(b, 2.4, 7.9, yDeck - 0.02, wingTopR, -8.8, -4.6, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  const backWallTop = minRoofTopOverRect(mainRoof, -2.40, 2.40, -8.74, -8.10) - 0.14;
  addBox(b, -2.40, 2.40, yDeck - 0.02, backWallTop, -8.74, -8.10, FOLK_PAL.plasterShade, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: -7.2, u1: -3.0, y0: yDeck + 0.14, y1: 3.55, wallCoord: -4.6,
    face: '+z', bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  addSolidHanjiDoors(b, {
    u0: 3.0, u1: 7.2, y0: yDeck + 0.14, y1: 3.55, wallCoord: -4.6,
    face: '+z', bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  addSolidHanjiDoors(b, {
    u0: -1.8, u1: 1.8, y0: yDeck + 0.14, y1: 3.55, wallCoord: -8.1,
    face: '+z', bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowWarm,
  });

  // Crisp square unpainted scholar columns seated cleanly into roof soffit
  const sColXs = [-8.4, -2.8, 2.8, 8.4];
  const sColZs = [-9.4, -3.6];
  const colHalf = 0.145;
  let minF = Infinity, minR = Infinity, minS = Infinity;
  for (const px of sColXs) {
    for (const pz of sColZs) {
      const { colTop } = computeSeatedColTop(mainRoof, px, pz, colHalf);
      if (pz === -3.6) minF = Math.min(minF, colTop);
      if (pz === -9.4) minR = Math.min(minR, colTop);
      if (Math.abs(px) > 7.5) minS = Math.min(minS, colTop);
      addBox(b, px - 0.21, px + 0.21, yDeck - 0.02, yDeck + 0.16, pz - 0.21, pz + 0.21, FOLK_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, px - colHalf, px + colHalf, yDeck + 0.12, colTop, pz - colHalf, pz + colHalf, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }

  // Low austere railings on outer bays of veranda
  addPavilionBayRail(b, { x0: -8.25, z0: -3.6, x1: -2.95, z1: -3.6, yDeck, height: 0.70 });
  addPavilionBayRail(b, { x0: 2.95, z0: -3.6, x1: 8.25, z1: -3.6, yDeck, height: 0.70 });

  const fBeamTop = Math.min(minF - 0.06, minRoofTopOverRect(mainRoof, -8.4, 8.4, -3.70, -3.50) - 0.10);
  const rBeamTop = Math.min(minR - 0.06, minRoofTopOverRect(mainRoof, -8.4, 8.4, -9.50, -9.30) - 0.10);
  const sBeamTop = Math.min(minS - 0.06, minRoofTopOverRect(mainRoof, 8.30, 8.50, -9.4, -3.6) - 0.10);
  addBox(b, -8.40, 8.40, fBeamTop - 0.30, fBeamTop, -3.70, -3.50, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -8.40, 8.40, rBeamTop - 0.30, rBeamTop, -9.50, -9.30, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  for (const sx of [-8.40, 8.40]) {
    addBox(b, sx - 0.10, sx + 0.10, sBeamTop - 0.30, sBeamTop, -9.26, -3.74, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  addSolidSignboard(b, { cx: 0.0, z: -3.60, beamBotY: fBeamTop - 0.30, width: 2.05, height: 0.58 });
  addHangingLantern(b, { cx: -5.60, cz: -3.60, beamBotY: fBeamTop - 0.30, rodLen: 0.34, bodyH: 0.38 });
  addHangingLantern(b, { cx: 5.60, cz: -3.60, beamBotY: fBeamTop - 0.30, rodLen: 0.34, bodyH: 0.38 });

  // 3) East Side Study / Ancestral Shrine Wing (Seojae, coll [9.6, 14.6, -1.6, 7.4, 5.2])
  addBox(b, 9.8, 14.4, 0.0, 0.66, -1.25, 7.05, FOLK_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 9.92, 14.28, 0.64, 0.80, -1.05, 6.85, FOLK_PAL.maruLight, BUCKET.MATTE);
  const eRoof = addClosedMatbaeRoof(b, {
    x0: 9.65, x1: 14.65, z0: -1.50, z1: 7.35,
    eaveY: 3.30, ridgeY: 4.95, finialTopY: 5.18, axis: 'z', roofThick: 0.30,
  });
  const eWallTop = minRoofTopOverRect(eRoof, 10.7, 13.8, -0.65, 6.45) - 0.14;
  addBox(b, 10.7, 13.8, 0.78, eWallTop, -0.65, 6.45, FOLK_PAL.plasterWarm, BUCKET.MATTE);
  addSolidHanjiDoors(b, {
    u0: 0.05, u1: 5.55, y0: 0.96, y1: 2.74, wallCoord: 10.7,
    face: '-x', bays: 2, mullionHex: FOLK_PAL.cedarDark, frameHex: FOLK_PAL.hanokDark,
    glowHex: FOLK_PAL.glowHanji,
  });
  for (const ez of [-0.75, 6.45]) {
    for (const ex of [10.15, 14.05]) {
      const { colTop } = computeSeatedColTop(eRoof, ex, ez, 0.125);
      addBox(b, ex - 0.125, ex + 0.125, 0.78, colTop, ez - 0.125, ez + 0.125, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }

  // 4) Neat Courtyard Wall (Damjang) & Simple Scholar Entrance Gate (Pyeongdaemun)
  addSolidHanokWall(b, { x0: -14.8, x1: 14.8, z0: -12.7, z1: -12.1, y: 0.0, height: 2.20, axis: 'x' });
  addSolidHanokWall(b, { x0: -14.8, x1: -14.2, z0: -11.7, z1: 10.6, y: 0.0, height: 2.15, axis: 'z' });
  addSolidHanokWall(b, { x0: -11.1, x1: -3.0, z0: 10.7, z1: 11.3, y: 0.0, height: 2.25, axis: 'x' });
  addSolidHanokWall(b, { x0: 3.0, x1: 11.1, z0: 10.7, z1: 11.3, y: 0.0, height: 2.25, axis: 'x' });

  const gRoof = addClosedMatbaeRoof(b, {
    x0: -3.45, x1: 3.45, z0: 9.60, z1: 12.40,
    eaveY: 3.25, ridgeY: 4.25, finialTopY: 4.48, axis: 'x', roofThick: 0.34,
  });
  let minGCol = Infinity;
  for (const gx of [-2.85, 2.85]) {
    for (const gz of [10.25, 11.75]) {
      const { colTop } = computeSeatedColTop(gRoof, gx, gz, 0.125);
      minGCol = Math.min(minGCol, colTop);
      addBox(b, gx - 0.19, gx + 0.19, 0.0, 0.30, gz - 0.19, gz + 0.19, FOLK_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, gx - 0.125, gx + 0.125, 0.26, colTop, gz - 0.125, gz + 0.125, FOLK_PAL.walnut, BUCKET.MATTE);
    }
  }
  const gBeamTop = Math.min(minGCol - 0.05, minRoofTopOverRect(gRoof, -2.85, 2.85, 11.66, 11.84) - 0.10);
  addBox(b, -2.85, 2.85, gBeamTop - 0.28, gBeamTop, 11.67, 11.83, FOLK_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  addHangingLantern(b, { cx: 0.0, cz: 11.0, beamBotY: gRoof.meshBotY(0.0, 11.0), rodLen: 0.65, bodyH: 0.36 });
  for (const sx of [-1, 1]) {
    const px = sx * 2.55;
    const gx = sx * 2.85;
    addBox(b, px - 0.055, px + 0.055, 0.0, 2.52, 9.45, 10.95, FOLK_PAL.cedarDark, BUCKET.MATTE);
    for (const hy of [0.55, 1.95]) {
      addBox(b, Math.min(px, gx), Math.max(px, gx), hy, hy + 0.09, 10.18, 10.32, FOLK_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
    }
  }

  // 5) Carved Stone Scholar's Water Basin (Seokjo), Memorial Stele, Bamboo, Plum & Ginkgo
  const basX = -6.8, basZ = 3.4;
  addWeldedLathe(b, {
    cx: basX, cz: basZ, sides: 8,
    rings: [
      { y: 0.0, r: 0.72 },
      { y: 0.30, r: 0.48 },
      { y: 0.82, r: 0.96 },
      { y: 0.92, r: 0.88 },
    ],
    segHexes: [FOLK_PAL.graniteDark, FOLK_PAL.graniteMid, FOLK_PAL.graniteBright],
    capBot: false, capTop: true,
  });
  addPolyFrustum(b, {
    cx: basX, cz: basZ, y0: 0.91, y1: 0.955, r0: 0.70, r1: 0.70, sides: 8,
    hex: FOLK_PAL.waterMid, capTop: true, capBot: false,
  });

  addCleanScholarStele(b, { x: -10.2, z: 5.4, y: 0.0, scale: 0.92 });
  addGroundedBambooGrove(b, { x: -12.0, z: -8.8, y: 0.0, seed: 8317 });
  addGroundedGinkgo(b, { x: -11.4, z: 0.6, y: 0.0, scale: 0.92, seed: 8329 });
  addGroundedPlumTree(b, { x: 12.2, z: -8.6, y: 0.0, scale: 0.96, seed: 8347 });

  addCleanStoneLantern(b, { x: 3.4, z: 6.4, y: 0.0, scale: 0.84 });
  addCleanBench(b, { x: 5.6, z: 7.4, y: 0.0, ry: 0.0, length: 2.0, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'yangban-gotaek': {
    id: 'shared-kr-yangban-gotaek',
    prefix: 'kr_yangban_gotaek',
    name: 'Korean Joseon Aristocratic Yangban Gotaek Manor Archetype (한국 조선 양반 고택 아키타입)',
    origin: [128.885069, 37.786344],
    exR: 28,
    tcR: 30,
    near: 1550,
    pre: 310,
    ev: 620,
    emissiveNight: 1.24,
    treePrefix: '양반고택',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing grand Korean Joseon aristocratic manors (yangban gotaek) with an elevated formal outer gatehouse (sotdaemun) and flanking servants wings (haengnangchae), spacious raked-earth courtyard (madang), commanding raised master hall (sarangchae) with closed dark giwa paljak roof and glowing hanji-lattice doors, west inner quarters (anchae) wing, east viewing pavilion overlooking a corner matte lotus pool, ancient golden autumn ginkgo and Korean red pine trees, stone lantern, bench, and deep stone retaining skirt (est, approxFacade, approxDims).',
    build: buildYangbanGotaek,
    makeBaseColl: (h) => [
      [-12.0, 12.0, -13.0, -4.5, +h.toFixed(2)],
      [-17.8, -12.0, -4.0, 7.8, 5.4],
      [12.0, 18.0, -4.0, 8.6, 5.6],
      [-15.0, -3.0, 11.6, 15.4, 5.2],
      [3.0, 15.0, 11.6, 15.4, 5.2],
    ],
  },
  'folk-village-cluster': {
    id: 'shared-kr-folk-village-cluster',
    prefix: 'kr_folk_village_cluster',
    name: 'Korean Historic Folk Village Hamlet Cluster Archetype (한국 전통 민속마을 군락 아키타입)',
    origin: [127.018409, 36.730271],
    exR: 28,
    tcR: 30,
    near: 1550,
    pre: 310,
    ev: 620,
    emissiveNight: 1.22,
    treePrefix: '민속마을',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing authentic Korean historic folk village hamlets (minsok maeul) combining a central dark giwa tiled courtyard hanok with two flanking golden-straw thatched-roof farmhouses (choga-jip), low fieldstone-and-earth village walls (doldam), winding stone lanes, terraced earthenware jar platform (jangdokdae), stone village well (umul), wooden village spirit pole (sotdae) on a stone cairn, monumental spreading village zelkova tree (dangsan-namu), stone path lanterns, timber bench, and deep fieldstone retaining skirt (est, approxFacade, approxDims).',
    build: buildFolkVillageCluster,
    makeBaseColl: (h) => [
      [-7.5, 7.5, -13.5, -5.0, 6.9],
      [-18.3, -9.5, -1.6, 8.4, 5.2],
      [9.5, 18.3, -2.6, 7.4, 5.2],
      [-14.5, -9.7, -11.5, -7.5, 1.8],
      [-1.5, 1.9, 2.1, 5.5, +h.toFixed(2)],
    ],
  },
  'scholar-house': {
    id: 'shared-kr-scholar-house',
    prefix: 'kr_scholar_house',
    name: 'Korean Joseon Scholar Residence and Exile House Archetype (한국 조선 선비 고택 아키타입)',
    origin: [127.131102, 36.282076],
    exR: 24,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.22,
    treePrefix: '선비고택',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing austere Korean Joseon Silhak and Neo-Confucian scholar residences and exile houses with an unpainted timber main study hall featuring an open central daecheong floor and flanking ondol rooms with glowing hanji-lattice doors under a closed dark giwa paljak roof, east ancestral study wing (seojae), neat tiled courtyard walls (damjang) and open timber entrance gate (pyeongdaemun), carved stone lotus water basin (seokjo), scholar memorial stele, bamboo, ginkgo, and plum groves, stone lanterns, bench, and deep stone retaining skirt (est, approxFacade, approxDims).',
    build: buildScholarHouse,
    makeBaseColl: (h) => [
      [-9.6, 9.6, -10.5, -2.5, +h.toFixed(2)],
      [9.6, 14.6, -1.6, 7.4, 5.2],
      [-11.2, -2.8, 9.6, 12.4, 4.4],
      [2.8, 11.2, 9.6, 12.4, 4.4],
    ],
  },
};

// ============================================================================
// 18 Verified Regional Korean Historic Folk Village & Scholar House Sites (6/6/6)
// Exact coordinates, IDs, Korean/English names, and gu keys from Survey 3
// ============================================================================

const FOLK_VILLAGE_SITES = [
  {
    id: 'folk-gangneung-seongyojang',
    variant: 'yangban-gotaek',
    name: '강릉 선교장',
    enName: 'Gangneung Seongyojang Historic House',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.786344,
    lon: 128.885069,
    scale: 1.04,
    ry: 0.15,
    tcLabel: '양반고택 강릉 선교장',
  },
  {
    id: 'folk-asan-oeam-village',
    variant: 'folk-village-cluster',
    name: '아산 외암민속마을',
    enName: 'Asan Oeam Folk Village',
    gu: '충남 아산시',
    enGu: 'Asan, Chungnam',
    lat: 36.730271,
    lon: 127.018409,
    scale: 1.04,
    ry: -0.25,
    tcLabel: '민속마을 아산 외암민속마을',
  },
  {
    id: 'folk-yeongju-museom-village',
    variant: 'folk-village-cluster',
    name: '영주 무섬마을',
    enName: 'Yeongju Museom Traditional Village',
    gu: '경북 영주시',
    enGu: 'Yeongju, Gyeongbuk',
    lat: 36.732297,
    lon: 128.623605,
    scale: 1.02,
    ry: 0.40,
    tcLabel: '민속마을 영주 무섬마을',
  },
  {
    id: 'folk-hamyang-gaepyeong-village',
    variant: 'folk-village-cluster',
    name: '함양 개평한옥마을',
    enName: 'Hamyang Gaepyeong Hanok Village',
    gu: '경남 함양군',
    enGu: 'Hamyang, Gyeongnam',
    lat: 35.566302,
    lon: 127.768314,
    scale: 1.00,
    ry: 0.10,
    tcLabel: '민속마을 함양 개평한옥마을',
  },
  {
    id: 'folk-sancheong-namsa-yedamchon',
    variant: 'folk-village-cluster',
    name: '산청 남사예담촌',
    enName: 'Sancheong Namsa Yedamchon Folk Village',
    gu: '경남 산청군',
    enGu: 'Sancheong, Gyeongnam',
    lat: 35.274202,
    lon: 127.935467,
    scale: 1.00,
    ry: -0.35,
    tcLabel: '민속마을 산청 남사예담촌',
  },
  {
    id: 'folk-goseong-wanggok-village',
    variant: 'folk-village-cluster',
    name: '고성 왕곡마을',
    enName: 'Goseong Wanggok Traditional Village',
    gu: '강원 고성군',
    enGu: 'Goseong, Gangwon',
    lat: 38.339990,
    lon: 128.500104,
    scale: 1.00,
    ry: 0.50,
    tcLabel: '민속마을 고성 왕곡마을',
  },
  {
    id: 'folk-cheongsong-songso-gotaek',
    variant: 'yangban-gotaek',
    name: '청송 송소고택 덕천마을',
    enName: 'Cheongsong Songso Historic House',
    gu: '경북 청송군',
    enGu: 'Cheongsong, Gyeongbuk',
    lat: 36.436146,
    lon: 129.026508,
    scale: 1.00,
    ry: -0.40,
    tcLabel: '양반고택 청송 송소고택 덕천마을',
  },
  {
    id: 'folk-seongju-hangae-village',
    variant: 'folk-village-cluster',
    name: '성주 한개마을',
    enName: 'Seongju Hangae Traditional Village',
    gu: '경북 성주군',
    enGu: 'Seongju, Gyeongbuk',
    lat: 35.929443,
    lon: 128.327500,
    scale: 1.00,
    ry: 0.25,
    tcLabel: '민속마을 성주 한개마을',
  },
  {
    id: 'folk-yeongdeok-goesi-village',
    variant: 'scholar-house',
    name: '영덕 괴시리 전통마을',
    enName: 'Yeongdeok Goesiri Traditional Village',
    gu: '경북 영덕군',
    enGu: 'Yeongdeok, Gyeongbuk',
    lat: 36.543364,
    lon: 129.416802,
    scale: 1.00,
    ry: -0.15,
    tcLabel: '선비고택 영덕 괴시리 전통마을',
  },
  {
    id: 'folk-bonghwa-daksil-village',
    variant: 'yangban-gotaek',
    name: '봉화 닭실마을 충재고택',
    enName: 'Bonghwa Daksil Village Chungjae Historic House',
    gu: '경북 봉화군',
    enGu: 'Bonghwa, Gyeongbuk',
    lat: 36.904777,
    lon: 128.738747,
    scale: 1.00,
    ry: 0.35,
    tcLabel: '양반고택 봉화 닭실마을 충재고택',
  },
  {
    id: 'folk-dalseong-nampyeong-mun',
    variant: 'yangban-gotaek',
    name: '달성 남평문씨 본리세거지',
    enName: 'Dalseong Nampyeong Mun Clan Historic Village',
    gu: '대구 달성군',
    enGu: 'Dalseong, Daegu',
    lat: 35.792847,
    lon: 128.518173,
    scale: 1.00,
    ry: -0.30,
    tcLabel: '양반고택 달성 남평문씨 본리세거지',
  },
  {
    id: 'folk-nonsan-myeongjae-gotaek',
    variant: 'scholar-house',
    name: '논산 명재고택',
    enName: 'Nonsan Myeongjae Historic House',
    gu: '충남 논산시',
    enGu: 'Nonsan, Chungnam',
    lat: 36.282076,
    lon: 127.131102,
    scale: 1.04,
    ry: 0.10,
    tcLabel: '선비고택 논산 명재고택',
  },
  {
    id: 'folk-asan-maengssi-haengdan',
    variant: 'scholar-house',
    name: '아산 맹씨행단',
    enName: 'Asan Maengssi Haengdan Scholar House',
    gu: '충남 아산시',
    enGu: 'Asan, Chungnam',
    lat: 36.746206,
    lon: 127.041962,
    scale: 1.02,
    ry: -0.20,
    tcLabel: '선비고택 아산 맹씨행단',
  },
  {
    id: 'folk-namyangju-jeongyakyong',
    variant: 'scholar-house',
    name: '남양주 정약용 유적지 여유당',
    enName: 'Namyangju Jeong Yak-yong Historic Site (Yeoyudang)',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.517254,
    lon: 127.299874,
    scale: 1.04,
    ry: 0.30,
    tcLabel: '선비고택 남양주 정약용 유적지 여유당',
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
  const ownIds = new Set(FOLK_VILLAGE_SITES.map(s => s.id));
  const ownNames = new Set(FOLK_VILLAGE_SITES.map(s => s.name));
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
  for (const s of FOLK_VILLAGE_SITES) {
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
      category: 'historic-folk-villages',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/historic-folk-villages.json');
  const catalogDoc = {
    catalog: 'reusable-kr-historic-folk-villages',
    batch: 'reusable-kr-historic-folk-villages',
    testFile: 'tests/reusable-kr-historic-folk-villages.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-historic-folk-villages] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-historic-folk-villages] Wrote declarative catalog with ${landmarks.length} regional sites:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
