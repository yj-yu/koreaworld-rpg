// Generator for 3 reusable Korean Arboretum and Botanical Conservatory GLB archetypes
// plus a declarative 16-site nationwide placement catalog.
// Produces:
//   - public/models/heroes/shared-kr-arboretum-dome.glb
//   - public/models/heroes/shared-kr-arboretum-korean.glb
//   - public/models/heroes/shared-kr-arboretum-forest.glb
//   - contributions/assets/shared-kr-arboretum-{dome,korean,forest}.json
//   - scripts/regional-landmarks/reusable/arboretums.json
import fs from 'node:fs';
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
  addOctagonalRoof,
  addMatbaeRoof,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_arboretums';

// ============================================================================
// Shared Botanical Palette & Lean Helpers (Strict 2-Draw-Call Matte + Glow)
// ============================================================================

const ARB_PAL = Object.freeze({
  graniteLight: '#c2bcb0',
  graniteMid: '#a59f94',
  graniteDark: '#7d786f',
  graniteSkirt: '#6e6961',
  pavingLight: '#bab4a7',
  pavingMid: '#a6a093',
  soilDark: '#4c4236',
  turfShade: '#3e592c',
  turfMid: '#56753b',
  turfSun: '#6f8f4a',
  waterDeep: '#1a434e',
  waterMid: '#245866',
  waterEdge: '#35717e',
  steelDark: '#2a343e',
  steelMid: '#4c5966',
  steelLight: '#7b8996',
  glassSky: '#4a7a8e',
  glassMid: '#376275',
  glassDeep: '#284a5c',
  cedarLight: '#a97342',
  cedarMid: '#8d5b32',
  cedarDark: '#674023',
  walnutDark: '#472d1b',
  zincRoof: '#333b44',
  zincRoofAlt: '#3f4852',
  signGreen: '#234a36',
  azaleaDeep: '#b83c6b',
  azaleaBright: '#e36b98',
  hydrangeaDeep: '#5b72bd',
  hydrangeaLight: '#8ea3e6',
  marigoldGold: '#deaa35',
  wisteriaDeep: '#7c5fa8',
  wisteriaLight: '#b399db',
  palmShade: '#1d4d2f',
  palmMid: '#2f7244',
  palmSun: '#479458',
  glowWarm: '#fce29c',
  glowGlass: '#f7db92',
  glowSoft: '#fae7b6',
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
 * Ultra-lean architectural steel rib fin (2 crossed quads = 4 tris, half the cost of a 4-sided tube).
 */
function addSteelRibFin(b, p0, p1, halfW, outDir, hex) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
  // Tangent perpendicular in XZ plane for rib face width
  const tx = -outDir[2] * halfW;
  const tz = outDir[0] * halfW;
  const ox = outDir[0] * halfW * 1.45;
  const oy = outDir[1] * halfW * 1.45;
  const oz = outDir[2] * halfW * 1.45;
  const a0 = [p0[0] - tx, p0[1], p0[2] - tz];
  const a1 = [p0[0] + tx, p0[1], p0[2] + tz];
  const b0 = [p1[0] - tx, p1[1], p1[2] - tz];
  const b1 = [p1[0] + tx, p1[1], p1[2] + tz];
  const m0 = [p0[0] + ox, p0[1] + oy, p0[2] + oz];
  const m1 = [p1[0] + ox, p1[1] + oy, p1[2] + oz];
  if (Math.hypot(dx, dy, dz) < 1e-4) return;
  b.pushQuad(BUCKET.MATTE, a0, m0, m1, b0, hex);
  b.pushQuad(BUCKET.MATTE, m0, a1, b1, m1, hex);
}

/**
 * Lean botanical Korean red pine (sonamu) with sinuous bark trunk and 3 layered needle pads (~74 tris).
 */
function addLeanKoreanPine(b, {
  x = 0, z = 0, y = 0, scale = 1, leanX = 0.4, leanZ = 0.2, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const mx = x + leanX * 0.55 * s;
  const mz = z + leanZ * 0.55 * s;
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.1 * s, y1: y + 2.4 * s, r0: 0.26 * s, r1: 0.20 * s, sides: 4, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [mx, y + 2.2 * s, mz], [tx, y + 4.9 * s, tz], 0.16 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  const pads = [
    { dx: 0.0, dy: 5.5, dz: 0.0, rx: 2.35, ry: 0.78, rz: 2.15 },
    { dx: 1.50, dy: 4.5, dz: 0.72, rx: 1.75, ry: 0.62, rz: 1.65 },
    { dx: -1.42, dy: 4.6, dz: -0.65, rx: 1.68, ry: 0.60, rz: 1.60 },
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
 * Lean broad-canopy Korean zelkova tree (neutinamu, ~68 tris).
 */
function addLeanZelkova(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1 } = {}) {
  const s = scale;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.1 * s, y1: y + 2.8 * s, r0: 0.34 * s, r1: 0.20 * s, sides: 4, hex: '#5c5044', capTop: false });
  const lobes = [
    { dx: 0.0, dy: 5.2, dz: 0.0, rx: 2.50, ry: 1.50, rz: 2.40 },
    { dx: 1.45, dy: 4.1, dz: 0.65, rx: 1.72, ry: 1.05, rz: 1.68 },
    { dx: -1.35, dy: 4.2, dz: -0.60, rx: 1.68, ry: 1.02, rz: 1.64 },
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
 * Lean Korean flowering cherry blossom tree (beotnamu, ~68 tris).
 */
function addLeanCherry(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1, white = false } = {}) {
  const s = scale;
  const shadeHex = white ? PALETTE.cherryWhiteShade : PALETTE.cherryPinkShade;
  const midHex = white ? PALETTE.cherryWhiteMid : PALETTE.cherryPinkMid;
  const sunHex = white ? PALETTE.cherryWhiteSun : PALETTE.cherryPinkSun;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08 * s, y1: y + 2.35 * s, r0: 0.24 * s, r1: 0.14 * s, sides: 4, hex: '#4a3733', capTop: false });
  const lobes = [
    { dx: 0.0, dy: 4.45, dz: 0.0, rx: 2.08, ry: 1.18, rz: 2.00 },
    { dx: 1.25, dy: 3.65, dz: 0.55, rx: 1.52, ry: 0.92, rz: 1.46 },
    { dx: -1.20, dy: 3.70, dz: -0.50, rx: 1.48, ry: 0.90, rz: 1.42 },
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
 * Lean Korean mountain autumn maple tree (danpungnamu) in crimson or warm amber (~68 tris).
 */
function addLeanMaple(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1, tone = 'crimson' } = {}) {
  const s = scale;
  const shadeHex = tone === 'amber' ? '#8f3f16' : '#7a1f18';
  const midHex = tone === 'amber' ? '#cc6220' : '#bc3422';
  const sunHex = tone === 'amber' ? '#eb9434' : '#e05a2c';
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08 * s, y1: y + 2.25 * s, r0: 0.22 * s, r1: 0.13 * s, sides: 4, hex: '#4a3a32', capTop: false });
  const lobes = [
    { dx: 0.0, dy: 4.35, dz: 0.0, rx: 1.88, ry: 1.05, rz: 1.80 },
    { dx: 1.18, dy: 3.55, dz: 0.52, rx: 1.42, ry: 0.85, rz: 1.38 },
    { dx: -1.12, dy: 3.60, dz: -0.48, rx: 1.38, ry: 0.82, rz: 1.32 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s, y: y + l.dy * s, z: z + l.dz * s,
      rx: l.rx * s, ry: l.ry * s, rz: l.rz * s,
      shadeHex, midHex, sunHex,
      jit: 0.18, sub: 0, flattenBottom: 0.68, seed: seed + 53 + i * 29,
    });
  }
}

/**
 * Interior/patio tropical conservatory palm tree silhouette (visible inside glass conservatory dome).
 */
function addTropicalPalm(b, { x = 0, z = 0, y = 0, height = 6.2, scale = 1, seed = 1 } = {}) {
  const s = scale;
  const topY = y + height;
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: topY, r0: 0.28 * s, r1: 0.14 * s, sides: 4, hex: '#6c543e', capTop: false });
  const nFronds = 5;
  for (let i = 0; i < nFronds; i++) {
    const a = (i / nFronds) * Math.PI * 2 + (seed % 7) * 0.2;
    const span = 2.4 * s;
    const mx = x + Math.cos(a) * span * 0.55;
    const mz = z + Math.sin(a) * span * 0.55;
    const ex = x + Math.cos(a) * span;
    const ez = z + Math.sin(a) * span;
    const tx = -Math.sin(a) * 0.44 * s;
    const tz = Math.cos(a) * 0.44 * s;
    const col = i % 2 === 0 ? ARB_PAL.palmMid : ARB_PAL.palmSun;
    b.pushQuad(
      BUCKET.MATTE,
      [x - tx * 0.3, topY - 0.1, z - tz * 0.3],
      [x + tx * 0.3, topY - 0.1, z + tz * 0.3],
      [mx + tx, topY + 0.55 * s, mz + tz],
      [mx - tx, topY + 0.55 * s, mz - tz],
      col
    );
    b.pushTri(
      BUCKET.MATTE,
      [mx - tx, topY + 0.55 * s, mz - tz],
      [mx + tx, topY + 0.55 * s, mz + tz],
      [ex, topY - 0.45 * s, ez],
      ARB_PAL.palmShade
    );
  }
}

/**
 * Reflection lotus pond kept strictly in BUCKET.MATTE (preserving 2-draw-call GLB budget).
 */
function addGardenLotusPond(b, {
  cx = 0, cz = 0, rx = 8.0, rz = 4.0, y = 0,
  shape = 'rect', withIsland = false, islandRadius = 2.0,
  lotusCount = 10, seed = 1,
} = {}) {
  const rng = mulberry32(seed);
  const waterY = y + 0.06;
  const rimH = 0.28;
  const rimW = 0.44;

  if (shape === 'oval') {
    const segs = 12;
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, waterY, cz + Math.sin(a) * rz]);
    }
    const center = [cx, waterY, cz];
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      b.pushTri(BUCKET.MATTE, center, pts[j], pts[i], i % 2 === 0 ? ARB_PAL.waterDeep : ARB_PAL.waterMid, [0, 1, 0]);
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = (j / segs) * Math.PI * 2;
      const in0 = [cx + Math.cos(a0) * rx, y + rimH, cz + Math.sin(a0) * rz];
      const in1 = [cx + Math.cos(a1) * rx, y + rimH, cz + Math.sin(a1) * rz];
      const out0 = [cx + Math.cos(a0) * (rx + rimW), y + rimH, cz + Math.sin(a0) * (rz + rimW)];
      const out1 = [cx + Math.cos(a1) * (rx + rimW), y + rimH, cz + Math.sin(a1) * (rz + rimW)];
      const rimHex = i % 2 === 0 ? ARB_PAL.graniteMid : '#9b958a';
      b.pushQuad(BUCKET.MATTE, out1, out0, in0, in1, rimHex);
      b.pushQuad(BUCKET.MATTE, [out1[0], y, out1[2]], [out0[0], y, out0[2]], out0, out1, ARB_PAL.graniteDark);
    }
  } else {
    b.pushQuad(BUCKET.MATTE, [cx - rx, waterY, cz + rz], [cx + rx, waterY, cz + rz], [cx + rx, waterY, cz - rz], [cx - rx, waterY, cz - rz], ARB_PAL.waterEdge, [0, 1, 0]);
    b.pushQuad(BUCKET.MATTE, [cx - rx * 0.78, waterY + 0.01, cz + rz * 0.76], [cx + rx * 0.78, waterY + 0.01, cz + rz * 0.76], [cx + rx * 0.78, waterY + 0.01, cz - rz * 0.76], [cx - rx * 0.78, waterY + 0.01, cz - rz * 0.76], ARB_PAL.waterDeep, [0, 1, 0]);
    addBox(b, cx - rx - rimW, cx + rx + rimW, y, y + rimH, cz + rz, cz + rz + rimW, ARB_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, cx - rx - rimW, cx + rx + rimW, y, y + rimH, cz - rz - rimW, cz - rz, ARB_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, cx + rx, cx + rx + rimW, y, y + rimH, cz - rz, cz + rz, '#9c968b', BUCKET.MATTE);
    addBox(b, cx - rx - rimW, cx - rx, y, y + rimH, cz - rz, cz + rz, '#9c968b', BUCKET.MATTE);
  }

  const ir = withIsland ? Math.min(islandRadius, Math.min(rx, rz) * 0.44) : 0;
  if (withIsland) {
    addPolyFrustum(b, { cx, cz, y0: y, y1: y + 0.56, r0: ir * 1.08, r1: ir, sides: 6, hex: '#8e887d', altHex: '#7d776d' });
    addPolyFrustum(b, { cx, cz, y0: y + 0.56, y1: y + 0.82, r0: ir * 0.94, r1: ir * 0.45, sides: 6, hex: ARB_PAL.turfMid });
    addLeanKoreanPine(b, { x: cx, z: cz, y: y + 0.72, scale: 0.76, leanX: 0.45, leanZ: 0.22, seed: seed + 211 });
  }

  for (let i = 0; i < lotusCount; i++) {
    let lx = 0;
    let lz = 0;
    for (let tries = 0; tries < 8; tries++) {
      const a = rng() * Math.PI * 2;
      const dist = 0.24 + rng() * 0.62;
      lx = Math.cos(a) * rx * dist;
      lz = Math.sin(a) * rz * dist;
      if (!withIsland || Math.hypot(lx, lz) > ir + 0.75) break;
    }
    const padR = 0.30 + rng() * 0.16;
    const py = waterY + 0.03;
    const padHex = i % 2 === 0 ? '#3f6d37' : '#4e7e40';
    b.pushQuad(
      BUCKET.MATTE,
      [cx + lx - padR, py, cz + lz],
      [cx + lx, py, cz + lz + padR],
      [cx + lx + padR, py, cz + lz],
      [cx + lx, py, cz + lz - padR],
      padHex,
      [0, 1, 0]
    );
    if (i % 2 === 0) {
      const flowerHex = i % 4 === 0 ? '#f4aec6' : '#fbf4f7';
      addPolyFrustum(b, { cx: cx + lx, cz: cz + lz, y0: py, y1: py + 0.20, r0: 0.11, r1: 0.02, sides: 4, hex: flowerHex, capTop: false });
    }
  }
}

/**
 * Lean curved timber boardwalk footbridge over a garden lotus pond (~64 tris).
 */
function addTimberPondBridge(b, {
  x = 0, z = 0, y = 0, span = 8.4, width = 2.8, archRise = 0.72, ry = 0, segs = 4,
  railHex = ARB_PAL.cedarDark,
} = {}) {
  const hs = span * 0.5;
  const hw = width * 0.5;
  const xf = makeLocalXf(x, z, ry);
  const deckY = lx => {
    const u = Math.min(1, Math.abs(lx) / hs);
    return y + 0.26 + archRise * (1 - u * u);
  };

  for (let i = 0; i < segs; i++) {
    const lx0 = -hs + (i / segs) * span;
    const lx1 = -hs + ((i + 1) / segs) * span;
    const y0 = deckY(lx0);
    const y1 = deckY(lx1);
    const plankHex = i % 2 === 0 ? ARB_PAL.cedarLight : ARB_PAL.cedarMid;
    b.pushQuad(BUCKET.MATTE, xf(lx0, y0, hw), xf(lx1, y1, hw), xf(lx1, y1, -hw), xf(lx0, y0, -hw), plankHex);
    b.pushQuad(BUCKET.MATTE, xf(lx0, y0 - 0.18, hw), xf(lx1, y1 - 0.18, hw), xf(lx1, y1, hw), xf(lx0, y0, hw), ARB_PAL.walnutDark);
    b.pushQuad(BUCKET.MATTE, xf(lx1, y1 - 0.18, -hw), xf(lx0, y0 - 0.18, -hw), xf(lx0, y0, -hw), xf(lx1, y1, -hw), ARB_PAL.walnutDark);

    // Crisp lean side rail bands (2 quads per side per segment instead of heavy tubes).
    for (const sz of [-1, 1]) {
      const rz = sz * (hw - 0.06);
      b.pushQuad(BUCKET.MATTE, xf(lx0, y0 + 0.80, rz), xf(lx1, y1 + 0.80, rz), xf(lx1, y1 + 0.92, rz), xf(lx0, y0 + 0.92, rz), railHex);
      b.pushQuad(BUCKET.MATTE, xf(lx0, y0 + 0.42, rz), xf(lx1, y1 + 0.42, rz), xf(lx1, y1 + 0.50, rz), xf(lx0, y0 + 0.50, rz), ARB_PAL.cedarMid);
    }
  }
  const posts = 4;
  for (let i = 0; i < posts; i++) {
    const lx = -hs + (i / (posts - 1)) * span;
    const dy = deckY(lx);
    for (const sz of [-1, 1]) {
      const rz = sz * (hw - 0.08);
      addLocalBox(b, xf, lx - 0.06, lx + 0.06, y - 0.15, dy + 0.96, rz - 0.06, rz + 0.06, railHex, BUCKET.MATTE);
    }
  }
}

/**
 * Lean granite-curbed blooming flowerbed border (azalea, hydrangea, or marigold palette).
 */
function addFlowerBed(b, {
  x0, x1, z0, z1, y = 0, palette = 'azalea', seed = 1,
} = {}) {
  const rng = mulberry32(seed);
  addBox(b, x0, x1, y, y + 0.24, z0, z1, ARB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x0 + 0.18, x1 - 0.18, y + 0.20, y + 0.30, z0 + 0.18, z1 - 0.18, ARB_PAL.turfShade, BUCKET.MATTE);
  const w = Math.abs(x1 - x0);
  const d = Math.abs(z1 - z0);
  const alongX = w >= d;
  const count = Math.max(2, Math.min(4, Math.round(Math.max(w, d) / 2.6)));
  const colors = palette === 'hydrangea'
    ? [ARB_PAL.hydrangeaDeep, ARB_PAL.hydrangeaLight, '#7d92d6']
    : palette === 'marigold'
      ? [ARB_PAL.marigoldGold, '#e8be4a', '#cf8f2a']
      : [ARB_PAL.azaleaDeep, ARB_PAL.azaleaBright, '#d15482'];

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const fx = alongX ? x0 + 0.5 + t * (w - 1.0) : (x0 + x1) * 0.5;
    const fz = alongX ? (z0 + z1) * 0.5 : z0 + 0.5 + t * (d - 1.0);
    const col = colors[i % colors.length];
    addBlob(b, {
      x: fx, y: y + 0.52, z: fz,
      rx: (alongX ? Math.min(1.25, w / (count * 1.9)) : Math.min(0.95, w * 0.42)),
      ry: 0.44 + rng() * 0.10,
      rz: (alongX ? Math.min(0.95, d * 0.42) : Math.min(1.25, d / (count * 1.9))),
      shadeHex: ARB_PAL.turfShade, midHex: col, sunHex: col,
      jit: 0.16, sub: 0, flattenBottom: 0.55, seed: seed + i * 23,
    });
  }
}

/**
 * Lean Korean stone garden lantern (seokdeung, ~36 tris) with warm night glow.
 */
function addLeanSeokdeung(b, { x = 0, z = 0, y = 0, scale = 1 } = {}) {
  const s = scale;
  addBox(b, x - 0.40 * s, x + 0.40 * s, y, y + 0.24 * s, z - 0.40 * s, z + 0.40 * s, '#9c968b', BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.50 * s, r0: 0.24 * s, r1: 0.16 * s, sides: 4, hex: '#b4aea2', capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.50 * s, y1: y + 1.74 * s, r0: 0.18 * s, r1: 0.36 * s, sides: 4, hex: '#bbb5aa' });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.74 * s, y1: y + 2.24 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: ARB_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.24 * s, y1: y + 2.66 * s, r0: 0.52 * s, r1: 0.04 * s, sides: 4, hex: '#aba599', capTop: false });
}

/**
 * Lean bronze/granite botanical garden pathway lamp (~22 tris).
 */
function addLeanGardenLamp(b, { x = 0, z = 0, y = 0, scale = 1 } = {}) {
  const s = scale;
  addBox(b, x - 0.18 * s, x + 0.18 * s, y, y + 0.26 * s, z - 0.18 * s, z + 0.18 * s, '#8e887d', BUCKET.MATTE);
  addPillar(b, x - 0.065 * s, x + 0.065 * s, y + 0.26 * s, y + 2.15 * s, z - 0.065 * s, z + 0.065 * s, '#36393d', BUCKET.MATTE);
  addPillar(b, x - 0.14 * s, x + 0.14 * s, y + 2.15 * s, y + 2.55 * s, z - 0.14 * s, z + 0.14 * s, ARB_PAL.glowWarm, BUCKET.GLOW);
  addTaperedBox(b, x - 0.26 * s, x + 0.26 * s, z - 0.26 * s, z + 0.26 * s, x - 0.04 * s, x + 0.04 * s, z - 0.04 * s, z + 0.04 * s, y + 2.55 * s, y + 2.76 * s, '#2e3136', true, BUCKET.MATTE);
}

/**
 * Lean garden bench ('granite' carved stone or 'timber' cedar slats).
 */
function addGardenBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.0, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.15, lx + 0.15, y, y + 0.40, -0.24, 0.24, '#928c82', BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.40, y + 0.52, -0.30, 0.30, '#c0bab0', BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, '#33312e', BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, '#33312e', BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, ARB_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, ARB_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Timber-framed botanical trail map board with warm backlit display panel and pitched slate roof.
 */
function addBotanicalMapBoard(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.45 * s, 1.45 * s, y, y + 0.18 * s, -0.54 * s, 0.54 * s, ARB_PAL.graniteMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 1.12 * s;
    addLocalBox(b, xf, px - 0.10 * s, px + 0.10 * s, y + 0.18 * s, y + 2.54 * s, -0.10 * s, 0.10 * s, ARB_PAL.cedarDark, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -1.04 * s, 1.04 * s, y + 0.90 * s, y + 2.18 * s, -0.11 * s, 0.11 * s, ARB_PAL.walnutDark, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.92 * s, y + 1.00 * s, 0.125 * s),
    xf(0.92 * s, y + 1.00 * s, 0.125 * s),
    xf(0.92 * s, y + 1.94 * s, 0.125 * s),
    xf(-0.92 * s, y + 1.94 * s, 0.125 * s),
    ARB_PAL.glowSoft
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.94 * s, y + 1.94 * s, 0.125 * s),
    xf(0.94 * s, y + 1.94 * s, 0.125 * s),
    xf(0.94 * s, y + 2.10 * s, 0.125 * s),
    xf(-0.94 * s, y + 2.10 * s, 0.125 * s),
    ARB_PAL.signGreen
  );
  const rw = 1.58 * s;
  const rd = 0.84 * s;
  const ey = y + 2.48 * s;
  const ryTop = y + 3.04 * s;
  b.pushQuad(BUCKET.MATTE, xf(-rw, ey, rd), xf(rw, ey, rd), xf(rw, ryTop, 0), xf(-rw, ryTop, 0), ARB_PAL.zincRoof);
  b.pushQuad(BUCKET.MATTE, xf(rw, ey, -rd), xf(-rw, ey, -rd), xf(-rw, ryTop, 0), xf(rw, ryTop, 0), ARB_PAL.zincRoofAlt);
  b.pushTri(BUCKET.MATTE, xf(rw, ey, rd), xf(rw, ey, -rd), xf(rw, ryTop, 0), '#dfd8ca');
  b.pushTri(BUCKET.MATTE, xf(-rw, ey, -rd), xf(-rw, ey, rd), xf(-rw, ryTop, 0), '#dfd8ca');
}

/**
 * Natural granite arboretum monument boulder (pyojiseok) with dusk uplight.
 */
function addArboretumBoulder(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1, seed = 101 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.70 * s, 1.70 * s, y, y + 0.24 * s, -1.04 * s, 1.04 * s, '#9c968b', BUCKET.MATTE);
  const cMain = xf(0, y + 1.24 * s, 0);
  addBlob(b, {
    x: cMain[0], y: cMain[1], z: cMain[2],
    rx: 1.08 * s, ry: 1.04 * s, rz: 0.58 * s,
    shadeHex: '#78736b', midHex: '#9a948a', sunHex: '#b9b3a8',
    jit: 0.16, sub: 0, flattenBottom: 0.48, skyBias: 0.25, seed,
  });
  addLocalBox(b, xf, -0.58 * s, 0.58 * s, y + 0.72 * s, y + 1.76 * s, 0.36 * s, 0.56 * s, '#35393f', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.44 * s, y + 1.44 * s, 0.57 * s),
    xf(0.44 * s, y + 1.44 * s, 0.57 * s),
    xf(0.44 * s, y + 1.56 * s, 0.57 * s),
    xf(-0.44 * s, y + 1.56 * s, 0.57 * s),
    '#dfd7c2'
  );
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.48 * s, y + 0.30 * s, 0.62 * s),
    xf(0.48 * s, y + 0.30 * s, 0.62 * s),
    xf(0.48 * s, y + 0.42 * s, 0.58 * s),
    xf(-0.48 * s, y + 0.42 * s, 0.58 * s),
    ARB_PAL.glowWarm
  );
}

/**
 * Lean Korean decorative granite & terracotta flower wall (kkotdam) with pitched giwa cap.
 */
function addLeanKkotdamWall(b, { x0, z0, x1, z1, y = 0, height = 1.72, thick = 0.44 } = {}) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.1) return;
  const ry = Math.atan2(-dz, dx);
  const xf = makeLocalXf((x0 + x1) * 0.5, (z0 + z1) * 0.5, ry);
  const hl = len * 0.5;
  const ht = thick * 0.5;
  const yPlinth = y + height * 0.26;
  const yBody = y + height * 0.80;
  const capW = ht + 0.18;
  const yPeak = y + height;

  addLocalBox(b, xf, -hl, hl, y, yPlinth, -ht - 0.04, ht + 0.04, '#9a9489', BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -hl, hl, yPlinth, yBody, -ht, ht, '#c7a470', BUCKET.MATTE, { top: false });
  // Crisp terracotta brick decorative stripe on both faces (2 quads total).
  const yb0 = yPlinth + (yBody - yPlinth) * 0.32;
  const yb1 = yPlinth + (yBody - yPlinth) * 0.58;
  b.pushQuad(BUCKET.MATTE, xf(-hl, yb0, ht + 0.015), xf(hl, yb0, ht + 0.015), xf(hl, yb1, ht + 0.015), xf(-hl, yb1, ht + 0.015), '#914d3a');
  b.pushQuad(BUCKET.MATTE, xf(hl, yb0, -ht - 0.015), xf(-hl, yb0, -ht - 0.015), xf(-hl, yb1, -ht - 0.015), xf(hl, yb1, -ht - 0.015), '#914d3a');
  // Pitched dark giwa coping roof.
  b.pushQuad(BUCKET.MATTE, xf(-hl - 0.06, yBody, capW), xf(hl + 0.06, yBody, capW), xf(hl + 0.06, yPeak, 0), xf(-hl - 0.06, yPeak, 0), PALETTE.giwaDark);
  b.pushQuad(BUCKET.MATTE, xf(hl + 0.06, yBody, -capW), xf(-hl - 0.06, yBody, -capW), xf(-hl - 0.06, yPeak, 0), xf(hl + 0.06, yPeak, 0), PALETTE.giwaMid);
}

/**
 * Wooden arboretum botanical trail directional signpost (ijeongpyo).
 */
function addForestSignpost(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.16, 0.16, y, y + 0.24, -0.16, 0.16, '#969085', BUCKET.MATTE);
  addLocalBox(b, xf, -0.08, 0.08, y + 0.24, y + 2.72, -0.08, 0.08, ARB_PAL.cedarDark, BUCKET.MATTE);
  addLocalBox(b, xf, 0.08, 0.90, y + 2.24, y + 2.46, -0.035, 0.035, ARB_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -0.86, -0.08, y + 1.94, y + 2.16, -0.035, 0.035, ARB_PAL.cedarMid, BUCKET.MATTE);
  addLocalBox(b, xf, -0.035, 0.035, y + 1.66, y + 1.88, 0.08, 0.84, ARB_PAL.cedarLight, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: Grand Glass Conservatory Dome & Lotus Reflection Garden
// (~46 m x 34 m footprint, ~18.5 m height, deep skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildArboretumDome() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.88, 0.72, 0.38],
    seed: 6101,
  });

  // 1) Deep granite terrace skirt down to -6.0 m (~46.0 m x 34.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -22.4, x1: 22.4, z0: -16.4, z1: 16.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: ARB_PAL.pavingLight,
    sideHex: ARB_PAL.graniteDark,
    copingHex: ARB_PAL.graniteLight,
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // Landscaped botanical lawn shoulders flanking the central conservatory promenade.
  addBox(b, -22.0, -11.4, 0.0, 0.14, -16.0, 16.0, ARB_PAL.turfMid, BUCKET.MATTE);
  addBox(b, 11.4, 22.0, 0.0, 0.14, -16.0, 16.0, ARB_PAL.turfMid, BUCKET.MATTE);
  addBox(b, -11.4, 11.4, 0.0, 0.14, -16.0, -11.2, ARB_PAL.turfShade, BUCKET.MATTE);
  // Central axial stone promenade & pond terrace paving.
  b.pushQuad(BUCKET.MATTE, [-4.4, 0.03, 16.2], [4.4, 0.03, 16.2], [4.4, 0.03, 5.2], [-4.4, 0.03, 5.2], ARB_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-11.4, 0.025, 7.6], [11.4, 0.025, 7.6], [11.4, 0.025, 5.0], [-11.4, 0.025, 5.0], ARB_PAL.pavingMid);

  // 2) Raised Elliptical Granite Conservatory Podium (centered at x = 0, z = -3.8).
  const domeCx = 0.0;
  const domeCz = -3.8;
  const rx = 12.6;
  const rz = 9.2;
  const podY = 0.95;
  const nSegs = 12;

  for (let i = 0; i < nSegs; i++) {
    const j = (i + 1) % nSegs;
    const a0 = (i / nSegs) * Math.PI * 2;
    const a1 = (j / nSegs) * Math.PI * 2;
    const ox0 = domeCx + Math.cos(a0) * (rx + 0.95);
    const oz0 = domeCz + Math.sin(a0) * (rz + 0.95);
    const ox1 = domeCx + Math.cos(a1) * (rx + 0.95);
    const oz1 = domeCz + Math.sin(a1) * (rz + 0.95);
    const col = i % 2 === 0 ? ARB_PAL.graniteMid : '#9b958a';
    b.pushQuad(BUCKET.MATTE, [ox1, 0, oz1], [ox0, 0, oz0], [ox0, podY, oz0], [ox1, podY, oz1], col);
    b.pushTri(BUCKET.MATTE, [domeCx, podY, domeCz], [ox1, podY, oz1], [ox0, podY, oz0], ARB_PAL.turfShade, [0, 1, 0]);
  }

  // Broad welcoming granite entry steps leading up to conservatory portal (+Z).
  for (let st = 0; st < 3; st++) {
    const sy = podY * (1 - st / 3);
    const sz0 = domeCz + rz + 0.3 + st * 0.62;
    const sz1 = sz0 + 0.65;
    addBox(b, -4.6, 4.6, 0.0, sy, sz0, sz1, st % 2 === 0 ? ARB_PAL.graniteLight : ARB_PAL.graniteMid, BUCKET.MATTE);
  }

  // 3) Lush Interior Tropical & Evergreen Botanical Canopy Silhouettes inside the conservatory.
  addTropicalPalm(b, { x: 0.0, z: domeCz - 0.4, y: podY, height: 8.6, scale: 1.32, seed: 6111 });
  addTropicalPalm(b, { x: -4.0, z: domeCz + 1.2, y: podY, height: 6.2, scale: 1.05, seed: 6112 });
  addTropicalPalm(b, { x: 4.1, z: domeCz + 1.1, y: podY, height: 6.0, scale: 1.02, seed: 6113 });
  for (const [fx, fz, frx, fry, sd] of [
    [-5.2, domeCz - 2.2, 2.5, 2.0, 6121],
    [5.2, domeCz - 2.4, 2.4, 1.9, 6122],
    [0.0, domeCz - 4.0, 3.2, 2.6, 6123],
  ]) {
    addBlob(b, {
      x: fx, y: podY + fry * 0.95, z: fz,
      rx: frx, ry: fry, rz: frx * 0.88,
      shadeHex: ARB_PAL.palmShade, midHex: ARB_PAL.palmMid, sunHex: ARB_PAL.palmSun,
      jit: 0.16, sub: 0, flattenBottom: 0.60, seed: sd,
    });
  }

  // 4) Iconic Curved Steel-and-Glass Botanical Conservatory Dome (Sejong/Geoje/Yeomiji style).
  //    Vertical glazed perimeter drum (y = podY..3.25) + 4 curved dome tiers up to 16.45 m.
  const drumTop = 3.25;
  const domeTiers = [
    { y: 3.25, f: 1.00 },
    { y: 7.45, f: 0.92 },
    { y: 11.65, f: 0.74 },
    { y: 14.85, f: 0.45 },
    { y: 16.45, f: 0.18 },
  ];

  for (let i = 0; i < nSegs; i++) {
    const j = (i + 1) % nSegs;
    const a0 = (i / nSegs) * Math.PI * 2;
    const a1 = (j / nSegs) * Math.PI * 2;
    const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
    const p0 = [domeCx + ca0 * rx, podY, domeCz + sa0 * rz];
    const p1 = [domeCx + Math.cos(a1) * rx, podY, domeCz + Math.sin(a1) * rz];
    const q0 = [p0[0], drumTop, p0[2]];
    const q1 = [p1[0], drumTop, p1[2]];

    // Crisp radial steel rib fin along perimeter drum.
    addSteelRibFin(b, p0, q0, 0.15, [ca0, 0, sa0], ARB_PAL.steelDark);

    // Leave front portal bays (i === 2, 3 near +Z = PI/2) open so interior tropical palms shine through.
    const isPortal = (i === 2 || i === 3);
    if (!isPortal) {
      const k0 = [p0[0], podY + 0.68, p0[2]];
      const k1 = [p1[0], podY + 0.68, p1[2]];
      b.pushQuad(BUCKET.MATTE, p1, p0, k0, k1, ARB_PAL.graniteMid);
      const isGlowBay = i % 2 === 0;
      b.pushQuad(
        isGlowBay ? BUCKET.GLOW : BUCKET.MATTE,
        k1, k0, q0, q1,
        isGlowBay ? ARB_PAL.glowGlass : ARB_PAL.glassSky
      );
    }
  }

  for (let t = 0; t < domeTiers.length - 1; t++) {
    const r0 = domeTiers[t];
    const r1 = domeTiers[t + 1];
    for (let i = 0; i < nSegs; i++) {
      const j = (i + 1) % nSegs;
      const a0 = (i / nSegs) * Math.PI * 2;
      const a1 = (j / nSegs) * Math.PI * 2;
      const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
      const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
      const b0 = [domeCx + ca0 * rx * r0.f, r0.y, domeCz + sa0 * rz * r0.f];
      const b1 = [domeCx + ca1 * rx * r0.f, r0.y, domeCz + sa1 * rz * r0.f];
      const u0 = [domeCx + ca0 * rx * r1.f, r1.y, domeCz + sa0 * rz * r1.f];
      const u1 = [domeCx + ca1 * rx * r1.f, r1.y, domeCz + sa1 * rz * r1.f];

      // Prominent curved steel arch rib fin.
      addSteelRibFin(b, b0, u0, t < 2 ? 0.14 : 0.11, [ca0, 0.25, sa0], ARB_PAL.steelDark);

      // Horizontal steel purlin fascia band on base and mid tiers (1 quad per bay).
      if (t === 0 || t === 2) {
        const pb0 = [domeCx + ca0 * (rx * r0.f + 0.10), r0.y, domeCz + sa0 * (rz * r0.f + 0.10)];
        const pb1 = [domeCx + ca1 * (rx * r0.f + 0.10), r0.y, domeCz + sa1 * (rz * r0.f + 0.10)];
        b.pushQuad(BUCKET.MATTE, pb1, pb0, [pb0[0], r0.y + 0.24, pb0[2]], [pb1[0], r0.y + 0.24, pb1[2]], ARB_PAL.steelMid);
      }

      const isWarmBay = (t === 1 && i % 2 === 1) || (t === 3 && i % 2 === 0);
      const glassHex = isWarmBay
        ? ARB_PAL.glowGlass
        : (t + i) % 2 === 0 ? ARB_PAL.glassSky : ARB_PAL.glassMid;
      b.pushQuad(isWarmBay ? BUCKET.GLOW : BUCKET.MATTE, b1, b0, u0, u1, glassHex);
    }
  }

  // Crown glazed cupola lantern + slender botanical spire reaching 18.52 m.
  addPolyFrustum(b, { cx: domeCx, cz: domeCz, y0: 16.25, y1: 16.65, r0: 2.35, r1: 2.15, sides: 8, hex: ARB_PAL.steelDark });
  addPolyFrustum(b, { cx: domeCx, cz: domeCz, y0: 16.65, y1: 17.55, r0: 1.95, r1: 1.85, sides: 8, hex: ARB_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: domeCx, cz: domeCz, y0: 17.55, y1: 18.22, r0: 2.25, r1: 0.24, sides: 8, hex: ARB_PAL.steelMid, altHex: ARB_PAL.steelDark });
  addPolyFrustum(b, { cx: domeCx, cz: domeCz, y0: 18.20, y1: 18.52, r0: 0.16, r1: 0.02, sides: 4, hex: ARB_PAL.steelLight, capTop: false });

  // 5) Front Entrance Glass Vestibule & Canopy (+Z, z = 4.4..7.0) + Flanking Conservatory Wings.
  const entZ0 = 4.4;
  const entZ1 = 7.0;
  for (const sx of [-1, 1]) {
    addPillar(b, sx * 3.85 - 0.16, sx * 3.85 + 0.16, podY, 5.20, entZ1 - 0.18, entZ1 + 0.18, ARB_PAL.steelDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [sx * 3.85, podY + 0.5, entZ0], [sx * 3.85, podY + 0.5, entZ1], [sx * 3.85, 4.90, entZ1], [sx * 3.85, 4.90, entZ0], ARB_PAL.glowSoft);
  }
  addBox(b, -4.65, 4.65, 5.10, 5.56, entZ0 - 0.4, entZ1 + 0.75, ARB_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -4.45, 4.45, 5.56, 5.74, entZ0 - 0.2, entZ1 + 0.55, ARB_PAL.glassSky, BUCKET.MATTE);
  addBox(b, -2.65, 2.65, 5.04, 5.62, entZ1 + 0.72, entZ1 + 0.84, ARB_PAL.signGreen, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-2.45, 5.16, entZ1 + 0.86], [2.45, 5.16, entZ1 + 0.86], [2.45, 5.50, entZ1 + 0.86], [-2.45, 5.50, entZ1 + 0.86], ARB_PAL.glowWarm);

  // Flanking Mediterranean (West) & Tropical (East) low glazed conservatory wings.
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? 11.2 : -17.4;
    const wx1 = sx > 0 ? 17.4 : -11.2;
    const wz0 = domeCz - 3.6;
    const wz1 = domeCz + 3.2;
    const wPeak = 6.25;
    const wEave = 4.20;
    addBox(b, wx0, wx1, 0.0, podY, wz0, wz1, ARB_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx0 + 0.15, wx1 - 0.15, podY, podY + 0.85, wz0 + 0.15, wz1 - 0.15, ARB_PAL.graniteDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [wx0 + 0.2, podY + 0.85, wz1 - 0.12], [wx1 - 0.2, podY + 0.85, wz1 - 0.12], [wx1 - 0.2, wEave, wz1 - 0.12], [wx0 + 0.2, wEave, wz1 - 0.12], ARB_PAL.glowGlass);
    b.pushQuad(BUCKET.GLOW, [wx1 - 0.2, podY + 0.85, wz0 + 0.12], [wx0 + 0.2, podY + 0.85, wz0 + 0.12], [wx0 + 0.2, wEave, wz0 + 0.12], [wx1 - 0.2, wEave, wz0 + 0.12], ARB_PAL.glowGlass);
    const outX = sx > 0 ? wx1 - 0.12 : wx0 + 0.12;
    b.pushQuad(BUCKET.MATTE, [outX, podY + 0.85, wz0 + 0.2], [outX, podY + 0.85, wz1 - 0.2], [outX, wEave, wz1 - 0.2], [outX, wEave, wz0 + 0.2], ARB_PAL.glassMid);
    for (const px of [wx0 + 0.15, wx1 - 0.15]) {
      for (const pz of [wz0 + 0.15, wz1 - 0.15]) {
        addPillar(b, px - 0.10, px + 0.10, podY, wEave, pz - 0.10, pz + 0.10, ARB_PAL.steelDark, BUCKET.MATTE);
      }
    }
    const midZ = (wz0 + wz1) * 0.5;
    b.pushQuad(BUCKET.MATTE, [wx0, wEave, wz1], [wx1, wEave, wz1], [wx1, wPeak, midZ], [wx0, wPeak, midZ], ARB_PAL.glassSky);
    b.pushQuad(BUCKET.MATTE, [wx1, wEave, wz0], [wx0, wEave, wz0], [wx0, wPeak, midZ], [wx1, wPeak, midZ], ARB_PAL.glassMid);
    b.pushTri(BUCKET.MATTE, [outX, wEave, wz1], [outX, wEave, wz0], [outX, wPeak, midZ], ARB_PAL.glassSky);
    addBox(b, wx0, wx1, wPeak - 0.08, wPeak + 0.10, midZ - 0.08, midZ + 0.08, ARB_PAL.steelDark, BUCKET.MATTE);
  }

  // 6) Front Lotus Reflection Pond (z = 8.4..14.6) & Curved Timber Boardwalk Bridge.
  addGardenLotusPond(b, {
    cx: 0.0, cz: 11.4, rx: 10.2, rz: 3.1, y: 0.02,
    shape: 'oval', withIsland: false, lotusCount: 10, seed: 6150,
  });
  addTimberPondBridge(b, {
    x: 0.0, z: 11.4, y: 0.04,
    span: 7.4, width: 3.1, archRise: 0.62, ry: Math.PI / 2, segs: 4,
    railHex: ARB_PAL.cedarDark,
  });

  // 7) Flowerbeds, Stone Garden Benches, Botanical Sign Board, and Glowing Pathway Lamps.
  addFlowerBed(b, { x0: -19.2, x1: -12.4, z0: 6.4, z1: 9.4, y: 0.14, palette: 'azalea', seed: 6161 });
  addFlowerBed(b, { x0: 12.4, x1: 19.2, z0: 6.4, z1: 9.4, y: 0.14, palette: 'hydrangea', seed: 6162 });

  addGardenBench(b, { x: -7.8, z: 6.5, y: 0.03, ry: 0.12, length: 2.2, style: 'granite' });
  addGardenBench(b, { x: 7.8, z: 6.5, y: 0.03, ry: -0.12, length: 2.2, style: 'granite' });
  addGardenBench(b, { x: -13.2, z: 11.2, y: 0.14, ry: Math.PI / 2, length: 2.0, style: 'timber' });
  addGardenBench(b, { x: 13.2, z: 11.2, y: 0.14, ry: -Math.PI / 2, length: 2.0, style: 'timber' });

  addBotanicalMapBoard(b, { x: 7.6, z: 14.6, y: 0.03, ry: -0.25, scale: 0.96 });

  for (const [lx, lz] of [
    [-4.2, 7.6], [4.2, 7.6],
    [-4.2, 15.2], [4.2, 15.2],
  ]) {
    addLeanGardenLamp(b, { x: lx, z: lz, y: 0.03, scale: 0.92 });
  }

  // 8) Perimeter Korean Pine, Cherry Blossom, and Zelkova Botanical Garden Grove.
  addLeanKoreanPine(b, { x: -19.2, z: -11.6, y: 0.14, scale: 1.02, leanX: 0.45, leanZ: 0.25, seed: 6171 });
  addLeanZelkova(b, { x: 19.0, z: -11.4, y: 0.14, scale: 1.00, seed: 6172 });
  addLeanCherry(b, { x: -19.4, z: 2.6, y: 0.14, scale: 0.94, seed: 6173, white: false });
  addLeanCherry(b, { x: 19.4, z: 2.4, y: 0.14, scale: 0.94, seed: 6174, white: true });
  addLeanZelkova(b, { x: -19.2, z: 13.4, y: 0.14, scale: 0.88, seed: 6175 });
  addLeanKoreanPine(b, { x: 19.2, z: 13.2, y: 0.14, scale: 0.90, leanX: -0.40, leanZ: -0.22, seed: 6176 });

  return b;
}

// ============================================================================
// Archetype 2: Traditional Korean Arboretum Garden & Timber Viewing Deck
// (~44 m x 32 m footprint, ~10.5 m height, deep skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildArboretumKorean() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.85, 0.66, 0.32],
    seed: 6201,
  });

  // 1) Deep mountain-slope stone skirt down to -6.0 m (~44.0 m x 32.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: '#b3aa99',
    sideHex: '#787268',
    copingHex: '#b6b0a4',
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // Verdant traditional Korean garden turf terraces & gravel courtyard promenades.
  addBox(b, -21.0, 21.0, 0.0, 0.14, -15.0, 15.0, ARB_PAL.turfMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-3.8, 0.16, 15.2], [3.8, 0.16, 15.2], [3.8, 0.16, 9.2], [-3.8, 0.16, 9.2], ARB_PAL.pavingLight);
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.16, 11.4], [16.8, 0.16, 11.4], [16.8, 0.16, 9.2], [-15.2, 0.16, 9.2], ARB_PAL.pavingMid);
  b.pushQuad(BUCKET.MATTE, [11.8, 0.16, 9.2], [17.0, 0.16, 9.2], [17.0, 0.16, -12.6], [11.8, 0.16, -12.6], ARB_PAL.pavingLight);

  // 2) Serene Korean Lotus Garden Pond (Seohwayeon style) with pine island & lotus blossoms.
  addGardenLotusPond(b, {
    cx: -2.4, cz: 2.2, rx: 11.2, rz: 6.0, y: 0.14,
    shape: 'rect', withIsland: true, islandRadius: 2.35, lotusCount: 12, seed: 6210,
  });

  // Timber Pondside Viewing Boardwalk Deck & Arched Lotus Bridge (mokjae sanchaek deck).
  addBox(b, 8.8, 11.6, 0.14, 0.52, -4.4, 8.8, ARB_PAL.cedarMid, BUCKET.MATTE);
  for (let i = 0; i < 4; i++) {
    const pz = -3.8 + i * 3.1;
    b.pushQuad(BUCKET.MATTE, [8.9, 0.535, pz + 1.4], [11.5, 0.535, pz + 1.4], [11.5, 0.535, pz], [8.9, 0.535, pz], ARB_PAL.cedarLight);
  }
  addBox(b, 8.82, 8.94, 1.24, 1.34, -4.2, 2.2, ARB_PAL.cedarDark, BUCKET.MATTE);
  for (const pz of [-4.0, -0.9, 2.2]) {
    addPillar(b, 8.82, 8.94, 0.52, 1.38, pz - 0.06, pz + 0.06, ARB_PAL.walnutDark, BUCKET.MATTE);
  }
  addTimberPondBridge(b, {
    x: -2.4, z: 6.8, y: 0.18,
    span: 13.8, width: 2.2, archRise: 0.78, ry: 0, segs: 5,
    railHex: PALETTE.crimson,
  });

  // 3) Elevated Traditional Korean Waterside Viewing Pavilion (Yuk-gak Jeongja) overlooking the pond.
  //    Terraced granite bank (y = 0.14..1.90) + hexagonal pavilion peaking at ~10.48 m.
  const pavX = -6.8;
  const pavZ = -7.2;
  const bankY = 1.90;
  addTaperedBox(
    b,
    pavX - 6.8, pavX + 6.8, pavZ - 5.4, pavZ + 5.2,
    pavX - 6.2, pavX + 6.2, pavZ - 4.9, pavZ + 4.7,
    0.14, bankY, '#8f897e', true, BUCKET.MATTE
  );
  addBox(b, pavX - 6.35, pavX + 6.35, bankY - 0.18, bankY + 0.06, pavZ - 5.05, pavZ + 4.85, ARB_PAL.graniteLight, BUCKET.MATTE);

  // Broad granite garden stairs descending east from the pavilion terrace toward the boardwalk.
  for (let st = 0; st < 4; st++) {
    const sx0 = pavX + 6.2 + st * 0.76;
    const sy = bankY * (1 - st / 4);
    addBox(b, sx0, sx0 + 0.80, 0.14, sy, pavZ - 1.6, pavZ + 1.6, st % 2 === 0 ? ARB_PAL.graniteLight : ARB_PAL.graniteMid, BUCKET.MATTE);
  }

  // Hexagonal Korean garden pavilion (jeongja) on the elevated granite bank.
  const nSides = 6;
  const pavR = 4.35;
  const off = Math.PI / nSides;
  const yDeck = bankY + 0.78;
  const yColTop = yDeck + 3.20;
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: bankY, y1: yDeck - 0.12, r0: pavR * 1.04, r1: pavR, sides: nSides, hex: '#9e988d', altHex: '#908a7f', angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yDeck - 0.12, y1: yDeck, r0: pavR * 1.05, r1: pavR * 1.05, sides: nSides, hex: ARB_PAL.graniteLight, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yDeck, y1: yDeck + 0.10, r0: pavR * 0.92, r1: pavR * 0.92, sides: nSides, hex: PALETTE.pineMaru, angleOff: off });

  const colR = pavR * 0.84;
  const pavPt = (i, r, py) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [pavX + Math.cos(a) * r, py, pavZ + Math.sin(a) * r];
  };
  for (let i = 0; i < nSides; i++) {
    const cp = pavPt(i, colR, yDeck);
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.08, y1: yColTop, r0: 0.17, r1: 0.14, sides: 5, hex: PALETTE.crimson, capTop: false });
    if (i !== 5) {
      const j = (i + 1) % nSides;
      const pA = pavPt(i, colR, yDeck);
      const pB = pavPt(j, colR, yDeck);
      b.pushQuad(BUCKET.MATTE, [pA[0], yDeck + 0.24, pA[2]], [pB[0], yDeck + 0.24, pB[2]], [pB[0], yDeck + 0.82, pB[2]], [pA[0], yDeck + 0.82, pA[2]], ARB_PAL.cedarMid);
    }
  }
  // 3-band dancheong eaves frieze + hanging glowing lantern + curved giwa roof peaking at ~10.50 m.
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop - 0.16, y1: yColTop + 0.06, r0: colR * 1.04, r1: colR * 1.04, sides: nSides, hex: PALETTE.crimson, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop + 0.06, y1: yColTop + 0.28, r0: colR * 1.10, r1: colR * 1.10, sides: nSides, hex: PALETTE.celadon, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop + 0.28, y1: yColTop + 0.44, r0: colR * 1.15, r1: colR * 1.15, sides: nSides, hex: PALETTE.ochre, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: yColTop - 0.95, y1: yColTop - 0.42, r0: 0.32, r1: 0.26, sides: 6, hex: ARB_PAL.glowWarm, bucket: BUCKET.GLOW });
  addOctagonalRoof(b, {
    cx: pavX, cz: pavZ,
    eaveR: pavR * 1.38,
    eaveY: yColTop + 0.36,
    apexY: 9.82,
    sides: nSides,
    rings: 2,
    angleOff: off,
    addGlow: true,
  });

  // 4) Low Granite & Terracotta Korean Flower Wall (kkotdam) along north & west garden edges + garden gate.
  addLeanKkotdamWall(b, { x0: -20.2, z0: -13.8, x1: 0.6, z1: -13.8, y: 0.14, height: 1.75, thick: 0.46 });
  addLeanKkotdamWall(b, { x0: 4.8, z0: -13.8, x1: 20.2, z1: -13.8, y: 0.14, height: 1.75, thick: 0.46 });
  addLeanKkotdamWall(b, { x0: -20.2, z0: -13.8, x1: -20.2, z1: 8.6, y: 0.14, height: 1.65, thick: 0.44 });
  for (const sx of [-1, 1]) {
    const gx = 2.7 + sx * 1.75;
    addPillar(b, gx - 0.16, gx + 0.16, 0.14, 3.25, -13.98, -13.62, PALETTE.crimson, BUCKET.MATTE);
  }
  addBox(b, 0.75, 4.65, 2.95, 3.28, -14.02, -13.58, PALETTE.celadon, BUCKET.MATTE);
  addMatbaeRoof(b, {
    cx: 2.7, cz: -13.8,
    ridgeHalf: 2.65, slopeHalf: 1.25,
    eaveH: 3.24, ridgeH: 4.48, topH: 4.68,
    axis: 'x', rSegs: 2, sSegs: 2, addGlow: true, addJapsang: false,
  });

  // 5) Wooden Pergola Trellis Walkway (x = 12.6..16.2, z = -10.5..+7.5) with hanging wisteria blooms.
  const pergX0 = 12.6;
  const pergX1 = 16.2;
  const pergH = 3.25;
  for (let i = 0; i < 5; i++) {
    const pz = -10.0 + i * 4.3;
    for (const px of [pergX0, pergX1]) {
      addPillar(b, px - 0.12, px + 0.12, 0.14, pergH, pz - 0.12, pz + 0.12, ARB_PAL.cedarDark, BUCKET.MATTE);
    }
    addBox(b, pergX0 - 0.45, pergX1 + 0.45, pergH - 0.08, pergH + 0.16, pz - 0.09, pz + 0.09, ARB_PAL.cedarMid, BUCKET.MATTE);
    if (i < 4) {
      addBlob(b, {
        x: i % 2 === 0 ? pergX0 + 0.5 : pergX1 - 0.5,
        y: pergH + 0.25,
        z: pz + 2.15,
        rx: 1.25, ry: 0.46, rz: 1.45,
        shadeHex: ARB_PAL.wisteriaDeep, midHex: ARB_PAL.wisteriaLight, sunHex: ARB_PAL.wisteriaLight,
        jit: 0.20, sub: 0, flattenBottom: 0.55, seed: 6240 + i * 19,
      });
    }
  }
  for (const px of [pergX0, pergX1]) {
    addBox(b, px - 0.10, px + 0.10, pergH - 0.24, pergH - 0.04, -10.4, 7.6, ARB_PAL.walnutDark, BUCKET.MATTE);
  }
  for (const lx of [13.5, 15.3]) {
    addBox(b, lx - 0.06, lx + 0.06, pergH + 0.14, pergH + 0.24, -10.3, 7.5, ARB_PAL.cedarLight, BUCKET.MATTE);
  }

  // 6) Blooming Flowerbed Borders (azalea, hydrangea).
  addFlowerBed(b, { x0: -18.2, x1: -5.2, z0: 11.8, z1: 14.2, y: 0.14, palette: 'azalea', seed: 6251 });
  addFlowerBed(b, { x0: 5.2, x1: 18.2, z0: 11.8, z1: 14.2, y: 0.14, palette: 'hydrangea', seed: 6252 });

  // 7) Traditional Korean Stone Lanterns (seokdeung) with warm glow, benches, and botanical map board.
  for (const [sx, sz] of [
    [-4.6, 13.6], [4.6, 13.6],
    [-13.8, 8.6], [9.8, 8.6],
  ]) {
    addLeanSeokdeung(b, { x: sx, z: sz, y: 0.14, scale: 0.88 });
  }
  addGardenBench(b, { x: 10.2, z: -1.2, y: 0.52, ry: -Math.PI / 2, length: 2.1, style: 'timber' });
  addGardenBench(b, { x: -7.8, z: 10.4, y: 0.16, ry: 0, length: 2.1, style: 'granite' });
  addBotanicalMapBoard(b, { x: 6.4, z: 10.4, y: 0.16, ry: -0.22, scale: 0.94 });

  // 8) Mixed Korean Pine, Crimson/Amber Autumn Maple, and Zelkova Botanical Grove.
  addLeanKoreanPine(b, { x: -17.2, z: -10.8, y: 0.14, scale: 1.06, leanX: 0.50, leanZ: 0.30, seed: 6261 });
  addLeanMaple(b, { x: -16.8, z: -3.2, y: 0.14, scale: 0.98, seed: 6262, tone: 'crimson' });
  addLeanZelkova(b, { x: 18.8, z: -11.2, y: 0.14, scale: 0.98, seed: 6263 });
  addLeanMaple(b, { x: 18.8, z: -2.2, y: 0.14, scale: 0.96, seed: 6264, tone: 'amber' });
  addLeanKoreanPine(b, { x: 18.8, z: 7.4, y: 0.14, scale: 0.94, leanX: -0.45, leanZ: -0.22, seed: 6265 });
  addLeanCherry(b, { x: -17.8, z: 10.6, y: 0.14, scale: 0.92, seed: 6266, white: false });

  return b;
}

// ============================================================================
// Archetype 3: Eco-Timber Forest Arboretum Visitor Center & Canopy Boardwalk
// (~42 m x 30 m footprint, ~10.0 m height, deep skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildArboretumForest() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.05 },
    emissive: [0.86, 0.68, 0.34],
    seed: 6301,
  });

  // 1) Deep hillside retaining skirt down to -6.0 m (~42.0 m x 30.0 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: '#b2aa9a',
    sideHex: '#767066',
    copingHex: '#b4aea2',
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // Forest hillside turf & natural mulch beds surrounding the central entrance promenade.
  addBox(b, -20.0, 20.0, 0.0, 0.14, -14.0, 14.0, ARB_PAL.turfShade, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-11.8, 0.16, 14.0], [7.8, 0.16, 14.0], [7.8, 0.16, 2.2], [-11.8, 0.16, 2.2], ARB_PAL.pavingLight);
  b.pushQuad(BUCKET.MATTE, [-5.2, 0.17, 14.1], [2.4, 0.17, 14.1], [2.4, 0.17, 1.4], [-5.2, 0.17, 1.4], ARB_PAL.graniteLight);

  // 2) Eco-Timber Arboretum Visitor Hall (x: -15.4..+2.2, z: -10.6..+0.4).
  const vx0 = -15.4;
  const vx1 = 2.2;
  const vz0 = -10.6;
  const vz1 = 0.4;
  const podY = 0.85;
  const wallTop = 5.65;

  addBox(b, vx0 - 0.55, vx1 + 0.55, 0.0, podY, vz0 - 0.55, vz1 + 0.55, ARB_PAL.graniteMid, BUCKET.MATTE);
  for (let st = 0; st < 3; st++) {
    const sy = podY * (1 - st / 3);
    const sz0 = vz1 + 0.55 + st * 0.62;
    addBox(b, -6.2, 0.4, 0.0, sy, sz0, sz0 + 0.65, st % 2 === 0 ? ARB_PAL.graniteLight : ARB_PAL.graniteMid, BUCKET.MATTE);
  }

  addBox(b, vx0, vx0 + 2.4, podY, wallTop, vz0, vz1, '#8c867c', BUCKET.MATTE);
  addBox(b, vx0 + 2.4, vx1, podY, wallTop, vz0, vz0 + 0.65, '#9a9488', BUCKET.MATTE);
  addBox(b, vx1 - 1.8, vx1, podY, wallTop, vz0, vz0 + 2.4, '#8c867c', BUCKET.MATTE);
  addBox(b, vx0 - 0.10, vx1 + 0.10, wallTop - 0.82, wallTop, vz0 - 0.10, vz1 + 0.10, ARB_PAL.cedarMid, BUCKET.MATTE);
  for (let lz = vz0 + 1.4; lz <= vz1 - 1.2; lz += 2.2) {
    addBox(b, vx0 - 0.16, vx0, podY + 0.6, wallTop - 0.82, lz - 0.16, lz + 0.16, ARB_PAL.cedarDark, BUCKET.MATTE);
  }

  addBox(b, vx0 + 2.4, -5.8, podY, podY + 0.95, vz1 - 0.25, vz1, ARB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -0.2, vx1, podY, podY + 0.95, vz1 - 0.25, vz1, ARB_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, vx1 - 0.25, vx1, podY, podY + 0.95, vz0 + 2.4, vz1, ARB_PAL.graniteMid, BUCKET.MATTE);

  b.pushQuad(BUCKET.GLOW, [vx0 + 2.45, podY + 0.95, vz1 - 0.08], [-5.85, podY + 0.95, vz1 - 0.08], [-5.85, wallTop - 0.84, vz1 - 0.08], [vx0 + 2.45, wallTop - 0.84, vz1 - 0.08], ARB_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [-5.75, podY + 0.06, vz1 - 0.12], [-0.25, podY + 0.06, vz1 - 0.12], [-0.25, wallTop - 0.84, vz1 - 0.12], [-5.75, wallTop - 0.84, vz1 - 0.12], ARB_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-0.15, podY + 0.95, vz1 - 0.08], [vx1 - 0.08, podY + 0.95, vz1 - 0.08], [vx1 - 0.08, wallTop - 0.84, vz1 - 0.08], [-0.15, wallTop - 0.84, vz1 - 0.08], ARB_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [vx1 - 0.08, podY + 0.95, vz1 - 0.10], [vx1 - 0.08, podY + 0.95, vz0 + 2.45], [vx1 - 0.08, wallTop - 0.84, vz0 + 2.45], [vx1 - 0.08, wallTop - 0.84, vz1 - 0.10], ARB_PAL.glowGlass);

  for (const mx of [-12.6, -9.8, -7.2, -5.8, -3.0, -0.2, 2.1]) {
    b.pushQuad(BUCKET.MATTE, [mx - 0.07, podY, vz1 + 0.02], [mx + 0.07, podY, vz1 + 0.02], [mx + 0.07, wallTop - 0.80, vz1 + 0.02], [mx - 0.07, wallTop - 0.80, vz1 + 0.02], ARB_PAL.steelDark);
  }
  b.pushQuad(BUCKET.MATTE, [vx0 + 2.4, podY + 2.75, vz1 + 0.03], [vx1, podY + 2.75, vz1 + 0.03], [vx1, podY + 2.90, vz1 + 0.03], [vx0 + 2.4, podY + 2.90, vz1 + 0.03], ARB_PAL.steelDark);
  for (const mz of [-7.6, -4.8, -2.0]) {
    b.pushQuad(BUCKET.MATTE, [vx1 + 0.02, podY + 0.92, mz + 0.07], [vx1 + 0.02, podY + 0.92, mz - 0.07], [vx1 + 0.02, wallTop - 0.80, mz - 0.07], [vx1 + 0.02, wallTop - 0.80, mz + 0.07], ARB_PAL.steelDark);
  }

  // Wide Glazed Exhibition Porch Canopy with exposed glulam timber columns & backlit fascia sign.
  const porchZ = 3.2;
  for (const px of [-11.6, -6.4, 0.6, 2.0]) {
    addPillar(b, px - 0.15, px + 0.15, podY, 4.65, porchZ - 0.15, porchZ + 0.15, ARB_PAL.cedarDark, BUCKET.MATTE);
  }
  addBox(b, -12.4, 2.6, 4.55, 5.02, vz1 - 0.2, porchZ + 0.85, ARB_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, -12.5, 2.7, 5.00, 5.18, vz1 - 0.2, porchZ + 0.95, ARB_PAL.zincRoof, BUCKET.MATTE);
  addBox(b, -5.4, -0.4, 4.52, 5.12, porchZ + 0.88, porchZ + 1.00, ARB_PAL.signGreen, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-5.15, 4.64, porchZ + 1.02], [-0.65, 4.64, porchZ + 1.02], [-0.65, 5.00, porchZ + 1.02], [-5.15, 5.00, porchZ + 1.02], ARB_PAL.glowWarm);

  // Sweeping Wood-Clad Pitched Eco-Roof with glowing clerestory monitor rising to 10.03 m.
  const rx0 = vx0 - 1.8;
  const rx1 = vx1 + 1.8;
  const rzSouth = vz1 + 2.2;
  const rzNorth = vz0 - 1.8;
  const ridgeZ = -4.2;
  const eaveSouthY = 5.45;
  const eaveNorthY = 5.30;
  const ridgeLowY = 8.45;
  const ridgeHighY = 9.95;

  b.pushQuad(BUCKET.MATTE, [rx1, eaveNorthY, rzNorth], [rx0, eaveNorthY, rzNorth], [rx0, ridgeLowY, ridgeZ], [rx1, ridgeLowY, ridgeZ], ARB_PAL.zincRoofAlt);
  b.pushQuad(BUCKET.MATTE, [rx0, eaveNorthY - 0.22, rzNorth], [rx1, eaveNorthY - 0.22, rzNorth], [rx1, ridgeLowY - 0.22, ridgeZ], [rx0, ridgeLowY - 0.22, ridgeZ], ARB_PAL.cedarLight);
  b.pushQuad(BUCKET.MATTE, [rx0, eaveSouthY, rzSouth], [rx1, eaveSouthY, rzSouth], [rx1, ridgeHighY, ridgeZ - 0.6], [rx0, ridgeHighY, ridgeZ - 0.6], ARB_PAL.zincRoof);
  b.pushQuad(BUCKET.MATTE, [rx1, eaveSouthY - 0.22, rzSouth], [rx0, eaveSouthY - 0.22, rzSouth], [rx0, ridgeHighY - 0.22, ridgeZ - 0.6], [rx1, ridgeHighY - 0.22, ridgeZ - 0.6], ARB_PAL.cedarLight);
  addBox(b, rx0 - 0.08, rx1 + 0.08, ridgeHighY - 0.16, ridgeHighY + 0.08, ridgeZ - 0.72, ridgeZ - 0.48, ARB_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [rx0, eaveSouthY - 0.24, rzSouth], [rx1, eaveSouthY - 0.24, rzSouth], [rx1, eaveSouthY + 0.04, rzSouth], [rx0, eaveSouthY + 0.04, rzSouth], ARB_PAL.cedarDark);

  b.pushQuad(BUCKET.GLOW, [rx1 - 1.2, ridgeLowY - 0.05, ridgeZ], [rx0 + 1.2, ridgeLowY - 0.05, ridgeZ], [rx0 + 1.2, ridgeHighY - 0.22, ridgeZ], [rx1 - 1.2, ridgeHighY - 0.22, ridgeZ], ARB_PAL.glowWarm);
  b.pushTri(BUCKET.MATTE, [vx0, wallTop - 0.1, vz1], [vx0, wallTop - 0.1, ridgeZ], [vx0, ridgeHighY - 0.25, ridgeZ], ARB_PAL.cedarMid);
  b.pushTri(BUCKET.MATTE, [vx0, wallTop - 0.1, ridgeZ], [vx0, wallTop - 0.1, vz0], [vx0, ridgeLowY - 0.20, ridgeZ], ARB_PAL.cedarMid);
  b.pushTri(BUCKET.MATTE, [vx1, wallTop - 0.1, ridgeZ], [vx1, wallTop - 0.1, vz1], [vx1, ridgeHighY - 0.25, ridgeZ], ARB_PAL.cedarMid);
  b.pushTri(BUCKET.MATTE, [vx1, wallTop - 0.1, vz0], [vx1, wallTop - 0.1, ridgeZ], [vx1, ridgeLowY - 0.20, ridgeZ], ARB_PAL.cedarMid);

  // 3) Elevated Forest Canopy Boardwalk Deck (East & Southeast Skywalk Loop: x = 2.6..18.4, z = -7.6..+10.4).
  const deckLowY = 0.85;
  const deckHighY = 2.15;

  addBox(b, 2.6, 10.6, deckLowY - 0.20, deckLowY + 0.06, -7.6, 1.8, ARB_PAL.cedarMid, BUCKET.MATTE);
  for (let i = 0; i < 4; i++) {
    const px = 3.0 + i * 1.95;
    b.pushQuad(BUCKET.MATTE, [px, deckLowY + 0.075, 1.7], [px + 0.95, deckLowY + 0.075, 1.7], [px + 0.95, deckLowY + 0.075, -7.5], [px, deckLowY + 0.075, -7.5], ARB_PAL.cedarLight);
  }
  for (let s = 0; s < 4; s++) {
    const rx = 10.6 + s * 1.45;
    const sy = deckLowY + ((s + 1) / 4) * (deckHighY - deckLowY);
    addBox(b, rx, rx + 1.48, sy - 0.24, sy, -5.8, -1.6, s % 2 === 0 ? ARB_PAL.cedarLight : ARB_PAL.cedarMid, BUCKET.MATTE);
  }

  addBox(b, 9.8, 18.4, deckHighY - 0.24, deckHighY + 0.06, -1.6, 10.4, ARB_PAL.cedarLight, BUCKET.MATTE);
  for (let i = 0; i < 4; i++) {
    const pz = -1.2 + i * 2.9;
    b.pushQuad(BUCKET.MATTE, [9.9, deckHighY + 0.075, pz + 1.3], [18.3, deckHighY + 0.075, pz + 1.3], [18.3, deckHighY + 0.075, pz], [9.9, deckHighY + 0.075, pz], ARB_PAL.cedarMid);
  }
  for (const px of [10.4, 17.8]) {
    for (const pz of [-1.0, 4.4, 9.8]) {
      addPillar(b, px - 0.18, px + 0.18, 0.0, deckHighY - 0.22, pz - 0.18, pz + 0.18, ARB_PAL.walnutDark, BUCKET.MATTE);
    }
  }
  const rTop = deckHighY + 1.05;
  const rMid = deckHighY + 0.56;
  addBox(b, 18.28, 18.42, rTop - 0.08, rTop, -1.6, 10.4, ARB_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, 9.8, 18.4, rTop - 0.08, rTop, 10.28, 10.42, ARB_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, 9.78, 9.92, rTop - 0.08, rTop, 2.2, 10.4, ARB_PAL.cedarDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [18.35, rMid, -1.6], [18.35, rMid, 10.4], [18.35, rMid + 0.08, 10.4], [18.35, rMid + 0.08, -1.6], ARB_PAL.steelDark);
  b.pushQuad(BUCKET.MATTE, [9.8, rMid, 10.35], [18.4, rMid, 10.35], [18.4, rMid + 0.08, 10.35], [9.8, rMid + 0.08, 10.35], ARB_PAL.steelDark);
  b.pushQuad(BUCKET.MATTE, [9.85, rMid, 2.2], [9.85, rMid, 10.4], [9.85, rMid + 0.08, 10.4], [9.85, rMid + 0.08, 2.2], ARB_PAL.steelDark);
  for (const [px, pz] of [
    [18.35, -1.4], [18.35, 4.4], [18.35, 10.35],
    [14.1, 10.35], [9.85, 10.35], [9.85, 2.2],
  ]) {
    addPillar(b, px - 0.06, px + 0.06, deckHighY, rTop + 0.05, pz - 0.06, pz + 0.06, ARB_PAL.walnutDark, BUCKET.MATTE);
  }
  for (let st = 0; st < 4; st++) {
    const sx0 = 9.8 - (st + 1) * 0.82;
    const sy = deckHighY * (1 - (st + 1) / 5);
    addBox(b, sx0, sx0 + 0.85, 0.14, sy, -0.8, 2.0, st % 2 === 0 ? ARB_PAL.cedarMid : ARB_PAL.cedarLight, BUCKET.MATTE);
  }
  for (const px of [12.4, 16.8]) {
    for (const pz of [3.2, 7.6]) {
      addPillar(b, px - 0.11, px + 0.11, deckHighY, deckHighY + 2.95, pz - 0.11, pz + 0.11, ARB_PAL.cedarDark, BUCKET.MATTE);
    }
  }
  for (let i = 0; i < 4; i++) {
    const bz = 3.0 + i * 1.55;
    addBox(b, 12.0, 17.2, deckHighY + 2.90, deckHighY + 3.06, bz - 0.07, bz + 0.07, ARB_PAL.cedarMid, BUCKET.MATTE);
  }

  // 4) Arboretum Monument Boulder, Botanical Trail Map Boards, Trail Signpost, Benches, and Lamps.
  addArboretumBoulder(b, { x: -8.6, z: 10.6, y: 0.16, ry: 0.28, scale: 1.08, seed: 6321 });
  addBotanicalMapBoard(b, { x: 4.8, z: 10.6, y: 0.16, ry: -0.26, scale: 1.00 });
  addBotanicalMapBoard(b, { x: -11.4, z: 5.4, y: 0.16, ry: 0.35, scale: 0.90 });
  addForestSignpost(b, { x: 6.2, z: 3.6, y: 0.16, ry: -0.22 });

  addGardenBench(b, { x: 14.6, z: 5.4, y: deckHighY + 0.06, ry: 0, length: 2.2, style: 'timber' });
  addGardenBench(b, { x: -8.8, z: 6.2, y: 0.16, ry: 0.1, length: 2.1, style: 'timber' });
  addGardenBench(b, { x: 4.2, z: 5.6, y: 0.16, ry: -0.2, length: 2.0, style: 'granite' });

  for (const [lx, lz, ly] of [
    [-5.6, 12.6, 0.16], [2.6, 12.6, 0.16],
    [-6.6, 4.4, 0.16], [11.0, 9.6, deckHighY + 0.06],
  ]) {
    addLeanGardenLamp(b, { x: lx, z: lz, y: ly, scale: 0.90 });
  }

  addFlowerBed(b, { x0: -16.8, x1: -12.4, z0: 8.6, z1: 12.4, y: 0.14, palette: 'azalea', seed: 6331 });
  addFlowerBed(b, { x0: 8.4, x1: 13.8, z0: 11.4, z1: 13.4, y: 0.14, palette: 'marigold', seed: 6332 });

  // 5) Dense Evergreen Pine, Zelkova, and Autumn Maple Arboretum Forest Clusters.
  addLeanKoreanPine(b, { x: -18.2, z: -11.4, y: 0.14, scale: 1.06, leanX: 0.45, leanZ: 0.25, seed: 6341 });
  addLeanMaple(b, { x: -18.0, z: -4.2, y: 0.14, scale: 0.96, seed: 6342, tone: 'crimson' });
  addLeanKoreanPine(b, { x: -17.8, z: 3.4, y: 0.14, scale: 0.98, leanX: 0.40, leanZ: -0.20, seed: 6343 });
  addLeanMaple(b, { x: -17.4, z: 11.6, y: 0.14, scale: 0.90, seed: 6344, tone: 'amber' });
  addLeanZelkova(b, { x: 8.2, z: -11.4, y: 0.14, scale: 1.04, seed: 6345 });
  addLeanKoreanPine(b, { x: 16.4, z: -10.8, y: 0.14, scale: 1.08, leanX: -0.45, leanZ: 0.28, seed: 6346 });
  addLeanMaple(b, { x: 18.0, z: -5.4, y: 0.14, scale: 0.94, seed: 6347, tone: 'crimson' });
  addLeanZelkova(b, { x: 17.6, z: 12.0, y: 0.14, scale: 0.90, seed: 6348 });
  addLeanKoreanPine(b, { x: -10.2, z: -12.6, y: 0.14, scale: 0.96, leanX: 0.30, leanZ: 0.18, seed: 6349 });
  addLeanMaple(b, { x: -1.4, z: -12.6, y: 0.14, scale: 0.92, seed: 6350, tone: 'amber' });

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Generators
// ============================================================================

const ARCHETYPES = {
  dome: {
    id: 'shared-kr-arboretum-dome',
    prefix: 'shared_kr_arboretum_dome',
    name: 'Korean Botanical Conservatory Glass Dome & Lotus Garden (한국 대형 유리돔 식물원 온실과 수련 연못정원)',
    origin: [127.2816, 36.4981],
    notes: 'Original reusable procedural GLB of a grand Korean botanical conservatory glass dome and lotus reflection garden, generated by scripts/gen-reusable-kr-arboretums.mjs and reused across major botanical dome conservatories in scripts/regional-landmarks/reusable/arboretums.json. Features a 6.0 m deep granite terrace skirt, iconic radial-ribbed elliptical steel-and-glass botanical dome crowned with a warm backlit cupola lantern, visible interior tropical palm and evergreen canopies, flanking glazed exhibition wings, front lotus reflection pond with curved timber boardwalk bridge, azalea and hydrangea flowerbeds, stone benches, garden lamps, and a perimeter pine, cherry, and zelkova grove (est, approxFacade, approxDims).',
    build: buildArboretumDome,
    makeBaseColl: baseH => [
      // Main elliptical conservatory dome hall core (front pond bridge & garden promenade remain walkable)
      [-11.8, 11.8, -12.2, 4.4, +baseH.toFixed(2)],
      // West & East glazed botanical conservatory wings
      [-17.4, -11.4, -7.4, -0.6, 6.25],
      [11.4, 17.4, -7.4, -0.6, 6.25],
    ],
  },
  korean: {
    id: 'shared-kr-arboretum-korean',
    prefix: 'shared_kr_arboretum_korean',
    name: 'Traditional Korean Arboretum Garden & Viewing Deck (한국 전통 수목원 정원과 목재 산책 데크)',
    origin: [127.3527, 37.7438],
    notes: 'Original reusable procedural GLB of a traditional Korean arboretum garden and waterside timber viewing deck, generated by scripts/gen-reusable-kr-arboretums.mjs and reused across traditional Korean arboretums in scripts/regional-landmarks/reusable/arboretums.json. Features a 6.0 m deep mountain-slope stone skirt, elevated hexagonal Korean viewing pavilion (jeongja) on a terraced granite bank overlooking a serene lotus garden pond with pine island and curved wooden footbridge, low granite and terracotta flower wall (kkotdam) with garden portal, wisteria-draped wooden pergola walkway, blooming azalea and hydrangea beds, glowing stone lanterns (seokdeung), and a mixed pine, maple, and zelkova grove (est, approxFacade, approxDims).',
    build: buildArboretumKorean,
    makeBaseColl: baseH => [
      // Elevated granite bank & traditional viewing pavilion core
      [-13.0, -0.6, -12.1, -2.5, +baseH.toFixed(2)],
      // Northern kkotdam garden wall segments (leaving garden portal and pergola interior walkable)
      [-20.2, 0.5, -14.1, -13.5, 1.9],
      [4.9, 20.2, -14.1, -13.5, 1.9],
    ],
  },
  forest: {
    id: 'shared-kr-arboretum-forest',
    prefix: 'shared_kr_arboretum_forest',
    name: 'Korean Forest Eco-Arboretum Visitor Center & Canopy Deck (한국 산림 생태수목원 방문자센터와 숲속 데크)',
    origin: [127.1670, 37.7544],
    notes: 'Original reusable procedural GLB of a Korean forest ecological arboretum visitor center and elevated canopy boardwalk deck, generated by scripts/gen-reusable-kr-arboretums.mjs and reused across major forest arboretums in scripts/regional-landmarks/reusable/arboretums.json. Features a 6.0 m deep hillside retaining skirt, eco-timber arboretum visitor hall with sweeping split wood-clad pitched roof, warm clerestory glow and glazed exhibition porch, elevated forest canopy boardwalk deck with lookout shelter and railings, engraved granite monument boulder, backlit botanical trail map boards, benches, trail lamps, and dense evergreen pine, zelkova, and autumn maple clusters (est, approxFacade, approxDims).',
    build: buildArboretumForest,
    makeBaseColl: baseH => [
      // Main eco-timber arboretum visitor hall core (porch steps, plaza & forest boardwalk remain walkable)
      [-15.4, 2.2, -10.6, 0.4, +baseH.toFixed(2)],
      // Granite monument boulder planter on front-left plaza
      [-10.3, -6.9, 9.5, 11.7, 2.2],
    ],
  },
};

// ============================================================================
// 16 Famous Nationwide Korean Arboretums & Botanical Gardens (outside Seoul 25-gu)
// ============================================================================

const ARBORETUM_SITES = [
  {
    id: 'arboretum-gwangneung',
    variant: 'forest',
    name: '국립수목원 광릉숲',
    enName: 'Korea National Arboretum Gwangneung Forest',
    gu: '경기 포천시',
    enGu: 'Pocheon, Gyeonggi',
    lat: 37.7544,
    lon: 127.1670,
    ry: 0.28,
    scale: 1.04,
  },
  {
    id: 'arboretum-sejong',
    variant: 'dome',
    name: '국립세종수목원 사계절온실',
    enName: 'Sejong National Arboretum Four Seasons Conservatory',
    gu: '세종특별자치시',
    enGu: 'Sejong Special Self-Governing City',
    lat: 36.4981,
    lon: 127.2816,
    ry: -0.18,
    scale: 1.06,
  },
  {
    id: 'arboretum-baekdudaegan',
    variant: 'forest',
    name: '국립백두대간수목원',
    enName: 'Baekdudaegan National Arboretum',
    gu: '경북 봉화군',
    enGu: 'Bonghwa, Gyeongbuk',
    lat: 36.9896,
    lon: 128.7950,
    ry: 0.72,
    scale: 1.05,
  },
  {
    id: 'arboretum-morning-calm',
    variant: 'korean',
    name: '가평 아침고요수목원',
    enName: 'The Garden of Morning Calm',
    gu: '경기 가평군',
    enGu: 'Gapyeong, Gyeonggi',
    lat: 37.7438,
    lon: 127.3527,
    ry: -0.42,
    scale: 1.04,
  },
  {
    id: 'arboretum-chollipo',
    variant: 'forest',
    name: '태안 천리포수목원',
    enName: 'Chollipo Arboretum',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.7988,
    lon: 126.1506,
    ry: -1.15,
    scale: 0.98,
  },
  {
    id: 'arboretum-daegu',
    variant: 'korean',
    name: '대구수목원',
    enName: 'Daegu Arboretum',
    gu: '대구 달서구',
    enGu: 'Dalseo-gu, Daegu',
    lat: 35.8006,
    lon: 128.5229,
    ry: 0.54,
    scale: 1.00,
  },
  {
    id: 'arboretum-hanbat',
    variant: 'dome',
    name: '대전 한밭수목원 열대식물원',
    enName: 'Hanbat Arboretum Tropical Conservatory',
    gu: '대전 서구',
    enGu: 'Seo-gu, Daejeon',
    lat: 36.3694,
    lon: 127.3881,
    ry: 0.08,
    scale: 1.00,
  },
  {
    id: 'arboretum-jeonju',
    variant: 'korean',
    name: '전주수목원',
    enName: 'Jeonju Arboretum',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8705,
    lon: 127.0554,
    ry: -0.68,
    scale: 1.00,
  },
  {
    id: 'arboretum-wando',
    variant: 'dome',
    name: '완도수목원 아열대온실',
    enName: 'Wando Arboretum Subtropical Conservatory',
    gu: '전남 완도군',
    enGu: 'Wando, Jeonnam',
    lat: 34.3612,
    lon: 126.6979,
    ry: 1.32,
    scale: 0.96,
  },
  {
    id: 'arboretum-geoje-jungle',
    variant: 'dome',
    name: '거제식물원 정글돔',
    enName: 'Geoje Botanical Garden Jungle Dome',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.8473,
    lon: 128.5835,
    ry: -0.94,
    scale: 1.02,
  },
  {
    id: 'arboretum-halla',
    variant: 'forest',
    name: '제주 한라수목원',
    enName: 'Halla Arboretum',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.4698,
    lon: 126.4932,
    ry: 2.08,
    scale: 1.00,
  },
  {
    id: 'arboretum-yeomiji',
    variant: 'dome',
    name: '제주 여미지식물원 온실',
    enName: 'Yeomiji Botanical Garden Conservatory',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.2535,
    lon: 126.4150,
    ry: 0.45,
    scale: 1.04,
  },
  {
    id: 'arboretum-jade-garden',
    variant: 'korean',
    name: '춘천 제이드가든 수목원',
    enName: 'Jade Garden Arboretum',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8321,
    lon: 127.5416,
    ry: 1.18,
    scale: 0.98,
  },
  {
    id: 'arboretum-gyeongnam',
    variant: 'korean',
    name: '경상남도수목원',
    enName: 'Gyeongsangnam-do Arboretum',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.1610,
    lon: 128.2921,
    ry: -1.45,
    scale: 1.02,
  },
  {
    id: 'arboretum-hwadam',
    variant: 'forest',
    name: '광주 화담숲 수목원',
    enName: 'Hwadam Botanic Garden',
    gu: '경기 광주시',
    enGu: 'Gwangju, Gyeonggi',
    lat: 37.3367,
    lon: 127.2917,
    ry: -0.32,
    scale: 1.04,
  },
  {
    id: 'arboretum-hantaek',
    variant: 'korean',
    name: '용인 한택식물원',
    enName: 'Hantaek Botanical Garden',
    gu: '경기 용인시',
    enGu: 'Yongin, Gyeonggi',
    lat: 37.0942,
    lon: 127.4054,
    ry: 2.64,
    scale: 0.98,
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
 * and already-accepted sibling sites. If within minClearM, nudge gently onto adjacent lawn.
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
  throw new Error(`${site.id}: unable to achieve >= ${minClearM} m clearance (nearest ${initial.nearestId} at ${initial.minD.toFixed(1)} m)`);
}

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(ARBORETUM_SITES.map(s => s.id));
  const ownNames = new Set(ARBORETUM_SITES.map(s => s.name));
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
  for (const s of ARBORETUM_SITES) {
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, 250);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 16 resolved sites in one batch call.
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
    const exclusionRadius = 24;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'arboretum',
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
        emissiveNight: 1.25,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 26, `수목원 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/arboretums.json');
  const catalogDoc = {
    catalog: 'reusable-kr-arboretums',
    batch: 'reusable-kr-arboretums',
    testFile: 'tests/reusable-kr-arboretums.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-arboretums] Generated 3 reusable Korean arboretum archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-arboretums] Wrote declarative catalog with ${landmarks.length} regional arboretums to scripts/regional-landmarks/reusable/arboretums.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
