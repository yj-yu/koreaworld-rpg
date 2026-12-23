// Generator for 3 reusable Korean Mountain Cablecar Terminal, Marine Cablecar Tower Station,
// and Mountain/Coastal Sky Observatory GLB archetypes plus a declarative 18-site nationwide
// placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-cablecar-mountain.glb
//   - public/models/heroes/shared-kr-cablecar-marine.glb
//   - public/models/heroes/shared-kr-sky-observatory.glb
//   - contributions/assets/shared-kr-{cablecar-mountain,cablecar-marine,sky-observatory}.json
//   - scripts/regional-landmarks/reusable/cablecars-observatories.json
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
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_cablecars_observatories';
const DEM_BATCH_SIZE = 6;

// ============================================================================
// Shared Cablecar & Sky Observatory Palette and Lean Procedural Helpers
// ============================================================================

const PAL = Object.freeze({
  concreteWhite: '#e6e4de',
  concreteLight: '#d4d0c8',
  concreteMid: '#b5b0a6',
  concreteDark: '#858077',
  graniteLight: '#c4beb2',
  graniteMid: '#a39d92',
  graniteDark: '#78736a',
  cliffStone: '#625e57',
  basaltDark: '#4d4b48',
  pavingLight: '#bbb5a8',
  pavingMid: '#a09a8e',
  turfShade: '#3d582c',
  turfMid: '#54733a',
  steelDark: '#26303a',
  steelMid: '#465462',
  steelLight: '#7b8a99',
  steelSilver: '#b4c0cc',
  zincRoof: '#303942',
  zincRoofAlt: '#3f4a56',
  glassSky: '#5a8ea6',
  glassIce: '#7bb5cc',
  glassMid: '#3a667c',
  glassDeep: '#264657',
  marineNavy: '#1f4466',
  marineBlue: '#2c6896',
  cabinRed: '#c43b31',
  cabinBlue: '#266ca8',
  cabinAccent: '#e8e4dc',
  cedarLight: '#b37b47',
  cedarMid: '#915e32',
  cedarDark: '#6b4222',
  signTeal: '#1e4e5c',
  glowWarm: '#fde39c',
  glowGlass: '#f7dc92',
  glowSoft: '#faebbc',
  glowBeacon: '#ff8a5c',
  glowCyan: '#9ee8ff',
});

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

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
 * Lean mountain Korean red pine (sonamu, ~62 tris).
 */
function addLeanMountainPine(b, { x = 0, z = 0, y = 0, scale = 1, leanX = 0.4, leanZ = 0.2, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08 * s, y1: y + 2.2 * s, r0: 0.24 * s, r1: 0.17 * s, sides: 4, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [x + leanX * 0.45 * s, y + 2.0 * s, z + leanZ * 0.45 * s], [tx, y + 4.4 * s, tz], 0.14 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pads = [
    { dx: 0.0, dy: 4.9, dz: 0.0, rx: 2.15, ry: 0.70, rz: 2.00 },
    { dx: 1.32, dy: 4.0, dz: 0.56, rx: 1.55, ry: 0.54, rz: 1.48 },
    { dx: -1.24, dy: 4.1, dz: -0.52, rx: 1.48, ry: 0.52, rz: 1.42 },
  ];
  const a0 = rng() * Math.PI * 2;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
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
 * Lean modern promenade bollard lamp with warm glow lantern head (~16 tris).
 */
function addBollardLamp(b, { x = 0, z = 0, y = 0, height = 1.05 } = {}) {
  addPillar(b, x - 0.09, x + 0.09, y, y + height - 0.24, z - 0.09, z + 0.09, PAL.steelDark, BUCKET.MATTE);
  addPillar(b, x - 0.095, x + 0.095, y + height - 0.24, y + height - 0.05, z - 0.095, z + 0.095, PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.12, x + 0.12, y + height - 0.05, y + height, z - 0.12, z + 0.12, PAL.steelDark, BUCKET.MATTE);
}

/**
 * Lean scenic bench (cedar slats on steel legs).
 */
function addSummitBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.74;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, PAL.steelDark, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.24, 0.24, PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.30, -0.22, PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Scenic coin-operated observatory binocular stand (jeonmang mangwon-gyeong).
 */
function addViewingTelescope(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.18, 0.18, y, y + 0.10, -0.18, 0.18, PAL.steelDark, BUCKET.MATTE);
  addLocalBox(b, xf, -0.055, 0.055, y + 0.10, y + 1.32, -0.055, 0.055, PAL.steelMid, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -0.14, 0.14, y + 1.32, y + 1.54, -0.18, 0.28, '#c7b88a', BUCKET.MATTE);
}

/**
 * Interpretive summit or coastal panorama signboard with warm backlit map panel.
 */
function addSummitSignboard(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.30 * s, 1.30 * s, y, y + 0.16 * s, -0.42 * s, 0.42 * s, PAL.graniteMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 0.98 * s;
    addLocalBox(b, xf, px - 0.08 * s, px + 0.08 * s, y + 0.16 * s, y + 2.38 * s, -0.08 * s, 0.08 * s, PAL.steelDark, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -0.92 * s, 0.92 * s, y + 0.86 * s, y + 2.12 * s, -0.10 * s, 0.10 * s, PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.82 * s, y + 0.96 * s, 0.115 * s),
    xf(0.82 * s, y + 0.96 * s, 0.115 * s),
    xf(0.82 * s, y + 1.86 * s, 0.115 * s),
    xf(-0.82 * s, y + 1.86 * s, 0.115 * s),
    PAL.glowSoft
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.84 * s, y + 1.86 * s, 0.115 * s),
    xf(0.84 * s, y + 1.86 * s, 0.115 * s),
    xf(0.84 * s, y + 2.04 * s, 0.115 * s),
    xf(-0.84 * s, y + 2.04 * s, 0.115 * s),
    PAL.signTeal
  );
  addLocalBox(b, xf, -1.36 * s, 1.36 * s, y + 2.34 * s, y + 2.50 * s, -0.52 * s, 0.52 * s, PAL.zincRoof, BUCKET.MATTE);
}

/**
 * Suspended cablecar gondola silhouette hanging from an overhead carrier grip.
 */
function addGondolaCabin(b, { cx = 0, cz = 0, gripY = 9.0, bodyTopY = 5.4, bodyBotY = 2.6, ry = 0, accentHex = PAL.cabinRed } = {}) {
  const xf = makeLocalXf(cx, cz, ry);
  // Overhead grip carriage on rope.
  addLocalBox(b, xf, -0.45, 0.45, gripY - 0.18, gripY + 0.24, -0.24, 0.24, PAL.steelDark, BUCKET.MATTE);
  // Bent steel hanger arm connecting grip to cabin roof.
  addStrut(b, xf(0, gripY - 0.12, 0), xf(0, bodyTopY + 1.35, -0.78), 0.08, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, xf(0, bodyTopY + 1.35, -0.78), xf(0, bodyTopY + 0.12, 0), 0.08, PAL.steelLight, BUCKET.MATTE);
  // Roof dome cap and lower bumper chassis.
  addLocalBox(b, xf, -1.05, 1.05, bodyTopY - 0.22, bodyTopY + 0.12, -0.82, 0.82, PAL.cabinAccent, BUCKET.MATTE);
  addLocalBox(b, xf, -1.16, 1.16, bodyBotY, bodyBotY + 0.86, -0.90, 0.90, accentHex, BUCKET.MATTE, { bottom: true });
  // Cabin corner mullions + warm glowing panoramic window bands on all 4 sides.
  const winBot = bodyBotY + 0.86;
  const winTop = bodyTopY - 0.22;
  addLocalBox(b, xf, -1.14, 1.14, winBot, winTop, -0.88, 0.88, PAL.glowGlass, BUCKET.GLOW, { top: false });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addLocalBox(
        b, xf,
        sx * 1.12 - 0.07, sx * 1.12 + 0.07,
        winBot, winTop,
        sz * 0.86 - 0.07, sz * 0.86 + 0.07,
        PAL.steelDark, BUCKET.MATTE, { top: false }
      );
    }
  }
}

/**
 * Simple deck guardrail section (top rail + mid bar + posts) along axis-aligned line.
 */
function addDeckRailing(b, p0, p1, yBase, height = 1.08, posts = 4, railHex = PAL.steelLight, postHex = PAL.steelDark) {
  addStrut(b, [p0[0], yBase + height, p0[1]], [p1[0], yBase + height, p1[1]], 0.045, railHex, BUCKET.MATTE);
  addStrut(b, [p0[0], yBase + height * 0.52, p0[1]], [p1[0], yBase + height * 0.52, p1[1]], 0.03, postHex, BUCKET.MATTE);
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const px = p0[0] + (p1[0] - p0[0]) * t;
    const pz = p0[1] + (p1[1] - p0[1]) * t;
    addPillar(b, px - 0.04, px + 0.04, yBase, yBase + height, pz - 0.04, pz + 0.04, postHex, BUCKET.MATTE);
  }
}

// ============================================================================
// Archetype 1: Mountain Cablecar Summit Terminal & Observation Deck
// (~34 m x 26 m footprint, ~15.5 m height, deep mountain retaining skirt minY = -7.0 m, 2 draw calls)
// ============================================================================
function buildMountainCablecar() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.14 },
    emissive: [0.92, 0.74, 0.38],
    seed: 8101,
  });

  // 1) Extra-deep granite retaining skirt down to -7.0 m (~34.1 m x 26.1 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -16.35, x1: 16.35, z0: -12.35, z1: 12.35,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: PAL.pavingLight,
    sideHex: PAL.cliffStone,
    copingHex: PAL.graniteLight,
    batter: 0.65,
    courses: 3,
    topSurface: true,
  });

  // Rocky hillside turf shoulders and crisp summit arrival plaza stone strips.
  addBox(b, -16.1, -13.2, 0.0, 0.16, -12.0, 12.0, PAL.turfMid, BUCKET.MATTE);
  addBox(b, -13.2, 16.1, 0.0, 0.14, 9.6, 12.0, PAL.turfShade, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-12.6, 0.03, 9.4], [15.4, 0.03, 9.4], [15.4, 0.03, 2.8], [-12.6, 0.03, 2.8], PAL.graniteLight);
  // Decorative granite step promenade inlay bands.
  for (let i = 0; i < 3; i++) {
    const px = -10.2 + i * 7.6;
    b.pushQuad(BUCKET.MATTE, [px, 0.045, 7.2], [px + 5.0, 0.045, 7.2], [px + 5.0, 0.045, 6.2], [px, 0.045, 6.2], PAL.graniteMid);
  }

  // 2) Raised granite station podium and mountain cablecar terminal building (x: -12.8..+2.0, z: -8.6..+2.4).
  const podY = 0.72;
  addBox(b, -12.9, 2.1, 0.0, podY, -8.8, 2.5, PAL.graniteMid, BUCKET.MATTE);
  // Approach granite stairs on south (+Z) entry side.
  for (let st = 0; st < 3; st++) {
    const sy = podY * (1 - st / 3);
    const sz0 = 2.5 + st * 0.56;
    addBox(b, -8.6, 0.4, 0.0, sy, sz0, sz0 + 0.58, st % 2 === 0 ? PAL.graniteLight : PAL.graniteMid, BUCKET.MATTE);
  }

  // Lower stone-clad mechanical base and upper architectural concrete/slate station block.
  addBox(b, -12.6, 1.8, podY, 3.6, -5.0, 2.1, PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -12.6, -9.2, 3.6, 9.4, -8.2, 2.1, PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -1.2, 1.8, 3.6, 9.2, -8.2, 2.1, PAL.concreteLight, BUCKET.MATTE);
  // Rear upper machine house block behind the open boarding bay.
  addBox(b, -9.2, -1.2, 3.6, 9.0, -2.6, 2.1, PAL.concreteWhite, BUCKET.MATTE);

  // Recessed dark timber/slate fascia band and warm glowing concourse windows on south (+Z) & east (+X).
  addBox(b, -8.4, 0.2, 1.4, 3.3, 2.10, 2.22, PAL.glowGlass, BUCKET.GLOW, { top: false });
  addBox(b, -8.8, 0.6, 4.4, 7.6, 2.10, 2.24, PAL.glowGlass, BUCKET.GLOW, { top: false });
  // Vertical window mullions on south facade.
  for (const mx of [-6.4, -4.0, -1.6]) {
    addPillar(b, mx - 0.09, mx + 0.09, 4.3, 7.7, 2.16, 2.30, PAL.steelDark, BUCKET.MATTE);
  }
  // East panoramic boarding lounge window facing the timber observation deck.
  addBox(b, 1.78, 1.92, 4.2, 7.6, -6.4, 0.4, PAL.glowGlass, BUCKET.GLOW, { top: false });
  for (const mz of [-4.4, -2.2]) {
    addPillar(b, 1.80, 1.98, 4.1, 7.7, mz - 0.09, mz + 0.09, PAL.steelDark, BUCKET.MATTE);
  }
  // Entry canopy portico projecting over south entrance stairs.
  addBox(b, -9.0, 0.8, 3.55, 3.92, 2.1, 4.4, PAL.zincRoof, BUCKET.MATTE);
  addBox(b, -8.6, 0.4, 3.48, 3.56, 2.3, 4.2, PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });
  for (const px of [-8.4, 0.2]) {
    addPillar(b, px - 0.14, px + 0.14, 0.0, 3.58, 3.95, 4.23, PAL.steelDark, BUCKET.MATTE);
  }

  // Open steel-and-glass boarding bay flanks facing valley cable exit (-Z, x: -9.2..-1.2, z: -8.6..-2.6).
  addBox(b, -9.2, -1.2, podY, 1.55, -8.6, -2.6, PAL.pavingMid, BUCKET.MATTE);
  addBox(b, -9.1, -8.7, 1.55, 8.8, -8.4, -2.6, PAL.glassSky, BUCKET.MATTE);
  addBox(b, -1.7, -1.3, 1.55, 8.8, -8.4, -2.6, PAL.glassSky, BUCKET.MATTE);
  // Warm interior boarding bay backdrop glow wall.
  b.pushQuad(BUCKET.GLOW, [-8.6, 2.2, -2.66], [-1.8, 2.2, -2.66], [-1.8, 7.8, -2.66], [-8.6, 7.8, -2.66], PAL.glowWarm);

  // Angled dynamic mountain terminal roof sweeping up from rear (+Z, y=9.4 m) to valley lip (-Z, y=11.6 m).
  const rx0 = -13.4;
  const rx1 = 2.6;
  const rzBack = 3.2;
  const rzFront = -9.6;
  const ryBack = 9.35;
  const ryFront = 11.65;
  const rThick = 0.58;
  // Top sloped zinc roof plane & soffit underside.
  b.pushQuad(BUCKET.MATTE, [rx0, ryBack + rThick, rzBack], [rx1, ryBack + rThick, rzBack], [rx1, ryFront + rThick, rzFront], [rx0, ryFront + rThick, rzFront], PAL.zincRoof);
  b.pushQuad(BUCKET.MATTE, [rx0, ryFront, rzFront], [rx1, ryFront, rzFront], [rx1, ryBack, rzBack], [rx0, ryBack, rzBack], PAL.cedarMid);
  // Roof fascia edges (front, back, west, east).
  b.pushQuad(BUCKET.MATTE, [rx0, ryFront, rzFront], [rx1, ryFront, rzFront], [rx1, ryFront + rThick, rzFront], [rx0, ryFront + rThick, rzFront], PAL.steelLight);
  b.pushQuad(BUCKET.MATTE, [rx1, ryBack, rzBack], [rx0, ryBack, rzBack], [rx0, ryBack + rThick, rzBack], [rx1, ryBack + rThick, rzBack], PAL.steelDark);
  b.pushQuad(BUCKET.MATTE, [rx0, ryBack, rzBack], [rx0, ryFront, rzFront], [rx0, ryFront + rThick, rzFront], [rx0, ryBack + rThick, rzBack], PAL.zincRoofAlt);
  b.pushQuad(BUCKET.MATTE, [rx1, ryFront, rzFront], [rx1, ryBack, rzBack], [rx1, ryBack + rThick, rzBack], [rx1, ryFront + rThick, rzFront], PAL.zincRoofAlt);

  // 3) Haul-rope bullwheel portal truss & cable guide stubs peaking at 15.5 m (-Z launch side).
  const pLeft = -9.6;
  const pRight = -0.8;
  const pZ = -10.8;
  const pTopY = 14.95;
  // Heavy granite pier bases for portal legs.
  for (const lx of [pLeft, pRight]) {
    addTaperedBox(b, lx - 0.85, lx + 0.85, pZ - 0.85, pZ + 0.85, lx - 0.62, lx + 0.62, pZ - 0.62, pZ + 0.62, 0.0, 2.2, PAL.concreteMid);
  }
  // Twin inclined steel A-frame portal truss legs + rear brace back to roof.
  addStrut(b, [pLeft - 0.25, 2.1, pZ + 0.25], [pLeft + 0.85, pTopY, pZ + 0.1], 0.24, PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [pLeft + 0.25, 2.1, pZ - 0.25], [pLeft + 0.85, pTopY, pZ + 0.1], 0.20, PAL.steelMid, BUCKET.MATTE);
  addStrut(b, [pRight + 0.25, 2.1, pZ + 0.25], [pRight - 0.85, pTopY, pZ + 0.1], 0.24, PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [pRight - 0.25, 2.1, pZ - 0.25], [pRight - 0.85, pTopY, pZ + 0.1], 0.20, PAL.steelMid, BUCKET.MATTE);
  // Diagonal backstay struts anchoring portal head into terminal structure.
  addStrut(b, [pLeft + 0.85, pTopY - 0.6, pZ + 0.1], [pLeft + 0.6, 11.4, -7.4], 0.18, PAL.steelMid, BUCKET.MATTE);
  addStrut(b, [pRight - 0.85, pTopY - 0.6, pZ + 0.1], [pRight - 0.6, 11.4, -7.4], 0.18, PAL.steelMid, BUCKET.MATTE);
  // Portal truss crossbeams & X-bracing.
  addBox(b, pLeft + 0.4, pRight - 0.4, pTopY - 0.55, pTopY + 0.15, pZ - 0.35, pZ + 0.55, PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [pLeft + 0.5, 11.8, pZ + 0.1], [pRight - 0.5, 11.8, pZ + 0.1], 0.16, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [pLeft + 0.55, 11.8, pZ + 0.1], [pRight - 0.85, pTopY - 0.3, pZ + 0.1], 0.12, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [pRight - 0.55, 11.8, pZ + 0.1], [pLeft + 0.85, pTopY - 0.3, pZ + 0.1], 0.12, PAL.steelLight, BUCKET.MATTE);

  // Horizontal haul-rope bullwheel drum inside upper bay & twin cable guide stubs projecting to -Z.
  addPolyFrustum(b, { cx: -5.2, cz: -7.4, y0: 9.8, y1: 10.45, r0: 2.35, r1: 2.35, sides: 8, hex: PAL.cabinRed });
  addPolyFrustum(b, { cx: -5.2, cz: -7.4, y0: 10.45, y1: 11.15, r0: 0.65, r1: 0.55, sides: 6, hex: PAL.steelDark });
  for (const gx of [-7.4, -3.0]) {
    // Sheave saddle bracket & outward haul/track cable stubs sloping downward into valley.
    addBox(b, gx - 0.28, gx + 0.28, 11.2, 12.1, pZ - 0.65, pZ + 0.75, PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [gx, 10.2, -7.4], [gx, 11.35, pZ - 0.3], 0.065, PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [gx, 11.35, pZ - 0.3], [gx, 9.85, -13.1], 0.065, PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [gx, 11.75, pZ - 0.3], [gx, 10.25, -13.1], 0.055, PAL.steelSilver, BUCKET.MATTE);
  }
  // Summit aviation beacon mast on top center of portal truss reaching 15.5 m.
  addPillar(b, -5.30, -5.10, pTopY + 0.15, 15.22, pZ - 0.02, pZ + 0.18, PAL.steelSilver, BUCKET.MATTE);
  addBox(b, -5.36, -5.04, 15.22, 15.50, pZ - 0.08, pZ + 0.24, PAL.glowBeacon, BUCKET.GLOW);

  // 4) Suspended mountain gondola silhouette hanging cleanly in the open boarding bay.
  addGondolaCabin(b, {
    cx: -7.4, cz: -9.0, gripY: 10.8, bodyTopY: 6.4, bodyBotY: 3.5, ry: 0.0, accentHex: PAL.cabinRed,
  });

  // 5) Cantilevered cedar timber summit observation deck (+X east side, x: +2.2..+15.6, z: -9.8..+5.8).
  const deckY = 0.72;
  addBox(b, 2.2, 15.6, deckY - 0.28, deckY, -9.8, 5.8, PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addBox(b, 2.2, 15.72, deckY - 0.38, deckY - 0.18, -9.92, 5.92, PAL.steelDark, BUCKET.MATTE, { top: false });
  // Diagonal steel V-struts supporting the cantilevered deck rim from the retaining skirt.
  for (const sz of [-8.4, -4.4, -0.4, 3.6]) {
    addStrut(b, [12.4, -1.6, sz], [15.1, deckY - 0.25, sz], 0.14, PAL.steelMid, BUCKET.MATTE);
  }
  // Deck plank accent strips and warm perimeter LED deck trim.
  for (const dz of [-7.4, -4.2, -1.0, 2.2]) {
    b.pushQuad(BUCKET.MATTE, [2.6, deckY + 0.015, dz + 0.25], [15.2, deckY + 0.015, dz + 0.25], [15.2, deckY + 0.015, dz], [2.6, deckY + 0.015, dz], PAL.cedarMid);
  }
  addBox(b, 2.6, 15.5, deckY - 0.24, deckY - 0.12, -9.95, -9.86, PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, 15.55, 15.66, deckY - 0.24, deckY - 0.12, -9.8, 5.6, PAL.glowWarm, BUCKET.GLOW, { top: false });
  // Timber access stairs from arrival plaza (+Z) up onto the cantilevered deck.
  for (let st = 0; st < 3; st++) {
    const sy = deckY * (1 - st / 3);
    const sz0 = 5.8 + st * 0.52;
    addBox(b, 4.6, 9.8, 0.0, sy, sz0, sz0 + 0.54, PAL.cedarMid, BUCKET.MATTE);
  }
  // Deck perimeter railings on valley (-Z), east (+X), and partial south edges.
  addDeckRailing(b, [2.3, -9.65], [15.45, -9.65], deckY, 1.08, 4);
  addDeckRailing(b, [15.45, -9.65], [15.45, 5.65], deckY, 1.08, 5);
  addDeckRailing(b, [10.0, 5.65], [15.45, 5.65], deckY, 1.08, 2);

  // Summit deck props: viewing telescopes, cedar benches, interpretive ridge signboard, bollards, and mountain pines.
  addViewingTelescope(b, { x: 14.3, z: -6.8, y: deckY, ry: -2.4 });
  addViewingTelescope(b, { x: 14.3, z: -1.4, y: deckY, ry: -1.6 });
  addSummitBench(b, { x: 7.4, z: -4.2, y: deckY, ry: 0.0, length: 2.3 });
  addSummitBench(b, { x: 7.4, z: 1.6, y: deckY, ry: Math.PI, length: 2.3 });
  addSummitSignboard(b, { x: 12.2, z: 8.2, y: 0.0, ry: -0.35, scale: 0.96 });
  for (const [bx, bz, by] of [
    [3.8, 7.6, 0.0],
    [10.2, 7.6, 0.0],
    [-9.4, 7.2, 0.0],
    [-2.0, 7.2, 0.0],
    [14.6, -8.8, deckY],
    [14.6, 4.8, deckY],
  ]) {
    addBollardLamp(b, { x: bx, z: bz, y: by, height: 1.02 });
  }
  addLeanMountainPine(b, { x: -14.5, z: -8.6, y: 0.16, scale: 0.96, leanX: -0.35, leanZ: 0.25, seed: 8111 });
  addLeanMountainPine(b, { x: -14.6, z: 7.6, y: 0.16, scale: 1.02, leanX: 0.30, leanZ: -0.25, seed: 8112 });
  addLeanMountainPine(b, { x: 14.2, z: 10.4, y: 0.14, scale: 0.88, leanX: -0.28, leanZ: -0.20, seed: 8113 });

  return b;
}

// ============================================================================
// Archetype 2: Coastal Marine Cablecar Station & 21 m Tapered Cable Pylon
// (~36 m x 26 m footprint, ~21.0 m height, deep coastal seawall skirt minY = -6.5 m, 2 draw calls)
// ============================================================================
function buildMarineCablecar() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.18 },
    emissive: [0.86, 0.78, 0.44],
    seed: 8201,
  });

  // 1) Deep coastal seawall & basalt/granite retaining skirt down to -6.5 m (~35.9 m x 25.9 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -17.3, x1: 17.3, z0: -12.3, z1: 12.3,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: PAL.pavingLight,
    sideHex: PAL.basaltDark,
    copingHex: PAL.graniteLight,
    batter: 0.65,
    courses: 3,
    topSurface: true,
  });

  // Crisp coastal granite plaza & nautical wave-blue inlay stripes on landward (+Z) forecourt.
  b.pushQuad(BUCKET.MATTE, [-16.2, 0.03, 11.4], [16.2, 0.03, 11.4], [16.2, 0.03, 4.2], [-16.2, 0.03, 4.2], PAL.graniteLight);
  for (let i = 0; i < 3; i++) {
    const px = -12.4 + i * 8.4;
    b.pushQuad(BUCKET.MATTE, [px, 0.045, 9.2], [px + 5.6, 0.045, 9.2], [px + 5.6, 0.045, 8.2], [px, 0.045, 8.2], PAL.marineBlue);
  }
  // Seaside promenade timber boardwalk shoulder along -Z cliff/waterfront edge.
  addBox(b, -16.2, 16.2, 0.0, 0.22, -11.9, -8.8, PAL.cedarLight, BUCKET.MATTE);
  addDeckRailing(b, [-16.0, -11.75], [16.0, -11.75], 0.22, 1.06, 6, PAL.steelSilver, PAL.marineNavy);

  // 2) Coastal Marine Cablecar Station Building & Cantilevered Sky-Lounge Concourse (x: -14.8..+2.8, z: -8.2..+4.0).
  const podY = 0.56;
  addBox(b, -14.8, 2.8, 0.0, podY, -8.2, 4.0, PAL.graniteMid, BUCKET.MATTE);
  // Ground-floor ticket hall & marine entry lobby.
  addBox(b, -13.6, 1.8, podY, 4.4, -6.8, 2.8, PAL.concreteWhite, BUCKET.MATTE);
  // Glowing glass lobby windows along south (+Z) entry and east (+X) promenade.
  addBox(b, -11.8, -0.4, 1.1, 3.9, 2.76, 2.90, PAL.glowGlass, BUCKET.GLOW, { top: false });
  addBox(b, 1.76, 1.90, 1.1, 3.9, -5.2, 1.2, PAL.glowGlass, BUCKET.GLOW, { top: false });
  // Sweeping entry marquee canopy on +Z arrival facade.
  addBox(b, -12.6, 0.6, 4.05, 4.42, 2.8, 5.2, PAL.marineNavy, BUCKET.MATTE);
  addBox(b, -12.2, 0.2, 3.96, 4.05, 3.0, 5.0, PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // Second-level cantilevered sky-lounge glass concourse projecting boldly over lobby & seaside (-Z/+X).
  addBox(b, -15.2, 3.4, 4.4, 5.0, -8.8, 3.6, PAL.concreteWhite, BUCKET.MATTE, { bottom: true });
  // Angled support columns under cantilevered sky-lounge corners.
  for (const [cx, cz] of [[-14.4, -7.8], [-14.4, 2.8], [2.6, -7.8], [2.6, 2.8]]) {
    addPillar(b, cx - 0.22, cx + 0.22, podY, 4.42, cz - 0.22, cz + 0.22, PAL.steelLight, BUCKET.MATTE);
  }
  // Panoramic glazed sky-lounge boarding hall (y: 5.0..9.2 m) with glowing coastal glass & nautical blue vertical fins.
  addBox(b, -14.6, 2.8, 5.0, 9.2, -8.2, 3.0, PAL.glowGlass, BUCKET.GLOW, { top: false });
  // Solid concrete corner cores & vertical architectural sun-louver mullions.
  addBox(b, -15.0, -12.4, 5.0, 9.6, -8.4, -4.6, PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -15.0, -12.4, 5.0, 9.6, 0.4, 3.4, PAL.concreteLight, BUCKET.MATTE);
  for (const mx of [-10.2, -6.8, -3.4, 0.0]) {
    addPillar(b, mx - 0.11, mx + 0.11, 4.9, 9.4, 2.94, 3.14, PAL.marineNavy, BUCKET.MATTE);
    addPillar(b, mx - 0.11, mx + 0.11, 4.9, 9.4, -8.34, -8.14, PAL.marineNavy, BUCKET.MATTE);
  }
  // Upper wave fascia cornice & rooftop viewing deck slab (y = 9.2..9.85 m).
  addBox(b, -15.4, 3.6, 9.2, 9.85, -8.9, 3.7, PAL.concreteWhite, BUCKET.MATTE, { bottom: true });
  addBox(b, -15.5, 3.7, 9.48, 9.76, -8.98, 3.78, PAL.marineBlue, BUCKET.MATTE, { top: false });
  // Rooftop timber viewing deck surface, nautical railings, and rooftop stair/elevator glass penthouse (to 12.6 m).
  addBox(b, -14.6, 2.8, 9.85, 10.02, -8.0, 2.8, PAL.cedarLight, BUCKET.MATTE);
  addDeckRailing(b, [-14.8, -8.2], [3.0, -8.2], 9.85, 1.08, 4, PAL.steelSilver, PAL.marineNavy);
  addDeckRailing(b, [3.0, -8.2], [3.0, 3.0], 9.85, 1.08, 3, PAL.steelSilver, PAL.marineNavy);
  addDeckRailing(b, [-14.8, 3.0], [3.0, 3.0], 9.85, 1.08, 4, PAL.steelSilver, PAL.marineNavy);
  // Rooftop stair core & glazed observation vestibule.
  addBox(b, -12.6, -7.8, 9.85, 12.45, -3.4, 0.8, PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -12.2, -8.2, 10.35, 12.15, 0.74, 0.90, PAL.glowSoft, BUCKET.GLOW, { top: false });
  addBox(b, -13.1, -7.3, 12.45, 12.82, -3.9, 1.3, PAL.marineNavy, BUCKET.MATTE);
  // Rooftop telescopes looking out toward sea (-Z).
  addViewingTelescope(b, { x: -3.2, z: -7.1, y: 10.02, ry: Math.PI });
  addViewingTelescope(b, { x: 1.4, z: -7.1, y: 10.02, ry: Math.PI });

  // 3) Signature 21.0 m Tapered Steel/Concrete Marine Cable Pylon (cx = +9.8, cz = -4.0).
  const px = 9.8;
  const pz = -4.0;
  // Massive beveled concrete coastal pier pedestal footing (y: 0..3.6 m).
  addTaperedBox(b, px - 3.4, px + 3.4, pz - 3.0, pz + 3.0, px - 2.6, px + 2.6, pz - 2.2, pz + 2.2, 0.0, 3.6, PAL.concreteMid);
  addBox(b, px - 2.8, px + 2.8, 3.3, 3.7, pz - 2.4, pz + 2.4, PAL.marineNavy, BUCKET.MATTE);

  // Twin inclined tapered steel-and-concrete A-frame pylon legs converging from y=3.6 m to y=20.2 m.
  const legSpreadBot = 2.05;
  const legSpreadTop = 0.62;
  addStrut(b, [px - legSpreadBot, 3.5, pz - 0.85], [px - legSpreadTop, 20.1, pz - 0.25], 0.42, PAL.concreteWhite, BUCKET.MATTE);
  addStrut(b, [px - legSpreadBot, 3.5, pz + 0.85], [px - legSpreadTop, 20.1, pz + 0.25], 0.42, PAL.concreteLight, BUCKET.MATTE);
  addStrut(b, [px + legSpreadBot, 3.5, pz - 0.85], [px + legSpreadTop, 20.1, pz - 0.25], 0.42, PAL.concreteWhite, BUCKET.MATTE);
  addStrut(b, [px + legSpreadBot, 3.5, pz + 0.85], [px + legSpreadTop, 20.1, pz + 0.25], 0.42, PAL.concreteLight, BUCKET.MATTE);
  // Horizontal collar beams & X-bracing between the tapered marine pylon legs.
  for (const [hy, halfW] of [[8.2, 1.65], [13.0, 1.25], [17.4, 0.88]]) {
    addBox(b, px - halfW, px + halfW, hy - 0.24, hy + 0.24, pz - 0.62, pz + 0.62, PAL.marineNavy, BUCKET.MATTE);
  }
  addStrut(b, [px - 1.55, 8.2, pz], [px + 1.15, 13.0, pz], 0.14, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [px + 1.55, 8.2, pz], [px - 1.15, 13.0, pz], 0.14, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [px - 1.15, 13.0, pz], [px + 0.80, 17.4, pz], 0.13, PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [px + 1.15, 13.0, pz], [px - 0.80, 17.4, pz], 0.13, PAL.steelLight, BUCKET.MATTE);

  // Dual horizontal marine cable saddle crossarm (y: 16.6..17.6 m) + sheave blocks + cable stubs.
  addBox(b, px - 5.2, px + 5.2, 16.95, 17.55, pz - 0.42, pz + 0.42, PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [px - 1.1, 14.8, pz], [px - 4.4, 17.0, pz], 0.15, PAL.steelMid, BUCKET.MATTE);
  addStrut(b, [px + 1.1, 14.8, pz], [px + 4.4, 17.0, pz], 0.15, PAL.steelMid, BUCKET.MATTE);
  for (const sx of [px - 4.4, px + 4.4]) {
    addBox(b, sx - 0.34, sx + 0.34, 16.55, 17.75, pz - 0.95, pz + 0.95, PAL.steelLight, BUCKET.MATTE);
    // Cable guide lines running from station side (+Z) over saddle toward sea (-Z).
    addStrut(b, [sx, 14.2, pz + 6.4], [sx, 16.75, pz + 0.8], 0.065, PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [sx, 16.75, pz - 0.8], [sx, 14.6, -12.6], 0.065, PAL.steelDark, BUCKET.MATTE);
  }

  // Night-glow crown rings around upper pylon head & beacon finial peaking at 21.0 m!
  addPolyFrustum(b, { cx: px, cz: pz, y0: 18.4, y1: 18.85, r0: 1.48, r1: 1.42, sides: 8, hex: PAL.glowCyan, bucket: BUCKET.GLOW });
  addPolyFrustum(b, { cx: px, cz: pz, y0: 19.35, y1: 19.72, r0: 1.24, r1: 1.18, sides: 8, hex: PAL.glowWarm, bucket: BUCKET.GLOW });
  addPolyFrustum(b, { cx: px, cz: pz, y0: 19.72, y1: 20.52, r0: 0.98, r1: 0.38, sides: 8, hex: PAL.marineNavy });
  addPolyFrustum(b, { cx: px, cz: pz, y0: 20.52, y1: 21.00, r0: 0.24, r1: 0.16, sides: 6, hex: PAL.glowBeacon, bucket: BUCKET.GLOW });

  // 4) Suspended marine gondola cabin hanging cleanly beneath the outer seaside saddle arm.
  addGondolaCabin(b, {
    cx: px + 4.4, cz: pz - 3.6, gripY: 16.05, bodyTopY: 11.4, bodyBotY: 8.5, ry: 0.0, accentHex: PAL.cabinBlue,
  });

  // 5) Coastal plaza amenities: info signboard, benches, bollard lamps, and wind-sculpted coastal pines.
  addSummitSignboard(b, { x: 8.6, z: 7.2, y: 0.0, ry: -0.25, scale: 1.0 });
  addSummitBench(b, { x: -10.4, z: 7.4, y: 0.0, ry: 0.0, length: 2.3 });
  addSummitBench(b, { x: -3.2, z: 7.4, y: 0.0, ry: 0.0, length: 2.3 });
  addSummitBench(b, { x: 13.8, z: 6.4, y: 0.0, ry: -0.5, length: 2.1 });
  for (const [bx, bz] of [
    [-14.2, 10.4], [-7.0, 10.4], [0.4, 10.4], [7.2, 10.4], [14.6, 10.4],
    [-14.6, -10.2], [14.8, -10.2],
  ]) {
    addBollardLamp(b, { x: bx, z: bz, y: 0.0, height: 1.05 });
  }
  addLeanMountainPine(b, { x: -15.4, z: 9.2, y: 0.0, scale: 0.92, leanX: 0.42, leanZ: -0.22, seed: 8211 });
  addLeanMountainPine(b, { x: 15.2, z: 9.2, y: 0.0, scale: 0.88, leanX: -0.38, leanZ: -0.24, seed: 8212 });

  return b;
}

// ============================================================================
// Archetype 3: Mountain / Coastal Sky Observatory & Cantilevered Skywalk Spur
// (~28 m x 28 m footprint, ~22.0 m height, deep mountain retaining skirt minY = -7.0 m, 2 draw calls)
// ============================================================================
function buildSkyObservatory() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.20 },
    emissive: [0.88, 0.78, 0.46],
    seed: 8301,
  });

  // 1) Extra-deep granite summit retaining skirt down to -7.0 m (~27.9 m x 27.9 m outer base).
  addTerrainPlinthSkirt(b, {
    x0: -13.3, x1: 13.3, z0: -13.3, z1: 13.3,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: PAL.pavingLight,
    sideHex: PAL.cliffStone,
    copingHex: PAL.graniteLight,
    batter: 0.65,
    courses: 3,
    topSurface: true,
  });

  // Stepped circular granite summit plaza & hillside turf corners.
  addPolyFrustum(b, { cx: 0, cz: -1.0, y0: 0.0, y1: 0.32, r0: 11.4, r1: 11.1, sides: 12, hex: PAL.graniteLight });
  addPolyFrustum(b, { cx: 0, cz: -1.0, y0: 0.32, y1: 0.54, r0: 7.4, r1: 7.2, sides: 12, hex: PAL.pavingMid });
  // Compass-rose stone inlays pointing N/S/E/W across the summit plaza.
  b.pushQuad(BUCKET.MATTE, [-1.1, 0.34, 10.2], [1.1, 0.34, 10.2], [1.1, 0.34, -12.0], [-1.1, 0.34, -12.0], PAL.graniteMid);
  b.pushQuad(BUCKET.MATTE, [-11.0, 0.34, 0.1], [11.0, 0.34, 0.1], [11.0, 0.34, -2.1], [-11.0, 0.34, -2.1], PAL.graniteMid);
  // Corner mountain turf shoulders.
  addBox(b, -13.0, -8.8, 0.0, 0.16, -13.0, -8.6, PAL.turfMid, BUCKET.MATTE);
  addBox(b, 8.8, 13.0, 0.0, 0.16, -13.0, -8.6, PAL.turfMid, BUCKET.MATTE);
  addBox(b, 8.6, 13.0, 0.0, 0.16, 8.6, 13.0, PAL.turfShade, BUCKET.MATTE);

  // 2) Central Elevator & Stair Observatory Core Tower (cx = 0, cz = -1.2, y = 0.5..17.6 m).
  const tCx = 0.0;
  const tCz = -1.2;
  // Tapered heavy granite/concrete base drum.
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 0.5, y1: 3.4, r0: 4.35, r1: 3.65, sides: 8, hex: PAL.graniteDark });
  // Main octagonal tower shaft with 4 vertical architectural steel ribs and glowing glass elevator bands.
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 3.4, y1: 13.8, r0: 3.25, r1: 3.05, sides: 8, hex: PAL.concreteWhite });
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const fx = tCx + Math.cos(ang) * 3.12;
    const fz = tCz + Math.sin(ang) * 3.12;
    const xf = makeLocalXf(fx, fz, -ang + Math.PI / 2);
    addLocalBox(b, xf, -0.78, 0.78, 3.6, 13.4, -0.14, 0.16, PAL.glowGlass, BUCKET.GLOW, { top: false });
    addLocalBox(b, xf, -0.98, -0.80, 0.5, 13.8, -0.22, 0.24, PAL.steelDark, BUCKET.MATTE);
    addLocalBox(b, xf, 0.80, 0.98, 0.5, 13.8, -0.22, 0.24, PAL.steelDark, BUCKET.MATTE);
  }
  // Upper panoramic glazed observatory drum (y: 13.8..17.4 m) & overhanging circular roof cap.
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 13.6, y1: 14.15, r0: 4.65, r1: 4.85, sides: 10, hex: PAL.concreteLight });
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 14.15, y1: 16.95, r0: 4.45, r1: 4.55, sides: 10, hex: PAL.glowGlass, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 16.95, y1: 17.65, r0: 5.25, r1: 4.70, sides: 10, hex: PAL.zincRoof });
  // Glowing summit ring rim around observatory drum cap.
  addPolyFrustum(b, { cx: tCx, cz: tCz, y0: 16.78, y1: 17.04, r0: 5.28, r1: 5.28, sides: 10, hex: PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });

  // 3) Sculpted Ring & Rising Spiral Viewing Deck wrapping around the central core (y: 8.6..12.8 m).
  const ringSegs = 10;
  const rInner = 4.2;
  const rOuter = 7.6;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = (i / ringSegs) * Math.PI * 2;
    const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
    // Gentle spiral ascent around the ring from 9.2 m up to 11.8 m, stepping cleanly into skywalk level.
    const t0 = i / ringSegs;
    const t1 = (i + 1) / ringSegs;
    const y0 = 9.2 + Math.sin(t0 * Math.PI) * 2.4;
    const y1 = 9.2 + Math.sin(t1 * Math.PI) * 2.4;
    const thick = 0.42;
    const railH = 1.06;

    const in0 = [tCx + Math.cos(a0) * rInner, y0, tCz + Math.sin(a0) * rInner];
    const out0 = [tCx + Math.cos(a0) * rOuter, y0, tCz + Math.sin(a0) * rOuter];
    const out1 = [tCx + Math.cos(a1) * rOuter, y1, tCz + Math.sin(a1) * rOuter];
    const in1 = [tCx + Math.cos(a1) * rInner, y1, tCz + Math.sin(a1) * rInner];

    const out0Bot = [out0[0], y0 - thick, out0[2]];
    const out1Bot = [out1[0], y1 - thick, out1[2]];
    const in0Bot = [in0[0], y0 - thick, in0[2]];
    const in1Bot = [in1[0], y1 - thick, in1[2]];

    // Deck walking surface (warm cedar timber) + underside soffit + outer steel edge fascia.
    b.pushQuad(BUCKET.MATTE, in0, in1, out1, out0, i % 2 === 0 ? PAL.cedarLight : PAL.cedarMid);
    b.pushQuad(BUCKET.MATTE, in0Bot, out0Bot, out1Bot, in1Bot, PAL.concreteLight);
    b.pushQuad(BUCKET.MATTE, out1Bot, out0Bot, out0, out1, PAL.steelDark);
    // Warm underside LED ring accent strip along outer fascia.
    b.pushQuad(
      BUCKET.GLOW,
      [out1[0], y1 - thick + 0.06, out1[2]],
      [out0[0], y0 - thick + 0.06, out0[2]],
      [out0[0], y0 - thick + 0.18, out0[2]],
      [out1[0], y1 - thick + 0.18, out1[2]],
      PAL.glowWarm
    );
    // Glass balustrade panel + top steel handrail along outer spiral ring edge.
    const r0Top = [out0[0], y0 + railH, out0[2]];
    const r1Top = [out1[0], y1 + railH, out1[2]];
    b.pushQuad(BUCKET.MATTE, out1, out0, r0Top, r1Top, PAL.glassIce);
    addStrut(b, r0Top, r1Top, 0.045, PAL.steelSilver, BUCKET.MATTE);

    // Every 2nd segment gets a diagonal steel support strut from the central tower shaft to outer ring.
    if (i % 2 === 0) {
      addStrut(b, [tCx + Math.cos(a0) * 3.15, y0 - 3.4, tCz + Math.sin(a0) * 3.15], [tCx + Math.cos(a0) * rOuter * 0.92, y0 - thick, tCz + Math.sin(a0) * rOuter * 0.92], 0.15, PAL.steelMid, BUCKET.MATTE);
    }
  }

  // 4) Projecting Glass-Floor Cantilevered Skywalk Spur (+Z from z = +4.8 to z = +13.6, y = 11.4 m).
  const swY = 11.45;
  const swZ0 = 4.6;
  const swZ1 = 13.55;
  const swW = 2.05;
  // Twin steel box edge girders along the projecting skywalk spur.
  for (const sx of [-swW, swW]) {
    addBox(b, sx - 0.18, sx + 0.18, swY - 0.42, swY + 0.08, swZ0, swZ1, PAL.steelDark, BUCKET.MATTE, { bottom: true });
    // Glowing outer edge accent light strip along skywalk beams.
    addBox(b, sx + (sx > 0 ? 0.16 : -0.22), sx + (sx > 0 ? 0.22 : -0.16), swY - 0.28, swY - 0.14, swZ0 + 0.2, swZ1 - 0.1, PAL.glowCyan, BUCKET.GLOW, { top: false });
  }
  // End crossbeam & circular cantilevered viewing nose tip at z = 13.55 m.
  addBox(b, -swW - 0.18, swW + 0.18, swY - 0.42, swY + 0.08, swZ1 - 0.36, swZ1 + 0.18, PAL.steelDark, BUCKET.MATTE, { bottom: true });
  // Translucent-look ice-blue glass floor bays with crisp cross-ribs.
  b.pushQuad(BUCKET.MATTE, [-swW + 0.18, swY + 0.02, swZ1 - 0.36], [swW - 0.18, swY + 0.02, swZ1 - 0.36], [swW - 0.18, swY + 0.02, swZ0], [-swW + 0.18, swY + 0.02, swZ0], PAL.glassIce);
  for (let bz = swZ0 + 1.8; bz < swZ1 - 0.6; bz += 2.2) {
    addBox(b, -swW + 0.15, swW - 0.15, swY - 0.26, swY + 0.04, bz - 0.08, bz + 0.08, PAL.steelLight, BUCKET.MATTE);
  }
  // Glass skywalk safety balustrades + end viewing railing.
  for (const sx of [-swW, swW]) {
    b.pushQuad(BUCKET.MATTE, [sx, swY + 0.08, swZ0], [sx, swY + 0.08, swZ1], [sx, swY + 1.18, swZ1], [sx, swY + 1.18, swZ0], PAL.glassSky);
    addStrut(b, [sx, swY + 1.20, swZ0], [sx, swY + 1.20, swZ1], 0.05, PAL.steelSilver, BUCKET.MATTE);
  }
  b.pushQuad(BUCKET.MATTE, [-swW, swY + 0.08, swZ1], [swW, swY + 0.08, swZ1], [swW, swY + 1.18, swZ1], [-swW, swY + 1.18, swZ1], PAL.glassSky);
  addStrut(b, [-swW, swY + 1.20, swZ1], [swW, swY + 1.20, swZ1], 0.05, PAL.steelSilver, BUCKET.MATTE);
  // Diagonal under-deck steel compression struts bracing the cantilevered skywalk back into the core.
  addStrut(b, [-2.2, 5.2, 1.8], [-swW + 0.1, swY - 0.35, 10.6], 0.18, PAL.steelMid, BUCKET.MATTE);
  addStrut(b, [2.2, 5.2, 1.8], [swW - 0.1, swY - 0.35, 10.6], 0.18, PAL.steelMid, BUCKET.MATTE);
  addViewingTelescope(b, { x: 0.0, z: swZ1 - 0.9, y: swY + 0.04, ry: 0.0 });

  // 5) Sweeping Overhead Steel Arch Rib soaring from west/east abutments up to 22.0 m over the observatory.
  // Heavy concrete arch abutment footings at x = +/- 10.4, z = -3.8.
  for (const sx of [-1, 1]) {
    addTaperedBox(b, sx * 10.4 - 1.2, sx * 10.4 + 1.2, -5.2, -2.4, sx * 10.4 - 0.85, sx * 10.4 + 0.85, -4.8, -2.8, 0.0, 2.2, PAL.concreteMid);
  }
  const archPts = 10;
  const archSpanX = 10.4;
  const archBaseY = 1.9;
  const archPeakY = 21.85;
  const archZBase = -3.8;
  const archZPeak = 1.6;
  const getArchPt = (t, zOff = 0, yOff = 0) => {
    const u = t * 2 - 1; // -1 .. +1
    const ax = u * archSpanX;
    const lift = Math.max(0, 1 - u * u);
    const ay = archBaseY + (archPeakY - archBaseY) * Math.pow(lift, 0.82) + yOff;
    const az = archZBase + (archZPeak - archZBase) * lift + zOff;
    return [ax, ay, az];
  };
  for (let i = 0; i < archPts; i++) {
    const t0 = i / archPts;
    const t1 = (i + 1) / archPts;
    const a0 = getArchPt(t0, -0.55, 0);
    const a1 = getArchPt(t1, -0.55, 0);
    const b0 = getArchPt(t0, 0.55, 0);
    const b1 = getArchPt(t1, 0.55, 0);
    addStrut(b, a0, a1, 0.24, PAL.concreteWhite, BUCKET.MATTE);
    addStrut(b, b0, b1, 0.24, PAL.concreteLight, BUCKET.MATTE);
    // Cross-ties and radial summit beacon lights along upper arch crown.
    addStrut(b, a1, b1, 0.12, PAL.steelDark, BUCKET.MATTE);
    if (i >= 2 && i <= 7) {
      const mid = getArchPt((t0 + t1) * 0.5, 0, -0.26);
      addBox(b, mid[0] - 0.22, mid[0] + 0.22, mid[1] - 0.14, mid[1] + 0.14, mid[2] - 0.22, mid[2] + 0.22, PAL.glowWarm, BUCKET.GLOW);
    }
  }
  // Cable suspension hangers dropping from upper arch rib down to the cantilevered skywalk nose!
  const archCrownL = getArchPt(0.42, 0.55, -0.1);
  const archCrownR = getArchPt(0.58, 0.55, -0.1);
  addStrut(b, archCrownL, [-swW, swY + 0.1, swZ1 - 0.8], 0.06, PAL.steelSilver, BUCKET.MATTE);
  addStrut(b, archCrownR, [swW, swY + 0.1, swZ1 - 0.8], 0.06, PAL.steelSilver, BUCKET.MATTE);
  // Summit crown aviation beacon cap peaking at 22.00 m.
  addBox(b, -0.28, 0.28, 21.70, 22.00, archZPeak - 0.28, archZPeak + 0.28, PAL.glowBeacon, BUCKET.GLOW);

  // 6) Base plaza entry ticket kiosk (rear-west terrace), signboard, benches, bollards, and mountain pines.
  addBox(b, -10.8, -6.2, 0.0, 3.15, 6.6, 10.2, PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -10.4, -6.6, 0.9, 2.5, 6.50, 6.66, PAL.glowGlass, BUCKET.GLOW, { top: false });
  addBox(b, -11.2, -5.8, 3.15, 3.48, 6.1, 10.6, PAL.zincRoof, BUCKET.MATTE);

  addSummitSignboard(b, { x: 7.4, z: 9.2, y: 0.0, ry: -0.45, scale: 0.95 });
  addSummitBench(b, { x: -7.6, z: -8.2, y: 0.32, ry: 0.65, length: 2.1 });
  addSummitBench(b, { x: 7.6, z: -8.2, y: 0.32, ry: -0.65, length: 2.1 });
  for (const [bx, bz] of [
    [-4.8, 10.6], [4.8, 10.6], [-10.8, 2.4], [10.8, 2.4], [-4.8, -11.4], [4.8, -11.4],
  ]) {
    addBollardLamp(b, { x: bx, z: bz, y: 0.0, height: 1.05 });
  }
  addLeanMountainPine(b, { x: -11.2, z: -11.0, y: 0.16, scale: 0.92, leanX: 0.36, leanZ: 0.28, seed: 8311 });
  addLeanMountainPine(b, { x: 11.2, z: -11.0, y: 0.16, scale: 0.96, leanX: -0.32, leanZ: 0.30, seed: 8312 });
  addLeanMountainPine(b, { x: 11.2, z: 10.8, y: 0.16, scale: 0.88, leanX: -0.30, leanZ: -0.25, seed: 8313 });

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Boxes
// ============================================================================

const ARCHETYPES = {
  mountain: {
    id: 'shared-kr-cablecar-mountain',
    prefix: 'shared_kr_cablecar_mountain',
    name: 'Korean Mountain Cablecar Terminal & Summit Deck (한국 산악 케이블카 승강장과 전망데크)',
    origin: [128.4858, 38.1653],
    exR: 22,
    tcR: 24,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB of a Korean mountain-slope cablecar summit terminal and cantilevered timber observation deck, generated by scripts/gen-reusable-kr-cablecars-observatories.mjs and reused across major Korean mountain cablecars in scripts/regional-landmarks/reusable/cablecars-observatories.json. Features a 7.0 m deep granite retaining skirt, angled steel-and-glass boarding bay with warm illuminated concourse windows, haul-rope bullwheel portal truss with cable guide stubs and aviation beacon, suspended mountain gondola silhouette in bay, cantilevered timber summit viewing deck with V-struts, telescopes, benches, trail signboard, bollard lamps, and mountain red pines (est, approxFacade, approxDims).',
    build: buildMountainCablecar,
    makeBaseColl: baseH => [
      // Mountain cablecar machine house and glazed boarding hall (cantilevered east timber deck and south plaza remain walkable)
      [-12.8, 2.0, -8.6, 2.4, 11.8],
      // Valley-side steel bullwheel portal truss pier zone
      [-10.4, 0.0, -11.6, -8.6, +baseH.toFixed(2)],
      // East arrival plaza interpretive ridge signboard base
      [10.8, 13.6, 7.6, 8.8, 2.8],
    ],
  },
  marine: {
    id: 'shared-kr-cablecar-marine',
    prefix: 'shared_kr_cablecar_marine',
    name: 'Korean Marine Cablecar Station & Cable Pylon (한국 해상 케이블카 승강장과 타워)',
    origin: [129.0235, 35.0764],
    exR: 22,
    tcR: 24,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB of a Korean coastal marine cablecar station paired with a 21 m tapered steel-and-concrete marine cable pylon, generated by scripts/gen-reusable-kr-cablecars-observatories.mjs and reused across Korean marine and lake cablecars in scripts/regional-landmarks/reusable/cablecars-observatories.json. Features a 6.5 m deep coastal seawall retaining skirt, cantilevered sky-lounge glass concourse with nautical blue fins, rooftop viewing deck with railings and telescopes, 21 m tapered cable pylon with saddle crossarm, cable stubs, night-glow crown rings and aviation beacon, suspended marine gondola cabin under the saddle, coastal plaza benches, signboard, bollards, and coastal pines (est, approxFacade, approxDims).',
    build: buildMarineCablecar,
    makeBaseColl: baseH => [
      // Two-story coastal marine station and cantilevered sky-lounge volume (south plaza and seaside boardwalk remain walkable)
      [-15.0, 3.0, -8.4, 3.4, 12.8],
      // 21 m tapered marine cable pylon concrete pedestal footing
      [6.4, 13.2, -7.0, -1.0, +baseH.toFixed(2)],
      // Coastal plaza interpretive signboard base
      [7.2, 10.0, 6.6, 7.8, 2.8],
    ],
  },
  observatory: {
    id: 'shared-kr-sky-observatory',
    prefix: 'shared_kr_sky_observatory',
    name: 'Korean Mountain & Coastal Sky Observatory (한국 명산 해안 스카이 전망대)',
    origin: [128.6808, 37.6033],
    exR: 20,
    tcR: 22,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB of an iconic Korean mountain and coastal sky observatory with cantilevered glass-floor skywalk spur, generated by scripts/gen-reusable-kr-cablecars-observatories.mjs and reused across Korean summit and coastal observatories in scripts/regional-landmarks/reusable/cablecars-observatories.json. Features a 7.0 m deep granite summit retaining skirt, central glazed elevator and stair tower core, sculpted spiral ring viewing deck with warm underside ring light, projecting cantilevered skywalk spur with tension hangers and viewing telescope, sweeping 22 m overhead steel arch rib with radial summit beacon lights, base ticket kiosk, benches, signboard, bollards, and mountain pines (est, approxFacade, approxDims).',
    build: buildSkyObservatory,
    makeBaseColl: baseH => [
      // Central elevator and stair core tower plinth (surrounding summit plaza terrace remains wide open and walkable)
      [-4.2, 4.2, -5.4, 3.0, +baseH.toFixed(2)],
      // West and east overhead arch abutment footings
      [-11.6, -9.2, -5.2, -2.4, 4.0],
      [9.2, 11.6, -5.2, -2.4, 4.0],
      // Rear-west base entry ticket kiosk
      [-11.0, -6.0, 6.4, 10.4, 3.5],
    ],
  },
};

// ============================================================================
// 18 Verified Korean Cablecar & Sky Observatory Sites Nationwide (outside Seoul 25-gu)
// 7 mountain, 5 marine, 6 observatory
// ============================================================================

const CABLECAR_OBSERVATORY_SITES = [
  // 7 Mountain Cablecars
  {
    id: 'cablecar-seoraksan-gwongeumseong',
    variant: 'mountain',
    name: '설악산 권금성 케이블카',
    enName: 'Seoraksan Gwongeumseong Cablecar',
    gu: '강원 속초시',
    enGu: 'Sokcho, Gangwon',
    lat: 38.1653,
    lon: 128.4858,
    ry: 0.85,
    scale: 1.04,
  },
  {
    id: 'cablecar-palgongsan',
    variant: 'mountain',
    name: '대구 팔공산 케이블카',
    enName: 'Daegu Palgongsan Cablecar',
    gu: '대구 동구',
    enGu: 'Dong-gu, Daegu',
    lat: 35.9978,
    lon: 128.6987,
    ry: 2.80,
    scale: 1.02,
  },
  {
    id: 'cablecar-daedunsan',
    variant: 'mountain',
    name: '완주 대둔산 케이블카',
    enName: 'Wanju Daedunsan Cablecar',
    gu: '전북 완주군',
    enGu: 'Wanju, Jeonbuk',
    lat: 36.1225,
    lon: 127.3264,
    ry: -0.90,
    scale: 1.00,
  },
  {
    id: 'cablecar-naejangsan',
    variant: 'mountain',
    name: '정읍 내장산 케이블카',
    enName: 'Jeongeup Naejangsan Cablecar',
    gu: '전북 정읍시',
    enGu: 'Jeongeup, Jeonbuk',
    lat: 35.4876,
    lon: 126.8906,
    ry: 1.15,
    scale: 1.00,
  },
  {
    id: 'cablecar-haenam-duryunsan',
    variant: 'mountain',
    name: '해남 두륜산 케이블카',
    enName: 'Haenam Duryunsan Cablecar',
    gu: '전남 해남군',
    enGu: 'Haenam, Jeonnam',
    lat: 34.4791,
    lon: 126.6015,
    ry: 0.65,
    scale: 0.96,
  },
  {
    id: 'cablecar-miryang-eoreumgol',
    variant: 'mountain',
    name: '밀양 얼음골 케이블카',
    enName: 'Miryang Eoreumgol Cablecar',
    gu: '경남 밀양시',
    enGu: 'Miryang, Gyeongnam',
    lat: 35.5653,
    lon: 128.9830,
    ry: -0.45,
    scale: 1.02,
  },
  {
    id: 'cablecar-jeongseon-gariwangsan',
    variant: 'mountain',
    name: '정선 가리왕산 케이블카',
    enName: 'Jeongseon Gariwangsan Cablecar',
    gu: '강원 정선군',
    enGu: 'Jeongseon, Gangwon',
    lat: 37.4608,
    lon: 128.5632,
    ry: 0.35,
    scale: 1.02,
  },
  // 5 Marine / Lake Cablecars
  {
    id: 'cablecar-sacheon-sea',
    variant: 'marine',
    name: '사천 바다케이블카',
    enName: 'Sacheon Sea Cablecar',
    gu: '경남 사천시',
    enGu: 'Sacheon, Gyeongnam',
    lat: 34.9301,
    lon: 128.0575,
    ry: 2.25,
    scale: 1.04,
  },
  {
    id: 'cablecar-busan-songdo',
    variant: 'marine',
    name: '부산 송도 해상케이블카',
    enName: 'Busan Songdo Marine Cablecar',
    gu: '부산 서구',
    enGu: 'Seo-gu, Busan',
    lat: 35.0764,
    lon: 129.0235,
    ry: 2.60,
    scale: 1.05,
  },
  // cablecar-yeosu-marine has its own model: scripts/gen-cablecar-yeosu-marine.mjs
  {
    id: 'cablecar-chuncheon-samaksan',
    variant: 'marine',
    name: '춘천 삼악산 호수케이블카',
    enName: 'Chuncheon Samaksan Lake Cablecar',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8615,
    lon: 127.6948,
    ry: -1.10,
    scale: 1.02,
  },
  {
    id: 'cablecar-jecheon-cheongpung',
    variant: 'marine',
    name: '제천 청풍호반 케이블카',
    enName: 'Jecheon Cheongpung Lake Cablecar',
    gu: '충북 제천시',
    enGu: 'Jecheon, Chungbuk',
    lat: 37.0010,
    lon: 128.1872,
    ry: 1.40,
    scale: 1.00,
  },
  // 6 Mountain / Coastal Sky Observatories
  {
    id: 'obs-pyeongchang-balwangsan',
    variant: 'observatory',
    name: '평창 발왕산 기스카이워크 전망대',
    enName: 'Pyeongchang Balwangsan Skywalk Observatory',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.6033,
    lon: 128.6808,
    ry: 0.25,
    scale: 1.06,
  },
  {
    id: 'obs-gwangju-mudeungsan',
    variant: 'observatory',
    name: '광주 무등산 장불재 전망대',
    enName: 'Gwangju Mudeungsan Observatory',
    gu: '광주 동구',
    enGu: 'Dong-gu, Gwangju',
    lat: 35.1180,
    lon: 126.9935,
    ry: -0.80,
    scale: 1.00,
  },
  {
    id: 'obs-pohang-gonryunsan',
    variant: 'observatory',
    name: '포항 곤륜산 전망대',
    enName: 'Pohang Gonryunsan Observatory',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.1355,
    lon: 129.3834,
    ry: 1.55,
    scale: 0.98,
  },
  {
    id: 'obs-geoje-panorama',
    variant: 'observatory',
    name: '거제 파노라마 케이블카 전망대',
    enName: 'Geoje Panorama Observatory',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.7924,
    lon: 128.6130,
    ry: 2.05,
    scale: 1.02,
  },
  {
    id: 'obs-namhae-seolli-skywalk',
    variant: 'observatory',
    name: '남해 설리 스카이워크 전망대',
    enName: 'Namhae Seolli Skywalk Observatory',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.7187,
    lon: 128.0218,
    ry: 2.95,
    scale: 1.00,
  },
  {
    id: 'obs-ulleung-dokdo',
    variant: 'observatory',
    name: '울릉도 독도전망대',
    enName: 'Ulleungdo Dokdo Observatory',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.4864,
    lon: 130.9035,
    ry: 2.15,
    scale: 0.96,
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

function sampleDemBatched(pointsXZ, cacheDir) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const out = [];
  for (let i = 0; i < pointsXZ.length; i += DEM_BATCH_SIZE) {
    out.push(...sampleDemPoints(pointsXZ.slice(i, i + DEM_BATCH_SIZE), cacheDir));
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
 * and already-accepted sibling sites.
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
  const ownIds = new Set(CABLECAR_OBSERVATORY_SITES.map(s => s.id));
  const ownNames = new Set(CABLECAR_OBSERVATORY_SITES.map(s => s.name));
  // Exclude own IDs so generator remains strictly idempotent before and after registration.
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

  // 2) Verify outside Seoul 25-gu and resolve >= 250 m clearance against world-static.json and siblings.
  const resolvedSites = [];
  for (const s of CABLECAR_OBSERVATORY_SITES) {
    if (s.gu.startsWith('서울') || isInsideSeoul25Gu(s.lat, s.lon)) {
      throw new Error(`${s.id}: site must be outside Seoul 25-gu`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, 250);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations in batches of 6.
  const ptsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemBatched(ptsXZ, DEM_CACHE);

  // 4) Validate IDs, Korean/English names, gu consistency, and assemble catalog entries.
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
    const exclusionRadius = arch.exR;
    const treeClearRadius = arch.tcR;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'cablecar-observatory',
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
        near: 1800,
        pre: 350,
        ev: 650,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.3,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, treeClearRadius, `케이블카 전망대 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/cablecars-observatories.json');
  const catalogDoc = {
    catalog: 'reusable-kr-cablecars-observatories',
    batch: 'reusable-kr-cablecars-observatories',
    testFile: 'tests/reusable-kr-cablecars-observatories.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-cablecars-observatories] Generated 3 reusable Korean cablecar and observatory GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-cablecars-observatories] Wrote declarative catalog with ${landmarks.length} sites to scripts/regional-landmarks/reusable/cablecars-observatories.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
