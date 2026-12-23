// Generator for 3 reusable Korean Suspension Bridge, Coastal Glass Skywalk,
// and Mountain Cloud Bridge GLB archetypes plus a declarative 18-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-suspension-bridge.glb
//   - public/models/heroes/shared-kr-coastal-skywalk.glb
//   - public/models/heroes/shared-kr-mountain-cloudbridge.glb
//   - contributions/assets/shared-kr-{suspension-bridge,coastal-skywalk,mountain-cloudbridge}.json
//   - scripts/regional-landmarks/reusable/skywalks-bridges.json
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_skywalks_bridges');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Skywalk, Suspension Bridge & Mountain Ridge Palette (Strict 2 Draws)
// ============================================================================

const SKY_PAL = Object.freeze({
  // Structural steel, white pylons & crisp bridge cables
  whiteBright: '#f1f4f7',
  whitePanel: '#e1e7ed',
  silverLight: '#cbd4dc',
  steelLight: '#8e9ba8',
  steelMid: '#52606e',
  steelDark: '#2a333d',
  cableSteel: '#687785',
  // Bridge pylon crimson / coral / marine navy accents
  pylonRed: '#bf3430',
  pylonRedDark: '#922320',
  navyDeep: '#183654',
  navyMid: '#24527d',
  signGreen: '#295b48',
  // Stone abutments, granite plazas & volcanic/mountain cliffs
  concreteLight: '#cfd4d9',
  concreteMid: '#adb4bc',
  concreteDark: '#828a92',
  graniteLight: '#cac4bc',
  graniteMid: '#a59f95',
  graniteDark: '#7b766e',
  basaltMid: '#4c535c',
  basaltDark: '#353b42',
  basaltDeep: '#24292e',
  // Cedar timber decks, mountain portals & shelters
  cedarLight: '#bf8b52',
  cedarMid: '#986536',
  cedarDark: '#6c4422',
  timberFrame: '#4c321d',
  roofSlate: '#34414e',
  roofZinc: '#465463',
  mossDark: '#3e5734',
  // Coastal glass skywalk panels & lake/sea water (in BUCKET.MATTE -> 2 draws!)
  glassCyan: '#9fd8e8',
  glassCyanLight: '#bce6f2',
  glassSky: '#5d92ad',
  glassMid: '#3d6d87',
  waterDeep: '#15475c',
  waterMid: '#22647c',
  waterShallow: '#368499',
  waterFoam: '#d0e3e8',
  // Warm trailhead, deck & pylon night glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowSoft: '#f8e7b8',
  glowAmber: '#f7c868',
  glowBeacon: '#ffcb66',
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
 * Watertight closed pitched gable roof slab (ridge running along X).
 * Returns exact topY(z) and soffY(z) so every supporting post/wall connects
 * cleanly inside the roof cavity with 0.00 mm air gap and zero protrusion.
 */
function addClosedGableRoofX(b, {
  x0, x1, z0, z1, eaveY, peakY, thickness = 0.14,
  slopeHexA = SKY_PAL.roofSlate,
  slopeHexB = SKY_PAL.roofZinc,
  soffitHex = SKY_PAL.cedarDark,
  fasciaHex = SKY_PAL.timberFrame,
  gable = null, // { wx0, wx1, wz0, wz1, wallTopY, hex }
}) {
  const ridgeZ = (z0 + z1) * 0.5;
  const halfZ = Math.max(1e-4, (z1 - z0) * 0.5);
  const t = thickness;
  const topY = z => peakY - (peakY - eaveY) * (Math.abs(z - ridgeZ) / halfZ);
  const soffY = z => topY(z) - t;

  // Exterior top slopes (+Y/+Z south, +Y/-Z north)
  b.pushQuad(BUCKET.MATTE, [x0, eaveY, z1], [x1, eaveY, z1], [x1, peakY, ridgeZ], [x0, peakY, ridgeZ], slopeHexA);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY, z0], [x0, eaveY, z0], [x0, peakY, ridgeZ], [x1, peakY, ridgeZ], slopeHexB);
  // Underside soffits (-Y/-Z south, -Y/+Z north)
  b.pushQuad(BUCKET.MATTE, [x0, peakY - t, ridgeZ], [x1, peakY - t, ridgeZ], [x1, eaveY - t, z1], [x0, eaveY - t, z1], soffitHex);
  b.pushQuad(BUCKET.MATTE, [x1, peakY - t, ridgeZ], [x0, peakY - t, ridgeZ], [x0, eaveY - t, z0], [x1, eaveY - t, z0], soffitHex);
  // Closed front (+Z) and rear (-Z) eave fascias
  b.pushQuad(BUCKET.MATTE, [x0, eaveY - t, z1], [x1, eaveY - t, z1], [x1, eaveY, z1], [x0, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY - t, z0], [x0, eaveY - t, z0], [x0, eaveY, z0], [x1, eaveY, z0], fasciaHex);
  // Closed west (-X) and east (+X) bargeboards
  b.pushQuad(BUCKET.MATTE, [x0, peakY - t, ridgeZ], [x0, eaveY - t, z1], [x0, eaveY, z1], [x0, peakY, ridgeZ], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x0, eaveY - t, z0], [x0, peakY - t, ridgeZ], [x0, peakY, ridgeZ], [x0, eaveY, z0], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY - t, z1], [x1, peakY - t, ridgeZ], [x1, peakY, ridgeZ], [x1, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, peakY - t, ridgeZ], [x1, eaveY - t, z0], [x1, eaveY, z0], [x1, peakY, ridgeZ], fasciaHex);

  if (gable) {
    const tipY = peakY - t * 0.45;
    b.pushTri(BUCKET.MATTE, [gable.wx0, gable.wallTopY, gable.wz0], [gable.wx0, gable.wallTopY, gable.wz1], [gable.wx0, tipY, ridgeZ], gable.hex);
    b.pushTri(BUCKET.MATTE, [gable.wx1, gable.wallTopY, gable.wz1], [gable.wx1, gable.wallTopY, gable.wz0], [gable.wx1, tipY, ridgeZ], gable.hex);
  }
  return { ridgeZ, topY, soffY };
}

/**
 * Grounded resting bench with backrest plank solidly embedded into posts (zero gap).
 */
function addTrailBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.24, 0.24, SKY_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.30, 0.30, SKY_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.22, 0.22, SKY_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.82, -0.30, -0.22, SKY_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, SKY_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // Backrest plank embeds 2.5 cm into vertical posts (-0.245..-0.165) -> zero detachment
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.78, -0.245, -0.165, SKY_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded stone/steel trailhead lantern bollard (glow chamber enclosed solidly).
 */
function addTrailLanternBollard(b, { x = 0, z = 0, y = 0, height = 1.10, bodyHex = SKY_PAL.basaltDark } = {}) {
  const h = height;
  addBox(b, x - 0.16, x + 0.16, y, y + 0.12, z - 0.16, z + 0.16, SKY_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.10, x + 0.10, y + 0.12, y + h - 0.27, z - 0.10, z + 0.10, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.088, x + 0.088, y + h - 0.27, y + h - 0.06, z - 0.088, z + 0.088, SKY_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.14, x + 0.14, y + h - 0.06, y + h, z - 0.14, z + 0.14, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Unbranded interpretive trail / bridge map board.
 * Display panel embeds solidly into backing board and stays trimmed strictly inside
 * flanking posts (>= 5 cm clear); downward glow diffuser is flush against canopy underside.
 */
function addInterpretiveBoard(b, { x = 0, z = 0, y = 0, ry = 0, accentHex = SKY_PAL.signGreen } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.28, 1.28, y, y + 0.24, -0.34, 0.34, SKY_PAL.graniteDark, BUCKET.MATTE);
  for (const sx of [-0.96, 0.96]) {
    addLocalBox(b, xf, sx - 0.08, sx + 0.08, y + 0.24, y + 2.38, -0.09, 0.09, SKY_PAL.timberFrame, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -1.08, 1.08, y + 1.04, y + 2.22, -0.065, 0.065, SKY_PAL.steelDark, BUCKET.MATTE);
  // Display face embeds 10 mm into backing board (0.055..0.095 -> 30 mm proud, 0.00 mm gap, inside posts)
  addLocalBox(b, xf, -0.82, 0.82, y + 1.15, y + 2.11, 0.055, 0.095, accentHex, BUCKET.MATTE, { bottom: true });
  // Protective canopy cap with flush downward diffuser housing
  addLocalBox(b, xf, -1.26, 1.26, y + 2.38, y + 2.58, -0.32, 0.38, SKY_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -0.80, 0.80, y + 2.32, y + 2.39, 0.10, 0.26, SKY_PAL.glowSoft, BUCKET.GLOW, { top: false, bottom: true });
}

/**
 * Grounded coastal / mountain viewing binocular pedestal.
 */
function addViewingBinocular(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 0.12, r0: 0.24, r1: 0.20, sides: 6, hex: SKY_PAL.steelDark });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.10, y1: y + 1.33, r0: 0.07, r1: 0.055, sides: 6, hex: SKY_PAL.steelLight, capTop: false });
  addLocalBox(b, xf, -0.18, 0.18, y + 1.32, y + 1.50, -0.18, 0.20, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  // Twin optical barrels pointing toward +Z overlook
  addLocalBox(b, xf, -0.15, -0.04, y + 1.35, y + 1.47, 0.18, 0.38, SKY_PAL.steelLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, 0.04, 0.15, y + 1.35, y + 1.47, 0.18, 0.38, SKY_PAL.steelLight, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded Korean mountain/coastal pine.
 * Trunk segments and branch struts penetrate solidly into their parent tubes
 * and deep into every canopy blob center (0.00 mm gap, zero floating lobes).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.94,
  leanX = 0.44, leanZ = 0.22, seed = 1,
  planterStyle = 'rock',
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (planterStyle === 'basalt') {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 0.48, r0: 1.48 * Math.min(1, s + 0.1), r1: 1.40 * Math.min(1, s + 0.1), sides: 6, hex: SKY_PAL.basaltMid, altHex: SKY_PAL.basaltDark });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.46, y1: y + 0.58, r0: 1.20 * Math.min(1, s + 0.1), r1: 1.12 * Math.min(1, s + 0.1), sides: 6, hex: SKY_PAL.mossDark });
    by = y + 0.52;
  } else if (planterStyle === 'granite') {
    const hw = 1.30 * Math.min(1, s + 0.1);
    addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, SKY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.42, y + 0.54, z - hw + 0.16, z + hw - 0.16, SKY_PAL.mossDark, BUCKET.MATTE);
    by = y + 0.48;
  } else {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.12, y1: y + 0.24 * s, r0: 0.76 * s, r1: 0.44 * s, sides: 6, hex: SKY_PAL.graniteDark });
    by = y + 0.16 * s;
  }

  const p0 = [x, by - 0.14 * s, z];
  const p1 = [x + leanX * 0.22 * s, by + 1.78 * s, z + leanZ * 0.20 * s];
  const p2 = [x + leanX * 0.94 * s, by + 3.45 * s, z + leanZ * 0.88 * s];
  const pCrown = [x + leanX * 0.70 * s, by + 4.30 * s, z + leanZ * 0.66 * s];
  addStrut(b, p0, p1, 0.20 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1, p2, 0.15 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2, pCrown, 0.11 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  // Organic bark collars at trunk bends guarantee solid 3D surface contact with >= 25 mm face clearance
  addBox(b, p1[0] - 0.23 * s, p1[0] + 0.23 * s, p1[1] - 0.14 * s, p1[1] + 0.14 * s, p1[2] - 0.23 * s, p1[2] + 0.23 * s, PALETTE.pineBarkBase, BUCKET.MATTE, { bottom: true });
  addBox(b, p2[0] - 0.18 * s, p2[0] + 0.18 * s, p2[1] - 0.12 * s, p2[1] + 0.12 * s, p2[2] - 0.18 * s, p2[2] + 0.18 * s, PALETTE.pineBarkTop, BUCKET.MATTE, { bottom: true });

  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.10 * s,
    z: pCrown[2],
    rx: 1.90 * s,
    ry: 0.66 * s,
    rz: 1.74 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.14,
    sub: 0,
    flattenBottom: 0.56,
    seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const branches = [
    { from: p1, dx: 1.30, dy: 1.20, dz: 0.56, rx: 1.46, ry: 0.52, rz: 1.34 },
    { from: p2, dx: -1.16, dy: 0.40, dz: -0.52, rx: 1.36, ry: 0.48, rz: 1.28 },
  ];
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    const bStart = [br.from[0] - rx * 0.14, br.from[1] - br.dy * 0.14 * s, br.from[2] - rz * 0.14];
    addStrut(b, bStart, tip, 0.10 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0],
      y: tip[1] + 0.08 * s,
      z: tip[2],
      rx: br.rx * s,
      ry: br.ry * s,
      rz: br.rz * s,
      shadeHex: PALETTE.pineShade,
      midHex: PALETTE.pineMid,
      sunHex: PALETTE.pineSun,
      jit: 0.14,
      sub: 0,
      flattenBottom: 0.56,
      seed: seed + 41 + i * 29,
    });
  }
}

// ============================================================================
// Archetype 1: Lake / Valley Suspension Bridge Portal Towers & Entry Deck
// (44.0 x 24.0 x 16.00 m, deep lakeside basalt skirt minY = -6.50 m, 2 draws)
// ============================================================================
function buildSuspensionBridge() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.18 },
    emissive: [0.96, 0.80, 0.44],
    seed: 10101,
  });

  // 1) Deep Lakeside Basalt-and-Concrete Skirt (44.0 x 24.0 m, minY = -6.50 m)
  // topSurface: false so recessed lake channel below the suspension span is 100% unoccluded.
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -11.4, z1: 11.4,
    topY: -0.50,
    skirtDepth: 6.00,
    topHex: SKY_PAL.concreteLight,
    sideHex: SKY_PAL.basaltMid,
    copingHex: SKY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded lake water channel flowing beneath the central suspension span (3 flush bands at y = -0.48)
  b.pushQuad(BUCKET.MATTE, [-10.20, -0.48, 11.16], [-5.40, -0.48, 11.16], [-5.40, -0.48, -11.16], [-10.20, -0.48, -11.16], SKY_PAL.waterDeep);
  b.pushQuad(BUCKET.MATTE, [-5.40, -0.48, 11.16], [5.40, -0.48, 11.16], [5.40, -0.48, -11.16], [-5.40, -0.48, -11.16], SKY_PAL.waterShallow);
  b.pushQuad(BUCKET.MATTE, [5.40, -0.48, 11.16], [10.20, -0.48, 11.16], [10.20, -0.48, -11.16], [5.40, -0.48, -11.16], SKY_PAL.waterDeep);
  // Perimeter stone retaining curbs along north & south channel edges (flush with coping rim +/-11.52, closing y = -0.30 m)
  addBox(b, -10.20, 10.20, -0.50, 0.02, -11.52, -11.16, SKY_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -10.20, 10.20, -0.50, 0.02, 11.16, 11.52, SKY_PAL.graniteDark, BUCKET.MATTE);

  // West & East lakeside stepped abutment terraces (flush with coping rim +/-21.52, +/-11.52)
  for (const sx of [-1, 1]) {
    const xA = sx < 0 ? -21.52 : 10.20;
    const xB = sx < 0 ? -10.20 : 21.52;
    addBox(b, xA, xB, -0.50, 0.42, -11.52, 11.52, SKY_PAL.concreteMid, BUCKET.MATTE);
    addBox(b, sx < 0 ? -21.30 : 10.35, sx < 0 ? -10.35 : 21.30, 0.42, 0.56, -11.30, 11.30, SKY_PAL.graniteLight, BUCKET.MATTE);
    // Dressed stone seawall edge coping facing central lake channel (trimmed around bridge landing!)
    const cX0 = sx < 0 ? -10.65 : 10.20;
    const cX1 = sx < 0 ? -10.20 : 10.65;
    addBox(b, cX0, cX1, 0.56, 0.72, -11.35, -3.50, SKY_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, cX0, cX1, 0.56, 0.72, 3.50, 11.35, SKY_PAL.graniteDark, BUCKET.MATTE);

    // Granite approach stairs ascending cleanly from terrace (y = 0.56) to bridge deck entry (y = 1.60)
    for (let s = 0; s < 3; s++) {
      const sy = 0.56 + (s + 1) * 0.346;
      const sxOuter = sx < 0 ? -18.90 + s * 0.60 : 18.90 - (s + 1) * 0.60;
      const sxInner = sxOuter + 0.60;
      addBox(b, sxOuter, sxInner, 0.56, sy, -3.20, 3.20, s % 2 === 0 ? SKY_PAL.graniteLight : SKY_PAL.graniteMid, BUCKET.MATTE);
    }
    // Elevated concrete bridge landing deck abutting suspension span cleanly at x = ±13.60 (zero overlap!)
    const lX0 = sx < 0 ? -17.10 : 13.60;
    const lX1 = sx < 0 ? -13.60 : 17.10;
    addBox(b, lX0, lX1, 0.56, 1.60, -3.45, 3.45, SKY_PAL.concreteLight, BUCKET.MATTE);
    addBox(b, lX0 + 0.10, lX1 - 0.10, 1.58, 1.63, -3.00, 3.00, SKY_PAL.cedarMid, BUCKET.MATTE);
  }

  // Lakeside granite boulders seated in shallow water along channel banks
  for (const [bx, bz, br, bh] of [
    [-9.1, -9.2, 0.95, 0.85], [8.9, 9.4, 0.96, 0.88],
  ]) {
    addPolyFrustum(b, { cx: bx, cz: bz, y0: -0.50, y1: -0.50 + bh, r0: br, r1: br * 0.55, sides: 6, hex: SKY_PAL.basaltDark, altHex: SKY_PAL.graniteDark });
  }

  // 2) Twin Sculpted Steel-Cable Suspension Pylons at x = -13.6 and x = +13.6 (peak = 16.00 m exact)
  const pylonX = 13.6;
  const cableZ = 3.55;
  const saddleY = 14.95;
  for (const sx of [-1, 1]) {
    const px = sx * pylonX;
    // Heavy chamfered concrete pylon pier bases on north and south flanks (z = ±4.55)
    for (const sz of [-1, 1]) {
      const bz = sz * 4.55;
      addTaperedBox(
        b,
        px - 1.55, px + 1.55, bz - 1.45, bz + 1.45,
        px - 1.25, px + 1.25, bz - 1.15, bz + 1.15,
        0.56, 2.30,
        SKY_PAL.concreteDark, true, BUCKET.MATTE
      );
      // Tapered white steel pylon leg leaning inward from z = ±4.55 at base to z = ±3.55 at cable saddle
      const legZ0a = sz > 0 ? 3.70 : -5.40;
      const legZ0b = sz > 0 ? 5.40 : -3.70;
      const legZ1a = sz > 0 ? 2.95 : -4.15;
      const legZ1b = sz > 0 ? 4.15 : -2.95;
      addTaperedBox(
        b,
        px - 1.00, px + 1.00, legZ0a, legZ0b,
        px - 0.68, px + 0.68, legZ1a, legZ1b,
        2.30, 14.80,
        SKY_PAL.whiteBright, true, BUCKET.MATTE
      );
      // Crisp crimson architectural vertical accent fin embedded cleanly along outer pylon face
      const finX0 = sx < 0 ? px - 1.12 : px + 0.62;
      const finX1 = sx < 0 ? px - 0.62 : px + 1.12;
      addTaperedBox(
        b,
        finX0, finX1, legZ0a + 0.35, legZ0b - 0.35,
        sx < 0 ? px - 0.80 : px + 0.42, sx < 0 ? px - 0.42 : px + 0.80,
        legZ1a + 0.25, legZ1b - 0.25,
        2.40, 14.45,
        SKY_PAL.pylonRed, true, BUCKET.MATTE
      );
      // Heavy steel cable saddle housing seated on leg crown (>= 80 mm proud of leg top -> zero Z-fight)
      addBox(b, px - 0.88, px + 0.88, 14.70, 15.22, sz * cableZ - 0.70, sz * cableZ + 0.70, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
      // Sleek tapered finial cap & glowing landmark beacon embedded solidly and reaching exact 16.00 m
      addPolyFrustum(b, { cx: px, cz: sz * cableZ, y0: 15.18, y1: 15.62, r0: 0.42, r1: 0.28, sides: 4, hex: SKY_PAL.pylonRed });
      addPolyFrustum(b, { cx: px, cz: sz * cableZ, y0: 15.58, y1: 16.00, r0: 0.24, r1: 0.14, sides: 4, hex: SKY_PAL.glowBeacon, bucket: BUCKET.GLOW, capBot: true });
    }

    // Two horizontal structural portal tie beams spanning between north & south pylon legs
    addBox(b, px - 0.66, px + 0.66, 9.20, 10.10, -4.05, 4.05, SKY_PAL.whitePanel, BUCKET.MATTE, { bottom: true });
    addBox(b, px - 0.56, px + 0.56, 13.55, 14.35, -3.72, 3.72, SKY_PAL.pylonRed, BUCKET.MATTE, { bottom: true });
    // Diagonal X-brace steel struts inside upper portal bay (exact endpoints inside beams!)
    addStrut(b, [px, 10.00, -3.75], [px, 13.65, 3.45], 0.12, SKY_PAL.steelMid, BUCKET.MATTE);
    addStrut(b, [px, 10.00, 3.75], [px, 13.65, -3.45], 0.12, SKY_PAL.steelMid, BUCKET.MATTE);
    // Warm architectural LED strip mounted flush on underside of lower portal beam ({ top: false, bottom: true })
    addBox(b, px - 0.22, px + 0.22, 9.10, 9.21, -2.85, 2.85, SKY_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });
  }

  // 3) Graceful Cambered Suspension Bridge Deck (x: -13.6..+13.6, walkable corridor z: -3.0..+3.0)
  const deckY = x => 1.60 + 0.42 * (1 - (x / pylonX) * (x / pylonX));
  const cableY = x => 4.65 + (saddleY - 4.65) * (x / pylonX) * (x / pylonX);
  const spanSegs = 5;
  const deckW = 3.15;
  const grateW = 1.05;
  const deckThick = 0.36;

  for (let i = 0; i < spanSegs; i++) {
    const x0 = -pylonX + (i / spanSegs) * (2 * pylonX);
    const x1 = -pylonX + ((i + 1) / spanSegs) * (2 * pylonX);
    const y0T = deckY(x0);
    const y1T = deckY(x1);
    const y0B = y0T - deckThick;
    const y1B = y1T - deckThick;
    const plankHex = i % 2 === 0 ? SKY_PAL.cedarLight : SKY_PAL.cedarMid;
    const grateHex = i % 2 === 0 ? SKY_PAL.glassCyan : SKY_PAL.glassCyanLight;

    // 3 flush non-overlapping deck lanes (+Y outward CCW): South timber, Central sky-grate, North timber
    b.pushQuad(BUCKET.MATTE, [x0, y0T, deckW], [x1, y1T, deckW], [x1, y1T, grateW], [x0, y0T, grateW], plankHex);
    b.pushQuad(BUCKET.MATTE, [x0, y0T, grateW], [x1, y1T, grateW], [x1, y1T, -grateW], [x0, y0T, -grateW], grateHex);
    b.pushQuad(BUCKET.MATTE, [x0, y0T, -grateW], [x1, y1T, -grateW], [x1, y1T, -deckW], [x0, y0T, -deckW], plankHex);
    // Underside steel deck soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [x0, y0B, -deckW], [x1, y1B, -deckW], [x1, y1B, deckW], [x0, y0B, deckW], SKY_PAL.steelDark);
    // South (+Z) & North (-Z) steel girder side fascias
    b.pushQuad(BUCKET.MATTE, [x0, y0B, deckW], [x1, y1B, deckW], [x1, y1T, deckW], [x0, y0T, deckW], SKY_PAL.whitePanel);
    b.pushQuad(BUCKET.MATTE, [x1, y1B, -deckW], [x0, y0B, -deckW], [x0, y0T, -deckW], [x1, y1T, -deckW], SKY_PAL.whitePanel);

    // Bridge steel side guardrails + embedded under-rail warm LED edge glow strips
    for (const sz of [-1, 1]) {
      const rz = sz * (deckW - 0.12);
      // Glow center offset 58 mm inward from steel rail (r=0.052 + 0.032 = 84 mm -> 26 mm embed, 38 mm proud!)
      const gz = sz * (deckW - 0.178);
      addStrut(b, [x0, y0T, rz], [x0, y0T + 1.12, rz], 0.055, SKY_PAL.steelDark, BUCKET.MATTE);
      if (i === spanSegs - 1) {
        addStrut(b, [x1, y1T, rz], [x1, y1T + 1.12, rz], 0.055, SKY_PAL.steelDark, BUCKET.MATTE);
      }
      addStrut(b, [x0, y0T + 1.12, rz], [x1, y1T + 1.12, rz], 0.068, SKY_PAL.whiteBright, BUCKET.MATTE);
      // Solid dark-steel housing & warm LED edge glow bar (embedded cleanly, 0.00 mm gap)
      addStrut(b, [x0, y0T + 0.24, rz], [x1, y1T + 0.24, rz], 0.052, SKY_PAL.steelDark, BUCKET.MATTE);
      addStrut(b, [x0, y0T + 0.24, gz], [x1, y1T + 0.24, gz], 0.032, SKY_PAL.glowWarm, BUCKET.GLOW);
    }

    // Exact parabolic main suspension cables on north & south planes (z = ±cableZ)
    const cY0 = cableY(x0);
    const cY1 = cableY(x1);
    for (const sz of [-1, 1]) {
      addStrut(b, [x0, cY0, sz * cableZ], [x1, cY1, sz * cableZ], 0.13, SKY_PAL.cableSteel, BUCKET.MATTE);
    }
  }

  // Exact vertical suspender hanger rods & cross-girder outrigger brackets (0.00 mm gap!)
  for (let i = 1; i < spanSegs; i++) {
    const hx = -pylonX + (i / spanSegs) * (2 * pylonX);
    const hyBot = deckY(hx) - 0.18;
    const hyTop = cableY(hx);
    // Horizontal steel outrigger cross-beam protruding to z = ±(cableZ + 0.12) beneath deck
    addStrut(b, [hx, hyBot, -cableZ - 0.12], [hx, hyBot, cableZ + 0.12], 0.11, SKY_PAL.steelMid, BUCKET.MATTE);
    for (const sz of [-1, 1]) {
      addStrut(b, [hx, hyBot, sz * cableZ], [hx, hyTop, sz * cableZ], 0.055, SKY_PAL.silverLight, BUCKET.MATTE);
    }
  }

  // Backstay suspension cables anchored solidly into heavy gravity concrete blocks at x = ±19.8
  for (const sx of [-1, 1]) {
    const anchorX = sx * 19.8;
    for (const sz of [-1, 1]) {
      const az = sz * cableZ;
      addTaperedBox(
        b,
        anchorX - 1.15, anchorX + 1.15, az - 0.95, az + 0.95,
        anchorX - 0.85, anchorX + 0.85, az - 0.72, az + 0.72,
        0.56, 2.05,
        SKY_PAL.concreteDark, true, BUCKET.MATTE
      );
      addStrut(b, [sx * pylonX, saddleY, az], [anchorX, 1.55, az], 0.13, SKY_PAL.cableSteel, BUCKET.MATTE);
    }
  }

  // 4) Lakeside Twin Viewing Side-Galleries & Ticketing Rest Shelters (aligned with coll z = ±5.5..±8.5!)
  for (const sz of [-1, 1]) {
    const zIn = sz > 0 ? 5.65 : -8.35;
    const zOut = sz > 0 ? 8.35 : -5.65;
    const zMid = (zIn + zOut) * 0.5;
    // Heavy grounded concrete piers in lake channel
    for (const px of [-7.8, 7.8]) {
      addTaperedBox(b, px - 0.65, px + 0.65, zMid - 0.65, zMid + 0.65, px - 0.50, px + 0.50, zMid - 0.50, zMid + 0.50, -0.50, 0.72, SKY_PAL.concreteDark, false, BUCKET.MATTE);
    }
    // Cantilevered steel & cedar viewing balcony slab linking West & East lakeside abutments
    addBox(b, -10.35, 10.35, 0.68, 0.92, zIn, zOut, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addBox(b, -10.25, 10.25, 0.92, 1.06, zIn + 0.08, zOut - 0.08, SKY_PAL.cedarMid, BUCKET.MATTE);

    // Pitched shade canopy over central section (x: -8.8..+8.8, peaking at 4.15 m)
    const roof = addClosedGableRoofX(b, {
      x0: -8.8, x1: 8.8, z0: zIn - 0.15, z1: zOut + 0.15,
      eaveY: 3.45, peakY: 4.15, thickness: 0.18,
      slopeHexA: SKY_PAL.roofSlate, slopeHexB: SKY_PAL.roofZinc,
      soffitHex: SKY_PAL.cedarDark, fasciaHex: SKY_PAL.timberFrame,
    });
    // Vertical steel-and-timber canopy columns seated cleanly inside roof cavity (0.00 mm gap, 0.00 mm protrusion)
    for (const cx of [-7.8, 7.8]) {
      for (const cz of [zIn + 0.35, zOut - 0.35]) {
        const outerZ = cz >= roof.ridgeZ ? cz + 0.10 : cz - 0.10;
        const postTop = roof.topY(outerZ) - 0.03;
        addPillar(b, cx - 0.10, cx + 0.10, 1.06, postTop, cz - 0.10, cz + 0.10, SKY_PAL.steelDark, BUCKET.MATTE);
      }
    }
    // Warm linear canopy soffit light mounted in steel channel along ridge (exact contact!)
    addBox(b, -6.4, 6.4, roof.soffY(zMid) - 0.12, roof.soffY(zMid) + 0.04, zMid - 0.14, zMid + 0.14, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addBox(b, -6.2, 6.2, roof.soffY(zMid) - 0.18, roof.soffY(zMid) - 0.11, zMid - 0.10, zMid + 0.10, SKY_PAL.glowSoft, BUCKET.GLOW, { top: false, bottom: true });
  }
  // Compact ticket/rest kiosk tucked cleanly on South viewing wing (solid embedded glowing counter window)
  addBox(b, -7.2, -3.0, 1.06, 3.35, 6.10, 8.10, SKY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -6.6, -3.6, 1.75, 2.95, 8.08, 8.13, SKY_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // 5) Lakeside Viewing Aprons, Interpretive Board, Benches, Pines & Warm Trail Lanterns
  addInterpretiveBoard(b, { x: -15.6, z: 9.2, y: 0.56, ry: 0.15, accentHex: SKY_PAL.navyMid });
  addTrailBench(b, { x: -12.4, z: 9.6, y: 0.56, ry: Math.PI, length: 2.3, style: 'timber' });
  addTrailBench(b, { x: 13.8, z: 9.6, y: 0.56, ry: Math.PI, length: 2.3, style: 'granite' });

  addGroundedPine(b, { x: -18.8, z: -8.6, y: 0.56, scale: 0.96, leanX: 0.45, leanZ: 0.28, seed: 10113, planterStyle: 'granite' });
  addGroundedPine(b, { x: 18.8, z: 8.6, y: 0.56, scale: 0.94, leanX: -0.42, leanZ: -0.26, seed: 10129, planterStyle: 'granite' });

  for (const [lx, lz] of [
    [-19.6, 4.4], [-19.6, -4.4], [19.6, 4.4], [19.6, -4.4],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 0.56, height: 1.08, bodyHex: SKY_PAL.navyDeep });
  }

  return b;
}

// ============================================================================
// Archetype 2: Coastal Cliff Glass Skywalk Observatory & Wind-Sail Kiosk
// (40.0 x 26.0 x 11.20 m, deep coastal cliff skirt minY = -6.50 m, 2 draws)
// ============================================================================
function buildCoastalSkywalk() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.56, metal: 0.16 },
    emissive: [0.96, 0.80, 0.44],
    seed: 10201,
  });

  // 1) Deep Coastal Cliff Granite-and-Basalt Retaining Bastion (40.0 x 26.0 m, minY = -6.50 m)
  // topSurface: false so sea waves below the cantilevered horseshoe glass skywalk stay unoccluded!
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -12.4, z1: 12.4,
    topY: -0.50,
    skirtDepth: 6.00,
    topHex: SKY_PAL.graniteMid,
    sideHex: SKY_PAL.basaltMid,
    copingHex: SKY_PAL.graniteDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded coastal turquoise sea cove along seaward +Z side (3 flush non-overlapping coplanar bands at y = -0.48)
  b.pushQuad(BUCKET.MATTE, [-19.16, -0.48, 3.80], [19.16, -0.48, 3.80], [19.16, -0.48, 1.65], [-19.16, -0.48, 1.65], SKY_PAL.waterFoam);
  b.pushQuad(BUCKET.MATTE, [-19.16, -0.48, 8.40], [19.16, -0.48, 8.40], [19.16, -0.48, 3.80], [-19.16, -0.48, 3.80], SKY_PAL.waterMid);
  b.pushQuad(BUCKET.MATTE, [-19.16, -0.48, 12.16], [19.16, -0.48, 12.16], [19.16, -0.48, 8.40], [-19.16, -0.48, 8.40], SKY_PAL.waterDeep);
  // Perimeter basalt seawall curbs along seaward cove rim (flush with coping +/-19.52, +12.52, closing y = -0.30 m)
  addBox(b, -19.52, -19.16, -0.50, 0.02, 1.65, 12.52, SKY_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, 19.16, 19.52, -0.50, 0.02, 1.65, 12.52, SKY_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -19.16, 19.16, -0.50, 0.02, 12.16, 12.52, SKY_PAL.basaltDark, BUCKET.MATTE);

  // Landward Coastal Cliff Granite Bastion Terrace (flush with coping rim +/-19.52, -12.52..+1.65)
  addBox(b, -19.52, 19.52, -0.50, 1.25, -12.52, 1.65, SKY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -19.20, 19.20, 1.25, 1.40, -12.20, 1.55, SKY_PAL.graniteLight, BUCKET.MATTE);
  // Dressed granite cliff coping along seaward cliff brink (z = +1.15..+1.60 -> 50 mm clear of landings!)
  addBox(b, -19.35, 19.35, 1.25, 1.52, 1.15, 1.60, SKY_PAL.graniteMid, BUCKET.MATTE);

  // Coastal basalt sea-stack rocks rising from waves outside the glass skywalk horseshoe
  for (const [rx, rz, rr, rh] of [
    [-14.6, 5.2, 1.45, 2.15], [-11.2, 7.6, 1.15, 1.45],
    [10.8, 4.8, 1.20, 1.65], [14.2, 6.8, 1.48, 2.25],
  ]) {
    addPolyFrustum(b, { cx: rx, cz: rz, y0: -0.50, y1: -0.50 + rh, r0: rr, r1: rr * 0.52, sides: 6, hex: SKY_PAL.basaltDark, altHex: SKY_PAL.basaltDeep });
  }

  // 2) Cantilevered Horseshoe Glass Skywalk Deck Projecting Over Sea (z: +1.5..+11.4, deckY = 2.65 m)
  const deckYTop = 2.65;
  const deckYBot = 2.30;

  // Stone-and-steel entry stairs & access bridge ascending from cliff plaza (y = 1.40) to skywalk (y = 2.65)
  // Left & Right branches meet cliff terrace at x = ±4.1, z = 1.65
  for (const sx of [-1, 1]) {
    const cx = sx * 4.10;
    for (let s = 0; s < 3; s++) {
      const sy = 1.40 + (s + 1) * 0.416;
      const sz0 = -1.25 + s * 0.60;
      const sz1 = sz0 + 0.60;
      addBox(b, cx - 1.40, cx + 1.40, 1.40, sy, sz0, sz1, s % 2 === 0 ? SKY_PAL.graniteLight : SKY_PAL.graniteMid, BUCKET.MATTE);
    }
    // Elevated approach landing abutting horseshoe glass skywalk cleanly at z = 1.65 (zero overlap!)
    addBox(b, cx - 1.42, cx + 1.42, 1.40, deckYTop, 0.55, 1.65, SKY_PAL.concreteLight, BUCKET.MATTE);
  }

  // 7-station cantilevered U-shaped horseshoe glass skywalk (all pale cyan glass in BUCKET.MATTE -> 2 draws!)
  const outerLoop = [
    [-5.50, 1.65],
    [-6.15, 5.65],
    [-4.35, 9.55],
    [0.00,  11.35],
    [4.35,  9.55],
    [6.15,  5.65],
    [5.50,  1.65],
  ];
  const innerLoop = [
    [-2.70, 1.65],
    [-3.30, 5.35],
    [-2.10, 7.65],
    [0.00,  8.65],
    [2.10,  7.65],
    [3.30,  5.35],
    [2.70,  1.65],
  ];

  // Sweeping white curved steel cantilever trusses anchored solidly into cliff bastion (z = 1.50)
  // and reaching exact deck soffit underside (y = deckYBot = 2.30 m) at separated outer & inner chords!
  for (let i = 1; i < outerLoop.length - 1; i++) {
    const [ox, oz] = outerLoop[i];
    const [ix, iz] = innerLoop[i];
    const mx = (ox + ix) * 0.5;
    const mz = (oz + iz) * 0.5;
    const outerPt = [ox * 0.90 + ix * 0.10, deckYBot + 0.04, oz * 0.90 + iz * 0.10];
    const innerPt = [ix * 0.90 + ox * 0.10, deckYBot + 0.04, iz * 0.90 + oz * 0.10];
    // Heavy anchor bracket on vertical cliff wall at z = 1.50
    const anchorX = Math.max(-6.8, Math.min(6.8, mx * 0.88));
    addBox(b, anchorX - 0.36, anchorX + 0.36, -0.10, 1.22, 1.35, 1.80, SKY_PAL.steelDark, BUCKET.MATTE);
    // Curved 2-segment lower arch boom sweeping from cliff anchor -> deep knee (y=0.65) -> outer deck chord
    const knee = [anchorX + (mx - anchorX) * 0.50, 0.65, 1.55 + (mz - 1.55) * 0.50];
    addStrut(b, [anchorX, 0.15, 1.58], knee, 0.16, SKY_PAL.whiteBright, BUCKET.MATTE);
    addStrut(b, knee, outerPt, 0.14, SKY_PAL.whiteBright, BUCKET.MATTE);
    // Upper tension chord & steep triangulated V-strut to inner deck chord (all angles > 8 deg apart, zero near-misses!)
    addStrut(b, [anchorX, 1.15, 1.58], innerPt, 0.10, SKY_PAL.silverLight, BUCKET.MATTE);
    addStrut(b, knee, innerPt, 0.09, SKY_PAL.steelLight, BUCKET.MATTE);
  }

  for (let i = 0; i < outerLoop.length - 1; i++) {
    const p0 = outerLoop[i];
    const p1 = outerLoop[i + 1];
    const q0 = innerLoop[i];
    const q1 = innerLoop[i + 1];

    const p0T = [p0[0], deckYTop, p0[1]];
    const p1T = [p1[0], deckYTop, p1[1]];
    const q0T = [q0[0], deckYTop, q0[1]];
    const q1T = [q1[0], deckYTop, q1[1]];
    const p0B = [p0[0], deckYBot, p0[1]];
    const p1B = [p1[0], deckYBot, p1[1]];
    const q0B = [q0[0], deckYBot, q0[1]];
    const q1B = [q1[0], deckYBot, q1[1]];

    // Top laminated cyan glass floor (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, p0T, p1T, q1T, q0T, i % 2 === 0 ? SKY_PAL.glassCyan : SKY_PAL.glassCyanLight);
    // Underside steel soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, q0B, q1B, p1B, p0B, SKY_PAL.whitePanel);
    // Outer white steel edge fascia (outward away from loop)
    b.pushQuad(BUCKET.MATTE, p0B, p1B, p1T, p0T, SKY_PAL.whiteBright);
    // Inner courtyard edge fascia (outward toward center courtyard)
    b.pushQuad(BUCKET.MATTE, q1B, q0B, q0T, q1T, SKY_PAL.whiteBright);
    // Steel cross-rib framing bars at station joints (+24 mm proud on top glass deck)
    addStrut(b, [p0[0], deckYTop + 0.025, p0[1]], [q0[0], deckYTop + 0.025, q0[1]], 0.045, SKY_PAL.steelLight, BUCKET.MATTE);
    if (i === outerLoop.length - 2) {
      addStrut(b, [p1[0], deckYTop + 0.025, p1[1]], [q1[0], deckYTop + 0.025, q1[1]], 0.045, SKY_PAL.steelLight, BUCKET.MATTE);
    }

    // Outer & Inner low-iron glass balustrades + solid handrail + warm railing beacon LED strip
    const in0x = q0[0] - p0[0];
    const in0z = q0[1] - p0[1];
    const len0 = Math.hypot(in0x, in0z) || 1;
    const in1x = q1[0] - p1[0];
    const in1z = q1[1] - p1[1];
    const len1 = Math.hypot(in1x, in1z) || 1;
    const u0x = in0x / len0;
    const u0z = in0z / len0;
    const u1x = in1x / len1;
    const u1z = in1z / len1;

    // Outer balustrade posts, handrail, solid base channel & embedded warm glow strip (fixed metric offset!)
    const r0 = [p0[0] + u0x * 0.12, p0[1] + u0z * 0.12];
    const r1 = [p1[0] + u1x * 0.12, p1[1] + u1z * 0.12];
    addStrut(b, [r0[0], deckYTop, r0[1]], [r0[0], deckYTop + 1.14, r0[1]], 0.055, SKY_PAL.steelLight, BUCKET.MATTE);
    if (i === outerLoop.length - 2) {
      addStrut(b, [r1[0], deckYTop, r1[1]], [r1[0], deckYTop + 1.14, r1[1]], 0.055, SKY_PAL.steelLight, BUCKET.MATTE);
    }
    addStrut(b, [r0[0], deckYTop + 1.14, r0[1]], [r1[0], deckYTop + 1.14, r1[1]], 0.068, SKY_PAL.whiteBright, BUCKET.MATTE);
    addStrut(b, [r0[0], deckYTop + 0.60, r0[1]], [r1[0], deckYTop + 0.60, r1[1]], 0.036, SKY_PAL.glassSky, BUCKET.MATTE);
    addStrut(b, [r0[0], deckYTop + 0.22, r0[1]], [r1[0], deckYTop + 0.22, r1[1]], 0.052, SKY_PAL.steelDark, BUCKET.MATTE);
    const sdx = r1[0] - r0[0];
    const sdz = r1[1] - r0[1];
    const slen = Math.hypot(sdx, sdz) || 1;
    let snx = sdz / slen;
    let snz = -sdx / slen;
    if (snx * (u0x + u1x) + snz * (u0z + u1z) < 0) {
      snx = -snx;
      snz = -snz;
    }
    const g0 = [r0[0] + snx * 0.060, r0[1] + snz * 0.060];
    const g1 = [r1[0] + snx * 0.060, r1[1] + snz * 0.060];
    addStrut(b, [g0[0], deckYTop + 0.22, g0[1]], [g1[0], deckYTop + 0.22, g1[1]], 0.036, SKY_PAL.glowWarm, BUCKET.GLOW);

    // Inner courtyard balustrade posts & handrail
    const ri0 = [q0[0] - u0x * 0.12, q0[1] - u0z * 0.12];
    const ri1 = [q1[0] - u1x * 0.12, q1[1] - u1z * 0.12];
    addStrut(b, [ri0[0], deckYTop, ri0[1]], [ri0[0], deckYTop + 1.14, ri0[1]], 0.050, SKY_PAL.steelLight, BUCKET.MATTE);
    if (i === outerLoop.length - 2) {
      addStrut(b, [ri1[0], deckYTop, ri1[1]], [ri1[0], deckYTop + 1.14, ri1[1]], 0.050, SKY_PAL.steelLight, BUCKET.MATTE);
    }
    addStrut(b, [ri0[0], deckYTop + 1.14, ri0[1]], [ri1[0], deckYTop + 1.14, ri1[1]], 0.062, SKY_PAL.whiteBright, BUCKET.MATTE);
  }

  // 3) Coastal Visitor & Shoe-Cover Kiosk with Sweeping Wind-Sail Canopy (x: -16.2..-5.8, z: -9.2..+2.0, peak = 11.20 m)
  // Matches coll [-16.5, -5.5, -9.5, 2.5, 11.2] cleanly!
  addBox(b, -16.2, -5.8, 1.40, 1.72, -9.2, 1.8, SKY_PAL.graniteDark, BUCKET.MATTE);
  // White architectural coastal kiosk core walls & navy fascia dado
  addBox(b, -15.6, -6.4, 1.72, 5.20, -8.6, -1.2, SKY_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -15.64, -6.36, 1.72, 2.65, -8.64, -1.16, SKY_PAL.navyDeep, BUCKET.MATTE);
  // Panoramic matte coastal glazing & warm shoe-cover counter windows (solid embedded boxes -> 0.00 mm gap, +30 mm proud)
  addBox(b, -6.42, -6.37, 2.78, 4.45, -7.8, -2.0, SKY_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  addBox(b, -14.8, -7.2, 2.78, 4.45, -1.22, -1.17, SKY_PAL.glassSky, BUCKET.MATTE, { bottom: true });
  // Front shoe-cover changing porch columns seated cleanly inside swept wind-sail roof slab
  const sailStations = [
    { z: -9.4, yBot: 5.15, yTop: 5.55 },
    { z: -5.4, yBot: 6.45, yTop: 6.88 },
    { z: -1.4, yBot: 7.40, yTop: 7.85 },
    { z: 2.2,  yBot: 5.75, yTop: 6.18 },
  ];
  const sailTopY = z => {
    for (let i = 0; i < sailStations.length - 1; i++) {
      const a = sailStations[i];
      const c = sailStations[i + 1];
      if (z >= a.z && z <= c.z) {
        const t = (z - a.z) / (c.z - a.z);
        return a.yTop + (c.yTop - a.yTop) * t;
      }
    }
    return 6.0;
  };
  const sailX0 = -16.4;
  const sailX1 = -5.6;
  for (let i = 0; i < sailStations.length - 1; i++) {
    const a = sailStations[i];
    const c = sailStations[i + 1];
    // Top roof (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [sailX0, c.yTop, c.z], [sailX1, c.yTop, c.z], [sailX1, a.yTop, a.z], [sailX0, a.yTop, a.z], i % 2 === 0 ? SKY_PAL.whiteBright : SKY_PAL.whitePanel);
    // Underside soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [sailX0, a.yBot, a.z], [sailX1, a.yBot, a.z], [sailX1, c.yBot, c.z], [sailX0, c.yBot, c.z], SKY_PAL.cedarMid);
    // West (-X) & East (+X) fascia rims
    b.pushQuad(BUCKET.MATTE, [sailX0, a.yBot, a.z], [sailX0, c.yBot, c.z], [sailX0, c.yTop, c.z], [sailX0, a.yTop, a.z], SKY_PAL.navyMid);
    b.pushQuad(BUCKET.MATTE, [sailX1, c.yBot, c.z], [sailX1, a.yBot, a.z], [sailX1, a.yTop, a.z], [sailX1, c.yTop, c.z], SKY_PAL.navyMid);
  }
  const sf0 = sailStations[0];
  const sfL = sailStations[sailStations.length - 1];
  b.pushQuad(BUCKET.MATTE, [sailX1, sf0.yBot, sf0.z], [sailX0, sf0.yBot, sf0.z], [sailX0, sf0.yTop, sf0.z], [sailX1, sf0.yTop, sf0.z], SKY_PAL.navyDeep);
  b.pushQuad(BUCKET.MATTE, [sailX0, sfL.yBot, sfL.z], [sailX1, sfL.yBot, sfL.z], [sailX1, sfL.yTop, sfL.z], [sailX0, sfL.yTop, sfL.z], SKY_PAL.navyDeep);

  // Kiosk upper wall infill + front porch steel columns reaching exact sailTopY(z) - 0.10 (zero air gap!)
  for (const cx of [-15.2, -11.0, -6.8]) {
    for (const cz of [-8.4, -1.4, 1.35]) {
      addPillar(b, cx - 0.14, cx + 0.14, 1.72, sailTopY(cz) - 0.10, cz - 0.14, cz + 0.14, SKY_PAL.steelDark, BUCKET.MATTE);
    }
  }
  // Nautical Wind-Sail Mast & Sculpted Sail Fin rising cleanly from roof crest (-11.0, -1.4) to exact 11.20 m!
  const mastX = -11.0;
  const mastZ = -1.4;
  addPolyFrustum(b, { cx: mastX, cz: mastZ, y0: 5.20, y1: 10.75, r0: 0.28, r1: 0.14, sides: 6, hex: SKY_PAL.whiteBright });
  addPolyFrustum(b, { cx: mastX, cz: mastZ, y0: 10.68, y1: 11.20, r0: 0.18, r1: 0.10, sides: 6, hex: SKY_PAL.glowBeacon, bucket: BUCKET.GLOW, capBot: true });
  // Stay cables anchored cleanly from mast (y = 10.20) to wind-sail roof corners (exact sailTopY)
  for (const [tx, tz] of [[-15.8, -8.8], [-6.2, -8.8], [-15.8, 1.8], [-6.2, 1.8]]) {
    addStrut(b, [mastX, 10.20, mastZ], [tx, sailTopY(tz) - 0.06, tz], 0.055, SKY_PAL.cableSteel, BUCKET.MATTE);
  }

  // 4) Central Rear Cliff Anchor Portal (x: -5.6..+5.6, z: -10.2..-6.8, h = 6.20 m) & East Coastal Shelter (h = 5.40 m)
  // Matches coll [-6, 6, -10.5, -6.5, 6.2] and [6.5, 16.5, -9.5, -2.5, 5.4]!
  addBox(b, -5.4, 5.4, 1.40, 4.95, -10.1, -6.9, SKY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -5.6, 5.6, 4.95, 6.20, -10.3, -6.7, SKY_PAL.whiteBright, BUCKET.MATTE);
  // Warm accent beacon bar embedded solidly on seaward (+Z) portal fascia (+30 mm proud)
  addBox(b, -4.2, 4.2, 5.32, 5.82, -6.72, -6.67, SKY_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // East Coastal Cliff Stone Windbreak & Pitched Viewing Shelter (x: +6.8..+16.2, z: -9.2..-2.8, peak = 5.40 m)
  addBox(b, 6.8, 16.2, 1.40, 1.66, -9.2, -2.8, SKY_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 7.0, 16.0, 1.66, 4.10, -9.0, -8.55, SKY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, 15.55, 16.0, 1.66, 4.10, -8.55, -3.2, SKY_PAL.basaltMid, BUCKET.MATTE);
  const eastRoof = addClosedGableRoofX(b, {
    x0: 6.6, x1: 16.4, z0: -9.4, z1: -2.6,
    eaveY: 4.18, peakY: 5.40, thickness: 0.18,
    slopeHexA: SKY_PAL.roofZinc, slopeHexB: SKY_PAL.roofSlate,
    soffitHex: SKY_PAL.cedarDark, fasciaHex: SKY_PAL.steelDark,
    gable: { wx0: 7.0, wx1: 16.0, wz0: -8.9, wz1: -3.1, wallTopY: 4.10, hex: SKY_PAL.cedarMid },
  });
  for (const [px, pz] of [[7.2, -3.2], [11.5, -3.2], [15.75, -3.2], [7.2, -8.75]]) {
    const outerZ = pz >= eastRoof.ridgeZ ? pz + 0.12 : pz - 0.12;
    addPillar(b, px - 0.12, px + 0.12, 1.66, eastRoof.topY(outerZ) - 0.03, pz - 0.12, pz + 0.12, SKY_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, 8.2, 14.8, 1.66, 2.16, -8.52, -7.85, SKY_PAL.cedarLight, BUCKET.MATTE);
  // Hanging shelter lamp solidly anchored inside roof ridge
  const eMidZ = -6.0;
  addPillar(b, 11.38, 11.62, 4.55, eastRoof.topY(eMidZ + 0.12) - 0.03, eMidZ - 0.12, eMidZ + 0.12, SKY_PAL.steelDark, BUCKET.MATTE);
  addBox(b, 11.15, 11.85, 4.35, 4.56, eMidZ - 0.28, eMidZ + 0.28, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, 11.22, 11.78, 4.22, 4.36, eMidZ - 0.22, eMidZ + 0.22, SKY_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 5) Viewing Binoculars, Interpretive Board, Benches, Coastal Black Pines & Lantern Bollards
  addViewingBinocular(b, { x: -1.35, z: 10.15, y: deckYTop, ry: 0.12 });
  addViewingBinocular(b, { x: 1.35, z: 10.15, y: deckYTop, ry: -0.12 });
  addInterpretiveBoard(b, { x: 0.0, z: -4.8, y: 1.40, ry: 0.0, accentHex: SKY_PAL.navyMid });
  addTrailBench(b, { x: 9.8, z: -0.6, y: 1.40, ry: Math.PI, length: 2.3, style: 'timber' });
  addTrailBench(b, { x: 14.4, z: -0.6, y: 1.40, ry: Math.PI, length: 2.2, style: 'granite' });

  // Cliff edge safety railing along east cliff brink (x: +6.5..+18.6, z = +1.42)
  for (let i = 0; i <= 4; i++) {
    const rx = 6.6 + i * 3.0;
    addPillar(b, rx - 0.05, rx + 0.05, 1.52, 2.48, 1.37, 1.47, SKY_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, 6.54, 18.66, 2.48, 2.58, 1.35, 1.49, SKY_PAL.whiteBright, BUCKET.MATTE, { bottom: true });

  addGroundedPine(b, { x: -17.6, z: -10.0, y: 1.40, scale: 0.96, leanX: 0.50, leanZ: 0.34, seed: 10217, planterStyle: 'basalt' });
  addGroundedPine(b, { x: 17.6, z: -10.0, y: 1.40, scale: 0.94, leanX: -0.46, leanZ: 0.32, seed: 10233, planterStyle: 'basalt' });

  for (const [lx, lz] of [
    [-4.6, -2.6], [4.6, -2.6], [12.0, 0.8], [17.8, 0.8],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 1.40, height: 1.08, bodyHex: SKY_PAL.basaltDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: Mountain Cloud-Bridge Portal Towers & Ridge Observation Shelter
// (42.0 x 26.0 x 13.80 m, extra-deep ridge skirt minY = -7.00 m, 2 draws)
// ============================================================================
function buildMountainCloudbridge() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.14 },
    emissive: [0.96, 0.78, 0.40],
    seed: 10301,
  });

  // 1) Extra-Deep Mountain Ridge Rock-and-Concrete Skirt (42.0 x 26.0 m, minY = -7.00 m!)
  // topSurface: false so central mountain ravine gorge below the cloud bridge stays unoccluded.
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -12.4, z1: 12.4,
    topY: -0.50,
    skirtDepth: 6.50,
    topHex: SKY_PAL.graniteMid,
    sideHex: SKY_PAL.basaltDark,
    copingHex: SKY_PAL.graniteDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded mountain ravine gorge floor beneath central cloud bridge (x: -9.8..+9.8, z: -6.4..+5.6)
  b.pushQuad(BUCKET.MATTE, [-9.85, -0.48, 5.65], [9.85, -0.48, 5.65], [9.85, -0.48, -6.45], [-9.85, -0.48, -6.45], SKY_PAL.basaltDeep);
  // Mountain ravine scree boulders & rocky ledges on gorge floor
  for (const [bx, bz, br, bh] of [
    [-6.6, -2.8, 1.35, 1.55], [6.4, 2.6, 1.25, 1.35],
  ]) {
    addPolyFrustum(b, { cx: bx, cz: bz, y0: -0.50, y1: -0.50 + bh, r0: br, r1: br * 0.52, sides: 6, hex: SKY_PAL.basaltMid, altHex: SKY_PAL.graniteDark });
  }

  // West & East granite ridge abutments (flush with coping rim +/-20.52, +/-12.52)
  for (const sx of [-1, 1]) {
    const xA = sx < 0 ? -20.52 : 9.80;
    const xB = sx < 0 ? -9.80 : 20.52;
    addBox(b, xA, xB, -0.50, 0.52, -12.52, 12.52, SKY_PAL.basaltMid, BUCKET.MATTE);
    addBox(b, sx < 0 ? -20.30 : 9.95, sx < 0 ? -9.95 : 20.30, 0.52, 0.64, -12.25, 12.25, SKY_PAL.graniteLight, BUCKET.MATTE);
  }
  // North ridge retaining terrace (z: -12.52..-6.40) and South panoramic ridge promenade (z: +5.60..+12.52)
  addBox(b, -9.80, 9.80, -0.50, 0.52, -12.52, -6.40, SKY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -9.80, 9.80, 0.52, 0.64, -12.25, -6.45, SKY_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -9.80, 9.80, -0.50, 0.52, 5.60, 12.52, SKY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -9.80, 9.80, 0.52, 0.64, 5.65, 12.25, SKY_PAL.graniteLight, BUCKET.MATTE);

  // Granite approach stairs ascending cleanly from ridge terrace (y = 0.64) to bridge landings (y = 1.84)
  for (const sx of [-1, 1]) {
    const cx = sx * 13.4;
    for (let s = 0; s < 3; s++) {
      const sy = 0.64 + (s + 1) * 0.40;
      const sz0 = 6.00 - (s + 1) * 0.60;
      const sz1 = sz0 + 0.60;
      addBox(b, cx - 2.20, cx + 2.20, 0.64, sy, sz0, sz1, s % 2 === 0 ? SKY_PAL.graniteLight : SKY_PAL.graniteMid, BUCKET.MATTE);
    }
    // Elevated ridge portal platform abutting cloud-bridge span cleanly at x = ±13.40 (zero overlap!)
    const lx0 = sx < 0 ? -16.8 : 13.40;
    const lx1 = sx < 0 ? -13.40 : 16.8;
    addBox(b, lx0, lx1, 0.64, 1.84, -4.40, 4.20, SKY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, lx0 + 0.15, lx1 - 0.15, 1.82, 1.87, -4.10, 3.90, SKY_PAL.cedarMid, BUCKET.MATTE);
  }

  // 2) Twin Timber-Clad Steel Mountain Cloud-Bridge Portal Towers
  // West Tall Mountain Portal Tower (x: -16.8..-10.2, z: -6.8..+4.0, exact peak = 13.80 m!)
  {
    const wx = -13.4;
    // Heavy stone-and-steel portal bases & twin timber-clad steel piers
    for (const pz of [-4.2, 2.2]) {
      addTaperedBox(b, wx - 1.35, wx + 1.35, pz - 1.10, pz + 1.10, wx - 1.05, wx + 1.05, pz - 0.88, pz + 0.88, 1.84, 3.40, SKY_PAL.basaltDark, true, BUCKET.MATTE);
      addTaperedBox(b, wx - 0.86, wx + 0.86, pz - 0.72, pz + 0.72, wx - 0.64, wx + 0.64, pz - 0.56, pz + 0.56, 3.40, 11.45, SKY_PAL.cedarMid, true, BUCKET.MATTE);
    }
    // Cross-lintel beam & braced upper timber portal frame (>= 96 mm proud of tapered posts -> zero Z-fight)
    addBox(b, wx - 0.80, wx + 0.80, 9.10, 9.95, -4.40, 2.40, SKY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
    addBox(b, wx - 0.76, wx + 0.76, 11.20, 11.65, -4.62, 2.62, SKY_PAL.pylonRedDark, BUCKET.MATTE, { bottom: true });
    addStrut(b, [wx, 9.85, -3.95], [wx, 11.30, 1.95], 0.12, SKY_PAL.steelMid, BUCKET.MATTE);
    addStrut(b, [wx, 9.85, 1.95], [wx, 11.30, -3.95], 0.12, SKY_PAL.steelMid, BUCKET.MATTE);
    // Watertight pitched mountain-crest portal roof peaking at exact 13.80 m!
    const westRoof = addClosedGableRoofX(b, {
      x0: wx - 2.60, x1: wx + 2.60, z0: -5.80, z1: 3.80,
      eaveY: 11.52, peakY: 13.80, thickness: 0.32,
      slopeHexA: SKY_PAL.roofSlate, slopeHexB: SKY_PAL.roofZinc,
      soffitHex: SKY_PAL.cedarDark, fasciaHex: SKY_PAL.timberFrame,
      gable: { wx0: wx - 1.85, wx1: wx + 1.85, wz0: -4.60, wz1: 2.60, wallTopY: 11.52, hex: SKY_PAL.cedarLight },
    });
    // Extend twin vertical posts strictly inside (westRoof.soffY(innerZ), westRoof.topY(outerZ) - 0.04) -> 0.00 mm gap & protrusion!
    for (const pz of [-4.2, 2.2]) {
      const outerZ = pz >= westRoof.ridgeZ ? pz + 0.22 : pz - 0.22;
      addPillar(b, wx - 0.22, wx + 0.22, 11.40, westRoof.topY(outerZ) - 0.04, pz - 0.22, pz + 0.22, SKY_PAL.timberFrame, BUCKET.MATTE);
    }
    // Warm amber trailhead portal lantern suspended solidly from cross-lintel (0.00 mm gap!)
    addBox(b, wx - 0.38, wx + 0.38, 8.85, 9.12, -1.40, -0.60, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addBox(b, wx - 0.30, wx + 0.30, 8.45, 8.86, -1.32, -0.68, SKY_PAL.glowAmber, BUCKET.GLOW, { top: false, bottom: true });
  }

  // East Mountain Portal Tower & Ridge Rest Pavilion (x: +10.2..+16.8, z: -6.8..+4.0, exact peak = 11.40 m!)
  {
    const ex = 13.4;
    for (const pz of [-4.2, 2.2]) {
      addTaperedBox(b, ex - 1.25, ex + 1.25, pz - 1.00, pz + 1.00, ex - 0.95, ex + 0.95, pz - 0.80, pz + 0.80, 1.84, 3.20, SKY_PAL.basaltDark, true, BUCKET.MATTE);
      addTaperedBox(b, ex - 0.78, ex + 0.78, pz - 0.66, pz + 0.66, ex - 0.58, ex + 0.58, pz - 0.52, pz + 0.52, 3.20, 9.35, SKY_PAL.cedarMid, true, BUCKET.MATTE);
    }
    addBox(b, ex - 0.74, ex + 0.74, 7.60, 8.35, -4.35, 2.35, SKY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
    addBox(b, ex - 0.72, ex + 0.72, 9.15, 9.55, -4.55, 2.55, SKY_PAL.pylonRedDark, BUCKET.MATTE, { bottom: true });
    const eastRoof = addClosedGableRoofX(b, {
      x0: ex - 2.50, x1: ex + 2.50, z0: -5.60, z1: 3.60,
      eaveY: 9.40, peakY: 11.40, thickness: 0.30,
      slopeHexA: SKY_PAL.roofZinc, slopeHexB: SKY_PAL.roofSlate,
      soffitHex: SKY_PAL.cedarDark, fasciaHex: SKY_PAL.timberFrame,
      gable: { wx0: ex - 1.75, wx1: ex + 1.75, wz0: -4.50, wz1: 2.50, wallTopY: 9.40, hex: SKY_PAL.cedarLight },
    });
    for (const pz of [-4.2, 2.2]) {
      const outerZ = pz >= eastRoof.ridgeZ ? pz + 0.22 : pz - 0.22;
      addPillar(b, ex - 0.22, ex + 0.22, 9.30, eastRoof.topY(outerZ) - 0.04, pz - 0.22, pz + 0.22, SKY_PAL.timberFrame, BUCKET.MATTE);
    }
    addBox(b, ex - 0.36, ex + 0.36, 7.36, 7.62, -1.36, -0.64, SKY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addBox(b, ex - 0.28, ex + 0.28, 7.00, 7.37, -1.28, -0.72, SKY_PAL.glowAmber, BUCKET.GLOW, { top: false, bottom: true });
  }

  // 3) Arched Steel-Truss Mountain Cloud-Bridge Span (x: -13.4..+13.4, z: -3.2..+1.2)
  const bridgeSpanX = 13.4;
  const bridgeZMid = -1.0;
  const bridgeHalfW = 2.25;
  const grateHalfW = 0.75;
  const deckY = x => 1.84 + 0.72 * (1 - (x / bridgeSpanX) * (x / bridgeSpanX));
  // Underslung parabolic steel arch springing from cliff abutments (±9.8, 0.30) to crown (0, 2.18)
  const archSpanX = 9.8;
  const archY = x => 0.30 + 1.88 * (1 - (x / archSpanX) * (x / archSpanX));
  // Upper suspension cable curve from West portal (-13.4, 9.45) to East portal (+13.4, 8.05) dipping to midspan
  const upperCableY = x => {
    const t = (x + bridgeSpanX) / (2 * bridgeSpanX); // 0..1
    const lin = 9.45 * (1 - t) + 8.05 * t;
    const sag = 3.85 * 4 * t * (1 - t);
    return lin - sag;
  };
  const segs = 5;
  const deckThick = 0.34;

  for (let i = 0; i < segs; i++) {
    const x0 = -bridgeSpanX + (i / segs) * (2 * bridgeSpanX);
    const x1 = -bridgeSpanX + ((i + 1) / segs) * (2 * bridgeSpanX);
    const y0T = deckY(x0);
    const y1T = deckY(x1);
    const y0B = y0T - deckThick;
    const y1B = y1T - deckThick;
    const zN = bridgeZMid - bridgeHalfW;
    const zS = bridgeZMid + bridgeHalfW;
    const gN = bridgeZMid - grateHalfW;
    const gS = bridgeZMid + grateHalfW;
    const plankHex = i % 2 === 0 ? SKY_PAL.cedarLight : SKY_PAL.cedarMid;

    // 3 flush non-overlapping deck lanes (+Y outward CCW): South timber, Central sky-grate, North timber
    b.pushQuad(BUCKET.MATTE, [x0, y0T, zS], [x1, y1T, zS], [x1, y1T, gS], [x0, y0T, gS], plankHex);
    b.pushQuad(BUCKET.MATTE, [x0, y0T, gS], [x1, y1T, gS], [x1, y1T, gN], [x0, y0T, gN], SKY_PAL.glassCyan);
    b.pushQuad(BUCKET.MATTE, [x0, y0T, gN], [x1, y1T, gN], [x1, y1T, zN], [x0, y0T, zN], plankHex);
    // Underside steel soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [x0, y0B, zN], [x1, y1B, zN], [x1, y1B, zS], [x0, y0B, zS], SKY_PAL.steelDark);
    // Side steel truss fascia girders
    b.pushQuad(BUCKET.MATTE, [x0, y0B, zS], [x1, y1B, zS], [x1, y1T, zS], [x0, y0T, zS], SKY_PAL.steelMid);
    b.pushQuad(BUCKET.MATTE, [x1, y1B, zN], [x0, y0B, zN], [x0, y0T, zN], [x1, y1T, zN], SKY_PAL.steelMid);

    // Wooden-and-steel trail guardrails + embedded under-rail amber LED trail strip
    for (const sz of [-1, 1]) {
      const rz = bridgeZMid + sz * (bridgeHalfW - 0.12);
      // Glow center offset 58 mm inward from steel rail (r=0.052 + 0.032 = 84 mm -> 26 mm embed, 38 mm proud!)
      const gz = bridgeZMid + sz * (bridgeHalfW - 0.178);
      addStrut(b, [x0, y0T, rz], [x0, y0T + 1.12, rz], 0.055, SKY_PAL.timberFrame, BUCKET.MATTE);
      if (i === segs - 1) {
        addStrut(b, [x1, y1T, rz], [x1, y1T + 1.12, rz], 0.055, SKY_PAL.timberFrame, BUCKET.MATTE);
      }
      addStrut(b, [x0, y0T + 1.12, rz], [x1, y1T + 1.12, rz], 0.068, SKY_PAL.cedarLight, BUCKET.MATTE);
      addStrut(b, [x0, y0T + 0.22, rz], [x1, y1T + 0.22, rz], 0.052, SKY_PAL.steelDark, BUCKET.MATTE);
      addStrut(b, [x0, y0T + 0.22, gz], [x1, y1T + 0.22, gz], 0.032, SKY_PAL.glowAmber, BUCKET.GLOW);
    }

    // Upper steel cables anchored directly to portal tower beams (z = bridgeZMid ± 2.45)
    const cY0 = upperCableY(x0);
    const cY1 = upperCableY(x1);
    for (const sz of [-1, 1]) {
      const cz = bridgeZMid + sz * 2.45;
      addStrut(b, [x0, cY0, cz], [x1, cY1, cz], 0.11, SKY_PAL.cableSteel, BUCKET.MATTE);
    }
  }

  // Exact vertical suspender rods connecting upper cables cleanly down to cross-deck outriggers
  for (let i = 1; i < segs; i++) {
    const hx = -bridgeSpanX + (i / segs) * (2 * bridgeSpanX);
    const hyBot = deckY(hx) - 0.16;
    const hyTop = upperCableY(hx);
    addStrut(b, [hx, hyBot, bridgeZMid - 2.55], [hx, hyBot, bridgeZMid + 2.55], 0.10, SKY_PAL.steelDark, BUCKET.MATTE);
    for (const sz of [-1, 1]) {
      addStrut(b, [hx, hyBot, bridgeZMid + sz * 2.45], [hx, hyTop, bridgeZMid + sz * 2.45], 0.05, SKY_PAL.silverLight, BUCKET.MATTE);
    }
  }

  // Underslung twin parabolic steel arch ribs & vertical spandrel struts across gorge (-9.8..+9.8)
  const archSegs = 4;
  for (let i = 0; i < archSegs; i++) {
    const ax0 = -archSpanX + (i / archSegs) * (2 * archSpanX);
    const ax1 = -archSpanX + ((i + 1) / archSegs) * (2 * archSpanX);
    const ay0 = archY(ax0);
    const ay1 = archY(ax1);
    for (const sz of [-1, 1]) {
      const az = bridgeZMid + sz * 1.95;
      addStrut(b, [ax0, ay0, az], [ax1, ay1, az], 0.15, SKY_PAL.steelDark, BUCKET.MATTE);
      if (i > 0) {
        addStrut(b, [ax0, ay0, az], [ax0, deckY(ax0) - 0.18, az], 0.085, SKY_PAL.steelMid, BUCKET.MATTE);
      }
    }
  }

  // 4) North Ridge Panoramic Observation Shelter & Map Gallery (x: -9.2..+9.2, z: -9.2..-6.7, peak = 4.40 m)
  // Matches coll [-9.5, 9.5, -9.5, -6.5, 4.4] cleanly!
  addBox(b, -9.2, 9.2, 0.64, 0.90, -9.2, -6.7, SKY_PAL.graniteDark, BUCKET.MATTE);
  // North windbreak granite wall along z = -9.1..-8.65
  addBox(b, -9.0, 9.0, 0.90, 3.45, -9.10, -8.65, SKY_PAL.basaltMid, BUCKET.MATTE);
  const northRoof = addClosedGableRoofX(b, {
    x0: -9.4, x1: 9.4, z0: -9.45, z1: -6.55,
    eaveY: 3.48, peakY: 4.40, thickness: 0.24,
    slopeHexA: SKY_PAL.roofSlate, slopeHexB: SKY_PAL.roofZinc,
    soffitHex: SKY_PAL.cedarDark, fasciaHex: SKY_PAL.timberFrame,
    gable: { wx0: -9.0, wx1: 9.0, wz0: -9.05, wz1: -6.85, wallTopY: 3.45, hex: SKY_PAL.cedarMid },
  });
  for (const cx of [-8.8, 0.0, 8.8]) {
    addPillar(b, cx - 0.12, cx + 0.12, 0.90, northRoof.topY(-6.73) - 0.03, -6.97, -6.73, SKY_PAL.timberFrame, BUCKET.MATTE);
    addPillar(b, cx - 0.12, cx + 0.12, 0.90, northRoof.topY(-8.97) - 0.03, -8.97, -8.73, SKY_PAL.timberFrame, BUCKET.MATTE);
  }
  // Built-in cedar resting bench & warm soffit lantern inside ridge shelter
  addBox(b, -7.8, -1.8, 0.90, 1.38, -8.62, -7.95, SKY_PAL.cedarLight, BUCKET.MATTE);
  addBox(b, 1.8, 7.8, 0.90, 1.38, -8.62, -7.95, SKY_PAL.cedarLight, BUCKET.MATTE);
  const nMidZ = -8.0;
  for (const lx of [-4.8, 4.8]) {
    addPillar(b, lx - 0.08, lx + 0.08, 3.68, northRoof.topY(nMidZ + 0.08) - 0.03, nMidZ - 0.08, nMidZ + 0.08, SKY_PAL.steelDark, BUCKET.MATTE);
    addBox(b, lx - 0.32, lx + 0.32, 3.52, 3.70, nMidZ - 0.22, nMidZ + 0.22, SKY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
    addBox(b, lx - 0.25, lx + 0.25, 3.38, 3.53, nMidZ - 0.16, nMidZ + 0.16, SKY_PAL.glowAmber, BUCKET.GLOW, { top: false, bottom: true });
  }

  // 5) South Panoramic Ridge Promenade: Wooden Guardrails, Interpretive Map Board, Binocular, Pines & Lanterns
  for (let i = 0; i <= 5; i++) {
    const rx = -19.2 + i * 7.68;
    addPillar(b, rx - 0.06, rx + 0.06, 0.64, 1.66, 11.75, 11.87, SKY_PAL.timberFrame, BUCKET.MATTE);
  }
  addBox(b, -19.28, 19.28, 1.66, 1.76, 11.72, 11.90, SKY_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  addBox(b, -19.16, 19.16, 1.16, 1.24, 11.775, 11.845, SKY_PAL.cedarDark, BUCKET.MATTE, { bottom: true });

  addInterpretiveBoard(b, { x: 0.0, z: 7.4, y: 0.64, ry: 0.0, accentHex: SKY_PAL.signGreen });
  addViewingBinocular(b, { x: 0.0, z: 10.9, y: 0.64, ry: 0.0 });
  addTrailBench(b, { x: -7.8, z: 8.6, y: 0.64, ry: Math.PI, length: 2.3, style: 'timber' });
  addTrailBench(b, { x: 7.8, z: 8.6, y: 0.64, ry: Math.PI, length: 2.3, style: 'granite' });

  // Grounded Korean mountain red pines
  addGroundedPine(b, { x: -18.2, z: -9.8, y: 0.64, scale: 1.02, leanX: 0.48, leanZ: 0.30, seed: 10313, planterStyle: 'rock' });
  addGroundedPine(b, { x: 18.2, z: -9.8, y: 0.64, scale: 0.96, leanX: -0.44, leanZ: 0.28, seed: 10329, planterStyle: 'rock' });

  for (const [lx, lz] of [
    [-11.0, 9.8], [11.0, 9.8], [-11.0, -10.4], [11.0, -10.4],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 0.64, height: 1.10, bodyHex: SKY_PAL.basaltDark });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  suspension: {
    id: 'shared-kr-suspension-bridge',
    prefix: 'kr_suspension_bridge',
    name: 'Korean Lake and Valley Suspension Bridge Portal Towers and Deck Archetype (한국 호수 계곡 현수 출렁다리 입구탑과 데크 아키타입)',
    origin: [126.80215, 36.64088],
    exR: 22,
    tcR: 24,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.30,
    treePrefix: '출렁다리',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean lake and valley suspension bridges with stepped lakeside basalt-and-concrete abutment terraces and deep skirt (-6.5 m), unoccluded water channel, twin sculpted steel-cable suspension pylons (16.0 m) with crimson accents and glowing finials, cambered timber-and-glass-grate bridge deck with exact parabolic cables and vertical suspender rods, lakeside shaded viewing galleries with ticketing kiosk, interpretive board, benches, trailhead lanterns, and grounded waterside pines (est, approxFacade, approxDims).',
    build: buildSuspensionBridge,
    makeBaseColl: (h) => [
      [-18.0, -10.0, -6.5, 6.5, +h.toFixed(2)],
      [10.0, 18.0, -6.5, 6.5, +h.toFixed(2)],
      [-10.0, 10.0, -8.5, -5.5, 4.2],
      [-10.0, 10.0, 5.5, 8.5, 4.2],
    ],
  },
  coastal: {
    id: 'shared-kr-coastal-skywalk',
    prefix: 'kr_coastal_skywalk',
    name: 'Korean Coastal Cliff Glass Skywalk Observatory Archetype (한국 해안 절벽 유리 스카이워크 전망대 아키타입)',
    origin: [129.12395, 35.10176],
    exR: 21,
    tcR: 23,
    near: 1600,
    pre: 320,
    ev: 640,
    emissiveNight: 1.30,
    treePrefix: '해안스카이워크',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean coastal cliff glass skywalks with granite-and-basalt retaining bastion and deep coastal skirt (-6.5 m), unoccluded turquoise surf cove and sea stacks, cantilevered horseshoe pale-cyan glass skywalk loop supported by sweeping white steel trusses with warm railing beacon strips, coastal visitor and shoe-cover kiosk crowned by an 11.2 m wind-sail canopy and mast, rear cliff anchor portal, east coastal stone shelter, viewing binoculars, interpretive board, benches, and wind-sculpted coastal black pines (est, approxFacade, approxDims).',
    build: buildCoastalSkywalk,
    makeBaseColl: (h) => [
      [-16.5, -5.5, -9.5, 2.5, +h.toFixed(2)],
      [6.5, 16.5, -9.5, -2.5, 5.4],
      [-6.0, 6.0, -10.5, -6.5, 6.2],
    ],
  },
  mountain: {
    id: 'shared-kr-mountain-cloudbridge',
    prefix: 'kr_mountain_cloudbridge',
    name: 'Korean Mountain Cloud Bridge and Ridge Observation Shelter Archetype (한국 산악 구름다리 전망쉼터 아키타입)',
    origin: [128.34665, 36.9693],
    exR: 22,
    tcR: 24,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.25,
    treePrefix: '산악구름다리',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean mountain ridge cloud bridges and cliff skywalk shelters with extra-deep ridge rock-and-concrete skirt (-7.0 m), unoccluded mountain ravine floor, twin timber-clad steel portal towers (13.8 m and 11.4 m) with watertight pitched roofs and hanging amber lanterns, cambered timber-and-steel cloud bridge supported by underslung parabolic steel arch trusses and overhead suspension cables, north ridge observation rest gallery, interpretive ridge map board, viewing binoculars, wooden guardrails, and grounded Korean red pines (est, approxFacade, approxDims).',
    build: buildMountainCloudbridge,
    makeBaseColl: (h) => [
      [-17.5, -9.5, -7.5, 4.5, +h.toFixed(2)],
      [9.5, 17.5, -7.5, 4.5, 11.4],
      [-9.5, 9.5, -9.5, -6.5, 4.4],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Korean Suspension Bridges, Coastal Skywalks & Mountain Bridges
// (6 suspension, 6 coastal, 6 mountain)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const SKYWALK_BRIDGE_SITES = [
  {
    id: 'sky-paju-majang-bridge',
    variant: 'suspension',
    name: '파주 마장호수 출렁다리',
    enName: 'Paju Majang Lake Suspension Bridge',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.78516,
    lon: 126.91095,
    scale: 1.02,
    ry: 0.45,
    tcLabel: '출렁다리 파주 마장호수 출렁다리',
  },
  {
    id: 'sky-nonsan-tapjeong-bridge',
    variant: 'suspension',
    name: '논산 탑정호 출렁다리',
    enName: 'Nonsan Tapjeong Lake Suspension Bridge',
    gu: '충남 논산시',
    enGu: 'Nonsan, Chungnam',
    lat: 36.1769,
    lon: 127.1774,
    scale: 1.05,
    ry: 0.2,
    tcLabel: '출렁다리 논산 탑정호 출렁다리',
  },
  {
    id: 'sky-yesan-yedang-bridge',
    variant: 'suspension',
    name: '예산 예당호 출렁다리',
    enName: 'Yesan Yedang Lake Suspension Bridge',
    gu: '충남 예산군',
    enGu: 'Yesan, Chungnam',
    lat: 36.64088,
    lon: 126.80215,
    scale: 1.06,
    ry: 0.65,
    tcLabel: '출렁다리 예산 예당호 출렁다리',
  },
  {
    id: 'sky-cheongyang-cheonjang-bridge',
    variant: 'suspension',
    name: '청양 천장호 출렁다리',
    enName: 'Cheongyang Cheonjang Lake Suspension Bridge',
    gu: '충남 청양군',
    enGu: 'Cheongyang, Chungnam',
    lat: 36.4145,
    lon: 126.92089,
    scale: 1.0,
    ry: 1.1,
    tcLabel: '출렁다리 청양 천장호 출렁다리',
  },
  {
    id: 'sky-imsil-okjeong-bridge',
    variant: 'suspension',
    name: '임실 옥정호 출렁다리',
    enName: 'Imsil Okjeong Lake Suspension Bridge',
    gu: '전북 임실군',
    enGu: 'Imsil, Jeonbuk',
    lat: 35.61382,
    lon: 127.13786,
    scale: 1.04,
    ry: 0.85,
    tcLabel: '출렁다리 임실 옥정호 출렁다리',
  },
  {
    id: 'sky-goesan-yeonhahyeop-bridge',
    variant: 'suspension',
    name: '괴산 산막이 연하협구름다리',
    enName: 'Goesan Sanmagi Yeonhahyeop Suspension Bridge',
    gu: '충북 괴산군',
    enGu: 'Goesan, Chungbuk',
    lat: 36.75873,
    lon: 127.85272,
    scale: 1.0,
    ry: 1.3,
    tcLabel: '출렁다리 괴산 산막이 연하협구름다리',
  },
  {
    id: 'sky-busan-oryukdo',
    variant: 'coastal',
    name: '부산 오륙도 스카이워크',
    enName: 'Busan Oryukdo Skywalk',
    gu: '부산 남구',
    enGu: 'Nam-gu, Busan',
    lat: 35.10176,
    lon: 129.12395,
    scale: 1.04,
    ry: 1.2,
    tcLabel: '해안스카이워크 부산 오륙도 스카이워크',
  },
  {
    id: 'sky-busan-cheongsapo',
    variant: 'coastal',
    name: '부산 청사포 다릿돌전망대',
    enName: 'Busan Cheongsapo Daritdol Observatory',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1636,
    lon: 129.1973,
    scale: 1.02,
    ry: 0.9,
    tcLabel: '해안스카이워크 부산 청사포 다릿돌전망대',
  },
  {
    id: 'sky-pohang-igari-anchor',
    variant: 'coastal',
    name: '포항 이가리닻전망대',
    enName: 'Pohang Igari Anchor Observatory',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.18976,
    lon: 129.37953,
    scale: 1.03,
    ry: 0.7,
    tcLabel: '해안스카이워크 포항 이가리닻전망대',
  },
  {
    id: 'sky-uljin-deunggisan',
    variant: 'coastal',
    name: '울진 등기산스카이워크',
    enName: 'Uljin Deunggisan Skywalk',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 36.6788,
    lon: 129.4573,
    scale: 1.04,
    ry: 0.8,
    tcLabel: '해안스카이워크 울진 등기산스카이워크',
  },
  {
    id: 'sky-donghae-dozzaebigol',
    variant: 'coastal',
    name: '동해 도째비골스카이밸리',
    enName: 'Donghae Dozzaebigol Sky Valley',
    gu: '강원 동해시',
    enGu: 'Donghae, Gangwon',
    lat: 37.5564,
    lon: 129.11369,
    scale: 1.02,
    ry: 0.6,
    tcLabel: '해안스카이워크 동해 도째비골스카이밸리',
  },
  {
    id: 'sky-yeongdeok-samsa-walk',
    variant: 'coastal',
    name: '영덕 삼사해상산책로',
    enName: 'Yeongdeok Samsa Marine Walk',
    gu: '경북 영덕군',
    enGu: 'Yeongdeok, Gyeongbuk',
    lat: 36.3422,
    lon: 129.3835,
    scale: 1.0,
    ry: 0.95,
    tcLabel: '해안스카이워크 영덕 삼사해상산책로',
  },
  {
    id: 'sky-paju-gamaksan-bridge',
    variant: 'mountain',
    name: '파주 감악산 출렁다리',
    enName: 'Paju Gamaksan Suspension Bridge',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.95182,
    lon: 126.95592,
    scale: 1.02,
    ry: 0.5,
    tcLabel: '산악구름다리 파주 감악산 출렁다리',
  },
  {
    id: 'sky-sunchang-chaegyesan-bridge',
    variant: 'mountain',
    name: '순창 채계산 출렁다리',
    enName: 'Sunchang Chaegyesan Suspension Bridge',
    gu: '전북 순창군',
    enGu: 'Sunchang, Jeonbuk',
    lat: 35.3886,
    lon: 127.2096,
    scale: 1.04,
    ry: 0.35,
    tcLabel: '산악구름다리 순창 채계산 출렁다리',
  },
  {
    id: 'sky-danyang-mancheonha',
    variant: 'mountain',
    name: '단양 만천하스카이워크',
    enName: 'Danyang Mancheonha Skywalk',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 36.9693,
    lon: 128.34665,
    scale: 1.06,
    ry: 1.4,
    tcLabel: '산악구름다리 단양 만천하스카이워크',
  },
  {
    id: 'sky-jeongseon-byeongbangchi',
    variant: 'mountain',
    name: '정선 병방치스카이워크',
    enName: 'Jeongseon Byeongbangchi Skywalk',
    gu: '강원 정선군',
    enGu: 'Jeongseon, Gangwon',
    lat: 37.36871,
    lon: 128.63872,
    scale: 1.04,
    ry: 1.6,
    tcLabel: '산악구름다리 정선 병방치스카이워크',
  },
  {
    id: 'sky-busan-songdo-yonggung',
    variant: 'mountain',
    name: '부산 송도 용궁구름다리',
    enName: 'Busan Songdo Yonggung Cloud Bridge',
    gu: '부산 서구',
    enGu: 'Seo-gu, Busan',
    lat: 35.0619,
    lon: 129.02255,
    scale: 1.02,
    ry: 1.85,
    tcLabel: '산악구름다리 부산 송도 용궁구름다리',
  },
  {
    id: 'sky-changwon-jeodo-bridge',
    variant: 'mountain',
    name: '창원 저도 연륙교 전망대',
    enName: 'Changwon Jeodo Yeonnyukgyo Skywalk',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.0694,
    lon: 128.58815,
    scale: 1.02,
    ry: 2.1,
    tcLabel: '산악구름다리 창원 저도 연륙교 전망대',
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
  const ownIds = new Set(SKYWALK_BRIDGE_SITES.map(s => s.id));
  const ownNames = new Set(SKYWALK_BRIDGE_SITES.map(s => s.name));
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
  for (const s of SKYWALK_BRIDGE_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 18 resolved sites in batches of 6.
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
      category: 'skywalk-bridge',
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
      h: scaledH,
      exR: exclusionRadius,
      nearestM: Math.round(s.nearestDist),
      nudgedM: s.nudgedM,
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/skywalks-bridges.json');
  const catalogDoc = {
    catalog: 'reusable-kr-skywalks-bridges',
    batch: 'reusable-kr-skywalks-bridges',
    testFile: 'tests/reusable-kr-skywalks-bridges.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-skywalks-bridges] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-skywalks-bridges] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/skywalks-bridges.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
