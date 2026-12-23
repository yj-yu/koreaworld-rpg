// Generator for 3 reusable Korean Natural Caves, Waterfalls, and Columnar Cliff
// Observatory GLB archetypes plus a declarative 16-site nationwide placement
// catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-natural-cave-entry.glb
//   - public/models/heroes/shared-kr-waterfall-deck.glb
//   - public/models/heroes/shared-kr-columnar-cliff-deck.glb
//   - contributions/assets/shared-kr-{natural-cave-entry,waterfall-deck,columnar-cliff-deck}.json
//   - scripts/regional-landmarks/reusable/caves-waterfalls.json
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
  addOctagonalRoof,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_caves_waterfalls');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Karst, Gorge, and Volcanic Basalt Palette (Strict 2 Draw Calls)
// ============================================================================

const GEO_PAL = Object.freeze({
  // Limestone & karst strata
  limeLight: '#c4bdb0',
  limeMid: '#a69e90',
  limeDark: '#857d70',
  limeShadow: '#645e55',
  caveRecess: '#1d2024',
  caveDeep: '#121418',
  // Granite & masonry piers
  graniteLight: '#c6c0b6',
  graniteMid: '#a39d92',
  graniteDark: '#7b766d',
  // Volcanic columnar basalt (Jeju & Hantangang)
  basaltLight: '#5a6069',
  basaltMid: '#434952',
  basaltDark: '#2f343b',
  basaltDeep: '#22262c',
  // Cedar timber decks, bridges & shelters
  cedarLight: '#bc8852',
  cedarMid: '#966335',
  cedarDark: '#6b4422',
  timberFrame: '#4d321c',
  // Structural steel, zinc roofs & helmet accents
  steelDark: '#262d35',
  steelMid: '#4c5763',
  steelLight: '#85929f',
  roofSlate: '#333d48',
  roofZinc: '#414d5a',
  helmetYellow: '#d9a92a',
  helmetOrange: '#d46427',
  signGreen: '#2c5e4a',
  // Glazing & karst/gorge/coastal water (in BUCKET.MATTE so drawCalls === 2)
  glassSky: '#4f7f99',
  glassMid: '#37627a',
  waterDeep: '#174857',
  waterMid: '#236678',
  waterShallow: '#358596',
  waterFoam: '#c8dce0',
  mossDark: '#3b5431',
  mossMid: '#516d3e',
  // Warm trailhead, cave uplight & deck glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowSoft: '#f8e6b4',
  glowAmber: '#f7c96e',
  glowCave: '#ffcf78',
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
 * Grounded cedar/granite trailhead resting bench.
 */
function addTrailBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.24, 0.24, GEO_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.30, 0.30, GEO_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.22, 0.22, GEO_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.80, -0.30, -0.22, GEO_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.21, 0.21, GEO_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.78, -0.22, -0.15, GEO_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Grounded trailhead stone/steel lantern bollard (glow chamber enclosed solidly).
 */
function addTrailLanternBollard(b, { x = 0, z = 0, y = 0, height = 1.12, bodyHex = GEO_PAL.basaltDark } = {}) {
  const h = height;
  addBox(b, x - 0.16, x + 0.16, y, y + 0.12, z - 0.16, z + 0.16, GEO_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.10, x + 0.10, y + 0.12, y + h - 0.28, z - 0.10, z + 0.10, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.09, x + 0.09, y + h - 0.28, y + h - 0.06, z - 0.09, z + 0.09, GEO_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.14, x + 0.14, y + h - 0.06, y + h, z - 0.14, z + 0.14, GEO_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded Korean mountain/coastal pine.
 * Main trunk penetrates deeply into apex needle pad, and every lateral pad
 * receives an explicit branch strut into its center (zero floating canopies).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.95,
  leanX = 0.45, leanZ = 0.22, seed = 1,
  planterStyle = 'rock',
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (planterStyle === 'basalt') {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 0.52, r0: 1.52 * Math.min(1, s + 0.1), r1: 1.44 * Math.min(1, s + 0.1), sides: 6, hex: GEO_PAL.basaltMid, altHex: GEO_PAL.basaltDark });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.52, y1: y + 0.62, r0: 1.24 * Math.min(1, s + 0.1), r1: 1.16 * Math.min(1, s + 0.1), sides: 6, hex: GEO_PAL.mossDark });
    by = y + 0.56;
  } else if (planterStyle === 'granite') {
    const hw = 1.32 * Math.min(1, s + 0.1);
    addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, GEO_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.44, y + 0.54, z - hw + 0.16, z + hw - 0.16, GEO_PAL.mossDark, BUCKET.MATTE);
    by = y + 0.48;
  } else {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.12, y1: y + 0.24 * s, r0: 0.78 * s, r1: 0.46 * s, sides: 6, hex: GEO_PAL.limeDark });
    by = y + 0.16 * s;
  }

  const p0 = [x, by - 0.14 * s, z];
  const p1 = [x + leanX * 0.46 * s, by + 1.92 * s, z + leanZ * 0.46 * s];
  const p2 = [x + leanX * 0.94 * s, by + 3.55 * s, z + leanZ * 0.88 * s];
  const pCrown = [x + leanX * 1.08 * s, by + 4.35 * s, z + leanZ * 1.00 * s];
  addStrut(b, p0, p1, 0.21 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1, p2, 0.16 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2, pCrown, 0.12 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.10 * s,
    z: pCrown[2],
    rx: 1.92 * s,
    ry: 0.66 * s,
    rz: 1.76 * s,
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
    { from: p1, dx: 1.32, dy: 1.22, dz: 0.58, rx: 1.48, ry: 0.52, rz: 1.36 },
    { from: p2, dx: -1.18, dy: 0.40, dz: -0.54, rx: 1.38, ry: 0.48, rz: 1.30 },
  ];
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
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

/**
 * Unbranded geology / park interpretive signboard on grounded stone footing.
 */
function addGeoSignboard(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.30, 1.30, y, y + 0.24, -0.34, 0.34, GEO_PAL.graniteDark, BUCKET.MATTE);
  for (const sx of [-0.95, 0.95]) {
    addLocalBox(b, xf, sx - 0.08, sx + 0.08, y + 0.24, y + 2.38, -0.09, 0.09, GEO_PAL.timberFrame, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -1.10, 1.10, y + 1.05, y + 2.22, -0.07, 0.07, GEO_PAL.steelDark, BUCKET.MATTE);
  // Subtle map display face offset +0.025 m proud on +Z front, inset cleanly inside timber posts
  b.pushQuad(BUCKET.MATTE, xf(-0.84, y + 1.16, 0.095), xf(0.84, y + 1.16, 0.095), xf(0.84, y + 2.10, 0.095), xf(-0.84, y + 2.10, 0.095), GEO_PAL.signGreen);
  // Protective cedar canopy cap over board with mounted soffit glow strip
  addLocalBox(b, xf, -1.26, 1.26, y + 2.38, y + 2.58, -0.32, 0.38, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  b.pushQuad(BUCKET.GLOW, xf(-0.88, y + 2.36, 0.10), xf(0.88, y + 2.36, 0.10), xf(0.88, y + 2.36, 0.26), xf(-0.88, y + 2.36, 0.26), GEO_PAL.glowSoft);
}

/**
 * Grounded coastal/gorge viewing binocular pedestal.
 */
function addViewingBinocular(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 0.12, r0: 0.24, r1: 0.20, sides: 6, hex: GEO_PAL.steelDark });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.12, y1: y + 1.32, r0: 0.07, r1: 0.055, sides: 6, hex: GEO_PAL.steelLight, capTop: false });
  addLocalBox(b, xf, -0.18, 0.18, y + 1.32, y + 1.50, -0.22, 0.16, GEO_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  // Twin optical barrels pointing toward -Z overlook
  addLocalBox(b, xf, -0.15, -0.04, y + 1.35, y + 1.47, -0.38, -0.22, GEO_PAL.steelLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, 0.04, 0.15, y + 1.35, y + 1.47, -0.38, -0.22, GEO_PAL.steelLight, BUCKET.MATTE, { bottom: true });
}

// ============================================================================
// Archetype 1: Limestone/Lava Natural Cave Arch Portal & Ticket Plaza
// (36.0 x 26.0 x 13.50 m, deep skirt minY = -6.5 m, unoccluded karst stream!)
// ============================================================================
function buildNaturalCaveEntry() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9701,
  });

  // 1) Deep Karst Terrain Plinth Skirt (topSurface: false so recessed karst stream channel is 100% unoccluded!)
  // Base footprint: 36.0 x 26.0 m (x: -18..+18, z: -13..+13), minY = -6.50 m.
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -12.4, z1: 12.4,
    topY: -0.60,
    skirtDepth: 5.90,
    topHex: GEO_PAL.graniteMid,
    sideHex: GEO_PAL.limeShadow,
    copingHex: GEO_PAL.graniteDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded recessed karst spring stream running E-W across front plaza (z: +8.40..+11.20)
  b.pushQuad(BUCKET.MATTE, [-17.45, -0.58, 11.22], [17.45, -0.58, 11.22], [17.45, -0.58, 8.38], [-17.45, -0.58, 8.38], GEO_PAL.waterDeep);
  b.pushQuad(BUCKET.MATTE, [-16.8, -0.555, 10.65], [16.8, -0.555, 10.65], [16.8, -0.555, 8.95], [-16.8, -0.555, 8.95], GEO_PAL.waterShallow);

  // Rear Main Stone Approach Terrace (z: -12.45..+8.40, y: -0.60..+0.08)
  addBox(b, -17.45, 17.45, -0.60, 0.08, -12.45, 8.40, GEO_PAL.graniteMid, BUCKET.MATTE);
  // Front Arrival Apron South of Karst Stream (z: +11.20..+12.45, y: -0.60..+0.08)
  addBox(b, -17.45, 17.45, -0.60, 0.08, 11.20, 12.45, GEO_PAL.graniteMid, BUCKET.MATTE);
  // Dressed granite stream retaining curbs along north & south banks
  addBox(b, -17.42, 17.42, 0.08, 0.20, 8.12, 8.42, GEO_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -17.42, 17.42, 0.08, 0.20, 11.18, 11.48, GEO_PAL.graniteLight, BUCKET.MATTE);

  // Flagstone central approach plaza leading into cave mouth (offset +0.025 m above terrace)
  b.pushQuad(BUCKET.MATTE, [-3.6, 0.105, 8.08], [3.6, 0.105, 8.08], [3.6, 0.105, -1.80], [-3.6, 0.105, -1.80], GEO_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-7.2, 0.102, 7.60], [-3.65, 0.102, 7.60], [-3.65, 0.102, 2.00], [-7.2, 0.102, 2.00], GEO_PAL.limeLight);

  // Karst boulders resting in stream banks (well clear of central footbridge)
  for (const [rx, rz, rr, rh] of [
    [-12.8, 9.6, 0.85, 0.72], [-7.4, 10.1, 0.70, 0.58], [6.4, 9.5, 0.92, 0.78], [12.6, 10.0, 0.76, 0.64],
  ]) {
    addPolyFrustum(b, { cx: rx, cz: rz, y0: -0.60, y1: -0.60 + rh, r0: rr, r1: rr * 0.58, sides: 6, hex: GEO_PAL.limeDark, altHex: GEO_PAL.limeShadow });
  }

  // 2) Timber Footbridge over Karst Stream Channel (x: -2.6..+2.6, z: +8.25..+11.35)
  addBox(b, -2.65, 2.65, 0.08, 0.24, 8.16, 8.48, GEO_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.65, 2.65, 0.08, 0.24, 11.12, 11.44, GEO_PAL.graniteDark, BUCKET.MATTE);
  // Cedar timber deck & dark side stringers
  addBox(b, -2.55, 2.55, 0.24, 0.36, 8.32, 11.28, GEO_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addBox(b, -2.62, -2.46, 0.16, 0.42, 8.30, 11.30, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  addBox(b, 2.46, 2.62, 0.16, 0.42, 8.30, 11.30, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  // Bridge timber railing posts (terminating cleanly below top rail) & side rails
  for (const sx of [-1, 1]) {
    const rx = sx * 2.54;
    for (const rz of [8.48, 9.80, 11.12]) {
      addPillar(b, rx - 0.06, rx + 0.06, 0.42, 1.18, rz - 0.06, rz + 0.06, GEO_PAL.timberFrame, BUCKET.MATTE);
    }
    addBox(b, rx - 0.08, rx + 0.08, 1.18, 1.28, 8.40, 11.20, GEO_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
    addBox(b, rx - 0.05, rx + 0.05, 0.74, 0.82, 8.54, 11.06, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  }

  // 3) Layered Limestone/Basalt Karst Rock Outcrop Massing Framing Recessed Cave Arch
  // West rock cliff massif (x: -16.0..-3.5, z: -11.5..-1.8, rising in stepped strata up to 12.6 m)
  addTaperedBox(b, -16.0, -3.52, -11.50, -1.80, -15.2, -3.52, -11.20, -2.20, 0.08, 4.40, GEO_PAL.limeDark, true, BUCKET.MATTE);
  addTaperedBox(b, -15.0, -3.52, -11.10, -2.35, -13.6, -3.52, -10.70, -3.10, 4.40, 8.40, GEO_PAL.limeMid, true, BUCKET.MATTE);
  addTaperedBox(b, -13.2, -3.80, -10.50, -3.30, -11.0, -4.40, -9.90, -4.40, 8.40, 11.90, GEO_PAL.limeLight, true, BUCKET.MATTE);
  // Secondary rocky outcrop boulder spur on SW flank
  addTaperedBox(b, -15.8, -11.2, -4.20, -0.45, -14.8, -11.8, -3.90, -1.10, 0.08, 2.85, GEO_PAL.limeShadow, true, BUCKET.MATTE);

  // East rock cliff massif (x: +3.5..+16.0, z: -11.5..-1.8, rising in stepped strata up to 12.8 m)
  addTaperedBox(b, 3.52, 16.0, -11.50, -1.80, 3.52, 15.2, -11.20, -2.20, 0.08, 4.60, GEO_PAL.limeDark, true, BUCKET.MATTE);
  addTaperedBox(b, 3.52, 15.0, -11.10, -2.35, 3.52, 13.4, -10.60, -3.15, 4.60, 8.70, GEO_PAL.limeMid, true, BUCKET.MATTE);
  addTaperedBox(b, 3.80, 12.9, -10.40, -3.35, 4.40, 10.6, -9.80, -4.55, 8.70, 12.20, GEO_PAL.limeLight, true, BUCKET.MATTE);
  // Secondary stepped karst rock spur on SE flank
  addTaperedBox(b, 10.8, 15.8, -4.10, -0.35, 11.4, 14.9, -3.80, -1.05, 0.08, 3.15, GEO_PAL.limeShadow, true, BUCKET.MATTE);

  // Rear solid cave rock enclosure behind recess (x: -4.4..+4.4, z: -11.54..-8.22, y: 0.08..11.95, clear of flanking cliff rear faces)
  addTaperedBox(b, -4.40, 4.40, -11.54, -8.22, -4.10, 4.10, -11.24, -8.22, 0.08, 11.95, GEO_PAL.limeShadow, true, BUCKET.MATTE);

  // Upper Central Limestone Crown Ridge over the Cave Arch (peaking cleanly at y = 13.50 m)
  addTaperedBox(b, -5.20, 5.20, -10.90, -2.40, -4.30, 4.30, -10.20, -3.20, 8.20, 11.80, GEO_PAL.limeMid, true, BUCKET.MATTE);
  addTaperedBox(b, -4.10, 4.10, -9.90, -3.50, -2.60, 2.60, -9.00, -4.60, 11.80, 13.50, GEO_PAL.limeLight, true, BUCKET.MATTE);

  // 4) Recessed Arched Cave Mouth Interior & Spandrel Face (Exact Outward/Into-Cave Normals!)
  const archSegs = 8;
  const archRX = 3.50;
  const archRY = 4.65;
  const archSpringY = 1.65;
  const zFront = -1.80;
  const zBack = -8.20;
  const browY = 8.20;

  // Lower vertical inner cave tunnel walls below arch spring line (y: 0.08..1.65)
  // East wall at x = +3.50 facing -X (inward into cave): z0=zBack..z1=zFront
  b.pushQuad(BUCKET.MATTE, [archRX, 0.08, zBack], [archRX, 0.08, zFront], [archRX, archSpringY, zFront], [archRX, archSpringY, zBack], GEO_PAL.caveRecess);
  // West wall at x = -3.50 facing +X (inward into cave): z1=zFront..z0=zBack
  b.pushQuad(BUCKET.MATTE, [-archRX, 0.08, zFront], [-archRX, 0.08, zBack], [-archRX, archSpringY, zBack], [-archRX, archSpringY, zFront], GEO_PAL.caveRecess);

  // Deep dark back cave face at z = -8.20 facing +Z (toward viewer)
  b.pushQuad(BUCKET.MATTE, [-archRX, 0.08, zBack], [archRX, 0.08, zBack], [archRX, archSpringY + archRY, zBack], [-archRX, archSpringY + archRY, zBack], GEO_PAL.caveDeep);

  // Segmented Arch Barrel Vault + Front Spandrel Rock Wall + Steel Safety Arch Collar
  const archPts = [];
  for (let i = 0; i <= archSegs; i++) {
    const th = (i / archSegs) * Math.PI;
    archPts.push([Math.cos(th) * archRX, archSpringY + Math.sin(th) * archRY]);
  }
  for (let i = 0; i < archSegs; i++) {
    const [x0, y0] = archPts[i];
    const [x1, y1] = archPts[i + 1];
    const a0 = [x0, y0, zFront];
    const a1 = [x1, y1, zFront];
    const b1 = [x1, y1, zBack];
    const b0 = [x0, y0, zBack];
    // Interior cave arch ceiling: (a1 - a0) x (b1 - a0) points strictly INWARD toward tunnel center!
    b.pushQuad(BUCKET.MATTE, a0, a1, b1, b0, i % 2 === 0 ? GEO_PAL.caveRecess : GEO_PAL.basaltDeep);

    // Front limestone rock brow spandrel at zFront facing +Z (x0 > x1 for all segments on [0, PI])
    b.pushQuad(BUCKET.MATTE, [x1, y1, zFront], [x0, y0, zFront], [x0, browY, zFront], [x1, browY, zFront], GEO_PAL.limeDark);

    // Steel safety arch collar ribs framing the entrance and mid-tunnel
    addStrut(b, [x0 * 0.96, y0 - 0.06, zFront + 0.08], [x1 * 0.96, y1 - 0.06, zFront + 0.08], 0.14, GEO_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [x0 * 0.96, y0 - 0.06, zFront - 2.40], [x1 * 0.96, y1 - 0.06, zFront - 2.40], 0.11, GEO_PAL.steelMid, BUCKET.MATTE);

    // Warm recessed cave arch safety light bars tucked directly inside upper steel safety collar
    if (i >= 2 && i <= 5) {
      addStrut(b, [x0 * 0.91, y0 - 0.24, zFront + 0.04], [x1 * 0.91, y1 - 0.24, zFront + 0.04], 0.055, GEO_PAL.glowCave, BUCKET.GLOW);
    }
  }

  // Cave floor walkway & steel safety handrails extending into the cavern recess
  b.pushQuad(BUCKET.MATTE, [-2.25, 0.11, zFront], [2.25, 0.11, zFront], [2.25, 0.11, zBack + 0.15], [-2.25, 0.11, zBack + 0.15], GEO_PAL.basaltMid);
  for (const sx of [-1, 1]) {
    const hx = sx * 2.28;
    for (const hz of [-2.1, -4.6, -7.2]) {
      addPillar(b, hx - 0.045, hx + 0.045, 0.08, 0.98, hz - 0.045, hz + 0.045, GEO_PAL.steelLight, BUCKET.MATTE);
    }
    addBox(b, hx - 0.055, hx + 0.055, 0.98, 1.06, -7.28, -2.02, GEO_PAL.steelLight, BUCKET.MATTE, { bottom: true });
  }

  // Grounded recessed cave-mouth uplights (solid steel housing + glowing top lens, 0 floating!)
  for (const sx of [-1, 1]) {
    for (const uz of [-1.25, -3.40]) {
      const ux = sx * 2.95;
      addBox(b, ux - 0.24, ux + 0.24, 0.08, 0.34, uz - 0.24, uz + 0.24, GEO_PAL.steelDark, BUCKET.MATTE);
      addBox(b, ux - 0.16, ux + 0.16, 0.34, 0.42, uz - 0.16, uz + 0.16, GEO_PAL.glowAmber, BUCKET.GLOW);
    }
  }

  // Natural karst stalagmite columns & portal rock accents flanking cave mouth
  addPolyFrustum(b, { cx: -4.2, cz: -1.4, y0: 0.08, y1: 2.35, r0: 0.65, r1: 0.28, sides: 6, hex: GEO_PAL.limeMid, altHex: GEO_PAL.limeDark });
  addPolyFrustum(b, { cx: 4.3, cz: -1.35, y0: 0.08, y1: 2.65, r0: 0.72, r1: 0.26, sides: 6, hex: GEO_PAL.limeMid, altHex: GEO_PAL.limeDark });

  // 5) Stone-and-Timber Ticket & Safety Helmet Kiosk (x: -14.3..-7.7, z: +2.2..+7.6, h = 5.15 m)
  addBox(b, -14.3, -7.7, 0.08, 0.36, 2.2, 7.6, GEO_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -14.0, -8.2, 0.36, 1.48, 2.5, 7.2, GEO_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -13.92, -8.28, 1.48, 3.45, 2.58, 7.12, GEO_PAL.cedarMid, BUCKET.MATTE);
  // Warm glowing ticket counter window facing +X toward central plaza (offset +0.03 m proud)
  b.pushQuad(BUCKET.GLOW, [-8.25, 1.56, 6.45], [-8.25, 1.56, 3.25], [-8.25, 2.82, 3.25], [-8.25, 2.82, 6.45], GEO_PAL.glowWarm);
  // Secondary glowing service window facing +Z
  b.pushQuad(BUCKET.GLOW, [-13.15, 1.62, 7.15], [-9.35, 1.62, 7.15], [-9.35, 2.75, 7.15], [-13.15, 2.75, 7.15], GEO_PAL.glowSoft);
  // Sloped dark-slate gable/shed pavilion roof peaking at y = 5.15 m
  const krX0 = -14.55;
  const krX1 = -7.55;
  const krZ0 = 1.95;
  const krZ1 = 7.80;
  const krRidgeX = -11.05;
  const krEaveY = 3.45;
  const krPeakY = 5.15;
  // East slope (+X/+Y outward)
  b.pushQuad(BUCKET.MATTE, [krX1, krEaveY, krZ1], [krX1, krEaveY, krZ0], [krRidgeX, krPeakY, krZ0], [krRidgeX, krPeakY, krZ1], GEO_PAL.roofSlate);
  // West slope (-X/+Y outward)
  b.pushQuad(BUCKET.MATTE, [krX0, krEaveY, krZ0], [krX0, krEaveY, krZ1], [krRidgeX, krPeakY, krZ1], [krRidgeX, krPeakY, krZ0], GEO_PAL.roofZinc);
  // Underside soffits (facing -Y)
  b.pushQuad(BUCKET.MATTE, [krRidgeX, krPeakY - 0.18, krZ1], [krRidgeX, krPeakY - 0.18, krZ0], [krX1, krEaveY - 0.12, krZ0], [krX1, krEaveY - 0.12, krZ1], GEO_PAL.cedarDark);
  b.pushQuad(BUCKET.MATTE, [krRidgeX, krPeakY - 0.18, krZ0], [krRidgeX, krPeakY - 0.18, krZ1], [krX0, krEaveY - 0.12, krZ1], [krX0, krEaveY - 0.12, krZ0], GEO_PAL.cedarDark);
  // Front (+Z) & Rear (-Z) gable triangles
  b.pushTri(BUCKET.MATTE, [-13.92, krEaveY, 7.12], [-8.28, krEaveY, 7.12], [krRidgeX, krPeakY - 0.14, 7.12], GEO_PAL.cedarLight);
  b.pushTri(BUCKET.MATTE, [-8.28, krEaveY, 2.58], [-13.92, krEaveY, 2.58], [krRidgeX, krPeakY - 0.14, 2.58], GEO_PAL.cedarLight);
  // Safety helmet cubby rack beside kiosk east counter
  addBox(b, -8.24, -7.76, 0.36, 1.44, 3.00, 6.70, GEO_PAL.timberFrame, BUCKET.MATTE);
  for (let i = 0; i < 4; i++) {
    const hz = 3.45 + i * 0.92;
    addPolyFrustum(b, { cx: -7.96, cz: hz, y0: 1.44, y1: 1.66, r0: 0.17, r1: 0.11, sides: 6, hex: i % 2 === 0 ? GEO_PAL.helmetYellow : GEO_PAL.helmetOrange });
  }
  // Timber porch posts supporting overhanging east eave (seated inside 12 cm roof/soffit cavity)
  for (const pz of [2.55, 7.15]) {
    addPillar(b, -7.82, -7.66, 0.36, 3.46, pz - 0.08, pz + 0.08, GEO_PAL.timberFrame, BUCKET.MATTE);
  }

  // 6) Geology Signboard, Resting Benches, Grounded Mountain Pines & Trailhead Lanterns
  addGeoSignboard(b, { x: 8.6, z: 3.6, y: 0.08, ry: -0.35 });
  addTrailBench(b, { x: 6.2, z: 6.5, y: 0.08, ry: 0.0, length: 2.3, style: 'timber' });
  addTrailBench(b, { x: 11.4, z: 6.5, y: 0.08, ry: 0.0, length: 2.3, style: 'granite' });
  addGroundedPine(b, { x: -14.4, z: -0.5, y: 0.08, scale: 0.96, leanX: 0.48, leanZ: 0.32, seed: 9717, planterStyle: 'rock' });
  addGroundedPine(b, { x: 13.8, z: 4.4, y: 0.08, scale: 1.02, leanX: -0.45, leanZ: 0.28, seed: 9733, planterStyle: 'granite' });

  for (const [lx, lz] of [
    [-3.4, 7.5], [3.4, 7.5], [-3.4, 1.6], [3.4, 1.6], [-6.8, 7.5], [14.2, 7.5],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 0.08, height: 1.12, bodyHex: GEO_PAL.basaltDark });
  }

  return b;
}

// ============================================================================
// Archetype 2: Scenic Waterfall Gorge Timber Viewing Deck & Hexagonal Pavilion
// (32.0 x 24.0 x 10.50 m, deep gorge skirt minY = -6.5 m, 2 draws)
// ============================================================================
function buildWaterfallDeck() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9801,
  });

  // 1) Deep Valley Gorge Granite Plinth Skirt (topSurface: false so lower gorge pool & boulders show cleanly!)
  // Base footprint: 32.0 x 24.0 m (x: -16..+16, z: -12..+12), minY = -6.50 m.
  addTerrainPlinthSkirt(b, {
    x0: -15.4, x1: 15.4, z0: -11.4, z1: 11.4,
    topY: -0.45,
    skirtDepth: 6.05,
    topHex: GEO_PAL.graniteMid,
    sideHex: GEO_PAL.basaltMid,
    copingHex: GEO_PAL.graniteDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded lower gorge plunge stream along front waterfall-facing edge (-Z: z = -11.45..-1.80)
  b.pushQuad(BUCKET.MATTE, [-15.45, -0.44, -1.78], [15.45, -0.44, -1.78], [15.45, -0.44, -11.45], [-15.45, -0.44, -11.45], GEO_PAL.waterDeep);
  b.pushQuad(BUCKET.MATTE, [-13.5, -0.415, -2.4], [13.5, -0.415, -2.4], [13.5, -0.415, -10.8], [-13.5, -0.415, -10.8], GEO_PAL.waterMid);
  // White waterfall-mist foam apron along far -Z gorge edge
  b.pushQuad(BUCKET.MATTE, [-7.2, -0.39, -9.2], [5.8, -0.39, -9.2], [5.8, -0.39, -11.1], [-7.2, -0.39, -11.1], GEO_PAL.waterFoam);

  // Landward Granite Embankment Terrace (+Z half: z = -1.80..+11.45, y = -0.45..+1.35)
  addBox(b, -15.45, 15.45, -0.45, 1.35, -1.80, 11.45, GEO_PAL.graniteMid, BUCKET.MATTE);
  // Stone coping apron along landward plaza
  addBox(b, -15.2, 15.2, 1.35, 1.48, 2.20, 11.20, GEO_PAL.graniteLight, BUCKET.MATTE);

  // Heavy Granite Masonry Piers supporting the cantilevered timber deck over the gorge
  for (const [px, pz] of [
    [-12.6, -4.6], [-6.2, -4.6], [0.0, -4.6], [6.2, -4.6], [12.4, -4.6],
    [-4.8, -9.4], [2.4, -9.4],
  ]) {
    addTaperedBox(b, px - 0.68, px + 0.68, pz - 0.68, pz + 0.68, px - 0.52, px + 0.52, pz - 0.52, pz + 0.52, -0.48, 1.32, GEO_PAL.graniteDark, false, BUCKET.MATTE);
  }

  // 2) Multi-Tiered Cedar Timber Cantilever Viewing Deck (top at y = 1.56 m)
  // Main upper cedar boardwalk spanning x: -14.8..+14.8, z: -5.80..+2.20
  addBox(b, -14.8, 14.8, 1.32, 1.44, -5.80, 2.20, GEO_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
  addBox(b, -14.75, 14.75, 1.44, 1.56, -5.76, 2.18, GEO_PAL.cedarLight, BUCKET.MATTE);

  // Cantilevered Waterfall Overlook Prow projecting over gorge (x: -5.8..+3.4, z: -10.4..-5.8)
  addBox(b, -5.80, 3.40, 1.32, 1.44, -10.40, -5.80, GEO_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.76, 3.36, 1.44, 1.56, -10.36, -5.80, GEO_PAL.cedarMid, BUCKET.MATTE);
  // Diagonal timber/steel knee braces supporting prow overhang
  for (const bx of [-4.8, -1.2, 2.4]) {
    addStrut(b, [bx, 0.15, -5.2], [bx, 1.34, -8.8], 0.14, GEO_PAL.timberFrame, BUCKET.MATTE);
  }

  // Lower Rock-Terrace Viewpoint on West Gorge Wing (x: -14.2..-6.4, z: -9.8..-5.8, y = +0.26 m)
  addBox(b, -14.2, -6.4, -0.45, 0.26, -9.8, -5.8, GEO_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -13.9, -6.7, 0.26, 0.36, -9.5, -6.0, GEO_PAL.graniteLight, BUCKET.MATTE);
  // 5 Granite Stone Steps descending from upper deck (y = 1.56) down to lower rock terrace (y = 0.36)
  for (let i = 0; i < 5; i++) {
    const sy = 1.56 - (i + 1) * 0.24;
    const sz0 = -5.80 - (i + 1) * 0.42;
    const sz1 = -5.80 - i * 0.42;
    addBox(b, -8.8, -6.6, 0.26, sy + 0.24, sz0, sz1, i % 2 === 0 ? GEO_PAL.graniteLight : GEO_PAL.graniteMid, BUCKET.MATTE);
  }
  // Carved Granite Waterfall-Name Stele on Lower Rock Terrace (-11.2, -8.0)
  addBox(b, -11.9, -10.5, 0.36, 0.64, -8.5, -7.5, GEO_PAL.graniteDark, BUCKET.MATTE);
  addTaperedBox(b, -11.6, -10.8, -8.28, -7.72, -11.48, -10.92, -8.20, -7.80, 0.64, 2.55, GEO_PAL.basaltDark, true, BUCKET.MATTE);
  addBox(b, -11.62, -10.78, 2.55, 2.74, -8.28, -7.72, GEO_PAL.graniteLight, BUCKET.MATTE);
  // Grounded moss-accented gorge boulders along west/east plunge edge
  for (const [bx, bz, br, bh] of [
    [-14.0, -10.2, 1.15, 1.35], [-10.2, -10.4, 0.92, 0.95], [7.2, -9.2, 1.25, 1.45], [12.4, -8.6, 1.35, 1.65],
  ]) {
    addPolyFrustum(b, { cx: bx, cz: bz, y0: -0.46, y1: -0.46 + bh, r0: br, r1: br * 0.56, sides: 6, hex: GEO_PAL.basaltDark, altHex: GEO_PAL.graniteDark });
  }

  // Timber Balustrades along Gorge Edges + Solid Under-Rail Deck Light Housings (BUCKET.GLOW)
  function addDeckRailRun(xA, zA, xB, zB, yDeck, posts = 4, withLight = true) {
    const alongX = Math.abs(xB - xA) >= Math.abs(zB - zA);
    const minX = Math.min(xA, xB);
    const maxX = Math.max(xA, xB);
    const minZ = Math.min(zA, zB);
    const maxZ = Math.max(zA, zB);
    for (let i = 0; i < posts; i++) {
      const t = posts === 1 ? 0.5 : i / (posts - 1);
      const px = xA + (xB - xA) * t;
      const pz = zA + (zB - zA) * t;
      addPillar(b, px - 0.055, px + 0.055, yDeck, yDeck + 0.96, pz - 0.055, pz + 0.055, GEO_PAL.timberFrame, BUCKET.MATTE);
    }
    if (alongX) {
      addBox(b, minX - 0.06, maxX + 0.06, yDeck + 0.96, yDeck + 1.06, zA - 0.075, zA + 0.075, GEO_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
      addBox(b, minX + 0.06, maxX - 0.06, yDeck + 0.48, yDeck + 0.56, zA - 0.045, zA + 0.045, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
      if (withLight) {
        // Dark-steel under-rail luminaire channel mounted cleanly under top handrail (>= 0.017 m clear of posts)
        addBox(b, minX + 0.25, maxX - 0.25, yDeck + 0.89, yDeck + 0.96, zA - 0.038, zA + 0.038, GEO_PAL.steelDark, BUCKET.MATTE, { bottom: true });
        b.pushQuad(BUCKET.GLOW, [minX + 0.30, yDeck + 0.875, zA - 0.03], [maxX - 0.30, yDeck + 0.875, zA - 0.03], [maxX - 0.30, yDeck + 0.875, zA + 0.03], [minX + 0.30, yDeck + 0.875, zA + 0.03], GEO_PAL.glowWarm);
      }
    } else {
      addBox(b, xA - 0.075, xA + 0.075, yDeck + 0.96, yDeck + 1.06, minZ - 0.06, maxZ + 0.06, GEO_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
      addBox(b, xA - 0.045, xA + 0.045, yDeck + 0.48, yDeck + 0.56, minZ + 0.06, maxZ - 0.06, GEO_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
      if (withLight) {
        addBox(b, xA - 0.038, xA + 0.038, yDeck + 0.89, yDeck + 0.96, minZ + 0.25, maxZ - 0.25, GEO_PAL.steelDark, BUCKET.MATTE, { bottom: true });
        b.pushQuad(BUCKET.GLOW, [xA - 0.03, yDeck + 0.875, minZ + 0.30], [xA + 0.03, yDeck + 0.875, minZ + 0.30], [xA + 0.03, yDeck + 0.875, maxZ - 0.30], [xA - 0.03, yDeck + 0.875, maxZ - 0.30], GEO_PAL.glowWarm);
      }
    }
  }
  // Overlook prow rails (front, west, east) + west/east deck rails
  addDeckRailRun(-5.65, -10.22, 3.25, -10.22, 1.56, 5, true);
  addDeckRailRun(-5.65, -10.05, -5.65, -5.92, 1.56, 3, true);
  addDeckRailRun(3.25, -10.05, 3.25, -5.92, 1.56, 3, true);
  addDeckRailRun(-14.60, -5.62, -9.00, -5.62, 1.56, 3, true);
  addDeckRailRun(3.50, -5.62, 14.60, -5.62, 1.56, 5, false);
  // Lower rock-terrace safety rail along -Z edge
  addDeckRailRun(-13.70, -9.35, -6.90, -9.35, 0.36, 4, true);

  // 3) Hexagonal Wooden Rest Pavilion on East Wing (cx = 8.75, cz = -2.75, peak = 10.50 m)
  // Built with addOctagonalRoof (sides = 6), zero step-podium Z-fighting, and grounded lantern!
  {
    const px = 8.75;
    const pz = -2.75;
    const baseY = 1.56;
    const rad = 3.15;
    const sides = 6;
    const off = Math.PI / 6 + Math.PI / sides;
    const podTop = baseY + 1.04; // 2.60 m
    const maruTop = podTop + 0.12; // 2.72 m
    const colTop = maruTop + 3.30; // 6.02 m
    const eaveY = colTop + 0.36; // 6.38 m
    const apexY = 9.82; // finialTopY = 10.50 m exact!
    const hpt = (i, r, y) => {
      const a = off + (i / sides) * Math.PI * 2;
      return [px + Math.cos(a) * r, y, pz + Math.sin(a) * r];
    };
    // Stepped hexagonal granite podium + cedar maru floor deck
    addPolyFrustum(b, { cx: px, cz: pz, y0: baseY, y1: podTop - 0.14, r0: rad * 1.04, r1: rad * 1.00, sides, hex: GEO_PAL.graniteMid, altHex: GEO_PAL.graniteDark, angleOff: off });
    addPolyFrustum(b, { cx: px, cz: pz, y0: podTop - 0.14, y1: podTop, r0: rad * 1.05, r1: rad * 1.05, sides, hex: GEO_PAL.graniteLight, angleOff: off });
    addPolyFrustum(b, { cx: px, cz: pz, y0: podTop, y1: maruTop, r0: rad * 0.94, r1: rad * 0.94, sides, hex: PALETTE.pineMaru, angleOff: off });
    // Non-overlapping entry stone steps on west plaza side (-X facing deck, top step at podTop - 0.04)
    for (let s = 0; s < 3; s++) {
      const sx1 = px - rad * 0.92 - s * 0.34;
      const sx0 = sx1 - 0.34;
      const sy = podTop - 0.04 - s * 0.32;
      addBox(b, sx0, sx1, baseY, sy, pz - 1.05, pz + 1.05, s % 2 === 0 ? GEO_PAL.graniteLight : GEO_PAL.graniteMid, BUCKET.MATTE);
    }
    // 6 Crimson/cedar columns on granite bases + timber safety railings (leaving west bay open)
    const colR = rad * 0.84;
    for (let i = 0; i < sides; i++) {
      const cp = hpt(i, colR, maruTop);
      addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: maruTop, y1: maruTop + 0.22, r0: 0.22, r1: 0.17, sides: 6, hex: GEO_PAL.graniteLight, capTop: false });
      addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: maruTop + 0.22, y1: colTop, r0: 0.14, r1: 0.12, sides: 6, hex: PALETTE.crimson, capTop: false });
      if (i !== 2) {
        const j = (i + 1) % sides;
        const pA = hpt(i, colR, maruTop);
        const pB = hpt(j, colR, maruTop);
        addStrut(b, [pA[0], maruTop + 0.76, pA[2]], [pB[0], maruTop + 0.76, pB[2]], 0.06, GEO_PAL.cedarMid, BUCKET.MATTE);
        addStrut(b, [pA[0], maruTop + 0.38, pA[2]], [pB[0], maruTop + 0.38, pB[2]], 0.045, GEO_PAL.cedarDark, BUCKET.MATTE);
      }
    }
    // Dancheong eaves frieze & ceiling collar
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop - 0.16, y1: colTop + 0.06, r0: colR * 1.04, r1: colR * 1.04, sides, hex: PALETTE.crimson, capTop: false, angleOff: off });
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop + 0.06, y1: colTop + 0.24, r0: colR * 1.10, r1: colR * 1.10, sides, hex: PALETTE.celadon, capTop: false, angleOff: off });
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop + 0.24, y1: colTop + 0.40, r0: colR * 1.15, r1: colR * 1.15, sides, hex: PALETTE.ochre, capTop: true, capBot: true, angleOff: off });
    // Grounded hanging hexagonal lantern directly suspended from ceiling collar with top/bottom timber caps
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop - 0.34, y1: colTop + 0.26, r0: 0.06, r1: 0.06, sides: 6, hex: GEO_PAL.timberFrame, capTop: false });
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop - 0.44, y1: colTop - 0.32, r0: 0.34, r1: 0.18, sides: 6, hex: GEO_PAL.timberFrame });
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop - 0.86, y1: colTop - 0.44, r0: 0.26, r1: 0.26, sides: 6, hex: GEO_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
    addPolyFrustum(b, { cx: px, cz: pz, y0: colTop - 0.94, y1: colTop - 0.86, r0: 0.22, r1: 0.30, sides: 6, hex: GEO_PAL.timberFrame, capBot: true });
    // Curved hexagonal giwa roof & ceramic finial peaking cleanly at 10.50 m
    addOctagonalRoof(b, {
      cx: px,
      cz: pz,
      eaveR: rad * 1.32,
      eaveY,
      apexY,
      finialTopY: 10.50,
      sides,
      rings: 2,
      angleOff: off,
      addGlow: false,
    });
  }

  // 4) West Wing Stone-and-Cedar Trailhead Shelter (x: -13.2..-7.8, z: +2.8..+7.6, h = 4.80 m)
  // Matches coll box [-13.5, -7.5, 2.5, 8.0, 4.80] cleanly!
  addBox(b, -13.2, -7.8, 1.48, 1.72, 2.8, 7.6, GEO_PAL.graniteDark, BUCKET.MATTE);
  // Rear stone windbreak wall (+Z) and west stone side wall (-X), seated into roof soffit cavity
  addBox(b, -13.0, -8.0, 1.72, 3.86, 7.05, 7.45, GEO_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -13.0, -12.6, 1.72, 3.86, 3.05, 7.05, GEO_PAL.basaltMid, BUCKET.MATTE);
  // Cedar support posts on open plaza-facing corner (all 4 corners seated inside roof/soffit cavity)
  for (const [px, pz] of [[-12.8, 3.15], [-8.2, 3.15], [-8.2, 7.25]]) {
    addPillar(b, px - 0.12, px + 0.12, 1.72, 3.90, pz - 0.12, pz + 0.12, GEO_PAL.timberFrame, BUCKET.MATTE);
  }
  // Built-in cedar bench along rear stone wall
  addBox(b, -12.4, -8.4, 1.72, 2.18, 6.42, 7.02, GEO_PAL.cedarLight, BUCKET.MATTE);
  // Watertight 12 cm thick pitched dark-slate shelter roof slab peaking cleanly at y = 4.80 m
  const shX0 = -13.55;
  const shX1 = -7.45;
  const shZ0 = 2.45;
  const shZ1 = 7.95;
  const shRidgeZ = 5.20;
  const shEaveY = 3.68;
  const shPeakY = 4.80;
  const shSoffEaveY = shEaveY - 0.12;
  const shSoffPeakY = shPeakY - 0.12;
  // Exterior roof slopes (+Y/+Z south, +Y/-Z north)
  b.pushQuad(BUCKET.MATTE, [shX0, shEaveY, shZ1], [shX1, shEaveY, shZ1], [shX1, shPeakY, shRidgeZ], [shX0, shPeakY, shRidgeZ], GEO_PAL.roofSlate);
  b.pushQuad(BUCKET.MATTE, [shX1, shEaveY, shZ0], [shX0, shEaveY, shZ0], [shX0, shPeakY, shRidgeZ], [shX1, shPeakY, shRidgeZ], GEO_PAL.roofZinc);
  // Underside soffits (-Y/-Z south, -Y/+Z north)
  b.pushQuad(BUCKET.MATTE, [shX0, shSoffPeakY, shRidgeZ], [shX1, shSoffPeakY, shRidgeZ], [shX1, shSoffEaveY, shZ1], [shX0, shSoffEaveY, shZ1], GEO_PAL.cedarDark);
  b.pushQuad(BUCKET.MATTE, [shX1, shSoffPeakY, shRidgeZ], [shX0, shSoffPeakY, shRidgeZ], [shX0, shSoffEaveY, shZ0], [shX1, shSoffEaveY, shZ0], GEO_PAL.cedarDark);
  // Closed eave fascias (+Z south, -Z north) and bargeboards (-X west, +X east)
  b.pushQuad(BUCKET.MATTE, [shX0, shSoffEaveY, shZ1], [shX1, shSoffEaveY, shZ1], [shX1, shEaveY, shZ1], [shX0, shEaveY, shZ1], GEO_PAL.timberFrame);
  b.pushQuad(BUCKET.MATTE, [shX1, shSoffEaveY, shZ0], [shX0, shSoffEaveY, shZ0], [shX0, shEaveY, shZ0], [shX1, shEaveY, shZ0], GEO_PAL.timberFrame);
  b.pushQuad(BUCKET.MATTE, [shX0, shSoffPeakY, shRidgeZ], [shX0, shSoffEaveY, shZ1], [shX0, shEaveY, shZ1], [shX0, shPeakY, shRidgeZ], GEO_PAL.timberFrame);
  b.pushQuad(BUCKET.MATTE, [shX0, shSoffEaveY, shZ0], [shX0, shSoffPeakY, shRidgeZ], [shX0, shPeakY, shRidgeZ], [shX0, shEaveY, shZ0], GEO_PAL.timberFrame);
  b.pushQuad(BUCKET.MATTE, [shX1, shSoffEaveY, shZ1], [shX1, shSoffPeakY, shRidgeZ], [shX1, shPeakY, shRidgeZ], [shX1, shEaveY, shZ1], GEO_PAL.timberFrame);
  b.pushQuad(BUCKET.MATTE, [shX1, shSoffPeakY, shRidgeZ], [shX1, shSoffEaveY, shZ0], [shX1, shEaveY, shZ0], [shX1, shPeakY, shRidgeZ], GEO_PAL.timberFrame);
  // West (-X) and East (+X) cedar gable triangles meeting walls at y = 3.86 and seating inside roof cavity
  b.pushTri(BUCKET.MATTE, [-13.0, 3.86, 2.95], [-13.0, 3.86, 7.45], [-13.0, 4.76, shRidgeZ], GEO_PAL.cedarMid);
  b.pushTri(BUCKET.MATTE, [-8.0, 3.86, 7.45], [-8.0, 3.86, 2.95], [-8.0, 4.76, shRidgeZ], GEO_PAL.cedarMid);
  // Warm soffit-mounted shelter lamp housing (solid pendant stem anchored inside pitched roof cavity)
  addPillar(b, -10.62, -10.38, 4.02, 4.72, 5.05, 5.35, GEO_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -10.85, -10.15, 3.72, 4.04, 4.95, 5.45, GEO_PAL.timberFrame, BUCKET.MATTE);
  addBox(b, -10.75, -10.25, 3.54, 3.72, 5.00, 5.40, GEO_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 5) Viewing Binoculars, Signboard, Benches, Grounded Valley Pines & Stone Trail Lanterns
  addViewingBinocular(b, { x: -1.4, z: -9.35, y: 1.56, ry: 0.0 });
  addGeoSignboard(b, { x: -3.2, z: 6.4, y: 1.48, ry: 0.20 });
  addTrailBench(b, { x: 2.8, z: 5.6, y: 1.48, ry: 0.0, length: 2.4, style: 'timber' });
  addTrailBench(b, { x: 8.8, z: 7.4, y: 1.48, ry: -0.35, length: 2.2, style: 'granite' });

  addGroundedPine(b, { x: -13.2, z: -1.6, y: 1.48, scale: 0.94, leanX: 0.44, leanZ: -0.36, seed: 9811, planterStyle: 'rock' });
  addGroundedPine(b, { x: 13.4, z: 6.8, y: 1.48, scale: 1.04, leanX: -0.48, leanZ: -0.25, seed: 9829, planterStyle: 'granite' });
  addGroundedPine(b, { x: -3.6, z: 9.6, y: 1.48, scale: 0.88, leanX: 0.36, leanZ: -0.20, seed: 9847, planterStyle: 'granite' });

  for (const [lx, lz] of [
    [-5.8, 3.4], [0.4, 3.4], [5.8, 3.4], [-5.8, 9.8], [5.8, 9.8],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 1.48, height: 1.08, bodyHex: GEO_PAL.graniteDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: Columnar Basalt Cliff Coastal Promenade Observatory
// (34.0 x 24.0 x 11.00 m, deep columnar basalt skirt minY = -6.5 m, 2 draws)
// ============================================================================
function buildColumnarCliffDeck() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.12 },
    emissive: [0.95, 0.80, 0.44],
    seed: 9901,
  });

  // 1) Deep Volcanic Basalt Cliff Plinth Skirt (topSurface: false so sea/canyon pool & columns shine!)
  // Base footprint: 34.0 x 24.0 m (x: -17..+17, z: -12..+12), minY = -6.50 m.
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -11.4, z1: 11.4,
    topY: -0.50,
    skirtDepth: 6.00,
    topHex: GEO_PAL.basaltMid,
    sideHex: GEO_PAL.basaltDeep,
    copingHex: GEO_PAL.basaltDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded coastal turquoise sea-cove / canyon pool along seaward -Z side (z: -11.45..-2.60)
  b.pushQuad(BUCKET.MATTE, [-16.45, -0.48, -2.58], [16.45, -0.48, -2.58], [16.45, -0.48, -11.45], [-16.45, -0.48, -11.45], GEO_PAL.waterDeep);
  b.pushQuad(BUCKET.MATTE, [-14.8, -0.455, -3.4], [14.8, -0.455, -3.4], [14.8, -0.455, -10.8], [-14.8, -0.455, -10.8], GEO_PAL.waterMid);
  // Crisp white wave-surge foam collar along the foot of the basalt cliff
  b.pushQuad(BUCKET.MATTE, [-15.2, -0.43, -3.8], [15.2, -0.43, -3.8], [15.2, -0.43, -6.2], [-15.2, -0.43, -6.2], GEO_PAL.waterFoam);

  // Landward Volcanic Basalt Promenade Terrace (+Z half: z = -2.60..+11.45, y = -0.50..+0.42)
  addBox(b, -16.45, 16.45, -0.50, 0.42, -2.60, 11.45, GEO_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -16.10, 16.10, 0.42, 0.52, -2.30, 11.15, GEO_PAL.graniteMid, BUCKET.MATTE);

  // 2) Tightly Clustered Hexagonal Volcanic Basalt Columns (6-sided addPolyFrustum)
  // Carefully spaced (>= 1.85 m center-to-center vs r <= 0.86 m) so 0 faces touch coplanarly!
  const coastalColumns = [
    // West & mid cliff organ-pipe clusters below and flanking the boardwalk
    [-14.2, -4.6, 2.35, 0.84], [-12.2, -5.8, 1.95, 0.82], [-10.2, -4.2, 2.75, 0.84],
    [-13.4, -7.8, 1.45, 0.78], [-11.0, -8.4, 1.15, 0.76], [-8.4, -7.2, 1.80, 0.82],
    [-6.0, -5.2, 1.25, 0.80],  [-3.8, -4.4, 1.10, 0.78],  [3.6, -4.5, 1.55, 0.82],
    [5.8, -5.4, 2.40, 0.84],   [6.8, -8.2, 1.75, 0.80],
    // East Iconic Towering Columnar Basalt Cliff Buttress (x: +8.5..+15.0, z: -8.5..-2.5, peaking at 11.00 m!)
    [9.3,  -3.6, 5.40, 0.86],  [11.3, -3.5, 7.60, 0.86],  [13.4, -3.6, 6.20, 0.84],
    [9.4,  -5.6, 6.80, 0.86],  [11.4, -5.5, 11.00, 0.88], [13.5, -5.6, 8.95, 0.86],
    [9.6,  -7.6, 4.20, 0.82],  [11.6, -7.6, 7.15, 0.86],  [13.6, -7.6, 5.30, 0.82],
  ];
  for (let i = 0; i < coastalColumns.length; i++) {
    const [cx, cz, topY, r] = coastalColumns[i];
    const hex = i % 3 === 0 ? GEO_PAL.basaltDark : i % 3 === 1 ? GEO_PAL.basaltMid : GEO_PAL.basaltLight;
    const altHex = i % 2 === 0 ? GEO_PAL.basaltDeep : GEO_PAL.basaltDark;
    addPolyFrustum(b, {
      cx, cz,
      y0: -0.52,
      y1: topY,
      r0: r,
      r1: r * 0.96,
      sides: 6,
      hex,
      altHex,
      capTop: true,
      angleOff: 0,
    });
  }

  // 3) Sweeping Curved Timber Boardwalk Promenade & Cantilevered Overlook Prow
  // 6 smooth curve stations arcing from west landward (-10.0, -2.0) out to cantilevered prow (-1.5, -9.2)
  // and back to east approach (+7.0, -2.0), top deck cleanly at y = 1.38 m!
  const deckYTop = 1.38;
  const deckYBot = 1.12;
  const innerCurve = [
    [-10.4, -2.0],
    [-6.6,  -4.4],
    [-3.4,  -5.7],
    [0.4,   -5.7],
    [3.8,   -4.4],
    [7.4,   -2.0],
  ];
  const outerCurve = [
    [-11.8, -4.4],
    [-7.8,  -7.5],
    [-3.8,  -9.2],
    [0.8,   -9.2],
    [4.8,   -7.4],
    [8.2,   -4.4],
  ];

  // Grounded dark-steel boardwalk piers connecting curve underside into basalt plinth/columns
  for (let i = 0; i < outerCurve.length; i++) {
    const [ox, oz] = outerCurve[i];
    const [ix, iz] = innerCurve[i];
    const mx = (ox + ix) * 0.5;
    const mz = (oz + iz) * 0.5;
    addPolyFrustum(b, { cx: mx, cz: mz, y0: -0.52, y1: deckYBot, r0: 0.24, r1: 0.20, sides: 6, hex: GEO_PAL.steelDark, capTop: false });
    if (i >= 1 && i <= 4) {
      addStrut(b, [mx, 0.05, mz], [ox * 0.94 + ix * 0.06, deckYBot, oz * 0.94 + iz * 0.06], 0.11, GEO_PAL.steelMid, BUCKET.MATTE);
    }
  }

  // Curved timber deck segments (exact outward CCW winding on top, bottom, outer, inner, and end caps!)
  for (let i = 0; i < outerCurve.length - 1; i++) {
    const p0 = outerCurve[i];
    const p1 = outerCurve[i + 1];
    const q0 = innerCurve[i];
    const q1 = innerCurve[i + 1];

    const p0T = [p0[0], deckYTop, p0[1]];
    const p1T = [p1[0], deckYTop, p1[1]];
    const q0T = [q0[0], deckYTop, q0[1]];
    const q1T = [q1[0], deckYTop, q1[1]];
    const p0B = [p0[0], deckYBot, p0[1]];
    const p1B = [p1[0], deckYBot, p1[1]];
    const q0B = [q0[0], deckYBot, q0[1]];
    const q1B = [q1[0], deckYBot, q1[1]];

    // Top deck (+Y outward)
    b.pushQuad(BUCKET.MATTE, q0T, q1T, p1T, p0T, i % 2 === 0 ? GEO_PAL.cedarLight : GEO_PAL.cedarMid);
    // Underside soffit (-Y outward)
    b.pushQuad(BUCKET.MATTE, p0B, p1B, q1B, q0B, GEO_PAL.timberFrame);
    // Outer cliffside fascia (-Z outward)
    b.pushQuad(BUCKET.MATTE, p1B, p0B, p0T, p1T, GEO_PAL.steelDark);
    // Inner landward fascia (+Z outward)
    b.pushQuad(BUCKET.MATTE, q0B, q1B, q1T, q0T, GEO_PAL.steelDark);
    // West & East start/end caps
    if (i === 0) {
      b.pushQuad(BUCKET.MATTE, p0B, q0B, q0T, p0T, GEO_PAL.timberFrame);
    }
    if (i === outerCurve.length - 2) {
      b.pushQuad(BUCKET.MATTE, q1B, p1B, p1T, q1T, GEO_PAL.timberFrame);
    }

    // Safety balustrade posts, top handrail, mid-rail & under-rail warm LED housing along outer cliff edge
    const r0 = [p0[0] * 0.95 + q0[0] * 0.05, p0[1] * 0.95 + q0[1] * 0.05];
    const r1 = [p1[0] * 0.95 + q1[0] * 0.05, p1[1] * 0.95 + q1[1] * 0.05];
    addStrut(b, [r0[0], deckYTop, r0[1]], [r0[0], deckYTop + 1.02, r0[1]], 0.055, GEO_PAL.steelDark, BUCKET.MATTE);
    if (i === outerCurve.length - 2) {
      addStrut(b, [r1[0], deckYTop, r1[1]], [r1[0], deckYTop + 1.02, r1[1]], 0.055, GEO_PAL.steelDark, BUCKET.MATTE);
    }
    addStrut(b, [r0[0], deckYTop + 1.02, r0[1]], [r1[0], deckYTop + 1.02, r1[1]], 0.065, GEO_PAL.cedarLight, BUCKET.MATTE);
    addStrut(b, [r0[0], deckYTop + 0.56, r0[1]], [r1[0], deckYTop + 0.56, r1[1]], 0.038, GEO_PAL.steelLight, BUCKET.MATTE);
    // Low-glare warm deck strip light embedded solidly along inner face of outer steel rail channel (0 air gap, >= 0.02 m face clearance)
    addStrut(b, [r0[0], deckYTop + 0.24, r0[1]], [r1[0], deckYTop + 0.24, r1[1]], 0.048, GEO_PAL.steelDark, BUCKET.MATTE);
    const in0x = q0[0] - p0[0];
    const in0z = q0[1] - p0[1];
    const len0 = Math.hypot(in0x, in0z) || 1;
    const in1x = q1[0] - p1[0];
    const in1z = q1[1] - p1[1];
    const len1 = Math.hypot(in1x, in1z) || 1;
    const g0 = [r0[0] + (in0x / len0) * 0.045, r0[1] + (in0z / len0) * 0.045];
    const g1 = [r1[0] + (in1x / len1) * 0.045, r1[1] + (in1z / len1) * 0.045];
    addStrut(b, [g0[0], deckYTop + 0.24, g0[1]], [g1[0], deckYTop + 0.24, g1[1]], 0.032, GEO_PAL.glowWarm, BUCKET.GLOW);
  }

  // Timber entry ramps / steps connecting landward promenade (y = 0.52) up to boardwalk ends (y = 1.38)
  for (const [rx0, rx1] of [[-11.2, -9.2], [5.8, 7.8]]) {
    for (let s = 0; s < 4; s++) {
      const sy = 0.52 + (s + 1) * 0.215;
      const sz0 = -2.0 + (3 - s) * 0.42;
      const sz1 = sz0 + 0.42;
      addBox(b, rx0, rx1, 0.52, sy, sz0, sz1, s % 2 === 0 ? GEO_PAL.cedarLight : GEO_PAL.cedarMid, BUCKET.MATTE);
    }
  }

  // Twin Coastal Viewing Binoculars mounted on the cantilevered overlook prow
  addViewingBinocular(b, { x: -2.6, z: -8.25, y: deckYTop, ry: 0.15 });
  addViewingBinocular(b, { x: 0.6, z: -8.25, y: deckYTop, ry: -0.15 });

  // 4) Modern Stone-and-Glass Geopark Shelter on Landward SW Wing (x: -13.8..-5.6, z: +2.2..+8.2, h = 6.20 m)
  // Matches coll box [-14.0, -5.5, 2.0, 8.5, 6.20] cleanly!
  addBox(b, -13.8, -5.6, 0.52, 0.80, 2.2, 8.2, GEO_PAL.basaltDark, BUCKET.MATTE);
  // Thick basalt masonry core walls (west & south) + matte sky-blue panoramic coastal glazing (-Z & +X)
  addBox(b, -13.6, -5.8, 0.80, 4.65, 7.55, 8.05, GEO_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -13.6, -13.0, 0.80, 4.65, 2.55, 7.55, GEO_PAL.basaltMid, BUCKET.MATTE);
  // Low stone knee wall on cliff-facing -Z & east +X sides
  addBox(b, -13.0, -5.8, 0.80, 1.55, 2.55, 2.95, GEO_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -6.2, -5.8, 0.80, 1.55, 2.95, 7.55, GEO_PAL.basaltDark, BUCKET.MATTE);
  // Panoramic matte glass curtain wall on -Z and +X with steel mullions
  addBox(b, -12.9, -6.1, 1.55, 4.55, 2.66, 2.84, GEO_PAL.glassSky, BUCKET.MATTE);
  addBox(b, -6.08, -5.90, 1.55, 4.55, 2.95, 7.45, GEO_PAL.glassMid, BUCKET.MATTE);
  for (const mx of [-11.2, -9.4, -7.6, -5.95]) {
    addPillar(b, mx - 0.08, mx + 0.08, 1.55, 4.75, 2.56, 2.92, GEO_PAL.steelDark, BUCKET.MATTE);
  }
  // Warm glowing geopark exhibit fascia band visible through panoramic glass (-Z normal on interior rear wall & exterior -Z clerestory)
  b.pushQuad(BUCKET.GLOW, [-6.5, 2.25, 7.52], [-12.4, 2.25, 7.52], [-12.4, 3.65, 7.52], [-6.5, 3.65, 7.52], GEO_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [-6.35, 3.92, 2.52], [-12.75, 3.92, 2.52], [-12.75, 4.28, 2.52], [-6.35, 4.28, 2.52], GEO_PAL.glowWarm);

  // Sweeping Cantilevered Mono-Pitch Dark-Zinc Shelter Roof sloping up toward cliff (-Z) peaking at 6.20 m!
  const mrX0 = -14.2;
  const mrX1 = -5.2;
  const mrZ0 = 1.65;
  const mrZ1 = 8.65;
  const mrYFrontTop = 6.20;
  const mrYFrontBot = 5.75;
  const mrYBackTop = 4.95;
  const mrYBackBot = 4.55;
  // Top roof (+Y outward)
  b.pushQuad(BUCKET.MATTE, [mrX0, mrYBackTop, mrZ1], [mrX1, mrYBackTop, mrZ1], [mrX1, mrYFrontTop, mrZ0], [mrX0, mrYFrontTop, mrZ0], GEO_PAL.roofZinc);
  // Soffit (-Y outward)
  b.pushQuad(BUCKET.MATTE, [mrX0, mrYFrontBot, mrZ0], [mrX1, mrYFrontBot, mrZ0], [mrX1, mrYBackBot, mrZ1], [mrX0, mrYBackBot, mrZ1], GEO_PAL.cedarMid);
  // Front (-Z) fascia
  b.pushQuad(BUCKET.MATTE, [mrX1, mrYFrontBot, mrZ0], [mrX0, mrYFrontBot, mrZ0], [mrX0, mrYFrontTop, mrZ0], [mrX1, mrYFrontTop, mrZ0], GEO_PAL.steelDark);
  // Back (+Z) fascia
  b.pushQuad(BUCKET.MATTE, [mrX0, mrYBackBot, mrZ1], [mrX1, mrYBackBot, mrZ1], [mrX1, mrYBackTop, mrZ1], [mrX0, mrYBackTop, mrZ1], GEO_PAL.steelDark);
  // East (+X) fascia
  b.pushQuad(BUCKET.MATTE, [mrX1, mrYBackBot, mrZ1], [mrX1, mrYFrontBot, mrZ0], [mrX1, mrYFrontTop, mrZ0], [mrX1, mrYBackTop, mrZ1], GEO_PAL.steelDark);
  // West (-X) fascia
  b.pushQuad(BUCKET.MATTE, [mrX0, mrYFrontBot, mrZ0], [mrX0, mrYBackBot, mrZ1], [mrX0, mrYBackTop, mrZ1], [mrX0, mrYFrontTop, mrZ0], GEO_PAL.steelDark);
  // Triangular upper side clerestory closures bridging wall top (4.65) to sloped roof soffit (outward -X west, +X east)
  b.pushTri(BUCKET.MATTE, [-13.6, 4.65, 2.55], [-13.6, 4.65, 7.55], [-13.6, 5.60, 2.55], GEO_PAL.basaltLight);
  b.pushTri(BUCKET.MATTE, [-5.9, 4.65, 7.55], [-5.9, 4.65, 2.55], [-5.9, 5.60, 2.55], GEO_PAL.glassSky);

  // 5) Grounded Coastal Black Pines in Basalt Planters, Signboard, Benches & Bollard Lamps
  addGroundedPine(b, { x: -13.8, z: -0.6, y: 0.52, scale: 0.92, leanX: 0.50, leanZ: -0.28, seed: 9913, planterStyle: 'basalt' });
  addGroundedPine(b, { x: 13.4, z: 6.2, y: 0.52, scale: 1.00, leanX: -0.46, leanZ: -0.32, seed: 9929, planterStyle: 'basalt' });
  addGeoSignboard(b, { x: 2.2, z: 4.8, y: 0.52, ry: -0.25 });
  addTrailBench(b, { x: 8.6, z: 6.6, y: 0.52, ry: 0.0, length: 2.4, style: 'timber' });
  addTrailBench(b, { x: -2.0, z: 7.4, y: 0.52, ry: 0.0, length: 2.3, style: 'granite' });

  for (const [lx, lz] of [
    [-7.8, 0.2], [-2.2, 0.2], [3.4, 0.2], [9.0, 0.2], [-4.2, 9.6], [6.4, 9.6],
  ]) {
    addTrailLanternBollard(b, { x: lx, z: lz, y: 0.52, height: 1.04, bodyHex: GEO_PAL.basaltDark });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'natural-cave-entry': {
    id: 'shared-kr-natural-cave-entry',
    prefix: 'kr_cave_entry',
    name: 'Korean Natural Cave Arch Portal and Ticket Plaza Archetype (한국 천연동굴 아치 입구와 매표광장 아키타입)',
    origin: [129.02355, 37.32781],
    exR: 22,
    tcR: 24,
    near: 1300,
    pre: 260,
    ev: 520,
    emissiveNight: 1.25,
    treePrefix: '동굴 폭포',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean limestone and volcanic lava natural cave entrances with deep karst skirt, layered rock outcrop massing framing a recessed arched cave mouth with steel safety collar and uplights, unoccluded recessed karst spring stream with timber footbridge, stone-and-timber ticket and helmet kiosk, geology signboard, grounded mountain pines, and trailhead lantern bollards (est, approxFacade, approxDims).',
    build: buildNaturalCaveEntry,
    makeBaseColl: (h) => [
      [-16.0, -3.5, -11.5, -1.5, +h.toFixed(2)],
      [3.5, 16.0, -11.5, -1.5, +h.toFixed(2)],
      [-4.5, 4.5, -11.5, -8.0, 12.0],
      [-14.5, -7.5, 2.0, 8.0, 5.2],
    ],
  },
  'waterfall-deck': {
    id: 'shared-kr-waterfall-deck',
    prefix: 'kr_waterfall_deck',
    name: 'Korean Scenic Waterfall Gorge Timber Viewing Deck and Pavilion Archetype (한국 명폭포 협곡 목재 전망데크와 쉼터 아키타입)',
    origin: [126.5544, 33.2469],
    exR: 20,
    tcR: 22,
    near: 1200,
    pre: 240,
    ev: 480,
    emissiveNight: 1.15,
    treePrefix: '동굴 폭포',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean scenic waterfall gorge viewing complexes with deep granite gorge skirt, unoccluded plunge-pool mist apron, multi-tiered cedar timber cantilever viewing deck on granite masonry piers, hexagonal wooden rest pavilion on the east wing, stone steps to a lower rock-terrace viewpoint with waterfall stele, timber trailhead shelter, viewing binoculars, grounded valley pines, and mounted under-rail deck lights (est, approxFacade, approxDims).',
    build: buildWaterfallDeck,
    makeBaseColl: (h) => [
      [5.0, 12.5, -6.5, 1.0, +h.toFixed(2)],
      [-13.5, -7.5, 2.5, 8.0, 4.8],
    ],
  },
  'columnar-cliff-deck': {
    id: 'shared-kr-columnar-cliff-deck',
    prefix: 'kr_columnar_cliff',
    name: 'Korean Columnar Basalt Cliff Coastal Promenade Observatory Archetype (한국 주상절리 기암 해안 산책 전망대 아키타입)',
    origin: [126.42565, 33.23842],
    exR: 20,
    tcR: 23,
    near: 1300,
    pre: 260,
    ev: 520,
    emissiveNight: 1.20,
    treePrefix: '동굴 폭포',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean columnar basalt cliff observatories with deep volcanic skirt, clustered hexagonal basalt organ-pipe cliff columns rising from an unoccluded coastal/canyon pool, sweeping curved timber boardwalk with cantilevered overlook prow and twin viewing binoculars, modern stone-and-glass monopitch geopark shelter, grounded coastal black pines in basalt planters, and mounted low-glare deck strip lights (est, approxFacade, approxDims).',
    build: buildColumnarCliffDeck,
    makeBaseColl: (h) => [
      [-14.0, -5.5, 2.0, 8.5, 6.2],
      [8.5, 15.0, -8.5, -2.5, +h.toFixed(2)],
    ],
  },
};

// ============================================================================
// 16 Pre-Verified Korean Natural Caves, Waterfalls, and Columnar Cliff Sites
// (9 natural-cave-entry, 6 waterfall-deck, 3 columnar-cliff-deck)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const CAVES_WATERFALLS_SITES = [
  {
    id: 'cave-samcheok-hwanseongul',
    variant: 'natural-cave-entry',
    name: '삼척 환선굴',
    enName: 'Samcheok Hwanseongul Cave',
    gu: '강원 삼척시',
    enGu: 'Samcheok, Gangwon',
    lat: 37.32781,
    lon: 129.02355,
    scale: 1.04,
    ry: 0.2,
    tcLabel: '동굴 폭포 삼척 환선굴',
  },
  {
    id: 'cave-samcheok-daegeumgul',
    variant: 'natural-cave-entry',
    name: '삼척 대금굴',
    enName: 'Samcheok Daegeumgul Cave',
    gu: '강원 삼척시',
    enGu: 'Samcheok, Gangwon',
    lat: 37.32557,
    lon: 129.02077,
    scale: 1.0,
    ry: -0.3,
    tcLabel: '동굴 폭포 삼척 대금굴',
  },
  {
    id: 'cave-danyang-gosu',
    variant: 'natural-cave-entry',
    name: '단양 고수동굴',
    enName: 'Danyang Gosu Cave',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 36.98808,
    lon: 128.38256,
    scale: 1.02,
    ry: 0.45,
    tcLabel: '동굴 폭포 단양 고수동굴',
  },
  {
    id: 'cave-yeongwol-gossi',
    variant: 'natural-cave-entry',
    name: '영월 고씨굴',
    enName: 'Yeongwol Gossi Cave',
    gu: '강원 영월군',
    enGu: 'Yeongwol, Gangwon',
    lat: 37.137,
    lon: 128.532,
    scale: 0.98,
    ry: -0.4,
    tcLabel: '동굴 폭포 영월 고씨굴',
  },
  {
    id: 'cave-uljin-seongnyugul',
    variant: 'natural-cave-entry',
    name: '울진 성류굴',
    enName: 'Uljin Seongnyugul Cave',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 36.95706,
    lon: 129.37789,
    scale: 1.0,
    ry: 0.25,
    tcLabel: '동굴 폭포 울진 성류굴',
  },
  {
    id: 'cave-jeongseon-hwaam',
    variant: 'natural-cave-entry',
    name: '정선 화암동굴',
    enName: 'Jeongseon Hwaam Cave',
    gu: '강원 정선군',
    enGu: 'Jeongseon, Gangwon',
    lat: 37.3502,
    lon: 128.7885,
    scale: 1.0,
    ry: -0.25,
    tcLabel: '동굴 폭포 정선 화암동굴',
  },
  {
    id: 'cave-pyeongchang-baengnyong',
    variant: 'natural-cave-entry',
    name: '평창 백룡동굴',
    enName: 'Pyeongchang Baengnyong Cave',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.27452,
    lon: 128.57699,
    scale: 0.96,
    ry: 0.5,
    tcLabel: '동굴 폭포 평창 백룡동굴',
  },
  // cave-jeju-manjanggul has its own model: scripts/gen-cave-jeju-manjanggul.mjs
  {
    id: 'cave-jeju-hyeopjae-ssangyong',
    variant: 'natural-cave-entry',
    name: '제주 협재쌍용굴',
    enName: 'Jeju Hyeopjae and Ssangyong Caves',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.3894,
    lon: 126.2395,
    scale: 0.98,
    ry: 0.35,
    tcLabel: '동굴 폭포 제주 협재쌍용굴',
  },
  // waterfall-seogwipo-cheonjiyeon has its own model: scripts/gen-waterfall-seogwipo-cheonjiyeon.mjs
  {
    id: 'waterfall-seogwipo-jeongbang',
    variant: 'columnar-cliff-deck',
    name: '서귀포 정방폭포 전망대',
    enName: 'Seogwipo Jeongbang Waterfall Observatory',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.24562,
    lon: 126.57135,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '동굴 폭포 서귀포 정방폭포 전망대',
  },
  {
    id: 'waterfall-seogwipo-cheonjeyeon',
    variant: 'waterfall-deck',
    name: '서귀포 천제연폭포 선임교 광장',
    enName: 'Seogwipo Cheonjeyeon Waterfall Seonimgyo Plaza',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.2508,
    lon: 126.4184,
    scale: 1.0,
    ry: -0.35,
    tcLabel: '동굴 폭포 서귀포 천제연폭포 선임교 광장',
  },
  {
    id: 'cliff-seogwipo-daepo-jusangjeolli',
    variant: 'columnar-cliff-deck',
    name: '서귀포 대포 주상절리대 전망대',
    enName: 'Seogwipo Daepo Jusangjeolli Cliff Observatory',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.23842,
    lon: 126.42565,
    scale: 1.05,
    ry: 0.4,
    tcLabel: '동굴 폭포 서귀포 대포 주상절리대 전망대',
  },
  {
    id: 'waterfall-pocheon-bidulginang',
    variant: 'columnar-cliff-deck',
    name: '포천 비둘기낭폭포 전망대',
    enName: 'Pocheon Bidulginang Waterfall Observatory',
    gu: '경기 포천시',
    enGu: 'Pocheon, Gyeonggi',
    lat: 38.0793,
    lon: 127.2116,
    scale: 0.98,
    ry: -0.45,
    tcLabel: '동굴 폭포 포천 비둘기낭폭포 전망대',
  },
  {
    id: 'waterfall-cheorwon-jiktang',
    variant: 'waterfall-deck',
    name: '철원 직탕폭포 전망대',
    enName: 'Cheorwon Jiktang Waterfall Observatory',
    gu: '강원 철원군',
    enGu: 'Cheorwon, Gangwon',
    lat: 38.2036,
    lon: 127.247,
    scale: 0.98,
    ry: 0.3,
    tcLabel: '동굴 폭포 철원 직탕폭포 전망대',
  },
  {
    id: 'waterfall-cheongsong-yongchu',
    variant: 'waterfall-deck',
    name: '청송 주왕산 용추폭포 입구',
    enName: 'Cheongsong Juwangsan Yongchu Waterfall Entrance',
    gu: '경북 청송군',
    enGu: 'Cheongsong, Gyeongbuk',
    lat: 36.39416,
    lon: 129.16537,
    scale: 1.0,
    ry: -0.5,
    tcLabel: '동굴 폭포 청송 주왕산 용추폭포 입구',
  },
  {
    id: 'waterfall-gurye-surak',
    variant: 'waterfall-deck',
    name: '구례 수락폭포',
    enName: 'Gurye Surak Waterfall',
    gu: '전남 구례군',
    enGu: 'Gurye, Jeonnam',
    lat: 35.29304,
    lon: 127.44699,
    scale: 0.96,
    ry: 0.25,
    tcLabel: '동굴 폭포 구례 수락폭포',
  },
  {
    id: 'waterfall-yangyang-osaek-jujeongol',
    variant: 'waterfall-deck',
    name: '양양 오색주전골 폭포 전망대',
    enName: 'Yangyang Osaek Jujeongol Waterfall Observatory',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.08712,
    lon: 128.43191,
    scale: 0.98,
    ry: -0.3,
    tcLabel: '동굴 폭포 양양 오색주전골 폭포 전망대',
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
  const ownIds = new Set(CAVES_WATERFALLS_SITES.map(s => s.id));
  const ownNames = new Set(CAVES_WATERFALLS_SITES.map(s => s.name));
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
  for (const s of CAVES_WATERFALLS_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 16 resolved sites in batches of 6.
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
      category: 'caves-waterfalls',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/caves-waterfalls.json');
  const catalogDoc = {
    catalog: 'reusable-kr-caves-waterfalls',
    batch: 'reusable-kr-caves-waterfalls',
    testFile: 'tests/reusable-kr-caves-waterfalls.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-caves-waterfalls] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-caves-waterfalls] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/caves-waterfalls.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
