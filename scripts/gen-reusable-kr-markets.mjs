#!/usr/bin/env node
// Generates 3 reusable Korean traditional market entrance and arcade plaza archetype GLBs,
// their CC-BY-SA-4.0 contribution manifests, and the declarative placement catalog for 23 regional markets.
// Zero runtime JS overhead: build-time script reusing heritage-park-kit.mjs primitives.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutOwn } from './lib/own-models.mjs';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  addQuad,
  addBox,
  addPillar,
  addTaperedBox,
  addStrut,
  addPolyFrustum,
  addBlob,
  addPaljakRoof,
  addTerrainPlinthSkirt,
  latLonToXZ,
  sampleDemPoints,
  getManifestOrigin,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_reusable_markets';

// Plaza top sits at y = 1.0 m so placing with yOff = -1.0 aligns the market floor flush with street DEM
// while the foundation skirt extends down to y = -3.5 m (4.5 m deep slope protection).
const PLAZA_Y = 1.0;
const SKIRT_DEPTH = 4.5; // minY = -3.5 m

// ============================================================================
// Shared Lean Market Geometry Helpers
// ============================================================================

/**
 * Striped sloped market awning along X facing inward toward the central pedestrian street.
 */
function addStripedAwning(b, {
  xOuter, xInner, yHigh, yLow, z0, z1, stripes = 4,
  colors = ['#c6392c', '#f2e8d5', '#2a5c8a', '#d69a36'],
  valanceH = 0.24,
} = {}) {
  const dz = (z1 - z0) / stripes;
  for (let i = 0; i < stripes; i++) {
    const za = z0 + i * dz;
    const zb = za + dz;
    const hex = colors[i % colors.length];
    if (xOuter < xInner) {
      addQuad(b, [xInner, yLow, zb], [xInner, yLow, za], [xOuter, yHigh, za], [xOuter, yHigh, zb], hex, 0);
      addQuad(b, [xInner, yLow - valanceH, zb], [xInner, yLow - valanceH, za], [xInner, yLow, za], [xInner, yLow, zb], hex, 0);
    } else {
      addQuad(b, [xInner, yLow, za], [xInner, yLow, zb], [xOuter, yHigh, zb], [xOuter, yHigh, za], hex, 0);
      addQuad(b, [xInner, yLow - valanceH, za], [xInner, yLow - valanceH, zb], [xInner, yLow, zb], [xInner, yLow, za], hex, 0);
    }
  }
}

/**
 * Traditional Korean hanging paper lantern (cheongsachorong / chorongdeung).
 * Uses authentic 4-sided Korean lantern prism geometry for crisp silhouette and lean byte size.
 */
function addHangingLantern(b, cx, cz, yTop, scale = 1.0, style = 'cheongsa', cord = true) {
  const s = scale;
  const r = 0.22 * s;
  if (cord) {
    addPillar(b, cx - 0.02 * s, cx + 0.02 * s, yTop, yTop + 0.50 * s, cz - 0.02 * s, cz + 0.02 * s, '#2e241d', 0);
  }
  if (style === 'cheongsa') {
    // Upper red silk rim + glowing golden lantern body + lower indigo silk rim
    addBox(b, cx - r, cx + r, yTop - 0.20 * s, yTop, cz - r, cz + r, '#b62d26', 0);
    addPillar(b, cx - r * 0.94, cx + r * 0.94, yTop - 0.56 * s, yTop - 0.20 * s, cz - r * 0.94, cz + r * 0.94, '#ffe59e', BUCKET.GLOW);
    addBox(b, cx - r * 0.90, cx + r * 0.90, yTop - 0.72 * s, yTop - 0.56 * s, cz - r * 0.90, cz + r * 0.90, '#264b7c', 0, { top: false, bottom: true });
  } else {
    addBox(b, cx - r, cx + r, yTop - 0.10 * s, yTop, cz - r, cz + r, '#3a271c', 0);
    addPillar(b, cx - r * 0.90, cx + r * 0.90, yTop - 0.52 * s, yTop - 0.10 * s, cz - r * 0.90, cz + r * 0.90, '#ffe9a8', BUCKET.GLOW);
  }
}

/**
 * Wooden traditional produce stall with counter and colorful fruit/vegetable crates.
 */
function addProduceStall(b, { side = -1, zCenter = 0, len = 3.1, y = PLAZA_Y, crateColors = [] } = {}) {
  const xBack = side * 6.0;
  const xFront = side * 4.25;
  const x0 = Math.min(xBack, xFront);
  const x1 = Math.max(xBack, xFront);
  const z0 = zCenter - len * 0.5;
  const z1 = zCenter + len * 0.5;

  // Timber base counter
  addBox(b, x0, x1, y, y + 0.84, z0, z1, '#855834', 0);

  // 2 wide colorful produce crates per stall (apples, tangerines, cabbage, pears, radishes)
  const palette = crateColors.length >= 2 ? crateColors : ['#c9372c', '#5a8f3b'];
  const slot = (len - 0.24) / 2;
  for (let i = 0; i < 2; i++) {
    const cz0 = z0 + 0.12 + i * slot + 0.06;
    const cz1 = z0 + 0.12 + (i + 1) * slot - 0.06;
    const cx0 = side < 0 ? xFront + 0.14 : xFront - 1.25;
    const cx1 = side < 0 ? xFront + 1.25 : xFront - 0.14;
    addBox(b, cx0, cx1, y + 0.84, y + 1.16, cz0, cz1, palette[i % palette.length], 0);
  }
}

/**
 * Lean cedar-slat market plaza bench facing +X or -X.
 */
function addLeanBench(b, cx, cz, y, side = -1) {
  addBox(b, cx - 0.28, cx + 0.28, y, y + 0.44, cz - 0.85, cz - 0.65, '#3b3936', 0, { top: false });
  addBox(b, cx - 0.28, cx + 0.28, y, y + 0.44, cz + 0.65, cz + 0.85, '#3b3936', 0, { top: false });
  addBox(b, cx - 0.30, cx + 0.30, y + 0.44, y + 0.52, cz - 0.95, cz + 0.95, PALETTE.cedarLight, 0);
  const bx = cx + side * 0.26;
  addBox(b, bx - 0.05, bx + 0.05, y + 0.52, y + 0.92, cz - 0.95, cz + 0.95, PALETTE.cedarDark, 0);
}

// ============================================================================
// Archetype 1: shared-kr-market-hanok-gate.glb
// Footprint ~18 m x 14 m, height ~9.5 m, 2 draw calls, ~50-75 KB
// ============================================================================

function buildHanokGateMarket() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    emissive: [0.85, 0.62, 0.28],
    seed: 5101,
  });

  const hx = 8.75;
  const hz = 6.75;

  // 1) Granite paving plaza + deep foundation skirt down to y = -3.5 m
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: PLAZA_Y,
    skirtDepth: SKIRT_DEPTH,
    topHex: '#b8b1a5',
    sideHex: '#7d776e',
    copingHex: '#a59e92',
    batter: 0.25,
    courses: 1,
  });

  // Central granite market stone runner & dark basalt curb strips
  addQuad(b, [-3.1, PLAZA_Y + 0.03, hz - 0.15], [3.1, PLAZA_Y + 0.03, hz - 0.15], [3.1, PLAZA_Y + 0.03, -hz + 0.15], [-3.1, PLAZA_Y + 0.03, -hz + 0.15], '#ccc5ba', 0);
  for (const pz of [-4.2, 0.0, 4.2]) {
    addQuad(b, [-2.7, PLAZA_Y + 0.05, pz + 0.85], [2.7, PLAZA_Y + 0.05, pz + 0.85], [2.7, PLAZA_Y + 0.05, pz - 0.85], [-2.7, PLAZA_Y + 0.05, pz - 0.85], '#bfb7aa', 0);
  }
  addQuad(b, [-3.35, PLAZA_Y + 0.04, hz - 0.15], [-3.08, PLAZA_Y + 0.04, hz - 0.15], [-3.08, PLAZA_Y + 0.04, -hz + 0.15], [-3.35, PLAZA_Y + 0.04, -hz + 0.15], '#585c62', 0);
  addQuad(b, [3.08, PLAZA_Y + 0.04, hz - 0.15], [3.35, PLAZA_Y + 0.04, hz - 0.15], [3.35, PLAZA_Y + 0.04, -hz + 0.15], [3.08, PLAZA_Y + 0.04, -hz + 0.15], '#585c62', 0);

  // 2) Grand Traditional Hanok Market Entrance Gate at z = +3.1
  const gz = 3.1;
  const colTop = PLAZA_Y + 4.45; // y = 5.45 m
  const mainCols = [-5.95, -3.65, 3.65, 5.95];
  for (const cx of mainCols) {
    // Granite column pedestal (chuseok) + tapered crimson timber column
    addBox(b, cx - 0.36, cx + 0.36, PLAZA_Y, PLAZA_Y + 0.50, gz - 0.36, gz + 0.36, '#b5afa3', 0);
    addPolyFrustum(b, { cx, cz: gz, y0: PLAZA_Y + 0.50, y1: colTop, r0: 0.24, r1: 0.20, sides: 6, hex: PALETTE.crimson, capTop: false });
  }
  // Auxiliary brace posts (hwalju) on the two outer piers
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * 5.95;
      addPillar(b, px - 0.10, px + 0.10, PLAZA_Y, colTop - 0.35, gz + sz * 0.72 - 0.10, gz + sz * 0.72 + 0.10, '#78261d', 0);
    }
  }

  // Side wing traditional plaster and stone wainscot panels between outer and inner gate piers
  for (const sx of [-1, 1]) {
    const xA = sx < 0 ? -5.80 : 3.80;
    const xB = sx < 0 ? -3.80 : 5.80;
    addBox(b, xA, xB, PLAZA_Y, PLAZA_Y + 1.05, gz - 0.20, gz + 0.20, '#8b857b', 0);
    addBox(b, xA, xB, PLAZA_Y + 1.05, colTop - 0.42, gz - 0.14, gz + 0.14, PALETTE.plaster, 0);
    const w0 = (xA + xB) * 0.5 - 0.52;
    const w1 = (xA + xB) * 0.5 + 0.52;
    addQuad(b, [w0, PLAZA_Y + 1.85, gz + 0.16], [w1, PLAZA_Y + 1.85, gz + 0.16], [w1, PLAZA_Y + 3.05, gz + 0.16], [w0, PLAZA_Y + 3.05, gz + 0.16], PALETTE.glowWarm, BUCKET.GLOW);
  }

  // Dancheong crossbeam lintels spanning the pedestrian entrance
  addBox(b, -6.45, 6.45, colTop - 0.42, colTop - 0.08, gz - 0.32, gz + 0.32, PALETTE.crimson, 0);
  addBox(b, -6.65, 6.65, colTop - 0.08, colTop + 0.26, gz - 0.44, gz + 0.44, PALETTE.celadon, 0);
  addBox(b, -6.80, 6.80, colTop + 0.26, colTop + 0.52, gz - 0.50, gz + 0.50, PALETTE.ochre, 0);
  // Alternating crimson/celadon dapo bracket blocks on front fascia
  for (let i = -2; i <= 2; i++) {
    const bx = i * 2.45;
    addBox(b, bx - 0.20, bx + 0.20, colTop - 0.02, colTop + 0.28, gz + 0.42, gz + 0.66, i % 2 === 0 ? '#48755f' : '#9c3e2e', 0);
  }

  // Glowing horizontal Korean market signboard fascia above the gate opening (+Z and -Z)
  addBox(b, -3.55, 3.55, colTop - 0.78, colTop + 0.16, gz + 0.42, gz + 0.62, '#2a2018', 0);
  addQuad(b, [-3.35, colTop - 0.66, gz + 0.64], [3.35, colTop - 0.66, gz + 0.64], [3.35, colTop + 0.04, gz + 0.64], [-3.35, colTop + 0.04, gz + 0.64], '#ffeaab', BUCKET.GLOW);
  for (const gx of [-2.1, -1.05, 0.0, 1.05, 2.1]) {
    addQuad(b, [gx - 0.24, colTop - 0.48, gz + 0.66], [gx + 0.24, colTop - 0.48, gz + 0.66], [gx + 0.24, colTop - 0.14, gz + 0.66], [gx - 0.24, colTop - 0.14, gz + 0.66], '#382418', 0);
  }
  addQuad(b, [3.0, colTop - 0.58, gz - 0.44], [-3.0, colTop - 0.58, gz - 0.44], [-3.0, colTop - 0.04, gz - 0.44], [3.0, colTop - 0.04, gz - 0.44], '#ffe59a', BUCKET.GLOW);

  // Curved giwa tile hip-and-gable roof (paljak-jibung) rising to 9.50 m
  addPaljakRoof(b, {
    cx: 0,
    cz: gz,
    eaveX: 7.45,
    eaveZ: 2.45,
    ridgeX: 5.05,
    eaveH: colTop + 0.46,
    ridgeH: 8.85,
    topH: 9.50,
    eaveLift: 0.56,
    ridgeLift: 0.24,
    xSegs: 3,
    zSegs: 2,
    addGlow: true,
    glowHex: '#f8dc96',
  });

  // 3) Flanking Traditional Market Shopfronts, Striped Awnings, and Produce Stalls
  for (const sx of [-1, 1]) {
    const xWall0 = sx < 0 ? -8.40 : 6.15;
    const xWall1 = sx < 0 ? -6.15 : 8.40;
    addBox(b, xWall0, xWall1, PLAZA_Y, PLAZA_Y + 3.35, -6.05, 1.35, PALETTE.plaster, 0);
    const xRoof0 = sx < 0 ? -8.70 : 5.85;
    const xRoof1 = sx < 0 ? -5.85 : 8.70;
    addTaperedBox(b, xRoof0, xRoof1, -6.30, 1.55, xRoof0 + 0.55, xRoof1 - 0.55, -5.80, 1.05, PLAZA_Y + 3.32, PLAZA_Y + 4.35, PALETTE.giwaDark, true, 0);

    // Warm shopfront transom windows
    const wx = sx < 0 ? xWall1 + 0.03 : xWall0 - 0.03;
    for (const wz of [-4.1, -0.75]) {
      if (sx < 0) {
        addQuad(b, [wx, PLAZA_Y + 2.30, wz + 1.15], [wx, PLAZA_Y + 2.30, wz - 1.15], [wx, PLAZA_Y + 3.05, wz - 1.15], [wx, PLAZA_Y + 3.05, wz + 1.15], '#ffe49e', BUCKET.GLOW);
      } else {
        addQuad(b, [wx, PLAZA_Y + 2.30, wz - 1.15], [wx, PLAZA_Y + 2.30, wz + 1.15], [wx, PLAZA_Y + 3.05, wz + 1.15], [wx, PLAZA_Y + 3.05, wz - 1.15], '#ffe49e', BUCKET.GLOW);
      }
    }

    // Colorful red/blue/ochre striped market awnings
    addStripedAwning(b, {
      xOuter: sx * 6.18,
      xInner: sx * 3.85,
      yHigh: PLAZA_Y + 2.74,
      yLow: PLAZA_Y + 2.18,
      z0: -5.95,
      z1: 1.20,
      stripes: 5,
      colors: sx < 0
        ? ['#c6392c', '#f2e8d5', '#2a5c8a', '#f2e8d5', '#d69a36']
        : ['#d69a36', '#f2e8d5', '#c6392c', '#f2e8d5', '#2a5c8a'],
    });

    // Timber awning support posts
    for (const pz of [-5.5, 0.85]) {
      addPillar(b, sx * 4.00 - 0.06, sx * 4.00 + 0.06, PLAZA_Y, PLAZA_Y + 2.20, pz - 0.06, pz + 0.06, '#5c3c24', 0);
    }

    // Wooden produce stalls with colorful fruit & vegetable crates
    addProduceStall(b, {
      side: sx,
      zCenter: -0.75,
      len: 2.95,
      y: PLAZA_Y,
      crateColors: sx < 0 ? ['#cc362b', '#e68824'] : ['#d9b644', '#4f853c'],
    });
    addProduceStall(b, {
      side: sx,
      zCenter: -4.25,
      len: 2.95,
      y: PLAZA_Y,
      crateColors: sx < 0 ? ['#588c3a', '#e38528'] : ['#c7342b', '#618f3d'],
    });
  }

  // 4) Traditional hanging paper lanterns (cheongsachorong) along gate and market street
  for (const lz of [-4.0, -0.8]) {
    addStrut(b, [-3.9, PLAZA_Y + 3.55, lz], [3.9, PLAZA_Y + 3.55, lz], 0.025, '#3c2a1e', 0);
    addHangingLantern(b, -2.15, lz, PLAZA_Y + 3.55, 0.95, 'cheongsa', false);
    addHangingLantern(b, 2.15, lz, PLAZA_Y + 3.55, 0.95, 'cheongsa', false);
  }
  addHangingLantern(b, -2.25, gz + 0.15, colTop - 0.48, 1.05, 'cheongsa', true);
  addHangingLantern(b, 2.25, gz + 0.15, colTop - 0.48, 1.05, 'cheongsa', true);

  // 5) Granite bollards framing the front entrance plaza
  for (const bx of [-4.3, -2.55, 2.55, 4.3]) {
    addPolyFrustum(b, { cx: bx, cz: 5.85, y0: PLAZA_Y, y1: PLAZA_Y + 0.80, r0: 0.22, r1: 0.16, sides: 4, hex: '#b6b0a4' });
  }

  const coll = [
    [-8.6, -3.55, -6.2, 4.1, 8.5],
    [3.55, 8.6, -6.2, 4.1, 8.5],
  ];
  return { b, coll };
}

// ============================================================================
// Archetype 2: shared-kr-market-arcade.glb
// Footprint ~18 m x 16 m, height ~10.2 m, 2 draw calls, ~50-75 KB
// ============================================================================

function buildArcadeMarket() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.14 },
    emissive: [0.86, 0.68, 0.36],
    seed: 5201,
  });

  const hx = 8.75;
  const hz = 7.75;

  // 1) Patterned granite pedestrian plaza + deep foundation skirt down to y = -3.5 m
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: PLAZA_Y,
    skirtDepth: SKIRT_DEPTH,
    topHex: '#beb9af',
    sideHex: '#7c7872',
    copingHex: '#a7a298',
    batter: 0.25,
    courses: 1,
  });

  // Patterned pedestrian avenue with granite geometric bands
  addQuad(b, [-3.4, PLAZA_Y + 0.03, hz - 0.15], [3.4, PLAZA_Y + 0.03, hz - 0.15], [3.4, PLAZA_Y + 0.03, -hz + 0.15], [-3.4, PLAZA_Y + 0.03, -hz + 0.15], '#d0cbc1', 0);
  for (const pz of [-5.2, -1.2, 2.8, 6.2]) {
    addQuad(b, [-2.75, PLAZA_Y + 0.05, pz + 0.72], [2.75, PLAZA_Y + 0.05, pz + 0.72], [2.75, PLAZA_Y + 0.05, pz - 0.72], [-2.75, PLAZA_Y + 0.05, pz - 0.72], '#b7aa97', 0);
  }
  addQuad(b, [-3.62, PLAZA_Y + 0.04, hz - 0.15], [-3.38, PLAZA_Y + 0.04, hz - 0.15], [-3.38, PLAZA_Y + 0.04, -hz + 0.15], [-3.62, PLAZA_Y + 0.04, -hz + 0.15], '#555b62', 0);
  addQuad(b, [3.38, PLAZA_Y + 0.04, hz - 0.15], [3.62, PLAZA_Y + 0.04, hz - 0.15], [3.62, PLAZA_Y + 0.04, -hz + 0.15], [3.38, PLAZA_Y + 0.04, -hz + 0.15], '#555b62', 0);

  // 2) Flanking Two-Story Market Shopfront Buildings
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -8.55 : 5.15;
    const x1 = sx < 0 ? -5.15 : 8.55;
    addBox(b, x0, x1, PLAZA_Y, PLAZA_Y + 3.05, -7.20, 4.15, '#c7bfb2', 0);
    addBox(b, x0, x1, PLAZA_Y + 3.05, PLAZA_Y + 5.90, -7.20, 4.15, sx < 0 ? '#b98b6c' : '#b28568', 0);

    // Colorful horizontal 1F/2F shopfront fascia sign strips (front quads facing street)
    const fx = sx < 0 ? x1 + 0.03 : x0 - 0.03;
    const signBands = [
      [-6.8, -3.4, sx < 0 ? '#2f5478' : '#b64636'],
      [-3.1, 0.3, sx < 0 ? '#b84836' : '#3a7254'],
      [0.6, 3.8, sx < 0 ? '#3b7355' : '#2f5478'],
    ];
    for (const [sz0, sz1, hex] of signBands) {
      if (sx < 0) {
        addQuad(b, [fx, PLAZA_Y + 2.75, sz1], [fx, PLAZA_Y + 2.75, sz0], [fx, PLAZA_Y + 3.40, sz0], [fx, PLAZA_Y + 3.40, sz1], hex, 0);
      } else {
        addQuad(b, [fx, PLAZA_Y + 2.75, sz0], [fx, PLAZA_Y + 2.75, sz1], [fx, PLAZA_Y + 3.40, sz1], [fx, PLAZA_Y + 3.40, sz0], hex, 0);
      }
    }

    // Glowing 2F shopfront windows
    for (const wz of [-5.1, -1.4, 2.2]) {
      if (sx < 0) {
        addQuad(b, [fx + 0.01, PLAZA_Y + 3.90, wz + 1.15], [fx + 0.01, PLAZA_Y + 3.90, wz - 1.15], [fx + 0.01, PLAZA_Y + 5.15, wz - 1.15], [fx + 0.01, PLAZA_Y + 5.15, wz + 1.15], '#ffe6a6', BUCKET.GLOW);
      } else {
        addQuad(b, [fx - 0.01, PLAZA_Y + 3.90, wz - 1.15], [fx - 0.01, PLAZA_Y + 3.90, wz + 1.15], [fx - 0.01, PLAZA_Y + 5.15, wz + 1.15], [fx - 0.01, PLAZA_Y + 5.15, wz - 1.15], '#ffe6a6', BUCKET.GLOW);
      }
    }

    // Projecting striped shopfront awnings
    addStripedAwning(b, {
      xOuter: sx * 5.16,
      xInner: sx * 3.88,
      yHigh: PLAZA_Y + 2.72,
      yLow: PLAZA_Y + 2.26,
      z0: -6.9,
      z1: 3.7,
      stripes: 6,
      colors: sx < 0
        ? ['#c84934', '#f3ede2', '#2d7a78', '#f3ede2']
        : ['#2d7a78', '#f3ede2', '#d69834', '#f3ede2'],
      valanceH: 0.20,
    });
  }

  // 3) Vaulted Steel-Truss Translucent Skylight Arcade Roof spanning the pedestrian street
  const archSpanX = 5.35;
  const archBaseY = PLAZA_Y + 5.45; // 6.45 m
  const archRise = 3.25;            // crown at 9.70 m
  const segs = 6;
  const ribZs = [-6.9, -1.25, 4.35];

  const archPt = (i, z, lift = 0) => {
    const a = Math.PI - (i / segs) * Math.PI;
    return [Math.cos(a) * archSpanX, archBaseY + Math.sin(a) * archRise + lift, z];
  };

  // Translucent-look sky-tinted polycarbonate skylight vault panels
  for (let ri = 0; ri < ribZs.length - 1; ri++) {
    const z0 = ribZs[ri];
    const z1 = ribZs[ri + 1];
    for (let i = 0; i < segs; i++) {
      const p00 = archPt(i, z0);
      const p10 = archPt(i + 1, z0);
      const p11 = archPt(i + 1, z1);
      const p01 = archPt(i, z1);
      addQuad(b, p01, p11, p10, p00, (i + ri) % 2 === 0 ? '#bdd7e8' : '#cfe3f0', 0);
    }
  }
  // Arched steel truss ribs + springline tie-rods
  for (const rz of ribZs) {
    for (let i = 0; i < segs; i++) {
      addStrut(b, archPt(i, rz, 0.08), archPt(i + 1, rz, 0.08), 0.14, '#3a444f', 0);
    }
    addStrut(b, [-archSpanX + 0.2, archBaseY + 0.05, rz], [archSpanX - 0.2, archBaseY + 0.05, rz], 0.05, '#46505c', 0);
  }
  // Longitudinal steel ridge beam + glowing arcade skylight ceiling lantern strip
  addStrut(b, [0, archBaseY + archRise + 0.14, ribZs[0]], [0, archBaseY + archRise + 0.14, ribZs[ribZs.length - 1]], 0.14, '#343e48', 0);
  addQuad(
    b,
    [-0.45, archBaseY + archRise - 0.38, ribZs[ribZs.length - 1] - 0.2],
    [0.45, archBaseY + archRise - 0.38, ribZs[ribZs.length - 1] - 0.2],
    [0.45, archBaseY + archRise - 0.38, ribZs[0] + 0.2],
    [-0.45, archBaseY + archRise - 0.38, ribZs[0] + 0.2],
    '#ffecb5',
    BUCKET.GLOW
  );

  // 4) Modern Arch Entrance Portal & Luminous Signboard Fascia at z = +4.45
  const pz = 4.45;
  for (const sx of [-1, 1]) {
    addBox(b, sx * 5.25 - 0.48, sx * 5.25 + 0.48, PLAZA_Y, PLAZA_Y + 6.30, pz - 0.46, pz + 0.46, '#3c4652', 0);
    addBox(b, sx * 5.25 - 0.56, sx * 5.25 + 0.56, PLAZA_Y, PLAZA_Y + 1.85, pz - 0.54, pz + 0.54, '#9c968d', 0);
    addQuad(
      b,
      [sx * 4.76 - 0.10, PLAZA_Y + 2.0, pz + 0.48],
      [sx * 4.76 + 0.10, PLAZA_Y + 2.0, pz + 0.48],
      [sx * 4.76 + 0.10, PLAZA_Y + 6.1, pz + 0.48],
      [sx * 4.76 - 0.10, PLAZA_Y + 6.1, pz + 0.48],
      sx < 0 ? '#c84b36' : '#2d7a78',
      0
    );
  }
  // Sweeping modern portal arch crest rising cleanly to 10.20 m
  for (let i = 0; i < segs; i++) {
    addStrut(b, archPt(i, pz + 0.22, 0.30), archPt(i + 1, pz + 0.22, 0.30), 0.16, i % 2 === 0 ? '#c84b36' : '#d89f38', 0);
  }
  addBox(b, -1.65, 1.65, 9.75, 10.20, pz - 0.08, pz + 0.42, '#2f4b68', 0);

  // Wide luminous modern market signboard fascia spanning the portal
  addBox(b, -4.95, 4.95, PLAZA_Y + 5.05, PLAZA_Y + 6.32, pz + 0.10, pz + 0.54, '#2b343e', 0);
  addQuad(b, [-4.72, PLAZA_Y + 5.20, pz + 0.56], [4.72, PLAZA_Y + 5.20, pz + 0.56], [4.72, PLAZA_Y + 6.18, pz + 0.56], [-4.72, PLAZA_Y + 6.18, pz + 0.56], '#fff0bd', BUCKET.GLOW);
  for (const gx of [-3.2, -1.9, -0.6, 0.6, 1.9, 3.2]) {
    addQuad(b, [gx - 0.26, PLAZA_Y + 5.48, pz + 0.58], [gx + 0.26, PLAZA_Y + 5.48, pz + 0.58], [gx + 0.26, PLAZA_Y + 5.92, pz + 0.58], [gx - 0.26, PLAZA_Y + 5.92, pz + 0.58], '#2b343e', 0);
  }

  // 5) Street Food / Snack Stalls with warm evening lantern lighting
  const snackStalls = [
    [-1, 0.8],
    [1, -2.6],
    [-1, -4.6],
    [1, 1.4],
  ];
  for (const [side, sz] of snackStalls) {
    const x0 = side < 0 ? -5.05 : 3.95;
    const x1 = side < 0 ? -3.95 : 5.05;
    addBox(b, x0, x1, PLAZA_Y, PLAZA_Y + 0.94, sz - 1.15, sz + 1.15, '#9ea6ae', 0);
    // Colorful street-food trays (tteokbokki crimson + odeng amber)
    addQuad(b, [x0 + 0.12, PLAZA_Y + 0.97, sz - 0.10], [x1 - 0.12, PLAZA_Y + 0.97, sz - 0.10], [x1 - 0.12, PLAZA_Y + 0.97, sz - 0.92], [x0 + 0.12, PLAZA_Y + 0.97, sz - 0.92], '#c63628', 0);
    addQuad(b, [x0 + 0.12, PLAZA_Y + 0.97, sz + 0.92], [x1 - 0.12, PLAZA_Y + 0.97, sz + 0.92], [x1 - 0.12, PLAZA_Y + 0.97, sz + 0.10], [x0 + 0.12, PLAZA_Y + 0.97, sz + 0.10], '#daa43c', 0);
    // Warm glowing stall menu strip + hanging evening market lantern
    const gx = side < 0 ? x1 + 0.02 : x0 - 0.02;
    if (side < 0) {
      addQuad(b, [gx, PLAZA_Y + 1.88, sz + 0.85], [gx, PLAZA_Y + 1.88, sz - 0.85], [gx, PLAZA_Y + 2.15, sz - 0.85], [gx, PLAZA_Y + 2.15, sz + 0.85], '#ffe59c', BUCKET.GLOW);
    } else {
      addQuad(b, [gx, PLAZA_Y + 1.88, sz - 0.85], [gx, PLAZA_Y + 1.88, sz + 0.85], [gx, PLAZA_Y + 2.15, sz + 0.85], [gx, PLAZA_Y + 2.15, sz - 0.85], '#ffe59c', BUCKET.GLOW);
    }
    addHangingLantern(b, side * 3.55, sz, PLAZA_Y + 2.45, 0.75, 'warm');
  }

  // 6) Plaza Benches, Planters, and Luminous Entrance Bollards
  for (const sx of [-1, 1]) {
    const px = sx * 6.45;
    addBox(b, px - 0.95, px + 0.95, PLAZA_Y, PLAZA_Y + 0.58, 5.55, 6.95, '#9d988e', 0);
    addBlob(b, {
      x: px,
      y: PLAZA_Y + 1.02,
      z: 6.25,
      rx: 0.78,
      ry: 0.56,
      rz: 0.68,
      shadeHex: '#284a2a',
      midHex: '#3f6e3c',
      sunHex: '#5c8c4c',
      jit: 0.12,
      sub: 0,
      seed: sx < 0 ? 5210 : 5211,
    });
    addLeanBench(b, sx * 4.45, 6.25, PLAZA_Y, sx);
    addPolyFrustum(b, { cx: sx * 3.15, cz: 6.95, y0: PLAZA_Y, y1: PLAZA_Y + 0.65, r0: 0.15, r1: 0.14, sides: 5, hex: '#434b54' });
    addPolyFrustum(b, { cx: sx * 3.15, cz: 6.95, y0: PLAZA_Y + 0.65, y1: PLAZA_Y + 0.84, r0: 0.14, r1: 0.14, sides: 5, hex: '#ffebb0', bucket: BUCKET.GLOW });
  }

  const coll = [
    [-8.7, -3.75, -7.3, 5.1, 9.2],
    [3.75, 8.7, -7.3, 5.1, 9.2],
  ];
  return { b, coll };
}

// ============================================================================
// Archetype 3: shared-kr-market-seafood.glb
// Footprint ~18 m x 15 m, height ~9.0 m, 2 draw calls, ~50-75 KB
// ============================================================================

function buildSeafoodMarket() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.12 },
    emissive: [0.56, 0.84, 0.94],
    seed: 5301,
  });

  const hx = 8.75;
  const hz = 7.25;

  // 1) Concrete quay plaza + deep foundation skirt down to y = -3.5 m
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: PLAZA_Y,
    skirtDepth: SKIRT_DEPTH,
    topHex: '#9da4ab',
    sideHex: '#6c747c',
    copingHex: '#8a929b',
    batter: 0.25,
    courses: 1,
  });

  // Central quay market walkway, drainage grate, maritime navy curbs, and yellow safety stripe
  addQuad(b, [-3.2, PLAZA_Y + 0.03, hz - 0.15], [3.2, PLAZA_Y + 0.03, hz - 0.15], [3.2, PLAZA_Y + 0.03, -hz + 0.15], [-3.2, PLAZA_Y + 0.03, -hz + 0.15], '#86909a', 0);
  addQuad(b, [-0.22, PLAZA_Y + 0.05, hz - 0.45], [0.22, PLAZA_Y + 0.05, hz - 0.45], [0.22, PLAZA_Y + 0.05, -hz + 0.45], [-0.22, PLAZA_Y + 0.05, -hz + 0.45], '#4c545e', 0);
  addQuad(b, [-3.44, PLAZA_Y + 0.04, hz - 0.20], [-3.18, PLAZA_Y + 0.04, hz - 0.20], [-3.18, PLAZA_Y + 0.04, -hz + 0.20], [-3.44, PLAZA_Y + 0.04, -hz + 0.20], '#255586', 0);
  addQuad(b, [3.18, PLAZA_Y + 0.04, hz - 0.20], [3.44, PLAZA_Y + 0.04, hz - 0.20], [3.44, PLAZA_Y + 0.04, -hz + 0.20], [3.18, PLAZA_Y + 0.04, -hz + 0.20], '#255586', 0);
  addQuad(b, [-hx + 0.20, PLAZA_Y + 0.05, hz - 0.18], [hx - 0.20, PLAZA_Y + 0.05, hz - 0.18], [hx - 0.20, PLAZA_Y + 0.05, hz - 0.52], [-hx + 0.20, PLAZA_Y + 0.05, hz - 0.52], '#d4a62e', 0);

  // 2) Maritime Blue-and-White Wave-Ribbed Steel Canopy Gate at z = +3.55
  const gz = 3.55;
  for (const sx of [-1, 1]) {
    addBox(b, sx * 5.2 - 0.54, sx * 5.2 + 0.54, PLAZA_Y, PLAZA_Y + 1.55, gz - 0.54, gz + 0.54, '#1f4975', 0);
    addTaperedBox(b, sx * 5.2 - 0.44, sx * 5.2 + 0.44, gz - 0.44, gz + 0.44, sx * 5.2 - 0.34, sx * 5.2 + 0.34, gz - 0.34, gz + 0.34, PLAZA_Y + 1.55, PLAZA_Y + 6.15, '#e8eff5', true, 0);
    addStrut(b, [sx * 5.2, PLAZA_Y + 4.4, gz], [sx * 7.5, PLAZA_Y + 6.1, gz], 0.10, '#22598f', 0);
    addStrut(b, [sx * 5.2, PLAZA_Y + 4.4, gz], [sx * 2.6, PLAZA_Y + 6.6, gz], 0.10, '#22598f', 0);
  }

  // Sculptural undulating wave-ribbed steel canopy roof cresting at y = 9.00 m
  const waveSegs = 8;
  const waveX = 7.8;
  const waveZ0 = gz - 1.90;
  const waveZ1 = gz + 1.90;
  const waveY = lx => {
    const u = lx / waveX;
    return 7.35 + 1.25 * Math.cos(u * Math.PI * 0.5) + 0.40 * Math.cos(u * Math.PI * 2.0);
  };
  for (let i = 0; i < waveSegs; i++) {
    const x0 = -waveX + (i / waveSegs) * (waveX * 2);
    const x1 = -waveX + ((i + 1) / waveSegs) * (waveX * 2);
    const y0 = waveY(x0);
    const y1 = waveY(x1);
    const roofHex = i % 3 === 0 ? '#1b5a99' : (i % 3 === 1 ? '#e8eff5' : '#2a82a6');
    addQuad(b, [x0, y0, waveZ1], [x1, y1, waveZ1], [x1, y1, waveZ0], [x0, y0, waveZ0], roofHex, 0);
    addQuad(b, [x0, y0 - 0.32, waveZ1], [x1, y1 - 0.32, waveZ1], [x1, y1, waveZ1], [x0, y0, waveZ1], i % 2 === 0 ? '#184b80' : '#dce6ee', 0);
    addQuad(b, [x1, y1 - 0.32, waveZ0], [x0, y0 - 0.32, waveZ0], [x0, y0, waveZ0], [x1, y1, waveZ0], i % 2 === 0 ? '#184b80' : '#dce6ee', 0);
    if (i === 2 || i === 4 || i === 6) {
      addStrut(b, [x0, y0 - 0.24, waveZ0], [x0, y0 - 0.24, waveZ1], 0.08, '#284560', 0);
    }
  }

  // Glowing horizontal seafood market signboard fascia (+Z and -Z)
  addBox(b, -4.85, 4.85, PLAZA_Y + 4.35, PLAZA_Y + 5.50, gz + 0.18, gz + 0.56, '#193d63', 0);
  addQuad(b, [-4.62, PLAZA_Y + 4.50, gz + 0.58], [4.62, PLAZA_Y + 4.50, gz + 0.58], [4.62, PLAZA_Y + 5.36, gz + 0.58], [-4.62, PLAZA_Y + 5.36, gz + 0.58], '#d8f6ff', BUCKET.GLOW);
  for (const gx of [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0]) {
    addQuad(b, [gx - 0.24, PLAZA_Y + 4.74, gz + 0.60], [gx + 0.24, PLAZA_Y + 4.74, gz + 0.60], [gx + 0.24, PLAZA_Y + 5.14, gz + 0.60], [gx - 0.24, PLAZA_Y + 5.14, gz + 0.60], '#193d63', 0);
  }
  addQuad(b, [4.2, PLAZA_Y + 4.55, gz - 0.40], [-4.2, PLAZA_Y + 4.55, gz - 0.40], [-4.2, PLAZA_Y + 5.28, gz - 0.40], [4.2, PLAZA_Y + 5.28, gz - 0.40], '#cdf2ff', BUCKET.GLOW);

  // 3) Flanking Seafood Stall Rows: Awnings, Glowing Live-Seafood Tanks, Blue Fish Crates, Red Rubber Tubs
  for (const sx of [-1, 1]) {
    const xBack0 = sx < 0 ? -8.45 : 6.55;
    const xBack1 = sx < 0 ? -6.55 : 8.45;
    addBox(b, xBack0, xBack1, PLAZA_Y, PLAZA_Y + 3.45, -6.50, 1.80, '#cfd8e0', 0);
    addBox(b, xBack0 - 0.06, xBack1 + 0.06, PLAZA_Y + 3.45, PLAZA_Y + 3.72, -6.56, 1.86, '#1f5a94', 0);

    addStripedAwning(b, {
      xOuter: sx * 6.58,
      xInner: sx * 3.75,
      yHigh: PLAZA_Y + 3.25,
      yLow: PLAZA_Y + 2.68,
      z0: -6.40,
      z1: 1.70,
      stripes: 5,
      colors: ['#1e5f9e', '#eaf1f6', '#2c82a8', '#eaf1f6', '#1e5f9e'],
      valanceH: 0.22,
    });

    for (const pz of [-6.0, -2.35, 1.40]) {
      addPillar(b, sx * 3.92 - 0.06, sx * 3.92 + 0.06, PLAZA_Y, PLAZA_Y + 2.70, pz - 0.06, pz + 0.06, '#7f8b96', 0);
    }

    // 2 wide glowing glass live-seafood aquarium tank banks (hwareo sujo) per side
    for (const tz of [-4.45, -0.35]) {
      const tx0 = sx < 0 ? -6.35 : 5.05;
      const tx1 = sx < 0 ? -5.05 : 6.35;
      addBox(b, tx0, tx1, PLAZA_Y, PLAZA_Y + 0.78, tz - 1.55, tz + 1.55, '#8a95a0', 0);
      addBox(b, tx0 + 0.06, tx1 - 0.06, PLAZA_Y + 0.78, PLAZA_Y + 1.88, tz - 1.48, tz + 1.48, '#8beaff', BUCKET.GLOW);
      addBox(b, tx0, tx1, PLAZA_Y + 1.88, PLAZA_Y + 2.06, tz - 1.56, tz + 1.56, '#465462', 0);
    }

    // Stacked cobalt-blue fish crates + iconic red rubber seafood tubs along the aisle front
    for (const cz of [-4.75, -0.65]) {
      const cx0 = sx < 0 ? -4.85 : 4.02;
      const cx1 = sx < 0 ? -4.02 : 4.85;
      addBox(b, cx0, cx1, PLAZA_Y, PLAZA_Y + 0.36, cz - 0.46, cz + 0.46, '#1d69b8', 0);
      addBox(b, cx0 + 0.04, cx1 - 0.04, PLAZA_Y + 0.36, PLAZA_Y + 0.70, cz - 0.42, cz + 0.42, '#2b82d6', 0);
      addQuad(b, [cx0 + 0.08, PLAZA_Y + 0.72, cz + 0.36], [cx1 - 0.08, PLAZA_Y + 0.72, cz + 0.36], [cx1 - 0.08, PLAZA_Y + 0.72, cz - 0.36], [cx0 + 0.08, PLAZA_Y + 0.72, cz - 0.36], '#dce6ee', 0);

      // Red rubber tub (ppalgan gomu darai)
      addPolyFrustum(b, { cx: sx * 4.35, cz: cz + 1.20, y0: PLAZA_Y, y1: PLAZA_Y + 0.44, r0: 0.36, r1: 0.45, sides: 6, hex: '#c82b3e', altHex: '#d8384a' });
    }

    // Striped coastal canvas parasols shading the front quay displays
    const parX = sx * 6.35;
    const parZ = 5.25;
    addPillar(b, parX - 0.05, parX + 0.05, PLAZA_Y, PLAZA_Y + 2.55, parZ - 0.05, parZ + 0.05, '#dce3ea', 0);
    addPolyFrustum(b, {
      cx: parX,
      cz: parZ,
      y0: PLAZA_Y + 2.25,
      y1: PLAZA_Y + 2.88,
      r0: 1.48,
      r1: 0.08,
      sides: 6,
      hex: sx < 0 ? '#1f64a8' : '#d24432',
      altHex: '#f1f5f8',
      capTop: false,
    });
    addBox(b, parX - 0.72, parX + 0.72, PLAZA_Y, PLAZA_Y + 0.64, parZ - 0.52, parZ + 0.52, '#256bb3', 0);
  }

  // 4) Cast-iron harbor safety bollards with yellow collars framing the quay entrance
  for (const bx of [-5.6, -3.1, 3.1, 5.6]) {
    addPolyFrustum(b, { cx: bx, cz: 6.40, y0: PLAZA_Y, y1: PLAZA_Y + 0.58, r0: 0.22, r1: 0.17, sides: 6, hex: '#343d48', capTop: false });
    addPolyFrustum(b, { cx: bx, cz: 6.40, y0: PLAZA_Y + 0.58, y1: PLAZA_Y + 0.78, r0: 0.18, r1: 0.15, sides: 6, hex: '#e0b12c' });
  }

  const coll = [
    [-8.7, -3.65, -6.7, 4.5, 8.2],
    [3.65, 8.7, -6.7, 4.5, 8.2],
  ];
  return { b, coll };
}

// ============================================================================
// Archetype Definitions & CC-BY-SA-4.0 Manifests
// ============================================================================

const ARCHETYPES = [
  {
    key: 'hanok-gate',
    id: 'shared-kr-market-hanok-gate',
    prefix: 'kr_mkt_hanok',
    name: 'Reusable Korean Traditional Hanok Market Gate & Plaza (한국 한옥형 전통시장 정문과 장터 광장)',
    origin: [127.1476, 35.8106],
    emissiveNight: 1.35,
    build: buildHanokGateMarket,
    notes: 'Original CC-BY-SA-4.0 procedural reusable Korean traditional market hanok entrance gate and market plaza GLB (curved giwa paljak roof, crimson pillars, glowing signboard fascia, striped awnings, wooden produce stalls with colorful crates, hanging cheongsachorong paper lanterns, granite bollards, and -3.5 m foundation skirt), generated by scripts/gen-reusable-kr-markets.mjs and instanced across regional markets via scripts/regional-landmarks/reusable/markets.json. Dimensions and facade details are estimated architectural archetypes (est, approxFacade, approxDims).',
  },
  {
    key: 'arcade',
    id: 'shared-kr-market-arcade',
    prefix: 'kr_mkt_arcade',
    name: 'Reusable Korean Modern Arcade Traditional Market Entrance (한국 현대식 아케이드 전통시장 입구)',
    origin: [128.58065, 35.86905],
    emissiveNight: 1.35,
    build: buildArcadeMarket,
    notes: 'Original CC-BY-SA-4.0 procedural reusable Korean modern vaulted-arcade traditional market entrance GLB (steel-truss skylight barrel vault, luminous signboard portal, flanking two-story shopfront awnings, street snack stalls with warm evening lanterns, benches, planters, patterned granite plaza, and -3.5 m foundation skirt), generated by scripts/gen-reusable-kr-markets.mjs and instanced across regional markets via scripts/regional-landmarks/reusable/markets.json. Dimensions and facade details are estimated architectural archetypes (est, approxFacade, approxDims).',
  },
  {
    key: 'seafood',
    id: 'shared-kr-market-seafood',
    prefix: 'kr_mkt_seafood',
    name: 'Reusable Korean Harbor Seafood Market Entrance & Plaza (한국 항구 수산시장 입구와 활어 장터)',
    origin: [129.03055, 35.09675],
    emissiveNight: 1.40,
    build: buildSeafoodMarket,
    notes: 'Original CC-BY-SA-4.0 procedural reusable Korean coastal harbor seafood market entrance GLB (maritime blue-and-white wave-ribbed steel canopy gate, luminous cyan-white market fascia, flanking seafood stall rows with glowing glass live-seafood tanks, stacked blue fish crates, red rubber tubs, striped canvas parasols, harbor bollards, and -3.5 m concrete quay skirt), generated by scripts/gen-reusable-kr-markets.mjs and instanced across regional markets via scripts/regional-landmarks/reusable/markets.json. Dimensions and facade details are estimated architectural archetypes (est, approxFacade, approxDims).',
  },
];

// ============================================================================
// 23 Iconic Regional Korean Traditional Market Placements
// ============================================================================

const MARKET_PLACEMENTS = [
  { id: 'busan-jagalchi-market', variant: 'seafood', name: '부산 자갈치시장', enName: 'Busan Jagalchi Seafood Market', gu: '부산 중구', enGu: 'Jung-gu, Busan', lat: 35.09675, lon: 129.03055, ry: 0.14, scale: 1.10 },
  { id: 'busan-gukje-market', variant: 'arcade', name: '부산 국제시장', enName: 'Busan Gukje Market', gu: '부산 중구', enGu: 'Jung-gu, Busan', lat: 35.10115, lon: 129.02785, ry: -0.08, scale: 1.06 },
  { id: 'busan-bujeon-market', variant: 'arcade', name: '부산 부전마켓타운', enName: 'Busan Bujeon Market', gu: '부산 부산진구', enGu: 'Busanjin-gu, Busan', lat: 35.16310, lon: 129.06165, ry: 1.52, scale: 1.04 },
  { id: 'daegu-seomun-market', variant: 'arcade', name: '대구 서문시장', enName: 'Daegu Seomun Market', gu: '대구 중구', enGu: 'Jung-gu, Daegu', lat: 35.86905, lon: 128.58065, ry: 0.05, scale: 1.12 },
  { id: 'daegu-chilseong-market', variant: 'hanok-gate', name: '대구 칠성종합시장', enName: 'Daegu Chilseong Market', gu: '대구 북구', enGu: 'Buk-gu, Daegu', lat: 35.87685, lon: 128.60120, ry: -1.48, scale: 1.02 },
  { id: 'incheon-sinpo-market', variant: 'arcade', name: '인천 신포국제시장', enName: 'Incheon Sinpo International Market', gu: '인천 중구', enGu: 'Jung-gu, Incheon', lat: 37.47145, lon: 126.62695, ry: 0.42, scale: 0.98 },
  { id: 'incheon-soraepogu-market', variant: 'seafood', name: '인천 소래포구 종합어시장', enName: 'Incheon Soraepogu Fish Market', gu: '인천 남동구', enGu: 'Namdong-gu, Incheon', lat: 37.39875, lon: 126.73665, ry: -0.65, scale: 1.08 },
  { id: 'gwangju-yangdong-market', variant: 'arcade', name: '광주 양동전통시장', enName: 'Gwangju Yangdong Market', gu: '광주 서구', enGu: 'Seo-gu, Gwangju', lat: 35.15445, lon: 126.90165, ry: 1.18, scale: 1.05 },
  { id: 'gwangju-songjeong-market', variant: 'hanok-gate', name: '광주 1913송정역시장', enName: 'Gwangju 1913 Songjeong Station Market', gu: '광주 광산구', enGu: 'Gwangsan-gu, Gwangju', lat: 35.13700, lon: 126.79450, ry: -0.22, scale: 0.92 },
  { id: 'daejeon-jungang-market', variant: 'arcade', name: '대전 중앙시장', enName: 'Daejeon Jungang Market', gu: '대전 동구', enGu: 'Dong-gu, Daejeon', lat: 36.32920, lon: 127.43260, ry: 0.32, scale: 1.08 },
  { id: 'ulsan-sinjeong-market', variant: 'arcade', name: '울산 신정시장', enName: 'Ulsan Sinjeong Market', gu: '울산 남구', enGu: 'Nam-gu, Ulsan', lat: 35.54190, lon: 129.31060, ry: -1.12, scale: 0.96 },
  { id: 'suwon-motgol-market', variant: 'hanok-gate', name: '수원 못골종합시장', enName: 'Suwon Motgol Market', gu: '경기 수원시', enGu: 'Suwon, Gyeonggi', lat: 37.27580, lon: 127.02050, ry: 0.85, scale: 0.95 },
  { id: 'chuncheon-jungang-market', variant: 'arcade', name: '춘천 낭만시장', enName: 'Chuncheon Jungang Romantic Market', gu: '강원 춘천시', enGu: 'Chuncheon, Gangwon', lat: 37.87810, lon: 127.72790, ry: 2.35, scale: 0.94 },
  { id: 'gangneung-jungang-market', variant: 'arcade', name: '강릉 중앙시장', enName: 'Gangneung Jungang Market', gu: '강원 강릉시', enGu: 'Gangneung, Gangwon', lat: 37.75405, lon: 128.89895, ry: -0.45, scale: 1.00 },
  { id: 'sokcho-jungang-market', variant: 'seafood', name: '속초 관광수산시장', enName: 'Sokcho Tourist & Fishery Market', gu: '강원 속초시', enGu: 'Sokcho, Gangwon', lat: 38.20445, lon: 128.59020, ry: 1.68, scale: 1.03 },
  { id: 'cheongju-yukgeori-market', variant: 'hanok-gate', name: '청주 육거리종합시장', enName: 'Cheongju Yukgeori Traditional Market', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', lat: 36.63075, lon: 127.48835, ry: -2.10, scale: 1.04 },
  // Jeonju Nambu Market has its own model: scripts/gen-jeonju-nambu-market.mjs
  { id: 'suncheon-utjang-market', variant: 'hanok-gate', name: '순천 웃장 전통시장', enName: 'Suncheon Utjang Traditional Market', gu: '전남 순천시', enGu: 'Suncheon, Jeonnam', lat: 34.96065, lon: 127.48395, ry: 1.38, scale: 0.90 },
  { id: 'yeosu-gyodong-market', variant: 'seafood', name: '여수 교동시장', enName: 'Yeosu Gyodong Seafood Market', gu: '전남 여수시', enGu: 'Yeosu, Jeonnam', lat: 34.73930, lon: 127.73470, ry: -0.88, scale: 0.94 },
  { id: 'andong-gu-market', variant: 'hanok-gate', name: '안동 구시장', enName: 'Andong Gu Traditional Market', gu: '경북 안동시', enGu: 'Andong, Gyeongbuk', lat: 36.56465, lon: 128.72705, ry: 2.84, scale: 0.96 },
  { id: 'pohang-jukdo-market', variant: 'seafood', name: '포항 죽도시장', enName: 'Pohang Jukdo Market', gu: '경북 포항시', enGu: 'Pohang, Gyeongbuk', lat: 36.03615, lon: 129.36945, ry: 1.05, scale: 1.09 },
  { id: 'tongyeong-jungang-market', variant: 'seafood', name: '통영 중앙전통시장', enName: 'Tongyeong Jungang Market', gu: '경남 통영시', enGu: 'Tongyeong, Gyeongnam', lat: 34.84530, lon: 128.42525, ry: -1.72, scale: 0.98 },
  // Jeju Dongmun Market has its own model: scripts/gen-jeju-dongmun-market.mjs
  { id: 'seogwipo-olle-market', variant: 'arcade', name: '서귀포 매일올레시장', enName: 'Seogwipo Maeil Olle Market', gu: '제주 서귀포시', enGu: 'Seogwipo, Jeju', lat: 33.24895, lon: 126.56425, ry: -2.42, scale: 0.92 },
];

async function main() {
  // 1) Generate all 3 reusable archetype GLBs and their CC-BY-SA-4.0 contribution manifests.
  const archStats = new Map();
  const archetypesMeta = {};

  for (const arch of ARCHETYPES) {
    const { b, coll } = arch.build();
    const outPath = path.join(REPO_ROOT, 'public/models/heroes', `${arch.id}.glb`);
    const stats = await exportHeritageGlb(b, { prefix: arch.prefix, outPath });

    const contribDoc = {
      id: arch.id,
      kind: 'landmark',
      name: arch.name,
      files: [`models/heroes/${arch.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: arch.origin,
      notes: arch.notes,
    };
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${arch.id}.json`);
    fs.mkdirSync(path.dirname(contribPath), { recursive: true });
    fs.writeFileSync(contribPath, JSON.stringify(contribDoc, null, 2) + '\n', 'utf8');

    archStats.set(arch.key, { arch, stats, coll });
    archetypesMeta[arch.key] = {
      id: arch.id,
      glb: `models/heroes/${arch.id}.glb`,
      manifest: `contributions/assets/${arch.id}.json`,
      bytes: stats.bytes,
      triangles: stats.triangles,
      drawCalls: stats.drawCalls,
      baseHeight: Number(stats.maxY.toFixed(2)),
      minY: Number(stats.minY.toFixed(2)),
      footprint: [Number(stats.spanX.toFixed(2)), Number(stats.spanZ.toFixed(2))],
    };

    console.log(
      `[gen-kr-markets] ${arch.id}: ${(stats.bytes / 1024).toFixed(1)} KB, ${stats.triangles} tris, ` +
      `${stats.drawCalls} draws, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, ` +
      `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}]`
    );
  }

  // 2) Load world-static.json and en.json read-only to verify clearances, uniqueness, and i18n compatibility.
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (la1, lo1, la2, lo2) => Math.hypot((lo1 - lo2) * O.kx, (la2 - la1) * O.kz);

  const existingHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const existingIds = new Set(existingHeroes.map(h => h.id));
  const existingNames = new Set(existingHeroes.map(h => h.name));

  const seenIds = new Set();
  const seenKoNames = new Set();
  const seenEnNames = new Set();

  for (let i = 0; i < MARKET_PLACEMENTS.length; i++) {
    const p = MARKET_PLACEMENTS[i];
    if (!archStats.has(p.variant)) throw new Error(`Unknown variant "${p.variant}" for ${p.id}`);
    if (seenIds.has(p.id)) throw new Error(`Duplicate market id: ${p.id}`);
    if (seenKoNames.has(p.name)) throw new Error(`Duplicate Korean market name: ${p.name}`);
    if (seenEnNames.has(p.enName)) throw new Error(`Duplicate English market name: ${p.enName}`);
    if (existingIds.has(p.id)) throw new Error(`Market id already exists in world-static.json: ${p.id}`);
    if (existingNames.has(p.name)) throw new Error(`Market name already exists in world-static.json: ${p.name}`);
    if (Object.prototype.hasOwnProperty.call(enJson, p.name) && enJson[p.name] !== p.enName) {
      throw new Error(`i18n conflict for "${p.name}": existing="${enJson[p.name]}" vs "${p.enName}"`);
    }
    if (Object.prototype.hasOwnProperty.call(enJson, p.gu) && enJson[p.gu] !== p.enGu) {
      throw new Error(`i18n conflict for "${p.gu}": existing="${enJson[p.gu]}" vs "${p.enGu}"`);
    }
    if (p.scale < 0.88 || p.scale > 1.12) {
      throw new Error(`Scale ${p.scale} out of [0.88, 1.12] for ${p.id}`);
    }

    for (const h of existingHeroes) {
      const d = distM(p.lat, p.lon, h.lat, h.lon);
      if (d < 220) {
        throw new Error(`${p.id} is only ${d.toFixed(1)} m from existing landmark ${h.id} (min 220 m)`);
      }
    }
    for (let j = 0; j < i; j++) {
      const q = MARKET_PLACEMENTS[j];
      const d = distM(p.lat, p.lon, q.lat, q.lon);
      if (d < 220) {
        throw new Error(`${p.id} is only ${d.toFixed(1)} m from ${q.id} (min 220 m)`);
      }
    }

    seenIds.add(p.id);
    seenKoNames.add(p.name);
    seenEnNames.add(p.enName);
  }

  // 3) Sample real Terrarium DEM elevation for all placements in one batch.
  const xzPts = MARKET_PLACEMENTS.map(p => latLonToXZ(p.lat, p.lon, REPO_ROOT));
  const demValues = sampleDemPoints(xzPts, CACHE_DIR);

  const landmarks = [];
  const allI18n = {};

  for (let i = 0; i < MARKET_PLACEMENTS.length; i++) {
    const p = MARKET_PLACEMENTS[i];
    const demY = demValues[i];
    if (!Number.isFinite(demY)) {
      throw new Error(`Non-finite DEM sample for ${p.id}: ${demY}`);
    }

    const { arch, stats, coll: baseColl } = archStats.get(p.variant);
    const scaledColl = baseColl.map(([x0, x1, z0, z1, ch]) => [
      Number((x0 * p.scale).toFixed(2)),
      Number((x1 * p.scale).toFixed(2)),
      Number((z0 * p.scale).toFixed(2)),
      Number((z1 * p.scale).toFixed(2)),
      Number((ch * p.scale).toFixed(2)),
    ]);

    const halfDiag = (Math.hypot(stats.spanX, stats.spanZ) * 0.5) * p.scale;
    const h = Number((stats.maxY * p.scale).toFixed(2));
    const r = Math.ceil(halfDiag + 1);

    allI18n[p.name] = p.enName;
    allI18n[p.gu] = p.enGu;

    landmarks.push({
      variant: p.variant,
      hero: {
        id: p.id,
        name: p.name,
        gu: p.gu,
        lat: p.lat,
        lon: p.lon,
        h,
        exclusionRadius: 13,
        kr: 1,
        est: 1,
      },
      demY: Number(demY.toFixed(2)),
      meta: {
        id: p.id,
        r,
        far: false,
        near: 1100,
        pre: 260,
        ev: 520,
        approxFacade: true,
        approxDims: true,
        emissiveNight: arch.emissiveNight,
        glb: `models/heroes/${arch.id}.glb`,
        ry: p.ry,
        scale: p.scale,
        coll: scaledColl,
        yOff: -1.0,
      },
      treeClear: [p.lat, p.lon, Math.max(13, r), `전통시장 ${p.name}`],
      i18n: {
        [p.name]: p.enName,
        [p.gu]: p.enGu,
      },
    });
  }

  const catalogDoc = {
    catalog: 'reusable-kr-markets',
    batch: 'reusable-kr-markets',
    testFile: 'tests/reusable-kr-markets.mjs',
    archetypes: archetypesMeta,
    i18n: allI18n,
    landmarks,
  };

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/markets.json');
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');
  console.log(`[gen-kr-markets] Wrote ${landmarks.length} market placements to ${path.relative(REPO_ROOT, catalogPath)}`);
}

await main();
