// Generator for 3 reusable Korean Dam Observatory, Water Culture Hall, and Lake Park Pavilion
// GLB archetypes plus a declarative 18-site nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-dam-observatory.glb
//   - public/models/heroes/shared-kr-dam-pavilion.glb
//   - public/models/heroes/shared-kr-dam-eco.glb
//   - contributions/assets/shared-kr-dam-{observatory,pavilion,eco}.json
//   - scripts/regional-landmarks/reusable/dams.json
import fs from 'node:fs';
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
  addOctagonalRoof,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_dams';

// ============================================================================
// Shared Dam & Lake Park Palette and Lean Procedural Helpers (2 Draw Calls)
// ============================================================================

const DAM_PAL = Object.freeze({
  concreteWhite: '#e6e3dc',
  concreteLight: '#d3cfc6',
  concreteMid: '#b5b0a6',
  concreteDark: '#878279',
  graniteLight: '#c4beb2',
  graniteMid: '#a59f94',
  graniteDark: '#7b766d',
  cliffStone: '#67635b',
  pavingLight: '#bbb5a8',
  pavingMid: '#a49e91',
  turfShade: '#3d582c',
  turfMid: '#55743a',
  turfSun: '#6d8e48',
  waterDeep: '#1a4252',
  waterMid: '#24596b',
  waterEdge: '#367587',
  waveBlue: '#275c7a',
  waveBlueLight: '#4986a6',
  steelDark: '#29333d',
  steelMid: '#4c5966',
  steelLight: '#7c8b99',
  glassSky: '#4e7e94',
  glassMid: '#376175',
  glassDeep: '#274859',
  cedarLight: '#ad7744',
  cedarMid: '#8e5c32',
  cedarDark: '#694123',
  walnutDark: '#472d1b',
  zincRoof: '#333b44',
  zincRoofAlt: '#414b56',
  signTeal: '#1f4f5c',
  reedShade: '#5d6b38',
  reedMid: '#7d8c4a',
  reedTip: '#b8a96a',
  azaleaDeep: '#b83e6d',
  azaleaBright: '#e06c96',
  glowWarm: '#fce29c',
  glowGlass: '#f7dc94',
  glowSoft: '#fae8b8',
});

function makeLocalXf(cx, cz, ry = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c];
}

function addLocalBox(b, xf, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = 0, opts = {}) {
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
 * Lean Korean red pine (sonamu) with sinuous bark trunk and 3 layered needle pads (~74 tris).
 */
function addLeanKoreanPine(b, {
  x = 0, z = 0, y = 0, scale = 1, leanX = 0.42, leanZ = 0.22, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const mx = x + leanX * 0.55 * s;
  const mz = z + leanZ * 0.55 * s;
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.1 * s, y1: y + 2.3 * s, r0: 0.26 * s, r1: 0.20 * s, sides: 4, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [mx, y + 2.1 * s, mz], [tx, y + 4.8 * s, tz], 0.15 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  const pads = [
    { dx: 0.0, dy: 5.4, dz: 0.0, rx: 2.30, ry: 0.76, rz: 2.10 },
    { dx: 1.45, dy: 4.4, dz: 0.68, rx: 1.72, ry: 0.60, rz: 1.62 },
    { dx: -1.38, dy: 4.5, dz: -0.62, rx: 1.64, ry: 0.58, rz: 1.56 },
  ];
  const a0 = rng() * Math.PI * 2;
  const ca = Math.cos(a0), sa = Math.sin(a0);
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    const rx = (p.dx * ca - p.dz * sa) * s;
    const rz = (p.dx * sa + p.dz * ca) * s;
    addBlob(b, {
      x: tx + rx, y: y + p.dy * s, z: tz + rz,
      rx: p.rx * s, ry: p.ry * s, rz: p.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.16, sub: 0, flattenBottom: 0.56, seed: seed + 17 + i * 31,
    });
  }
}

/**
 * Lean lakeside weeping willow (beodeunamu) with arched crown and cascading green fronds (~88 tris).
 */
function addLeanWillow(b, { x = 0, z = 0, y = 0, scale = 1, leanX = 0.35, leanZ = 0.25, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const cx = x + leanX * s;
  const cz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.1 * s, y1: y + 2.6 * s, r0: 0.30 * s, r1: 0.18 * s, sides: 4, hex: '#54483d', capTop: false });
  addStrut(b, [x, y + 2.2 * s, z], [cx, y + 3.8 * s, cz], 0.13 * s, '#5f5246', BUCKET.MATTE);

  const lobes = [
    { dx: 0.0, dy: 4.8, dz: 0.0, rx: 2.35, ry: 1.25, rz: 2.25 },
    { dx: 1.35, dy: 4.0, dz: 0.55, rx: 1.65, ry: 0.95, rz: 1.60 },
    { dx: -1.30, dy: 4.1, dz: -0.50, rx: 1.60, ry: 0.92, rz: 1.55 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: cx + l.dx * s, y: y + l.dy * s, z: cz + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex: PALETTE.willowShade, midHex: PALETTE.willowMid, sunHex: PALETTE.willowSun,
      jit: 0.16, sub: 0, flattenBottom: 0.70, seed: seed + 31 + i * 19,
    });
  }

  // 7 cascading hanging curtain ribbons around perimeter for unmistakable willow silhouette.
  const nFronds = 7;
  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < nFronds; i++) {
    const a = a0 + (i / nFronds) * Math.PI * 2;
    const rad = (1.75 + (i % 2) * 0.32) * s;
    const fx = cx + Math.cos(a) * rad;
    const fz = cz + Math.sin(a) * rad;
    const tx = -Math.sin(a) * 0.34 * s;
    const tz = Math.cos(a) * 0.34 * s;
    const topY = y + 4.15 * s;
    const botY = y + (1.15 + (i % 3) * 0.25) * s;
    const colTop = i % 2 === 0 ? PALETTE.willowSun : PALETTE.willowMid;
    const colBot = PALETTE.willowShade;
    b.pushTri(
      BUCKET.MATTE,
      [fx - tx, topY, fz - tz],
      [fx + tx, topY, fz + tz],
      [fx + Math.cos(a) * 0.22 * s, botY, fz + Math.sin(a) * 0.22 * s],
      colTop
    );
    b.pushTri(
      BUCKET.MATTE,
      [fx - Math.cos(a) * 0.18 * s, topY - 0.15 * s, fz - Math.sin(a) * 0.18 * s],
      [fx + Math.cos(a) * 0.18 * s, topY - 0.15 * s, fz + Math.sin(a) * 0.18 * s],
      [fx + Math.cos(a) * 0.26 * s, botY + 0.18 * s, fz + Math.sin(a) * 0.26 * s],
      colBot
    );
  }
}

/**
 * Lean Korean flowering cherry blossom tree (beotnamu, ~68 tris).
 */
function addLeanCherry(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1, white = false } = {}) {
  const s = scale;
  const shadeHex = white ? PALETTE.cherryWhiteShade : PALETTE.cherryPinkShade;
  const midHex = white ? PALETTE.cherryWhiteMid : PALETTE.cherryPinkMid;
  const sunHex = white ? PALETTE.cherryWhiteSun : PALETTE.cherryPinkSun;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08 * s, y1: y + 2.30 * s, r0: 0.24 * s, r1: 0.14 * s, sides: 4, hex: '#4a3733', capTop: false });
  const lobes = [
    { dx: 0.0, dy: 4.35, dz: 0.0, rx: 2.05, ry: 1.15, rz: 1.98 },
    { dx: 1.22, dy: 3.60, dz: 0.52, rx: 1.48, ry: 0.88, rz: 1.42 },
    { dx: -1.16, dy: 3.65, dz: -0.48, rx: 1.44, ry: 0.86, rz: 1.38 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s, y: y + l.dy * s, z: z + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex, midHex, sunHex,
      jit: 0.17, sub: 0, flattenBottom: 0.70, seed: seed + 41 + i * 37,
    });
  }
}

/**
 * Lean broad-canopy Korean zelkova tree (neutinamu, ~68 tris).
 */
function addLeanZelkova(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1 } = {}) {
  const s = scale;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.1 * s, y1: y + 2.75 * s, r0: 0.32 * s, r1: 0.19 * s, sides: 4, hex: '#5c5044', capTop: false });
  const lobes = [
    { dx: 0.0, dy: 5.1, dz: 0.0, rx: 2.45, ry: 1.45, rz: 2.35 },
    { dx: 1.40, dy: 4.0, dz: 0.62, rx: 1.68, ry: 1.02, rz: 1.64 },
    { dx: -1.32, dy: 4.1, dz: -0.58, rx: 1.64, ry: 0.98, rz: 1.60 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s, y: y + l.dy * s, z: z + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.15, sub: 0, flattenBottom: 0.68, seed: seed + 23 + i * 29,
    });
  }
}

/**
 * Lean lakeside modern bollard lamp with warm glow lantern head (~18 tris).
 */
function addBollardLamp(b, { x = 0, z = 0, y = 0, height = 1.05 } = {}) {
  const h = height;
  addBox(b, x - 0.12, x + 0.12, y, y + 0.10, z - 0.12, z + 0.12, DAM_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, DAM_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, x - 0.085, x + 0.085, y + h - 0.24, y + h - 0.05, z - 0.085, z + 0.085, DAM_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.11, x + 0.11, y + h - 0.05, y + h, z - 0.11, z + 0.11, DAM_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Lean Korean stone garden lantern (seokdeung, ~36 tris) with warm night glow.
 */
function addLeanSeokdeung(b, { x = 0, z = 0, y = 0, scale = 1 } = {}) {
  const s = scale;
  addBox(b, x - 0.40 * s, x + 0.40 * s, y, y + 0.24 * s, z - 0.40 * s, z + 0.40 * s, '#9c968b', BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.48 * s, r0: 0.24 * s, r1: 0.16 * s, sides: 4, hex: '#b4aea2', capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.48 * s, y1: y + 1.72 * s, r0: 0.18 * s, r1: 0.36 * s, sides: 4, hex: '#bbb5aa' });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.72 * s, y1: y + 2.22 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: DAM_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.64 * s, r0: 0.52 * s, r1: 0.04 * s, sides: 4, hex: '#aba599', capTop: false });
}

/**
 * Lean lakeside bench ('granite' carved stone or 'timber' cedar slats).
 */
function addLakesideBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.1, style = 'granite' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, '#8f897f', BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, DAM_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, DAM_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, DAM_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, DAM_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, DAM_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Scenic coin-operated lakeside observatory binocular stand (jeonmang mangwon-gyeong).
 */
function addViewingTelescope(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.20, 0.20, y, y + 0.10, -0.20, 0.20, DAM_PAL.steelDark, BUCKET.MATTE);
  addLocalBox(b, xf, -0.06, 0.06, y + 0.10, y + 1.32, -0.06, 0.06, DAM_PAL.steelMid, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -0.14, 0.14, y + 1.32, y + 1.54, -0.18, 0.28, '#c7b88a', BUCKET.MATTE);
}

/**
 * Interpretive dam or water-ecology signboard with warm backlit map panel and pitched zinc roof.
 */
function addWaterEcoSignboard(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.42 * s, 1.42 * s, y, y + 0.18 * s, -0.52 * s, 0.52 * s, DAM_PAL.graniteMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 1.08 * s;
    addLocalBox(b, xf, px - 0.09 * s, px + 0.09 * s, y + 0.18 * s, y + 2.50 * s, -0.09 * s, 0.09 * s, DAM_PAL.cedarDark, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -1.00 * s, 1.00 * s, y + 0.88 * s, y + 2.16 * s, -0.11 * s, 0.11 * s, DAM_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.88 * s, y + 0.98 * s, 0.125 * s),
    xf(0.88 * s, y + 0.98 * s, 0.125 * s),
    xf(0.88 * s, y + 1.90 * s, 0.125 * s),
    xf(-0.88 * s, y + 1.90 * s, 0.125 * s),
    DAM_PAL.glowSoft
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.90 * s, y + 1.90 * s, 0.125 * s),
    xf(0.90 * s, y + 1.90 * s, 0.125 * s),
    xf(0.90 * s, y + 2.08 * s, 0.125 * s),
    xf(-0.90 * s, y + 2.08 * s, 0.125 * s),
    DAM_PAL.signTeal
  );
  const rw = 1.54 * s;
  const rd = 0.80 * s;
  const ey = y + 2.44 * s;
  const ryTop = y + 2.98 * s;
  b.pushQuad(BUCKET.MATTE, xf(-rw, ey, rd), xf(rw, ey, rd), xf(rw, ryTop, 0), xf(-rw, ryTop, 0), DAM_PAL.zincRoof);
  b.pushQuad(BUCKET.MATTE, xf(rw, ey, -rd), xf(-rw, ey, -rd), xf(-rw, ryTop, 0), xf(rw, ryTop, 0), DAM_PAL.zincRoofAlt);
  b.pushTri(BUCKET.MATTE, xf(rw, ey, rd), xf(rw, ey, -rd), xf(rw, ryTop, 0), DAM_PAL.concreteLight);
  b.pushTri(BUCKET.MATTE, xf(-rw, ey, -rd), xf(-rw, ey, rd), xf(-rw, ryTop, 0), DAM_PAL.concreteLight);
}

/**
 * Wetland lakeside reed bed cluster (galdae, low-poly crossed stalks in BUCKET.MATTE).
 */
function addWetlandReedBed(b, { x0, x1, z0, z1, y = 0, count = 6, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  addBox(b, x0, x1, y, y + 0.12, z0, z1, DAM_PAL.turfShade, BUCKET.MATTE);
  for (let i = 0; i < count; i++) {
    const rx = x0 + 0.4 + rng() * Math.max(0.4, x1 - x0 - 0.8);
    const rz = z0 + 0.4 + rng() * Math.max(0.4, z1 - z0 - 0.8);
    const h = 0.95 + rng() * 0.55;
    const w = 0.22 + rng() * 0.12;
    const col = i % 2 === 0 ? DAM_PAL.reedMid : DAM_PAL.reedShade;
    b.pushTri(BUCKET.MATTE, [rx - w, y + 0.10, rz], [rx + w, y + 0.10, rz], [rx + 0.08, y + h, rz], col);
    b.pushTri(BUCKET.MATTE, [rx, y + 0.10, rz - w], [rx, y + 0.10, rz + w], [rx, y + h * 0.92, rz + 0.08], DAM_PAL.reedTip);
  }
}

// ============================================================================
// Archetype 1: Multipurpose Dam Water Culture Hall & Observatory
// (~44 m x 28 m footprint, ~15.55 m height, deep mountain-cliff skirt minY = -6.2 m, 2 draw calls)
// ============================================================================
function buildDamObservatory() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.10 },
    emissive: [0.88, 0.72, 0.36],
    seed: 7101,
  });

  // 1) Deep mountain-cliff stone retaining skirt down to -6.2 m (~44.0 m x 28.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.2,
    topHex: DAM_PAL.pavingLight,
    sideHex: DAM_PAL.cliffStone,
    copingHex: DAM_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Landscaped hillside grass shoulders and ceremonial granite overlook plaza paving.
  addBox(b, -21.1, -15.6, 0.0, 0.14, -13.1, 7.6, DAM_PAL.turfMid, BUCKET.MATTE);
  addBox(b, 15.8, 21.1, 0.0, 0.14, -13.1, 12.8, DAM_PAL.turfMid, BUCKET.MATTE);
  addBox(b, -15.6, 15.8, 0.0, 0.14, -13.1, -10.8, DAM_PAL.turfShade, BUCKET.MATTE);
  // Crisp granite stone plaza tile bands across the central overlook & memorial promenade.
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.03, 12.8], [15.6, 0.03, 12.8], [15.6, 0.03, 5.4], [-15.2, 0.03, 5.4], DAM_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [6.2, 0.03, 12.8], [15.6, 0.03, 12.8], [15.6, 0.03, -10.4], [6.2, 0.03, -10.4], DAM_PAL.pavingMid);
  // Wave-pattern stone inlay along the central plaza promenade.
  for (let i = 0; i < 4; i++) {
    const px = -11.5 + i * 6.8;
    b.pushQuad(BUCKET.MATTE, [px, 0.045, 9.6], [px + 4.4, 0.045, 9.6], [px + 4.4, 0.045, 8.6], [px, 0.045, 8.6], DAM_PAL.graniteMid);
  }

  // 2) Curved Contemporary Concrete-and-Glass Water Culture Hall (Mulmunhwagwan)
  //    Anchored on a raised granite podium (x: -16.8..+5.8, z: -10.4..+3.8).
  const hallCx = -5.5;
  const hallCz = -5.2;
  const podY = 0.85;
  const wallTop = 7.45;
  const arcSegs = 6;
  const arcRx = 11.4;
  const arcRz = 8.4;

  // Raised podium slab & granite steps descending east (+X) and front-east toward the plaza.
  addBox(b, -16.8, 5.6, 0.0, podY, -10.4, 0.4, DAM_PAL.graniteMid, BUCKET.MATTE);
  for (let st = 0; st < 3; st++) {
    const sy = podY * (1 - st / 3);
    const sx0 = 5.6 + st * 0.62;
    addBox(b, sx0, sx0 + 0.65, 0.0, sy, -4.6, 0.6, st % 2 === 0 ? DAM_PAL.graniteLight : DAM_PAL.graniteMid, BUCKET.MATTE);
  }

  // Rear & side architectural exposed concrete hall massing.
  addBox(b, -16.4, 5.2, podY, wallTop, -10.0, -4.8, DAM_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -16.6, -13.4, podY, wallTop + 0.55, -10.2, 0.2, DAM_PAL.concreteWhite, BUCKET.MATTE);
  addBox(b, 2.2, 5.4, podY, wallTop + 0.35, -10.2, -3.4, DAM_PAL.concreteWhite, BUCKET.MATTE);
  // Recessed horizontal concrete reveal bands on the north & west facades.
  b.pushQuad(BUCKET.MATTE, [-16.65, 3.8, -10.2], [-16.65, 3.8, 0.2], [-16.65, 4.15, 0.2], [-16.65, 4.15, -10.2], DAM_PAL.concreteDark);
  b.pushQuad(BUCKET.MATTE, [5.2, 3.8, -10.05], [-16.4, 3.8, -10.05], [-16.4, 4.15, -10.05], [5.2, 4.15, -10.05], DAM_PAL.concreteDark);

  // Curved lakeside panoramic glass observation gallery sweeping toward +Z (angles 0.12*PI .. 0.88*PI).
  const aStart = 0.10 * Math.PI;
  const aEnd = 0.90 * Math.PI;
  const arcPt = (k, rxScale, rzScale, y) => {
    const a = aStart + (k / arcSegs) * (aEnd - aStart);
    return [hallCx + Math.cos(a) * arcRx * rxScale, y, hallCz + Math.sin(a) * arcRz * rzScale];
  };

  for (let i = 0; i < arcSegs; i++) {
    const p0 = arcPt(i, 1.0, 1.0, 0.0);
    const p1 = arcPt(i + 1, 1.0, 1.0, 0.0);
    const q0 = arcPt(i, 1.0, 1.0, podY);
    const q1 = arcPt(i + 1, 1.0, 1.0, podY);
    const r0 = arcPt(i, 1.0, 1.0, podY + 0.78);
    const r1 = arcPt(i + 1, 1.0, 1.0, podY + 0.78);
    const t0 = arcPt(i, 1.0, 1.0, wallTop - 0.65);
    const t1 = arcPt(i + 1, 1.0, 1.0, wallTop - 0.65);
    const u0 = arcPt(i, 1.0, 1.0, wallTop);
    const u1 = arcPt(i + 1, 1.0, 1.0, wallTop);

    // Curved podium drum + top podium deck triangle fan.
    b.pushQuad(BUCKET.MATTE, p0, p1, q1, q0, i % 2 === 0 ? DAM_PAL.graniteMid : DAM_PAL.graniteDark);
    b.pushTri(BUCKET.MATTE, [hallCx, podY, hallCz], q0, q1, DAM_PAL.pavingLight, [0, 1, 0]);
    // Concrete knee wall + crisp curved glazing bay (alternating warm interior glow & sky-tinted glass).
    b.pushQuad(BUCKET.MATTE, q0, q1, r1, r0, DAM_PAL.concreteMid);
    const isGlow = i >= 1 && i <= 4;
    b.pushQuad(isGlow ? BUCKET.GLOW : BUCKET.MATTE, r0, r1, t1, t0, isGlow ? DAM_PAL.glowGlass : DAM_PAL.glassSky);
    // Upper concrete spandrel frieze + mid-height steel transom bar.
    b.pushQuad(BUCKET.MATTE, t0, t1, u1, u0, DAM_PAL.concreteWhite);
    const m0 = arcPt(i, 1.01, 1.01, 4.10);
    const m1 = arcPt(i + 1, 1.01, 1.01, 4.10);
    b.pushQuad(BUCKET.MATTE, m0, m1, [m1[0], 4.28, m1[2]], [m0[0], 4.28, m0[2]], DAM_PAL.steelDark);

    // Vertical dark-steel curtain-wall mullion column at bay edge.
    const mp = arcPt(i, 1.015, 1.015, podY);
    addPillar(b, mp[0] - 0.12, mp[0] + 0.12, podY, wallTop, mp[2] - 0.12, mp[2] + 0.12, DAM_PAL.steelDark, BUCKET.MATTE);
  }
  const mpLast = arcPt(arcSegs, 1.015, 1.015, podY);
  addPillar(b, mpLast[0] - 0.12, mpLast[0] + 0.12, podY, wallTop, mpLast[2] - 0.12, mpLast[2] + 0.12, DAM_PAL.steelDark, BUCKET.MATTE);

  // Sweeping Wave-Inspired Cantilevered Curved Roof Canopy over the Water Culture Hall (y = 7.45..9.55 m).
  const roofEaveY = 7.55;
  const roofPeakY = 9.45;
  for (let i = 0; i < arcSegs; i++) {
    const out0 = arcPt(i, 1.18, 1.20, roofEaveY);
    const out1 = arcPt(i + 1, 1.18, 1.20, roofEaveY);
    const mid0 = arcPt(i, 0.56, 0.56, roofPeakY);
    const mid1 = arcPt(i + 1, 0.56, 0.56, roofPeakY);
    b.pushQuad(BUCKET.MATTE, out0, out1, mid1, mid0, i % 2 === 0 ? DAM_PAL.zincRoof : DAM_PAL.zincRoofAlt);
    b.pushQuad(BUCKET.MATTE, [out1[0], roofEaveY - 0.28, out1[2]], [out0[0], roofEaveY - 0.28, out0[2]], [mid0[0], roofPeakY - 0.30, mid0[2]], [mid1[0], roofPeakY - 0.30, mid1[2]], DAM_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [out0[0], roofEaveY - 0.30, out0[2]], [out1[0], roofEaveY - 0.30, out1[2]], [out1[0], roofEaveY + 0.12, out1[2]], [out0[0], roofEaveY + 0.12, out0[2]], DAM_PAL.concreteWhite);
  }
  // Upper clerestory monitor skylight crown rising gently above the rear hall roof.
  addBox(b, -15.6, 4.6, wallTop, wallTop + 0.95, -9.8, -4.6, DAM_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -12.6, 1.8, wallTop + 0.95, roofPeakY - 0.35, -8.4, -5.6, DAM_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, -13.6, 2.8, roofPeakY - 0.35, roofPeakY + 0.15, -9.0, -4.9, DAM_PAL.zincRoof, BUCKET.MATTE);

  // Welcoming East Entry Vestibule Canopy facing the memorial plaza (x = 5.2..8.0, z = -4.2..0.2).
  for (const pz of [-3.6, -0.4]) {
    addPillar(b, 7.65, 7.95, podY, 4.65, pz - 0.15, pz + 0.15, DAM_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, 5.1, 8.4, 4.55, 5.10, -4.4, 0.4, DAM_PAL.concreteWhite, BUCKET.MATTE);
  addBox(b, 8.35, 8.50, 4.58, 5.06, -3.6, -0.4, DAM_PAL.waveBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [8.52, 4.70, 0.2], [8.52, 4.70, -4.2], [8.52, 4.96, -4.2], [8.52, 4.96, 0.2], DAM_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [5.45, podY + 0.10, -0.2], [5.45, podY + 0.10, -3.6], [5.45, 4.45, -3.6], [5.45, 4.45, -0.2], DAM_PAL.glowSoft);

  // 3) Cantilevered Lakeside Viewing Deck (Jeonmang Deck) jutting toward the lake (+Z, z = 4.2..11.8).
  const deckY = 1.65;
  addBox(b, -13.2, 3.2, deckY - 0.32, deckY, 4.2, 11.8, DAM_PAL.concreteMid, BUCKET.MATTE);
  // Cedar deck planking stripes on top of the cantilevered observation terrace.
  for (let i = 0; i < 6; i++) {
    const dx0 = -12.9 + i * 2.68;
    b.pushQuad(BUCKET.MATTE, [dx0, deckY + 0.02, 11.6], [dx0 + 2.52, deckY + 0.02, 11.6], [dx0 + 2.52, deckY + 0.02, 4.4], [dx0, deckY + 0.02, 4.4], i % 2 === 0 ? DAM_PAL.cedarLight : DAM_PAL.cedarMid);
  }
  // Bold V-shaped architectural concrete struts supporting the cantilevered deck from the cliff plaza.
  for (const sx of [-11.2, -5.0, 1.2]) {
    addStrut(b, [sx, 0.0, 5.4], [sx - 0.85, deckY - 0.28, 10.6], 0.24, DAM_PAL.concreteDark, BUCKET.MATTE);
    addStrut(b, [sx, 0.0, 5.4], [sx + 0.85, deckY - 0.28, 10.6], 0.24, DAM_PAL.concreteDark, BUCKET.MATTE);
  }
  // Warm linear under-deck edge glow ribbon along the lakeside cantilever lip.
  b.pushQuad(BUCKET.GLOW, [-12.8, deckY - 0.36, 11.82], [2.8, deckY - 0.36, 11.82], [2.8, deckY - 0.18, 11.82], [-12.8, deckY - 0.18, 11.82], DAM_PAL.glowWarm);

  // Wide access steps from the granite plaza up onto the cantilevered viewing deck (east edge x = 3.2..5.4).
  for (let st = 0; st < 4; st++) {
    const sy = deckY * (1 - st / 4);
    const sx0 = 3.2 + st * 0.56;
    addBox(b, sx0, sx0 + 0.60, 0.0, sy, 5.8, 9.6, st % 2 === 0 ? DAM_PAL.graniteLight : DAM_PAL.graniteMid, BUCKET.MATTE);
  }

  // Sleek steel-and-glass safety railings along the lakeside deck perimeter (+Z and -X sides).
  const railTopY = deckY + 1.12;
  addBox(b, -13.2, 3.2, railTopY - 0.07, railTopY, 11.68, 11.80, DAM_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -13.22, -13.10, railTopY - 0.07, railTopY, 4.2, 11.8, DAM_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-13.1, deckY + 0.18, 11.74], [3.1, deckY + 0.18, 11.74], [3.1, railTopY - 0.10, 11.74], [-13.1, railTopY - 0.10, 11.74], DAM_PAL.glassSky);
  b.pushQuad(BUCKET.MATTE, [-13.16, deckY + 0.18, 4.3], [-13.16, deckY + 0.18, 11.7], [-13.16, railTopY - 0.10, 11.7], [-13.16, railTopY - 0.10, 4.3], DAM_PAL.glassSky);
  for (const px of [-13.15, -9.1, -5.0, -0.9, 3.15]) {
    addPillar(b, px - 0.05, px + 0.05, deckY, railTopY + 0.04, 11.69, 11.79, DAM_PAL.steelDark, BUCKET.MATTE);
  }
  // Panoramic lakeside viewing telescopes on the observation deck.
  addViewingTelescope(b, { x: -8.6, z: 10.6, y: deckY + 0.02, ry: 0.05 });
  addViewingTelescope(b, { x: -1.4, z: 10.6, y: deckY + 0.02, ry: -0.08 });

  // 4) Tall White Concrete Dam Memorial Monument Obelisk (Jungong Ginyeomtap) peaking at 15.55 m.
  const obX = 12.2;
  const obZ = 1.4;
  // 2-tier ceremonial granite pedestal + commemorative dark granite plaque & warm uplight bar.
  addTaperedBox(b, obX - 3.2, obX + 3.2, obZ - 2.6, obZ + 2.6, obX - 2.8, obX + 2.8, obZ - 2.2, obZ + 2.2, 0.0, 0.72, DAM_PAL.graniteMid, true, BUCKET.MATTE);
  addTaperedBox(b, obX - 2.2, obX + 2.2, obZ - 1.8, obZ + 1.8, obX - 1.8, obX + 1.8, obZ - 1.4, obZ + 1.4, 0.72, 1.48, DAM_PAL.graniteLight, true, BUCKET.MATTE);
  addBox(b, obX - 1.15, obX + 1.15, 0.76, 1.42, obZ + 1.62, obZ + 1.86, DAM_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [obX - 0.95, 0.74, obZ + 1.92], [obX + 0.95, 0.74, obZ + 1.92], [obX + 0.95, 0.86, obZ + 1.88], [obX - 0.95, 0.86, obZ + 1.88], DAM_PAL.glowWarm);

  // Twin-blade soaring white architectural concrete dam obelisk fins (1.48 m -> 15.55 m).
  addTaperedBox(b, obX - 1.28, obX - 0.24, obZ - 0.82, obZ + 0.82, obX - 0.56, obX - 0.14, obZ - 0.42, obZ + 0.42, 1.48, 15.55, DAM_PAL.concreteWhite, true, BUCKET.MATTE);
  addTaperedBox(b, obX + 0.24, obX + 1.28, obZ - 0.82, obZ + 0.82, obX + 0.14, obX + 0.56, obZ - 0.42, obZ + 0.42, 1.48, 14.35, DAM_PAL.concreteLight, true, BUCKET.MATTE);
  // Vertical glowing water-column light core between the twin obelisk blades.
  addTaperedBox(b, obX - 0.22, obX + 0.22, obZ - 0.34, obZ + 0.34, obX - 0.12, obX + 0.12, obZ - 0.20, obZ + 0.20, 1.50, 13.65, DAM_PAL.glowWarm, true, BUCKET.GLOW);
  // Sculptural wave-blue & steel symbolic reservoir ring encircling the upper obelisk at y = 10.6..11.4 m.
  addPolyFrustum(b, { cx: obX, cz: obZ, y0: 10.55, y1: 11.25, r0: 1.42, r1: 1.32, sides: 8, hex: DAM_PAL.waveBlue, altHex: DAM_PAL.waveBlueLight });
  addPolyFrustum(b, { cx: obX, cz: obZ, y0: 11.25, y1: 11.45, r0: 1.36, r1: 1.36, sides: 8, hex: DAM_PAL.steelLight });

  // 5) Outdoor Stone Plaza Benches, Interpretive Dam Map Board, and Dusk Bollard Lamps.
  addLakesideBench(b, { x: 8.6, z: 7.4, y: 0.03, ry: 0.15, length: 2.3, style: 'granite' });
  addLakesideBench(b, { x: 13.2, z: 7.4, y: 0.03, ry: -0.15, length: 2.3, style: 'granite' });
  addLakesideBench(b, { x: -10.0, z: 7.2, y: deckY + 0.02, ry: 0, length: 2.1, style: 'timber' });
  addLakesideBench(b, { x: -0.2, z: 7.2, y: deckY + 0.02, ry: 0, length: 2.1, style: 'timber' });
  addWaterEcoSignboard(b, { x: 11.4, z: 10.4, y: 0.03, ry: -0.22, scale: 0.98 });

  for (const [lx, lz, ly] of [
    [6.4, 11.4, 0.03], [14.8, 11.4, 0.03],
    [8.4, 3.6, 0.03], [15.0, -3.2, 0.03],
    [-14.6, 11.2, 0.03],
  ]) {
    addBollardLamp(b, { x: lx, z: lz, y: ly, height: 1.10 });
  }

  // 6) Hillside Korean Red Pine Grove framing the mountain dam overlook cliff.
  addLeanKoreanPine(b, { x: -18.8, z: -9.6, y: 0.14, scale: 1.06, leanX: 0.45, leanZ: 0.25, seed: 7121 });
  addLeanKoreanPine(b, { x: -18.6, z: 2.4, y: 0.14, scale: 0.98, leanX: 0.50, leanZ: 0.30, seed: 7122 });
  addLeanKoreanPine(b, { x: 18.6, z: -9.4, y: 0.14, scale: 1.08, leanX: -0.42, leanZ: 0.24, seed: 7123 });
  addLeanKoreanPine(b, { x: 18.8, z: 0.8, y: 0.14, scale: 0.96, leanX: -0.38, leanZ: -0.20, seed: 7124 });
  addLeanKoreanPine(b, { x: 18.4, z: 9.6, y: 0.14, scale: 0.92, leanX: -0.35, leanZ: -0.25, seed: 7125 });
  addLeanZelkova(b, { x: 8.8, z: -10.8, y: 0.14, scale: 0.92, seed: 7126 });

  return b;
}

// ============================================================================
// Archetype 2: Lake Park Waterside Viewing Pavilion & Stepped Timber Deck
// (~36 m x 24 m footprint, ~10.25 m height, deep lakeside skirt minY = -5.8 m, 2 draw calls)
// ============================================================================
function buildDamPavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    emissive: [0.88, 0.68, 0.34],
    seed: 7201,
  });

  // 1) Deep lakeside stone embankment skirt down to -5.8 m (~36.0 m x 24.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -17.45, x1: 17.45, z0: -11.45, z1: 11.45,
    topY: 0.0,
    skirtDepth: 5.8,
    topHex: DAM_PAL.pavingLight,
    sideHex: DAM_PAL.graniteDark,
    copingHex: DAM_PAL.graniteLight,
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // Lakeside stone water-edge terrace along the front shoreline (+Z) + reflecting water cove strip (BUCKET.MATTE).
  addBox(b, -17.2, 17.2, 0.0, 0.12, -11.2, 5.2, DAM_PAL.turfMid, BUCKET.MATTE);
  // Shallow lakeside water-edge basin recessed along the front (+Z: z = 5.4..10.6), strictly MATTE for 2 draw calls.
  b.pushQuad(BUCKET.MATTE, [-16.6, 0.04, 10.7], [16.6, 0.04, 10.7], [16.6, 0.04, 5.4], [-16.6, 0.04, 5.4], DAM_PAL.waterEdge, [0, 1, 0]);
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.055, 10.1], [15.2, 0.055, 10.1], [15.2, 0.055, 6.2], [-15.2, 0.055, 6.2], DAM_PAL.waterDeep, [0, 1, 0]);
  // Dressed granite water-edge embankment coping wall framing the lake edge.
  addBox(b, -17.1, 17.1, 0.0, 0.30, 10.65, 11.25, DAM_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -17.1, -16.4, 0.0, 0.30, 5.2, 10.7, DAM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 16.4, 17.1, 0.0, 0.30, 5.2, 10.7, DAM_PAL.graniteMid, BUCKET.MATTE);
  // Rear lakeside stone promenade walkway connecting left and right approaches.
  b.pushQuad(BUCKET.MATTE, [-16.8, 0.145, -7.2], [16.8, 0.145, -7.2], [16.8, 0.145, -10.8], [-16.8, 0.145, -10.8], DAM_PAL.pavingLight);

  // 2) Broad Stepped Wooden Lakeside Promenade Deck (Mokjae Subyeon Deck)
  //    Lower waterside boardwalk (y = 0.42 m) extending out over the water cove + upper viewing deck (y = 0.90 m).
  const lowDeckY = 0.42;
  const highDeckY = 0.90;

  // Lower waterside promenade deck (x: -14.8..+14.8, z: 2.2..8.6) bridging over the water-edge cove.
  addBox(b, -14.8, 14.8, lowDeckY - 0.18, lowDeckY, 2.2, 8.6, DAM_PAL.cedarMid, BUCKET.MATTE);
  for (let i = 0; i < 8; i++) {
    const px = -14.4 + i * 3.65;
    b.pushQuad(BUCKET.MATTE, [px, lowDeckY + 0.015, 8.5], [px + 1.85, lowDeckY + 0.015, 8.5], [px + 1.85, lowDeckY + 0.015, 2.3], [px, lowDeckY + 0.015, 2.3], DAM_PAL.cedarLight);
  }
  // Timber deck support pilings dipping down into the shallow lakeside water edge.
  for (const px of [-13.8, -7.0, 0.0, 7.0, 13.8]) {
    addPillar(b, px - 0.16, px + 0.16, 0.0, lowDeckY - 0.16, 8.05, 8.37, DAM_PAL.walnutDark, BUCKET.MATTE);
  }

  // Broad upper wooden lakeside terrace deck wrapping around the octagonal pavilion (x: -11.4..+11.4, z: -7.2..+2.8).
  addBox(b, -11.4, 11.4, 0.12, highDeckY, -7.2, 2.8, DAM_PAL.cedarDark, BUCKET.MATTE);
  for (let i = 0; i < 6; i++) {
    const pz = -6.9 + i * 1.62;
    b.pushQuad(BUCKET.MATTE, [-11.3, highDeckY + 0.015, pz + 0.85], [11.3, highDeckY + 0.015, pz + 0.85], [11.3, highDeckY + 0.015, pz], [-11.3, highDeckY + 0.015, pz], DAM_PAL.cedarLight);
  }
  // Wide stepped timber transition stairs between upper deck (y = 0.90) and lower waterside deck (y = 0.42).
  addBox(b, -9.2, 9.2, lowDeckY, 0.66, 2.8, 3.65, DAM_PAL.cedarLight, BUCKET.MATTE);
  // Side wooden ramps/steps down to the lakeside turf on east and west flanks.
  for (const sx of [-1, 1]) {
    const xBase = sx > 0 ? 11.4 : -12.6;
    addBox(b, xBase, xBase + 1.2, 0.12, 0.52, -5.6, -1.2, DAM_PAL.cedarMid, BUCKET.MATTE);
  }

  // Timber safety railings + horizontal steel safety bars along the lakeside deck perimeter (+Z = 8.55).
  const rTop = lowDeckY + 1.02;
  const rMid = lowDeckY + 0.56;
  addBox(b, -14.8, 14.8, rTop - 0.08, rTop, 8.48, 8.60, DAM_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, -14.8, -14.68, rTop - 0.08, rTop, 2.2, 8.6, DAM_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, 14.68, 14.8, rTop - 0.08, rTop, 2.2, 8.6, DAM_PAL.cedarDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-14.7, rMid, 8.54], [14.7, rMid, 8.54], [14.7, rMid + 0.07, 8.54], [-14.7, rMid + 0.07, 8.54], DAM_PAL.steelDark);
  for (const px of [-14.74, -9.8, -4.9, 0.0, 4.9, 9.8, 14.74]) {
    addPillar(b, px - 0.06, px + 0.06, lowDeckY, rTop + 0.05, 8.48, 8.60, DAM_PAL.walnutDark, BUCKET.MATTE);
  }

  // 3) Octagonal Korean Lakeside Viewing Pavilion (Subyeon Palgak-Jeongja) peaking at 10.25 m.
  const pavX = -1.2;
  const pavZ = -2.1;
  const nSides = 8;
  const pavR = 4.65;
  const off = Math.PI / nSides;
  const yPodium = highDeckY + 0.88; // 1.78 m
  const yColTop = yPodium + 3.45; // 5.23 m

  // 2-tier octagonal dressed granite podium + warm pine maru floor.
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: highDeckY, y1: yPodium - 0.14, r0: pavR * 1.07, r1: pavR * 1.01, sides: nSides, hex: '#9f998e', altHex: '#908a7f', angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yPodium - 0.14, y1: yPodium, r0: pavR * 1.06, r1: pavR * 1.06, sides: nSides, hex: DAM_PAL.graniteLight, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yPodium, y1: yPodium + 0.12, r0: pavR * 0.93, r1: pavR * 0.93, sides: nSides, hex: PALETTE.pineMaru, angleOff: off });

  // Front stone stairs up into the pavilion from the wooden deck (+Z).
  for (let st = 0; st < 3; st++) {
    const sy = highDeckY + (yPodium - highDeckY) * (1 - st / 3);
    const sz0 = pavZ + pavR * 0.96 + st * 0.44;
    addBox(b, pavX - 1.45, pavX + 1.45, highDeckY, sy, sz0, sz0 + 0.46, st % 2 === 0 ? DAM_PAL.graniteLight : DAM_PAL.graniteMid, BUCKET.MATTE);
  }

  // 8 crimson round columns + traditional wooden balustrade panels (leaving front +Z & rear -Z entries open).
  const colR = pavR * 0.84;
  const pavPt = (i, r, py) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [pavX + Math.cos(a) * r, py, pavZ + Math.sin(a) * r];
  };
  for (let i = 0; i < nSides; i++) {
    const cp = pavPt(i, colR, yPodium);
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yPodium + 0.10, y1: yColTop, r0: 0.18, r1: 0.15, sides: 6, hex: PALETTE.crimson, capTop: false });
    // Leave front (+Z bay i=1) and rear (-Z bay i=5) open for walkthrough access.
    if (i !== 1 && i !== 5) {
      const j = (i + 1) % nSides;
      const pA = pavPt(i, colR, yPodium);
      const pB = pavPt(j, colR, yPodium);
      b.pushQuad(BUCKET.MATTE, [pA[0], yPodium + 0.24, pA[2]], [pB[0], yPodium + 0.24, pB[2]], [pB[0], yPodium + 0.84, pB[2]], [pA[0], yPodium + 0.84, pA[2]], DAM_PAL.cedarMid);
      b.pushQuad(BUCKET.MATTE, [pA[0], yPodium + 0.84, pA[2]], [pB[0], yPodium + 0.84, pB[2]], [pB[0], yPodium + 0.96, pB[2]], [pA[0], yPodium + 0.96, pA[2]], PALETTE.crimson);
    }
  }

  // 3-band dancheong eaves frieze + hanging warm octagonal lantern + curved octagonal giwa roof (apex + finial = 10.25 m).
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop - 0.18, y1: yColTop + 0.06, r0: colR * 1.05, r1: colR * 1.05, sides: nSides, hex: PALETTE.crimson, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop + 0.06, y1: yColTop + 0.28, r0: colR * 1.11, r1: colR * 1.11, sides: nSides, hex: PALETTE.celadon, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop + 0.28, y1: yColTop + 0.46, r0: colR * 1.16, r1: colR * 1.16, sides: nSides, hex: PALETTE.ochre, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop - 0.96, y1: yColTop - 0.36, r0: 0.36, r1: 0.28, sides: 6, hex: DAM_PAL.glowWarm, bucket: BUCKET.GLOW });

  addOctagonalRoof(b, {
    cx: pavX, cz: pavZ,
    eaveR: pavR * 1.38,
    eaveY: yColTop + 0.38,
    apexY: 9.57,
    finialTopY: 10.25,
    sides: nSides,
    rings: 2,
    eaveLift: 0.32,
    angleOff: off,
    addGlow: true,
    glowHex: DAM_PAL.glowWarm,
  });

  // 4) Promenade Bollard Lighting, Stone Lanterns (Seokdeung), Benches, and Lake Map Board.
  for (const [lx, lz, ly] of [
    [-12.2, 7.6, lowDeckY], [-4.2, 7.6, lowDeckY], [4.2, 7.6, lowDeckY], [12.2, 7.6, lowDeckY],
    [-10.4, -6.2, highDeckY], [10.4, -6.2, highDeckY],
  ]) {
    addBollardLamp(b, { x: lx, z: lz, y: ly, height: 0.98 });
  }
  addLeanSeokdeung(b, { x: -13.2, z: -8.6, y: 0.14, scale: 0.92 });
  addLeanSeokdeung(b, { x: 12.6, z: -8.6, y: 0.14, scale: 0.92 });

  addLakesideBench(b, { x: 7.4, z: -2.2, y: highDeckY + 0.015, ry: -Math.PI / 2, length: 2.2, style: 'timber' });
  addLakesideBench(b, { x: -8.2, z: 5.4, y: lowDeckY + 0.015, ry: 0, length: 2.1, style: 'timber' });
  addLakesideBench(b, { x: 8.2, z: 5.4, y: lowDeckY + 0.015, ry: 0, length: 2.1, style: 'timber' });
  addWaterEcoSignboard(b, { x: 7.8, z: -8.6, y: 0.14, ry: -0.20, scale: 0.92 });

  // Wetland reed accents hugging the lakeside stone cove corners.
  addWetlandReedBed(b, { x0: -16.1, x1: -14.8, z0: 5.6, z1: 10.2, y: 0.04, count: 5, seed: 7211 });
  addWetlandReedBed(b, { x0: 14.8, x1: 16.1, z0: 5.6, z1: 10.2, y: 0.04, count: 5, seed: 7212 });

  // 5) Graceful Lakeside Weeping Willow, Cherry Blossom, and Korean Pine Trees.
  addLeanWillow(b, { x: -14.8, z: -2.4, y: 0.12, scale: 1.02, leanX: 0.45, leanZ: 0.35, seed: 7221 });
  addLeanWillow(b, { x: 14.6, z: -1.8, y: 0.12, scale: 0.98, leanX: -0.40, leanZ: 0.32, seed: 7222 });
  addLeanCherry(b, { x: -14.6, z: -8.8, y: 0.12, scale: 0.94, seed: 7223, white: false });
  addLeanCherry(b, { x: 14.8, z: -8.4, y: 0.12, scale: 0.94, seed: 7224, white: true });
  addLeanKoreanPine(b, { x: -7.8, z: -9.6, y: 0.12, scale: 0.92, leanX: 0.35, leanZ: 0.20, seed: 7225 });
  addLeanKoreanPine(b, { x: 2.8, z: -9.8, y: 0.12, scale: 0.90, leanX: -0.32, leanZ: 0.18, seed: 7226 });

  return b;
}

// ============================================================================
// Archetype 3: Waterside Eco-Park Observation Tower & Lakeside Pergola Shelter
// (~34 m x 24 m footprint, ~16.55 m height, deep embankment skirt minY = -5.8 m, 2 draw calls)
// ============================================================================
function buildDamEco() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.12 },
    emissive: [0.88, 0.72, 0.36],
    seed: 7301,
  });

  // 1) Deep lakeside embankment skirt down to -5.8 m (~34.0 m x 24.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -16.45, x1: 16.45, z0: -11.45, z1: 11.45,
    topY: 0.0,
    skirtDepth: 5.8,
    topHex: DAM_PAL.pavingLight,
    sideHex: DAM_PAL.cliffStone,
    copingHex: DAM_PAL.graniteLight,
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // Eco-park wetland meadow turf, curved flagstone promenade walkway, and shallow lakeside eco-channel.
  addBox(b, -16.2, 16.2, 0.0, 0.14, -11.2, 11.2, DAM_PAL.turfMid, BUCKET.MATTE);
  // Central stone walkway linking the tower plaza, pergola shelter, and lakeside overlook edge.
  b.pushQuad(BUCKET.MATTE, [-13.6, 0.16, 7.6], [13.8, 0.16, 7.6], [13.8, 0.16, 3.8], [-13.6, 0.16, 3.8], DAM_PAL.pavingLight);
  b.pushQuad(BUCKET.MATTE, [-12.2, 0.16, 4.2], [0.8, 0.16, 4.2], [0.8, 0.16, -7.8], [-12.2, 0.16, -7.8], DAM_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [0.4, 0.16, 4.2], [13.4, 0.16, 4.2], [13.4, 0.16, -7.6], [0.4, 0.16, -7.6], DAM_PAL.pavingMid);
  // Ecological reed-lined shoreline channel along the front edge (+Z: z = 8.0..10.8, strictly MATTE).
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.15, 10.8], [15.2, 0.15, 10.8], [15.2, 0.15, 8.2], [-15.2, 0.15, 8.2], DAM_PAL.waterMid, [0, 1, 0]);
  addBox(b, -15.6, 15.6, 0.0, 0.30, 10.75, 11.20, DAM_PAL.graniteMid, BUCKET.MATTE);
  // Timber eco-observation bridge slab crossing over the shoreline wetland channel.
  addBox(b, -2.6, 2.6, 0.16, 0.42, 7.2, 11.0, DAM_PAL.cedarLight, BUCKET.MATTE);

  // 2) Contemporary Timber-and-Steel Lakeside Observation Tower (Subyeon Saengtae Jeonmangtap)
  //    Centered at x = -6.0, z = -1.8, rising to 16.55 m with stepped balcony tiers & glowing top lantern.
  const tx = -6.0;
  const tz = -1.8;
  const plinthY = 0.92;
  const towerCoreTop = 13.05;

  // Stepped octagonal granite-and-concrete base plinth + wide access stairs (+Z).
  addPolyFrustum(b, { cx: tx, cz: tz, y0: 0.14, y1: plinthY, r0: 5.05, r1: 4.65, sides: 8, hex: DAM_PAL.graniteMid, altHex: DAM_PAL.graniteDark });
  for (let st = 0; st < 3; st++) {
    const sy = 0.14 + (plinthY - 0.14) * (1 - st / 3);
    const sz0 = tz + 4.35 + st * 0.48;
    addBox(b, tx - 1.65, tx + 1.65, 0.14, sy, sz0, sz0 + 0.50, st % 2 === 0 ? DAM_PAL.graniteLight : DAM_PAL.graniteMid, BUCKET.MATTE);
  }

  // Central timber-slatted structural shaft with warm backlit vertical glass stairwell ribbons.
  addBox(b, tx - 1.65, tx + 1.65, plinthY, towerCoreTop, tz - 1.65, tz + 1.65, DAM_PAL.cedarDark, BUCKET.MATTE);
  // Vertical glowing glass strips on all 4 shaft faces.
  b.pushQuad(BUCKET.GLOW, [tx - 0.52, plinthY + 0.4, tz + 1.67], [tx + 0.52, plinthY + 0.4, tz + 1.67], [tx + 0.52, towerCoreTop - 0.2, tz + 1.67], [tx - 0.52, towerCoreTop - 0.2, tz + 1.67], DAM_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [tx + 0.52, plinthY + 0.4, tz - 1.67], [tx - 0.52, plinthY + 0.4, tz - 1.67], [tx - 0.52, towerCoreTop - 0.2, tz - 1.67], [tx + 0.52, towerCoreTop - 0.2, tz - 1.67], DAM_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [tx + 1.67, plinthY + 0.4, tz + 0.52], [tx + 1.67, plinthY + 0.4, tz - 0.52], [tx + 1.67, towerCoreTop - 0.2, tz - 0.52], [tx + 1.67, towerCoreTop - 0.2, tz + 0.52], DAM_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [tx - 1.67, plinthY + 0.4, tz - 0.52], [tx - 1.67, plinthY + 0.4, tz + 0.52], [tx - 1.67, towerCoreTop - 0.2, tz + 0.52], [tx - 1.67, towerCoreTop - 0.2, tz - 0.52], DAM_PAL.glowSoft);

  // 4 outer glulam-timber & steel corner masts rising from plinthY to 13.05 m.
  const mastOff = 2.85;
  const masts = [
    [tx - mastOff, tz - mastOff],
    [tx + mastOff, tz - mastOff],
    [tx + mastOff, tz + mastOff],
    [tx - mastOff, tz + mastOff],
  ];
  for (const [mx, mz] of masts) {
    addPillar(b, mx - 0.20, mx + 0.20, plinthY, towerCoreTop, mz - 0.20, mz + 0.20, DAM_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, mx - 0.14, mx + 0.14, plinthY, towerCoreTop, mz - 0.24, mz + 0.24, DAM_PAL.cedarMid, BUCKET.MATTE);
  }

  // Stepped / spiraling cantilevered balcony viewing tiers (4 levels: y = 3.9, 6.9, 9.9, 13.05 m)
  // with crisp diagonal steel X-bracing and spiral exterior stair flights.
  const tierYs = [3.95, 6.95, 9.95, 13.05];
  const tierDirs = [
    { dx: 0.75, dz: 0.85 },
    { dx: 0.85, dz: -0.75 },
    { dx: -0.75, dz: -0.85 },
    { dx: 0.0, dz: 0.0 },
  ];
  for (let ti = 0; ti < tierYs.length; ti++) {
    const ty = tierYs[ti];
    const prevY = ti === 0 ? plinthY : tierYs[ti - 1];
    const dir = tierDirs[ti];
    const hw = ti === 3 ? 4.25 : 3.45;
    const bx0 = tx - hw + dir.dx;
    const bx1 = tx + hw + dir.dx;
    const bz0 = tz - hw + dir.dz;
    const bz1 = tz + hw + dir.dz;

    // Balcony deck slab (dark steel fascia + cedar top decking).
    addBox(b, bx0, bx1, ty - 0.26, ty, bz0, bz1, DAM_PAL.steelMid, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [bx0 + 0.12, ty + 0.015, bz1 - 0.12], [bx1 - 0.12, ty + 0.015, bz1 - 0.12], [bx1 - 0.12, ty + 0.015, bz0 + 0.12], [bx0 + 0.12, ty + 0.015, bz0 + 0.12], DAM_PAL.cedarLight);

    // Perimeter timber-and-steel safety guardrail on every balcony tier.
    const rTopY = ty + 1.04;
    const rMidY = ty + 0.56;
    addBox(b, bx0, bx1, rTopY - 0.07, rTopY, bz1 - 0.08, bz1, DAM_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, bx0, bx1, rTopY - 0.07, rTopY, bz0, bz0 + 0.08, DAM_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, bx1 - 0.08, bx1, rTopY - 0.07, rTopY, bz0, bz1, DAM_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, bx0, bx0 + 0.08, rTopY - 0.07, rTopY, bz0, bz1, DAM_PAL.cedarDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [bx0, rMidY, bz1 - 0.04], [bx1, rMidY, bz1 - 0.04], [bx1, rMidY + 0.08, bz1 - 0.04], [bx0, rMidY + 0.08, bz1 - 0.04], DAM_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [bx1, rMidY, bz0 + 0.04], [bx0, rMidY, bz0 + 0.04], [bx0, rMidY + 0.08, bz0 + 0.04], [bx1, rMidY + 0.08, bz0 + 0.04], DAM_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [bx1 - 0.04, rMidY, bz1], [bx1 - 0.04, rMidY, bz0], [bx1 - 0.04, rMidY + 0.08, bz0], [bx1 - 0.04, rMidY + 0.08, bz1], DAM_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [bx0 + 0.04, rMidY, bz0], [bx0 + 0.04, rMidY, bz1], [bx0 + 0.04, rMidY + 0.08, bz1], [bx0 + 0.04, rMidY + 0.08, bz0], DAM_PAL.steelDark);

    for (const [cx, cz] of [[bx0 + 0.05, bz0 + 0.05], [bx1 - 0.05, bz0 + 0.05], [bx1 - 0.05, bz1 - 0.05], [bx0 + 0.05, bz1 - 0.05]]) {
      addPillar(b, cx - 0.05, cx + 0.05, ty, rTopY + 0.04, cz - 0.05, cz + 0.05, DAM_PAL.steelDark, BUCKET.MATTE);
    }

    // Diagonal structural steel X-braces between masts on each bay + angled exterior stair stringer.
    const mA = masts[ti % 4];
    const mB = masts[(ti + 1) % 4];
    const mC = masts[(ti + 2) % 4];
    const mD = masts[(ti + 3) % 4];
    addStrut(b, [mA[0], prevY, mA[1]], [mB[0], ty - 0.24, mB[1]], 0.09, DAM_PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [mB[0], prevY, mB[1]], [mA[0], ty - 0.24, mA[1]], 0.09, DAM_PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [mC[0], prevY, mC[1]], [mD[0], ty - 0.24, mD[1]], 0.14, DAM_PAL.cedarLight, BUCKET.MATTE);
  }

  // Crown Panoramic Observation Deck Lantern (y = 13.05..15.70 m) + Ecological Wing Canopy & Spire (16.55 m).
  const lantBot = 13.05;
  const lantTop = 15.55;
  addPolyFrustum(b, { cx: tx, cz: tz, y0: lantBot + 0.10, y1: lantTop, r0: 2.95, r1: 2.95, sides: 8, hex: DAM_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const mx = tx + Math.cos(a) * 3.05;
    const mz = tz + Math.sin(a) * 3.05;
    addPillar(b, mx - 0.09, mx + 0.09, lantBot, lantTop + 0.15, mz - 0.09, mz + 0.09, DAM_PAL.steelDark, BUCKET.MATTE);
  }
  // Sweeping sloped octagonal eco-timber & zinc crown roof + slender weathervane spire to 16.55 m.
  addPolyFrustum(b, { cx: tx, cz: tz, y0: lantTop - 0.12, y1: lantTop + 0.16, r0: 4.55, r1: 4.55, sides: 8, hex: DAM_PAL.cedarMid });
  addPolyFrustum(b, { cx: tx, cz: tz, y0: lantTop + 0.16, y1: 16.05, r0: 4.65, r1: 1.05, sides: 8, hex: DAM_PAL.zincRoof, altHex: DAM_PAL.zincRoofAlt });
  addPolyFrustum(b, { cx: tx, cz: tz, y0: 16.05, y1: 16.55, r0: 0.14, r1: 0.02, sides: 4, hex: DAM_PAL.steelLight, capTop: false });

  // 3) Shaded Wooden Lakeside Pergola Shelter (Hoban Mokjae Pagora Swimteo) at x = 7.4, z = -2.0.
  const pgX0 = 3.2;
  const pgX1 = 11.8;
  const pgZ0 = -5.8;
  const pgZ1 = 1.8;
  const pgDeckY = 0.44;
  const pgRoofY = 3.55;

  // Raised stone-edged cedar pergola terrace.
  addBox(b, pgX0 - 0.35, pgX1 + 0.35, 0.14, pgDeckY, pgZ0 - 0.35, pgZ1 + 0.35, DAM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, pgX0, pgX1, pgDeckY - 0.06, pgDeckY + 0.04, pgZ0, pgZ1, DAM_PAL.cedarLight, BUCKET.MATTE);
  // Low granite planter backrest wall along the north side of the shelter.
  addBox(b, pgX0 + 0.2, pgX1 - 0.2, pgDeckY, pgDeckY + 0.88, pgZ0 + 0.1, pgZ0 + 0.72, DAM_PAL.graniteLight, BUCKET.MATTE);

  // 6 sturdy glulam timber pergola columns + main beams + louvered overhead shade slats.
  for (const px of [pgX0 + 0.45, (pgX0 + pgX1) * 0.5, pgX1 - 0.45]) {
    for (const pz of [pgZ0 + 0.55, pgZ1 - 0.45]) {
      addPillar(b, px - 0.14, px + 0.14, pgDeckY, pgRoofY, pz - 0.14, pz + 0.14, DAM_PAL.cedarDark, BUCKET.MATTE);
    }
    addBox(b, px - 0.12, px + 0.12, pgRoofY - 0.14, pgRoofY + 0.14, pgZ0 - 0.35, pgZ1 + 0.35, DAM_PAL.walnutDark, BUCKET.MATTE);
  }
  for (const pz of [pgZ0 + 0.55, pgZ1 - 0.45]) {
    addBox(b, pgX0 - 0.45, pgX1 + 0.45, pgRoofY + 0.04, pgRoofY + 0.26, pz - 0.12, pz + 0.12, DAM_PAL.cedarDark, BUCKET.MATTE);
  }
  for (let i = 0; i < 6; i++) {
    const lx = pgX0 + 0.2 + i * 1.64;
    addBox(b, lx - 0.07, lx + 0.07, pgRoofY + 0.22, pgRoofY + 0.34, pgZ0 - 0.55, pgZ1 + 0.55, DAM_PAL.cedarLight, BUCKET.MATTE);
  }
  // Warm linear dusk lighting bars tucked under the pergola main rafters.
  b.pushQuad(BUCKET.GLOW, [pgX0 + 0.8, pgRoofY - 0.16, -2.2], [pgX1 - 0.8, pgRoofY - 0.16, -2.2], [pgX1 - 0.8, pgRoofY - 0.16, -1.8], [pgX0 + 0.8, pgRoofY - 0.16, -1.8], DAM_PAL.glowWarm);

  // Shaded timber benches inside the pergola shelter.
  addLakesideBench(b, { x: 5.6, z: -3.2, y: pgDeckY + 0.04, ry: 0, length: 2.3, style: 'timber' });
  addLakesideBench(b, { x: 9.4, z: -3.2, y: pgDeckY + 0.04, ry: 0, length: 2.3, style: 'timber' });
  addLakesideBench(b, { x: 7.5, z: 0.4, y: pgDeckY + 0.04, ry: Math.PI, length: 2.4, style: 'granite' });

  // 4) Interpretive Water-Ecology Signboards, Bollard Lamps, and Wetland Reed Beds.
  addWaterEcoSignboard(b, { x: 4.8, z: 6.2, y: 0.16, ry: -0.18, scale: 0.96 });
  addWaterEcoSignboard(b, { x: -11.4, z: 6.0, y: 0.16, ry: 0.24, scale: 0.92 });

  for (const [lx, lz] of [
    [-9.2, 7.2], [-2.8, 7.2], [2.8, 7.2], [10.6, 7.2],
    [1.6, -2.0], [12.6, -2.0],
  ]) {
    addBollardLamp(b, { x: lx, z: lz, y: 0.16, height: 1.04 });
  }

  addWetlandReedBed(b, { x0: -14.8, x1: -3.2, z0: 8.3, z1: 10.5, y: 0.15, count: 8, seed: 7311 });
  addWetlandReedBed(b, { x0: 3.2, x1: 14.8, z0: 8.3, z1: 10.5, y: 0.15, count: 8, seed: 7312 });

  // 5) Mixed Lakeside Trees (Willow, Zelkova, Korean Pine, and Cherry Blossom).
  addLeanWillow(b, { x: -14.2, z: 1.8, y: 0.14, scale: 0.98, leanX: 0.42, leanZ: 0.35, seed: 7321 });
  addLeanKoreanPine(b, { x: -13.8, z: -8.6, y: 0.14, scale: 1.02, leanX: 0.40, leanZ: 0.22, seed: 7322 });
  addLeanZelkova(b, { x: 1.4, z: -9.2, y: 0.14, scale: 0.96, seed: 7323 });
  addLeanCherry(b, { x: 14.2, z: -8.4, y: 0.14, scale: 0.94, seed: 7324, white: false });
  addLeanWillow(b, { x: 14.2, z: 2.2, y: 0.14, scale: 0.96, leanX: -0.38, leanZ: 0.32, seed: 7325 });

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Boxes
// ============================================================================

const ARCHETYPES = {
  observatory: {
    id: 'shared-kr-dam-observatory',
    prefix: 'shared_kr_dam_observatory',
    name: 'Korean Multipurpose Dam Water Culture Hall & Observatory (한국 다목적댐 물문화관과 전망대)',
    origin: [127.8124, 37.9462],
    notes: 'Original reusable procedural GLB of a Korean multipurpose dam Water Culture Hall and lakeside observatory, generated by scripts/gen-reusable-kr-dams.mjs and reused across major Korean dam overlooks in scripts/regional-landmarks/reusable/dams.json. Features a 6.2 m deep battered mountain-cliff stone skirt, curved contemporary concrete-and-glass Water Culture Hall with warm glowing panoramic gallery and sweeping cantilevered wave roof, V-strut cantilevered lakeside viewing deck with safety railings and viewing telescopes, soaring twin-blade white concrete dam completion memorial obelisk with vertical light core, stone plaza benches, interpretive dam map board, bollard lamps, and hillside Korean red pines (est, approxFacade, approxDims).',
    build: buildDamObservatory,
    makeBaseColl: baseH => [
      // Curved Water Culture Hall main building volume (cantilevered lakeside deck and east plaza remain walkable)
      [-16.6, 5.4, -10.2, 3.2, 9.5],
      // East plaza white concrete dam memorial monument obelisk plinth
      [9.0, 15.4, -1.2, 4.0, +baseH.toFixed(2)],
    ],
  },
  pavilion: {
    id: 'shared-kr-dam-pavilion',
    prefix: 'shared_kr_dam_pavilion',
    name: 'Korean Lake Park Waterside Viewing Pavilion & Timber Deck (한국 호수공원 수상 전망 정자와 목재 데크)',
    origin: [127.0695, 37.2825],
    notes: 'Original reusable procedural GLB of a Korean lake park waterside viewing pavilion and stepped wooden promenade deck, generated by scripts/gen-reusable-kr-dams.mjs and reused across major Korean lake parks in scripts/regional-landmarks/reusable/dams.json. Features a 5.8 m deep lakeside stone embankment skirt, lower water-edge stone terrace and shallow reflecting lake cove, broad two-tier cedar promenade deck with timber safety railings and dusk bollard lighting, octagonal Korean lakeside viewing pavilion (palgakjeong) with crimson columns, dancheong frieze, warm hanging lantern and curved giwa roof, stone garden lanterns, lakeside benches, trail map board, wetland reeds, and weeping willow, cherry blossom, and pine trees (est, approxFacade, approxDims).',
    build: buildDamPavilion,
    makeBaseColl: baseH => [
      // Central octagonal lakeside viewing pavilion podium core (broad wooden promenade decks remain walkable)
      [-6.0, 3.6, -6.9, 2.7, +baseH.toFixed(2)],
      // Lake park interpretive map board base on rear-east promenade
      [6.2, 9.4, -9.2, -8.0, 3.0],
    ],
  },
  eco: {
    id: 'shared-kr-dam-eco',
    prefix: 'shared_kr_dam_eco',
    name: 'Korean Waterside Eco-Park Observation Tower & Lakeside Shelter (한국 수변 생태공원 전망탑과 호반 쉼터)',
    origin: [127.2720, 36.4988],
    notes: 'Original reusable procedural GLB of a Korean waterside eco-park observation tower and shaded wooden lakeside pergola shelter, generated by scripts/gen-reusable-kr-dams.mjs and reused across waterside eco-parks and dam observatories in scripts/regional-landmarks/reusable/dams.json. Features a 5.8 m deep lakeside embankment skirt, contemporary timber-and-steel observation tower with diagonal X-bracing, 4 spiraling cantilevered viewing balcony tiers and glowing top observation deck lantern, shaded wooden lakeside pergola shelter with louvered roof beams and stone planter backrest, backlit water-ecology interpretive signboards, stone walkways, wetland reed beds, bollard lamps, and mixed weeping willow, zelkova, pine, and cherry trees (est, approxFacade, approxDims).',
    build: buildDamEco,
    makeBaseColl: baseH => [
      // Contemporary timber-and-steel observation tower structural plinth core (plaza and pergola interior remain walkable)
      [-10.8, -1.2, -6.6, 3.0, +baseH.toFixed(2)],
      // Pergola north granite backrest planter wall
      [3.2, 11.8, -6.0, -5.0, 1.4],
    ],
  },
};

// ============================================================================
// 18 Iconic Korean Dams & Major Lake Parks Nationwide (outside Seoul 25-gu)
// ============================================================================

const DAM_SITES = [
  {
    id: 'dam-soyanggang',
    variant: 'observatory',
    name: '소양강댐 물문화관 전망대',
    enName: 'Soyanggang Dam Water Culture Hall Observatory',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.9462,
    lon: 127.8124,
    ry: 0.42,
    scale: 1.04,
  },
  {
    id: 'dam-chungju',
    variant: 'observatory',
    name: '충주댐 물문화관',
    enName: 'Chungju Dam Water Culture Hall',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 37.0056,
    lon: 127.9918,
    ry: -0.68,
    scale: 1.04,
  },
  {
    id: 'dam-daecheong',
    variant: 'observatory',
    name: '대청댐 물문화관',
    enName: 'Daecheong Dam Water Culture Hall',
    gu: '대전 대덕구',
    enGu: 'Daedeok-gu, Daejeon',
    lat: 36.4762,
    lon: 127.4803,
    ry: 1.15,
    scale: 1.02,
  },
  {
    id: 'dam-andong',
    variant: 'observatory',
    name: '안동댐 물문화관 전망대',
    enName: 'Andong Dam Water Culture Hall Observatory',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5844,
    lon: 128.7745,
    ry: -0.35,
    scale: 1.02,
  },
  {
    id: 'dam-hapcheon',
    variant: 'observatory',
    name: '합천댐 물문화관',
    enName: 'Hapcheon Dam Water Culture Hall',
    gu: '경남 합천군',
    enGu: 'Hapcheon, Gyeongnam',
    lat: 35.5313,
    lon: 128.0310,
    ry: 0.85,
    scale: 0.98,
  },
  {
    id: 'dam-namgang',
    variant: 'observatory',
    name: '남강댐 물문화관',
    enName: 'Namgang Dam Water Culture Hall',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.1645,
    lon: 128.0322,
    ry: -1.10,
    scale: 1.00,
  },
  {
    id: 'dam-yongdam',
    variant: 'observatory',
    name: '용담댐 물문화관',
    enName: 'Yongdam Dam Water Culture Hall',
    gu: '전북 진안군',
    enGu: 'Jinan, Jeonbuk',
    lat: 35.9445,
    lon: 127.5262,
    ry: -0.52,
    scale: 1.00,
  },
  {
    id: 'dam-paldang',
    variant: 'eco',
    name: '팔당댐 전망대',
    enName: 'Paldang Dam Observatory',
    gu: '경기 남양주시',
    enGu: 'Namyangju, Gyeonggi',
    lat: 37.5264,
    lon: 127.2810,
    ry: 2.18,
    scale: 1.02,
  },
  {
    id: 'dam-imha',
    variant: 'observatory',
    name: '임하댐 물문화관',
    enName: 'Imha Dam Water Culture Hall',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5396,
    lon: 128.8806,
    ry: 0.24,
    scale: 0.96,
  },
  {
    id: 'lake-gwanggyo-suwon',
    variant: 'pavilion',
    name: '광교호수공원 원천호수 전망데크',
    enName: 'Gwanggyo Lake Park Woncheon Lake Viewing Deck',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2825,
    lon: 127.0695,
    ry: -0.45,
    scale: 1.04,
  },
  {
    id: 'lake-ilsan-goyang',
    variant: 'pavilion',
    name: '일산호수공원 달맞이섬 정자광장',
    enName: 'Ilsan Lake Park Dalmajiseom Pavilion Plaza',
    gu: '경기 고양시',
    enGu: 'Goyang, Gyeonggi',
    lat: 37.6562,
    lon: 126.7662,
    ry: 0.62,
    scale: 1.04,
  },
  {
    id: 'lake-sejong-park',
    variant: 'eco',
    name: '세종호수공원 수상무대 광장',
    enName: 'Sejong Lake Park Floating Stage Plaza',
    gu: '세종특별자치시',
    enGu: 'Sejong Special Self-Governing City',
    lat: 36.4988,
    lon: 127.2720,
    ry: -0.28,
    scale: 1.04,
  },
  {
    id: 'lake-myeongam-cheongju',
    variant: 'pavilion',
    name: '청주 명암유원지 호수공원',
    enName: 'Cheongju Myeongam Lake Park',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6476,
    lon: 127.5210,
    ry: 1.38,
    scale: 0.98,
  },
  {
    id: 'lake-bomun-gyeongju',
    variant: 'pavilion',
    name: '경주 보문호 호반광장',
    enName: 'Gyeongju Bomun Lake Lakeside Plaza',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.8424,
    lon: 129.2796,
    ry: -0.82,
    scale: 1.02,
  },
  {
    id: 'lake-uiam-chuncheon',
    variant: 'pavilion',
    name: '춘천 의암호 공지천 호수공원',
    enName: 'Chuncheon Uiam Lake Gongjicheon Park',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8758,
    lon: 127.7136,
    ry: 2.45,
    scale: 1.00,
  },
  {
    id: 'lake-yongji-changwon',
    variant: 'eco',
    name: '창원 용지호수공원 전망데크',
    enName: 'Changwon Yongji Lake Park Viewing Deck',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2321,
    lon: 128.6860,
    ry: 0.18,
    scale: 1.00,
  },
  {
    id: 'lake-suseong-daegu',
    variant: 'pavilion',
    name: '대구 수성못 호반광장',
    enName: 'Daegu Suseongmot Lake Plaza',
    gu: '대구 수성구',
    enGu: 'Suseong-gu, Daegu',
    lat: 35.8273,
    lon: 128.6177,
    ry: -1.55,
    scale: 1.02,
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
        const px = pos[vi], py = pos[vi + 1], pz = pos[vi + 2];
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

/**
 * Ensure candidate site has >= minClearM clearance from all external heroLandmarks
 * and already-accepted sibling sites. If within minClearM, nudge gently along the lakeshore.
 */
function resolveClearedCoord(site, externalHeroes, acceptedSites, distM, minClearM = 250) {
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
  if (initial.minD >= minClearM) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      const chk = nearestDist(cLat, cLon);
      if (chk.minD >= minClearM) {
        return {
          lat: +cLat.toFixed(5),
          lon: +cLon.toFixed(5),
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
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(DAM_SITES.map(s => s.id));
  const ownNames = new Set(DAM_SITES.map(s => s.name));
  // Exclude own IDs so generator stays strictly idempotent before and after integration.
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
  for (const s of DAM_SITES) {
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, 250);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 18 resolved sites in one batch call.
  const ptsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemPoints(ptsXZ, DEM_CACHE);

  // 4) Validate IDs, Korean/English names, gu consistency, and build declarative catalog entries.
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
    if (externalIds.has(s.id) || seenIds.has(s.id)) throw new Error(`Duplicate landmark ID: ${s.id}`);
    if (externalNames.has(s.name) || seenNames.has(s.name)) throw new Error(`Duplicate Korean name: ${s.name}`);
    if (externalEnNames.has(s.enName) || seenEnNames.has(s.enName)) throw new Error(`Duplicate English name: ${s.enName}`);
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const demY = demYs[i];
    if (!Number.isFinite(demY)) throw new Error(`Invalid DEM elevation for ${s.id}: ${demY}`);

    // Double-check clearance >= 250 m vs all siblings.
    for (let j = 0; j < resolvedSites.length; j++) {
      if (i === j) continue;
      const d = distM(s.lat, s.lon, resolvedSites[j].lat, resolvedSites[j].lon);
      if (d < 250) {
        throw new Error(`${s.id}: too close to sibling ${resolvedSites[j].id} (${d.toFixed(1)} m < 250 m)`);
      }
    }

    if (Object.prototype.hasOwnProperty.call(enJson, s.gu) && enJson[s.gu] !== s.enGu) {
      throw new Error(`${s.id}: enGu "${s.enGu}" conflicts with existing en.json "${enJson[s.gu]}" for "${s.gu}"`);
    }

    const scaledH = +(arch.baseHeight * s.scale).toFixed(2);
    const scaledHalfDiag = arch.halfDiag * s.scale;
    const metaR = Math.ceil(scaledHalfDiag) + 1;
    const exclusionRadius = 20;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'dam-lake',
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
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.3,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 22, `댐 호수공원 ${s.name}`],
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
      demY: +demY.toFixed(1),
      h: scaledH,
      exR: exclusionRadius,
      nearestM: Math.round(s.nearestDist),
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/dams.json');
  const catalogDoc = {
    catalog: 'reusable-kr-dams',
    batch: 'reusable-kr-dams',
    testFile: 'tests/reusable-kr-dams.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-dams] Generated 3 reusable Korean dam and lake park archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-dams] Wrote declarative catalog with ${landmarks.length} regional dams and lake parks to scripts/regional-landmarks/reusable/dams.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
