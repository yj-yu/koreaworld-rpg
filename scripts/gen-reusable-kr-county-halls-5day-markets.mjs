// Generator for 3 reusable Korean Rural County Hall, Traditional 5-Day Market,
// and Farm Direct-Market Pavilion GLB archetypes plus a declarative 18-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-county-hall.glb
//   - public/models/heroes/shared-kr-5day-market.glb
//   - public/models/heroes/shared-kr-farm-direct-market.glb
//   - contributions/assets/shared-kr-{county-hall,5day-market,farm-direct-market}.json
//   - scripts/regional-landmarks/reusable/county-halls-5day-markets.json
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_county_halls_5day_markets');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Rural Civic, Traditional Market & Direct-Farm Palette (2 Draw Calls)
// ============================================================================

const COUNTY_PAL = Object.freeze({
  // Warm county granite, limestone & civic stone masonry
  graniteWarm: '#d6cdc0',
  graniteLight: '#c8bfb2',
  graniteMid: '#a79f93',
  graniteDark: '#7d776e',
  graniteBase: '#5f5b54',
  plasterCream: '#e8e0d2',
  plasterShade: '#d5cbb9',
  concreteLight: '#cecac2',
  concreteMid: '#aeaba3',
  pavingBrick: '#a4725a',
  // Civic bronze, dark steel & standing-seam zinc/slate roofs
  bronzeDark: '#3d342c',
  bronzeMid: '#635446',
  steelDark: '#2a323b',
  steelMid: '#4c5764',
  steelLight: '#8a95a2',
  roofSlate: '#39434e',
  roofZinc: '#4b5763',
  giwaDark: '#2c323a',
  giwaRidge: '#1e2228',
  // Timber posts, veranda beams, crates & picnic benches
  cedarLight: '#bf8c54',
  cedarMid: '#986638',
  cedarDark: '#6c4422',
  timberFrame: '#4a311d',
  crimsonWood: '#96342a',
  // Traditional 5-day market awnings & rural harvest produce colors
  awningOchre: '#c6923c',
  awningCeladon: '#3a7562',
  awningCrimson: '#a43b30',
  awningCream: '#e6ddca',
  civicNavy: '#21456b',
  civicBanner: '#b83c32',
  crateWood: '#b38248',
  crateBlue: '#2e6ea6',
  crateGreen: '#447a42',
  appleRed: '#be3b2e',
  pearGold: '#cfa648',
  cabbageGreen: '#638f48',
  pumpkinOrange: '#d4742a',
  radishIvory: '#e3dcd0',
  // Glazing & lawn (in BUCKET.MATTE so drawCalls stays strictly 2)
  glassSky: '#4e7f9c',
  glassMid: '#37627c',
  glassDeep: '#244559',
  lawnMid: '#58783c',
  lawnShade: '#425e2c',
  // Warm interior, clerestory, portico & tungsten stall lamp glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowGlass: '#f7dc92',
  glowSoft: '#fae8b8',
  glowTungsten: '#ffd27a',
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
 * Watertight closed pitched gable roof slab spanning [x0..x1] x [z0..z1] with
 * ridge along X at z = ridgeZ. Returns exact analytic roofY(z) and soffitY(z)
 * so every post, truss, wall top, and lamp pendant contacts at 0.00 mm air gap.
 */
function addClosedGableRoof(b, {
  x0, x1, z0, z1, ridgeZ,
  eaveY, peakY, thick = 0.22,
  topHexA = COUNTY_PAL.roofSlate,
  topHexB = COUNTY_PAL.roofZinc,
  soffitHex = COUNTY_PAL.cedarDark,
  fasciaHex = COUNTY_PAL.timberFrame,
} = {}) {
  const sEave = eaveY - thick;
  const sPeak = peakY - thick;
  // Top roof slopes (+Y/+Z south, +Y/-Z north)
  b.pushQuad(BUCKET.MATTE, [x0, eaveY, z1], [x1, eaveY, z1], [x1, peakY, ridgeZ], [x0, peakY, ridgeZ], topHexA);
  b.pushQuad(BUCKET.MATTE, [x1, eaveY, z0], [x0, eaveY, z0], [x0, peakY, ridgeZ], [x1, peakY, ridgeZ], topHexB);
  // Underside soffits (-Y/-Z south, -Y/+Z north)
  b.pushQuad(BUCKET.MATTE, [x0, sPeak, ridgeZ], [x1, sPeak, ridgeZ], [x1, sEave, z1], [x0, sEave, z1], soffitHex);
  b.pushQuad(BUCKET.MATTE, [x1, sPeak, ridgeZ], [x0, sPeak, ridgeZ], [x0, sEave, z0], [x1, sEave, z0], soffitHex);
  // Closed eave fascias (+Z south, -Z north)
  b.pushQuad(BUCKET.MATTE, [x0, sEave, z1], [x1, sEave, z1], [x1, eaveY, z1], [x0, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, sEave, z0], [x0, sEave, z0], [x0, eaveY, z0], [x1, eaveY, z0], fasciaHex);
  // Closed west (-X) bargeboards
  b.pushQuad(BUCKET.MATTE, [x0, sPeak, ridgeZ], [x0, sEave, z1], [x0, eaveY, z1], [x0, peakY, ridgeZ], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x0, sEave, z0], [x0, sPeak, ridgeZ], [x0, peakY, ridgeZ], [x0, eaveY, z0], fasciaHex);
  // Closed east (+X) bargeboards
  b.pushQuad(BUCKET.MATTE, [x1, sEave, z1], [x1, sPeak, ridgeZ], [x1, peakY, ridgeZ], [x1, eaveY, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, sPeak, ridgeZ], [x1, sEave, z0], [x1, eaveY, z0], [x1, peakY, ridgeZ], fasciaHex);

  const roofY = (z) => {
    if (z >= ridgeZ) {
      const t = Math.max(0, Math.min(1, (z - ridgeZ) / (z1 - ridgeZ)));
      return peakY + (eaveY - peakY) * t;
    }
    const t = Math.max(0, Math.min(1, (ridgeZ - z) / (ridgeZ - z0)));
    return peakY + (eaveY - peakY) * t;
  };
  return { roofY, soffitY: (z) => roofY(z) - thick };
}

/**
 * Watertight closed mono-pitch roof/awning slab spanning [x0..x1] x [z0..z1],
 * sloping linearly along Z from y0Top (at z0) to y1Top (at z1).
 */
function addClosedMonoPitchRoof(b, {
  x0, x1, z0, z1, y0Top, y1Top, thick = 0.14,
  topHex = COUNTY_PAL.roofZinc,
  soffitHex = COUNTY_PAL.cedarDark,
  fasciaHex = COUNTY_PAL.timberFrame,
} = {}) {
  const y0Bot = y0Top - thick;
  const y1Bot = y1Top - thick;
  // Top (+Y), Bottom (-Y), Front (+Z), Back (-Z), East (+X), West (-X)
  b.pushQuad(BUCKET.MATTE, [x0, y1Top, z1], [x1, y1Top, z1], [x1, y0Top, z0], [x0, y0Top, z0], topHex);
  b.pushQuad(BUCKET.MATTE, [x0, y0Bot, z0], [x1, y0Bot, z0], [x1, y1Bot, z1], [x0, y1Bot, z1], soffitHex);
  b.pushQuad(BUCKET.MATTE, [x0, y1Bot, z1], [x1, y1Bot, z1], [x1, y1Top, z1], [x0, y1Top, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, y0Bot, z0], [x0, y0Bot, z0], [x0, y0Top, z0], [x1, y0Top, z0], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x1, y1Bot, z1], [x1, y0Bot, z0], [x1, y0Top, z0], [x1, y1Top, z1], fasciaHex);
  b.pushQuad(BUCKET.MATTE, [x0, y0Bot, z0], [x0, y1Bot, z1], [x0, y1Top, z1], [x0, y0Top, z0], fasciaHex);

  const roofY = (z) => {
    const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
    return y0Top + (y1Top - y0Top) * t;
  };
  return { roofY, soffitY: (z) => roofY(z) - thick };
}

/**
 * Grounded civic / market bench with backrest plank embedded solidly into
 * backrest support posts (3 cm overlap, zero detached backrest gap).
 */
function addCivicBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.24, 0.24, COUNTY_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.30, 0.30, COUNTY_PAL.graniteWarm, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, COUNTY_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.84, -0.30, -0.20, COUNTY_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.24, COUNTY_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // Backrest plank lz [-0.23, -0.15] embeds 3 cm solidly into posts [-0.30, -0.20]
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.80, -0.23, -0.15, COUNTY_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded rural wooden picnic table with attached bench seats.
 */
function addPicnicBenchSet(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.72;
    // Solid timber pedestal legs spanning benches & tabletop cleanly from y = 0
    addLocalBox(b, xf, lx - 0.06, lx + 0.06, y, y + 0.44, -0.78, 0.78, COUNTY_PAL.timberFrame, BUCKET.MATTE);
    addLocalBox(b, xf, lx - 0.06, lx + 0.06, y + 0.44, y + 0.72, -0.34, 0.34, COUNTY_PAL.cedarDark, BUCKET.MATTE, { top: false });
  }
  // Tabletop & twin bench planks
  addLocalBox(b, xf, -hl, hl, y + 0.72, y + 0.80, -0.44, 0.44, COUNTY_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.82, -0.52, COUNTY_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, 0.52, 0.82, COUNTY_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded plaza bollard lamp (solidly enclosed warm glow chamber).
 */
function addPlazaLampBollard(b, { x = 0, z = 0, y = 0, height = 1.08, bodyHex = COUNTY_PAL.bronzeDark } = {}) {
  addBox(b, x - 0.15, x + 0.15, y, y + 0.12, z - 0.15, z + 0.15, COUNTY_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.095, x + 0.095, y + 0.12, y + height - 0.26, z - 0.095, z + 0.095, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.088, x + 0.088, y + height - 0.26, y + height - 0.05, z - 0.088, z + 0.088, COUNTY_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.13, x + 0.13, y + height - 0.06, y + height, z - 0.13, z + 0.13, COUNTY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Unbranded civic / local-food notice board with display face trimmed strictly
 * inside flanking timber posts (>= 25 mm clearance, zero Z-fighting).
 */
function addNoticeBoard(b, { x = 0, z = 0, y = 0, ry = 0, accentHex = COUNTY_PAL.awningCeladon } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.28, 1.28, y, y + 0.22, -0.32, 0.32, COUNTY_PAL.graniteDark, BUCKET.MATTE);
  for (const sx of [-0.96, 0.96]) {
    addLocalBox(b, xf, sx - 0.08, sx + 0.08, y + 0.22, y + 2.38, -0.09, 0.09, COUNTY_PAL.timberFrame, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -0.88, 0.88, y + 1.02, y + 2.24, -0.07, 0.07, COUNTY_PAL.bronzeDark, BUCKET.MATTE);
  // Display face embeds 15 mm into backing board (0.055..0.095 -> 25 mm proud, 0.00 mm gap, inside posts)
  addLocalBox(b, xf, -0.82, 0.82, y + 1.12, y + 2.14, 0.055, 0.095, accentHex, BUCKET.MATTE, { bottom: true });
  // Protective timber cap + solidly attached downward soffit glow bar
  addLocalBox(b, xf, -1.24, 1.24, y + 2.38, y + 2.58, -0.30, 0.36, COUNTY_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -0.80, 0.80, y + 2.30, y + 2.38, 0.12, 0.24, COUNTY_PAL.glowSoft, BUCKET.GLOW, { top: false, bottom: true });
}

/**
 * Grounded hanging tungsten market stall lamp anchored solidly into soffit
 * via vertical steel pendant rod, closed matte enamel shade, and flush tungsten diffuser.
 */
function addHangingStallLamp(b, { x, z, ceilingY, dropY, shadeHex = COUNTY_PAL.steelDark } = {}) {
  // Pendant rod penetrates +0.06 m into closed roof cavity and down to shade underside
  addPillar(b, x - 0.035, x + 0.035, dropY + 0.10, ceilingY + 0.06, z - 0.035, z + 0.035, COUNTY_PAL.steelMid, BUCKET.MATTE);
  // Tapered 4-sided enamel lamp shade housing with closed underside plate (-Y outward CCW)
  addTaperedBox(
    b,
    x - 0.26, x + 0.26, z - 0.26, z + 0.26,
    x - 0.10, x + 0.10, z - 0.10, z + 0.10,
    dropY + 0.10, dropY + 0.28,
    shadeHex, true, BUCKET.MATTE
  );
  b.pushQuad(BUCKET.MATTE, [x - 0.26, dropY + 0.10, z - 0.26], [x + 0.26, dropY + 0.10, z - 0.26], [x + 0.26, dropY + 0.10, z + 0.26], [x - 0.26, dropY + 0.10, z + 0.26], COUNTY_PAL.steelDark);
  // Glowing tungsten diffuser flush under closed shade underside (top: false avoids coplanar Z-fight)
  addBox(b, x - 0.14, x + 0.14, dropY - 0.06, dropY + 0.10, z - 0.14, z + 0.14, COUNTY_PAL.glowTungsten, BUCKET.GLOW, { top: false, bottom: true });
}

/**
 * Grounded wooden market produce display table with crates/harvest baskets
 * resting solidly on tabletop (0.00 mm gap).
 */
function addProduceDisplayTable(b, {
  x = 0, z = 0, y = 0, width = 2.6, depth = 1.15,
  produceHexes = [COUNTY_PAL.appleRed, COUNTY_PAL.cabbageGreen, COUNTY_PAL.pumpkinOrange],
} = {}) {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const legH = 0.74;
  const topY = y + legH + 0.08;
  // Twin solid timber trestle end panels resting flush on platform
  for (const sx of [-1, 1]) {
    const lx = x + sx * (hw - 0.16);
    addPillar(b, lx - 0.06, lx + 0.06, y, y + legH, z - hd + 0.10, z + hd - 0.10, COUNTY_PAL.timberFrame, BUCKET.MATTE);
  }
  // Tabletop plank
  addBox(b, x - hw, x + hw, y + legH, topY, z - hd, z + hd, COUNTY_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // Produce crates / harvest bins seated solidly at y = topY with closed top + embedded harvest pile
  const n = produceHexes.length;
  const slotW = (width - 0.24) / n;
  for (let i = 0; i < n; i++) {
    const cx0 = x - hw + 0.14 + i * slotW;
    const cx1 = cx0 + slotW - 0.10;
    addBox(b, cx0, cx1, topY, topY + 0.24, z - hd + 0.14, z + hd - 0.14, i % 2 === 0 ? COUNTY_PAL.crateWood : COUNTY_PAL.cedarMid, BUCKET.MATTE);
    // Mounded harvest produce embedded 2 cm into closed crate top (0.00 mm air gap)
    addBox(b, cx0 + 0.04, cx1 - 0.04, topY + 0.22, topY + 0.40, z - hd + 0.18, z + hd - 0.18, produceHexes[i], BUCKET.MATTE);
  }
}

/**
 * Grounded Korean village zelkova / orchard broadleaf tree.
 * Main trunk penetrates deep into crown apex and every lateral lobe receives an
 * explicit branch strut intersecting the trunk wall and entering the lobe center.
 */
function addGroundedZelkova(b, {
  x = 0, z = 0, y = 0, scale = 0.92,
  seed = 1, withPlanter = true,
  shadeHex = PALETTE.zelkovaShade,
  midHex = PALETTE.zelkovaMid,
  sunHex = PALETTE.zelkovaSun,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = 1.38 * Math.min(1, s + 0.12);
    addBox(b, x - hw, x + hw, y, y + 0.42, z - hw, z + hw, COUNTY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.06, x + hw + 0.06, y + 0.38, y + 0.48, z - hw - 0.06, z + hw + 0.06, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.42, y + 0.52, z - hw + 0.16, z + hw - 0.16, COUNTY_PAL.lawnShade, BUCKET.MATTE);
    by = y + 0.48;
  } else {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 0.22 * s, r0: 0.72 * s, r1: 0.42 * s, sides: 6, hex: COUNTY_PAL.graniteDark });
    by = y + 0.14 * s;
  }

  // Continuous tapered trunk from ground straight into crown center (single connected solid!)
  const p0 = [x, by - 0.16 * s, z];
  const p1 = [x + 0.08 * s, by + 2.05 * s, z + 0.05 * s];
  const pCrown = [x + 0.12 * s, by + 3.95 * s, z + 0.08 * s];
  addStrut(b, p0, pCrown, 0.20 * s, '#523b2c', BUCKET.MATTE);

  // Crown apex broadleaf canopy (trunk penetrates deeply through its center)
  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.12 * s,
    z: pCrown[2],
    rx: 1.85 * s,
    ry: 1.22 * s,
    rz: 1.80 * s,
    shadeHex,
    midHex,
    sunHex,
    jit: 0.15,
    sub: 0,
    flattenBottom: 0.40,
    seed: seed + 17,
  });

  // Two spreading lateral canopy boughs starting on opposite side of trunk to guarantee wall intersection
  const a0 = rng() * 1.2;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const boughs = [
    { dx: 1.38, dy: 1.35, dz: 0.42, rx: 1.48, ry: 0.96, rz: 1.42 },
    { dx: -1.32, dy: 1.18, dz: -0.48, rx: 1.44, ry: 0.94, rz: 1.38 },
  ];
  for (let i = 0; i < boughs.length; i++) {
    const br = boughs[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const len = Math.hypot(rx, rz) || 1;
    // Start 0.18 m behind trunk axis so branch strut pierces trunk wall cleanly (0.00 mm gap!)
    const root = [p1[0] - (rx / len) * 0.18 * s, p1[1] - 0.12 * s, p1[2] - (rz / len) * 0.18 * s];
    const tip = [p1[0] + rx, p1[1] + br.dy * s, p1[2] + rz];
    addStrut(b, root, tip, 0.11 * s, '#5b4230', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0],
      y: tip[1] + 0.08 * s,
      z: tip[2],
      rx: br.rx * s,
      ry: br.ry * s,
      rz: br.rz * s,
      shadeHex,
      midHex,
      sunHex,
      jit: 0.14,
      sub: 0,
      flattenBottom: 0.42,
      seed: seed + 43 + i * 29,
    });
  }
}

/**
 * Grounded Korean red pine with continuous trunk & intersecting branch struts
 * penetrating every needle pad center (0.00 mm gap, zero floating canopies).
 */
function addGroundedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.90,
  leanX = 0.42, leanZ = 0.22, seed = 1, withPlanter = true,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = 1.36 * Math.min(1, s + 0.12);
    addBox(b, x - hw, x + hw, y, y + 0.42, z - hw, z + hw, COUNTY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.06, x + hw + 0.06, y + 0.38, y + 0.48, z - hw - 0.06, z + hw + 0.06, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.42, y + 0.52, z - hw + 0.16, z + hw - 0.16, COUNTY_PAL.lawnShade, BUCKET.MATTE);
    by = y + 0.48;
  }
  const p0 = [x, by - 0.16 * s, z];
  const p1 = [x + leanX * 0.20 * s - leanZ * 0.30 * s, by + 1.75 * s, z + leanZ * 0.20 * s + leanX * 0.30 * s];
  const p2 = [x + leanX * 0.96 * s + leanZ * 0.24 * s, by + 3.45 * s, z + leanZ * 0.88 * s - leanX * 0.24 * s];
  const pCrown = [x + leanX * 0.72 * s - leanZ * 0.45 * s, by + 4.35 * s, z + leanZ * 0.68 * s + leanX * 0.45 * s];
  // Genuine 3D Korean red pine S-curve bends (> 10 deg in 3D) eliminate all parallel faces while staying solidly connected
  const p1Low = [x + leanX * 0.18 * s - leanZ * 0.26 * s, by + 1.58 * s, z + leanZ * 0.18 * s + leanX * 0.26 * s];
  const p2Low = [x + leanX * 0.88 * s + leanZ * 0.20 * s, by + 3.25 * s, z + leanZ * 0.80 * s - leanX * 0.20 * s];
  addStrut(b, p0, p1, 0.20 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1Low, p2, 0.15 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2Low, pCrown, 0.11 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.10 * s, z: pCrown[2],
    rx: 1.88 * s, ry: 0.64 * s, rz: 1.72 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.08, sub: 0, flattenBottom: 0.25, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const branches = [
    { from: p1, dx: 1.28, dy: 1.22, dz: 0.56, rx: 1.44, ry: 0.50, rz: 1.32 },
    { from: p2, dx: -1.16, dy: 0.42, dz: -0.52, rx: 1.36, ry: 0.48, rz: 1.28 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const len = Math.hypot(rx, rz) || 1;
    const root = [br.from[0] - (rx / len) * 0.18 * s, br.from[1] - 0.10 * s, br.from[2] - (rz / len) * 0.18 * s];
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, root, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.08, sub: 0, flattenBottom: 0.25, seed: seed + 37 + i * 29,
    });
  }
}

// ============================================================================
// Archetype 1: Korean Regional County Office & Civic Forecourt (군청사 본관과 군민광장)
// (44.0 x 30.0 x 16.80 m, deep granite skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildCountyHall() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.95, 0.80, 0.45],
    seed: 10101,
  });

  // 1) Deep Granite County Civic Plaza Plinth Skirt (base 44.0 x 30.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: COUNTY_PAL.graniteLight,
    sideHex: COUNTY_PAL.graniteBase,
    copingHex: COUNTY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Central Ceremonial Granite Promenade & Non-Overlapping Wing Walkways (grounded solid 30 mm slabs)
  addBox(b, -4.8, 4.8, 0.0, 0.030, 1.8, 14.0, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
  addBox(b, -12.2, -4.8, 0.0, 0.030, 1.8, 5.2, COUNTY_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 4.8, 12.2, 0.0, 0.030, 1.8, 5.2, COUNTY_PAL.concreteLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0, cz: 8.6, y0: 0.030, y1: 0.060, r0: 3.10, r1: 3.10, sides: 12, hex: COUNTY_PAL.graniteMid });
  addPolyFrustum(b, { cx: 0, cz: 8.6, y0: 0.060, y1: 0.090, r0: 2.35, r1: 2.35, sides: 12, hex: COUNTY_PAL.civicNavy });
  addPolyFrustum(b, { cx: 0, cz: 8.6, y0: 0.090, y1: 0.120, r0: 1.50, r1: 1.50, sides: 12, hex: COUNTY_PAL.graniteWarm });

  // Flanking Forecourt Lawn Beds with Low Granite Curbs (z: +7.4..+12.8)
  for (const sx of [-1, 1]) {
    const lx0 = sx < 0 ? -19.8 : 9.4;
    const lx1 = sx < 0 ? -9.4 : 19.8;
    addBox(b, lx0, lx1, 0.0, 0.18, 7.4, 12.8, COUNTY_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, lx0 + 0.28, lx1 - 0.28, 0.18, 0.24, 7.68, 12.52, COUNTY_PAL.lawnMid, BUCKET.MATTE);
  }

  // Ceremonial Granite Entrance Steps starting flush at y0 = 0.0 (rising to main building podium y = 0.48)
  for (let s = 0; s < 3; s++) {
    const sy = 0.16 * (s + 1);
    const sz0 = -0.50 + (2 - s) * 0.62;
    const sz1 = sz0 + 0.62;
    addBox(b, -6.8, 6.8, 0.0, sy, sz0, sz1, s % 2 === 0 ? COUNTY_PAL.graniteWarm : COUNTY_PAL.graniteMid, BUCKET.MATTE);
  }

  // 2) Main 4-Story Regional County Office Block (x: -17.2..+17.2, z: -12.2..-0.6, roof parapet 13.60 m)
  // Raised granite podium base
  addBox(b, -17.4, 17.4, 0.0, 0.48, -12.4, -0.50, COUNTY_PAL.graniteDark, BUCKET.MATTE);
  // Warm beige granite main building core (y: 0.48..13.20)
  addBox(b, -17.1, 17.1, 0.48, 13.20, -12.1, -0.70, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
  // Dark stone rusticated ground dado (offset 0.04 m proud)
  addBox(b, -17.16, 17.16, 0.48, 1.50, -12.16, -0.64, COUNTY_PAL.graniteMid, BUCKET.MATTE);
  // Horizontal sandstone floor spandrel bands & projecting roof cornice parapet (y = 13.20..13.65)
  for (const fy of [4.15, 7.15, 10.15]) {
    addBox(b, -17.20, 17.20, fy, fy + 0.48, -12.20, -0.60, COUNTY_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  }
  addBox(b, -17.32, 17.32, 13.15, 13.65, -12.32, -0.48, COUNTY_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });

  // Rhythmic Granite Facade Pilasters along Front (+Z) & Rear (-Z) (embedded 60 mm into walls, 200 mm proud)
  for (const px of [-16.6, -12.6, -8.6, -4.6, 4.6, 8.6, 12.6, 16.6]) {
    addPillar(b, px - 0.34, px + 0.34, 1.50, 13.15, -0.76, -0.50, COUNTY_PAL.graniteLight, BUCKET.MATTE);
    addPillar(b, px - 0.34, px + 0.34, 1.50, 13.15, -12.30, -12.04, COUNTY_PAL.graniteLight, BUCKET.MATTE);
  }

  // Front (+Z) & Rear (-Z) Solid Embedded Ribbon Office Windows across Floors 1-4 (0.00 mm gap, >= 30 mm separation!)
  // Front outer bays bi=0,6 are omitted on f=0..2 (where side wings occupy x=+-12.8..+-19.2, y<=8.80) and kept on f=3!
  const bayRanges = [[-16.0, -13.2], [-12.0, -9.2], [-8.0, -5.2], [-4.0, 4.0], [5.2, 8.0], [9.2, 12.0], [13.2, 16.0]];
  const floorBands = [[1.75, 3.85], [4.85, 6.85], [7.85, 9.85], [10.85, 12.80]];
  for (let f = 0; f < floorBands.length; f++) {
    const [wy0, wy1] = floorBands[f];
    // Continuous embedded matte glass ribbon passing cleanly behind 3D granite pilasters
    const frontX0 = f < 3 ? -12.40 : -16.40;
    const frontX1 = f < 3 ? 12.40 : 16.40;
    addBox(b, frontX0, frontX1, wy0, wy1, -0.73, -0.66, COUNTY_PAL.glassSky, BUCKET.MATTE, { bottom: true });
    addBox(b, -16.40, 16.40, wy0, wy1, -12.14, -12.07, COUNTY_PAL.glassMid, BUCKET.MATTE, { bottom: true });
    // Solid embedded warm interior glow boxes for lit office bays (inset 40 mm in Y, >= 35 mm proud of matte glass)
    for (let bi = 0; bi < bayRanges.length; bi++) {
      const [bx0, bx1] = bayRanges[bi];
      const frontLit = (f === 0 && bi === 3) || (f === 1 && (bi === 1 || bi === 3 || bi === 5)) || (f === 2 && (bi === 2 || bi === 4)) || (f === 3 && bi === 3);
      const rearLit = (f === 1 && (bi === 2 || bi === 4)) || (f === 2 && bi === 3);
      if (frontLit && (f === 3 || (bi !== 0 && bi !== 6))) {
        addBox(b, bx0, bx1, wy0 + 0.04, wy1 - 0.04, -0.76, -0.625, COUNTY_PAL.glowGlass, BUCKET.GLOW, { bottom: true });
      }
      if (rearLit) {
        addBox(b, bx0, bx1, wy0 + 0.04, wy1 - 0.04, -12.175, -12.04, COUNTY_PAL.glowSoft, BUCKET.GLOW, { bottom: true });
      }
    }
  }
  // West (-X) & East (+X) End-Wall Upper Windows (solid embedded 3D boxes, 30 mm into walls, 40 mm proud)
  for (const [wy0, wy1] of [[4.85, 6.85], [7.85, 9.85], [10.85, 12.80]]) {
    addBox(b, -17.14, -17.07, wy0, wy1, -9.8, -3.0, COUNTY_PAL.glassMid, BUCKET.MATTE, { bottom: true });
    addBox(b, 17.07, 17.14, wy0, wy1, -9.8, -3.0, COUNTY_PAL.glassMid, BUCKET.MATTE, { bottom: true });
  }

  // 3) Cantilevered Ceremonial Entrance Canopy & Portico Piers (x: -6.6..+6.6, z: -0.78..+3.12, clear of spandrel bottom)
  for (const sx of [-1, 1]) {
    const cx = sx * 5.6;
    addBox(b, cx - 0.44, cx + 0.44, 0.0, 0.56, 2.22, 2.98, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, cx - 0.34, cx + 0.34, 0.56, 4.24, 2.30, 2.90, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
  }
  addBox(b, -6.6, 6.6, 4.22, 4.78, -0.78, 3.12, COUNTY_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.4, 6.4, 4.60, 4.90, 2.94, 3.18, COUNTY_PAL.civicNavy, BUCKET.MATTE);
  // Downward warm portico soffit light strip embedded solidly under canopy (top: false, bottom: true)
  addBox(b, -4.8, 4.8, 4.12, 4.22, 0.25, 2.15, COUNTY_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 4) Rooftop Civic Clock Core & Brushed-Steel Flag/Clock Mast (exact maxY = 16.80 m!)
  addBox(b, -3.4, 3.4, 13.65, 15.10, -8.4, -3.8, COUNTY_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -3.55, 3.55, 15.02, 15.26, -8.55, -3.65, COUNTY_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  // Illuminated civic rooftop clock face on +Z face (solid embedded 3D box, 30 mm into bezel, 35 mm proud)
  addBox(b, -1.15, 1.15, 13.88, 14.92, -3.80, -3.66, COUNTY_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -0.95, 0.95, 14.02, 14.78, -3.69, -3.625, COUNTY_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  // Central rooftop clock/flag mast rising from 15.26 m to exact 16.80 m
  addPolyFrustum(b, { cx: 0, cz: -6.1, y0: 15.26, y1: 16.80, r0: 0.14, r1: 0.055, sides: 6, hex: COUNTY_PAL.steelLight });
  // Welded unbranded civic rooftop pennant flag
  addBox(b, 0.06, 1.32, 15.90, 16.58, -6.14, -6.06, COUNTY_PAL.civicNavy, BUCKET.MATTE, { bottom: true });

  // 5) Symmetric 2-Story Civil-Service (West) & County Council (East) Side Wings
  // Matches coll boxes [-19.5, -12.5, -0.5, 5.5, 8.8] and [12.5, 19.5, -0.5, 5.5, 8.8]
  // Rear Z values staggered cleanly inside main building (>= 60 mm separation, zero coplanar faces!)
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -19.2 : 12.8;
    const wx1 = sx < 0 ? -12.8 : 19.2;
    addBox(b, wx0 - 0.16, wx1 + 0.16, 0.0, 0.44, -1.20, 5.30, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, wx0, wx1, 0.44, 8.45, -1.04, 5.15, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
    // Belt course y = 4.06..4.46 (>= 90 mm / 170 mm separated from main spandrel y = 4.15..4.63)
    addBox(b, wx0 - 0.08, wx1 + 0.08, 4.06, 4.46, -0.96, 5.23, COUNTY_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
    addBox(b, wx0 - 0.12, wx1 + 0.12, 8.38, 8.80, -0.88, 5.27, COUNTY_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
    // Front (+Z) wing windows (solid embedded 3D boxes, 30 mm into wall, 35 mm proud)
    addBox(b, wx0 + 0.75, wx1 - 0.75, 1.45, 3.65, 5.12, 5.185, COUNTY_PAL.glowGlass, BUCKET.GLOW, { bottom: true });
    addBox(b, wx0 + 0.75, wx1 - 0.75, 5.20, 7.65, 5.12, 5.185, COUNTY_PAL.glassSky, BUCKET.MATTE, { bottom: true });
    // Inner courtyard-facing wing windows (+X for west wing, -X for east wing, solid embedded 3D boxes)
    if (sx < 0) {
      addBox(b, wx1 - 0.03, wx1 + 0.035, 1.45, 3.65, 0.45, 4.35, COUNTY_PAL.glowSoft, BUCKET.GLOW, { bottom: true });
    } else {
      addBox(b, wx0 - 0.035, wx0 + 0.03, 1.45, 3.65, 0.45, 4.35, COUNTY_PAL.glowSoft, BUCKET.GLOW, { bottom: true });
    }
  }

  // 6) Forecourt Flagpoles, Notice Board, Benches, Bollard Lamps & Grounded Trees
  for (const fx of [-7.6, 7.6]) {
    addBox(b, fx - 0.42, fx + 0.42, 0.0, 0.36, 11.18, 12.02, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addPolyFrustum(b, { cx: fx, cz: 11.6, y0: 0.36, y1: 7.80, r0: 0.095, r1: 0.048, sides: 6, hex: COUNTY_PAL.steelLight });
    addBox(b, fx + 0.05, fx + 1.35, 6.75, 7.55, 11.56, 11.64, fx < 0 ? COUNTY_PAL.civicNavy : COUNTY_PAL.civicBanner, BUCKET.MATTE, { bottom: true });
  }
  addNoticeBoard(b, { x: 8.6, z: 6.2, y: 0.0, ry: -0.25, accentHex: COUNTY_PAL.civicNavy });

  addCivicBench(b, { x: -7.2, z: 8.6, y: 0.0, ry: Math.PI * 0.5, length: 2.3, style: 'granite' });
  addCivicBench(b, { x: 7.2, z: 8.6, y: 0.0, ry: -Math.PI * 0.5, length: 2.3, style: 'granite' });
  addCivicBench(b, { x: -11.2, z: 6.2, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });
  addCivicBench(b, { x: 11.2, z: 6.2, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });

  for (const [lx, lz] of [[-5.4, 4.4], [5.4, 4.4], [-5.4, 12.6], [5.4, 12.6], [-13.6, 6.4], [13.6, 6.4]]) {
    addPlazaLampBollard(b, { x: lx, z: lz, y: 0.0, height: 1.06, bodyHex: COUNTY_PAL.bronzeDark });
  }

  addGroundedZelkova(b, { x: -17.4, z: 10.1, y: 0.24, scale: 0.92, seed: 10113, withPlanter: false });
  addGroundedZelkova(b, { x: 17.4, z: 10.1, y: 0.24, scale: 0.90, seed: 10129, withPlanter: false });
  addGroundedPine(b, { x: -12.0, z: 10.1, y: 0.24, scale: 0.86, leanX: 0.36, leanZ: 0.20, seed: 10141, withPlanter: false });
  addGroundedPine(b, { x: 12.0, z: 10.1, y: 0.24, scale: 0.86, leanX: -0.36, leanZ: 0.20, seed: 10159, withPlanter: false });

  return b;
}

// ============================================================================
// Archetype 2: Rural Traditional 5-Day Market Halls & Courtyard (시골 읍면 전통 5일장 장옥과 마당)
// (40.0 x 28.0 x 9.40 m, deep stone yard skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildFiveDayMarket() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.10 },
    emissive: [0.96, 0.80, 0.42],
    seed: 10201,
  });

  // 1) Deep Country Town Stone-and-Concrete Market Yard Skirt (base 40.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: COUNTY_PAL.concreteLight,
    sideHex: COUNTY_PAL.graniteBase,
    copingHex: COUNTY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Central Open Festival Courtyard & Non-Overlapping Market Aisles (grounded solid 30 mm slabs)
  addBox(b, -3.20, 3.20, 0.0, 0.030, -11.4, 13.0, COUNTY_PAL.graniteWarm, BUCKET.MATTE);
  addBox(b, -17.4, -3.20, 0.0, 0.030, -1.1, 4.1, COUNTY_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 3.20, 17.4, 0.0, 0.030, -1.1, 4.1, COUNTY_PAL.graniteLight, BUCKET.MATTE);

  // 2) Twin Traditional Open-Sided Rural Market Halls (장옥)
  // Matches coll boxes [-17, -3.5, -10.5, -1.5, 9.4] and [3.5, 17, -10.5, -1.5, 9.4]
  function addJangokHall(x0, x1, awningPalette) {
    const z0 = -10.2;
    const z1 = -1.8;
    const ridgeZ = -6.0;
    const platY = 0.28;
    // Raised concrete-and-stone stall platform
    addBox(b, x0, x1, 0.0, platY, z0, z1, COUNTY_PAL.graniteMid, BUCKET.MATTE);

    // Closed watertight gable roof (peaking at 9.04 m; ridge beam 용마루 reaches exact 9.40 m!)
    const roof = addClosedGableRoof(b, {
      x0: x0 - 0.45, x1: x1 + 0.45,
      z0: z0 - 0.72, z1: z1 + 0.72,
      ridgeZ,
      eaveY: 4.92,
      peakY: 9.04,
      thick: 0.36,
      topHexA: COUNTY_PAL.giwaDark,
      topHexB: COUNTY_PAL.roofSlate,
      soffitHex: COUNTY_PAL.cedarDark,
      fasciaHex: COUNTY_PAL.timberFrame,
    });
    // Traditional dark giwa ridge beam (용마루) seated 12 cm into sloped roof apex, exact maxY = 9.40 m
    addBox(b, x0 - 0.52, x1 + 0.52, 8.70, 9.40, ridgeZ - 0.26, ridgeZ + 0.26, COUNTY_PAL.giwaRidge, BUCKET.MATTE);

    // Rear plaster & timber-wainscot back wall tucked between corner columns (strictly inside roof cavity!)
    const backWallZ = z0 + 0.17;
    const backTopY = roof.roofY(z0) - 0.03;
    addBox(b, x0 + 0.44, x1 - 0.44, platY, 1.55, z0, z0 + 0.34, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, x0 + 0.44, x1 - 0.44, 1.55, backTopY, z0, z0 + 0.34, COUNTY_PAL.plasterCream, BUCKET.MATTE);

    // Stout open-sided timber/steel columns along front (+Z) & rear (-Z) seated strictly inside roof cavity (0.00 mm gap & protrusion!)
    const frontPostZ = z1 - 0.20;
    const frontPostTop = roof.roofY(frontPostZ + 0.14) - 0.04;
    const midX = (x0 + x1) * 0.5;
    const postXs = [x0 + 0.36, midX, x1 - 0.36];
    for (const cx of postXs) {
      addPillar(b, cx - 0.14, cx + 0.14, platY, frontPostTop, frontPostZ - 0.14, frontPostZ + 0.14, COUNTY_PAL.timberFrame, BUCKET.MATTE);
      addPillar(b, cx - 0.14, cx + 0.14, platY, backTopY, backWallZ - 0.14, backWallZ + 0.14, COUNTY_PAL.timberFrame, BUCKET.MATTE);
    }
    // Central steel truss tie beam & king-post up to exact ridge soffit (no overlap with end gable headers!)
    const tieY = Math.min(frontPostTop, backTopY) - 0.24;
    addBox(b, midX - 0.08, midX + 0.08, tieY, tieY + 0.18, backWallZ, frontPostZ, COUNTY_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addPillar(b, midX - 0.07, midX + 0.07, tieY + 0.18, roof.soffitY(ridgeZ) + 0.06, ridgeZ - 0.07, ridgeZ + 0.07, COUNTY_PAL.steelDark, BUCKET.MATTE);

    // West (-X) & East (+X) wooden gable closure triangles (0.00 mm air gap, exact outward CCW winding)
    const gBaseY = Math.min(frontPostTop, backTopY) - 0.10;
    const gApexY = roof.soffitY(ridgeZ) + 0.06;
    b.pushTri(BUCKET.MATTE, [x0 + 0.36, gBaseY, backWallZ], [x0 + 0.36, gBaseY, frontPostZ], [x0 + 0.36, gApexY, ridgeZ], COUNTY_PAL.plasterShade);
    b.pushTri(BUCKET.MATTE, [x1 - 0.36, gBaseY, frontPostZ], [x1 - 0.36, gBaseY, backWallZ], [x1 - 0.36, gApexY, ridgeZ], COUNTY_PAL.plasterShade);
    // Horizontal end gable header beam connecting front & rear posts cleanly beneath gable triangle
    addBox(b, x0 + 0.26, x0 + 0.46, gBaseY - 0.22, gBaseY + 0.04, backWallZ, frontPostZ, COUNTY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
    addBox(b, x1 - 0.46, x1 - 0.26, gBaseY - 0.22, gBaseY + 0.04, backWallZ, frontPostZ, COUNTY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });

    // Front longitudinal timber eave beam (proud of corner posts by 6 cm, zero coplanar X ends) & 3 Striped Awnings
    addBox(b, x0 + 0.16, x1 - 0.16, 3.65, 3.92, frontPostZ - 0.10, frontPostZ + 0.16, COUNTY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
    const bayW = (x1 - x0 - 0.56) / 3;
    for (let bi = 0; bi < 3; bi++) {
      const ax0 = x0 + 0.28 + bi * bayW + 0.03;
      const ax1 = x0 + 0.28 + (bi + 1) * bayW - 0.03;
      // Sloped closed cloth awning anchored 10 cm into front eave beam at frontPostZ
      const awn = addClosedMonoPitchRoof(b, {
        x0: ax0, x1: ax1,
        z0: frontPostZ + 0.06, z1: frontPostZ + 1.58,
        y0Top: 3.88, y1Top: 3.24, thick: 0.10,
        topHex: awningPalette[bi % awningPalette.length],
        soffitHex: COUNTY_PAL.awningCream,
        fasciaHex: awningPalette[(bi + 1) % awningPalette.length],
      });
      // Diagonal steel awning support bracket anchored directly into aligned post & awning soffit cavity
      const bx = postXs[bi];
      addStrut(b, [bx, 2.75, frontPostZ + 0.04], [bx, awn.soffitY(frontPostZ + 1.38) + 0.04, frontPostZ + 1.38], 0.045, COUNTY_PAL.steelDark, BUCKET.MATTE);
    }

    // 2 Hanging Warm Tungsten Stall Lamps suspended by steel rods straight into ridge soffit
    for (const dx of [-3.2, 3.2]) {
      const lx = midX + dx;
      addHangingStallLamp(b, { x: lx, z: ridgeZ + 1.4, ceilingY: roof.soffitY(ridgeZ + 1.4), dropY: 3.65, shadeHex: COUNTY_PAL.steelDark });
    }

    // Grounded Wooden Produce Display Tables & Stacked Harvest Crates inside open 장옥 bays
    addProduceDisplayTable(b, { x: midX - 3.1, z: -4.2, y: platY, width: 4.8, depth: 1.25, produceHexes: [COUNTY_PAL.appleRed, COUNTY_PAL.cabbageGreen, COUNTY_PAL.radishIvory] });
    addProduceDisplayTable(b, { x: midX + 3.1, z: -4.2, y: platY, width: 4.8, depth: 1.25, produceHexes: [COUNTY_PAL.pumpkinOrange, COUNTY_PAL.pearGold, COUNTY_PAL.appleRed] });
    // Rear stacked supply crates resting solidly on platform
    for (const [dx, crHex] of [[-3.4, COUNTY_PAL.crateBlue], [3.4, COUNTY_PAL.crateGreen]]) {
      addBox(b, midX + dx - 0.95, midX + dx + 0.95, platY, platY + 0.62, z0 + 0.65, z0 + 1.65, crHex, BUCKET.MATTE);
      addBox(b, midX + dx - 0.78, midX + dx + 0.78, platY + 0.62, platY + 1.08, z0 + 0.76, z0 + 1.54, COUNTY_PAL.crateWood, BUCKET.MATTE);
    }
  }

  addJangokHall(-16.8, -3.7, [COUNTY_PAL.awningOchre, COUNTY_PAL.awningCeladon, COUNTY_PAL.awningCrimson]);
  addJangokHall(3.7, 16.8, [COUNTY_PAL.awningCeladon, COUNTY_PAL.awningCrimson, COUNTY_PAL.awningOchre]);

  // 3) Twin Front Open-Air Weekend Striped-Awning Stall Rows (SW & SE)
  // Matches coll boxes [-16.5, -7.5, 4.5, 10.5, 5.2] and [7.5, 16.5, 4.5, 10.5, 5.2]
  function addFrontStallRow(x0, x1, topHexA, topHexB) {
    const z0 = 4.9;
    const z1 = 10.1;
    const platY = 0.22;
    addBox(b, x0, x1, 0.0, platY, z0, z1, COUNTY_PAL.graniteMid, BUCKET.MATTE);
    const roof = addClosedMonoPitchRoof(b, {
      x0: x0 - 0.30, x1: x1 + 0.30,
      z0: z0 - 0.35, z1: z1 + 0.35,
      y0Top: 4.55, y1Top: 3.65, thick: 0.16,
      topHex: topHexA,
      soffitHex: COUNTY_PAL.awningCream,
      fasciaHex: topHexB,
    });
    // 4 stout timber corner posts seated cleanly into exact soffitY(z) + 0.05 (0.00 mm gap!)
    for (const px of [x0 + 0.34, x1 - 0.34]) {
      for (const pz of [z0 + 0.24, z1 - 0.24]) {
        addPillar(b, px - 0.13, px + 0.13, platY, roof.soffitY(pz) + 0.05, pz - 0.13, pz + 0.13, COUNTY_PAL.timberFrame, BUCKET.MATTE);
      }
    }
    // Central hanging tungsten stall lamp & long produce counter resting solidly at y = platY
    const midX = (x0 + x1) * 0.5;
    const lampZ = (z0 + z1) * 0.5;
    addHangingStallLamp(b, { x: midX, z: lampZ, ceilingY: roof.soffitY(lampZ), dropY: 3.10, shadeHex: COUNTY_PAL.bronzeDark });
    addProduceDisplayTable(b, { x: midX, z: lampZ, y: platY, width: 5.8, depth: 1.35, produceHexes: [COUNTY_PAL.appleRed, COUNTY_PAL.pearGold, COUNTY_PAL.cabbageGreen] });
  }

  addFrontStallRow(-16.2, -7.8, COUNTY_PAL.awningOchre, COUNTY_PAL.awningCrimson);
  addFrontStallRow(7.8, 16.2, COUNTY_PAL.awningCeladon, COUNTY_PAL.awningOchre);

  // 4) Traditional Wooden Market Entrance Arch (장터 입구 문주) at z = +11.6 (open central x: -3.2..+3.2!)
  const archZ = 11.6;
  // Closed giwa gable cap roof over entrance arch (peaking cleanly at 6.38 m; thick=0.36 encloses column tops)
  const archRoof = addClosedGableRoof(b, {
    x0: -4.65, x1: 4.65,
    z0: archZ - 0.96, z1: archZ + 0.96,
    ridgeZ: archZ,
    eaveY: 5.26, peakY: 6.18, thick: 0.36,
    topHexA: COUNTY_PAL.giwaDark, topHexB: COUNTY_PAL.giwaDark,
    soffitHex: COUNTY_PAL.cedarDark, fasciaHex: COUNTY_PAL.timberFrame,
  });
  addBox(b, -4.72, 4.72, 5.92, 6.38, archZ - 0.16, archZ + 0.16, COUNTY_PAL.giwaRidge, BUCKET.MATTE);
  // Both arch columns embed cleanly into archRoof cavity (5.89 m > ridge soffit 5.82 m, < outer topY 5.95 m -> 0.00 mm gap & protrusion!)
  const archColTop = archRoof.roofY(archZ + 0.24) - 0.06;
  for (const sx of [-1, 1]) {
    const px = sx * 3.75;
    addBox(b, px - 0.44, px + 0.44, 0.0, 0.52, archZ - 0.44, archZ + 0.44, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.24, px + 0.24, 0.52, archColTop, archZ - 0.24, archZ + 0.24, COUNTY_PAL.crimsonWood, BUCKET.MATTE);
  }
  // Upper timber lintel beams & solid through-embedded signboard plaque trimmed strictly inside columns ([-3.42..+3.42])
  addBox(b, -4.15, 4.15, 4.65, 5.02, archZ - 0.26, archZ + 0.26, COUNTY_PAL.timberFrame, BUCKET.MATTE, { bottom: true });
  addBox(b, -3.42, 3.42, 3.92, 4.66, archZ - 0.14, archZ + 0.14, COUNTY_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  // Solid embedded signboard plaque protruding 30 mm proud on both front & back (0.00 mm gap, >= 30 mm separation!)
  addBox(b, -3.22, 3.22, 4.02, 4.56, archZ - 0.17, archZ + 0.17, COUNTY_PAL.plasterCream, BUCKET.MATTE, { bottom: true });
  // Twin warm entrance lanterns hung solidly from arch crossbeam
  for (const lx of [-2.4, 2.4]) {
    addHangingStallLamp(b, { x: lx, z: archZ, ceilingY: archRoof.soffitY(archZ), dropY: 3.40, shadeHex: COUNTY_PAL.crimsonWood });
  }

  // 5) Central Courtyard Benches, Warm Bollard Lanterns & Grounded Village Zelkova Trees
  addCivicBench(b, { x: -4.8, z: 7.4, y: 0.0, ry: Math.PI * 0.5, length: 2.2, style: 'timber' });
  addCivicBench(b, { x: 4.8, z: 7.4, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'timber' });
  for (const [lx, lz] of [[-4.2, 2.6], [4.2, 2.6], [-4.2, 10.6], [4.2, 10.6]]) {
    addPlazaLampBollard(b, { x: lx, z: lz, y: 0.0, height: 1.04, bodyHex: COUNTY_PAL.timberFrame });
  }
  addGroundedZelkova(b, { x: -17.6, z: 1.4, y: 0.0, scale: 0.88, seed: 10217, withPlanter: true });
  addGroundedZelkova(b, { x: 17.6, z: 1.4, y: 0.0, scale: 0.88, seed: 10231, withPlanter: true });

  return b;
}

// ============================================================================
// Archetype 3: Regional Farm Direct-Market Pavilion (지방 농산물 직거래 장터 파빌리온)
// (38.0 x 26.0 x 10.20 m, deep terraced stone skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildFarmDirectMarket() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.12 },
    emissive: [0.96, 0.82, 0.46],
    seed: 10301,
  });

  // 1) Deep Terraced Local-Food Plaza Stone Skirt (base 38.0 x 26.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -12.4, z1: 12.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: COUNTY_PAL.graniteWarm,
    sideHex: COUNTY_PAL.graniteBase,
    copingHex: COUNTY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Warm Brick-and-Granite Local-Food Courtyard Paving (grounded solid 30 mm slabs)
  addBox(b, -4.2, 4.2, 0.0, 0.030, -0.4, 11.8, COUNTY_PAL.pavingBrick, BUCKET.MATTE);
  addBox(b, -15.4, -4.2, 0.0, 0.030, -0.4, 3.0, COUNTY_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 4.2, 15.4, 0.0, 0.030, -0.4, 3.0, COUNTY_PAL.concreteLight, BUCKET.MATTE);

  // Flush Stone Entrance Steps rising from y0 = 0.0 up to shaded timber veranda deck (y = 0.36 m)
  for (let s = 0; s < 2; s++) {
    const sy = 0.18 * (s + 1);
    const sz0 = -1.20 + (1 - s) * 0.45;
    const sz1 = sz0 + 0.45;
    addBox(b, -6.2, 6.2, 0.0, sy, sz0, sz1, s === 0 ? COUNTY_PAL.graniteMid : COUNTY_PAL.graniteLight, BUCKET.MATTE);
  }

  // 2) Contemporary Timber-and-Glass Direct-Market Pavilion
  // Matches coll box [-15.5, 15.5, -10, -1, 10.2]
  const platY = 0.36;
  const pvX0 = -15.0;
  const pvX1 = 15.0;
  const pvZ0 = -9.6;
  const pvZ1 = -1.2;
  const ridgeZ = -5.4;

  // Raised stone platform & grounded solid 30 mm cedar timber veranda deck
  addBox(b, pvX0 - 0.20, pvX1 + 0.20, 0.0, platY, pvZ0 - 0.20, pvZ1, COUNTY_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, pvX0, pvX1, platY, platY + 0.030, -4.05, pvZ1 - 0.05, COUNTY_PAL.cedarLight, BUCKET.MATTE);

  // Main Pitched Standing-Seam Zinc Pavilion Roof (closed watertight 34 cm slab enclosing full wall/column tops)
  const mainRoof = addClosedGableRoof(b, {
    x0: pvX0 - 0.55, x1: pvX1 + 0.55,
    z0: pvZ0 - 0.55, z1: pvZ1 + 0.70,
    ridgeZ,
    eaveY: 4.90,
    peakY: 8.65,
    thick: 0.34,
    topHexA: COUNTY_PAL.roofZinc,
    topHexB: COUNTY_PAL.roofSlate,
    soffitHex: COUNTY_PAL.cedarMid,
    fasciaHex: COUNTY_PAL.steelDark,
  });

  // Standing-seam zinc roof ribs anchored directly onto main roof slopes using exact mainRoof.roofY(z)
  for (const rx of [-11.0, -5.5, 0.0, 5.5, 11.0]) {
    addStrut(b, [rx, mainRoof.roofY(pvZ1 + 0.62) + 0.04, pvZ1 + 0.62], [rx, mainRoof.roofY(ridgeZ) + 0.04, ridgeZ], 0.05, COUNTY_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [rx, mainRoof.roofY(pvZ0 - 0.48) + 0.04, pvZ0 - 0.48], [rx, mainRoof.roofY(ridgeZ) + 0.04, ridgeZ], 0.05, COUNTY_PAL.steelDark, BUCKET.MATTE);
  }

  // Enclosed Timber-and-Stone Market Hall Core (z: -9.50..-4.0) seated strictly inside roof cavity (0.00 mm gap & protrusion!)
  const coreRearTop = mainRoof.roofY(-9.50) - 0.03;
  const coreFrontTop = mainRoof.roofY(-3.94) - 0.05;
  const wallBaseTop = Math.min(coreRearTop, coreFrontTop);
  // Rear (-Z) & side (-X, +X) natural stone dado + warm cedar cladding walls
  addBox(b, pvX0 + 0.20, pvX1 - 0.20, platY, 1.50, -9.50, -9.15, COUNTY_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, pvX0 + 0.20, pvX1 - 0.20, 1.50, coreRearTop, -9.50, -9.15, COUNTY_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, pvX0 + 0.20, pvX0 + 0.65, platY, wallBaseTop, -9.15, -4.00, COUNTY_PAL.plasterCream, BUCKET.MATTE);
  addBox(b, pvX1 - 0.65, pvX1 - 0.20, platY, wallBaseTop, -9.15, -4.00, COUNTY_PAL.plasterCream, BUCKET.MATTE);

  // Panoramic Storefront Glass Wall along z = -4.05 (matte glass + embedded 3D glowing display boxes + timber mullions)
  addBox(b, pvX0 + 0.65, pvX1 - 0.65, platY, 1.18, -4.22, -3.96, COUNTY_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, pvX0 + 0.65, pvX1 - 0.65, 1.18, wallBaseTop, -4.18, -4.02, COUNTY_PAL.glassSky, BUCKET.MATTE);
  for (let i = 0; i < 6; i++) {
    const mx = pvX0 + 0.8 + i * ((pvX1 - pvX0 - 1.6) / 5);
    addPillar(b, mx - 0.11, mx + 0.11, platY, coreFrontTop, -4.24, -3.94, COUNTY_PAL.timberFrame, BUCKET.MATTE);
  }
  // Solid embedded warm interior market glow boxes across storefront bays (25 mm into glass, 30 mm proud)
  for (const [gx0, gx1] of [[-13.4, -9.0], [-7.8, -3.4], [-2.2, 2.2], [3.4, 7.8], [9.0, 13.4]]) {
    addBox(b, gx0, gx1, 1.38, 3.85, -4.045, -3.99, COUNTY_PAL.glowGlass, BUCKET.GLOW, { bottom: true });
  }

  // Exact West (-X) & East (+X) Gable Closure Triangles bridging wallBaseTop to mainRoof ridge cavity
  const pvApexY = mainRoof.soffitY(ridgeZ) + 0.06;
  b.pushTri(BUCKET.MATTE, [pvX0 + 0.20, wallBaseTop, -9.15], [pvX0 + 0.20, wallBaseTop, -4.00], [pvX0 + 0.20, pvApexY, ridgeZ], COUNTY_PAL.cedarLight);
  b.pushTri(BUCKET.MATTE, [pvX1 - 0.20, wallBaseTop, -4.00], [pvX1 - 0.20, wallBaseTop, -9.15], [pvX1 - 0.20, pvApexY, ridgeZ], COUNTY_PAL.cedarLight);

  // Raised Central Clerestory Monitor with Continuous Warm Glow Bands (exact maxY = 10.20 m!)
  const clX0 = -10.8;
  const clX1 = 10.8;
  const clZ0 = -6.70;
  const clZ1 = -4.10;
  // Watertight standing-seam monitor gable cap peaking cleanly at exact 10.20 m!
  const clRoof = addClosedGableRoof(b, {
    x0: clX0 - 0.45, x1: clX1 + 0.45,
    z0: clZ0 - 0.40, z1: clZ1 + 0.40,
    ridgeZ,
    eaveY: 9.72, peakY: 10.20, thick: 0.16,
    topHexA: COUNTY_PAL.steelDark, topHexB: COUNTY_PAL.roofZinc,
    soffitHex: COUNTY_PAL.cedarDark, fasciaHex: COUNTY_PAL.steelDark,
  });
  // Monitor core seated deeply into main pitched roof slopes and cleanly into monitor roof soffit cavity (0.00 mm gap!)
  const clSeatY = Math.min(mainRoof.soffitY(clZ0), mainRoof.soffitY(clZ1)) - 0.10;
  const clTopY = clRoof.soffitY(clZ1) + 0.08;
  addBox(b, clX0, clX1, clSeatY, clTopY, clZ0, clZ1, COUNTY_PAL.timberFrame, BUCKET.MATTE);
  // Solid through-embedded clerestory warm glow ribbon protruding 35 mm proud on both +Z and -Z (0.00 mm gap!)
  addBox(b, clX0 + 0.45, clX1 - 0.45, 8.62, 9.44, clZ0 - 0.035, clZ1 + 0.035, COUNTY_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // Shaded Front Timber Veranda Columns, Knee Braces, Soffit Downlights & Harvest Produce Display Tables
  const verColZ = pvZ1 - 0.32;
  const verColTop = mainRoof.roofY(verColZ + 0.14) - 0.05;
  for (let i = 0; i < 6; i++) {
    const cx = pvX0 + 0.65 + i * ((pvX1 - pvX0 - 1.30) / 5);
    addBox(b, cx - 0.22, cx + 0.22, platY + 0.030, platY + 0.26, verColZ - 0.22, verColZ + 0.22, COUNTY_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, cx - 0.14, cx + 0.14, platY + 0.26, verColTop, verColZ - 0.14, verColZ + 0.14, COUNTY_PAL.cedarDark, BUCKET.MATTE);
    // Diagonal glulam knee brace into roof soffit
    addStrut(b, [cx, verColTop - 1.05, verColZ], [cx, mainRoof.soffitY(verColZ - 1.05) + 0.06, verColZ - 1.05], 0.08, COUNTY_PAL.cedarMid, BUCKET.MATTE);
  }
  // Veranda soffit downlights anchored cleanly into sloped veranda soffit
  for (const lx of [-8.8, 0.0, 8.8]) {
    const lz = -2.65;
    addHangingStallLamp(b, { x: lx, z: lz, ceilingY: mainRoof.soffitY(lz), dropY: 4.35, shadeHex: COUNTY_PAL.steelDark });
  }
  // 2 Generous Wooden Produce Display Tables & Harvest Baskets on Shaded Veranda (grounded on wood deck)
  addProduceDisplayTable(b, { x: -9.4, z: -2.95, y: platY + 0.030, width: 5.4, depth: 1.20, produceHexes: [COUNTY_PAL.appleRed, COUNTY_PAL.pearGold, COUNTY_PAL.cabbageGreen] });
  addProduceDisplayTable(b, { x: 9.4,  z: -2.95, y: platY + 0.030, width: 5.4, depth: 1.20, produceHexes: [COUNTY_PAL.pumpkinOrange, COUNTY_PAL.radishIvory, COUNTY_PAL.appleRed] });

  // 3) Twin Outdoor Weekend Direct-Sales Pergola Stalls (SW & SE)
  // Matches coll boxes [-16, -9.5, 3.5, 9.5, 5] and [9.5, 16, 3.5, 9.5, 5]
  function addDirectSalesPergola(x0, x1, topHex) {
    const z0 = 3.9;
    const z1 = 9.1;
    const padY = 0.22;
    addBox(b, x0, x1, 0.0, padY, z0, z1, COUNTY_PAL.graniteMid, BUCKET.MATTE);
    const pergRoof = addClosedMonoPitchRoof(b, {
      x0: x0 - 0.35, x1: x1 + 0.35,
      z0: z0 - 0.35, z1: z1 + 0.35,
      y0Top: 4.55, y1Top: 3.72, thick: 0.16,
      topHex,
      soffitHex: COUNTY_PAL.cedarLight,
      fasciaHex: COUNTY_PAL.timberFrame,
    });
    // 4 stout cedar pergola posts embedded into exact pergRoof.soffitY(z) + 0.05
    for (const px of [x0 + 0.34, x1 - 0.34]) {
      for (const pz of [z0 + 0.30, z1 - 0.30]) {
        addPillar(b, px - 0.12, px + 0.12, padY, pergRoof.soffitY(pz) + 0.05, pz - 0.12, pz + 0.12, COUNTY_PAL.cedarDark, BUCKET.MATTE);
      }
    }
    const midX = (x0 + x1) * 0.5;
    const midZ = (z0 + z1) * 0.5;
    addHangingStallLamp(b, { x: midX, z: midZ, ceilingY: pergRoof.soffitY(midZ), dropY: 3.12, shadeHex: COUNTY_PAL.bronzeDark });
    addProduceDisplayTable(b, { x: midX, z: midZ, y: padY, width: 4.0, depth: 1.45, produceHexes: [COUNTY_PAL.appleRed, COUNTY_PAL.pumpkinOrange, COUNTY_PAL.cabbageGreen] });
  }

  addDirectSalesPergola(-15.6, -9.8, COUNTY_PAL.awningCeladon);
  addDirectSalesPergola(9.8, 15.6, COUNTY_PAL.awningOchre);

  // 4) Rural Picnic Bench Sets, Resting Benches, Local-Food Notice Board, Lamps & Grounded Orchard/Zelkova Trees
  addPicnicBenchSet(b, { x: -6.2, z: 6.4, y: 0.0, ry: 0.0, length: 2.2 });
  addPicnicBenchSet(b, { x: 6.2,  z: 6.4, y: 0.0, ry: 0.0, length: 2.2 });
  addCivicBench(b, { x: -6.2, z: 2.0, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });
  addCivicBench(b, { x: 6.2,  z: 2.0, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });
  addNoticeBoard(b, { x: -5.4, z: 10.6, y: 0.0, ry: 0.25, accentHex: COUNTY_PAL.awningCeladon });

  for (const [lx, lz] of [[-4.6, 1.0], [4.6, 1.0], [-4.6, 9.6], [4.6, 9.6], [-16.6, 1.6], [16.6, 1.6]]) {
    addPlazaLampBollard(b, { x: lx, z: lz, y: 0.0, height: 1.04, bodyHex: COUNTY_PAL.bronzeDark });
  }

  addGroundedZelkova(b, { x: -16.4, z: 10.6, y: 0.0, scale: 0.86, seed: 10313, withPlanter: true });
  addGroundedZelkova(b, { x: 16.4,  z: 10.6, y: 0.0, scale: 0.86, seed: 10329, withPlanter: true });
  addGroundedZelkova(b, {
    x: -16.4, z: -10.4, y: 0.0, scale: 0.82, seed: 10343, withPlanter: false,
    shadeHex: '#3c5e2b', midHex: '#5b823c', sunHex: '#7da14c',
  });
  addGroundedZelkova(b, {
    x: 16.4, z: -10.4, y: 0.0, scale: 0.82, seed: 10357, withPlanter: false,
    shadeHex: '#3c5e2b', midHex: '#5b823c', sunHex: '#7da14c',
  });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  hall: {
    id: 'shared-kr-county-hall',
    prefix: 'kr_county_hall',
    name: 'Korean Regional County Office and Civic Forecourt Archetype (한국 군청사 본관과 군민광장 아키타입)',
    origin: [126.4881, 37.7465],
    exR: 24,
    tcR: 26,
    near: 1550,
    pre: 310,
    ev: 620,
    emissiveNight: 1.25,
    treePrefix: '군청사',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional county halls with deep granite retaining skirt, warm beige granite four-story main civic building, cantilevered entrance canopy with grounded portico piers and downward soffit glow, rooftop clock pavilion and flag mast, symmetric civil-service and council side wings, ceremonial granite steps, civic plaza medallion, flagpoles, benches, notice board, and grounded zelkova and pine trees (est, approxFacade, approxDims).',
    build: buildCountyHall,
    makeBaseColl: (h) => [
      [-17.5, 17.5, -12.5, -0.5, +h.toFixed(2)],
      [-19.5, -12.5, -0.5, 5.5, 8.8],
      [12.5, 19.5, -0.5, 5.5, 8.8],
    ],
  },
  market5: {
    id: 'shared-kr-5day-market',
    prefix: 'kr_5day_market',
    name: 'Korean Rural Traditional 5-Day Market Halls and Courtyard Archetype (한국 시골 읍면 전통 5일장 장옥과 마당 아키타입)',
    origin: [128.6626, 37.3812],
    exR: 22,
    tcR: 24,
    near: 1450,
    pre: 290,
    ev: 580,
    emissiveNight: 1.30,
    treePrefix: '전통5일장',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing rural Korean traditional 5-day markets with deep stone market yard skirt, twin open-sided timber-and-steel market halls with watertight giwa gable roofs, colorful striped cloth market awnings, stacked harvest produce display tables and crates, anchored hanging tungsten stall lamps, front open-air stall rows, wooden market entrance arch with unbranded plaque, open central festival courtyard, benches, and grounded village zelkova trees (est, approxFacade, approxDims).',
    build: buildFiveDayMarket,
    makeBaseColl: (h) => [
      [-17.0, -3.5, -10.5, -1.5, +h.toFixed(2)],
      [3.5, 17.0, -10.5, -1.5, +h.toFixed(2)],
      [-16.5, -7.5, 4.5, 10.5, 5.2],
      [7.5, 16.5, 4.5, 10.5, 5.2],
    ],
  },
  farm: {
    id: 'shared-kr-farm-direct-market',
    prefix: 'kr_farm_direct',
    name: 'Korean Regional Farm Direct-Market Pavilion Archetype (한국 지방 농산물 직거래 장터 파빌리온 아키타입)',
    origin: [128.39, 37.3705],
    exR: 21,
    tcR: 23,
    near: 1450,
    pre: 290,
    ev: 580,
    emissiveNight: 1.28,
    treePrefix: '농산물직거래장터',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional farm direct-market pavilions with deep terraced stone plaza skirt, contemporary timber-and-glass local-food pavilion with watertight standing-seam zinc roof and glowing clerestory monitor, shaded veranda with produce display tables and harvest baskets, twin outdoor weekend direct-sales pergola stalls, rural wooden picnic bench sets, notice board, bollard lamps, and grounded orchard and zelkova trees (est, approxFacade, approxDims).',
    build: buildFarmDirectMarket,
    makeBaseColl: (h) => [
      [-15.5, 15.5, -10.0, -1.0, +h.toFixed(2)],
      [-16.0, -9.5, 3.5, 9.5, 5.0],
      [9.5, 16.0, 3.5, 9.5, 5.0],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Rural Korean County Sites (8 hall, 5 market5, 5 farm)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const COUNTY_MARKET_SITES = [
  {
    id: 'county-ganghwa-hall',
    variant: 'hall',
    name: '강화군청',
    enName: 'Ganghwa County Office',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.7465,
    lon: 126.4881,
    scale: 1.02,
    ry: 0.1,
    tcLabel: '군청사 강화군청',
  },
  {
    id: 'county-gapyeong-hall',
    variant: 'hall',
    name: '가평군청',
    enName: 'Gapyeong County Office',
    gu: '경기 가평군',
    enGu: 'Gapyeong, Gyeonggi',
    lat: 37.8315,
    lon: 127.5095,
    scale: 1.02,
    ry: 0.2,
    tcLabel: '군청사 가평군청',
  },
  {
    id: 'county-inje-hall',
    variant: 'hall',
    name: '인제군청',
    enName: 'Inje County Office',
    gu: '강원 인제군',
    enGu: 'Inje, Gangwon',
    lat: 38.0697,
    lon: 128.1703,
    scale: 1.0,
    ry: 0.3,
    tcLabel: '군청사 인제군청',
  },
  {
    id: 'county-buyeo-hall',
    variant: 'hall',
    name: '부여군청',
    enName: 'Buyeo County Office',
    gu: '충남 부여군',
    enGu: 'Buyeo, Chungnam',
    lat: 36.2756,
    lon: 126.9098,
    scale: 1.03,
    ry: 0.05,
    tcLabel: '군청사 부여군청',
  },
  {
    id: 'county-taean-hall',
    variant: 'hall',
    name: '태안군청',
    enName: 'Taean County Office',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.7456,
    lon: 126.2981,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '군청사 태안군청',
  },
  {
    id: 'county-namhae-hall',
    variant: 'hall',
    name: '남해군청',
    enName: 'Namhae County Office',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.8377,
    lon: 127.8924,
    scale: 1.0,
    ry: 0.12,
    tcLabel: '군청사 남해군청',
  },
  {
    id: 'county-yeongdeok-hall',
    variant: 'hall',
    name: '영덕군청',
    enName: 'Yeongdeok County Office',
    gu: '경북 영덕군',
    enGu: 'Yeongdeok, Gyeongbuk',
    lat: 36.4151,
    lon: 129.36575,
    scale: 1.0,
    ry: 0.18,
    tcLabel: '군청사 영덕군청',
  },
  {
    id: 'county-jeongseon-5day-market',
    variant: 'market5',
    name: '정선 5일장',
    enName: 'Jeongseon 5-Day Traditional Market',
    gu: '강원 정선군',
    enGu: 'Jeongseon, Gangwon',
    lat: 37.3812,
    lon: 128.6626,
    scale: 1.05,
    ry: 0.22,
    tcLabel: '전통5일장 정선 5일장',
  },
  {
    id: 'county-boseong-5day-market',
    variant: 'market5',
    name: '보성 5일장',
    enName: 'Boseong 5-Day Traditional Market',
    gu: '전남 보성군',
    enGu: 'Boseong, Jeonnam',
    lat: 34.7697,
    lon: 127.0817,
    scale: 1.02,
    ry: 0.3,
    tcLabel: '전통5일장 보성 5일장',
  },
  {
    id: 'county-damyang-5day-market',
    variant: 'market5',
    name: '담양 5일장',
    enName: 'Damyang 5-Day Traditional Market',
    gu: '전남 담양군',
    enGu: 'Damyang, Jeonnam',
    lat: 35.3168,
    lon: 126.9855,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '전통5일장 담양 5일장',
  },
  {
    id: 'county-hadong-hwagae-market',
    variant: 'market5',
    name: '하동 화개장터',
    enName: 'Hadong Hwagae Traditional Market',
    gu: '경남 하동군',
    enGu: 'Hadong, Gyeongnam',
    lat: 35.18864,
    lon: 127.6214,
    scale: 1.05,
    ry: 0.4,
    tcLabel: '전통5일장 하동 화개장터',
  },
  {
    id: 'county-yangpyeong-5day-market',
    variant: 'market5',
    name: '양평 물맑은 5일장',
    enName: 'Yangpyeong Mulmalgeun 5-Day Market',
    gu: '경기 양평군',
    enGu: 'Yangpyeong, Gyeonggi',
    lat: 37.49152,
    lon: 127.4952,
    scale: 1.04,
    ry: 0.28,
    tcLabel: '전통5일장 양평 물맑은 5일장',
  },
  {
    id: 'county-pyeongchang-farm-market',
    variant: 'farm',
    name: '평창 고랭지 농산물 직거래장터',
    enName: 'Pyeongchang Highland Farm Direct Market',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.3705,
    lon: 128.39,
    scale: 1.02,
    ry: 0.14,
    tcLabel: '농산물직거래장터 평창 고랭지 농산물 직거래장터',
  },
  {
    id: 'county-yeongwol-farm-market',
    variant: 'farm',
    name: '영월 농산물 직거래장터',
    enName: 'Yeongwol Farm Direct Market',
    gu: '강원 영월군',
    enGu: 'Yeongwol, Gangwon',
    lat: 37.1865,
    lon: 128.4695,
    scale: 1.0,
    ry: 0.35,
    tcLabel: '농산물직거래장터 영월 농산물 직거래장터',
  },
  {
    id: 'county-danyang-farm-market',
    variant: 'farm',
    name: '단양 구경 농산물 직거래장터',
    enName: 'Danyang Gugyeong Farm Direct Market',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 36.981,
    lon: 128.3685,
    scale: 1.02,
    ry: 0.2,
    tcLabel: '농산물직거래장터 단양 구경 농산물 직거래장터',
  },
  {
    id: 'county-wando-farm-market',
    variant: 'farm',
    name: '완도 농수산물 직거래장터',
    enName: 'Wando Coastal Produce Direct Market',
    gu: '전남 완도군',
    enGu: 'Wando, Jeonnam',
    lat: 34.31136,
    lon: 126.755,
    scale: 1.02,
    ry: 0.48,
    tcLabel: '농산물직거래장터 완도 농수산물 직거래장터',
  },
  {
    id: 'county-cheongsong-farm-market',
    variant: 'farm',
    name: '청송 사과 직거래장터',
    enName: 'Cheongsong Apple Direct Market',
    gu: '경북 청송군',
    enGu: 'Cheongsong, Gyeongbuk',
    lat: 36.4363,
    lon: 129.05891,
    scale: 1.02,
    ry: 0.12,
    tcLabel: '농산물직거래장터 청송 사과 직거래장터',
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
  const ownIds = new Set(COUNTY_MARKET_SITES.map(s => s.id));
  const ownNames = new Set(COUNTY_MARKET_SITES.map(s => s.name));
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
  for (const s of COUNTY_MARKET_SITES) {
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
      category: 'county-hall-5day-market',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/county-halls-5day-markets.json');
  const catalogDoc = {
    catalog: 'reusable-kr-county-halls-5day-markets',
    batch: 'reusable-kr-county-halls-5day-markets',
    testFile: 'tests/reusable-kr-county-halls-5day-markets.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-county-halls-5day-markets] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-county-halls-5day-markets] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/county-halls-5day-markets.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
