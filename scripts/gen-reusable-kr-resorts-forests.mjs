// Generator for 3 reusable Korean Ski Resort Base Lodge, Natural Recreation Forest,
// and Hot Spring Footbath Hanok Park GLB archetypes plus a declarative 18-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-resort-ski-lodge.glb
//   - public/models/heroes/shared-kr-forest-recreation.glb
//   - public/models/heroes/shared-kr-hotspring-hanok.glb
//   - contributions/assets/shared-kr-{resort-ski-lodge,forest-recreation,hotspring-hanok}.json
//   - scripts/regional-landmarks/reusable/resorts-forests.json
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
  addPaljakRoof,
  addMatbaeRoof,
  addOctagonalRoof,
  addDancheongBand,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_resorts_forests';
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Shared Mountain Resort, Recreation Forest & Hot Spring Palette (2 Draw Calls)
// ============================================================================

const RESORT_PAL = Object.freeze({
  // Alpine snow, stone masonry & concrete
  snowBright: '#eef3f7',
  snowShade: '#d5e0ea',
  graniteLight: '#c8c2b7',
  graniteMid: '#a49e94',
  graniteDark: '#7a756d',
  slateBase: '#51565e',
  slateDark: '#363b42',
  // Zinc roofs, steel chairlift gantries & alpine accents
  zincDark: '#2c333c',
  zincMid: '#414b56',
  zincLight: '#687482',
  steelDark: '#232a32',
  steelMid: '#495563',
  steelLight: '#8b96a3',
  alpineNavy: '#1d3c5c',
  alpineRed: '#b8382c',
  safetyYellow: '#d6a429',
  // Warm lodge timber, honey pine logs & cypress decks
  honeyPine: '#c28c4e',
  cedarLight: '#b37b42',
  cedarMid: '#8f5e30',
  cedarDark: '#664120',
  walnutDark: '#47301e',
  // Glazing & thermal mineral spring water (all in BUCKET.MATTE for strict 2 draw calls)
  glassAlpine: '#4f7f99',
  glassDeep: '#2e556e',
  spaWaterDeep: '#226f75',
  spaWaterMid: '#318a8f',
  spaWaterBright: '#47a3a6',
  pebbleBed: '#46524e',
  // Forest clearing ground, evergreens & cypress
  forestEarth: '#737c5c',
  forestPath: '#9f947c',
  forestRoof: '#2e4a3b',
  forestRoofDark: '#233a2e',
  cypressShade: '#1c3826',
  cypressMid: '#2b5438',
  cypressSun: '#3f7048',
  alpinePineSnow: '#cad9e2',
  // Hanok walls & traditional timber
  creamPlaster: '#e4ddd0',
  hanokCrimson: '#963226',
  // Warm evening lighting & hearth glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowHearth: '#ffd07a',
  glowSoft: '#fae7b6',
  glowFlood: '#fff4d6',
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
 * Warm bollard walkway lamp for resorts, forests, and hot spring gardens.
 */
function addResortBollard(b, { x = 0, z = 0, y = 0, height = 1.05, postHex = RESORT_PAL.walnutDark } = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, RESORT_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, postHex, BUCKET.MATTE);
  addPillar(b, x - 0.085, x + 0.085, y + h - 0.24, y + h - 0.06, z - 0.085, z + 0.085, RESORT_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.12, x + 0.12, y + h - 0.06, y + h, z - 0.12, z + 0.12, RESORT_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Timber or granite park bench.
 */
function addResortBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, RESORT_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, RESORT_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, RESORT_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, RESORT_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, RESORT_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, RESORT_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Backlit alpine trail map / forest trailhead / hot spring guide signboard kiosk.
 */
function addTrailSignboard(b, {
  x = 0, z = 0, y = 0, ry = 0, scale = 1,
  postHex = RESORT_PAL.walnutDark,
  roofHex = RESORT_PAL.zincDark,
  headerHex = RESORT_PAL.alpineNavy,
} = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.35 * s, 1.35 * s, y, y + 0.16 * s, -0.42 * s, 0.42 * s, RESORT_PAL.graniteMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 1.04 * s;
    addLocalBox(b, xf, px - 0.08 * s, px + 0.08 * s, y + 0.16 * s, y + 2.46 * s, -0.08 * s, 0.08 * s, postHex, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -0.98 * s, 0.98 * s, y + 0.84 * s, y + 2.20 * s, -0.10 * s, 0.10 * s, RESORT_PAL.steelDark, BUCKET.MATTE);
  // Offset >= 0.02 m from frame face to guarantee zero Z-fighting
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.88 * s, y + 0.94 * s, 0.125 * s),
    xf(0.88 * s, y + 0.94 * s, 0.125 * s),
    xf(0.88 * s, y + 1.90 * s, 0.125 * s),
    xf(-0.88 * s, y + 1.90 * s, 0.125 * s),
    RESORT_PAL.glowSoft
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.90 * s, y + 1.90 * s, 0.125 * s),
    xf(0.90 * s, y + 1.90 * s, 0.125 * s),
    xf(0.90 * s, y + 2.12 * s, 0.125 * s),
    xf(-0.90 * s, y + 2.12 * s, 0.125 * s),
    headerHex
  );
  // Pitched signboard rooflet
  const ry0 = y + 2.42 * s;
  const ry1 = y + 2.74 * s;
  b.pushQuad(BUCKET.MATTE, xf(-1.42 * s, ry0, 0.66 * s), xf(1.42 * s, ry0, 0.66 * s), xf(1.42 * s, ry1, 0), xf(-1.42 * s, ry1, 0), roofHex);
  b.pushQuad(BUCKET.MATTE, xf(1.42 * s, ry0, -0.66 * s), xf(-1.42 * s, ry0, -0.66 * s), xf(-1.42 * s, ry1, 0), xf(1.42 * s, ry1, 0), roofHex);
  addLocalBox(b, xf, -1.44 * s, 1.44 * s, ry1 - 0.06 * s, ry1 + 0.06 * s, -0.08 * s, 0.08 * s, RESORT_PAL.cedarLight, BUCKET.MATTE);
}

/**
 * Conical Korean alpine spruce or Hinoki cypress (pyeonbaek) tree with layered evergreen tiers.
 */
function addAlpineConifer(b, {
  x = 0, z = 0, y = 0, height = 7.5, radius = 1.85,
  snowDusted = false, planter = false,
} = {}) {
  let by = y;
  if (planter) {
    addBox(b, x - 1.45, x + 1.45, y, y + 0.42, z - 1.45, z + 1.45, RESORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - 1.52, x + 1.52, y + 0.38, y + 0.50, z - 1.52, z + 1.52, RESORT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x - 1.28, x + 1.28, y + 0.42, y + 0.52, z - 1.28, z + 1.28, snowDusted ? RESORT_PAL.snowBright : '#445433', BUCKET.MATTE);
    by = y + 0.48;
  }
  const h = Math.max(3.5, height);
  addPolyFrustum(b, {
    cx: x, cz: z, y0: by, y1: by + h * 0.38,
    r0: radius * 0.16, r1: radius * 0.11, sides: 5,
    hex: PALETTE.pineBarkBase, capTop: false,
  });
  const tiers = [
    { f0: 0.22, f1: 0.58, r0: 1.00, r1: 0.36, hex: RESORT_PAL.cypressShade, alt: RESORT_PAL.cypressMid },
    { f0: 0.46, f1: 0.80, r0: 0.78, r1: 0.24, hex: RESORT_PAL.cypressMid, alt: RESORT_PAL.cypressSun },
    { f0: 0.68, f1: 1.00, r0: 0.54, r1: 0.02, hex: snowDusted ? RESORT_PAL.alpinePineSnow : RESORT_PAL.cypressSun, alt: RESORT_PAL.cypressMid },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    addPolyFrustum(b, {
      cx: x, cz: z,
      y0: by + h * t.f0,
      y1: by + h * t.f1,
      r0: radius * t.r0,
      r1: radius * t.r1,
      sides: 6,
      hex: t.hex,
      altHex: t.alt,
      capTop: false,
      angleOff: i * 0.35,
    });
  }
}

/**
 * Sculpted Korean red pine (sonamu) with organic tiered foliage pads.
 */
function addKoreanGardenPine(b, {
  x = 0, z = 0, y = 0, scale = 0.95, leanX = 0.42, leanZ = 0.18,
  planter = true, seed = 1,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (planter) {
    addBox(b, x - 1.48, x + 1.48, y, y + 0.40, z - 1.48, z + 1.48, RESORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - 1.56, x + 1.56, y + 0.36, y + 0.48, z - 1.56, z + 1.56, RESORT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x - 1.32, x + 1.32, y + 0.40, y + 0.50, z - 1.32, z + 1.32, '#485a35', BUCKET.MATTE);
    by = y + 0.46;
  }
  const mx = x + leanX * 0.55 * s;
  const mz = z + leanZ * 0.55 * s;
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: by, y1: by + 2.0 * s, r0: 0.23 * s, r1: 0.17 * s, sides: 5, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [mx, by + 1.8 * s, mz], [tx, by + 4.1 * s, tz], 0.13 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  const pads = [
    { dx: 0.0, dy: 4.7, dz: 0.0, rx: 2.05, ry: 0.70, rz: 1.90 },
    { dx: 1.30, dy: 3.8, dz: 0.55, rx: 1.50, ry: 0.54, rz: 1.42 },
    { dx: -1.20, dy: 3.9, dz: -0.50, rx: 1.44, ry: 0.52, rz: 1.38 },
  ];
  const a0 = rng() * Math.PI * 2;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    const rx = (p.dx * ca - p.dz * sa) * s;
    const rz = (p.dx * sa + p.dz * ca) * s;
    addBlob(b, {
      x: tx + rx,
      y: by + p.dy * s,
      z: tz + rz,
      rx: p.rx * s,
      ry: p.ry * s,
      rz: p.rz * s,
      shadeHex: PALETTE.pineShade,
      midHex: PALETTE.pineMid,
      sunHex: PALETTE.pineSun,
      jit: 0.14,
      sub: 0,
      flattenBottom: 0.56,
      seed: seed + 17 + i * 31,
    });
  }
}

/**
 * Lean traditional Korean granite stone lantern (seokdeung) with glowing fire chamber.
 */
function addLeanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.96 } = {}) {
  const s = scale;
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 0.36 * s, r0: 0.44 * s, r1: 0.30 * s, sides: 4, hex: RESORT_PAL.graniteDark });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.36 * s, y1: y + 1.38 * s, r0: 0.16 * s, r1: 0.14 * s, sides: 4, hex: RESORT_PAL.graniteMid, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.38 * s, y1: y + 1.56 * s, r0: 0.24 * s, r1: 0.38 * s, sides: 4, hex: RESORT_PAL.graniteLight });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.56 * s, y1: y + 2.02 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 4, hex: RESORT_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.02 * s, y1: y + 2.46 * s, r0: 0.56 * s, r1: 0.14 * s, sides: 4, hex: RESORT_PAL.graniteLight });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.46 * s, y1: y + 2.72 * s, r0: 0.14 * s, r1: 0.02 * s, sides: 4, hex: RESORT_PAL.graniteDark, capTop: false });
}

/**
 * Wooden alpine ski rack holding pairs of upright skis on the snow terrace.
 */
function addSkiRack(b, { x = 0, z = 0, y = 0, ry = 0, length = 3.2 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  for (const sx of [-1, 1]) {
    const lx = sx * (hl - 0.14);
    addLocalBox(b, xf, lx - 0.06, lx + 0.06, y, y + 1.15, -0.34, 0.34, RESORT_PAL.walnutDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.96, y + 1.06, -0.18, 0.18, RESORT_PAL.cedarLight, BUCKET.MATTE);
  const skiColors = [RESORT_PAL.alpineRed, RESORT_PAL.alpineNavy, RESORT_PAL.safetyYellow, '#2c7a7b'];
  for (let i = 0; i < skiColors.length; i++) {
    const lx = -hl + 0.48 + i * ((length - 0.96) / (skiColors.length - 1));
    addLocalBox(b, xf, lx - 0.06, lx + 0.06, y + 0.02, y + 1.62, -0.05, 0.05, skiColors[i], BUCKET.MATTE);
  }
}

// ============================================================================
// Archetype 1: Korean Ski Resort Slope Base Lodge & Chairlift Lower Station
// (46.0 x 30.0 x 16.0 m, deep alpine granite skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildSkiResortLodge() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.94, 0.76, 0.40],
    seed: 9101,
  });

  // 1) Deep Mountain Granite & Snow Base Plinth (outer base 46.0 x 30.0 m, minY = -6.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -22.4, x1: 22.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: RESORT_PAL.graniteLight,
    sideHex: RESORT_PAL.slateBase,
    copingHex: RESORT_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Slope-facing winter snow staging apron (-Z, z: -14.2..-2.2) & visitor plaza drop-off (+Z).
  b.pushQuad(BUCKET.MATTE, [-22.1, 0.03, -2.2], [22.1, 0.03, -2.2], [22.1, 0.03, -14.15], [-22.1, 0.03, -14.15], RESORT_PAL.snowBright);
  b.pushQuad(BUCKET.MATTE, [-22.1, 0.045, -8.5], [10.8, 0.045, -8.5], [10.8, 0.045, -14.1], [-22.1, 0.045, -14.1], RESORT_PAL.snowShade);
  // Crisp granite visitor promenade & snow-rimmed approach court on +Z side.
  b.pushQuad(BUCKET.MATTE, [-21.8, 0.03, 14.0], [21.8, 0.03, 14.0], [21.8, 0.03, 9.8], [-21.8, 0.03, 9.8], RESORT_PAL.graniteMid);
  b.pushQuad(BUCKET.MATTE, [-8.5, 0.045, 13.8], [1.5, 0.045, 13.8], [1.5, 0.045, 9.5], [-8.5, 0.045, 9.5], RESORT_PAL.graniteLight);

  // Elevated Timber Snow Terrace Deck facing the ski slopes (x: -17.6..+7.6, z: -7.8..-2.0, y: 0.0..0.46 m).
  addBox(b, -17.6, 7.6, 0.02, 0.44, -7.8, -2.0, RESORT_PAL.cedarDark, BUCKET.MATTE);
  for (let i = 0; i < 8; i++) {
    const px0 = -17.4 + i * 3.12;
    b.pushQuad(
      BUCKET.MATTE,
      [px0, 0.46, -2.1],
      [px0 + 2.98, 0.46, -2.1],
      [px0 + 2.98, 0.46, -7.65],
      [px0, 0.46, -7.65],
      i % 2 === 0 ? RESORT_PAL.cedarLight : RESORT_PAL.cedarMid
    );
  }
  // Wide timber-and-granite terrace steps descending onto the snow apron (-Z, x: -7.5..-1.5).
  addBox(b, -7.6, -1.4, 0.03, 0.24, -8.5, -7.8, RESORT_PAL.graniteMid, BUCKET.MATTE);
  // Glass-and-steel snow terrace balustrade flanking the central steps.
  const railY = 1.48;
  for (const [rx0, rx1] of [[-17.5, -7.8], [-1.2, 7.5]]) {
    addBox(b, rx0, rx1, railY - 0.06, railY, -7.78, -7.66, RESORT_PAL.steelDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [rx1, 0.56, -7.72], [rx0, 0.56, -7.72], [rx0, railY - 0.10, -7.72], [rx1, railY - 0.10, -7.72], RESORT_PAL.glassAlpine);
    for (let k = 0; k <= 3; k++) {
      const px = rx0 + (k / 3) * (rx1 - rx0);
      addPillar(b, px - 0.05, px + 0.05, 0.44, railY + 0.03, -7.77, -7.67, RESORT_PAL.steelDark, BUCKET.MATTE);
    }
  }

  // 2) Main Alpine-Modern Ski Base Lodge (x: -17.2..+7.2, z: -2.0..+9.2, peaking at 12.6 m).
  const podY = 0.46;
  const midY = 4.55;
  const eaveBackY = 8.45;
  const eaveFrontY = 7.40;
  const ridgeZ = -0.2;
  const ridgeY = 12.60;

  // 1F Stone Masonry Base (ticket concourse & ski locker hall)
  addBox(b, -17.4, 7.4, 0.02, podY, -2.1, 9.4, RESORT_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -17.2, -14.2, podY, eaveBackY, -2.0, 9.2, RESORT_PAL.slateBase, BUCKET.MATTE);
  addBox(b, 4.4, 7.2, podY, eaveBackY, -2.0, 9.2, RESORT_PAL.slateBase, BUCKET.MATTE);
  // Warm cedar-clad side wing accents on west & east elevations
  addBox(b, -17.28, -14.12, midY, eaveBackY - 0.2, -1.8, 9.0, RESORT_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, 4.32, 7.28, midY, eaveBackY - 0.2, -1.8, 9.0, RESORT_PAL.cedarMid, BUCKET.MATTE);

  // Solid interior core slabs + horizontal alpine floor spandrel bands
  addBox(b, -14.3, 4.5, podY, podY + 0.35, -1.9, 9.0, RESORT_PAL.slateDark, BUCKET.MATTE);
  addBox(b, -14.3, 4.5, midY - 0.24, midY + 0.32, -2.05, 9.25, RESORT_PAL.cedarLight, BUCKET.MATTE);
  addBox(b, -14.3, 4.5, eaveFrontY - 0.38, eaveFrontY + 0.10, -2.05, 9.25, RESORT_PAL.zincDark, BUCKET.MATTE);

  // Full-height Slope-Facing (-Z) Glazed Curtain Wall (6 alpine bays) with warm glowing hearth interior
  const nBays = 6;
  const bayW = (4.4 - (-14.2)) / nBays;
  for (let i = 0; i < nBays; i++) {
    const bx0 = -14.2 + i * bayW;
    const bx1 = bx0 + bayW;
    const g0 = bx0 + 0.14;
    const g1 = bx1 - 0.14;
    const lit1 = i >= 1 && i <= 4;
    const lit2 = i >= 1 && i <= 4 && i % 2 === 1;
    // Slope-facing (-Z) 1F & 2F panoramic lounge glass (offset 0.02 m proud of spandrel core)
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g1, podY + 0.36, -2.02], [g0, podY + 0.36, -2.02], [g0, midY - 0.26, -2.02], [g1, midY - 0.26, -2.02], lit1 ? RESORT_PAL.glowHearth : RESORT_PAL.glassAlpine);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g1, midY + 0.34, -2.02], [g0, midY + 0.34, -2.02], [g0, eaveBackY - 0.42, -2.02], [g1, eaveBackY - 0.42, -2.02], lit2 ? RESORT_PAL.glowWarm : RESORT_PAL.glassAlpine);
    // Landside (+Z) 1F & 2F arrival concourse windows
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g0, podY + 0.36, 9.22], [g1, podY + 0.36, 9.22], [g1, midY - 0.26, 9.22], [g0, midY - 0.26, 9.22], lit1 ? RESORT_PAL.glowSoft : RESORT_PAL.glassDeep);
    b.pushQuad(!lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g0, midY + 0.34, 9.22], [g1, midY + 0.34, 9.22], [g1, eaveFrontY - 0.40, 9.22], [g0, eaveFrontY - 0.40, 9.22], !lit2 ? RESORT_PAL.glowWarm : RESORT_PAL.glassAlpine);
    // Heavy alpine timber-and-steel mullions
    addPillar(b, bx0 - 0.11, bx0 + 0.11, podY, eaveBackY, -2.12, -1.94, RESORT_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, bx0 - 0.11, bx0 + 0.11, podY, eaveFrontY, 9.14, 9.32, RESORT_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, 4.29, 4.51, podY, eaveBackY, -2.12, -1.94, RESORT_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, 4.29, 4.51, podY, eaveFrontY, 9.14, 9.32, RESORT_PAL.steelDark, BUCKET.MATTE);

  // Asymmetrical Pitched Dark-Zinc Alpine Roof with Warm Cedar Eaves (x: -19.0..+9.0, z: -4.4..+11.2, ridge at z = -0.2, y = 12.60 m).
  const rx0 = -19.0;
  const rx1 = 9.0;
  const zSlope = -4.4;
  const zPlaza = 11.2;
  const ySlopeEave = 8.05;
  const yPlazaEave = 7.00;
  // North steep alpine slope (-Z) and long sweeping south slope (+Z)
  b.pushQuad(BUCKET.MATTE, [rx1, ySlopeEave, zSlope], [rx0, ySlopeEave, zSlope], [rx0, ridgeY, ridgeZ], [rx1, ridgeY, ridgeZ], RESORT_PAL.zincDark);
  b.pushQuad(BUCKET.MATTE, [rx0, yPlazaEave, zPlaza], [rx1, yPlazaEave, zPlaza], [rx1, ridgeY, ridgeZ], [rx0, ridgeY, ridgeZ], RESORT_PAL.zincMid);
  // Warm cedar timber eaves soffits underneath
  b.pushQuad(BUCKET.MATTE, [rx0, ySlopeEave - 0.32, zSlope], [rx1, ySlopeEave - 0.32, zSlope], [rx1, ridgeY - 0.36, ridgeZ], [rx0, ridgeY - 0.36, ridgeZ], RESORT_PAL.honeyPine);
  b.pushQuad(BUCKET.MATTE, [rx1, yPlazaEave - 0.32, zPlaza], [rx0, yPlazaEave - 0.32, zPlaza], [rx0, ridgeY - 0.36, ridgeZ], [rx1, ridgeY - 0.36, ridgeZ], RESORT_PAL.honeyPine);
  // Crisp snow-trim zinc ridge beam & standing-seam roof ribs
  addBox(b, rx0 - 0.10, rx1 + 0.10, ridgeY - 0.18, ridgeY + 0.16, ridgeZ - 0.26, ridgeZ + 0.26, RESORT_PAL.snowBright, BUCKET.MATTE);
  for (const sx of [-15.5, -10.0, -4.5, 1.0, 6.2]) {
    addStrut(b, [sx, ridgeY + 0.05, ridgeZ], [sx, ySlopeEave + 0.05, zSlope], 0.08, RESORT_PAL.zincLight, BUCKET.MATTE);
    addStrut(b, [sx, ridgeY + 0.05, ridgeZ], [sx, yPlazaEave + 0.05, zPlaza], 0.08, RESORT_PAL.zincLight, BUCKET.MATTE);
  }
  // West & East alpine triangular gable walls + glowing triangular clerestory gable glass
  for (const sx of [-1, 1]) {
    const gx = sx < 0 ? -17.15 : 7.15;
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, [gx, eaveFrontY - 0.1, 9.15], [gx, eaveBackY - 0.1, -1.95], [gx, ridgeY - 0.18, ridgeZ], RESORT_PAL.cedarLight);
      b.pushTri(BUCKET.GLOW, [gx + 0.03, eaveFrontY + 0.55, 5.2], [gx + 0.03, eaveBackY + 0.25, -1.1], [gx + 0.03, ridgeY - 0.95, ridgeZ], RESORT_PAL.glowWarm);
    } else {
      b.pushTri(BUCKET.MATTE, [gx, eaveBackY - 0.1, -1.95], [gx, eaveFrontY - 0.1, 9.15], [gx, ridgeY - 0.18, ridgeZ], RESORT_PAL.cedarLight);
      b.pushTri(BUCKET.GLOW, [gx - 0.03, eaveBackY + 0.25, -1.1], [gx - 0.03, eaveFrontY + 0.55, 5.2], [gx - 0.03, ridgeY - 0.95, ridgeZ], RESORT_PAL.glowWarm);
    }
  }
  // Alpine fascia trims & glowing lodge eave accent strips (offset >= 0.03 m)
  b.pushQuad(BUCKET.MATTE, [rx1, ySlopeEave - 0.34, zSlope], [rx0, ySlopeEave - 0.34, zSlope], [rx0, ySlopeEave, zSlope], [rx1, ySlopeEave, zSlope], RESORT_PAL.alpineNavy);
  b.pushQuad(BUCKET.MATTE, [rx0, yPlazaEave - 0.34, zPlaza], [rx1, yPlazaEave - 0.34, zPlaza], [rx1, yPlazaEave, zPlaza], [rx0, yPlazaEave, zPlaza], RESORT_PAL.alpineNavy);
  b.pushQuad(BUCKET.GLOW, [rx1 - 0.8, ySlopeEave - 0.26, zSlope - 0.03], [rx0 + 0.8, ySlopeEave - 0.26, zSlope - 0.03], [rx0 + 0.8, ySlopeEave - 0.08, zSlope - 0.03], [rx1 - 0.8, ySlopeEave - 0.08, zSlope - 0.03], RESORT_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [rx0 + 0.8, yPlazaEave - 0.26, zPlaza + 0.03], [rx1 - 0.8, yPlazaEave - 0.26, zPlaza + 0.03], [rx1 - 0.8, yPlazaEave - 0.08, zPlaza + 0.03], [rx0 + 0.8, yPlazaEave - 0.08, zPlaza + 0.03], RESORT_PAL.glowWarm);

  // Diagonal timber eave brackets supporting the snow-load roof overhang
  for (const bx of [-15.2, -9.2, -3.2, 2.8, 6.2]) {
    addStrut(b, [bx, eaveBackY - 1.2, -1.9], [bx, ySlopeEave - 0.25, zSlope + 0.45], 0.13, RESORT_PAL.walnutDark, BUCKET.MATTE);
    addStrut(b, [bx, eaveFrontY - 1.2, 9.1], [bx, yPlazaEave - 0.25, zPlaza - 0.45], 0.13, RESORT_PAL.walnutDark, BUCKET.MATTE);
  }

  // Tall Alpine Stone Fireplace Chimney on the west gable (peaking at 13.45 m)
  addTaperedBox(b, -16.8, -14.8, -1.6, 0.8, -16.5, -15.1, -1.3, 0.5, podY, 13.20, RESORT_PAL.graniteDark, true, BUCKET.MATTE);
  addBox(b, -16.65, -14.95, 13.20, 13.48, -1.45, 0.65, RESORT_PAL.slateDark, BUCKET.MATTE);

  // Landside Sheltered Entrance Portico (+Z, x: -9.8..-1.2, z: +9.2..+12.8)
  addBox(b, -9.8, -1.2, 4.25, 4.78, 9.2, 12.8, RESORT_PAL.zincDark, BUCKET.MATTE);
  addBox(b, -9.86, -1.14, 4.38, 4.72, 12.74, 12.88, RESORT_PAL.alpineRed, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.0, 4.22, 11.8], [-2.0, 4.22, 11.8], [-2.0, 4.22, 12.3], [-9.0, 4.22, 12.3], RESORT_PAL.glowWarm);
  for (const px of [-9.2, -5.5, -1.8]) {
    addBox(b, px - 0.24, px + 0.24, 0.03, 1.10, 12.0, 12.48, RESORT_PAL.slateBase, BUCKET.MATTE);
    addPillar(b, px - 0.16, px + 0.16, 1.10, 4.28, 12.08, 12.40, RESORT_PAL.cedarMid, BUCKET.MATTE);
  }

  // Rental & Lift-Ticket Wing (+X/+Z, x: +1.6..+7.36, z: +9.2..+11.2, height 5.7 m)
  addBox(b, 1.6, 7.36, 0.03, 5.20, 9.2, 11.2, RESORT_PAL.creamPlaster, BUCKET.MATTE);
  addBox(b, 1.4, 7.6, 5.15, 5.68, 9.1, 11.5, RESORT_PAL.zincDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [2.1, 1.20, 11.22], [6.9, 1.20, 11.22], [6.9, 3.65, 11.22], [2.1, 3.65, 11.22], RESORT_PAL.glowSoft);

  // 3) Lower Chairlift Drive Station, Steel Gantry, Bullwheel & Tower #1 (x: +11.6..+18.2, z: -11.6..+3.6, peaking at 16.00 m).
  const lfX = 14.8;
  // Snow boarding ramp & yellow safety queue gate dividers
  addBox(b, lfX - 2.9, lfX + 2.9, 0.03, 0.36, -5.2, 2.2, RESORT_PAL.snowBright, BUCKET.MATTE);
  addBox(b, lfX - 3.0, lfX + 3.0, 0.03, 0.42, -5.25, -4.95, RESORT_PAL.safetyYellow, BUCKET.MATTE);
  for (const qx of [lfX - 2.4, lfX - 0.8, lfX + 0.8, lfX + 2.4]) {
    addBox(b, qx - 0.06, qx + 0.06, 0.36, 1.18, 0.2, 2.4, RESORT_PAL.alpineNavy, BUCKET.MATTE);
  }
  // Twin Heavy Tapered Steel Drive Gantry Legs supporting the chairlift drive hood
  for (const sx of [-1, 1]) {
    const px = lfX + sx * 2.55;
    addTaperedBox(b, px - 0.48, px + 0.48, -2.8, 1.0, px - 0.34, px + 0.34, -2.5, 0.7, 0.03, 4.95, RESORT_PAL.steelDark, true, BUCKET.MATTE);
  }
  // Modern Curved-Nose Chairlift Drive Station Hood (y = 4.90..7.70 m)
  addBox(b, lfX - 3.1, lfX + 3.1, 4.90, 7.15, -4.4, 2.4, RESORT_PAL.alpineNavy, BUCKET.MATTE);
  addTaperedBox(b, lfX - 3.1, lfX + 3.1, -4.4, 2.4, lfX - 2.4, lfX + 2.4, -3.6, 1.8, 7.15, 7.75, RESORT_PAL.snowBright, true, BUCKET.MATTE);
  // Crisp red-and-white safety racing stripe (framed cleanly above operator window) & glowing lift operator booth window
  addBox(b, lfX - 3.16, lfX + 3.16, 6.76, 7.08, -4.46, 2.46, RESORT_PAL.alpineRed, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [lfX - 2.2, 5.20, 2.44], [lfX + 2.2, 5.20, 2.44], [lfX + 2.2, 6.70, 2.44], [lfX - 2.2, 6.70, 2.44], RESORT_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [lfX + 2.2, 5.20, -4.44], [lfX - 2.2, 5.20, -4.44], [lfX - 2.2, 6.70, -4.44], [lfX + 2.2, 6.70, -4.44], RESORT_PAL.glowWarm);
  // Exposed Octagonal Bullwheel Return Assembly suspended beneath the drive hood at y = 4.25..4.75 m
  addPolyFrustum(b, { cx: lfX, cz: -0.9, y0: 4.30, y1: 4.62, r0: 2.05, r1: 2.05, sides: 8, hex: RESORT_PAL.alpineRed, altHex: RESORT_PAL.steelDark });
  addPolyFrustum(b, { cx: lfX, cz: -0.9, y0: 4.10, y1: 4.95, r0: 0.42, r1: 0.42, sides: 6, hex: RESORT_PAL.steelLight });

  // Tall Tapered Steel Chairlift Tower #1 + Slope Night-Skiing Floodlight Mast at (lfX, -10.8), peaking cleanly at 16.00 m
  const twZ = -10.8;
  addTaperedBox(b, lfX - 1.35, lfX + 1.35, twZ - 1.35, twZ + 1.35, lfX - 1.05, lfX + 1.05, twZ - 1.05, twZ + 1.05, 0.03, 1.30, RESORT_PAL.graniteDark, true, BUCKET.MATTE);
  addPolyFrustum(b, { cx: lfX, cz: twZ, y0: 1.30, y1: 15.20, r0: 0.62, r1: 0.34, sides: 8, hex: RESORT_PAL.steelLight, altHex: RESORT_PAL.steelMid, capTop: false });
  // Horizontal lift tower crossarm (y = 11.4..12.0 m) + sheave wheel roller batteries on both sides
  addBox(b, lfX - 3.6, lfX + 3.6, 11.45, 11.98, twZ - 0.34, twZ + 0.34, RESORT_PAL.steelDark, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    addStrut(b, [lfX + sx * 0.4, 9.6, twZ], [lfX + sx * 3.1, 11.5, twZ], 0.11, RESORT_PAL.steelMid, BUCKET.MATTE);
    addBox(b, lfX + sx * 2.95 - 0.22, lfX + sx * 2.95 + 0.22, 10.95, 11.48, twZ - 1.15, twZ + 1.15, RESORT_PAL.alpineRed, BUCKET.MATTE);
  }
  // Twin Steel Haul Cables stretching from drive station to tower #1 + 2 suspended 4-seater chairlift carriers
  for (const sx of [-1, 1]) {
    const cx = lfX + sx * 2.95;
    addStrut(b, [cx, 5.4, -3.8], [cx, 11.1, twZ], 0.055, RESORT_PAL.steelDark, BUCKET.MATTE);
    const cz = sx < 0 ? -6.6 : -8.2;
    const cy = 5.4 + ((cz - (-3.8)) / (twZ - (-3.8))) * (11.1 - 5.4);
    addStrut(b, [cx, cy, cz], [cx, cy - 1.85, cz], 0.045, RESORT_PAL.steelDark, BUCKET.MATTE);
    addBox(b, cx - 1.05, cx + 1.05, cy - 2.15, cy - 1.92, cz - 0.35, cz + 0.35, RESORT_PAL.alpineNavy, BUCKET.MATTE);
    addBox(b, cx - 1.05, cx + 1.05, cy - 1.92, cy - 1.32, cz + 0.24, cz + 0.38, RESORT_PAL.alpineRed, BUCKET.MATTE);
  }
  // Night-skiing floodlight crossbar & glowing LED luminaire heads peaking cleanly at 16.00 m
  addBox(b, lfX - 2.2, lfX + 2.2, 15.15, 15.52, twZ - 0.28, twZ + 0.28, RESORT_PAL.steelDark, BUCKET.MATTE);
  for (const fx of [lfX - 1.65, lfX - 0.55, lfX + 0.55, lfX + 1.65]) {
    addBox(b, fx - 0.36, fx + 0.36, 15.42, 16.00, twZ - 0.34, twZ + 0.30, RESORT_PAL.steelMid, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [fx + 0.30, 15.48, twZ - 0.36], [fx - 0.30, 15.48, twZ - 0.36], [fx - 0.30, 15.94, twZ - 0.36], [fx + 0.30, 15.94, twZ - 0.36], RESORT_PAL.glowFlood);
  }

  // 4) Snow Terrace Ski Racks, Trail Map Kiosk, Benches, Lamps, and Snow-Dusted Alpine Conifers.
  addSkiRack(b, { x: -13.6, z: -5.4, y: 0.46, ry: 0.0, length: 3.4 });
  addSkiRack(b, { x: -9.4, z: -5.4, y: 0.46, ry: 0.0, length: 3.0 });
  addSkiRack(b, { x: 3.2, z: -5.4, y: 0.46, ry: 0.0, length: 3.4 });
  addTrailSignboard(b, { x: 9.8, z: 7.4, y: 0.03, ry: -0.22, scale: 1.0, postHex: RESORT_PAL.steelDark, roofHex: RESORT_PAL.zincDark, headerHex: RESORT_PAL.alpineNavy });
  addResortBench(b, { x: -14.2, z: 11.2, y: 0.03, ry: 0.0, length: 2.4, style: 'timber' });
  addResortBench(b, { x: 4.5, z: 12.6, y: 0.03, ry: 0.0, length: 2.4, style: 'timber' });
  for (const [lx, lz, ly] of [
    [-19.0, -9.8, 0.03], [-9.2, -9.8, 0.03], [9.2, -9.8, 0.03],
    [-16.4, 12.2, 0.03], [-0.2, 12.2, 0.03], [10.4, 12.2, 0.03],
  ]) {
    addResortBollard(b, { x: lx, z: lz, y: ly, postHex: RESORT_PAL.steelDark });
  }
  addAlpineConifer(b, { x: -20.2, z: 7.2, y: 0.03, height: 7.8, radius: 1.85, snowDusted: true, planter: true });
  addAlpineConifer(b, { x: -20.0, z: -6.2, y: 0.03, height: 8.6, radius: 2.00, snowDusted: true, planter: false });
  addAlpineConifer(b, { x: 20.2, z: 7.6, y: 0.03, height: 7.4, radius: 1.80, snowDusted: true, planter: true });
  addAlpineConifer(b, { x: 20.4, z: -4.2, y: 0.03, height: 8.2, radius: 1.95, snowDusted: true, planter: false });

  return b;
}

// ============================================================================
// Archetype 2: Korean Natural Recreation Forest Log Cabins & Forest Pavilion
// (34.0 x 24.0 x 10.5 m, deep woodland stone skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function addLogCabin(b, { cx = 0, cz = 0, ry = 0, w = 8.4, d = 6.2, wallH = 3.85, ridgeH = 6.95, cabinHex = RESORT_PAL.honeyPine, roofHex = RESORT_PAL.forestRoof } = {}) {
  const xf = makeLocalXf(cx, cz, ry);
  const hw = w * 0.5;
  const hd = d * 0.5;
  const podY = 0.58;
  const deckZ1 = hd + 1.85;

  // Raised mountain-stone foundation plinth & front timber veranda deck
  addLocalBox(b, xf, -hw - 0.15, hw + 0.15, 0.02, podY, -hd - 0.15, hd + 0.15, RESORT_PAL.graniteDark, BUCKET.MATTE);
  addLocalBox(b, xf, -hw - 0.10, hw + 0.10, 0.02, podY - 0.04, hd, deckZ1, RESORT_PAL.cedarMid, BUCKET.MATTE);
  // Veranda wooden stairs
  addLocalBox(b, xf, -1.35, 1.35, 0.02, podY * 0.52, deckZ1, deckZ1 + 0.52, RESORT_PAL.cedarLight, BUCKET.MATTE);
  // Veranda timber corner posts & wooden deck railing
  for (const sx of [-1, 1]) {
    addLocalBox(b, xf, sx * (hw - 0.18) - 0.10, sx * (hw - 0.18) + 0.10, podY - 0.04, wallH - 0.08, deckZ1 - 0.24, deckZ1 - 0.04, RESORT_PAL.walnutDark, BUCKET.MATTE);
    const rx0 = sx < 0 ? -hw : 1.45;
    const rx1 = sx < 0 ? -1.45 : hw;
    addLocalBox(b, xf, rx0, rx1, podY + 0.78, podY + 0.90, deckZ1 - 0.16, deckZ1 - 0.04, RESORT_PAL.cedarLight, BUCKET.MATTE);
    addLocalBox(b, xf, rx0, rx1, podY + 0.36, podY + 0.46, deckZ1 - 0.14, deckZ1 - 0.06, RESORT_PAL.cedarMid, BUCKET.MATTE);
  }

  // Main Timber Log Cabin Core Walls + Protruding Stacked Horizontal Log Courses & Crossed Corner Tails
  addLocalBox(b, xf, -hw, hw, podY, wallH, -hd, hd, cabinHex, BUCKET.MATTE);
  const logRows = 5;
  for (let i = 0; i < logRows; i++) {
    const ly0 = podY + 0.15 + i * ((wallH - podY - 0.35) / logRows);
    const ly1 = ly0 + 0.30;
    const logColor = i % 2 === 0 ? RESORT_PAL.cedarLight : RESORT_PAL.cedarMid;
    // Crossed protruding log tails at all 4 corners
    addLocalBox(b, xf, -hw - 0.32, hw + 0.32, ly0, ly1, -hd - 0.06, -hd + 0.14, logColor, BUCKET.MATTE);
    addLocalBox(b, xf, -hw - 0.32, hw + 0.32, ly0, ly1, hd - 0.14, hd + 0.06, logColor, BUCKET.MATTE);
    addLocalBox(b, xf, -hw - 0.06, -hw + 0.14, ly0 + 0.12, ly1 + 0.12, -hd - 0.32, hd + 0.32, RESORT_PAL.cedarMid, BUCKET.MATTE);
    addLocalBox(b, xf, hw - 0.14, hw + 0.06, ly0 + 0.12, ly1 + 0.12, -hd - 0.32, hd + 0.32, RESORT_PAL.cedarMid, BUCKET.MATTE);
  }

  // Warm Glowing Cabin Windows & Timber Entrance Door (offset >= 0.08 m outside wall face!)
  // Front veranda facade (+Z)
  addLocalBox(b, xf, -0.70, 0.70, podY, podY + 2.25, hd + 0.04, hd + 0.12, RESORT_PAL.walnutDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, xf(-0.48, podY + 1.15, hd + 0.14), xf(0.48, podY + 1.15, hd + 0.14), xf(0.48, podY + 2.05, hd + 0.14), xf(-0.48, podY + 2.05, hd + 0.14), RESORT_PAL.glowHearth);
  for (const sx of [-1, 1]) {
    const wx0 = sx * 1.45;
    const wx1 = sx * 3.15;
    const xa = Math.min(wx0, wx1);
    const xb = Math.max(wx0, wx1);
    addLocalBox(b, xf, xa - 0.10, xb + 0.10, podY + 0.90, podY + 2.28, hd + 0.04, hd + 0.12, RESORT_PAL.walnutDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, xf(xa, podY + 1.00, hd + 0.14), xf(xb, podY + 1.00, hd + 0.14), xf(xb, podY + 2.18, hd + 0.14), xf(xa, podY + 2.18, hd + 0.14), RESORT_PAL.glowWarm);
  }
  // Rear (-Z) cabin window
  b.pushQuad(BUCKET.GLOW, xf(1.6, podY + 1.05, -hd - 0.09), xf(-1.6, podY + 1.05, -hd - 0.09), xf(-1.6, podY + 2.15, -hd - 0.09), xf(1.6, podY + 2.15, -hd - 0.09), RESORT_PAL.glowSoft);
  // Warm porch lantern under veranda eave
  addLocalBox(b, xf, -0.16, 0.16, wallH - 0.65, wallH - 0.25, deckZ1 - 0.45, deckZ1 - 0.15, RESORT_PAL.glowHearth, BUCKET.GLOW);

  // Steep Pitched Gable Forest Roof extending smoothly over the front veranda deck
  const rX0 = -hw - 0.85;
  const rX1 = hw + 0.85;
  const rZ0 = -hd - 0.80;
  const rZ1 = deckZ1 + 0.45;
  const rZc = (rZ0 + rZ1) * 0.5;
  const eaveY = wallH - 0.15;
  b.pushQuad(BUCKET.MATTE, xf(rX0, eaveY, rZ1), xf(rX1, eaveY, rZ1), xf(rX1, ridgeH, rZc), xf(rX0, ridgeH, rZc), roofHex);
  b.pushQuad(BUCKET.MATTE, xf(rX1, eaveY, rZ0), xf(rX0, eaveY, rZ0), xf(rX0, ridgeH, rZc), xf(rX1, ridgeH, rZc), RESORT_PAL.forestRoofDark);
  // Warm timber soffit undersides
  b.pushQuad(BUCKET.MATTE, xf(rX1, eaveY - 0.24, rZ1), xf(rX0, eaveY - 0.24, rZ1), xf(rX0, ridgeH - 0.24, rZc), xf(rX1, ridgeH - 0.24, rZc), RESORT_PAL.cedarLight);
  b.pushQuad(BUCKET.MATTE, xf(rX0, eaveY - 0.24, rZ0), xf(rX1, eaveY - 0.24, rZ0), xf(rX1, ridgeH - 0.24, rZc), xf(rX0, ridgeH - 0.24, rZc), RESORT_PAL.cedarLight);
  // Gable end wood infill triangles + loft glow windows
  b.pushTri(BUCKET.MATTE, xf(hw, wallH, hd), xf(hw, wallH, -hd), xf(hw, ridgeH - 0.12, rZc), RESORT_PAL.honeyPine);
  b.pushTri(BUCKET.MATTE, xf(-hw, wallH, -hd), xf(-hw, wallH, hd), xf(-hw, ridgeH - 0.12, rZc), RESORT_PAL.honeyPine);
  b.pushTri(BUCKET.GLOW, xf(hw + 0.04, wallH + 0.45, rZc + 1.15), xf(hw + 0.04, wallH + 0.45, rZc - 1.15), xf(hw + 0.04, ridgeH - 0.78, rZc), RESORT_PAL.glowWarm);
  b.pushTri(BUCKET.GLOW, xf(-hw - 0.04, wallH + 0.45, rZc - 1.15), xf(-hw - 0.04, wallH + 0.45, rZc + 1.15), xf(-hw - 0.04, ridgeH - 0.78, rZc), RESORT_PAL.glowWarm);
  // Ridge cap beam & stone fireplace chimney
  addLocalBox(b, xf, rX0 - 0.08, rX1 + 0.08, ridgeH - 0.12, ridgeH + 0.14, rZc - 0.18, rZc + 0.18, RESORT_PAL.walnutDark, BUCKET.MATTE);
  addLocalBox(b, xf, hw - 1.55, hw - 0.65, wallH, ridgeH + 0.55, -hd + 0.45, -hd + 1.35, RESORT_PAL.graniteDark, BUCKET.MATTE);
}

function buildForestRecreation() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.06 },
    emissive: [0.92, 0.74, 0.36],
    seed: 9201,
  });

  // 1) Deep Mountain Woodland Retaining Plinth (outer base 34.0 x 24.0 m, minY = -6.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -11.4, z1: 11.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: RESORT_PAL.forestEarth,
    sideHex: RESORT_PAL.graniteDark,
    copingHex: RESORT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Crushed decomposed-granite forest clearing plaza & raised cedar timber boardwalk paths
  b.pushQuad(BUCKET.MATTE, [-13.8, 0.03, 9.6], [13.8, 0.03, 9.6], [13.8, 0.03, -8.8], [-13.8, 0.03, -8.8], RESORT_PAL.forestPath);
  // Main north-south timber boardwalk from trailhead gate to central shelter pavilion
  addBox(b, -1.85, 1.85, 0.02, 0.18, 2.8, 10.6, RESORT_PAL.cedarLight, BUCKET.MATTE);
  // East-west timber boardwalk linking both log cabins to the central shelter
  addBox(b, -9.6, 9.6, 0.02, 0.18, -0.4, 2.4, RESORT_PAL.cedarMid, BUCKET.MATTE);
  for (let i = 0; i < 6; i++) {
    const pz = 3.2 + i * 1.25;
    b.pushQuad(BUCKET.MATTE, [-1.75, 0.195, pz + 0.95], [1.75, 0.195, pz + 0.95], [1.75, 0.195, pz], [-1.75, 0.195, pz], i % 2 === 0 ? RESORT_PAL.honeyPine : RESORT_PAL.cedarLight);
  }

  // 2) Two Pitched-Roof Timber Log Cabins ("Forest Houses") flanking the clearing.
  addLogCabin(b, { cx: -9.5, cz: -4.2, ry: 0.14, w: 8.2, d: 5.8, wallH: 3.90, ridgeH: 7.05, cabinHex: RESORT_PAL.honeyPine, roofHex: RESORT_PAL.forestRoof });
  addLogCabin(b, { cx: 9.4, cz: -4.6, ry: -0.18, w: 8.0, d: 5.6, wallH: 3.75, ridgeH: 6.80, cabinHex: RESORT_PAL.cedarLight, roofHex: RESORT_PAL.zincDark });

  // 3) Central Hexagonal Pine-Beam Forest Shelter Pavilion (cx = 0, cz = 1.0, height 6.95 m).
  const pavX = 0.0;
  const pavZ = 1.0;
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: 0.02, y1: 0.44, r0: 3.75, r1: 3.55, sides: 6, hex: RESORT_PAL.graniteMid, altHex: RESORT_PAL.graniteLight });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: 0.44, y1: 0.62, r0: 3.35, r1: 3.35, sides: 6, hex: RESORT_PAL.cedarLight });
  // 6 Sturdy Pine Columns + Wrap-Around Bench Railings (leaving south & north bays open for walk-in access)
  const colR = 2.85;
  const colOff = Math.PI / 6;
  for (let i = 0; i < 6; i++) {
    const a = colOff + (i / 6) * Math.PI * 2;
    const px = pavX + Math.cos(a) * colR;
    const pz = pavZ + Math.sin(a) * colR;
    addPolyFrustum(b, { cx: px, cz: pz, y0: 0.62, y1: 3.82, r0: 0.18, r1: 0.15, sides: 6, hex: RESORT_PAL.cedarDark, capTop: false });
    // Connect adjacent perimeter columns with timber bench rails (skip front/back entrance openings)
    if (i !== 1 && i !== 4) {
      const aNext = colOff + (((i + 1) % 6) / 6) * Math.PI * 2;
      const nx = pavX + Math.cos(aNext) * colR;
      const nz = pavZ + Math.sin(aNext) * colR;
      addStrut(b, [px, 1.10, pz], [nx, 1.10, nz], 0.13, RESORT_PAL.honeyPine, BUCKET.MATTE);
      addStrut(b, [px, 1.56, pz], [nx, 1.56, nz], 0.07, RESORT_PAL.walnutDark, BUCKET.MATTE);
    }
    // Diagonal timber eaves brace
    const bx = pavX + Math.cos(a) * (colR + 0.65);
    const bz = pavZ + Math.sin(a) * (colR + 0.65);
    addStrut(b, [px, 3.05, pz], [bx, 3.72, bz], 0.08, RESORT_PAL.walnutDark, BUCKET.MATTE);
  }
  // Curved Hexagonal Korean Pavilion Roof + Warm Hanging Timber Lantern
  addOctagonalRoof(b, {
    cx: pavX, cz: pavZ,
    eaveR: 4.15, eaveY: 3.75, apexY: 6.20,
    sides: 6, rings: 2, eaveLift: 0.24,
    finialTopY: 6.95, glowHex: RESORT_PAL.glowWarm, addGlow: true,
  });
  addPolyFrustum(b, { cx: pavX, cz: pavZ, y0: 3.25, y1: 3.68, r0: 0.30, r1: 0.24, sides: 6, hex: RESORT_PAL.glowHearth, bucket: BUCKET.GLOW });

  // 4) Wooden Trailhead Arch Gate ("Natural Recreation Forest Entrance") at (0, +8.8), height 5.35 m.
  const gtZ = 8.8;
  for (const sx of [-1, 1]) {
    const gx = sx * 2.85;
    addTaperedBox(b, gx - 0.42, gx + 0.42, gtZ - 0.42, gtZ + 0.42, gx - 0.32, gx + 0.32, gtZ - 0.32, gtZ + 0.32, 0.03, 0.85, RESORT_PAL.graniteMid, true, BUCKET.MATTE);
    addPolyFrustum(b, { cx: gx, cz: gtZ, y0: 0.85, y1: 4.15, r0: 0.24, r1: 0.21, sides: 6, hex: RESORT_PAL.walnutDark, capTop: false });
    addStrut(b, [gx, 2.85, gtZ], [gx - sx * 0.95, 3.95, gtZ], 0.09, RESORT_PAL.cedarMid, BUCKET.MATTE);
  }
  // Timber header lintel beam + glowing forest welcome nameplate + pitched pine rooflet
  addBox(b, -3.55, 3.55, 3.85, 4.35, gtZ - 0.24, gtZ + 0.24, RESORT_PAL.cedarDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-2.25, 3.94, gtZ + 0.27], [2.25, 3.94, gtZ + 0.27], [2.25, 4.26, gtZ + 0.27], [-2.25, 4.26, gtZ + 0.27], RESORT_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [2.25, 3.94, gtZ - 0.27], [-2.25, 3.94, gtZ - 0.27], [-2.25, 4.26, gtZ - 0.27], [2.25, 4.26, gtZ - 0.27], RESORT_PAL.glowWarm);
  b.pushQuad(BUCKET.MATTE, [-4.05, 4.30, gtZ + 0.98], [4.05, 4.30, gtZ + 0.98], [4.05, 5.25, gtZ], [-4.05, 5.25, gtZ], RESORT_PAL.forestRoof);
  b.pushQuad(BUCKET.MATTE, [4.05, 4.30, gtZ - 0.98], [-4.05, 4.30, gtZ - 0.98], [-4.05, 5.25, gtZ], [4.05, 5.25, gtZ], RESORT_PAL.forestRoofDark);
  addBox(b, -4.12, 4.12, 5.18, 5.36, gtZ - 0.14, gtZ + 0.14, RESORT_PAL.walnutDark, BUCKET.MATTE);

  // 5) Sculpted Cypress (Pyeonbaek) & Korean Pines (peaking cleanly at 10.50 m), Trail Signboard, Benches, Lamps.
  addAlpineConifer(b, { x: -13.6, z: -9.2, y: 0.03, height: 10.45, radius: 2.15, snowDusted: false, planter: false });
  addAlpineConifer(b, { x: 0.0, z: -9.4, y: 0.03, height: 9.80, radius: 2.05, snowDusted: false, planter: false });
  addAlpineConifer(b, { x: 13.6, z: -9.2, y: 0.03, height: 10.20, radius: 2.10, snowDusted: false, planter: false });
  addKoreanGardenPine(b, { x: -13.4, z: 7.4, y: 0.03, scale: 0.96, leanX: 0.38, leanZ: 0.18, planter: false, seed: 9211 });
  addKoreanGardenPine(b, { x: 13.4, z: 7.2, y: 0.03, scale: 0.92, leanX: -0.36, leanZ: 0.16, planter: false, seed: 9223 });
  addTrailSignboard(b, { x: 6.2, z: 7.6, y: 0.03, ry: -0.25, scale: 0.96, postHex: RESORT_PAL.walnutDark, roofHex: RESORT_PAL.forestRoof, headerHex: RESORT_PAL.forestRoof });
  addResortBench(b, { x: -6.8, z: 6.6, y: 0.03, ry: 0.18, length: 2.2, style: 'granite' });
  addResortBench(b, { x: -6.2, z: 3.4, y: 0.03, ry: -0.15, length: 2.2, style: 'timber' });
  addResortBench(b, { x: 6.4, z: 3.2, y: 0.03, ry: 0.15, length: 2.2, style: 'timber' });
  for (const [lx, lz] of [
    [-2.5, 6.4], [2.5, 6.4], [-5.2, 1.2], [5.2, 1.2],
    [-11.8, 3.6], [11.8, 3.6], [-2.8, -5.8], [2.8, -5.8],
  ]) {
    addResortBollard(b, { x: lx, z: lz, y: 0.03, postHex: RESORT_PAL.walnutDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: Korean Hot Spring Footbath Park & Hanok Spa Hall
// (38.0 x 26.0 x 11.0 m, deep granite skirt minY = -5.5 m, 2 draw calls)
// Sunken outdoor footbath pools are built as genuine open recessed cavities
// with topSurface: false on the plinth skirt so water is 100% unoccluded!
// ============================================================================
function buildHotSpringHanok() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.07 },
    emissive: [0.94, 0.76, 0.38],
    seed: 9301,
  });

  // 1) Deep Granite Terrace Retaining Skirt with topSurface: false (outer base 38.0 x 26.0 m, minY = -5.50 m).
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -12.4, z1: 12.4,
    topY: -0.46,
    skirtDepth: 5.04,
    topHex: RESORT_PAL.graniteLight,
    sideHex: RESORT_PAL.graniteDark,
    copingHex: RESORT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Explicit Non-Overlapping Granite Courtyard Deck Slabs (y: -0.46..0.00 m) leaving TWO genuine
  // open sunken rectangular footbath basins at:
  //   West Footbath Basin: x in [-12.6, -2.2], z in [1.0, 9.2]
  //   East Footbath Basin: x in [ 2.2, 12.6], z in [1.0, 9.2]
  addBox(b, -18.48, 18.48, -0.46, 0.00, -12.48, 1.00, RESORT_PAL.graniteLight, BUCKET.MATTE); // North hanok terrace
  addBox(b, -18.48, 18.48, -0.46, 0.00, 9.20, 12.48, RESORT_PAL.graniteLight, BUCKET.MATTE);  // South entry promenade
  addBox(b, -18.48, -12.60, -0.46, 0.00, 1.00, 9.20, RESORT_PAL.graniteLight, BUCKET.MATTE);  // West flank deck
  addBox(b, -2.20, 2.20, -0.46, 0.00, 1.00, 9.20, RESORT_PAL.graniteMid, BUCKET.MATTE);       // Central stone bridge walkway
  addBox(b, 12.60, 18.48, -0.46, 0.00, 1.00, 9.20, RESORT_PAL.graniteLight, BUCKET.MATTE);    // East flank deck
  // Central flagstone runner inlay from south entrance up to hanok stairs
  b.pushQuad(BUCKET.MATTE, [-1.45, 0.02, 12.2], [1.45, 0.02, 12.2], [1.45, 0.02, -0.4], [-1.45, 0.02, -0.4], RESORT_PAL.graniteLight);

  // 2) Two Sunken Granite Outdoor Footbath Pools (West & East) with 100% Unoccluded Teal-Jade Mineral Water!
  const pools = [
    { x0: -12.6, x1: -2.2, z0: 1.0, z1: 9.2, side: -1 },
    { x0: 2.2, x1: 12.6, z0: 1.0, z1: 9.2, side: 1 },
  ];
  for (const p of pools) {
    const cx = (p.x0 + p.x1) * 0.5;
    // Recessed river-pebble basin floor at y = -0.46 m
    b.pushQuad(BUCKET.MATTE, [p.x0, -0.46, p.z1], [p.x1, -0.46, p.z1], [p.x1, -0.46, p.z0], [p.x0, -0.46, p.z0], RESORT_PAL.pebbleBed);
    // Submerged inner granite foot-rest shelf around all 4 basin walls (y: -0.46..-0.24 m)
    addBox(b, p.x0, p.x1, -0.46, -0.24, p.z0, p.z0 + 0.52, RESORT_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, p.x0, p.x1, -0.46, -0.24, p.z1 - 0.52, p.z1, RESORT_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, p.x0, p.x0 + 0.52, -0.46, -0.24, p.z0 + 0.52, p.z1 - 0.52, RESORT_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, p.x1 - 0.52, p.x1, -0.46, -0.24, p.z0 + 0.52, p.z1 - 0.52, RESORT_PAL.graniteDark, BUCKET.MATTE);

    // Sunken Teal-Jade Thermal Mineral Water Surface (100% open to sky above y = -0.12 m, in BUCKET.MATTE)
    b.pushQuad(BUCKET.MATTE, [p.x0 + 0.04, -0.14, p.z1 - 0.04], [p.x1 - 0.04, -0.14, p.z1 - 0.04], [p.x1 - 0.04, -0.14, p.z0 + 0.04], [p.x0 + 0.04, -0.14, p.z0 + 0.04], RESORT_PAL.spaWaterDeep);
    b.pushQuad(BUCKET.MATTE, [p.x0 + 0.65, -0.125, p.z1 - 0.65], [p.x1 - 0.65, -0.125, p.z1 - 0.65], [p.x1 - 0.65, -0.125, p.z0 + 0.65], [p.x0 + 0.65, -0.125, p.z0 + 0.65], RESORT_PAL.spaWaterMid);
    b.pushQuad(BUCKET.MATTE, [p.x0 + 1.65, -0.11, p.z1 - 1.55], [p.x1 - 1.65, -0.11, p.z1 - 1.55], [p.x1 - 1.65, -0.11, p.z0 + 1.55], [p.x0 + 1.65, -0.11, p.z0 + 1.55], RESORT_PAL.spaWaterBright);

    // Raised Warm Dressed-Granite Sitting Coping Curb bordering the footbath (y: 0.00..0.44 m, outside water cavity)
    addBox(b, p.x0 - 0.56, p.x1 + 0.56, 0.00, 0.44, p.z0 - 0.56, p.z0, RESORT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, p.x0 - 0.56, p.x1 + 0.56, 0.00, 0.44, p.z1, p.z1 + 0.56, RESORT_PAL.graniteLight, BUCKET.MATTE);
    // Outer flank sitting curb (continuous) + inner promenade curb (with open entry gap at z = 4.2..6.0)
    if (p.side < 0) {
      addBox(b, p.x0 - 0.56, p.x0, 0.00, 0.44, p.z0, p.z1, RESORT_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, p.x1, p.x1 + 0.52, 0.00, 0.44, p.z0, 4.2, RESORT_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, p.x1, p.x1 + 0.52, 0.00, 0.44, 6.0, p.z1, RESORT_PAL.graniteLight, BUCKET.MATTE);
    } else {
      addBox(b, p.x1, p.x1 + 0.56, 0.00, 0.44, p.z0, p.z1, RESORT_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, p.x0 - 0.52, p.x0, 0.00, 0.44, p.z0, 4.2, RESORT_PAL.graniteLight, BUCKET.MATTE);
      addBox(b, p.x0 - 0.52, p.x0, 0.00, 0.44, 6.0, p.z1, RESORT_PAL.graniteLight, BUCKET.MATTE);
    }

    // Carved Granite Thermal Hot-Spring Spout Boulder & Bamboo Chute on the north rim (outside the central pool water)
    addTaperedBox(b, cx - 1.15, cx + 1.15, p.z0 - 0.72, p.z0 + 0.06, cx - 0.85, cx + 0.85, p.z0 - 0.56, p.z0 - 0.04, 0.00, 1.18, RESORT_PAL.graniteDark, true, BUCKET.MATTE);
    addBox(b, cx - 0.24, cx + 0.24, 0.68, 0.86, p.z0 - 0.20, p.z0 + 0.36, RESORT_PAL.cedarMid, BUCKET.MATTE);
    // Warm recessed under-curb lantern strip on north pool wall
    b.pushQuad(BUCKET.GLOW, [cx - 3.6, -0.08, p.z0 + 0.03], [cx + 3.6, -0.08, p.z0 + 0.03], [cx + 3.6, -0.01, p.z0 + 0.03], [cx - 3.6, -0.01, p.z0 + 0.03], RESORT_PAL.glowWarm);
  }

  // 3) Flanking Timber Footbath Shade Pergolas positioned cleanly on the outer West & East seating decks
  //    (x: -17.2..-13.2 and +13.2..+17.2, z: +1.6..+8.6) so 100% of both sunken footbath water basins remain unoccluded!
  for (const sx of [-1, 1]) {
    const px0 = sx < 0 ? -17.2 : 13.2;
    const px1 = sx < 0 ? -13.2 : 17.2;
    const pcx = (px0 + px1) * 0.5;
    addBox(b, px0, px1, 0.00, 0.24, 1.6, 8.6, RESORT_PAL.cedarMid, BUCKET.MATTE);
    for (const [cx, cz] of [[px0 + 0.32, 1.92], [px1 - 0.32, 1.92], [px0 + 0.32, 8.28], [px1 - 0.32, 8.28]]) {
      addPillar(b, cx - 0.14, cx + 0.14, 0.24, 3.45, cz - 0.14, cz + 0.14, RESORT_PAL.walnutDark, BUCKET.MATTE);
    }
    addBox(b, px0 + 0.10, px0 + 0.52, 3.35, 3.62, 1.55, 8.65, RESORT_PAL.walnutDark, BUCKET.MATTE);
    addBox(b, px1 - 0.52, px1 - 0.10, 3.35, 3.62, 1.55, 8.65, RESORT_PAL.walnutDark, BUCKET.MATTE);
    for (let i = 0; i < 4; i++) {
      const rz = 2.05 + i * 2.02;
      addBox(b, px0 - 0.16, px1 + 0.16, 3.55, 3.78, rz - 0.14, rz + 0.14, RESORT_PAL.cedarLight, BUCKET.MATTE);
    }
    addResortBench(b, { x: pcx, z: 5.1, y: 0.24, ry: sx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5, length: 3.6, style: 'timber' });
  }

  // 4) Traditional Korean Hanok Spa Hall (Oncheon-gwan) on North Terrace (x: -13.2..+13.2, z: -10.4..-2.0, peaking at 11.00 m).
  const hCx = 0.0;
  const hCz = -6.2;
  const podY = 1.12;
  const colTopY = 4.55;
  const bandTopY = 5.38;

  // Tiered Granite Podium + Central Stone Staircase with Carved Cheek Walls
  addTaperedBox(b, -13.8, 13.8, -10.9, -1.6, -13.5, 13.5, -10.6, -1.8, 0.00, podY, RESORT_PAL.graniteMid, true, BUCKET.MATTE);
  addBox(b, -13.55, 13.55, podY - 0.16, podY + 0.02, -10.65, -1.75, RESORT_PAL.graniteLight, BUCKET.MATTE);
  // 3-step stone entrance stairway (x: -2.85..+2.85, z: -1.8..-0.2)
  for (let s = 0; s < 3; s++) {
    const sy1 = podY * (1 - s / 3);
    const sz0 = -1.8 + s * 0.50;
    const sz1 = sz0 + 0.54;
    addBox(b, -2.85, 2.85, 0.00, sy1, sz0, sz1, s % 2 === 0 ? RESORT_PAL.graniteLight : RESORT_PAL.graniteMid, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    addBox(b, sx * 2.85 - 0.24, sx * 2.85 + 0.24, 0.00, podY + 0.22, -1.85, -0.15, RESORT_PAL.graniteDark, BUCKET.MATTE);
  }

  // Main Hanok Plaster Hall Body + Raised Maru Timber Veranda
  addBox(b, -12.6, 12.6, podY, colTopY, -9.8, -3.2, RESORT_PAL.creamPlaster, BUCKET.MATTE);
  addBox(b, -12.8, 12.8, podY, podY + 0.22, -3.2, -2.1, RESORT_PAL.cedarLight, BUCKET.MATTE);
  // Crimson round front colonnade (wonju) + traditional square rear/side posts (bangju)
  const bayXs = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5];
  for (const px of bayXs) {
    addPolyFrustum(b, { cx: px, cz: -2.25, y0: podY, y1: colTopY, r0: 0.29, r1: 0.24, sides: 6, hex: RESORT_PAL.hanokCrimson, capTop: false });
    addPillar(b, px - 0.22, px + 0.22, podY, colTopY, -10.05, -9.65, RESORT_PAL.walnutDark, BUCKET.MATTE);
  }
  addPillar(b, -12.72, -12.28, podY, colTopY, -6.42, -5.98, RESORT_PAL.walnutDark, BUCKET.MATTE);
  addPillar(b, 12.28, 12.72, podY, colTopY, -6.42, -5.98, RESORT_PAL.walnutDark, BUCKET.MATTE);

  // Warm Glowing Traditional Changhoji Lattice Doors & Windows across all 5 front bays + rear bays (offset >= 0.03 m)
  for (let i = 0; i < 5; i++) {
    const bx0 = bayXs[i] + 0.55;
    const bx1 = bayXs[i + 1] - 0.55;
    const isCenter = i === 2;
    const wy0 = isCenter ? podY + 0.24 : podY + 0.85;
    const wy1 = colTopY - 0.52;
    // Front (+Z) changhoji lattice glowing door/window with walnut frame and central cross mullion
    addBox(b, bx0 - 0.12, bx1 + 0.12, wy0 - 0.10, wy1 + 0.10, -3.22, -3.14, RESORT_PAL.walnutDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [bx0, wy0, -3.11], [bx1, wy0, -3.11], [bx1, wy1, -3.11], [bx0, wy1, -3.11], isCenter ? RESORT_PAL.glowHearth : RESORT_PAL.glowWarm);
    const mx = (bx0 + bx1) * 0.5;
    const my = (wy0 + wy1) * 0.5;
    b.pushQuad(BUCKET.MATTE, [mx - 0.06, wy0, -3.08], [mx + 0.06, wy0, -3.08], [mx + 0.06, wy1, -3.08], [mx - 0.06, wy1, -3.08], RESORT_PAL.walnutDark);
    b.pushQuad(BUCKET.MATTE, [bx0, my - 0.06, -3.08], [bx1, my - 0.06, -3.08], [bx1, my + 0.06, -3.08], [bx0, my + 0.06, -3.08], RESORT_PAL.walnutDark);
    // Rear (-Z) subtle warm lattice window
    if (i >= 1 && i <= 3) {
      b.pushQuad(BUCKET.GLOW, [bx1, podY + 1.05, -9.84], [bx0, podY + 1.05, -9.84], [bx0, colTopY - 0.65, -9.84], [bx1, colTopY - 0.65, -9.84], RESORT_PAL.glowSoft);
    }
  }

  // Traditional Dancheong Lintel & Dapo Bracket Band under the paljak eaves
  addDancheongBand(b, {
    cx: hCx, cz: hCz,
    halfX: 12.6, halfZ: 4.05,
    y0: colTopY, height: bandTopY - colTopY,
    dapoCountX: 4, dapoCountZ: 1,
    plaque: { width: 2.8, height: 0.95, bgHex: '#1c3b36', borderHex: '#c89a48' },
  });

  // Sweeping Curved Dark Giwa Paljak Roof (Paljak-jibung) peaking cleanly at 11.00 m
  addPaljakRoof(b, {
    cx: hCx, cz: hCz,
    eaveX: 15.2, eaveZ: 6.2,
    ridgeX: 9.6,
    eaveH: bandTopY - 0.05,
    ridgeH: 10.22,
    topH: 11.00,
    eaveLift: 0.58,
    ridgeLift: 0.26,
    xSegs: 4,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: RESORT_PAL.glowWarm,
    addGlow: true,
    gableHex: RESORT_PAL.creamPlaster,
    tileHexA: PALETTE.giwaDark,
    tileHexB: PALETTE.giwaMid,
  });

  // Flanking Hanok Side Entry Wing Pavilions (x: -16.6..-13.5 and +13.5..+16.6, z: -4.8..-1.2)
  for (const sx of [-1, 1]) {
    const wx = sx * 15.05;
    addBox(b, wx - 1.55, wx + 1.55, 0.00, 0.52, -4.8, -1.2, RESORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx - 1.35, wx + 1.35, 0.52, 3.30, -4.5, -1.5, RESORT_PAL.creamPlaster, BUCKET.MATTE);
    addBox(b, wx - 1.42, wx + 1.42, 0.52, 1.35, -4.55, -1.45, RESORT_PAL.graniteDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [wx - 0.78, 1.55, -1.46], [wx + 0.78, 1.55, -1.46], [wx + 0.78, 2.85, -1.46], [wx - 0.78, 2.85, -1.46], RESORT_PAL.glowWarm);
    addMatbaeRoof(b, {
      cx: wx, cz: -3.0,
      ridgeHalf: 2.05, slopeHalf: 2.35,
      eaveH: 3.30, ridgeH: 4.78, topH: 5.18,
      axis: 'x', ridgeLift: 0.14, eaveLift: 0.18,
      rSegs: 1, sSegs: 2, addGlow: true, addJapsang: false,
      gableHex: RESORT_PAL.creamPlaster,
    });
  }

  // 5) Heritage Stone Lanterns (Seokdeung), Traditional Giwa Garden Walls, Korean Pines, and Guide Kiosk.
  for (const [lx, lz] of [[-3.8, -0.4], [3.8, -0.4], [-3.2, 10.6], [3.2, 10.6]]) {
    addLeanStoneLantern(b, { x: lx, z: lz, y: 0.00, scale: 0.96 });
  }
  // Traditional low granite-and-giwa perimeter screen walls at north-west and north-east corners
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -17.8 : 14.4;
    const x1 = sx < 0 ? -14.4 : 17.8;
    addBox(b, x0, x1, 0.00, 1.55, -11.4, -10.85, RESORT_PAL.creamPlaster, BUCKET.MATTE);
    addBox(b, x0 - 0.12, x1 + 0.12, 1.52, 1.84, -11.65, -10.60, PALETTE.giwaDark, BUCKET.MATTE);
  }
  addKoreanGardenPine(b, { x: -16.0, z: -8.2, y: 0.00, scale: 0.92, leanX: 0.36, leanZ: 0.18, planter: true, seed: 9311 });
  addKoreanGardenPine(b, { x: 16.0, z: -8.2, y: 0.00, scale: 0.90, leanX: -0.34, leanZ: 0.16, planter: true, seed: 9329 });
  addTrailSignboard(b, { x: 14.8, z: 10.6, y: 0.00, ry: -0.22, scale: 0.96, postHex: RESORT_PAL.walnutDark, roofHex: PALETTE.giwaDark, headerHex: RESORT_PAL.hanokCrimson });
  for (const [bx, bz] of [[-1.8, 5.1], [1.8, 5.1]]) {
    addResortBollard(b, { x: bx, z: bz, y: 0.00, height: 0.92, postHex: RESORT_PAL.graniteDark });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  ski: {
    id: 'shared-kr-resort-ski-lodge',
    prefix: 'kr_resort_ski_lodge',
    name: 'Korean Ski Resort Base Lodge and Chairlift Station Archetype (한국 스키장 베이스로지 리프트 아키타입)',
    origin: [128.6805, 37.6442],
    exR: 24,
    tcR: 26,
    treeClearPrefix: '리조트',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean mountain ski resort base lodges with asymmetrical pitched dark-zinc alpine roof, warm cedar eaves, double-height slope-facing glazed curtain wall, elevated snow terrace deck with ski racks, lower chairlift steel gantry with exposed bullwheel, lift tower with cables and night-skiing floodlights, and alpine conifers (est, approxFacade, approxDims).',
    build: buildSkiResortLodge,
    makeBaseColl: (h) => [
      [-17.4, 7.4, -2.1, 9.4, 12.60],
      [1.5, 7.5, 9.4, 11.4, 5.70],
      [11.4, 18.2, -12.0, 3.2, +h.toFixed(2)],
    ],
  },
  forest: {
    id: 'shared-kr-forest-recreation',
    prefix: 'kr_forest_recreation',
    name: 'Korean Natural Recreation Forest Cabin and Shelter Archetype (한국 자연휴양림 숲속의집 쉼터 아키타입)',
    origin: [126.7429, 35.3775],
    exR: 20,
    tcR: 22,
    treeClearPrefix: '자연휴양림',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean natural recreation forests with two pitched-roof timber log cabins on raised stone foundations with verandas, central hexagonal pine-beam forest shelter pavilion, raised cedar boardwalk paths, wooden trailhead arch gate, granite benches, sculpted cypress and red pine trees, and warm evening cabin illumination (est, approxFacade, approxDims).',
    build: buildForestRecreation,
    makeBaseColl: () => [
      [-14.2, -4.8, -7.5, 1.8, 7.10],
      [4.8, 14.0, -8.0, 0.8, 6.85],
      [-2.9, 2.9, -1.9, 3.9, 6.95],
    ],
  },
  hotspring: {
    id: 'shared-kr-hotspring-hanok',
    prefix: 'kr_hotspring_hanok',
    name: 'Korean Hot Spring Hanok Spa and Footbath Park Archetype (한국 온천 한옥관 족욕공원 아키타입)',
    origin: [127.0018, 36.7817],
    exR: 20,
    tcR: 22,
    treeClearPrefix: '온천',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean hot spring parks with a traditional five-bay hanok spa hall featuring curved dark giwa paljak roof, crimson-walnut colonnade, dancheong eaves, and warm changhoji lattice glow, opening onto two unoccluded sunken granite outdoor footbath pools with teal-jade mineral water, flanking timber shade pergolas, stone lanterns, and Korean garden pines (est, approxFacade, approxDims).',
    build: buildHotSpringHanok,
    makeBaseColl: (h) => [
      [-13.6, 13.6, -10.8, -1.7, +h.toFixed(2)],
      [-16.8, -13.3, -4.9, -1.1, 5.20],
      [13.3, 16.8, -4.9, -1.1, 5.20],
    ],
  },
};

// ============================================================================
// 18 Verified Korean Ski Resorts, Natural Recreation Forests & Hot Spring Parks
// (8 ski, 5 forest, 5 hotspring; outside Seoul 25-gu; >= 250 m clearance)
// ============================================================================

const RESORT_SITES = [
  {
    id: 'resort-ski-yongpyong',
    variant: 'ski',
    name: '평창 용평리조트 스키베이스',
    enName: 'Yongpyong Resort Ski Base',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.6442,
    lon: 128.6805,
    ry: 0.25,
    scale: 1.06,
  },
  {
    id: 'resort-ski-alpensia',
    variant: 'ski',
    name: '평창 알펜시아 리조트 스키베이스',
    enName: 'Alpensia Resort Ski Base',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.6562,
    lon: 128.6716,
    ry: -0.40,
    scale: 1.02,
  },
  {
    id: 'resort-ski-high1',
    variant: 'ski',
    name: '정선 하이원 리조트 밸리스키하우스',
    enName: 'High1 Resort Valley Ski House',
    gu: '강원 정선군',
    enGu: 'Jeongseon, Gangwon',
    lat: 37.2081,
    lon: 128.8261,
    ry: 0.60,
    scale: 1.05,
  },
  {
    id: 'resort-ski-phoenix',
    variant: 'ski',
    name: '평창 휘닉스 파크 스키베이스',
    enName: 'Phoenix Park Pyeongchang Ski Base',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.5846,
    lon: 128.3252,
    ry: 0.15,
    scale: 1.04,
  },
  {
    id: 'resort-ski-vivaldi',
    variant: 'ski',
    name: '홍천 비발디파크 스키월드',
    enName: 'Hongcheon Vivaldi Park Ski World',
    gu: '강원 홍천군',
    enGu: 'Hongcheon, Gangwon',
    lat: 37.6455,
    lon: 127.6815,
    ry: -0.25,
    scale: 1.05,
  },
  {
    id: 'resort-ski-wellihilli',
    variant: 'ski',
    name: '횡성 웰리힐리파크 스키베이스',
    enName: 'Hoengseong Welli Hilli Park Ski Base',
    gu: '강원 횡성군',
    enGu: 'Hoengseong, Gangwon',
    lat: 37.4864,
    lon: 128.2481,
    ry: -0.15,
    scale: 1.00,
  },
  {
    id: 'resort-ski-edenvalley',
    variant: 'ski',
    name: '양산 에덴밸리 리조트 스키베이스',
    enName: 'Yangsan Eden Valley Resort Ski Base',
    gu: '경남 양산시',
    enGu: 'Yangsan, Gyeongnam',
    lat: 35.4293,
    lon: 128.9839,
    ry: 0.30,
    scale: 0.98,
  },
  {
    id: 'forest-gapyeong-yumyeongsan',
    variant: 'forest',
    name: '가평 유명산 자연휴양림',
    enName: 'Gapyeong Yumyeongsan Natural Recreation Forest',
    gu: '경기 가평군',
    enGu: 'Gapyeong, Gyeonggi',
    lat: 37.5964,
    lon: 127.4868,
    ry: 0.50,
    scale: 1.00,
  },
  {
    id: 'forest-inje-bangtaesan',
    variant: 'forest',
    name: '인제 방태산 자연휴양림',
    enName: 'Inje Bangtaesan Natural Recreation Forest',
    gu: '강원 인제군',
    enGu: 'Inje, Gangwon',
    lat: 37.9123,
    lon: 128.4031,
    ry: -0.20,
    scale: 1.00,
  },
  {
    id: 'forest-namhae-pyeonbaek',
    variant: 'forest',
    name: '남해 편백자연휴양림',
    enName: 'Namhae Cypress Natural Recreation Forest',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.7495,
    lon: 127.9977,
    ry: 0.10,
    scale: 0.98,
  },
  {
    id: 'spa-asan-onyang',
    variant: 'hotspring',
    name: '아산 온양온천 족욕공원',
    enName: 'Asan Onyang Hot Spring Footbath Park',
    gu: '충남 아산시',
    enGu: 'Asan, Chungnam',
    lat: 36.7817,
    lon: 127.0018,
    ry: 0.00,
    scale: 1.04,
  },
  {
    id: 'spa-chungju-suanbo',
    variant: 'hotspring',
    name: '충주 수안보온천 족욕공원',
    enName: 'Chungju Suanbo Hot Spring Footbath Park',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 36.8466,
    lon: 127.9899,
    ry: 0.35,
    scale: 1.02,
  },
  {
    id: 'spa-uljin-deokgu',
    variant: 'hotspring',
    name: '울진 덕구온천 족욕원',
    enName: 'Uljin Deokgu Hot Spring Footbath Garden',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 37.0785,
    lon: 129.2775,
    ry: -0.30,
    scale: 1.00,
  },
  {
    id: 'spa-changnyeong-bugok',
    variant: 'hotspring',
    name: '창녕 부곡온천 족욕공원',
    enName: 'Changnyeong Bugok Hot Spring Footbath Park',
    gu: '경남 창녕군',
    enGu: 'Changnyeong, Gyeongnam',
    lat: 35.4383,
    lon: 128.5967,
    ry: 0.15,
    scale: 1.00,
  },
  {
    id: 'spa-yangyang-osaek',
    variant: 'hotspring',
    name: '양양 오색온천 한옥쉼터',
    enName: 'Yangyang Osaek Hot Spring Hanok Pavilion',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.0778,
    lon: 128.4475,
    ry: -0.45,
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
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(RESORT_SITES.map(s => s.id));
  const ownNames = new Set(RESORT_SITES.map(s => s.name));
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
  for (const s of RESORT_SITES) {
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

  // 4) Validate IDs, Korean/English names, gu consistency, and emit declarative catalog.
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
      category: 'resort-forest',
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
        near: 1400,
        pre: 280,
        ev: 560,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, arch.tcR, `${arch.treeClearPrefix} ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/resorts-forests.json');
  const catalogDoc = {
    catalog: 'reusable-kr-resorts-forests',
    batch: 'reusable-kr-resorts-forests',
    testFile: 'tests/reusable-kr-resorts-forests.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-resorts-forests] Generated 3 reusable Korean ski resort, forest & hot spring GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-resorts-forests] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/resorts-forests.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
