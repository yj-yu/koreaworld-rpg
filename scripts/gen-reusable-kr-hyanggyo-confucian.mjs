// Generator for 3 reusable Korean Regional Hyanggyo Confucian School GLB
// archetypes plus a declarative 17-site nationwide placement catalog
// (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-hyanggyo-grand.glb
//   - public/models/heroes/shared-kr-hyanggyo-lecture.glb
//   - public/models/heroes/shared-kr-hyanggyo-sanctuary.glb
//   - contributions/assets/shared-kr-hyanggyo-{grand,lecture,sanctuary}.json
//   - scripts/regional-landmarks/reusable/hyanggyo-confucian.json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
  addPillar,
  addStrut,
  addPaljakRoof,
  addMatbaeRoof,
  addStonePodium,
  addDancheongBand,
  addHongsalmun,
  addTerrainPlinthSkirt,
  addGinkgoTree,
  addKoreanPine,
  addStoneWall,
  addStoneLantern,
  addMemorialStele,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_hyanggyo_confucian');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Palette and Hygiene-Safe Korean Confucian Architecture Helpers
// (Strict 2 Draw Calls: BUCKET.MATTE + BUCKET.GLOW, 0 textures, >= 0.015 m
// proud offsets on trims/windows/plaques, grounded tree canopy support)
// ============================================================================

const HY_PAL = Object.freeze({
  sandYard: '#cdc1ab',
  gravelYard: '#bdb4a4',
  graniteWalk: '#bab4a8',
  graniteCurb: '#9c968b',
  graniteLight: '#c4beb2',
  graniteMid: '#a49e92',
  graniteDark: '#7c776e',
  rubbleDark: '#69655e',
  plasterWarm: '#e3dcd0',
  plasterShade: '#d2cabd',
  woodCrimson: '#8c2f24',
  woodDeep: '#5b3926',
  woodDark: '#3f2a1d',
  maruLight: '#a67647',
  maruMid: '#8a5d36',
  celadon: '#386c58',
  ochre: '#c79948',
  giwaDark: '#2f353e',
  giwaMid: '#3c434e',
  plaqueFrame: '#221f1c',
  hanjiGlow: '#fce3a2',
  hanjiSoft: '#f5d890',
  plaqueGold: '#f7df99',
  treeSoil: '#5a5042',
});

/**
 * Clean granite front steps placed strictly outside a podium's gapseok cap
 * (no coplanar top face with yTop or side face with cheek stones).
 */
function addGraniteStairs(b, {
  cx = 0,
  zStart = 0,
  y0 = 0,
  yTop = 1.2,
  width = 2.6,
  steps = 4,
  run = 1.35,
  dirZ = 1,
  treadHex = HY_PAL.graniteLight,
  altHex = HY_PAL.graniteMid,
  cheekHex = HY_PAL.graniteCurb,
} = {}) {
  const hw = width * 0.5;
  const h = yTop - y0;
  // Steps start 0.02 m clear of podium cap and stop 0.04 m below yTop so
  // step 0 top is never coplanar with the podium cap.
  const zBase = zStart + dirZ * 0.02;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy = y0 + (h - 0.04) * (1 - f0);
    const za = zBase + dirZ * (f0 * run);
    const zb = zBase + dirZ * (f1 * run);
    const z0 = Math.min(za, zb);
    const z1 = Math.max(za, zb);
    addBox(b, cx - hw, cx + hw, y0, sy, z0, z1, i % 2 === 0 ? treadHex : altHex, BUCKET.MATTE);
  }
  // Flanking stone stair cheeks (somaetdol) offset 0.02 m clear of treads horizontally.
  const cheekW = 0.24;
  for (const sgn of [-1, 1]) {
    const xInner = cx + sgn * (hw + 0.02);
    const xOuter = cx + sgn * (hw + 0.02 + cheekW);
    const x0 = Math.min(xInner, xOuter);
    const x1 = Math.max(xInner, xOuter);
    const za = zBase;
    const zm = zBase + dirZ * (run * 0.52);
    const zb = zBase + dirZ * (run + 0.04);
    addBox(b, x0, x1, y0, yTop + 0.14, Math.min(za, zm), Math.max(za, zm), cheekHex, BUCKET.MATTE);
    const zm2 = zm + dirZ * 0.02;
    addBox(b, x0, x1, y0, y0 + h * 0.54, Math.min(zm2, zb), Math.max(zm2, zb), cheekHex, BUCKET.MATTE);
  }
}

/**
 * Traditional dark lacquered hanging plaque (hyeonpan) with golden title panel
 * offset >= 0.025 m proud of the backing frame.
 */
function addHyeonpanPlaque(b, { cx = 0, z = 0, y0 = 4.6, width = 1.65, height = 0.64, facing = 1 } = {}) {
  const hw = width * 0.5;
  const d = 0.14;
  const z0 = facing > 0 ? z : z - d;
  const z1 = facing > 0 ? z + d : z;
  addBox(b, cx - hw, cx + hw, y0, y0 + height, z0, z1, HY_PAL.plaqueFrame, BUCKET.MATTE);
  const faceZ = facing > 0 ? z1 + 0.025 : z0 - 0.025;
  if (facing > 0) {
    b.pushQuad(
      BUCKET.GLOW,
      [cx - hw + 0.12, y0 + 0.10, faceZ],
      [cx + hw - 0.12, y0 + 0.10, faceZ],
      [cx + hw - 0.12, y0 + height - 0.10, faceZ],
      [cx - hw + 0.12, y0 + height - 0.10, faceZ],
      HY_PAL.plaqueGold
    );
  } else {
    b.pushQuad(
      BUCKET.GLOW,
      [cx + hw - 0.12, y0 + 0.10, faceZ],
      [cx - hw + 0.12, y0 + 0.10, faceZ],
      [cx - hw + 0.12, y0 + height - 0.10, faceZ],
      [cx + hw - 0.12, y0 + height - 0.10, faceZ],
      HY_PAL.plaqueGold
    );
  }
}

/**
 * Warm hanji-paper lattice window/door bay with explicit outward CCW normal
 * and >= 0.015 m layered proud offsets (wooden frame -> glowing hanji -> mullion).
 */
function addHanjiWindowZ(b, { x0, x1, y0, y1, wallZ, facing = 1, glowHex = HY_PAL.hanjiGlow } = {}) {
  const fZ = wallZ + facing * 0.018;
  const gZ = wallZ + facing * 0.036;
  const mZ = wallZ + facing * 0.054;
  const gx0 = x0 + 0.10;
  const gx1 = x1 - 0.10;
  const gy0 = y0 + 0.10;
  const gy1 = y1 - 0.10;
  const mx = (x0 + x1) * 0.5;
  if (facing > 0) {
    b.pushQuad(BUCKET.MATTE, [x0, y0, fZ], [x1, y0, fZ], [x1, y1, fZ], [x0, y1, fZ], HY_PAL.woodDark);
    b.pushQuad(BUCKET.GLOW, [gx0, gy0, gZ], [gx1, gy0, gZ], [gx1, gy1, gZ], [gx0, gy1, gZ], glowHex);
    b.pushQuad(BUCKET.MATTE, [mx - 0.04, gy0, mZ], [mx + 0.04, gy0, mZ], [mx + 0.04, gy1, mZ], [mx - 0.04, gy1, mZ], HY_PAL.woodDeep);
  } else {
    b.pushQuad(BUCKET.MATTE, [x1, y0, fZ], [x0, y0, fZ], [x0, y1, fZ], [x1, y1, fZ], HY_PAL.woodDark);
    b.pushQuad(BUCKET.GLOW, [gx1, gy0, gZ], [gx0, gy0, gZ], [gx0, gy1, gZ], [gx1, gy1, gZ], glowHex);
    b.pushQuad(BUCKET.MATTE, [mx + 0.04, gy0, mZ], [mx - 0.04, gy0, mZ], [mx - 0.04, gy1, mZ], [mx + 0.04, gy1, mZ], HY_PAL.woodDeep);
  }
}

function addHanjiWindowX(b, { z0, z1, y0, y1, wallX, facing = 1, glowHex = HY_PAL.hanjiSoft } = {}) {
  const fX = wallX + facing * 0.018;
  const gX = wallX + facing * 0.036;
  const mX = wallX + facing * 0.054;
  const gz0 = z0 + 0.10;
  const gz1 = z1 - 0.10;
  const gy0 = y0 + 0.10;
  const gy1 = y1 - 0.10;
  const mz = (z0 + z1) * 0.5;
  if (facing > 0) {
    b.pushQuad(BUCKET.MATTE, [fX, y0, z1], [fX, y0, z0], [fX, y1, z0], [fX, y1, z1], HY_PAL.woodDark);
    b.pushQuad(BUCKET.GLOW, [gX, gy0, gz1], [gX, gy0, gz0], [gX, gy1, gz0], [gX, gy1, gz1], glowHex);
    b.pushQuad(BUCKET.MATTE, [mX, gy0, mz + 0.04], [mX, gy0, mz - 0.04], [mX, gy1, mz - 0.04], [mX, gy1, mz + 0.04], HY_PAL.woodDeep);
  } else {
    b.pushQuad(BUCKET.MATTE, [fX, y0, z0], [fX, y0, z1], [fX, y1, z1], [fX, y1, z0], HY_PAL.woodDark);
    b.pushQuad(BUCKET.GLOW, [gX, gy0, gz0], [gX, gy0, gz1], [gX, gy1, gz1], [gX, gy1, gz0], glowHex);
    b.pushQuad(BUCKET.MATTE, [mX, gy0, mz - 0.04], [mX, gy0, mz + 0.04], [mX, gy1, mz + 0.04], [mX, gy1, mz - 0.04], HY_PAL.woodDeep);
  }
}

/**
 * Lean pitched Korean giwa gable roof for secondary wing structures
 * (gate side wings, dormitories, stele pavilion) with crisp ridge bar,
 * fascia strips, and outward-wound gable triangles.
 */
function addLeanGableRoof(b, {
  cx = 0, cz = 0, ridgeHalf = 2.8, slopeHalf = 1.8, eaveH = 3.3, ridgeH = 4.8,
  axis = 'x', gableHex = HY_PAL.plasterWarm,
} = {}) {
  const toW = (lr, ls, y) => (axis === 'x' ? [cx + lr, y, cz + ls] : [cx - ls, y, cz + lr]);
  const r = ridgeHalf;
  const s = slopeHalf;
  // Two sloped giwa planes
  b.pushQuad(BUCKET.MATTE, toW(-r, s, eaveH), toW(r, s, eaveH), toW(r, 0, ridgeH), toW(-r, 0, ridgeH), HY_PAL.giwaDark);
  b.pushQuad(BUCKET.MATTE, toW(r, -s, eaveH), toW(-r, -s, eaveH), toW(-r, 0, ridgeH), toW(r, 0, ridgeH), HY_PAL.giwaMid);
  // Crisp eave fascia trims
  b.pushQuad(BUCKET.MATTE, toW(-r, s, eaveH - 0.20), toW(r, s, eaveH - 0.20), toW(r, s, eaveH), toW(-r, s, eaveH), PALETTE.fascia);
  b.pushQuad(BUCKET.MATTE, toW(r, -s, eaveH - 0.20), toW(-r, -s, eaveH - 0.20), toW(-r, -s, eaveH), toW(r, -s, eaveH), PALETTE.fascia);
  // Outward-wound plaster gable triangles
  b.pushTri(BUCKET.MATTE, toW(r, s, eaveH), toW(r, -s, eaveH), toW(r, 0, ridgeH), gableHex);
  b.pushTri(BUCKET.MATTE, toW(-r, -s, eaveH), toW(-r, s, eaveH), toW(-r, 0, ridgeH), gableHex);
  // Crisp giwa ridge cap beam
  const rThick = 0.14;
  if (axis === 'x') {
    addBox(b, cx - r - 0.08, cx + r + 0.08, ridgeH - 0.04, ridgeH + 0.22, cz - rThick, cz + rThick, PALETTE.giwaRidge, BUCKET.MATTE);
  } else {
    addBox(b, cx - rThick, cx + rThick, ridgeH - 0.04, ridgeH + 0.22, cz - r - 0.08, cz + r + 0.08, PALETTE.giwaRidge, BUCKET.MATTE);
  }
}

/**
 * Grounded autumn ginkgo tree using heritage-park-kit addGinkgoTree plus a low
 * square stone protection curb and internal leader/branch struts so the trunk
 * deeply penetrates (>= 0.50 m) every single canopy lobe (zero floating canopies).
 */
function addGroundedGinkgo(b, { x = 0, z = 0, y = 0, scale = 0.92, seed = 101 } = {}) {
  const s = scale;
  const hw = 0.96 * s;
  addBox(b, x - hw, x + hw, y, y + 0.28, z - hw, z + hw, HY_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.MATTE,
    [x - hw + 0.16, y + 0.30, z + hw - 0.16],
    [x + hw - 0.16, y + 0.30, z + hw - 0.16],
    [x + hw - 0.16, y + 0.30, z - hw + 0.16],
    [x - hw + 0.16, y + 0.30, z - hw + 0.16],
    HY_PAL.treeSoil
  );
  const by = y + 0.26;
  addGinkgoTree(b, { x, z, y: by, scale: s, autumn: true, seed, detail: 'low' });
  // Internal trunk leader penetrating deeply into the apex crown lobe (yOff 7.4)
  addStrut(b, [x, by + 6.2 * s, z], [x, by + 7.65 * s, z], 0.08 * s, '#635a50', BUCKET.MATTE);
}

/**
 * Grounded Korean red pine using heritage-park-kit addKoreanPine plus stone
 * tree curb and deep crown leader strut (>= 0.50 m canopy overlap).
 */
function addGroundedPine(b, { x = 0, z = 0, y = 0, scale = 0.95, leanX = 0.30, leanZ = 0.16, seed = 201 } = {}) {
  const s = scale;
  const hw = 0.92 * s;
  addBox(b, x - hw, x + hw, y, y + 0.26, z - hw, z + hw, HY_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.MATTE,
    [x - hw + 0.15, y + 0.28, z + hw - 0.15],
    [x + hw - 0.15, y + 0.28, z + hw - 0.15],
    [x + hw - 0.15, y + 0.28, z - hw + 0.15],
    [x - hw + 0.15, y + 0.28, z - hw + 0.15],
    HY_PAL.treeSoil
  );
  const by = y + 0.24;
  addKoreanPine(b, { x, z, y: by, scale: s, leanX, leanZ, seed, detail: 'low' });
  // Deeply penetrating crown leader connecting p3 to apex & shoulder needle pads
  const h = 5.4 * s;
  const p3 = [x + leanX * 0.62 * s, by + h * 0.86, z + leanZ * 0.60 * s];
  const pApex = [x + leanX * 0.72 * s, by + h + 0.32 * s, z + leanZ * 0.68 * s];
  const pShoulder = [p3[0] - leanX * 0.35 * s, p3[1] + 0.48 * s, p3[2] - leanZ * 0.35 * s];
  addStrut(b, p3, pApex, 0.065 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  addStrut(b, p3, pShoulder, 0.06 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: Grand Regional Hyanggyo Compound
// (44.0 x 34.0 x 10.6 m, minY = -6.0 m, Hongsalmun + Oesammun + Dongjae/Seojae
// + Twin Ginkgos + Elevated 5-bay Daeseongjeon Shrine)
// ============================================================================
function buildHyanggyoGrand() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9401,
  });

  // 1) Deep Stepped Granite Compound Retaining Skirt (44.0 x 34.0 m, minY = -6.0 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -16.4, z1: 16.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: HY_PAL.graniteLight,
    sideHex: HY_PAL.graniteDark,
    copingHex: HY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Gravel forecourt & inner courtyard inlay (offset +0.025 m above deck)
  b.pushQuad(BUCKET.MATTE, [-20.0, 0.025, 15.6], [20.0, 0.025, 15.6], [20.0, 0.025, -15.0], [-20.0, 0.025, -15.0], HY_PAL.sandYard);
  // Central axial stone spirit path (chamdo, offset +0.05 m) from Hongsalmun to Daeseongjeon
  b.pushQuad(BUCKET.MATTE, [-1.55, 0.05, 15.4], [1.55, 0.05, 15.4], [1.55, 0.05, -3.2], [-1.55, 0.05, -3.2], HY_PAL.graniteWalk);
  // Cross stone paths to Dongjae & Seojae dormitories
  b.pushQuad(BUCKET.MATTE, [-10.8, 0.045, 3.0], [-1.6, 0.045, 3.0], [-1.6, 0.045, 1.4], [-10.8, 0.045, 1.4], HY_PAL.graniteWalk);
  b.pushQuad(BUCKET.MATTE, [1.6, 0.045, 3.0], [10.8, 0.045, 3.0], [10.8, 0.045, 1.4], [1.6, 0.045, 1.4], HY_PAL.graniteWalk);

  // 2) Front Crimson Hongsalmun Spirit Gate (z = 14.0, height ~6.7 m)
  addHongsalmun(b, { cx: 0, cz: 14.0, y: 0.05, ry: 0, scale: 1.0, width: 4.8, height: 6.1, spikes: 5 });

  // 3) 3-Bay Raised Oesammun Outer Gate (z = 9.6, central passage x: -2.6..+2.6 OPEN!)
  const gZ = 9.6;
  for (const sx of [-1, 1]) {
    const xIn = sx * 2.85;
    const xOut = sx * 8.15;
    const x0 = Math.min(xIn, xOut);
    const x1 = Math.max(xIn, xOut);
    const doorMid = (x0 + x1) * 0.5;
    addBox(b, x0, x1, 0.02, 0.45, gZ - 1.25, gZ + 1.25, HY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x0 + 0.16, x1 - 0.16, 0.45, 3.15, gZ - 0.92, gZ + 0.92, HY_PAL.plasterWarm, BUCKET.MATTE);
    // Red paneled wooden gate leaves facing south & north (offset >= 0.02 m)
    addBox(b, doorMid - 1.05, doorMid + 1.05, 0.55, 2.75, gZ + 0.94, gZ + 1.02, HY_PAL.woodCrimson, BUCKET.MATTE);
    addBox(b, doorMid - 1.05, doorMid + 1.05, 0.55, 2.75, gZ - 1.02, gZ - 0.94, HY_PAL.woodCrimson, BUCKET.MATTE);
    addBox(b, x0 + 0.05, x1 - 0.05, 3.16, 3.44, gZ - 1.08, gZ + 1.08, HY_PAL.celadon, BUCKET.MATTE);
    addLeanGableRoof(b, { cx: doorMid, cz: gZ, ridgeHalf: 2.85, slopeHalf: 1.85, eaveH: 3.38, ridgeH: 4.86, axis: 'x' });
  }
  // Raised central Soseul-Sammun bay (open walk-through x: -2.6..+2.6, y: 0..3.6)
  for (const sx of [-1, 1]) {
    const px = sx * 2.68;
    for (const pz of [gZ - 1.05, gZ + 1.05]) {
      addPillar(b, px - 0.17, px + 0.17, 0.02, 4.35, pz - 0.17, pz + 0.17, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  addBox(b, -2.90, 2.90, 3.72, 4.10, gZ - 1.12, gZ + 1.12, HY_PAL.woodCrimson, BUCKET.MATTE);
  addBox(b, -2.95, 2.95, 4.10, 4.40, gZ - 1.16, gZ + 1.16, HY_PAL.celadon, BUCKET.MATTE);
  addHyeonpanPlaque(b, { cx: 0, z: gZ + 1.18, y0: 3.74, width: 1.55, height: 0.56, facing: 1 });
  addMatbaeRoof(b, {
    cx: 0, cz: gZ,
    ridgeHalf: 3.25, slopeHalf: 2.10,
    eaveH: 4.35, ridgeH: 6.02, topH: 6.40,
    axis: 'x', rSegs: 2, sSegs: 1, addGlow: true, addJapsang: false,
  });

  // 4) Middle Courtyard Dormitories: Seojae (West) and Dongjae (East)
  for (const sx of [-1, 1]) {
    const dx = sx * 13.5;
    const dz = 2.2;
    const faceDir = -sx;
    addBox(b, dx - 2.55, dx + 2.55, 0.02, 0.62, dz - 4.45, dz + 4.45, HY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, dx - 2.25, dx + 2.25, 0.62, 0.86, dz - 4.20, dz + 4.20, HY_PAL.maruMid, BUCKET.MATTE);
    const bodyX0 = sx < 0 ? dx - 2.15 : dx - 1.35;
    const bodyX1 = sx < 0 ? dx + 1.35 : dx + 2.15;
    addBox(b, bodyX0, bodyX1, 0.86, 3.18, dz - 3.95, dz + 3.95, HY_PAL.plasterWarm, BUCKET.MATTE);
    for (const pz of [dz - 3.90, dz - 1.30, dz + 1.30, dz + 3.90]) {
      const porchX = sx < 0 ? dx + 2.08 : dx - 2.08;
      addPillar(b, porchX - 0.13, porchX + 0.13, 0.86, 3.34, pz - 0.13, pz + 0.13, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
    const wallX = sx < 0 ? bodyX1 : bodyX0;
    for (const wz of [dz - 2.60, dz, dz + 2.60]) {
      addHanjiWindowX(b, {
        z0: wz - 0.85, z1: wz + 0.85, y0: 1.06, y1: 2.66,
        wallX, facing: faceDir, glowHex: HY_PAL.hanjiSoft,
      });
    }
    addBox(b, dx - 2.30, dx + 2.30, 3.19, 3.42, dz - 4.15, dz + 4.15, HY_PAL.woodDeep, BUCKET.MATTE);
    addLeanGableRoof(b, { cx: dx, cz: dz, ridgeHalf: 4.85, slopeHalf: 3.10, eaveH: 3.36, ridgeH: 5.14, axis: 'z' });
  }

  // 5) Rear Elevated Stylobate & Grand 5-Bay Daeseongjeon Shrine (z = -9.0, apex = 10.60 m)
  const dZ = -9.0;
  const podH = 1.35;
  addStonePodium(b, {
    cx: 0, cz: dZ, halfX: 10.5, halfZ: 4.2, y0: 0.0, height: podH,
    skirtDepth: 0, baseHex: HY_PAL.graniteDark, bodyHex: HY_PAL.graniteMid, capHex: HY_PAL.graniteLight,
    stairs: [],
  });
  addGraniteStairs(b, { cx: -4.2, zStart: dZ + 4.34, y0: 0.02, yTop: podH, width: 2.2, steps: 4, run: 1.40, dirZ: 1 });
  addGraniteStairs(b, { cx: 4.2, zStart: dZ + 4.34, y0: 0.02, yTop: podH, width: 2.2, steps: 4, run: 1.40, dirZ: 1 });

  const maruTop = podH + 0.36;
  const colTop = 5.18;
  addBox(b, -9.8, 9.8, podH, maruTop, dZ - 3.6, dZ + 3.6, HY_PAL.maruLight, BUCKET.MATTE);
  addBox(b, -9.15, 9.15, maruTop, colTop, dZ - 3.15, dZ + 2.65, HY_PAL.plasterWarm, BUCKET.MATTE);

  // 6 front & 6 rear crimson timber columns rising cleanly from wooden veranda deck
  for (let i = 0; i < 6; i++) {
    const cx = -9.4 + (i / 5) * 18.8;
    for (const pz of [dZ + 3.35, dZ - 3.35]) {
      addPillar(b, cx - 0.18, cx + 0.18, maruTop, colTop, pz - 0.18, pz + 0.18, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  for (const sx of [-9.4, 9.4]) {
    addPillar(b, sx - 0.17, sx + 0.17, maruTop, colTop, dZ - 0.17, dZ + 0.17, HY_PAL.woodCrimson, BUCKET.MATTE);
  }

  // 5 bays of warm glowing hanji shrine lattice doors along front (+Z) and 3 along rear (-Z)
  for (let i = 0; i < 5; i++) {
    const bx0 = -8.6 + i * 3.55;
    const bx1 = bx0 + 3.0;
    addHanjiWindowZ(b, {
      x0: bx0 + 0.25, x1: bx1 - 0.25, y0: maruTop + 0.28, y1: colTop - 0.42,
      wallZ: dZ + 2.65, facing: 1, glowHex: i === 2 ? HY_PAL.hanjiGlow : HY_PAL.hanjiSoft,
    });
  }
  for (const bx of [-5.2, 0.0, 5.2]) {
    addHanjiWindowZ(b, {
      x0: bx - 1.25, x1: bx + 1.25, y0: maruTop + 1.15, y1: colTop - 0.65,
      wallZ: dZ - 3.15, facing: -1, glowHex: HY_PAL.hanjiSoft,
    });
  }

  // Multi-tier Dancheong bracket frieze + proud Daeseongjeon plaque
  addDancheongBand(b, {
    cx: 0, cz: dZ, halfX: 9.4, halfZ: 3.35, y0: colTop, height: 0.88,
    dapoCountX: 5, dapoCountZ: 2, plaque: null,
  });
  addHyeonpanPlaque(b, { cx: 0, z: dZ + 3.62, y0: colTop - 0.24, width: 1.90, height: 0.72, facing: 1 });

  // Grand Hip-and-Gable Giwa Roof (Paljak-jibung) peaking cleanly at 10.60 m
  addPaljakRoof(b, {
    cx: 0, cz: dZ,
    eaveX: 11.4, eaveZ: 5.3, ridgeX: 7.4,
    eaveH: 5.98, ridgeH: 9.88, topH: 10.60,
    eaveLift: 0.54, ridgeLift: 0.24, xSegs: 3, zSegs: 2,
    addGlow: true, glowHex: HY_PAL.hanjiSoft,
  });

  // 6) Twin Grounded Golden Autumn Ginkgo Trees & Courtyard Stone Lanterns
  addGroundedGinkgo(b, { x: -7.0, z: 3.6, y: 0.025, scale: 0.94, seed: 9411 });
  addGroundedGinkgo(b, { x: 7.0, z: 3.6, y: 0.025, scale: 0.92, seed: 9429 });
  addStoneLantern(b, { x: -3.2, z: -1.8, y: 0.025, scale: 0.84, glow: true, style: 'park' });
  addStoneLantern(b, { x: 3.2, z: -1.8, y: 0.025, scale: 0.84, glow: true, style: 'park' });

  // 7) Perimeter Tiled Damjang Enclosure Walls (clean corner separation, 0 coplanarity)
  addStoneWall(b, { x0: -20.2, z0: -15.4, x1: 20.2, z1: -15.4, y: 0.02, height: 2.05, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -20.2, z0: -15.0, x1: -20.2, z1: 9.2, y: 0.02, height: 2.05, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 20.2, z0: -15.0, x1: 20.2, z1: 9.2, y: 0.02, height: 2.05, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -19.8, z0: 9.6, x1: -8.35, z1: 9.6, y: 0.02, height: 2.05, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 8.35, z0: 9.6, x1: 19.8, z1: 9.6, y: 0.02, height: 2.05, thick: 0.48, style: 'hanok' });

  return b;
}

// ============================================================================
// Archetype 2: Mid-Size Hyanggyo Myeongnyundang Lecture Hall & Ginkgo Courtyard
// (38.0 x 28.0 x 9.2 m, minY = -6.0 m, Punghwaru Gate + Myeongnyundang +
// Twin Ginkgo Trees + Bigak Stele Pavilion)
// ============================================================================
function buildHyanggyoLecture() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9501,
  });

  // 1) Terraced Granite-and-Sand Courtyard Skirt (38.0 x 28.0 m, minY = -6.0 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: HY_PAL.graniteLight,
    sideHex: HY_PAL.graniteDark,
    copingHex: HY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Warm sand courtyard & axial stone walkway
  b.pushQuad(BUCKET.MATTE, [-17.2, 0.025, 12.6], [17.2, 0.025, 12.6], [17.2, 0.025, -12.2], [-17.2, 0.025, -12.2], HY_PAL.sandYard);
  b.pushQuad(BUCKET.MATTE, [-1.45, 0.05, 12.4], [1.45, 0.05, 12.4], [1.45, 0.05, -0.5], [-1.45, 0.05, -0.5], HY_PAL.graniteWalk);
  b.pushQuad(BUCKET.MATTE, [1.50, 0.045, 3.8], [11.2, 0.045, 3.8], [11.2, 0.045, 2.2], [1.50, 0.045, 2.2], HY_PAL.graniteWalk);

  // 2) Centerpiece Myeongnyundang Lecture Hall (z = -5.0, apex = 9.20 m)
  const mZ = -5.0;
  const podH = 1.12;
  addStonePodium(b, {
    cx: 0, cz: mZ, halfX: 9.5, halfZ: 3.8, y0: 0.0, height: podH,
    skirtDepth: 0, baseHex: HY_PAL.graniteDark, bodyHex: HY_PAL.graniteMid, capHex: HY_PAL.graniteLight,
    stairs: [],
  });
  addGraniteStairs(b, { cx: 0, zStart: mZ + 3.94, y0: 0.02, yTop: podH, width: 3.0, steps: 4, run: 1.25, dirZ: 1 });

  const maruTop = podH + 0.38;
  const colTop = 4.48;
  addBox(b, -9.1, 9.1, podH, maruTop, mZ - 3.35, mZ + 3.35, HY_PAL.maruLight, BUCKET.MATTE);
  // Central open hall rear wall only (front colonnade opens onto wooden daecheongmaru)
  addBox(b, -4.15, 4.15, maruTop, colTop, mZ - 3.05, mZ - 2.35, HY_PAL.plasterWarm, BUCKET.MATTE);
  for (const bx of [-2.4, 0.0, 2.4]) {
    addHanjiWindowZ(b, {
      x0: bx - 0.95, x1: bx + 0.95, y0: maruTop + 0.24, y1: colTop - 0.45,
      wallZ: mZ - 2.35, facing: 1, glowHex: HY_PAL.hanjiGlow,
    });
  }
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -8.75 : 4.15;
    const x1 = sx < 0 ? -4.15 : 8.75;
    addBox(b, x0, x1, maruTop, colTop, mZ - 3.05, mZ + 2.35, HY_PAL.plasterWarm, BUCKET.MATTE);
    const wx = (x0 + x1) * 0.5;
    addHanjiWindowZ(b, {
      x0: wx - 1.45, x1: wx + 1.45, y0: maruTop + 0.48, y1: colTop - 0.58,
      wallZ: mZ + 2.35, facing: 1, glowHex: HY_PAL.hanjiSoft,
    });
    addHanjiWindowZ(b, {
      x0: wx - 1.25, x1: wx + 1.25, y0: maruTop + 0.92, y1: colTop - 0.65,
      wallZ: mZ - 3.05, facing: -1, glowHex: HY_PAL.hanjiSoft,
    });
  }

  // Open front & rear crimson timber colonnade (6 columns)
  for (let i = 0; i < 6; i++) {
    const cx = -8.8 + (i / 5) * 17.6;
    for (const pz of [mZ + 3.12, mZ - 3.12]) {
      addPillar(b, cx - 0.16, cx + 0.16, maruTop, colTop, pz - 0.16, pz + 0.16, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  addBox(b, -8.6, -4.3, maruTop + 0.55, maruTop + 0.72, mZ + 3.05, mZ + 3.22, HY_PAL.woodDeep, BUCKET.MATTE);
  addBox(b, 4.3, 8.6, maruTop + 0.55, maruTop + 0.72, mZ + 3.05, mZ + 3.22, HY_PAL.woodDeep, BUCKET.MATTE);

  // Subtle Dancheong frieze + proud Myeongnyundang plaque
  addDancheongBand(b, {
    cx: 0, cz: mZ, halfX: 8.85, halfZ: 3.15, y0: colTop, height: 0.74,
    dapoCountX: 5, dapoCountZ: 2, plaque: null,
  });
  addHyeonpanPlaque(b, { cx: 0, z: mZ + 3.42, y0: colTop - 0.22, width: 1.85, height: 0.68, facing: 1 });

  // Wide sweeping Paljak-jibung giwa roof peaking at 9.20 m
  addPaljakRoof(b, {
    cx: 0, cz: mZ,
    eaveX: 10.6, eaveZ: 4.8, ridgeX: 6.8,
    eaveH: 5.12, ridgeH: 8.52, topH: 9.20,
    eaveLift: 0.48, ridgeLift: 0.22, xSegs: 3, zSegs: 2,
    addGlow: true, glowHex: HY_PAL.hanjiSoft,
  });

  // 3) 3-Bay Two-Level Entrance Pavilion Gate (Punghwaru, z = 10.6, center bay OPEN!)
  const pZ = 10.6;
  for (const px of [-6.8, -2.25, 2.25, 6.8]) {
    for (const pz of [pZ - 1.35, pZ + 1.35]) {
      addPillar(b, px - 0.16, px + 0.16, 0.02, 4.78, pz - 0.16, pz + 0.16, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -6.6 : 2.45;
    const wx1 = sx < 0 ? -2.45 : 6.6;
    addBox(b, wx0, wx1, 0.02, 2.95, pZ - 0.95, pZ + 0.95, HY_PAL.plasterWarm, BUCKET.MATTE);
  }
  addBox(b, -7.2, 7.2, 2.95, 3.25, pZ - 1.60, pZ + 1.60, HY_PAL.maruMid, BUCKET.MATTE);
  addBox(b, -7.25, 7.25, 3.82, 4.02, pZ + 1.46, pZ + 1.64, HY_PAL.woodCrimson, BUCKET.MATTE);
  addBox(b, -7.25, 7.25, 3.82, 4.02, pZ - 1.64, pZ - 1.46, HY_PAL.woodCrimson, BUCKET.MATTE);
  addBox(b, -7.1, 7.1, 4.52, 4.82, pZ - 1.42, pZ + 1.42, HY_PAL.celadon, BUCKET.MATTE);
  addHyeonpanPlaque(b, { cx: 0, z: pZ + 1.46, y0: 4.18, width: 1.55, height: 0.56, facing: 1 });
  addPaljakRoof(b, {
    cx: 0, cz: pZ,
    eaveX: 8.1, eaveZ: 2.55, ridgeX: 5.2,
    eaveH: 4.76, ridgeH: 6.24, topH: 6.60,
    eaveLift: 0.36, ridgeLift: 0.16, xSegs: 2, zSegs: 2,
    addGlow: true, glowHex: HY_PAL.hanjiSoft,
  });

  // 4) Pair of Mature Grounded Golden Ginkgo Trees Framing Courtyard
  addGroundedGinkgo(b, { x: -11.4, z: 3.4, y: 0.025, scale: 0.92, seed: 9511 });
  addGroundedGinkgo(b, { x: 7.4, z: 3.8, y: 0.025, scale: 0.88, seed: 9529 });

  // 5) Granite Stele Pavilion (Bigak) on East Side (x = 13.2, z = 3.0)
  // Reuses addMemorialStele inside a lean 4-pillar timber pavilion with giwa gable roof
  const bX = 13.2;
  const bZ = 3.0;
  addBox(b, bX - 1.95, bX + 1.95, 0.02, 0.42, bZ - 1.95, bZ + 1.95, HY_PAL.graniteMid, BUCKET.MATTE);
  addMemorialStele(b, { x: bX, z: bZ, y: 0.42, ry: -Math.PI / 2, scale: 0.92, withPavilion: false, glow: false });
  for (const sx of [-1.52, 1.52]) {
    for (const sz of [-1.52, 1.52]) {
      addPillar(b, bX + sx - 0.12, bX + sx + 0.12, 0.42, 3.15, bZ + sz - 0.12, bZ + sz + 0.12, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  addBox(b, bX - 1.68, bX + 1.68, 2.90, 3.16, bZ - 1.68, bZ + 1.68, HY_PAL.celadon, BUCKET.MATTE);
  addLeanGableRoof(b, { cx: bX, cz: bZ, ridgeHalf: 2.25, slopeHalf: 2.25, eaveH: 3.12, ridgeH: 4.58, axis: 'z' });

  // 6) Warm Courtyard Stone Lanterns
  addStoneLantern(b, { x: -3.2, z: 4.2, y: 0.025, scale: 0.84, glow: true, style: 'park' });
  addStoneLantern(b, { x: 3.2, z: 4.2, y: 0.025, scale: 0.84, glow: true, style: 'park' });

  // 7) Low Tiled Perimeter Walls (traditional hanok tiled walls, clean corner gaps, 0 coplanarity)
  addStoneWall(b, { x0: -17.3, z0: -12.4, x1: 17.3, z1: -12.4, y: 0.02, height: 1.85, thick: 0.44, style: 'hanok' });
  addStoneWall(b, { x0: -17.3, z0: -12.0, x1: -17.3, z1: 10.2, y: 0.02, height: 1.85, thick: 0.44, style: 'hanok' });
  addStoneWall(b, { x0: 17.3, z0: -12.0, x1: 17.3, z1: 10.2, y: 0.02, height: 1.85, thick: 0.44, style: 'hanok' });
  addStoneWall(b, { x0: -16.9, z0: 10.6, x1: -7.5, z1: 10.6, y: 0.02, height: 1.85, thick: 0.44, style: 'hanok' });
  addStoneWall(b, { x0: 7.5, z0: 10.6, x1: 16.9, z1: 10.6, y: 0.02, height: 1.85, thick: 0.44, style: 'hanok' });

  return b;
}

// ============================================================================
// Archetype 3: Town-Wall / Hillside Hyanggyo Sanctuary & Doldam Enclosure
// (34.0 x 26.0 x 8.6 m, minY = -6.0 m, Forecourt Pine & Ginkgo + Naesammun
// Spirit Gate + Elevated 3-Bay Gable Daeseongjeon + Doldam Walls)
// ============================================================================
function buildHyanggyoSanctuary() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.76, metal: 0.04 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9601,
  });

  // 1) Stepped Rubble-Stone Hillside Retaining Skirt (34.0 x 26.0 m, minY = -6.0 m)
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -12.4, z1: 12.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: HY_PAL.graniteMid,
    sideHex: HY_PAL.rubbleDark,
    copingHex: HY_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Front gravel forecourt (z: 2.0..11.8) + stone approach path
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.025, 11.8], [15.2, 0.025, 11.8], [15.2, 0.025, 1.8], [-15.2, 0.025, 1.8], HY_PAL.gravelYard);
  b.pushQuad(BUCKET.MATTE, [-1.5, 0.05, 11.8], [1.5, 0.05, 11.8], [1.5, 0.05, 4.4], [-1.5, 0.05, 4.4], HY_PAL.graniteWalk);

  // Upper Sanctuary Stone Terrace (z: -11.6..1.8, y = 0.55 m) + front granite steps
  const terrY = 0.55;
  addBox(b, -14.8, 14.8, 0.02, terrY, -11.6, 1.8, HY_PAL.graniteDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-14.2, terrY + 0.025, 1.4], [14.2, terrY + 0.025, 1.4], [14.2, terrY + 0.025, -11.1], [-14.2, terrY + 0.025, -11.1], HY_PAL.sandYard);
  b.pushQuad(BUCKET.MATTE, [-1.45, terrY + 0.045, 1.4], [1.45, terrY + 0.045, 1.4], [1.45, terrY + 0.045, -2.0], [-1.45, terrY + 0.045, -2.0], HY_PAL.graniteWalk);
  addGraniteStairs(b, { cx: 0, zStart: 1.80, y0: 0.02, yTop: terrY, width: 3.1, steps: 3, run: 1.10, dirZ: 1 });

  // 2) Inner 3-Door Spirit Gate (Naesammun, z = 1.65, center bay x: -1.75..+1.75 OPEN!)
  const nZ = 1.65;
  for (const sx of [-1, 1]) {
    const xIn = sx * 1.90;
    const xOut = sx * 6.25;
    const x0 = Math.min(xIn, xOut);
    const x1 = Math.max(xIn, xOut);
    const midX = (x0 + x1) * 0.5;
    addBox(b, x0, x1, terrY, terrY + 0.30, nZ - 0.95, nZ + 0.95, HY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x0 + 0.14, x1 - 0.14, terrY + 0.30, terrY + 2.48, nZ - 0.68, nZ + 0.68, HY_PAL.plasterWarm, BUCKET.MATTE);
    addBox(b, midX - 0.85, midX + 0.85, terrY + 0.36, terrY + 2.22, nZ + 0.70, nZ + 0.76, HY_PAL.woodCrimson, BUCKET.MATTE);
    addBox(b, midX - 0.85, midX + 0.85, terrY + 0.36, terrY + 2.22, nZ - 0.76, nZ - 0.70, HY_PAL.woodCrimson, BUCKET.MATTE);
    addBox(b, x0 + 0.06, x1 - 0.06, terrY + 2.48, terrY + 2.74, nZ - 0.82, nZ + 0.82, HY_PAL.celadon, BUCKET.MATTE);
    addLeanGableRoof(b, { cx: midX, cz: nZ, ridgeHalf: 2.35, slopeHalf: 1.45, eaveH: terrY + 2.68, ridgeH: terrY + 3.76, axis: 'x' });
  }
  for (const sx of [-1, 1]) {
    const px = sx * 1.82;
    for (const pz of [nZ - 0.82, nZ + 0.82]) {
      addPillar(b, px - 0.15, px + 0.15, terrY, terrY + 3.28, pz - 0.15, pz + 0.15, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  addBox(b, -2.02, 2.02, terrY + 2.75, terrY + 3.06, nZ - 0.88, nZ + 0.88, HY_PAL.woodCrimson, BUCKET.MATTE);
  addBox(b, -2.06, 2.06, terrY + 3.06, terrY + 3.30, nZ - 0.92, nZ + 0.92, HY_PAL.celadon, BUCKET.MATTE);
  addMatbaeRoof(b, {
    cx: 0, cz: nZ,
    ridgeHalf: 2.30, slopeHalf: 1.65,
    eaveH: terrY + 3.24, ridgeH: terrY + 4.42, topH: terrY + 4.68,
    axis: 'x', rSegs: 2, sSegs: 1, addGlow: true, addJapsang: false,
  });

  // 3) Elevated 3-Bay Daeseongjeon Shrine Hall (z = -6.5, gable giwa roof to 8.60 m)
  const sZ = -6.5;
  const podH = 1.05;
  const podTop = terrY + podH;
  addStonePodium(b, {
    cx: 0, cz: sZ, halfX: 7.5, halfZ: 3.4, y0: terrY, height: podH,
    skirtDepth: 0, baseHex: HY_PAL.graniteDark, bodyHex: HY_PAL.graniteMid, capHex: HY_PAL.graniteLight,
    stairs: [],
  });
  addGraniteStairs(b, { cx: 0, zStart: sZ + 3.54, y0: terrY + 0.02, yTop: podTop, width: 2.6, steps: 4, run: 1.15, dirZ: 1 });

  const maruTop = podTop + 0.30;
  const colTop = 4.62;
  addBox(b, -7.0, 7.0, podTop, maruTop, sZ - 2.95, sZ + 2.95, HY_PAL.maruLight, BUCKET.MATTE);
  addBox(b, -6.55, 6.55, maruTop, colTop, sZ - 2.60, sZ + 2.20, HY_PAL.plasterWarm, BUCKET.MATTE);

  for (let i = 0; i < 4; i++) {
    const cx = -6.7 + (i / 3) * 13.4;
    for (const pz of [sZ + 2.78, sZ - 2.78]) {
      addPillar(b, cx - 0.16, cx + 0.16, maruTop, colTop, pz - 0.16, pz + 0.16, HY_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  for (const sx of [-6.7, 6.7]) {
    addPillar(b, sx - 0.15, sx + 0.15, maruTop, colTop, sZ - 0.15, sZ + 0.15, HY_PAL.woodCrimson, BUCKET.MATTE);
  }

  // 3 bays of warm glowing hanji sanctuary doors on front (+Z) + rear center window (-Z)
  for (let i = 0; i < 3; i++) {
    const bx = -4.2 + i * 4.2;
    addHanjiWindowZ(b, {
      x0: bx - 1.35, x1: bx + 1.35, y0: maruTop + 0.24, y1: colTop - 0.42,
      wallZ: sZ + 2.20, facing: 1, glowHex: i === 1 ? HY_PAL.hanjiGlow : HY_PAL.hanjiSoft,
    });
  }
  addHanjiWindowZ(b, {
    x0: -1.45, x1: 1.45, y0: maruTop + 0.95, y1: colTop - 0.58,
    wallZ: sZ - 2.60, facing: -1, glowHex: HY_PAL.hanjiSoft,
  });

  // Dancheong frieze + proud Daeseongjeon plaque
  addDancheongBand(b, {
    cx: 0, cz: sZ, halfX: 6.72, halfZ: 2.80, y0: colTop, height: 0.68,
    dapoCountX: 5, dapoCountZ: 2, plaque: null,
  });
  addHyeonpanPlaque(b, { cx: 0, z: sZ + 3.06, y0: colTop - 0.20, width: 1.65, height: 0.62, facing: 1 });

  // Crisp Gable Giwa Roof (Matbae-jibung) with prominent wooden pungpan windboards peaking at 8.60 m
  addMatbaeRoof(b, {
    cx: 0, cz: sZ,
    ridgeHalf: 8.15, slopeHalf: 4.35,
    eaveH: 5.20, ridgeH: 7.98, topH: 8.60,
    axis: 'x', ridgeLift: 0.20, eaveLift: 0.26, rSegs: 3, sSegs: 2,
    addGlow: true, glowHex: HY_PAL.hanjiSoft, addJapsang: true,
  });

  // 4) Traditional Stone-and-Earth Doldam Enclosure Walls with Giwa Coping
  addStoneWall(b, { x0: -14.4, z0: -11.3, x1: 14.4, z1: -11.3, y: terrY, height: 1.95, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: -14.4, z0: -10.9, x1: -14.4, z1: 1.35, y: terrY, height: 1.95, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: 14.4, z0: -10.9, x1: 14.4, z1: 1.35, y: terrY, height: 1.95, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: -14.0, z0: 1.65, x1: -6.45, z1: 1.65, y: terrY, height: 1.95, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: 6.45, z0: 1.65, x1: 14.0, z1: 1.65, y: terrY, height: 1.95, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: -14.4, z0: 2.15, x1: -14.4, z1: 10.2, y: 0.02, height: 1.35, thick: 0.52, style: 'basalt' });
  addStoneWall(b, { x0: 14.4, z0: 2.15, x1: 14.4, z1: 10.2, y: 0.02, height: 1.35, thick: 0.52, style: 'basalt' });

  // 5) Front Gravel Forecourt: Grounded Korean Red Pine, Autumn Ginkgo, Stele & Twin Lanterns
  addGroundedPine(b, { x: -8.6, z: 7.2, y: 0.025, scale: 0.94, leanX: 0.34, leanZ: 0.16, seed: 9611 });
  addGroundedGinkgo(b, { x: 8.6, z: 7.0, y: 0.025, scale: 0.86, seed: 9629 });
  addStoneLantern(b, { x: -3.2, z: 7.6, y: 0.025, scale: 0.82, glow: true, style: 'park' });
  addStoneLantern(b, { x: 3.2, z: 7.6, y: 0.025, scale: 0.82, glow: true, style: 'park' });
  addMemorialStele(b, { x: -4.4, z: 10.2, y: 0.025, ry: 0, scale: 0.54, withPavilion: false, glow: false });

  return b;
}

// ============================================================================
// Archetype Metadata & Manifest Definitions
// ============================================================================

const ARCHETYPES = {
  grand: {
    id: 'shared-kr-hyanggyo-grand',
    prefix: 'kr_hyanggyo_grand',
    name: 'Korean Regional Grand Hyanggyo Confucian School Archetype (한국 대형 지방 향교 대성전 외삼문 홍살문 아키타입)',
    origin: [127.1607, 35.8108],
    exR: 24,
    tcR: 26,
    near: 1400,
    pre: 280,
    ev: 560,
    emissiveNight: 1.15,
    treePrefix: '지방향교',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing grand Korean regional hyanggyo Confucian school compounds featuring a stepped granite retaining plinth, crimson Hongsalmun spirit gate, raised 3-bay Oesammun outer gate with open central passage, flanking Dongjae and Seojae dormitories, twin golden autumn ginkgo trees, elevated 5-bay Daeseongjeon shrine with paljak giwa roof and warm hanji windows, and tiled perimeter damjang walls (est, approxFacade, approxDims).',
    build: buildHyanggyoGrand,
    makeBaseColl: (h) => [
      [-11.5, 11.5, -13.5, -4.5, +h.toFixed(2)],
      [-16.5, -10.5, -2.5, 7.0, 5.40],
      [10.5, 16.5, -2.5, 7.0, 5.40],
      [-8.5, -2.8, 8.2, 11.0, 6.40],
      [2.8, 8.5, 8.2, 11.0, 6.40],
    ],
  },
  lecture: {
    id: 'shared-kr-hyanggyo-lecture',
    prefix: 'kr_hyanggyo_lecture',
    name: 'Korean Regional Hyanggyo Myeongnyundang Lecture Hall Archetype (한국 중형 향교 명륜당 은행나무 마당 아키타입)',
    origin: [128.5944, 35.8622],
    exR: 21,
    tcR: 23,
    near: 1350,
    pre: 270,
    ev: 540,
    emissiveNight: 1.15,
    treePrefix: '향교명륜당',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing mid-size Korean regional hyanggyo compounds centered on a raised Myeongnyundang Confucian lecture hall with open wooden daecheongmaru colonnade, sweeping paljak giwa roof, warm hanji windows, 3-bay two-level Punghwaru entrance pavilion gate with open center bay, mature golden autumn ginkgo trees, granite bigak stele pavilion, courtyard lanterns, and low tiled perimeter damjang walls (est, approxFacade, approxDims).',
    build: buildHyanggyoLecture,
    makeBaseColl: (h) => [
      [-10.5, 10.5, -9.5, -0.5, +h.toFixed(2)],
      [-7.5, -2.2, 9.0, 12.2, 6.60],
      [2.2, 7.5, 9.0, 12.2, 6.60],
      [11.0, 15.5, 1.0, 5.0, 4.80],
    ],
  },
  sanctuary: {
    id: 'shared-kr-hyanggyo-sanctuary',
    prefix: 'kr_hyanggyo_sanctuary',
    name: 'Korean Regional Hyanggyo Sanctuary and Doldam Archetype (한국 읍성 산간 향교 사당 돌담 아키타입)',
    origin: [126.51563, 33.50805],
    exR: 19,
    tcR: 21,
    near: 1300,
    pre: 260,
    ev: 520,
    emissiveNight: 1.15,
    treePrefix: '향교사당',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing compact hillside and town-wall Korean regional hyanggyo sanctuaries featuring a stepped rubble-stone retaining skirt, elevated 3-bay Daeseongjeon shrine hall with crisp gable matbae giwa roof and windboards, inner 3-door Naesammun spirit gate, stone-and-earth doldam walls with giwa coping, gravel forecourt with grounded Korean red pine and autumn ginkgo tree, granite stairs, hamabi stele, and courtyard lanterns (est, approxFacade, approxDims).',
    build: buildHyanggyoSanctuary,
    makeBaseColl: (h) => [
      [-8.5, 8.5, -10.5, -2.5, +h.toFixed(2)],
      [-6.5, -1.8, 0.5, 2.8, 5.20],
      [1.8, 6.5, 0.5, 2.8, 5.20],
      [-15.5, -13.5, -10.0, 10.0, 2.60],
      [13.5, 15.5, -10.0, 10.0, 2.60],
    ],
  },
};

// ============================================================================
// 17 Verified Korean Regional Hyanggyo Confucian Schools
// (5 grand, 6 lecture, 6 sanctuary; outside Seoul 25-gu; >= 250 m clearance;
// avoids existing incheon-bupyeonghyanggyo-daeseongjeon and
// seogwipo-daejeonghyanggyo-daeseongjeon)
// ============================================================================

const HYANGGYO_SITES = [
  // Jeonju Hyanggyo has its own model: scripts/gen-hyanggyo-jeonju.mjs
  {
    id: 'hyanggyo-gyeongju',
    variant: 'grand',
    name: '경주향교',
    enName: 'Gyeongju Hyanggyo Confucian School',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.82725,
    lon: 129.2126,
    ry: 0.05,
    scale: 1.05,
  },
  {
    id: 'hyanggyo-gangneung',
    variant: 'grand',
    name: '강릉향교',
    enName: 'Gangneung Hyanggyo Confucian School',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7634,
    lon: 128.8861,
    ry: 0.30,
    scale: 1.04,
  },
  {
    id: 'hyanggyo-suwon',
    variant: 'grand',
    name: '수원향교',
    enName: 'Suwon Hyanggyo Confucian School',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.27142,
    lon: 127.0127,
    ry: 0.10,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-naju',
    variant: 'grand',
    name: '나주향교',
    enName: 'Naju Hyanggyo Confucian School',
    gu: '전남 나주시',
    enGu: 'Naju, Jeonnam',
    lat: 35.0326,
    lon: 126.71325,
    ry: 0.20,
    scale: 1.05,
  },
  {
    id: 'hyanggyo-daegu',
    variant: 'lecture',
    name: '대구향교',
    enName: 'Daegu Hyanggyo Confucian School',
    gu: '대구 중구',
    enGu: 'Jung-gu, Daegu',
    lat: 35.8622,
    lon: 128.5944,
    ry: 0.0,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-busan-dongnae',
    variant: 'lecture',
    name: '부산 동래향교',
    enName: 'Busan Dongnae Hyanggyo Confucian School',
    gu: '부산 동래구',
    enGu: 'Dongnae-gu, Busan',
    lat: 35.2116,
    lon: 129.0806,
    ry: 0.35,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-gwangju',
    variant: 'lecture',
    name: '광주향교',
    enName: 'Gwangju Hyanggyo Confucian School',
    gu: '광주 남구',
    enGu: 'Nam-gu, Gwangju',
    lat: 35.14647,
    lon: 126.90413,
    ry: 0.12,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-jeju',
    variant: 'sanctuary',
    name: '제주향교',
    enName: 'Jeju Hyanggyo Confucian School',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.50805,
    lon: 126.51563,
    ry: 0.08,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-andong',
    variant: 'sanctuary',
    name: '안동향교',
    enName: 'Andong Hyanggyo Confucian School',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5715,
    lon: 128.7429,
    ry: 0.22,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-wonju',
    variant: 'lecture',
    name: '원주향교',
    enName: 'Wonju Hyanggyo Confucian School',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.3388,
    lon: 127.9432,
    ry: 0.18,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-cheongju',
    variant: 'lecture',
    name: '청주향교',
    enName: 'Cheongju Hyanggyo Confucian School',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.64262,
    lon: 127.4963,
    ry: 0.45,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-gongju',
    variant: 'sanctuary',
    name: '공주향교',
    enName: 'Gongju Hyanggyo Confucian School',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.45318,
    lon: 127.1201,
    ry: 0.28,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-jinju',
    variant: 'grand',
    name: '진주향교',
    enName: 'Jinju Hyanggyo Confucian School',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.1951,
    lon: 128.0897,
    ry: 0.05,
    scale: 1.02,
  },
  {
    id: 'hyanggyo-miryang',
    variant: 'sanctuary',
    name: '밀양향교',
    enName: 'Miryang Hyanggyo Confucian School',
    gu: '경남 밀양시',
    enGu: 'Miryang, Gyeongnam',
    lat: 35.505,
    lon: 128.7539,
    ry: 0.10,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-namwon',
    variant: 'sanctuary',
    name: '남원향교',
    enName: 'Namwon Hyanggyo Confucian School',
    gu: '전북 남원시',
    enGu: 'Namwon, Jeonbuk',
    lat: 35.421,
    lon: 127.3863,
    ry: 0.16,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-chuncheon',
    variant: 'lecture',
    name: '춘천향교',
    enName: 'Chuncheon Hyanggyo Confucian School',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.87972,
    lon: 127.73998,
    ry: 0.25,
    scale: 1.00,
  },
  {
    id: 'hyanggyo-chungju',
    variant: 'sanctuary',
    name: '충주향교',
    enName: 'Chungju Hyanggyo Confucian School',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 36.9682,
    lon: 127.9445,
    ry: 0.12,
    scale: 1.00,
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

function resolveClearedCoord(site, externalHeroes, acceptedSites, distM, minClearM = MIN_CLEARANCE_M) {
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
  if (initial.minD >= minClearM && !isInsideSeoul25Gu(site.lat, site.lon)) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      if (isInsideSeoul25Gu(cLat, cLon)) continue;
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
  const manifestJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/chunks/manifest.json'), 'utf8'));
  const bakedChunks = manifestJson.chunks || {};
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(HYANGGYO_SITES.map(s => s.id));
  const ownNames = new Set(HYANGGYO_SITES.map(s => s.name));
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
  for (const s of HYANGGYO_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 17 resolved sites in batches of 6.
  fs.mkdirSync(DEM_CACHE, { recursive: true });
  const ptsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemBatched(ptsXZ, DEM_CACHE);

  // 4) Validate IDs, Korean/English names, baked chunks, gu consistency, and emit declarative catalog.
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
    const [sx, sz] = ptsXZ[i];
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

    const demY = demYs[i];
    if (!Number.isFinite(demY)) throw new Error(`Invalid DEM elevation for ${s.id}: ${demY}`);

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
      category: 'hyanggyo-confucian',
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
        yOff: -1.5,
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
      ry: s.ry,
      demY: +demY.toFixed(2),
      h: scaledH,
      exR: exclusionRadius,
      nearestM: Math.round(s.nearestDist),
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/hyanggyo-confucian.json');
  const catalogDoc = {
    catalog: 'reusable-kr-hyanggyo-confucian',
    batch: 'reusable-kr-hyanggyo-confucian',
    testFile: 'tests/reusable-kr-hyanggyo-confucian.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-hyanggyo-confucian] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-hyanggyo-confucian] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/hyanggyo-confucian.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
