// Generator for 3 reusable Korean National Memorial, Cemetery, and Border Peace
// Observatory GLB archetypes plus a declarative 18-site nationwide placement
// catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-national-cemetery-gate.glb
//   - public/models/heroes/shared-kr-peace-observatory.glb
//   - public/models/heroes/shared-kr-history-memorial-hall.glb
//   - contributions/assets/shared-kr-national-cemetery-gate.json
//   - contributions/assets/shared-kr-peace-observatory.json
//   - contributions/assets/shared-kr-history-memorial-hall.json
//   - scripts/regional-landmarks/reusable/memorials-peace.json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { templeName } from '../public/journey/bell-core.js';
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
  addPaljakRoof,
  addMatbaeRoof,
  addDancheongBand,
  addTerrainPlinthSkirt,
  addStoneLantern,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_memorials_peace');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Memorial & Peace Palette + Hygiene-Safe Procedural Helpers
// (Strict 2 Draw Calls: BUCKET.MATTE + BUCKET.GLOW, 0 textures, >= 0.015 m
// proud offsets on trims/glazing/plaques, closed solids, grounded canopies)
// ============================================================================

const MEM_PAL = Object.freeze({
  // White and warm memorial granite
  graniteBright: '#dbd7cf',
  graniteLight: '#c8c3b9',
  graniteMid: '#a7a298',
  graniteDark: '#7b7770',
  graniteBase: '#5d5a54',
  basaltMid: '#4c5158',
  basaltDark: '#363a40',
  // Architectural concrete & white steel
  concreteWhite: '#e6e8ea',
  concreteLight: '#cfd4d8',
  concreteMid: '#a7afb7',
  // Traditional ceremonial Korean timber, plaster & bronze
  plasterWarm: '#e4ddd0',
  woodCrimson: '#8f2e24',
  woodDeep: '#563624',
  woodDark: '#392519',
  maruMid: '#94653a',
  celadon: '#356a57',
  ochre: '#c79948',
  bronzeDark: '#383028',
  bronzeMid: '#5a4a3a',
  bronzePatina: '#486055',
  bronzeGold: '#9f8249',
  // Roof slate, giwa & bronze-slate
  giwaDark: '#2f353e',
  giwaMid: '#3c434e',
  bronzeTileA: '#3d3732',
  bronzeTileB: '#4b433c',
  steelDark: '#28313a',
  steelMid: '#536170',
  steelLight: '#8c99a6',
  steelBright: '#c5cdd4',
  // Glazing (in BUCKET.MATTE so drawCalls stays strictly 2)
  glassSky: '#467a99',
  glassMid: '#305a75',
  glassDeep: '#203d52',
  // Lawn & tree soil
  turfMid: '#4b6b34',
  treeSoil: '#544a3c',
  // Warm ceremonial & beacon night glow (BUCKET.GLOW)
  glowWarm: '#fce3a0',
  glowSoft: '#f5d890',
  glowGold: '#ffcf6e',
  glowFlame: '#ffae42',
  glowBeacon: '#ffe082',
  plaqueFrame: '#23201d',
});

/**
 * Clean granite front steps placed strictly outside a podium's cap
 * (no coplanar top face with yTop or side face with cheek stones).
 */
function addGraniteStairs(b, {
  cx = 0,
  zStart = 0,
  y0 = 0,
  yTop = 1.2,
  width = 3.2,
  steps = 5,
  run = 1.8,
  dirZ = 1,
  treadHex = MEM_PAL.graniteBright,
  altHex = MEM_PAL.graniteLight,
  cheekHex = MEM_PAL.graniteMid,
} = {}) {
  const hw = width * 0.5;
  const h = yTop - y0;
  const zBase = zStart + dirZ * 0.02;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy = y0 + (h - 0.04) * (1 - f0);
    const za = zBase + dirZ * (f0 * run);
    const zb = zBase + dirZ * (f1 * run);
    addBox(b, cx - hw, cx + hw, y0, sy, Math.min(za, zb), Math.max(za, zb), i % 2 === 0 ? treadHex : altHex, BUCKET.MATTE);
  }
  const cheekW = 0.28;
  for (const sgn of [-1, 1]) {
    const xIn = cx + sgn * (hw + 0.02);
    const xOut = cx + sgn * (hw + 0.02 + cheekW);
    const x0 = Math.min(xIn, xOut);
    const x1 = Math.max(xIn, xOut);
    const za = zBase;
    const zm = zBase + dirZ * (run * 0.52);
    const zb = zBase + dirZ * (run + 0.04);
    addBox(b, x0, x1, y0, yTop + 0.14, Math.min(za, zm), Math.max(za, zm), cheekHex, BUCKET.MATTE);
    const zm2 = zm + dirZ * 0.02;
    addBox(b, x0, x1, y0, y0 + h * 0.54, Math.min(zm2, zb), Math.max(zm2, zb), cheekHex, BUCKET.MATTE);
  }
}

/**
 * Dark lacquered hanging plaque (hyeonpan) with golden title panel offset >= 0.025 m proud.
 */
function addHyeonpanPlaque(b, { cx = 0, z = 0, y0 = 9.8, width = 3.0, height = 0.96, facing = 1 } = {}) {
  const hw = width * 0.5;
  const d = 0.16;
  const z0 = facing > 0 ? z : z - d;
  const z1 = facing > 0 ? z + d : z;
  addBox(b, cx - hw, cx + hw, y0, y0 + height, z0, z1, MEM_PAL.plaqueFrame, BUCKET.MATTE);
  const faceZ = facing > 0 ? z1 + 0.028 : z0 - 0.028;
  if (facing > 0) {
    b.pushQuad(
      BUCKET.GLOW,
      [cx - hw + 0.16, y0 + 0.14, faceZ],
      [cx + hw - 0.16, y0 + 0.14, faceZ],
      [cx + hw - 0.16, y0 + height - 0.14, faceZ],
      [cx - hw + 0.16, y0 + height - 0.14, faceZ],
      MEM_PAL.glowGold
    );
  } else {
    b.pushQuad(
      BUCKET.GLOW,
      [cx + hw - 0.16, y0 + 0.14, faceZ],
      [cx - hw + 0.16, y0 + 0.14, faceZ],
      [cx - hw + 0.16, y0 + height - 0.14, faceZ],
      [cx + hw - 0.16, y0 + height - 0.14, faceZ],
      MEM_PAL.glowGold
    );
  }
}

/**
 * Modern granite-and-bronze pedestrian memorial bollard lamp (zero floating parts).
 */
function addMemorialBollard(b, { x = 0, z = 0, y = 0, height = 1.12 } = {}) {
  addBox(b, x - 0.16, x + 0.16, y, y + 0.14, z - 0.16, z + 0.16, MEM_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.10, x + 0.10, y + 0.14, y + height - 0.28, z - 0.10, z + 0.10, MEM_PAL.bronzeDark, BUCKET.MATTE);
  addPillar(b, x - 0.105, x + 0.105, y + height - 0.28, y + height - 0.06, z - 0.105, z + 0.105, MEM_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.14, x + 0.14, y + height - 0.06, y + height, z - 0.14, z + 0.14, MEM_PAL.bronzeDark, BUCKET.MATTE);
}

/**
 * Grounded formal manicured Korean pine for memorial plazas and mountain ridges.
 * Main trunk extends deep into crown center and every lateral canopy pad has
 * an explicit branch strut penetrating >= 0.45 m into its core (0 floating canopies).
 */
function addMemorialPine(b, {
  x = 0, z = 0, y = 0, scale = 0.96,
  leanX = 0.28, leanZ = 0.16, seed = 1,
  withCurb = true,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withCurb) {
    const hw = 1.15 * Math.min(1.1, s);
    addBox(b, x - hw, x + hw, y, y + 0.30, z - hw, z + hw, MEM_PAL.graniteMid, BUCKET.MATTE);
    b.pushQuad(
      BUCKET.MATTE,
      [x - hw + 0.16, y + 0.32, z + hw - 0.16],
      [x + hw - 0.16, y + 0.32, z + hw - 0.16],
      [x + hw - 0.16, y + 0.32, z - hw + 0.16],
      [x - hw + 0.16, y + 0.32, z - hw + 0.16],
      MEM_PAL.treeSoil
    );
    by = y + 0.28;
  } else {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.06, y1: y + 0.18 * s, r0: 0.68 * s, r1: 0.42 * s, sides: 6, hex: MEM_PAL.graniteDark });
    by = y + 0.12 * s;
  }

  const p0 = [x, by - 0.10 * s, z];
  const p1 = [x + leanX * 0.45 * s, by + 2.05 * s, z + leanZ * 0.45 * s];
  const p2 = [x + leanX * 0.90 * s, by + 3.85 * s, z + leanZ * 0.85 * s];
  const pCrown = [x + leanX * 1.02 * s, by + 4.70 * s, z + leanZ * 0.96 * s];
  addStrut(b, p0, p1, 0.20 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1, p2, 0.15 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2, pCrown, 0.11 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.10 * s,
    z: pCrown[2],
    rx: 1.85 * s,
    ry: 0.72 * s,
    rz: 1.72 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.14,
    sub: 0,
    flattenBottom: 0.58,
    seed: seed + 13,
  });

  const a0 = rng() * 0.9;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const boughs = [
    { from: p1, dx: 1.28, dy: 1.25, dz: 0.56, rx: 1.45, ry: 0.54, rz: 1.35 },
    { from: p2, dx: -1.18, dy: 0.38, dz: -0.54, rx: 1.38, ry: 0.50, rz: 1.28 },
  ];
  for (let i = 0; i < boughs.length; i++) {
    const br = boughs[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.09 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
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
      flattenBottom: 0.58,
      seed: seed + 41 + i * 29,
    });
  }
}

/**
 * Clean granite balustrade section (solid piers + top rail + base plinth, 0 coplanarity).
 */
function addGraniteBalustradeX(b, { x0, x1, z, y0, height = 0.96, posts = 4 } = {}) {
  const n = Math.max(2, posts);
  addBox(b, x0, x1, y0, y0 + 0.18, z - 0.16, z + 0.16, MEM_PAL.graniteMid, BUCKET.MATTE);
  for (let i = 0; i < n; i++) {
    const px = x0 + 0.16 + (i / (n - 1)) * (x1 - x0 - 0.32);
    addBox(b, px - 0.12, px + 0.12, y0 + 0.18, y0 + height - 0.14, z - 0.12, z + 0.12, MEM_PAL.graniteLight, BUCKET.MATTE);
  }
  addBox(b, x0 - 0.02, x1 + 0.02, y0 + height - 0.14, y0 + height, z - 0.17, z + 0.17, MEM_PAL.graniteBright, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: National Cemetery Hyeonchungmun Gate & Ceremonial Plaza
// (44.0 x 32.0 x 16.00 m, deep granite plinth skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildNationalCemeteryGate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9701,
  });

  // 1) Deep Tiered White Granite Ceremonial Plaza Skirt (44.0 x 32.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: MEM_PAL.graniteLight,
    sideHex: MEM_PAL.graniteDark,
    copingHex: MEM_PAL.graniteBright,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Axial white-granite processional carpet & non-overlapping dark granite trim borders (+0.024 m proud)
  b.pushQuad(BUCKET.MATTE, [-4.15, 0.024, 15.0], [4.15, 0.024, 15.0], [4.15, 0.024, -14.8], [-4.15, 0.024, -14.8], MEM_PAL.graniteBright);
  b.pushQuad(BUCKET.MATTE, [-4.80, 0.024, 15.0], [-4.22, 0.024, 15.0], [-4.22, 0.024, -14.8], [-4.80, 0.024, -14.8], MEM_PAL.graniteDark);
  b.pushQuad(BUCKET.MATTE, [4.22, 0.024, 15.0], [4.80, 0.024, 15.0], [4.80, 0.024, -14.8], [4.22, 0.024, -14.8], MEM_PAL.graniteDark);

  // Formal forecourt granite-curbed lawn beds on east & west flanks
  for (const sx of [-1, 1]) {
    const lx0 = sx < 0 ? -19.8 : 11.4;
    const lx1 = sx < 0 ? -11.4 : 19.8;
    addBox(b, lx0, lx1, 0.0, 0.28, 5.6, 13.8, MEM_PAL.graniteMid, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [lx0 + 0.28, 0.30, 13.52], [lx1 - 0.28, 0.30, 13.52], [lx1 - 0.28, 0.30, 5.88], [lx0 + 0.28, 0.30, 5.88], MEM_PAL.turfMid);
  }

  // 2) Tiered White Granite Stylobate (z: -7.2..+2.2, y: 0..1.65) + Wide South & North Staircases
  const gZ = -2.5;
  const styY = 1.65;
  // Base footing & upper stylobate deck (cleanly stepped inward so zero coplanar faces)
  addBox(b, -19.0, 19.0, 0.0, 0.56, -7.2, 2.2, MEM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -18.5, 18.5, 0.56, styY - 0.16, -6.8, 1.8, MEM_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -18.7, 18.7, styY - 0.16, styY, -7.0, 2.0, MEM_PAL.graniteBright, BUCKET.MATTE);
  // Grand ceremonial staircases on south (+Z) and north (-Z) axes
  addGraniteStairs(b, { cx: 0, zStart: 2.20, y0: 0.0, yTop: styY, width: 8.4, steps: 5, run: 2.65, dirZ: 1 });
  addGraniteStairs(b, { cx: 0, zStart: -7.20, y0: 0.0, yTop: styY, width: 8.4, steps: 5, run: 2.65, dirZ: -1 });
  // Granite balustrades along front and rear edges of the stylobate wings
  addGraniteBalustradeX(b, { x0: -18.4, x1: -4.9, z: 1.76, y0: styY, height: 0.94, posts: 3 });
  addGraniteBalustradeX(b, { x0: 4.9, x1: 18.4, z: 1.76, y0: styY, height: 0.94, posts: 3 });
  addGraniteBalustradeX(b, { x0: -18.4, x1: -4.9, z: -6.76, y0: styY, height: 0.94, posts: 3 });
  addGraniteBalustradeX(b, { x0: 4.9, x1: 18.4, z: -6.76, y0: styY, height: 0.94, posts: 3 });

  // 3) Grand Ceremonial Hyeonchungmun Gatehouse (central x: -4.4..+4.4 OPEN walk-through!)
  const colTop = 8.40;
  const colXs = [-11.5, -8.0, -4.65, 4.65, 8.0, 11.5];
  for (const cx of colXs) {
    for (const pz of [gZ - 3.3, gZ + 3.3]) {
      // Dressed granite column base (chuseok) + vermilion timber column
      addBox(b, cx - 0.42, cx + 0.42, styY, styY + 0.42, pz - 0.42, pz + 0.42, MEM_PAL.graniteBright, BUCKET.MATTE);
      addPolyFrustum(b, { cx, cz: pz, y0: styY + 0.42, y1: colTop, r0: 0.30, r1: 0.26, sides: 6, hex: MEM_PAL.woodCrimson, capTop: false });
    }
  }
  // Flanking enclosed granite & plaster side-bay guard rooms (x: -11.4..-4.9 and +4.9..+11.4, leaving center open)
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -11.1 : 5.0;
    const x1 = sx < 0 ? -5.0 : 11.1;
    addBox(b, x0, x1, styY, 6.40, gZ - 2.6, gZ + 2.6, MEM_PAL.graniteLight, BUCKET.MATTE);
    // Warm recessed bronze-framed memorial doorway & bronze frieze band (+0.03 m proud)
    const mx = (x0 + x1) * 0.5;
    b.pushQuad(BUCKET.MATTE, [mx - 1.35, styY + 0.15, gZ + 2.63], [mx + 1.35, styY + 0.15, gZ + 2.63], [mx + 1.35, 5.10, gZ + 2.63], [mx - 1.35, 5.10, gZ + 2.63], MEM_PAL.woodCrimson);
    b.pushQuad(BUCKET.GLOW, [mx - 0.95, 3.85, gZ + 2.66], [mx + 0.95, 3.85, gZ + 2.66], [mx + 0.95, 4.85, gZ + 2.66], [mx - 0.95, 4.85, gZ + 2.66], MEM_PAL.glowSoft);
    b.pushQuad(BUCKET.MATTE, [mx + 1.35, styY + 0.15, gZ - 2.63], [mx - 1.35, styY + 0.15, gZ - 2.63], [mx - 1.35, 5.10, gZ - 2.63], [mx + 1.35, 5.10, gZ - 2.63], MEM_PAL.woodCrimson);
  }

  // Elevated Gatehouse Upper Story Deck & Pavilion Superstructure (y = 7.35..10.35)
  addBox(b, -12.1, 12.1, 7.35, 8.42, gZ - 3.75, gZ + 3.75, MEM_PAL.maruMid, BUCKET.MATTE, { bottom: true });
  // Overhead gate passage warm soffit light panel inside solid bronze frame (offset >= 0.02 m below deck)
  addBox(b, -3.55, 3.55, 7.15, 7.35, gZ - 1.15, gZ + 1.15, MEM_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  b.pushQuad(BUCKET.GLOW, [-3.35, 7.125, gZ - 0.95], [3.35, 7.125, gZ - 0.95], [3.35, 7.125, gZ + 0.95], [-3.35, 7.125, gZ + 0.95], MEM_PAL.glowWarm);
  // Upper story plaster wall core + crimson colonnade + warm hanji clerestory panels
  addBox(b, -11.2, 11.2, 8.42, 10.35, gZ - 3.05, gZ + 3.05, MEM_PAL.plasterWarm, BUCKET.MATTE);
  for (const cx of colXs) {
    for (const pz of [gZ - 3.45, gZ + 3.45]) {
      addPillar(b, cx - 0.18, cx + 0.18, 8.42, 10.35, pz - 0.18, pz + 0.18, MEM_PAL.woodCrimson, BUCKET.MATTE);
    }
  }
  for (const bx of [-9.4, -6.0, 0.0, 6.0, 9.4]) {
    const hw = bx === 0 ? 2.1 : 1.1;
    b.pushQuad(BUCKET.GLOW, [bx - hw, 8.85, gZ + 3.08], [bx + hw, 8.85, gZ + 3.08], [bx + hw, 10.05, gZ + 3.08], [bx - hw, 10.05, gZ + 3.08], MEM_PAL.glowSoft);
    b.pushQuad(BUCKET.GLOW, [bx + hw, 8.85, gZ - 3.08], [bx - hw, 8.85, gZ - 3.08], [bx - hw, 10.05, gZ - 3.08], [bx + hw, 10.05, gZ - 3.08], MEM_PAL.glowSoft);
  }
  // Upper crimson railing bars along south & north balcony edge
  addBox(b, -12.0, 12.0, 9.15, 9.35, gZ + 3.55, gZ + 3.74, MEM_PAL.woodCrimson, BUCKET.MATTE);
  addBox(b, -12.0, 12.0, 9.15, 9.35, gZ - 3.74, gZ - 3.55, MEM_PAL.woodCrimson, BUCKET.MATTE);

  // Multi-tier Dancheong bracket frieze + anchored Hyeonchungmun plaque with vertical timber hangers
  addDancheongBand(b, {
    cx: 0, cz: gZ, halfX: 11.6, halfZ: 3.55, y0: 10.35, height: 1.05,
    dapoCountX: 5, dapoCountZ: 2, plaque: null,
  });
  addHyeonpanPlaque(b, { cx: 0, z: gZ + 3.55, y0: 9.75, width: 3.20, height: 1.05, facing: 1 });
  for (const hx of [-1.10, 1.10]) {
    addPillar(b, hx - 0.06, hx + 0.06, 10.75, 11.28, gZ + 3.61, gZ + 3.73, MEM_PAL.plaqueFrame, BUCKET.MATTE);
  }

  // Grand Sweeping Paljak-jibung Hip-and-Gable Giwa Roof peaking cleanly at 16.00 m
  addPaljakRoof(b, {
    cx: 0, cz: gZ,
    eaveX: 14.2, eaveZ: 6.3, ridgeX: 9.0,
    eaveH: 11.35, ridgeH: 15.10, topH: 16.00,
    eaveLift: 0.62, ridgeLift: 0.26, xSegs: 3, zSegs: 2,
    addGlow: true, glowHex: MEM_PAL.glowSoft,
  });

  // 4) Flanking White Granite Colonnade Wings (x: -18.5..-12.0 and +12.0..+18.5, h ~ 8.35 m)
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -18.4 : 12.1;
    const x1 = sx < 0 ? -12.1 : 18.4;
    // Solid granite rear backdrop wall along north side of wing
    addBox(b, x0 + 0.15, x1 - 0.15, styY, 6.20, gZ - 3.10, gZ - 2.40, MEM_PAL.graniteMid, BUCKET.MATTE);
    // 3 granite colonnade piers per wing
    for (let k = 0; k < 3; k++) {
      const px = x0 + 0.65 + (k / 2) * (x1 - x0 - 1.30);
      addBox(b, px - 0.34, px + 0.34, styY, 6.20, gZ + 1.85, gZ + 2.53, MEM_PAL.graniteBright, BUCKET.MATTE);
      addBox(b, px - 0.34, px + 0.34, styY, 6.20, gZ - 2.38, gZ - 1.70, MEM_PAL.graniteBright, BUCKET.MATTE);
    }
    // Granite entablature & dark-slate hipped wing cap
    addBox(b, x0 - 0.10, x1 + 0.10, 6.20, 7.20, gZ - 3.30, gZ + 2.85, MEM_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    addTaperedBox(
      b,
      x0 - 0.25, x1 + 0.25, gZ - 3.45, gZ + 3.00,
      x0 + 0.90, x1 - 0.90, gZ - 1.80, gZ + 1.35,
      7.20, 8.35,
      MEM_PAL.giwaDark, true, BUCKET.MATTE
    );
    // Warm recessed colonnade soffit uplight diffuser mounted cleanly under entablature (+0.025 m clearance)
    addBox(b, x0 + 0.70, x1 - 0.70, 6.02, 6.20, gZ - 0.35, gZ + 0.35, MEM_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
    b.pushQuad(BUCKET.GLOW, [x0 + 0.85, 5.995, gZ - 0.24], [x1 - 0.85, 5.995, gZ - 0.24], [x1 - 0.85, 5.995, gZ + 0.24], [x0 + 0.85, 5.995, gZ + 0.24], MEM_PAL.glowWarm);
  }

  // 5) Ceremonial Incense-Altar Courtyard & Eternal Flame Pedestal (x: -2.1..+2.1, z: 6.6..9.4, h = 2.40 m)
  const aZ = 8.0;
  addBox(b, -2.10, 2.10, 0.024, 0.34, aZ - 1.40, aZ + 1.40, MEM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -1.75, 1.75, 0.34, 0.66, aZ - 1.10, aZ + 1.10, MEM_PAL.graniteBright, BUCKET.MATTE);
  // Dark polished granite incense altar pedestal
  addBox(b, -1.32, 1.32, 0.66, 1.40, aZ - 0.62, aZ + 0.62, MEM_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -1.42, 1.42, 1.32, 1.44, aZ - 0.70, aZ + 0.70, MEM_PAL.graniteBright, BUCKET.MATTE);
  // Grounded bronze ceremonial cauldron + Eternal Flame spire (BUCKET.GLOW)
  addPolyFrustum(b, { cx: 0, cz: aZ, y0: 1.44, y1: 1.88, r0: 0.48, r1: 0.64, sides: 6, hex: MEM_PAL.bronzeDark, altHex: MEM_PAL.bronzeMid, capTop: true });
  addPolyFrustum(b, { cx: 0, cz: aZ, y0: 1.88, y1: 2.18, r0: 0.36, r1: 0.24, sides: 6, hex: MEM_PAL.glowFlame, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: 0, cz: aZ, y0: 2.18, y1: 2.42, r0: 0.24, r1: 0.0, sides: 6, hex: MEM_PAL.glowGold, bucket: BUCKET.GLOW, capTop: false });

  // 6) Formal Manicured Korean Pines & Traditional Stone Memorial Lanterns
  addMemorialPine(b, { x: -15.6, z: 9.7, y: 0.28, scale: 0.96, leanX: 0.28, leanZ: 0.16, seed: 9711, withCurb: false });
  addMemorialPine(b, { x: 15.6, z: 9.7, y: 0.28, scale: 0.94, leanX: -0.26, leanZ: 0.18, seed: 9729, withCurb: false });
  addMemorialPine(b, { x: -17.2, z: -11.6, y: 0.0, scale: 0.92, leanX: 0.22, leanZ: -0.18, seed: 9743, withCurb: true });
  addMemorialPine(b, { x: 17.2, z: -11.6, y: 0.0, scale: 0.90, leanX: -0.22, leanZ: -0.18, seed: 9767, withCurb: true });

  for (const [lx, lz] of [[-5.9, 7.6], [5.9, 7.6], [-5.9, 13.4], [5.9, 13.4]]) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 1.05, glow: true, style: 'park' });
  }

  return b;
}

// ============================================================================
// Archetype 2: Border Peace Observatory & Peace Bell Pavilion
// (38.0 x 28.0 x 18.50 m, deep mountain-ridge skirt minY = -6.5 m, 2 draws)
// ============================================================================
function buildPeaceObservatory() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.16 },
    emissive: [0.95, 0.80, 0.44],
    seed: 9801,
  });

  // 1) Deep Mountain-Ridge Granite & Basalt Plinth Skirt (38.0 x 28.0 m, minY = -6.50 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: MEM_PAL.graniteLight,
    sideHex: MEM_PAL.basaltMid,
    copingHex: MEM_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Granite peace plaza axial paving strips (+0.024 m proud, non-overlapping)
  b.pushQuad(BUCKET.MATTE, [-6.4, 0.024, 13.0], [-1.6, 0.024, 13.0], [-1.6, 0.024, 4.4], [-6.4, 0.024, 4.4], MEM_PAL.graniteBright);
  b.pushQuad(BUCKET.MATTE, [-1.55, 0.024, 9.2], [13.8, 0.024, 9.2], [13.8, 0.024, 6.2], [-1.55, 0.024, 6.2], MEM_PAL.graniteBright);
  // North ridge scenic overlook safety parapet wall along north (-Z) edge
  addGraniteBalustradeX(b, { x0: -17.6, x1: 17.6, z: -12.95, y0: 0.0, height: 1.02, posts: 9 });

  // Low Carved Stone Peace Memorial Wall on south-west plaza (x: -16.2..-7.8, z: 9.8..10.5)
  addBox(b, -16.2, -7.8, 0.0, 0.34, 9.65, 10.65, MEM_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -15.9, -8.1, 0.34, 1.72, 9.82, 10.48, MEM_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -16.05, -7.95, 1.72, 1.90, 9.72, 10.58, MEM_PAL.bronzeDark, BUCKET.MATTE);
  // Bronze commemorative peace relief tablets on both sides (>= 0.028 m proud)
  b.pushQuad(BUCKET.MATTE, [-15.2, 0.62, 10.51], [-8.8, 0.62, 10.51], [-8.8, 1.48, 10.51], [-15.2, 1.48, 10.51], MEM_PAL.bronzeMid);
  b.pushQuad(BUCKET.MATTE, [-8.8, 0.62, 9.79], [-15.2, 0.62, 9.79], [-15.2, 1.48, 9.79], [-8.8, 1.48, 9.79], MEM_PAL.bronzeMid);
  // Warm low-glare bronze uplight strip along south base of memorial wall
  addBox(b, -15.2, -8.8, 0.34, 0.44, 10.48, 10.63, MEM_PAL.bronzeDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-15.0, 0.46, 10.61], [-9.0, 0.46, 10.61], [-9.0, 0.46, 10.50], [-15.0, 0.46, 10.50], MEM_PAL.glowWarm);

  // 2) Modern Border Peace Observatory Hall (x: -14.2..+6.2, z: -8.2..+4.2, cx = -4.0, cz = -2.0)
  const oCx = -4.0;
  // Granite entry podium & south ceremonial stairs
  addBox(b, -14.2, 6.2, 0.0, 1.15, -7.0, 4.2, MEM_PAL.graniteMid, BUCKET.MATTE);
  addGraniteStairs(b, { cx: oCx, zStart: 4.20, y0: 0.0, yTop: 1.15, width: 6.4, steps: 4, run: 1.65, dirZ: 1 });

  // Lower Exhibition Base Story (y = 1.15..5.20)
  addBox(b, -13.6, 5.6, 1.15, 5.20, -6.6, 3.8, MEM_PAL.concreteWhite, BUCKET.MATTE);
  // South entry architectural portico canopy & warm glowing atrium entrance (+Z face at z = 3.83)
  addBox(b, -8.4, 0.4, 4.65, 5.15, 3.80, 5.35, MEM_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  b.pushQuad(BUCKET.GLOW, [-7.8, 4.62, 3.98], [-0.2, 4.62, 3.98], [-0.2, 4.62, 5.15], [-7.8, 4.62, 5.15], MEM_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-7.6, 1.35, 3.83], [-0.4, 1.35, 3.83], [-0.4, 4.45, 3.83], [-7.6, 4.45, 3.83], MEM_PAL.glowSoft);
  // Grounded dark steel entrance mullions anchored to podium (1.15), canopy soffit (4.65), and wall (z = 3.76..3.94)
  for (const mx of [-5.8, -4.0, -2.2]) {
    addPillar(b, mx - 0.08, mx + 0.08, 1.15, 4.65, 3.76, 3.94, MEM_PAL.steelDark, BUCKET.MATTE);
  }
  // Flanking ground-floor exhibition glass bays on south facade (+Z at z = 3.83)
  for (const [wx0, wx1] of [[-12.6, -9.2], [1.2, 4.6]]) {
    b.pushQuad(BUCKET.MATTE, [wx0, 1.75, 3.83], [wx1, 1.75, 3.83], [wx1, 4.35, 3.83], [wx0, 4.35, 3.83], MEM_PAL.glassMid);
  }

  // Panoramic Sloped North-Facing (-Z) Viewing Hall (y = 5.20..10.20)
  // Cantilevers outward toward north (-Z) from z = -6.6 at y = 5.20 to z = -8.2 at y = 10.20!
  const hX0 = -14.2;
  const hX1 = 6.2;
  const hY0 = 5.20;
  const hY1 = 10.20;
  const zS = 3.80;
  const zN0 = -6.60;
  const zN1 = -8.20;
  // South vertical wall (+Z outward CCW)
  b.pushQuad(BUCKET.MATTE, [hX0, hY0, zS], [hX1, hY0, zS], [hX1, hY1, zS], [hX0, hY1, zS], MEM_PAL.concreteWhite);
  // North sloped wall (-Z/-Y outward CCW: bottom-east -> bottom-west -> top-west -> top-east)
  b.pushQuad(BUCKET.MATTE, [hX1, hY0, zN0], [hX0, hY0, zN0], [hX0, hY1, zN1], [hX1, hY1, zN1], MEM_PAL.steelDark);
  // East sloped trapezoid (+X outward CCW)
  b.pushQuad(BUCKET.MATTE, [hX1, hY0, zS], [hX1, hY0, zN0], [hX1, hY1, zN1], [hX1, hY1, zS], MEM_PAL.concreteLight);
  // West sloped trapezoid (-X outward CCW)
  b.pushQuad(BUCKET.MATTE, [hX0, hY0, zN0], [hX0, hY0, zS], [hX0, hY1, zS], [hX0, hY1, zN1], MEM_PAL.concreteLight);
  // Top roof slab (+Y outward CCW) & underside soffit (-Y outward CCW)
  b.pushQuad(BUCKET.MATTE, [hX0, hY1, zS], [hX1, hY1, zS], [hX1, hY1, zN1], [hX0, hY1, zN1], MEM_PAL.concreteMid);
  b.pushQuad(BUCKET.MATTE, [hX0, hY0, zN0], [hX1, hY0, zN0], [hX1, hY0, zS], [hX0, hY0, zS], MEM_PAL.steelMid);

  // Sloped Panoramic North Viewing Glazing + Warm Interior Gallery Band
  // Outward unit normal of north sloped face: dz = -1.6, dy = 5.0 -> n = (0, -0.3048, -0.9524)
  const nNy = -0.3048;
  const nNz = -0.9524;
  const slopeZ = (y) => zN0 + ((y - hY0) / (hY1 - hY0)) * (zN1 - zN0);
  const offPt = (x, y, dist) => [x, y + nNy * dist, slopeZ(y) + nNz * dist];
  // 5 tall sloped cobalt-sky glass viewing bays + glowing upper panorama header band
  for (let i = 0; i < 5; i++) {
    const gx0 = hX0 + 0.70 + i * 3.85;
    const gx1 = gx0 + 3.45;
    const isLit = i === 1 || i === 2 || i === 3;
    b.pushQuad(
      isLit ? BUCKET.GLOW : BUCKET.MATTE,
      offPt(gx1, 5.75, 0.04),
      offPt(gx0, 5.75, 0.04),
      offPt(gx0, 9.55, 0.04),
      offPt(gx1, 9.55, 0.04),
      isLit ? MEM_PAL.glowSoft : MEM_PAL.glassSky
    );
    // Crisp dark steel slanted mullion rib between panes (+0.075 m proud)
    if (i < 4) {
      const mx = gx1 + 0.20;
      addStrut(b, offPt(mx, 5.35, 0.08), offPt(mx, 9.95, 0.08), 0.11, MEM_PAL.steelLight, BUCKET.MATTE);
    }
  }
  // Upper story south, east, and west horizontal ribbon windows (offset >= 0.03 m proud)
  b.pushQuad(BUCKET.MATTE, [hX0 + 1.2, 6.20, zS + 0.035], [hX1 - 1.2, 6.20, zS + 0.035], [hX1 - 1.2, 8.95, zS + 0.035], [hX0 + 1.2, 8.95, zS + 0.035], MEM_PAL.glassMid);
  b.pushQuad(BUCKET.MATTE, [hX1 + 0.035, 6.20, 2.2], [hX1 + 0.035, 6.20, -5.6], [hX1 + 0.035, 8.95, -5.6], [hX1 + 0.035, 8.95, 2.2], MEM_PAL.glassSky);
  b.pushQuad(BUCKET.MATTE, [hX0 - 0.035, 6.20, -5.6], [hX0 - 0.035, 6.20, 2.2], [hX0 - 0.035, 8.95, 2.2], [hX0 - 0.035, 8.95, -5.6], MEM_PAL.glassSky);
  // Crisp white roofline parapet fascia collar
  addBox(b, hX0 - 0.16, hX1 + 0.16, hY1 - 0.12, hY1 + 0.34, zN1 - 0.14, zS + 0.14, MEM_PAL.concreteWhite, BUCKET.MATTE);

  // 3) Semicircular Rooftop Lookout Terrace (y = 10.74, cx = -4.0, cz = -2.2) + Twin Telescopes
  const tCz = -2.2;
  const deckY = 10.74;
  // Circular terrace floor plinth rising 0.20 m cleanly above parapet slab (y = 10.54..10.74)
  addPolyFrustum(b, { cx: oCx, cz: tCz, y0: hY1 + 0.34, y1: deckY, r0: 5.55, r1: 5.55, sides: 12, hex: MEM_PAL.graniteBright });
  // Solid semicircular north-facing balustrade wall (angles from -PI to 0 -> -Z north half, 8 thick segments)
  const balSegs = 8;
  const rIn = 5.05;
  const rOut = 5.48;
  const balY0 = deckY;
  const balY1 = deckY + 1.08;
  for (let i = 0; i < balSegs; i++) {
    // Sweep angle a from PI (west) through 1.5*PI (north, -Z) to 2*PI (east)
    const a0 = Math.PI + (i / balSegs) * Math.PI;
    const a1 = Math.PI + ((i + 1) / balSegs) * Math.PI;
    const o0 = [oCx + Math.cos(a0) * rOut, balY0, tCz + Math.sin(a0) * rOut];
    const o1 = [oCx + Math.cos(a1) * rOut, balY0, tCz + Math.sin(a1) * rOut];
    const o1T = [o1[0], balY1, o1[2]];
    const o0T = [o0[0], balY1, o0[2]];
    const i0 = [oCx + Math.cos(a0) * rIn, balY0, tCz + Math.sin(a0) * rIn];
    const i1 = [oCx + Math.cos(a1) * rIn, balY0, tCz + Math.sin(a1) * rIn];
    const i1T = [i1[0], balY1, i1[2]];
    const i0T = [i0[0], balY1, i0[2]];
    // Outer wall (+radial outward CCW: o1 -> o0 -> o0T -> o1T)
    b.pushQuad(BUCKET.MATTE, o1, o0, o0T, o1T, MEM_PAL.concreteWhite);
    // Inner wall (-radial inward toward center CCW: i0 -> i1 -> i1T -> i0T)
    b.pushQuad(BUCKET.MATTE, i0, i1, i1T, i0T, MEM_PAL.concreteLight);
    // Top cap (+Y outward CCW: o1T -> o0T -> i0T -> i1T)
    b.pushQuad(BUCKET.MATTE, o1T, o0T, i0T, i1T, MEM_PAL.steelDark);
    if (i === 0) {
      b.pushQuad(BUCKET.MATTE, o0, i0, i0T, o0T, MEM_PAL.concreteMid);
    }
    if (i === balSegs - 1) {
      b.pushQuad(BUCKET.MATTE, i1, o1, o1T, i1T, MEM_PAL.concreteMid);
    }
  }
  // Twin Grounded Sightseeing Telescope Stations overlooking the northern DMZ horizon (-Z)
  for (const tx of [oCx - 2.25, oCx + 2.25]) {
    const tz = tCz - 4.10;
    addPolyFrustum(b, { cx: tx, cz: tz, y0: deckY, y1: deckY + 0.16, r0: 0.34, r1: 0.28, sides: 6, hex: MEM_PAL.steelDark });
    addPolyFrustum(b, { cx: tx, cz: tz, y0: deckY + 0.16, y1: deckY + 1.48, r0: 0.10, r1: 0.08, sides: 6, hex: MEM_PAL.steelLight, capTop: true });
    // Binocular head housing pointing north (-Z), cleanly supported on top of pedestal
    addBox(b, tx - 0.24, tx + 0.24, deckY + 1.48, deckY + 1.78, tz - 0.42, tz + 0.28, MEM_PAL.steelBright, BUCKET.MATTE);
    addBox(b, tx - 0.18, tx + 0.18, deckY + 1.54, deckY + 1.72, tz - 0.54, tz - 0.42, MEM_PAL.steelDark, BUCKET.MATTE);
  }

  // 4) Symbolic Sweeping Curved Peace Roof Fin & Beacon Crown Tower (peaking cleanly at 18.50 m!)
  // Twin inclined steel arch supports rising from south terrace edge to curved wing fin
  for (const sx of [-1, 1]) {
    addStrut(b, [oCx + sx * 5.2, deckY, tCz + 3.2], [oCx + sx * 4.4, 15.20, tCz + 0.4], 0.28, MEM_PAL.steelMid, BUCKET.MATTE);
    addStrut(b, [oCx + sx * 5.2, deckY, tCz - 0.8], [oCx + sx * 4.4, 15.20, tCz + 0.4], 0.24, MEM_PAL.steelLight, BUCKET.MATTE);
  }
  // Closed 6-station sweeping symbolic curved peace-wing canopy fin spanning X = -10.8..+2.8
  const finStations = [
    { x: oCx - 6.8, yBot: 14.30, yTop: 14.78 },
    { x: oCx - 4.2, yBot: 15.45, yTop: 16.05 },
    { x: oCx - 1.5, yBot: 16.25, yTop: 16.90 },
    { x: oCx,       yBot: 16.45, yTop: 17.12 },
    { x: oCx + 1.5, yBot: 16.25, yTop: 16.90 },
    { x: oCx + 4.2, yBot: 15.45, yTop: 16.05 },
    { x: oCx + 6.8, yBot: 14.30, yTop: 14.78 },
  ];
  const fz0 = tCz - 2.40;
  const fz1 = tCz + 2.60;
  for (let i = 0; i < finStations.length - 1; i++) {
    const a = finStations[i];
    const c = finStations[i + 1];
    // Top roof (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yTop, fz1], [c.x, c.yTop, fz1], [c.x, c.yTop, fz0], [a.x, a.yTop, fz0], MEM_PAL.concreteWhite);
    // Underside soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yBot, fz0], [c.x, c.yBot, fz0], [c.x, c.yBot, fz1], [a.x, a.yBot, fz1], MEM_PAL.concreteLight);
    // South fascia (+Z outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yBot, fz1], [c.x, c.yBot, fz1], [c.x, c.yTop, fz1], [a.x, a.yTop, fz1], MEM_PAL.steelMid);
    // North fascia (-Z outward CCW)
    b.pushQuad(BUCKET.MATTE, [c.x, c.yBot, fz0], [a.x, a.yBot, fz0], [a.x, a.yTop, fz0], [c.x, c.yTop, fz0], MEM_PAL.steelMid);
  }
  const f0 = finStations[0];
  const fL = finStations[finStations.length - 1];
  // West (-X) & East (+X) closed fin end caps
  b.pushQuad(BUCKET.MATTE, [f0.x, f0.yBot, fz0], [f0.x, f0.yBot, fz1], [f0.x, f0.yTop, fz1], [f0.x, f0.yTop, fz0], MEM_PAL.steelDark);
  b.pushQuad(BUCKET.MATTE, [fL.x, fL.yBot, fz1], [fL.x, fL.yBot, fz0], [fL.x, fL.yTop, fz0], [fL.x, fL.yTop, fz1], MEM_PAL.steelDark);

  // Central Peace Beacon Core Tower rising cleanly from terrace through roof fin to exact 18.50 m
  addPolyFrustum(b, { cx: oCx, cz: tCz + 0.1, y0: deckY, y1: 16.55, r0: 1.55, r1: 1.25, sides: 8, hex: MEM_PAL.concreteWhite, altHex: MEM_PAL.concreteLight, capTop: false });
  addPolyFrustum(b, { cx: oCx, cz: tCz + 0.1, y0: 16.55, y1: 17.65, r0: 1.22, r1: 1.18, sides: 8, hex: MEM_PAL.glowBeacon, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: oCx, cz: tCz + 0.1, y0: 17.65, y1: 18.08, r0: 1.38, r1: 0.72, sides: 8, hex: MEM_PAL.steelDark, capTop: true });
  addPolyFrustum(b, { cx: oCx, cz: tCz + 0.1, y0: 18.08, y1: 18.50, r0: 0.22, r1: 0.05, sides: 6, hex: MEM_PAL.steelBright, capTop: true });

  // 5) Adjacent Traditional Wooden Peace Bell Pavilion (Pyeonghwa Jonggak, East Wing cx = 13.0, cz = -1.0, h = 9.50 m)
  const bCx = 13.0;
  const bCz = -1.0;
  const bPodY = 1.15;
  addBox(b, bCx - 3.3, bCx + 3.3, 0.0, bPodY - 0.16, bCz - 3.3, bCz + 3.3, MEM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, bCx - 3.42, bCx + 3.42, bPodY - 0.16, bPodY, bCz - 3.42, bCz + 3.42, MEM_PAL.graniteBright, BUCKET.MATTE);
  addGraniteStairs(b, { cx: bCx, zStart: bCz + 3.42, y0: 0.0, yTop: bPodY, width: 2.6, steps: 4, run: 1.35, dirZ: 1 });

  // Crimson pavilion columns (4 corners + 4 mid-span piers) & low perimeter wooden railings
  const bColTop = 4.75;
  for (const sx of [-2.65, 0.0, 2.65]) {
    for (const sz of [-2.65, 2.65]) {
      if (sx === 0 && sz > 0) continue; // Keep south front entrance open
      addBox(b, bCx + sx - 0.26, bCx + sx + 0.26, bPodY, bPodY + 0.26, bCz + sz - 0.26, bCz + sz + 0.26, MEM_PAL.graniteBright, BUCKET.MATTE);
      addPolyFrustum(b, { cx: bCx + sx, cz: bCz + sz, y0: bPodY + 0.26, y1: bColTop, r0: 0.18, r1: 0.16, sides: 6, hex: MEM_PAL.woodCrimson, capTop: false });
    }
  }
  for (const sx of [-2.65, 2.65]) {
    addBox(b, bCx + sx - 0.26, bCx + sx + 0.26, bPodY, bPodY + 0.26, bCz - 0.26, bCz + 0.26, MEM_PAL.graniteBright, BUCKET.MATTE);
    addPolyFrustum(b, { cx: bCx + sx, cz: bCz, y0: bPodY + 0.26, y1: bColTop, r0: 0.18, r1: 0.16, sides: 6, hex: MEM_PAL.woodCrimson, capTop: false });
  }
  // Low protective railings on west, east, and north bays
  addBox(b, bCx - 2.65, bCx + 2.65, bPodY + 0.72, bPodY + 0.88, bCz - 2.74, bCz - 2.56, MEM_PAL.woodDeep, BUCKET.MATTE);
  addBox(b, bCx - 2.74, bCx - 2.56, bPodY + 0.72, bPodY + 0.88, bCz - 2.55, bCz + 2.55, MEM_PAL.woodDeep, BUCKET.MATTE);
  addBox(b, bCx + 2.56, bCx + 2.74, bPodY + 0.72, bPodY + 0.88, bCz - 2.55, bCz + 2.55, MEM_PAL.woodDeep, BUCKET.MATTE);

  // Heavy Timber Overhead Bell Cross-Beam & Closed Solid Suspended Bronze Peace Bell (0 floating / 0 open-bowl backfaces!)
  addBox(b, bCx - 2.85, bCx + 2.85, 4.46, 4.82, bCz - 0.26, bCz + 0.26, MEM_PAL.woodDeep, BUCKET.MATTE, { bottom: true });
  // Forged iron bell hanger rod & dragon-loop crown firmly attached to timber cross-beam
  addPolyFrustum(b, { cx: bCx, cz: bCz, y0: 3.68, y1: 4.50, r0: 0.14, r1: 0.12, sides: 6, hex: MEM_PAL.steelDark, capTop: false });
  // Closed solid bronze bell body (3 stacked frustums, capTop on crown, capBot: true on bottom rim!)
  addPolyFrustum(b, { cx: bCx, cz: bCz, y0: 3.36, y1: 3.70, r0: 0.56, r1: 0.34, sides: 8, hex: MEM_PAL.bronzePatina, altHex: MEM_PAL.bronzeDark, capTop: true });
  addPolyFrustum(b, { cx: bCx, cz: bCz, y0: 2.38, y1: 3.36, r0: 0.72, r1: 0.56, sides: 8, hex: MEM_PAL.bronzePatina, altHex: MEM_PAL.bronzeMid, capTop: false });
  addPolyFrustum(b, { cx: bCx, cz: bCz, y0: 1.88, y1: 2.38, r0: 0.84, r1: 0.72, sides: 8, hex: MEM_PAL.bronzeDark, altHex: MEM_PAL.bronzeGold, capTop: false, capBot: true });
  // Suspended wooden bell striker log (dangmok) hanging cleanly from beam via twin vertical rods
  addStrut(b, [bCx - 1.95, 4.48, bCz], [bCx - 1.95, 2.32, bCz], 0.035, MEM_PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [bCx - 1.25, 4.48, bCz], [bCx - 1.25, 2.32, bCz], 0.035, MEM_PAL.steelDark, BUCKET.MATTE);
  addStrut(b, [bCx - 2.25, 2.28, bCz], [bCx - 0.98, 2.28, bCz], 0.12, MEM_PAL.maruMid, BUCKET.MATTE);

  // Dancheong frieze + sweeping Paljak-jibung giwa roof over Peace Bell Pavilion (peaking at 9.50 m)
  addDancheongBand(b, {
    cx: bCx, cz: bCz, halfX: 2.80, halfZ: 2.80, y0: bColTop, height: 0.65,
    dapoCountX: 3, dapoCountZ: 3, plaque: null,
  });
  addPaljakRoof(b, {
    cx: bCx, cz: bCz,
    eaveX: 4.10, eaveZ: 3.95, ridgeX: 2.15,
    eaveH: 5.36, ridgeH: 8.80, topH: 9.50,
    eaveLift: 0.42, ridgeLift: 0.18, xSegs: 2, zSegs: 2,
    addGlow: true, glowHex: MEM_PAL.glowWarm,
  });

  // 6) Grounded Mountain Pines & Warm Granite-and-Bronze Plaza Lamp Bollards
  addMemorialPine(b, { x: -16.0, z: 5.2, y: 0.0, scale: 0.94, leanX: 0.34, leanZ: 0.20, seed: 9811, withCurb: true });
  addMemorialPine(b, { x: 16.0, z: 9.2, y: 0.0, scale: 0.90, leanX: -0.32, leanZ: 0.22, seed: 9829, withCurb: true });
  for (const [lx, lz] of [[-6.8, 11.4], [-1.2, 11.4], [5.8, 9.6], [11.6, 9.6]]) {
    addMemorialBollard(b, { x: lx, z: lz, y: 0.0 });
  }

  return b;
}

// ============================================================================
// Archetype 3: History / Independence Memorial Hall & Monument Square
// (44.0 x 30.0 x 17.50 m, deep granite forecourt skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildHistoryMemorialHall() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.12 },
    emissive: [0.95, 0.80, 0.42],
    seed: 9901,
  });

  // 1) Deep Stepped Granite Monument Square Skirt (44.0 x 30.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: MEM_PAL.graniteLight,
    sideHex: MEM_PAL.graniteDark,
    copingHex: MEM_PAL.graniteBright,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Wide axial granite ceremonial forecourt runner & non-overlapping dark trim bands (+0.024 m proud)
  b.pushQuad(BUCKET.MATTE, [-5.2, 0.024, 14.0], [5.2, 0.024, 14.0], [5.2, 0.024, 2.2], [-5.2, 0.024, 2.2], MEM_PAL.graniteBright);
  b.pushQuad(BUCKET.MATTE, [-5.85, 0.024, 14.0], [-5.28, 0.024, 14.0], [-5.28, 0.024, 2.2], [-5.85, 0.024, 2.2], MEM_PAL.graniteDark);
  b.pushQuad(BUCKET.MATTE, [5.28, 0.024, 14.0], [5.85, 0.024, 14.0], [5.85, 0.024, 2.2], [5.28, 0.024, 2.2], MEM_PAL.graniteDark);

  // 2) Monumental Modern-Traditional Korean Memorial Hall (x: -17.8..+17.8, z: -10.8..+2.2, roof apex 15.50 m)
  const hZ = -4.2;
  const podY = 1.60;
  // Grand 2-tier white granite stylobate podium
  addBox(b, -17.8, 17.8, 0.0, 0.56, -10.8, 2.2, MEM_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -17.2, 17.2, 0.56, podY - 0.16, -10.4, 1.8, MEM_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -17.4, 17.4, podY - 0.16, podY, -10.6, 2.0, MEM_PAL.graniteBright, BUCKET.MATTE);
  // Monumental central ceremonial staircase on south (+Z) forecourt
  addGraniteStairs(b, { cx: 0, zStart: 2.20, y0: 0.0, yTop: podY, width: 11.6, steps: 6, run: 2.35, dirZ: 1 });

  // Recessed Memorial Exhibition Hall Core (x: -14.6..+14.6, z: -9.5..-0.2, y: 1.60..9.25)
  const colTop = 9.25;
  addBox(b, -14.6, 14.6, podY, colTop, -9.5, -0.2, MEM_PAL.graniteMid, BUCKET.MATTE);
  // Central bronze-and-glass ceremonial grand lobby portal (offset >= 0.03 m proud on +Z face z = -0.2)
  b.pushQuad(BUCKET.MATTE, [-4.8, podY + 0.05, -0.17], [4.8, podY + 0.05, -0.17], [4.8, 7.65, -0.17], [-4.8, 7.65, -0.17], MEM_PAL.bronzeDark);
  b.pushQuad(BUCKET.GLOW, [-4.3, podY + 0.35, -0.14], [4.3, podY + 0.35, -0.14], [4.3, 7.35, -0.14], [-4.3, 7.35, -0.14], MEM_PAL.glowWarm);
  for (const mx of [-2.2, 0.0, 2.2]) {
    addPillar(b, mx - 0.10, mx + 0.10, podY, colTop, -0.24, -0.04, MEM_PAL.bronzeMid, BUCKET.MATTE);
  }
  // Flanking tall frosted-glass exhibition windows along south front and north rear (offset >= 0.03 m proud)
  for (const wx of [-11.4, -7.8, 7.8, 11.4]) {
    b.pushQuad(BUCKET.GLOW, [wx - 1.15, podY + 1.15, -0.17], [wx + 1.15, podY + 1.15, -0.17], [wx + 1.15, 7.45, -0.17], [wx - 1.15, 7.45, -0.17], MEM_PAL.glowSoft);
    b.pushQuad(BUCKET.MATTE, [wx + 1.15, podY + 1.45, -9.53], [wx - 1.15, podY + 1.45, -9.53], [wx - 1.15, 7.25, -9.53], [wx + 1.15, 7.25, -9.53], MEM_PAL.glassMid);
  }

  // Towering 8-Column Granite Colonnade Portico (z = +1.42) + Side Return Piers + Grounded Colonnade Uplights
  for (let i = 0; i < 8; i++) {
    const cx = -16.1 + (i / 7) * 32.2;
    // Column plinth base, monolithic fluted granite shaft, and bold granite capital
    addBox(b, cx - 0.56, cx + 0.56, podY, podY + 0.42, 0.86, 1.98, MEM_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, cx - 0.44, cx + 0.44, podY + 0.42, colTop - 0.36, 0.98, 1.86, MEM_PAL.graniteBright, BUCKET.MATTE);
    addBox(b, cx - 0.58, cx + 0.58, colTop - 0.36, colTop, 0.84, 2.00, MEM_PAL.graniteLight, BUCKET.MATTE);
    // Grounded bronze colonnade uplight fixture resting cleanly on plinth front edge
    addBox(b, cx - 0.24, cx + 0.24, podY, podY + 0.20, 1.98, 2.24, MEM_PAL.bronzeDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [cx - 0.18, podY + 0.22, 2.20], [cx + 0.18, podY + 0.22, 2.20], [cx + 0.18, podY + 0.22, 2.02], [cx - 0.18, podY + 0.22, 2.02], MEM_PAL.glowWarm);
  }
  // East & west side colonnade piers + rear corner piers
  for (const sx of [-16.1, 16.1]) {
    for (const pz of [-2.4, -6.2, -9.8]) {
      addBox(b, sx - 0.44, sx + 0.44, podY, colTop, pz - 0.44, pz + 0.44, MEM_PAL.graniteBright, BUCKET.MATTE);
    }
  }
  // Bold horizontal granite entablature & dark-bronze roof fascia beam supporting the overhanging gable roof
  addBox(b, -17.0, 17.0, colTop, 10.12, -10.35, 2.15, MEM_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -16.6, 16.6, 9.88, 10.18, 2.15, 2.26, MEM_PAL.bronzeDark, BUCKET.MATTE);

  // Sweeping Monumental Curved Bronze-Slate Gabled Roof (addMatbaeRoof overhang peaking cleanly at 15.50 m)
  addMatbaeRoof(b, {
    cx: 0, cz: hZ,
    ridgeHalf: 19.4, slopeHalf: 8.6,
    eaveH: 10.05, ridgeH: 14.78, topH: 15.50,
    axis: 'x', ridgeLift: 0.34, eaveLift: 0.56, rSegs: 4, sSegs: 2,
    tileHexA: MEM_PAL.bronzeTileA, tileHexB: MEM_PAL.bronzeTileB,
    gableHex: MEM_PAL.graniteLight,
    addGlow: true, glowHex: MEM_PAL.glowSoft, addJapsang: false,
  });

  // 3) Twin Vertical 17.50 m Granite Monument Obelisks on the Forecourt Axis (x: -2.7..+2.7, z: 8.1..12.4)
  const mZ = 10.25;
  // Stepped granite monument pedestal dais
  addBox(b, -2.70, 2.70, 0.024, 0.56, mZ - 2.15, mZ + 2.15, MEM_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -2.25, 2.25, 0.56, 1.38, mZ - 1.72, mZ + 1.72, MEM_PAL.graniteBright, BUCKET.MATTE);
  // Bronze commemorative inscription plates on south (+Z) and north (-Z) pedestal faces (>= 0.028 m proud)
  b.pushQuad(BUCKET.MATTE, [-1.55, 0.72, mZ + 1.75], [1.55, 0.72, mZ + 1.75], [1.55, 1.24, mZ + 1.75], [-1.55, 1.24, mZ + 1.75], MEM_PAL.bronzeDark);
  b.pushQuad(BUCKET.MATTE, [1.55, 0.72, mZ - 1.75], [-1.55, 0.72, mZ - 1.75], [-1.55, 1.24, mZ - 1.75], [1.55, 1.24, mZ - 1.75], MEM_PAL.bronzeDark);

  // Twin soaring tapered granite obelisk spires reaching exact 17.50 m
  for (const sx of [-1, 1]) {
    const ox = sx * 1.15;
    addTaperedBox(
      b,
      ox - 0.72, ox + 0.72, mZ - 0.86, mZ + 0.86,
      ox - 0.34, ox + 0.34, mZ - 0.42, mZ + 0.42,
      1.38, 16.45,
      MEM_PAL.graniteBright, true, BUCKET.MATTE
    );
    // Crisp pyramidal granite obelisk spire tip reaching 17.50 m
    addTaperedBox(
      b,
      ox - 0.34, ox + 0.34, mZ - 0.42, mZ + 0.42,
      ox - 0.04, ox + 0.04, mZ - 0.05, mZ + 0.05,
      16.45, 17.50,
      MEM_PAL.graniteLight, true, BUCKET.MATTE
    );
    // Vertical symbolic warm-gold monument light flute mounted cleanly proud on the inner facing obelisk flank
    // Inner face tapers from ox - sx*0.72 at y=1.38 to ox - sx*0.34 at y=16.45.
    // Compute exact interpolated shaft half-width + uniform 0.025 m proud offset!
    const tBot = (2.0 - 1.38) / (16.45 - 1.38);
    const tTop = (15.8 - 1.38) / (16.45 - 1.38);
    const hwBot = 0.72 + (0.34 - 0.72) * tBot;
    const hwTop = 0.72 + (0.34 - 0.72) * tTop;
    const ixBot = ox - sx * (hwBot + 0.025);
    const ixTop = ox - sx * (hwTop + 0.025);
    if (sx < 0) {
      // West obelisk inner face faces +X
      b.pushQuad(BUCKET.GLOW, [ixBot, 2.0, mZ + 0.22], [ixBot, 2.0, mZ - 0.22], [ixTop, 15.8, mZ - 0.14], [ixTop, 15.8, mZ + 0.14], MEM_PAL.glowGold);
    } else {
      // East obelisk inner face faces -X
      b.pushQuad(BUCKET.GLOW, [ixBot, 2.0, mZ - 0.22], [ixBot, 2.0, mZ + 0.22], [ixTop, 15.8, mZ + 0.14], [ixTop, 15.8, mZ - 0.14], MEM_PAL.glowGold);
    }
  }

  // 4) Flanking Low Carved Granite Relief Walls & Clean Unbranded Architectural Flagpole Masts
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -16.8 : 8.2;
    const wx1 = sx < 0 ? -8.2 : 16.8;
    addBox(b, wx0, wx1, 0.0, 0.34, 8.25, 9.45, MEM_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, wx0 + 0.22, wx1 - 0.22, 0.34, 2.20, 8.45, 9.25, MEM_PAL.graniteBright, BUCKET.MATTE);
    addBox(b, wx0 + 0.10, wx1 - 0.10, 2.20, 2.38, 8.36, 9.34, MEM_PAL.bronzeDark, BUCKET.MATTE);
    // Bronze carved relief inlay panel on front (+Z) and back (-Z), offset >= 0.028 m proud
    b.pushQuad(BUCKET.MATTE, [wx0 + 0.70, 0.68, 9.28], [wx1 - 0.70, 0.68, 9.28], [wx1 - 0.70, 1.92, 9.28], [wx0 + 0.70, 1.92, 9.28], MEM_PAL.bronzeMid);
    b.pushQuad(BUCKET.MATTE, [wx1 - 0.70, 0.68, 8.42], [wx0 + 0.70, 0.68, 8.42], [wx0 + 0.70, 1.92, 8.42], [wx1 - 0.70, 1.92, 8.42], MEM_PAL.bronzeMid);

    // Pair of clean architectural flagpole masts (no flags/brands, brushed steel + bronze finial)
    for (const fx of [sx * 11.2, sx * 14.2]) {
      const fz = 12.6;
      addPolyFrustum(b, { cx: fx, cz: fz, y0: 0.0, y1: 0.56, r0: 0.38, r1: 0.28, sides: 6, hex: MEM_PAL.graniteDark });
      addPolyFrustum(b, { cx: fx, cz: fz, y0: 0.56, y1: 11.00, r0: 0.11, r1: 0.055, sides: 6, hex: MEM_PAL.steelBright, capTop: false });
      addPolyFrustum(b, { cx: fx, cz: fz, y0: 11.00, y1: 11.28, r0: 0.12, r1: 0.04, sides: 6, hex: MEM_PAL.bronzeGold });
    }
  }

  // 5) Grounded Formal Korean Pines & Ceremonial Courtyard Park Lanterns
  addMemorialPine(b, { x: -18.8, z: 11.2, y: 0.0, scale: 0.94, leanX: 0.26, leanZ: 0.18, seed: 9911, withCurb: true });
  addMemorialPine(b, { x: 18.8, z: 11.2, y: 0.0, scale: 0.92, leanX: -0.26, leanZ: 0.18, seed: 9929, withCurb: true });
  addMemorialPine(b, { x: -18.8, z: -11.4, y: 0.0, scale: 0.90, leanX: 0.22, leanZ: -0.16, seed: 9943, withCurb: true });
  addMemorialPine(b, { x: 18.8, z: -11.4, y: 0.0, scale: 0.90, leanX: -0.22, leanZ: -0.16, seed: 9967, withCurb: true });

  for (const [lx, lz] of [[-6.5, 5.4], [6.5, 5.4], [-6.5, 12.6], [6.5, 12.6]]) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 1.0, glow: true, style: 'park' });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'national-cemetery-gate': {
    id: 'shared-kr-national-cemetery-gate',
    prefix: 'kr_mem_cemetery_gate',
    name: 'Korean National Cemetery Hyeonchungmun Gate and Ceremonial Plaza Archetype (한국 국립현충원 호국원 현충문과 참배광장 아키타입)',
    origin: [127.2995, 36.3694],
    exR: 24,
    tcR: 28,
    near: 1600,
    pre: 320,
    ev: 620,
    emissiveNight: 1.20,
    treePrefix: '기념공원 평화전망대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean national cemeteries and hogukwon memorial gates featuring a deep white granite ceremonial plaza skirt, tiered stylobate with wide central stairs, stately Hyeonchungmun gatehouse with open central walk-through portal, crimson columns, dancheong eaves frieze, paljak giwa roof, flanking granite colonnade wings, ceremonial incense altar with eternal flame pedestal, formal manicured Korean pines, and traditional stone memorial lanterns (est, approxFacade, approxDims).',
    build: buildNationalCemeteryGate,
    makeBaseColl: (h) => [
      [-19.0, -4.5, -7.5, 2.5, +h.toFixed(2)],
      [4.5, 19.0, -7.5, 2.5, +h.toFixed(2)],
      [-2.2, 2.2, 6.5, 9.5, 2.40],
    ],
  },
  'peace-observatory': {
    id: 'shared-kr-peace-observatory',
    prefix: 'kr_mem_peace_obs',
    name: 'Korean Border Peace Observatory and Peace Bell Pavilion Archetype (한국 접경 평화전망대와 평화종각 아키타입)',
    origin: [127.2468, 38.2856],
    exR: 22,
    tcR: 26,
    near: 1800,
    pre: 350,
    ev: 650,
    emissiveNight: 1.30,
    treePrefix: '기념공원 평화전망대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean border peace and unification observatories featuring a deep mountain-ridge granite and basalt skirt, modern panoramic sloped north-facing glass viewing hall, semicircular rooftop lookout terrace with twin sightseeing telescopes, symbolic sweeping curved roof fin and beacon crown, adjacent traditional wooden Peace Bell Pavilion with paljak giwa roof and suspended closed bronze peace bell, low granite peace memorial wall, grounded mountain pines, and plaza lamp bollards (est, approxFacade, approxDims).',
    build: buildPeaceObservatory,
    makeBaseColl: (h) => [
      [-14.5, 6.5, -8.5, 4.5, +h.toFixed(2)],
      [9.5, 16.5, -4.5, 2.5, 9.50],
    ],
  },
  'history-memorial-hall': {
    id: 'shared-kr-history-memorial-hall',
    prefix: 'kr_mem_history_hall',
    name: 'Korean History and Independence Memorial Hall and Monument Square Archetype (한국 역사 독립기념관 본관과 기념비 광장 아키타입)',
    origin: [127.3081, 36.7597],
    exR: 24,
    tcR: 28,
    near: 1600,
    pre: 320,
    ev: 620,
    emissiveNight: 1.25,
    treePrefix: '기념공원 평화전망대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean historical and independence memorial halls featuring a deep granite forecourt skirt, monumental hall with towering eight-column granite colonnade portico and sweeping curved bronze-slate gabled roof, wide ceremonial granite forecourt with twin soaring granite monument obelisks, flanking low carved granite relief walls, clean unbranded architectural flagpole masts, grounded formal pines, and courtyard park lanterns (est, approxFacade, approxDims).',
    build: buildHistoryMemorialHall,
    makeBaseColl: (h) => [
      [-18.0, 18.0, -11.0, 2.5, 15.50],
      [-2.8, 2.8, 8.0, 12.5, +h.toFixed(2)],
    ],
  },
};

// ============================================================================
// 18 Verified Korean Memorials, National Cemeteries & Border Peace Sites
// (7 national-cemetery-gate, 5 peace-observatory, 6 history-memorial-hall;
// outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified)
// ============================================================================

const MEMORIAL_PEACE_SITES = [
  {
    id: 'memorial-daejeon-national-cemetery',
    variant: 'national-cemetery-gate',
    name: '국립대전현충원',
    enName: 'Daejeon National Cemetery',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.3694,
    lon: 127.2995,
    scale: 1.08,
    ry: 0.0,
  },
  {
    id: 'memorial-yeongcheon-hogukwon',
    variant: 'national-cemetery-gate',
    name: '국립영천호국원',
    enName: 'Yeongcheon National Cemetery',
    gu: '경북 영천시',
    enGu: 'Yeongcheon, Gyeongbuk',
    lat: 36.01978,
    lon: 129.01941,
    scale: 1.0,
    ry: 0.2,
  },
  {
    id: 'memorial-imsil-hogukwon',
    variant: 'national-cemetery-gate',
    name: '국립임실호국원',
    enName: 'Imsil National Cemetery',
    gu: '전북 임실군',
    enGu: 'Imsil, Jeonbuk',
    lat: 35.53384,
    lon: 127.14451,
    scale: 1.0,
    ry: -0.25,
  },
  {
    id: 'memorial-icheon-hogukwon',
    variant: 'national-cemetery-gate',
    name: '국립이천호국원',
    enName: 'Icheon National Cemetery',
    gu: '경기 이천시',
    enGu: 'Icheon, Gyeonggi',
    lat: 37.14046,
    lon: 127.55639,
    scale: 1.0,
    ry: 0.15,
  },
  {
    id: 'memorial-sancheong-hogukwon',
    variant: 'national-cemetery-gate',
    name: '국립산청호국원',
    enName: 'Sancheong National Cemetery',
    gu: '경남 산청군',
    enGu: 'Sancheong, Gyeongnam',
    lat: 35.2914,
    lon: 127.9497,
    scale: 0.98,
    ry: -0.3,
  },
  {
    id: 'memorial-goesan-hogukwon',
    variant: 'national-cemetery-gate',
    name: '국립괴산호국원',
    enName: 'Goesan National Cemetery',
    gu: '충북 괴산군',
    enGu: 'Goesan, Chungbuk',
    lat: 36.7876,
    lon: 127.7689,
    scale: 0.98,
    ry: 0.25,
  },
  {
    id: 'memorial-busan-un-cemetery',
    variant: 'national-cemetery-gate',
    name: '부산 유엔기념공원',
    enName: 'UN Memorial Cemetery in Korea, Busan',
    gu: '부산 남구',
    enGu: 'Nam-gu, Busan',
    lat: 35.1266,
    lon: 129.0981,
    scale: 1.04,
    ry: 0.05,
  },
  {
    id: 'memorial-geoje-pow-park',
    variant: 'history-memorial-hall',
    name: '거제 포로수용소 유적공원',
    enName: 'Geoje POW Camp Historic Park',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.8805,
    lon: 128.6272,
    scale: 1.02,
    ry: -0.2,
  },
  {
    id: 'memorial-chilgok-dabudong',
    variant: 'history-memorial-hall',
    name: '칠곡 다부동 전적기념관',
    enName: 'Chilgok Dabudong War Memorial Museum',
    gu: '경북 칠곡군',
    enGu: 'Chilgok, Gyeongbuk',
    lat: 36.02958,
    lon: 128.45824,
    scale: 1.0,
    ry: 0.35,
  },
  {
    id: 'peace-cheorwon-observatory',
    variant: 'peace-observatory',
    name: '철원 평화전망대',
    enName: 'Cheorwon Peace Observatory',
    gu: '강원 철원군',
    enGu: 'Cheorwon, Gangwon',
    lat: 38.2856,
    lon: 127.2468,
    scale: 1.02,
    ry: 0.0,
  },
  {
    id: 'peace-ganghwa-observatory',
    variant: 'peace-observatory',
    name: '강화 평화전망대',
    enName: 'Ganghwa Peace Observatory',
    gu: '인천 강화군',
    enGu: 'Ganghwa, Incheon',
    lat: 37.82588,
    lon: 126.43325,
    scale: 1.0,
    ry: 0.1,
  },
  {
    id: 'peace-paju-imjingak',
    variant: 'peace-observatory',
    name: '파주 임진각 평화누리',
    enName: 'Paju Imjingak Pyeonghwa-Nuri Park',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.8895,
    lon: 126.7405,
    scale: 1.06,
    ry: -0.15,
  },
  {
    id: 'peace-paju-odusan',
    variant: 'peace-observatory',
    name: '파주 오두산 통일전망대',
    enName: 'Paju Odusan Unification Observatory',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.7751,
    lon: 126.6808,
    scale: 1.02,
    ry: -0.4,
  },
  {
    id: 'peace-goseong-unification',
    variant: 'peace-observatory',
    name: '고성 통일전망대',
    enName: 'Goseong Unification Observatory',
    gu: '강원 고성군',
    enGu: 'Goseong, Gangwon',
    lat: 38.58472,
    lon: 128.36828,
    scale: 1.04,
    ry: 0.2,
  },
  {
    id: 'memorial-cheonan-yugwansun',
    variant: 'history-memorial-hall',
    name: '천안 유관순열사기념관',
    enName: 'Cheonan Yu Gwan-sun Memorial Hall',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.7597,
    lon: 127.3081,
    scale: 1.0,
    ry: -0.1,
  },
  {
    id: 'memorial-yesan-yunbonggil',
    variant: 'history-memorial-hall',
    name: '예산 윤봉길의사기념관',
    enName: 'Yesan Yun Bong-gil Memorial Hall',
    gu: '충남 예산군',
    enGu: 'Yesan, Chungnam',
    lat: 36.68262,
    lon: 126.65912,
    scale: 1.0,
    ry: 0.25,
  },
  {
    id: 'memorial-tongyeong-hansan',
    variant: 'history-memorial-hall',
    name: '통영 한산대첩광장',
    enName: 'Tongyeong Hansan Victory Square',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.84294,
    lon: 128.44039,
    scale: 1.02,
    ry: -0.3,
  },
  {
    id: 'memorial-haenam-myeongnyang',
    variant: 'history-memorial-hall',
    name: '해남 우수영 명량대첩기념공원',
    enName: 'Haenam Usuyeong Myeongnyang Victory Memorial Park',
    gu: '전남 해남군',
    enGu: 'Haenam, Jeonnam',
    lat: 34.5736,
    lon: 126.30725,
    scale: 1.04,
    ry: 0.45,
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
  const ownIds = new Set(MEMORIAL_PEACE_SITES.map(s => s.id));
  const ownNames = new Set(MEMORIAL_PEACE_SITES.map(s => s.name));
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
  for (const s of MEMORIAL_PEACE_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" falsely triggers bell-core templeName()`);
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
      category: 'memorials-peace',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/memorials-peace.json');
  const catalogDoc = {
    catalog: 'reusable-kr-memorials-peace',
    batch: 'reusable-kr-memorials-peace',
    testFile: 'tests/reusable-kr-memorials-peace.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-memorials-peace] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-memorials-peace] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/memorials-peace.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
