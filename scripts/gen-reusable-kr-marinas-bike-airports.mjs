// Generator for 3 reusable Korean Yacht Marina, Cross-Country Bike Certification
// Center, and Regional Airport Terminal GLB archetypes plus a declarative 20-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-marina-yacht.glb
//   - public/models/heroes/shared-kr-bike-cert-center.glb
//   - public/models/heroes/shared-kr-airport-regional.glb
//   - contributions/assets/shared-kr-{marina-yacht,bike-cert-center,airport-regional}.json
//   - scripts/regional-landmarks/reusable/marinas-bike-airports.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_marinas_bike_airports';
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Shared Palette and Lean Procedural Helpers (Strict 2 Draw Calls: panel + glow)
// ============================================================================

const MBA_PAL = Object.freeze({
  // Architectural white, silver cladding & concrete
  whiteBright: '#f0f3f6',
  whitePanel: '#e4e8ec',
  silverLight: '#cfd6dc',
  concreteLight: '#d2d6da',
  concreteMid: '#afb5bc',
  concreteDark: '#828890',
  // Granite, basalt & tarmac paving
  graniteLight: '#c8c4bc',
  graniteMid: '#a4a096',
  graniteDark: '#78756e',
  basaltMid: '#5a5f66',
  basaltDark: '#42464c',
  asphaltLight: '#666c73',
  asphaltDark: '#4d5259',
  // Nautical navy, aviation blue & bikeway colors
  navyDeep: '#16304e',
  navyMid: '#214975',
  navyBright: '#2d649c',
  bikeBlue: '#2466a8',
  bikeBlueLight: '#3d82c4',
  bikeRedPath: '#a64436',
  boothRed: '#c9232c',
  boothRedDark: '#991a21',
  safetyYellow: '#d9a72a',
  safetyOrange: '#d14b2a',
  tealAccent: '#1e697d',
  // Structural steel & zinc roofs
  steelDark: '#26303a',
  steelMid: '#495766',
  steelLight: '#7c8a98',
  galvSteel: '#9ea9b4',
  roofSlate: '#34414f',
  roofSilver: '#adb7c2',
  // Glazing & harbor water (in BUCKET.MATTE for strict 2 draw calls)
  glassSky: '#4f85a3',
  glassMid: '#376885',
  glassDeep: '#24475e',
  seaDeep: '#18475e',
  seaMid: '#22607c',
  seaEdge: '#357b96',
  // Timber decks, soffits & benches
  cedarLight: '#ba854d',
  cedarMid: '#946233',
  cedarDark: '#6c4422',
  // Rubber fenders & tires
  rubberDark: '#23262a',
  // Warm night & aviation beacon glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowGlass: '#f7dc92',
  glowSoft: '#fae8b8',
  glowBeacon: '#ffcb66',
  glowRed: '#ff6e54',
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
 * Warm waterfront or plaza bollard lamp.
 */
function addLampBollard(b, { x = 0, z = 0, y = 0, height = 1.06, bodyHex = MBA_PAL.navyDeep } = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, MBA_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.086, x + 0.086, y + h - 0.24, y + h - 0.05, z - 0.086, z + 0.086, MBA_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.11, x + 0.11, y + h - 0.05, y + h, z - 0.11, z + 0.11, MBA_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Timber or granite bench.
 */
function addBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, MBA_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, MBA_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, MBA_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, MBA_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, MBA_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, MBA_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Compact raised granite planter with stylized Korean pine.
 */
function addPinePlanter(b, { x = 0, z = 0, y = 0, scale = 0.86, leanX = 0.32, leanZ = 0.15, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = 1.45 * Math.min(1, s + 0.1);
  addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, MBA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.07, x + hw + 0.07, y + 0.40, y + 0.52, z - hw - 0.07, z + hw + 0.07, MBA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.44, y + 0.54, z - hw + 0.16, z + hw - 0.16, '#485b35', BUCKET.MATTE);

  const by = y + 0.50;
  const mx = x + leanX * 0.52 * s;
  const mz = z + leanZ * 0.52 * s;
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: by, y1: by + 2.0 * s, r0: 0.22 * s, r1: 0.16 * s, sides: 4, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [mx, by + 1.8 * s, mz], [tx, by + 4.0 * s, tz], 0.13 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  const pads = [
    { dx: 0.0, dy: 4.6, dz: 0.0, rx: 2.05, ry: 0.68, rz: 1.85 },
    { dx: 1.28, dy: 3.7, dz: 0.55, rx: 1.50, ry: 0.52, rz: 1.40 },
    { dx: -1.18, dy: 3.8, dz: -0.50, rx: 1.42, ry: 0.50, rz: 1.35 },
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
      seed: seed + 17 + i * 29,
    });
  }
}

/**
 * Stylized moored white coastal sailboat (yWater = -0.56 m, bow toward -Z).
 */
function addMooredSailboat(b, { x = 0, z = 0, yWater = -0.56, scale = 1.0, mastH = 8.4, sailHex = MBA_PAL.navyMid } = {}) {
  const s = scale;
  const len = 6.2 * s;
  const halfL = len * 0.5;
  const beam = 2.05 * s;
  const halfB = beam * 0.5;
  const deckY = yWater + 0.76 * s;
  const railY = deckY + 0.12 * s;
  const bowZ = z - halfL;
  const midZ = z - 0.55 * s;
  const sternZ = z + halfL;

  // Tapered white hull aft section (midZ..sternZ) with dark navy boot-top stripe
  addTaperedBox(
    b,
    x - halfB * 0.84, x + halfB * 0.84, midZ, sternZ - 0.10 * s,
    x - halfB, x + halfB, midZ, sternZ,
    yWater - 0.02, deckY,
    MBA_PAL.whiteBright, true, BUCKET.MATTE
  );
  // Navy waterline trim band along aft hull flanks (offset +0.02 m)
  b.pushQuad(BUCKET.MATTE, [x - halfB - 0.02, yWater + 0.14 * s, midZ], [x - halfB - 0.02, yWater + 0.14 * s, sternZ - 0.04], [x - halfB - 0.02, yWater + 0.30 * s, sternZ - 0.04], [x - halfB - 0.02, yWater + 0.30 * s, midZ], MBA_PAL.navyMid);
  b.pushQuad(BUCKET.MATTE, [x + halfB + 0.02, yWater + 0.14 * s, sternZ - 0.04], [x + halfB + 0.02, yWater + 0.14 * s, midZ], [x + halfB + 0.02, yWater + 0.30 * s, midZ], [x + halfB + 0.02, yWater + 0.30 * s, sternZ - 0.04], MBA_PAL.navyMid);

  // Pointed yacht bow wedge (bowZ..midZ) with raised sheer line
  const bowTipBot = [x, yWater + 0.06 * s, bowZ + 0.25 * s];
  const bowTipTop = [x, deckY + 0.18 * s, bowZ];
  const pPortBot = [x - halfB * 0.84, yWater - 0.02, midZ];
  const pPortTop = [x - halfB, deckY, midZ];
  const pStbdBot = [x + halfB * 0.84, yWater - 0.02, midZ];
  const pStbdTop = [x + halfB, deckY, midZ];
  // Port bow side (outward -X/-Z)
  b.pushQuad(BUCKET.MATTE, bowTipBot, pPortBot, pPortTop, bowTipTop, MBA_PAL.whiteBright);
  // Starboard bow side (outward +X/-Z)
  b.pushQuad(BUCKET.MATTE, pStbdBot, bowTipBot, bowTipTop, pStbdTop, MBA_PAL.whiteBright);
  // Foredeck triangle (outward +Y)
  b.pushTri(BUCKET.MATTE, pPortTop, pStbdTop, bowTipTop, MBA_PAL.whitePanel);

  // Warm teak cockpit inlay deck (offset +0.02 m above deckY)
  b.pushQuad(BUCKET.MATTE, [x - halfB * 0.68, deckY + 0.02, sternZ - 0.22 * s], [x + halfB * 0.68, deckY + 0.02, sternZ - 0.22 * s], [x + halfB * 0.68, deckY + 0.02, z + 0.55 * s], [x - halfB * 0.68, deckY + 0.02, z + 0.55 * s], MBA_PAL.cedarLight);

  // Raised streamlined cabin coachroof with dark panoramic wrap window
  addTaperedBox(
    b,
    x - halfB * 0.66, x + halfB * 0.66, z - 1.35 * s, z + 0.85 * s,
    x - halfB * 0.50, x + halfB * 0.50, z - 1.05 * s, z + 0.68 * s,
    deckY, railY + 0.44 * s,
    MBA_PAL.whitePanel, true, BUCKET.MATTE
  );
  b.pushQuad(BUCKET.MATTE, [x - halfB * 0.63, deckY + 0.10 * s, z - 1.02 * s], [x - halfB * 0.63, deckY + 0.10 * s, z + 0.52 * s], [x - halfB * 0.56, deckY + 0.34 * s, z + 0.48 * s], [x - halfB * 0.56, deckY + 0.34 * s, z - 0.88 * s], MBA_PAL.glassDeep);
  b.pushQuad(BUCKET.MATTE, [x + halfB * 0.63, deckY + 0.10 * s, z + 0.52 * s], [x + halfB * 0.63, deckY + 0.10 * s, z - 1.02 * s], [x + halfB * 0.56, deckY + 0.34 * s, z - 0.88 * s], [x + halfB * 0.56, deckY + 0.34 * s, z + 0.48 * s], MBA_PAL.glassDeep);

  // Slender aluminum mast, spreader bar, horizontal boom with furled sail cover, and forestay/backstay
  const mastZ = z - 0.42 * s;
  const mastTopY = deckY + mastH * s;
  const boomY = railY + 1.15 * s;
  addPolyFrustum(b, { cx: x, cz: mastZ, y0: railY + 0.35 * s, y1: mastTopY, r0: 0.085 * s, r1: 0.05 * s, sides: 4, hex: MBA_PAL.silverLight });
  // Spreader cross-bar at 60% mast height
  const sprY = deckY + mastH * 0.58 * s;
  addBox(b, x - 0.85 * s, x + 0.85 * s, sprY - 0.03 * s, sprY + 0.03 * s, mastZ - 0.03 * s, mastZ + 0.03 * s, MBA_PAL.galvSteel, BUCKET.MATTE);
  // Horizontal boom & navy furled mainsail bag extending aft
  addBox(b, x - 0.10 * s, x + 0.10 * s, boomY, boomY + 0.24 * s, mastZ, sternZ - 0.38 * s, sailHex, BUCKET.MATTE);
  // Forestay (mast top to bow) & backstay (mast top to stern)
  addStrut(b, [x, mastTopY - 0.18 * s, mastZ], [x, deckY + 0.18 * s, bowZ + 0.10 * s], 0.028 * s, MBA_PAL.steelLight, BUCKET.MATTE);
  addStrut(b, [x, mastTopY - 0.18 * s, mastZ], [x, deckY + 0.05 * s, sternZ - 0.15 * s], 0.026 * s, MBA_PAL.steelLight, BUCKET.MATTE);
}

/**
 * Stylized parked road bike at a U-rack (compact lean struts + octagonal wheels).
 */
function addParkedBike(b, { x = 0, z = 0, y = 0, ry = 0, frameHex = MBA_PAL.boothRed } = {}) {
  const xf = makeLocalXf(x, z, ry);
  const wR = 0.32;
  const rearZ = 0.52;
  const frontZ = -0.52;
  const axleY = y + wR;
  // Front & rear slim wheels (octagonal-like wheel hubs & tire blocks via 2 crossed quads/boxes)
  for (const wz of [frontZ, rearZ]) {
    addLocalBox(b, xf, -0.04, 0.04, y + 0.02, y + wR * 2, wz - wR, wz + wR, MBA_PAL.rubberDark, BUCKET.MATTE);
    addLocalBox(b, xf, -0.052, 0.052, y + 0.10, y + wR * 2 - 0.08, wz - wR + 0.08, wz + wR - 0.08, MBA_PAL.silverLight, BUCKET.MATTE);
  }
  // Tubular diamond bike frame
  const bb = xf(0, axleY + 0.02, 0.04);
  const seatTop = xf(0, axleY + 0.62, 0.16);
  const headTop = xf(0, axleY + 0.58, -0.34);
  const rearHub = xf(0, axleY, rearZ);
  const frontHub = xf(0, axleY, frontZ);
  addStrut(b, rearHub, bb, 0.026, frameHex, BUCKET.MATTE);
  addStrut(b, rearHub, seatTop, 0.026, frameHex, BUCKET.MATTE);
  addStrut(b, bb, seatTop, 0.030, frameHex, BUCKET.MATTE);
  addStrut(b, bb, headTop, 0.032, frameHex, BUCKET.MATTE);
  addStrut(b, seatTop, headTop, 0.028, frameHex, BUCKET.MATTE);
  addStrut(b, frontHub, headTop, 0.028, MBA_PAL.steelDark, BUCKET.MATTE);
  // Saddle & handlebar
  addLocalBox(b, xf, -0.08, 0.08, axleY + 0.66, axleY + 0.72, 0.06, 0.30, MBA_PAL.rubberDark, BUCKET.MATTE);
  addLocalBox(b, xf, -0.24, 0.24, axleY + 0.60, axleY + 0.66, -0.40, -0.32, MBA_PAL.steelDark, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: Korean Coastal Yacht Marina & Clubhouse
// (46.0 x 32.0 x 14.5 m, deep seawall skirt minY = -6.0 m, unoccluded harbor basin!)
// ============================================================================
function buildMarinaYacht() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.14 },
    emissive: [0.92, 0.76, 0.40],
    seed: 9101,
  });

  // 1) Deep Seawall Plinth Skirt with topSurface: false so harbor basin & pontoons are 100% unoccluded!
  // Outer base footprint = 46.0 x 32.0 m, minY = -6.0 m.
  addTerrainPlinthSkirt(b, {
    x0: -22.4, x1: 22.4, z0: -15.4, z1: 15.4,
    topY: -0.58,
    skirtDepth: 5.42,
    topHex: MBA_PAL.graniteLight,
    sideHex: MBA_PAL.basaltMid,
    copingHex: MBA_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Recessed open harbor water basin (-Z half, z: -15.48..-1.6) in BUCKET.MATTE (strict 2 draw calls)
  b.pushQuad(BUCKET.MATTE, [-22.48, -0.58, -1.6], [22.48, -0.58, -1.6], [22.48, -0.58, -15.48], [-22.48, -0.58, -15.48], MBA_PAL.seaDeep);
  b.pushQuad(BUCKET.MATTE, [-19.0, -0.555, -2.0], [19.0, -0.555, -2.0], [19.0, -0.555, -14.8], [-19.0, -0.555, -14.8], MBA_PAL.seaMid);

  // Landward granite quay deck (+Z half, z: -1.6..+15.48) + flanking east/west breakwater jetty arms
  addBox(b, -22.48, 22.48, -0.60, 0.10, -1.6, 15.48, MBA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -19.26, 19.26, -0.55, 0.15, -1.85, -1.35, MBA_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-19.20, 0.165, -1.42], [19.20, 0.165, -1.42], [19.20, 0.165, -1.78], [-19.20, 0.165, -1.78], MBA_PAL.safetyYellow);
  // Subtle coastal promenade boardwalk strip along quay front (z: -1.2..+1.8)
  b.pushQuad(BUCKET.MATTE, [-19.2, 0.12, 1.8], [19.2, 0.12, 1.8], [19.2, 0.12, -1.2], [-19.2, 0.12, -1.2], MBA_PAL.cedarLight);
  // Flanking granite breakwater arms (west x: -22.48..-19.3, east x: +19.3..+22.48)
  addBox(b, -22.48, -19.3, -0.60, 0.16, -15.48, -1.6, MBA_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, 19.3, 22.48, -0.60, 0.16, -15.48, -1.6, MBA_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -22.50, -19.24, 0.12, 0.24, -15.50, -1.55, MBA_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 19.24, 22.50, 0.12, 0.24, -15.50, -1.55, MBA_PAL.graniteLight, BUCKET.MATTE);

  // 2) Sloped Marina Gangway Ramp, Main Floating Timber Pontoon Pier, and 3 Finger Slips
  // Fixed gangway abutment on quay edge
  addBox(b, -1.75, 1.75, -0.58, 0.22, -2.35, -1.55, MBA_PAL.concreteMid, BUCKET.MATTE);
  const gwX0 = -1.35;
  const gwX1 = 1.35;
  const gwZ0 = -2.25;
  const gwZ1 = -5.75;
  const gwY0 = 0.22;
  const gwY1 = 0.04;
  b.pushQuad(BUCKET.MATTE, [gwX0, gwY0, gwZ0], [gwX1, gwY0, gwZ0], [gwX1, gwY1, gwZ1], [gwX0, gwY1, gwZ1], MBA_PAL.galvSteel);
  b.pushQuad(BUCKET.MATTE, [gwX1, gwY0 - 0.14, gwZ0], [gwX0, gwY0 - 0.14, gwZ0], [gwX0, gwY1 - 0.14, gwZ1], [gwX1, gwY1 - 0.14, gwZ1], MBA_PAL.steelDark);
  for (const sx of [gwX0, gwX1]) {
    addStrut(b, [sx, gwY0, gwZ0], [sx, gwY1, gwZ1], 0.06, MBA_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [sx, gwY0 + 1.05, gwZ0], [sx, gwY1 + 1.05, gwZ1], 0.055, MBA_PAL.navyMid, BUCKET.MATTE);
    for (let k = 0; k <= 3; k++) {
      const t = k / 3;
      const pz = gwZ0 + (gwZ1 - gwZ0) * t;
      const py = gwY0 + (gwY1 - gwY0) * t;
      addStrut(b, [sx, py, pz], [sx, py + 1.05, pz], 0.045, MBA_PAL.steelMid, BUCKET.MATTE);
    }
  }

  // Main Timber-Decked Floating Pontoon Spine (x: -17.2..+17.2, z: -7.9..-5.6, y: -0.50..+0.04)
  addBox(b, -17.2, 17.2, -0.50, -0.14, -7.9, -5.6, MBA_PAL.navyDeep, BUCKET.MATTE, { top: false });
  addBox(b, -17.15, 17.15, -0.14, 0.04, -7.85, -5.65, MBA_PAL.cedarLight, BUCKET.MATTE);
  // Twin steel guide dolphin piles with warm marina navigation lights
  for (const dx of [-16.6, 0.0, 16.6]) {
    addPolyFrustum(b, { cx: dx, cz: -6.75, y0: -0.60, y1: 2.55, r0: 0.26, r1: 0.24, sides: 6, hex: MBA_PAL.whitePanel });
    addPolyFrustum(b, { cx: dx, cz: -6.75, y0: 2.00, y1: 2.38, r0: 0.28, r1: 0.28, sides: 6, hex: MBA_PAL.navyBright, capTop: false });
    addPolyFrustum(b, { cx: dx, cz: -6.75, y0: 2.55, y1: 2.86, r0: 0.19, r1: 0.19, sides: 6, hex: MBA_PAL.glowBeacon, bucket: BUCKET.GLOW });
  }

  // 3 Floating Timber Finger Slips projecting seaward (-Z, z: -14.2..-7.9)
  for (const fx of [-11.8, -1.6, 8.6]) {
    addBox(b, fx - 0.78, fx + 0.78, -0.50, -0.14, -14.2, -7.85, MBA_PAL.navyDeep, BUCKET.MATTE, { top: false });
    addBox(b, fx - 0.74, fx + 0.74, -0.14, 0.04, -14.15, -7.85, MBA_PAL.cedarMid, BUCKET.MATTE);
    // Slip-end shore-power & beacon pedestal
    addPillar(b, fx - 0.14, fx + 0.14, 0.04, 0.92, -13.95, -13.67, MBA_PAL.whitePanel, BUCKET.MATTE);
    addPillar(b, fx - 0.145, fx + 0.145, 0.92, 1.12, -13.96, -13.66, MBA_PAL.glowWarm, BUCKET.GLOW);
    addBox(b, fx - 0.17, fx + 0.17, 1.12, 1.18, -13.98, -13.64, MBA_PAL.navyDeep, BUCKET.MATTE);
    // Dark rubber side fenders on each finger slip
    addBox(b, fx - 0.86, fx - 0.76, -0.34, 0.02, -12.6, -9.2, MBA_PAL.rubberDark, BUCKET.MATTE);
    addBox(b, fx + 0.76, fx + 0.86, -0.34, 0.02, -12.6, -9.2, MBA_PAL.rubberDark, BUCKET.MATTE);
  }

  // 3) 4 Stylized White Moored Sailboats in the 4 Marina Berths
  addMooredSailboat(b, { x: -15.4, z: -11.3, yWater: -0.55, scale: 0.96, mastH: 8.1, sailHex: MBA_PAL.navyMid });
  addMooredSailboat(b, { x: -6.7,  z: -11.4, yWater: -0.55, scale: 1.04, mastH: 8.9, sailHex: MBA_PAL.tealAccent });
  addMooredSailboat(b, { x: 3.5,   z: -11.2, yWater: -0.55, scale: 1.00, mastH: 8.5, sailHex: MBA_PAL.navyBright });
  addMooredSailboat(b, { x: 13.7,  z: -11.5, yWater: -0.55, scale: 0.94, mastH: 7.9, sailHex: MBA_PAL.navyDeep });

  // 4) 2-Story White-and-Navy Nautical Yacht Clubhouse (x: -17.2..+4.2, z: +2.0..+12.8)
  const podY = 0.44;
  const midY = 4.85;
  const topY = 9.05;
  addBox(b, -17.5, 4.5, 0.08, podY, 1.8, 13.0, MBA_PAL.graniteMid, BUCKET.MATTE);
  // Structural white composite flank cores
  addBox(b, -17.2, -14.8, podY, topY, 2.0, 12.8, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, 1.8, 4.2, podY, topY, 2.0, 12.8, MBA_PAL.whiteBright, BUCKET.MATTE);
  // Floor slabs & horizontal navy nautical fascia bands
  addBox(b, -14.9, 1.9, podY, podY + 0.36, 2.1, 12.6, MBA_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, -14.8, 1.8, midY - 0.22, midY + 0.28, 2.02, 12.78, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -14.8, 1.8, topY - 0.38, topY + 0.04, 2.02, 12.78, MBA_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, -17.26, 4.26, midY - 0.08, midY + 0.22, 1.94, 2.08, MBA_PAL.navyMid, BUCKET.MATTE);
  addBox(b, -17.26, 4.26, midY - 0.08, midY + 0.22, 12.74, 12.88, MBA_PAL.navyMid, BUCKET.MATTE);

  // 6 Harbor-facing (-Z) & Landward (+Z) glazed bays with warm evening clubhouse glow
  const nBays = 6;
  const bayW = (1.8 - (-14.8)) / nBays;
  for (let i = 0; i < nBays; i++) {
    const bx0 = -14.8 + i * bayW;
    const bx1 = bx0 + bayW;
    const g0 = bx0 + 0.14;
    const g1 = bx1 - 0.14;
    const lit1 = i >= 1 && i <= 4;
    const lit2 = i % 2 === 1;
    // Harbor-facing (-Z) 1F and 2F glazing (outward -Z normal)
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g1, podY + 0.38, 2.06], [g0, podY + 0.38, 2.06], [g0, midY - 0.24, 2.06], [g1, midY - 0.24, 2.06], lit1 ? MBA_PAL.glowGlass : MBA_PAL.glassSky);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g1, midY + 0.30, 2.06], [g0, midY + 0.30, 2.06], [g0, topY - 0.40, 2.06], [g1, topY - 0.40, 2.06], lit2 ? MBA_PAL.glowSoft : MBA_PAL.glassSky);
    // Landward (+Z) 1F and 2F glazing (outward +Z normal)
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g0, podY + 0.38, 12.70], [g1, podY + 0.38, 12.70], [g1, midY - 0.24, 12.70], [g0, midY - 0.24, 12.70], lit1 ? MBA_PAL.glowGlass : MBA_PAL.glassMid);
    b.pushQuad(!lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g0, midY + 0.30, 12.70], [g1, midY + 0.30, 12.70], [g1, topY - 0.40, 12.70], [g0, topY - 0.40, 12.70], !lit2 ? MBA_PAL.glowSoft : MBA_PAL.glassMid);
    // Dark steel mullions
    addPillar(b, bx0 - 0.09, bx0 + 0.09, podY, topY, 1.98, 2.14, MBA_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, bx0 - 0.09, bx0 + 0.09, podY, topY, 12.66, 12.82, MBA_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, 1.71, 1.89, podY, topY, 1.98, 2.14, MBA_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, 1.71, 1.89, podY, topY, 12.66, 12.82, MBA_PAL.steelDark, BUCKET.MATTE);

  // 2F Cantilevered Glass-Railed Harbor Viewing Deck (x: -16.8..+3.8, z: -0.3..+2.0, y: 4.65..4.95)
  addBox(b, -16.8, 3.8, 4.64, 4.94, -0.30, 2.02, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -16.7, 3.7, 4.94, 5.02, -0.22, 1.96, MBA_PAL.cedarLight, BUCKET.MATTE);
  // Glass railing along the harbor edge (z = -0.24)
  addBox(b, -16.75, 3.75, 6.02, 6.10, -0.28, -0.18, MBA_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [3.68, 5.06, -0.24], [-16.68, 5.06, -0.24], [-16.68, 6.00, -0.24], [3.68, 6.00, -0.24], MBA_PAL.glassSky);
  for (const rx of [-16.4, -11.4, -6.5, -1.6, 3.4]) {
    addPillar(b, rx - 0.14, rx + 0.14, 0.12, 4.66, -0.16, 0.12, MBA_PAL.whitePanel, BUCKET.MATTE);
    addPillar(b, rx - 0.05, rx + 0.05, 4.98, 6.06, -0.27, -0.19, MBA_PAL.steelDark, BUCKET.MATTE);
  }

  // Sweeping Sail-Curved Roof Canopy over the Clubhouse (x: -19.2..+6.2, z: -1.4..+13.8, rising to 11.4 m)
  const sailStations = [
    { z: -1.4, yBot: 10.95, yTop: 11.45 },
    { z: 1.4,  yBot: 10.35, yTop: 10.88 },
    { z: 4.8,  yBot: 9.75,  yTop: 10.28 },
    { z: 8.2,  yBot: 9.55,  yTop: 10.05 },
    { z: 11.2, yBot: 9.85,  yTop: 10.35 },
    { z: 13.8, yBot: 10.25, yTop: 10.72 },
  ];
  const rx0 = -19.2;
  const rx1 = 6.2;
  for (let i = 0; i < sailStations.length - 1; i++) {
    const a = sailStations[i];
    const c = sailStations[i + 1];
    b.pushQuad(BUCKET.MATTE, [rx0, c.yTop, c.z], [rx1, c.yTop, c.z], [rx1, a.yTop, a.z], [rx0, a.yTop, a.z], i % 2 === 0 ? MBA_PAL.whiteBright : MBA_PAL.silverLight);
    b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx1, a.yBot, a.z], [rx1, c.yBot, c.z], [rx0, c.yBot, c.z], MBA_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx0, c.yBot, c.z], [rx0, c.yTop, c.z], [rx0, a.yTop, a.z], MBA_PAL.navyMid);
    b.pushQuad(BUCKET.MATTE, [rx1, c.yBot, c.z], [rx1, a.yBot, a.z], [rx1, a.yTop, a.z], [rx1, c.yTop, c.z], MBA_PAL.navyMid);
  }
  const s0 = sailStations[0];
  const sLast = sailStations[sailStations.length - 1];
  b.pushQuad(BUCKET.MATTE, [rx1, s0.yBot, s0.z], [rx0, s0.yBot, s0.z], [rx0, s0.yTop, s0.z], [rx1, s0.yTop, s0.z], MBA_PAL.navyDeep);
  b.pushQuad(BUCKET.MATTE, [rx0, sLast.yBot, sLast.z], [rx1, sLast.yBot, sLast.z], [rx1, sLast.yTop, sLast.z], [rx0, sLast.yTop, sLast.z], MBA_PAL.navyDeep);
  // Warm linear eave LED strip offset cleanly 0.03 m outside the fascia
  b.pushQuad(BUCKET.GLOW, [rx1 - 0.6, s0.yBot + 0.14, s0.z - 0.03], [rx0 + 0.6, s0.yBot + 0.14, s0.z - 0.03], [rx0 + 0.6, s0.yBot + 0.30, s0.z - 0.03], [rx1 - 0.6, s0.yBot + 0.30, s0.z - 0.03], MBA_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [rx0 + 0.6, sLast.yBot + 0.14, sLast.z + 0.03], [rx1 - 0.6, sLast.yBot + 0.14, sLast.z + 0.03], [rx1 - 0.6, sLast.yBot + 0.30, sLast.z + 0.03], [rx0 + 0.6, sLast.yBot + 0.30, sLast.z + 0.03], MBA_PAL.glowWarm);
  // Angled steel struts tying the sail roof overhang back to the 2F facade
  for (const sx of [-16.4, -10.0, -3.5, 3.0]) {
    addStrut(b, [sx, topY - 0.4, 2.0], [sx, 10.90, -0.9], 0.11, MBA_PAL.steelLight, BUCKET.MATTE);
  }

  // Nautical Sail Fin & Harbor Beacon Mast on Clubhouse Crest (peaking cleanly at 14.50 m)
  const fmX = -6.5;
  const fmZ = 3.2;
  addTaperedBox(b, fmX - 1.4, fmX + 1.4, fmZ - 0.55, fmZ + 0.55, fmX - 0.65, fmX + 0.65, fmZ - 0.30, fmZ + 0.30, 10.35, 12.65, MBA_PAL.navyDeep, true, BUCKET.MATTE);
  addPolyFrustum(b, { cx: fmX, cz: fmZ, y0: 12.65, y1: 13.35, r0: 0.42, r1: 0.42, sides: 6, hex: MBA_PAL.glowBeacon, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: fmX, cz: fmZ, y0: 13.35, y1: 14.50, r0: 0.50, r1: 0.05, sides: 6, hex: MBA_PAL.whiteBright });

  // 5) East Harbor Office & Yacht Charter Pavilion (x: +7.6..+15.6, z: +4.0..+11.2, height 5.4 m)
  addBox(b, 7.4, 15.8, 0.10, 0.38, 3.8, 11.4, MBA_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 7.6, 15.6, 0.38, 4.45, 4.0, 11.2, MBA_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, 7.2, 16.0, 4.45, 5.15, 3.3, 11.8, MBA_PAL.navyMid, BUCKET.MATTE);
  addBox(b, 7.0, 16.2, 5.15, 5.45, 3.1, 12.0, MBA_PAL.whiteBright, BUCKET.MATTE);
  // Harbor-facing (-Z) glowing charter counter window
  b.pushQuad(BUCKET.GLOW, [14.8, 1.35, 3.97], [8.4, 1.35, 3.97], [8.4, 3.65, 3.97], [14.8, 3.65, 3.97], MBA_PAL.glowWarm);
  b.pushQuad(BUCKET.MATTE, [8.4, 1.35, 11.23], [14.8, 1.35, 11.23], [14.8, 3.65, 11.23], [8.4, 3.65, 11.23], MBA_PAL.glassSky);

  // 6) Marine Dinghy & Kayak Storage Rack Block (x: +16.6..+20.2, z: +1.8..+7.2, height 3.2 m)
  for (const rz of [2.4, 4.5, 6.6]) {
    addPillar(b, 16.8, 17.0, 0.10, 3.15, rz - 0.10, rz + 0.10, MBA_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, 19.8, 20.0, 0.10, 3.15, rz - 0.10, rz + 0.10, MBA_PAL.steelDark, BUCKET.MATTE);
    addBox(b, 16.7, 20.1, 1.35, 1.50, rz - 0.08, rz + 0.08, MBA_PAL.steelMid, BUCKET.MATTE);
    addBox(b, 16.7, 20.1, 2.55, 2.70, rz - 0.08, rz + 0.08, MBA_PAL.steelMid, BUCKET.MATTE);
  }
  // Stacked sporty dinghy hulls in safety yellow & coastal teal
  addTaperedBox(b, 17.1, 19.7, 2.0, 7.0, 17.4, 19.4, 2.3, 6.7, 1.50, 2.08, MBA_PAL.safetyYellow, true, BUCKET.MATTE);
  addTaperedBox(b, 17.1, 19.7, 2.1, 6.9, 17.4, 19.4, 2.4, 6.6, 2.70, 3.22, MBA_PAL.tealAccent, true, BUCKET.MATTE);

  // 7) Promenade Lamps, Benches, Breakwater Beacons, and Coastal Pine Planters
  for (const [bx, bz, by] of [
    [-20.8, -14.2, 0.24], [20.8, -14.2, 0.24],
    [-16.2, -0.6, 0.12], [6.4, -0.6, 0.12], [15.4, -0.6, 0.12],
    [-12.0, 14.2, 0.10], [12.0, 14.2, 0.10],
  ]) {
    addLampBollard(b, { x: bx, z: bz, y: by });
  }
  addBench(b, { x: -12.0, z: 0.6, y: 0.12, ry: Math.PI, length: 2.3, style: 'timber' });
  addBench(b, { x: 10.6, z: 0.6, y: 0.12, ry: Math.PI, length: 2.3, style: 'timber' });
  addBench(b, { x: -6.5, z: 14.1, y: 0.10, ry: 0.0, length: 2.4, style: 'granite' });
  addPinePlanter(b, { x: -20.2, z: 13.0, y: 0.10, scale: 0.85, leanX: 0.34, leanZ: 0.16, seed: 9111 });
  addPinePlanter(b, { x: 20.2, z: 13.0, y: 0.10, scale: 0.84, leanX: -0.32, leanZ: 0.18, seed: 9127 });

  return b;
}

// ============================================================================
// Archetype 2: Korean Cross-Country Bike Certification Center
// (24.0 x 18.0 x 7.5 m, deep embankment skirt minY = -5.5 m, 2 draw calls)
// ============================================================================
function buildBikeCertCenter() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.12 },
    emissive: [0.94, 0.74, 0.36],
    seed: 9201,
  });

  // 1) Deep Riverside Embankment Plinth Skirt (outer base 24.0 x 18.0 m, minY = -5.5 m)
  addTerrainPlinthSkirt(b, {
    x0: -11.45, x1: 11.45, z0: -8.45, z1: 8.45,
    topY: 0.0,
    skirtDepth: 5.5,
    topHex: MBA_PAL.graniteLight,
    sideHex: MBA_PAL.graniteDark,
    copingHex: MBA_PAL.graniteLight,
    batter: 0.55,
    courses: 3,
    topSurface: true,
  });

  // 2) Authentic Korean Cross-Country Bike Lane (+Z half, z: +2.6..+7.6)
  // Terracotta-red bikeway asphalt + royal blue edge stripe + crisp white lane borders & directional chevrons
  b.pushQuad(BUCKET.MATTE, [-11.35, 0.03, 7.6], [11.35, 0.03, 7.6], [11.35, 0.03, 3.6], [-11.35, 0.03, 3.6], MBA_PAL.bikeRedPath);
  b.pushQuad(BUCKET.MATTE, [-11.35, 0.03, 3.6], [11.35, 0.03, 3.6], [11.35, 0.03, 2.55], [-11.35, 0.03, 2.55], MBA_PAL.bikeBlue);
  // Crisp white edge lines & center dashed divider (offset +0.018 m above asphalt)
  b.pushQuad(BUCKET.MATTE, [-11.2, 0.048, 7.45], [11.2, 0.048, 7.45], [11.2, 0.048, 7.25], [-11.2, 0.048, 7.25], MBA_PAL.whiteBright);
  b.pushQuad(BUCKET.MATTE, [-11.2, 0.048, 3.72], [11.2, 0.048, 3.72], [11.2, 0.048, 3.52], [-11.2, 0.048, 3.52], MBA_PAL.whiteBright);
  // 5 Crisp white painted bike-lane directional chevrons along the red lane (z = 5.5)
  for (let i = 0; i < 5; i++) {
    const cx = -8.4 + i * 4.2;
    const zc = 5.55;
    b.pushQuad(BUCKET.MATTE, [cx - 0.55, 0.048, zc - 0.65], [cx + 0.05, 0.048, zc], [cx + 0.45, 0.048, zc], [cx - 0.15, 0.048, zc - 0.65], MBA_PAL.whiteBright);
    b.pushQuad(BUCKET.MATTE, [cx + 0.05, 0.048, zc], [cx - 0.55, 0.048, zc + 0.65], [cx - 0.15, 0.048, zc + 0.65], [cx + 0.45, 0.048, zc], MBA_PAL.whiteBright);
  }
  // Rest plaza stone paving inlay behind bike lane (z: -8.1..+2.55)
  b.pushQuad(BUCKET.MATTE, [-11.2, 0.025, 2.55], [11.2, 0.025, 2.55], [11.2, 0.025, -8.1], [-11.2, 0.025, -8.1], MBA_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-7.8, 0.04, 1.8], [9.8, 0.04, 1.8], [9.8, 0.04, -7.2], [-7.8, 0.04, -7.2], MBA_PAL.graniteMid);

  // 3) ICONIC Signature Bright-Red Classic Telephone-Booth Stamp Kiosk (x = -6.2, z = -2.2)
  const kbX = -6.2;
  const kbZ = -2.2;
  // Stepped dark granite kiosk plinth
  addBox(b, kbX - 1.32, kbX + 1.32, 0.04, 0.28, kbZ - 1.32, kbZ + 1.32, MBA_PAL.basaltMid, BUCKET.MATTE);
  // Lower red steel kick panels & interior recessed stamp desk pedestal
  addBox(b, kbX - 0.86, kbX + 0.86, 0.28, 1.12, kbZ - 0.86, kbZ + 0.86, MBA_PAL.boothRed, BUCKET.MATTE);
  addBox(b, kbX - 0.68, kbX + 0.68, 1.12, 3.05, kbZ - 0.68, kbZ + 0.68, MBA_PAL.boothRedDark, BUCKET.MATTE);
  // 4 Iconic Red Corner Mullion Posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = kbX + sx * 0.78;
      const pz = kbZ + sz * 0.78;
      addPillar(b, px - 0.11, px + 0.11, 0.28, 3.38, pz - 0.11, pz + 0.11, MBA_PAL.boothRed, BUCKET.MATTE);
    }
  }
  // Glowing multi-pane glass panels on all 4 faces (offset cleanly at +-0.76 m, outward normals!)
  const gY0 = 1.16;
  const gY1 = 2.86;
  // Front (+Z) & Back (-Z) glowing glass
  b.pushQuad(BUCKET.GLOW, [kbX - 0.64, gY0, kbZ + 0.76], [kbX + 0.64, gY0, kbZ + 0.76], [kbX + 0.64, gY1, kbZ + 0.76], [kbX - 0.64, gY1, kbZ + 0.76], MBA_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [kbX + 0.64, gY0, kbZ - 0.76], [kbX - 0.64, gY0, kbZ - 0.76], [kbX - 0.64, gY1, kbZ - 0.76], [kbX + 0.64, gY1, kbZ - 0.76], MBA_PAL.glowWarm);
  // East (+X) & West (-X) glowing glass
  b.pushQuad(BUCKET.GLOW, [kbX + 0.76, gY0, kbZ + 0.64], [kbX + 0.76, gY0, kbZ - 0.64], [kbX + 0.76, gY1, kbZ - 0.64], [kbX + 0.76, gY1, kbZ + 0.64], MBA_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [kbX - 0.76, gY0, kbZ - 0.64], [kbX - 0.76, gY0, kbZ + 0.64], [kbX - 0.76, gY1, kbZ + 0.64], [kbX - 0.76, gY1, kbZ - 0.64], MBA_PAL.glowGlass);
  // Classic red horizontal muntin bars crossing the booth windows
  for (const my of [1.72, 2.28]) {
    addBox(b, kbX - 0.84, kbX + 0.84, my - 0.035, my + 0.035, kbZ - 0.84, kbZ + 0.84, MBA_PAL.boothRed, BUCKET.MATTE);
  }
  // White certification header signboard band + red cornice + classic stepped domed crown
  addBox(b, kbX - 0.86, kbX + 0.86, 2.90, 3.26, kbZ - 0.86, kbZ + 0.86, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, kbX - 0.88, kbX + 0.88, 2.96, 3.16, kbZ + 0.83, kbZ + 0.90, MBA_PAL.bikeBlue, BUCKET.MATTE);
  addBox(b, kbX - 1.02, kbX + 1.02, 3.26, 3.48, kbZ - 1.02, kbZ + 1.02, MBA_PAL.boothRed, BUCKET.MATTE);
  addTaperedBox(b, kbX - 0.92, kbX + 0.92, kbZ - 0.92, kbZ + 0.92, kbX - 0.42, kbX + 0.42, kbZ - 0.42, kbZ + 0.42, 3.48, 3.84, MBA_PAL.boothRed, true, BUCKET.MATTE);
  addPolyFrustum(b, { cx: kbX, cz: kbZ, y0: 3.84, y1: 4.10, r0: 0.24, r1: 0.18, sides: 6, hex: MBA_PAL.glowRed, bucket: BUCKET.GLOW });

  // 4) Curved Timber-and-Steel Cyclist Rest Shelter (x: +0.6..+9.4, z: -6.4..-0.6, height 4.65 m)
  addBox(b, 0.5, 9.5, 0.04, 0.26, -6.5, -0.5, MBA_PAL.cedarMid, BUCKET.MATTE);
  // Timber louver wind-break rear wall + backlit cross-country trail map panel
  addBox(b, 0.8, 9.2, 0.26, 3.35, -6.35, -5.85, MBA_PAL.steelDark, BUCKET.MATTE);
  for (let i = 0; i < 6; i++) {
    const lx = 1.4 + i * 1.44;
    addBox(b, lx - 0.14, lx + 0.14, 0.34, 3.25, -6.42, -5.78, MBA_PAL.cedarLight, BUCKET.MATTE);
  }
  // Backlit trail route signboard mounted cleanly on inner wall (+Z face at -5.80 m)
  addBox(b, 3.2, 6.8, 1.05, 2.75, -5.86, -5.76, MBA_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [3.35, 1.18, -5.73], [6.65, 1.18, -5.73], [6.65, 2.48, -5.73], [3.35, 2.48, -5.73], MBA_PAL.glowSoft);
  b.pushQuad(BUCKET.MATTE, [3.35, 2.48, -5.73], [6.65, 2.48, -5.73], [6.65, 2.68, -5.73], [3.35, 2.68, -5.73], MBA_PAL.bikeBlue);

  // Curved steel-and-timber canopy roof (5 Z stations arching over the shelter)
  const shStations = [
    { z: -6.9, yBot: 3.35, yTop: 3.68 },
    { z: -5.1, yBot: 4.10, yTop: 4.44 },
    { z: -3.3, yBot: 4.35, yTop: 4.68 },
    { z: -1.5, yBot: 4.00, yTop: 4.32 },
    { z: 0.2,  yBot: 3.45, yTop: 3.74 },
  ];
  const sx0 = 0.1;
  const sx1 = 9.9;
  for (let i = 0; i < shStations.length - 1; i++) {
    const a = shStations[i];
    const c = shStations[i + 1];
    b.pushQuad(BUCKET.MATTE, [sx0, c.yTop, c.z], [sx1, c.yTop, c.z], [sx1, a.yTop, a.z], [sx0, a.yTop, a.z], i % 2 === 0 ? MBA_PAL.roofSlate : MBA_PAL.steelMid);
    b.pushQuad(BUCKET.MATTE, [sx0, a.yBot, a.z], [sx1, a.yBot, a.z], [sx1, c.yBot, c.z], [sx0, c.yBot, c.z], MBA_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [sx0, a.yBot, a.z], [sx0, c.yBot, c.z], [sx0, c.yTop, c.z], [sx0, a.yTop, a.z], MBA_PAL.whitePanel);
    b.pushQuad(BUCKET.MATTE, [sx1, c.yBot, c.z], [sx1, a.yBot, a.z], [sx1, a.yTop, a.z], [sx1, c.yTop, c.z], MBA_PAL.whitePanel);
  }
  const sh0 = shStations[0];
  const shL = shStations[shStations.length - 1];
  b.pushQuad(BUCKET.MATTE, [sx1, sh0.yBot, sh0.z], [sx0, sh0.yBot, sh0.z], [sx0, sh0.yTop, sh0.z], [sx1, sh0.yTop, sh0.z], MBA_PAL.bikeBlue);
  b.pushQuad(BUCKET.MATTE, [sx0, shL.yBot, shL.z], [sx1, shL.yBot, shL.z], [sx1, shL.yTop, shL.z], [sx0, shL.yTop, shL.z], MBA_PAL.bikeBlue);
  b.pushQuad(BUCKET.GLOW, [sx0 + 0.5, shL.yBot + 0.08, shL.z + 0.03], [sx1 - 0.5, shL.yBot + 0.08, shL.z + 0.03], [sx1 - 0.5, shL.yBot + 0.20, shL.z + 0.03], [sx0 + 0.5, shL.yBot + 0.20, shL.z + 0.03], MBA_PAL.glowWarm);
  // Structural steel V-columns supporting the shelter roof
  for (const cx of [1.2, 5.0, 8.8]) {
    addStrut(b, [cx, 0.26, -5.6], [cx, 3.95, -5.2], 0.10, MBA_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [cx, 0.26, -1.2], [cx, 3.85, -0.5], 0.10, MBA_PAL.steelDark, BUCKET.MATTE);
  }
  // Cyclist timber benches & picnic table inside the shelter
  addBench(b, { x: 2.6, z: -2.6, y: 0.26, ry: 0.0, length: 2.4, style: 'timber' });
  addBench(b, { x: 7.4, z: -2.6, y: 0.26, ry: 0.0, length: 2.4, style: 'timber' });
  addBox(b, 4.1, 5.9, 0.26, 0.92, -3.9, -2.5, MBA_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, 3.9, 6.1, 0.92, 1.04, -4.1, -2.3, MBA_PAL.cedarLight, BUCKET.MATTE);

  // 5) Cross-Country Bikeway Landmark Totem & Milepost Spire (x = -1.9, z = -5.2, peaking at 7.50 m)
  const tmX = -1.9;
  const tmZ = -5.2;
  addTaperedBox(b, tmX - 0.95, tmX + 0.95, tmZ - 0.75, tmZ + 0.75, tmX - 0.70, tmX + 0.70, tmZ - 0.55, tmZ + 0.55, 0.04, 0.85, MBA_PAL.graniteDark, true, BUCKET.MATTE);
  addTaperedBox(b, tmX - 0.44, tmX + 0.44, tmZ - 0.28, tmZ + 0.28, tmX - 0.24, tmX + 0.24, tmZ - 0.18, tmZ + 0.18, 0.85, 6.65, MBA_PAL.whiteBright, true, BUCKET.MATTE);
  // Vertical glowing blue-amber trail spine strip on front/back faces
  b.pushQuad(BUCKET.GLOW, [tmX - 0.10, 1.25, tmZ + 0.30], [tmX + 0.10, 1.25, tmZ + 0.30], [tmX + 0.08, 6.20, tmZ + 0.21], [tmX - 0.08, 6.20, tmZ + 0.21], MBA_PAL.glowBeacon);
  b.pushQuad(BUCKET.GLOW, [tmX + 0.10, 1.25, tmZ - 0.30], [tmX - 0.10, 1.25, tmZ - 0.30], [tmX - 0.08, 6.20, tmZ - 0.21], [tmX + 0.08, 6.20, tmZ - 0.21], MBA_PAL.glowBeacon);
  // Twin directional cross-country trail sign blades (pointing east/west)
  addBox(b, tmX - 1.65, tmX + 1.65, 4.35, 4.92, tmZ - 0.14, tmZ + 0.14, MBA_PAL.bikeBlue, BUCKET.MATTE);
  addBox(b, tmX - 1.40, tmX + 1.40, 5.10, 5.58, tmZ - 0.12, tmZ + 0.12, MBA_PAL.boothRed, BUCKET.MATTE);
  // Top trail emblem collar & spire finial peaking cleanly at 7.50 m
  addPolyFrustum(b, { cx: tmX, cz: tmZ, y0: 6.65, y1: 7.05, r0: 0.32, r1: 0.32, sides: 6, hex: MBA_PAL.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: tmX, cz: tmZ, y0: 7.05, y1: 7.50, r0: 0.38, r1: 0.04, sides: 6, hex: MBA_PAL.bikeBlue });

  // 6) Bike Parking U-Racks, 3 Stylized Parked Road Bikes, Air-Pump Pillar & Wooden Milepost
  // Blue air-pump & repair tool pillar at x = -9.4, z = -5.6
  addBox(b, -9.75, -9.05, 0.04, 0.22, -5.95, -5.25, MBA_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -9.58, -9.22, 0.22, 1.56, -5.76, -5.44, MBA_PAL.bikeBlue, BUCKET.MATTE);
  addBox(b, -9.62, -9.18, 1.56, 1.72, -5.80, -5.40, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -9.52, -9.28, 1.12, 1.44, -5.42, -5.36, MBA_PAL.safetyYellow, BUCKET.MATTE);

  // 4 Stainless U-shaped bike racks along z = -6.0
  for (const rx of [-7.8, -6.5, -5.2, -3.9]) {
    addPillar(b, rx - 0.04, rx + 0.04, 0.04, 0.86, -6.40, -6.32, MBA_PAL.silverLight, BUCKET.MATTE);
    addPillar(b, rx - 0.04, rx + 0.04, 0.04, 0.86, -5.68, -5.60, MBA_PAL.silverLight, BUCKET.MATTE);
    addBox(b, rx - 0.045, rx + 0.045, 0.82, 0.90, -6.40, -5.60, MBA_PAL.silverLight, BUCKET.MATTE);
  }
  // 3 Stylized parked road bikes beside the U-racks
  addParkedBike(b, { x: -7.52, z: -6.0, y: 0.04, ry: 0.08, frameHex: MBA_PAL.boothRed });
  addParkedBike(b, { x: -6.22, z: -6.0, y: 0.04, ry: -0.06, frameHex: MBA_PAL.bikeBlueLight });
  addParkedBike(b, { x: -4.92, z: -6.0, y: 0.04, ry: 0.04, frameHex: MBA_PAL.safetyYellow });

  // Wooden trailhead milepost & low riverside wood rail fence along north edge (z = -8.05)
  addBox(b, -9.5, -8.8, 0.04, 1.85, 0.4, 0.9, MBA_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, -9.56, -8.74, 1.35, 1.72, 0.36, 0.94, MBA_PAL.whiteBright, BUCKET.MATTE);
  for (let i = 0; i < 8; i++) {
    const fx = -10.4 + i * 2.95;
    addPillar(b, fx - 0.08, fx + 0.08, 0.04, 1.05, -8.12, -7.96, MBA_PAL.cedarDark, BUCKET.MATTE);
  }
  addBox(b, -10.5, 10.4, 0.84, 0.96, -8.10, -7.98, MBA_PAL.cedarLight, BUCKET.MATTE);
  addBox(b, -10.5, 10.4, 0.46, 0.56, -8.10, -7.98, MBA_PAL.cedarMid, BUCKET.MATTE);

  // Solar trail bollard lamps & flanking pine planters
  for (const [lx, lz] of [[-9.8, 2.1], [-3.4, 2.1], [3.6, 2.1], [9.8, 2.1], [-9.8, -7.2], [9.8, -7.2]]) {
    addLampBollard(b, { x: lx, z: lz, y: 0.04, bodyHex: MBA_PAL.steelDark });
  }
  addPinePlanter(b, { x: -9.8, z: -2.0, y: 0.04, scale: 0.70, leanX: 0.24, leanZ: 0.12, seed: 9211 });
  addPinePlanter(b, { x: 9.8, z: 0.6, y: 0.04, scale: 0.68, leanX: -0.22, leanZ: 0.14, seed: 9229 });

  return b;
}

// ============================================================================
// Archetype 3: Korean Regional Airport Terminal & Octagonal ATC Control Tower
// (58.0 x 36.0 x 26.0 m, deep tarmac skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildAirportRegional() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.16 },
    emissive: [0.92, 0.76, 0.42],
    seed: 9301,
  });

  // 1) Deep Airport Apron & Curbside Plinth Skirt (outer base 58.0 x 36.0 m, minY = -6.0 m)
  addTerrainPlinthSkirt(b, {
    x0: -28.4, x1: 28.4, z0: -17.4, z1: 17.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: MBA_PAL.concreteLight,
    sideHex: MBA_PAL.concreteDark,
    copingHex: MBA_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Airside concrete tarmac apron (-Z, z: -17.1..-6.2) with yellow aircraft lead-in centerline & stop bar
  b.pushQuad(BUCKET.MATTE, [-28.0, 0.03, -6.2], [28.0, 0.03, -6.2], [28.0, 0.03, -17.1], [-28.0, 0.03, -17.1], MBA_PAL.concreteMid);
  b.pushQuad(BUCKET.MATTE, [-9.25, 0.048, -12.6], [-8.75, 0.048, -12.6], [-8.75, 0.048, -17.0], [-9.25, 0.048, -17.0], MBA_PAL.safetyYellow);
  b.pushQuad(BUCKET.MATTE, [-11.8, 0.048, -15.6], [-6.2, 0.048, -15.6], [-6.2, 0.048, -16.1], [-11.8, 0.048, -16.1], MBA_PAL.safetyYellow);
  b.pushQuad(BUCKET.MATTE, [-27.6, 0.045, -6.4], [13.5, 0.045, -6.4], [13.5, 0.045, -6.85], [-27.6, 0.045, -6.85], MBA_PAL.safetyYellow);

  // Landside departure curb lane (+Z, z: +11.6..+17.0) with zebra crosswalks
  b.pushQuad(BUCKET.MATTE, [-28.0, 0.03, 17.0], [28.0, 0.03, 17.0], [28.0, 0.03, 11.6], [-28.0, 0.03, 11.6], MBA_PAL.asphaltDark);
  b.pushQuad(BUCKET.MATTE, [-27.8, 0.048, 11.95], [27.8, 0.048, 11.95], [27.8, 0.048, 11.62], [-27.8, 0.048, 11.62], MBA_PAL.safetyYellow);
  for (let i = 0; i < 6; i++) {
    const cx = -9.5 + i * 2.1;
    b.pushQuad(BUCKET.MATTE, [cx, 0.048, 16.5], [cx + 0.95, 0.048, 16.5], [cx + 0.95, 0.048, 12.2], [cx, 0.048, 12.2], MBA_PAL.whiteBright);
  }
  // Raised granite departure sidewalk (+Z, z: +7.4..+11.6)
  addBox(b, -28.0, 28.0, 0.02, 0.20, 7.4, 11.6, MBA_PAL.graniteLight, BUCKET.MATTE);

  // 2) Double-Height Curved-Roof Regional Passenger Terminal Hall (x: -24.0..+12.0, z: -6.2..+7.4)
  const podY = 0.42;
  const midY = 5.20;
  const topY = 10.40;
  addBox(b, -24.3, 12.3, 0.02, podY, -6.4, 7.6, MBA_PAL.graniteMid, BUCKET.MATTE);
  // Crisp silver-white composite wing piers framing the departure concourse
  addBox(b, -24.0, -20.8, podY, topY, -6.2, 7.4, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, 8.8, 12.0, podY, topY, -6.2, 7.4, MBA_PAL.whiteBright, BUCKET.MATTE);
  // Aviation-navy vertical louver ribs on west & east terminal end walls
  for (const rz of [-4.2, -1.2, 1.8, 4.8]) {
    addBox(b, -24.16, -23.96, podY + 0.4, topY - 0.3, rz - 0.18, rz + 0.18, MBA_PAL.navyMid, BUCKET.MATTE);
    addBox(b, 11.96, 12.16, podY + 0.4, topY - 0.3, rz - 0.18, rz + 0.18, MBA_PAL.navyMid, BUCKET.MATTE);
  }
  // Interior floor slabs & structural aviation-navy belt beams
  addBox(b, -20.9, 8.9, podY, podY + 0.40, -6.1, 7.3, MBA_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, -20.9, 8.9, midY - 0.24, midY + 0.30, -6.25, 7.45, MBA_PAL.silverLight, BUCKET.MATTE);
  addBox(b, -20.9, 8.9, topY - 0.42, topY + 0.06, -6.25, 7.45, MBA_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, -24.06, 12.06, midY - 0.08, midY + 0.24, 7.42, 7.58, MBA_PAL.navyMid, BUCKET.MATTE);
  addBox(b, -24.06, 12.06, midY - 0.08, midY + 0.24, -6.38, -6.22, MBA_PAL.navyMid, BUCKET.MATTE);

  // 8 Full-Height Glazed Concourse Bays on Landside (+Z) and Airside (-Z)
  const nBays = 8;
  const bayW = (8.8 - (-20.8)) / nBays;
  for (let i = 0; i < nBays; i++) {
    const bx0 = -20.8 + i * bayW;
    const bx1 = bx0 + bayW;
    const g0 = bx0 + 0.15;
    const g1 = bx1 - 0.15;
    const lit1 = i >= 1 && i <= 6;
    const lit2 = i >= 1 && i <= 6 && i % 2 === 0;
    // Landside (+Z) 1F & 2F curtain wall
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g0, podY + 0.42, 7.34], [g1, podY + 0.42, 7.34], [g1, midY - 0.26, 7.34], [g0, midY - 0.26, 7.34], lit1 ? MBA_PAL.glowGlass : MBA_PAL.glassSky);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g0, midY + 0.32, 7.34], [g1, midY + 0.32, 7.34], [g1, topY - 0.44, 7.34], [g0, topY - 0.44, 7.34], lit2 ? MBA_PAL.glowSoft : MBA_PAL.glassSky);
    // Airside (-Z) 1F & 2F panoramic gate glazing
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g1, podY + 0.42, -6.14], [g0, podY + 0.42, -6.14], [g0, midY - 0.26, -6.14], [g1, midY - 0.26, -6.14], lit1 ? MBA_PAL.glowGlass : MBA_PAL.glassSky);
    b.pushQuad(!lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g1, midY + 0.32, -6.14], [g0, midY + 0.32, -6.14], [g0, topY - 0.44, -6.14], [g1, topY - 0.44, -6.14], !lit2 ? MBA_PAL.glowSoft : MBA_PAL.glassMid);
    // Dark steel mullions
    addPillar(b, bx0 - 0.10, bx0 + 0.10, podY, topY, 7.26, 7.46, MBA_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, bx0 - 0.10, bx0 + 0.10, podY, topY, -6.26, -6.06, MBA_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, 8.70, 8.90, podY, topY, 7.26, 7.46, MBA_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, 8.70, 8.90, podY, topY, -6.26, -6.06, MBA_PAL.steelDark, BUCKET.MATTE);

  // Projecting Glass Departure Vestibule (+Z, x: -9.5..+1.5, z: +7.4..+8.8)
  addBox(b, -9.6, 1.6, podY, 4.75, 7.4, 8.8, MBA_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.1, podY + 0.10, 8.83], [1.1, podY + 0.10, 8.83], [1.1, 4.35, 8.83], [-9.1, 4.35, 8.83], MBA_PAL.glowWarm);
  for (const mx of [-5.8, -2.2]) {
    addPillar(b, mx - 0.08, mx + 0.08, podY, 4.65, 8.76, 8.90, MBA_PAL.steelDark, BUCKET.MATTE);
  }

  // Sweeping Aerodynamic Wing-Curved Terminal Roof (x: -26.2..+14.2, z: -8.6..+10.4, peaking at 13.4 m)
  const wingStations = [
    { z: -8.6, yBot: 11.45, yTop: 12.05 },
    { z: -5.4, yBot: 12.45, yTop: 13.08 },
    { z: -1.8, yBot: 12.82, yTop: 13.45 },
    { z: 1.8,  yBot: 12.55, yTop: 13.18 },
    { z: 5.4,  yBot: 11.90, yTop: 12.50 },
    { z: 8.2,  yBot: 11.30, yTop: 11.86 },
    { z: 10.4, yBot: 10.95, yTop: 11.45 },
  ];
  const wx0 = -26.2;
  const wx1 = 14.2;
  for (let i = 0; i < wingStations.length - 1; i++) {
    const a = wingStations[i];
    const c = wingStations[i + 1];
    b.pushQuad(BUCKET.MATTE, [wx0, c.yTop, c.z], [wx1, c.yTop, c.z], [wx1, a.yTop, a.z], [wx0, a.yTop, a.z], i % 2 === 0 ? MBA_PAL.roofSilver : MBA_PAL.silverLight);
    b.pushQuad(BUCKET.MATTE, [wx0, a.yBot, a.z], [wx1, a.yBot, a.z], [wx1, c.yBot, c.z], [wx0, c.yBot, c.z], MBA_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [wx0, a.yBot, a.z], [wx0, c.yBot, c.z], [wx0, c.yTop, c.z], [wx0, a.yTop, a.z], MBA_PAL.whiteBright);
    b.pushQuad(BUCKET.MATTE, [wx1, c.yBot, c.z], [wx1, a.yBot, a.z], [wx1, a.yTop, a.z], [wx1, c.yTop, c.z], MBA_PAL.whiteBright);
  }
  const ws0 = wingStations[0];
  const wsL = wingStations[wingStations.length - 1];
  b.pushQuad(BUCKET.MATTE, [wx1, ws0.yBot, ws0.z], [wx0, ws0.yBot, ws0.z], [wx0, ws0.yTop, ws0.z], [wx1, ws0.yTop, ws0.z], MBA_PAL.navyDeep);
  b.pushQuad(BUCKET.MATTE, [wx0, wsL.yBot, wsL.z], [wx1, wsL.yBot, wsL.z], [wx1, wsL.yTop, wsL.z], [wx0, wsL.yTop, wsL.z], MBA_PAL.navyDeep);
  b.pushQuad(BUCKET.GLOW, [wx0 + 0.9, wsL.yBot + 0.14, wsL.z + 0.03], [wx1 - 0.9, wsL.yBot + 0.14, wsL.z + 0.03], [wx1 - 0.9, wsL.yBot + 0.34, wsL.z + 0.03], [wx0 + 0.9, wsL.yBot + 0.34, wsL.z + 0.03], MBA_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [wx1 - 0.9, ws0.yBot + 0.14, ws0.z - 0.03], [wx0 + 0.9, ws0.yBot + 0.14, ws0.z - 0.03], [wx0 + 0.9, ws0.yBot + 0.34, ws0.z - 0.03], [wx1 - 0.9, ws0.yBot + 0.34, ws0.z - 0.03], MBA_PAL.glowWarm);
  // Diagonal tubular steel V-struts supporting the wide wing overhang
  for (const sx of [-22.0, -14.0, -6.0, 2.0, 10.0]) {
    addStrut(b, [sx, topY - 0.4, 7.2], [sx, 11.15, 9.8], 0.13, MBA_PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [sx, topY - 0.4, -6.0], [sx, 11.65, -8.1], 0.13, MBA_PAL.steelLight, BUCKET.MATTE);
  }

  // Wide Cantilevered Departure Drop-Off Canopy (+Z, x: -16.4..+4.4, z: +7.4..+13.0, y: 4.95..5.60)
  addBox(b, -16.4, 4.4, 4.96, 5.58, 7.4, 13.0, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -16.5, 4.5, 5.10, 5.48, 12.92, 13.08, MBA_PAL.navyMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-15.6, 4.93, 12.1], [3.6, 4.93, 12.1], [3.6, 4.93, 12.6], [-15.6, 4.93, 12.6], MBA_PAL.glowWarm);
  for (const cx of [-14.8, -8.6, -2.4, 3.2]) {
    addPillar(b, cx - 0.18, cx + 0.18, 0.20, 4.98, 11.0, 11.36, MBA_PAL.whitePanel, BUCKET.MATTE);
    addStrut(b, [cx, 3.35, 11.18], [cx, 4.98, 12.65], 0.11, MBA_PAL.steelMid, BUCKET.MATTE);
  }

  // 3) Airside Boarding Concourse & Telescopic Jet-Bridge Stub (-Z, x: -11.4..-6.6, z: -15.6..-6.2)
  // Gate rotunda node attached to airside wall
  addPolyFrustum(b, { cx: -9.0, cz: -7.7, y0: 4.55, y1: 8.15, r0: 2.35, r1: 2.35, sides: 8, hex: MBA_PAL.silverLight });
  addPolyFrustum(b, { cx: -9.0, cz: -7.7, y0: 0.03, y1: 4.55, r0: 0.95, r1: 0.85, sides: 8, hex: MBA_PAL.concreteLight });
  // Telescopic jet-bridge passenger tunnel (x: -10.4..-7.6, z: -15.4..-8.4, y: 4.75..7.65)
  addBox(b, -10.4, -7.6, 4.75, 5.18, -15.4, -8.4, MBA_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -10.4, -7.6, 7.20, 7.65, -15.4, -8.4, MBA_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, -10.46, -7.54, 7.30, 7.56, -15.45, -8.45, MBA_PAL.navyBright, BUCKET.MATTE);
  // Warm glowing side glazing along the jet-bridge tunnel (outward -X west, +X east normals)
  b.pushQuad(BUCKET.GLOW, [-10.42, 5.20, -14.8], [-10.42, 5.20, -8.8], [-10.42, 7.18, -8.8], [-10.42, 7.18, -14.8], MBA_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [-7.58, 5.20, -8.8], [-7.58, 5.20, -14.8], [-7.58, 7.18, -14.8], [-7.58, 7.18, -8.8], MBA_PAL.glowGlass);
  // Aircraft-docking rubber canopy bellows & twin wheeled drive bogie legs
  addBox(b, -10.55, -7.45, 4.68, 7.72, -15.85, -15.35, MBA_PAL.rubberDark, BUCKET.MATTE);
  for (const bx of [-10.0, -8.0]) {
    addPillar(b, bx - 0.16, bx + 0.16, 0.45, 4.76, -13.9, -13.58, MBA_PAL.steelMid, BUCKET.MATTE);
  }
  addBox(b, -10.45, -7.55, 0.03, 0.56, -14.2, -13.3, MBA_PAL.rubberDark, BUCKET.MATTE);

  // 4) Adjacent Tapered Octagonal ATC Control Tower (cx = +19.4, cz = -2.2, peaking at 26.00 m!)
  const tcX = 19.4;
  const tcZ = -2.2;
  // Base aviation operations building (x: +14.8..+24.0, z: -6.8..+2.4, y: 0..5.2 m)
  addBox(b, 14.8, 24.0, 0.03, 5.20, -6.8, 2.4, MBA_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 14.6, 24.2, 4.85, 5.35, -7.0, 2.6, MBA_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [15.8, 2.20, 2.43], [23.0, 2.20, 2.43], [23.0, 3.85, 2.43], [15.8, 3.85, 2.43], MBA_PAL.glowSoft);
  b.pushQuad(BUCKET.MATTE, [23.0, 2.20, -6.83], [15.8, 2.20, -6.83], [15.8, 3.85, -6.83], [23.0, 3.85, -6.83], MBA_PAL.glassSky);

  // Tapered Octagonal Concrete ATC Tower Shaft (y: 5.20..18.20 m)
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 5.20, y1: 18.20, r0: 2.68, r1: 1.92, sides: 8, hex: MBA_PAL.whiteBright, altHex: MBA_PAL.silverLight, capTop: false });
  // Navy accent collar rings & vertical glazed elevator spine on +Z face
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 11.4, y1: 12.1, r0: 2.38, r1: 2.34, sides: 8, hex: MBA_PAL.navyMid, capTop: false });
  addBox(b, tcX - 0.55, tcX + 0.55, 5.35, 17.85, tcZ + 1.85, tcZ + 2.45, MBA_PAL.glassDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [tcX - 0.28, 6.0, tcZ + 2.48], [tcX + 0.28, 6.0, tcZ + 2.48], [tcX + 0.28, 17.4, tcZ + 2.48], [tcX - 0.28, 17.4, tcZ + 2.48], MBA_PAL.glowSoft);

  // Flared Technical Equipment Gallery & Catwalk Collar (y: 18.20..19.45 m)
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 18.20, y1: 19.35, r0: 2.10, r1: 3.55, sides: 8, hex: MBA_PAL.navyDeep, altHex: MBA_PAL.navyMid });
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 19.35, y1: 19.65, r0: 3.65, r1: 3.65, sides: 8, hex: MBA_PAL.whiteBright });

  // Outward-Canted Octagonal Glazed ATC Control Cab (y: 19.65..22.45 m)
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 19.65, y1: 22.45, r0: 3.18, r1: 3.82, sides: 8, hex: MBA_PAL.glowGlass, bucket: BUCKET.GLOW, capTop: false });
  // 8 Slender Dark-Steel Anti-Glare Cab Window Mullions
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    addStrut(b, [tcX + ca * 3.22, 19.62, tcZ + sa * 3.22], [tcX + ca * 3.86, 22.48, tcZ + sa * 3.86], 0.11, MBA_PAL.steelDark, BUCKET.MATTE);
  }

  // Overhanging Circular Cab Roof, Geodesic White Radar Dome, and Glowing Aviation Beacon Mast (peaking at 26.00 m!)
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 22.45, y1: 23.05, r0: 4.12, r1: 3.92, sides: 8, hex: MBA_PAL.whiteBright });
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 22.52, y1: 22.92, r0: 4.18, r1: 4.18, sides: 8, hex: MBA_PAL.navyMid, capTop: false });
  // Aviation Radar Dome (Radome)
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 23.05, y1: 23.95, r0: 1.45, r1: 1.62, sides: 8, hex: MBA_PAL.whiteBright, capTop: false });
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 23.95, y1: 24.75, r0: 1.62, r1: 0.72, sides: 8, hex: MBA_PAL.silverLight });
  // Slender Red-and-White Aviation Obstruction Spire + Glowing Aviation Beacon Head at 26.00 m
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 24.75, y1: 25.55, r0: 0.18, r1: 0.12, sides: 6, hex: MBA_PAL.boothRed, capTop: false });
  addPolyFrustum(b, { cx: tcX, cz: tcZ, y0: 25.55, y1: 26.00, r0: 0.24, r1: 0.12, sides: 6, hex: MBA_PAL.glowRed, bucket: BUCKET.GLOW });

  // 5) Landside Airport Departure Signboard, Lamp Bollards, Benches & Pine Planters
  // Backlit Departure Gate Monolith (x = +14.8, z = +8.8)
  addBox(b, 13.4, 16.2, 0.20, 0.42, 8.35, 9.25, MBA_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 13.7, 15.9, 0.42, 3.65, 8.58, 9.02, MBA_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [13.9, 1.35, 9.05], [15.7, 1.35, 9.05], [15.7, 3.25, 9.05], [13.9, 3.25, 9.05], MBA_PAL.glowWarm);
  addBench(b, { x: -18.5, z: 9.6, y: 0.20, ry: 0.0, length: 2.5, style: 'granite' });
  addBench(b, { x: 8.5, z: 9.6, y: 0.20, ry: 0.0, length: 2.5, style: 'granite' });
  for (const [lx, lz] of [[-22.5, 10.6], [-12.0, 10.6], [6.5, 10.6], [19.0, 10.6], [25.0, 10.6]]) {
    addLampBollard(b, { x: lx, z: lz, y: 0.20, bodyHex: MBA_PAL.steelDark });
  }
  addPinePlanter(b, { x: -24.8, z: 9.4, y: 0.20, scale: 0.90, leanX: 0.36, leanZ: 0.16, seed: 9311 });
  addPinePlanter(b, { x: 24.8, z: 8.8, y: 0.20, scale: 0.88, leanX: -0.34, leanZ: 0.18, seed: 9329 });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  marina: {
    id: 'shared-kr-marina-yacht',
    prefix: 'kr_marina_yacht',
    name: 'Korean Coastal Yacht Marina and Clubhouse Archetype (한국 해안 요트마리나 아키타입)',
    origin: [129.1383, 35.1589],
    exR: 24,
    tcR: 26,
    treePrefix: '마리나',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean coastal yacht marinas with two-story white-and-navy nautical clubhouse, sail-curved roof canopy, glass-railed harbor deck, granite seawall quay, unoccluded recessed harbor water basin, timber floating pontoon pier with three finger slips, four moored white sailboats, harbor office, boat rack, and warm waterfront beacons (est, approxFacade, approxDims).',
    build: buildMarinaYacht,
    makeBaseColl: (h) => [
      [-17.4, 4.4, 1.8, 13.0, +h.toFixed(2)],
      [7.4, 15.8, 3.8, 11.4, 5.50],
      [16.2, 20.4, 1.4, 7.6, 3.30],
    ],
  },
  bike: {
    id: 'shared-kr-bike-cert-center',
    prefix: 'kr_bike_cert',
    name: 'Korean Cross-Country Bike Certification Center Archetype (한국 국토종주 자전거길 인증센터 아키타입)',
    origin: [126.6003, 37.5582],
    exR: 16,
    tcR: 18,
    treePrefix: '자전거길 인증센터',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean cross-country cycling trail certification centers featuring the iconic bright-red classic telephone-booth stamp kiosk, curved timber-and-steel cyclist rest shelter, red-and-blue bike lane with painted directional chevrons, landmark trail totem pylon, air-pump pillar, and U-shaped bike racks with parked road bikes (est, approxFacade, approxDims).',
    build: buildBikeCertCenter,
    makeBaseColl: (h) => [
      [-7.6, -4.8, -3.6, -0.8, 4.15],
      [0.4, 9.6, -6.6, -2.4, 4.70],
      [-10.2, -1.2, -7.4, -4.4, +h.toFixed(2)],
    ],
  },
  airport: {
    id: 'shared-kr-airport-regional',
    prefix: 'kr_airport_regional',
    name: 'Korean Regional Airport Terminal and ATC Tower Archetype (한국 지방공항 여객터미널 관제탑 아키타입)',
    origin: [128.9465, 35.1731],
    exR: 28,
    tcR: 30,
    treePrefix: '공항',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional airports combining a curved-roof double-height glazed passenger terminal hall, cantilevered departure drop-off canopy, airside rotunda and telescopic jet-bridge stub, and adjacent tapered octagonal ATC control tower with canted cab glazing, geodesic radar dome, and glowing aviation beacon (est, approxFacade, approxDims).',
    build: buildAirportRegional,
    makeBaseColl: (h) => [
      [-24.2, 12.2, -6.4, 8.9, 13.50],
      [-11.8, -6.2, -16.0, -6.4, 8.20],
      [14.6, 24.2, -7.0, 2.6, +h.toFixed(2)],
    ],
  },
};

// ============================================================================
// 20 Verified Korean Marinas, Bike Certification Centers & Regional Airports
// (4 marina, 8 bike, 8 airport; outside Seoul 25-gu; >= 250 m clearance)
// ============================================================================

const MBA_SITES = [
  // --- 4 Yacht Marinas ---
  {
    id: 'marina-busan-suyeongman',
    variant: 'marina',
    name: '부산 수영만 요트마리나',
    enName: 'Busan Suyeongman Yacht Marina',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1589,
    lon: 129.1383,
    ry: -0.50,
    scale: 1.05,
  },
  {
    id: 'marina-tongyeong-donam',
    variant: 'marina',
    name: '통영 도남 요트마리나',
    enName: 'Tongyeong Donam Yacht Marina',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.8307,
    lon: 128.4331,
    ry: 0.40,
    scale: 1.00,
  },
  {
    id: 'marina-yeosu-ungcheon',
    variant: 'marina',
    name: '여수 웅천 이순신마리나',
    enName: 'Yeosu Ungcheon Yi Sun-sin Marina',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7484,
    lon: 127.6693,
    ry: 0.25,
    scale: 1.02,
  },
  {
    id: 'marina-hwaseong-jeongok',
    variant: 'marina',
    name: '화성 전곡항 요트마리나',
    enName: 'Hwaseong Jeongok Port Yacht Marina',
    gu: '경기 화성시',
    enGu: 'Hwaseong, Gyeonggi',
    lat: 37.1859,
    lon: 126.6525,
    ry: -0.35,
    scale: 0.98,
  },

  // --- 8 Cross-Country Bike Certification Centers ---
  {
    id: 'bike-incheon-jeongseojin',
    variant: 'bike',
    name: '인천 정서진 자전거길 인증센터',
    enName: 'Incheon Jeongseojin Bike Certification Center',
    gu: '인천 서구',
    enGu: 'Seo-gu, Incheon',
    lat: 37.5582,
    lon: 126.6003,
    ry: 0.15,
    scale: 1.02,
  },
  {
    id: 'bike-yangpyeong-dumulmeori',
    variant: 'bike',
    name: '양평 두물머리 자전거길 인증센터',
    enName: 'Yangpyeong Dumulmeori Bike Certification Center',
    gu: '경기 양평군',
    enGu: 'Yangpyeong, Gyeonggi',
    lat: 37.5413,
    lon: 127.3193,
    ry: -0.20,
    scale: 1.00,
  },
  {
    id: 'bike-chungju-tangeumdae',
    variant: 'bike',
    name: '충주 탄금대 자전거길 인증센터',
    enName: 'Chungju Tangeumdae Bike Certification Center',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 36.9794,
    lon: 127.8931,
    ry: 0.30,
    scale: 0.98,
  },
  {
    id: 'bike-sangju-sangpunggyo',
    variant: 'bike',
    name: '상주 상풍교 자전거길 인증센터',
    enName: 'Sangju Sangpunggyo Bike Certification Center',
    gu: '경북 상주시',
    enGu: 'Sangju, Gyeongbuk',
    lat: 36.5194,
    lon: 128.2738,
    ry: -0.10,
    scale: 1.00,
  },
  {
    id: 'bike-daegu-gangjeong',
    variant: 'bike',
    name: '대구 강정고령보 자전거길 인증센터',
    enName: 'Daegu Gangjeong-Goryeongbo Bike Certification Center',
    gu: '대구 달성군',
    enGu: 'Dalseong, Daegu',
    lat: 35.8442,
    lon: 128.4648,
    ry: 0.45,
    scale: 1.04,
  },
  {
    id: 'bike-changnyeong-hamanbo',
    variant: 'bike',
    name: '창녕 함안보 자전거길 인증센터',
    enName: 'Changnyeong Hamanbo Bike Certification Center',
    gu: '경남 창녕군',
    enGu: 'Changnyeong, Gyeongnam',
    lat: 35.3779,
    lon: 128.4193,
    ry: -0.35,
    scale: 0.98,
  },
  {
    id: 'bike-busan-eulsukdo',
    variant: 'bike',
    name: '부산 을숙도 자전거길 인증센터',
    enName: 'Busan Eulsukdo Bike Certification Center',
    gu: '부산 사하구',
    enGu: 'Saha-gu, Busan',
    lat: 35.1072,
    lon: 128.9481,
    ry: 0.05,
    scale: 1.04,
  },
  {
    id: 'bike-jeju-yongduam',
    variant: 'bike',
    name: '제주 용두암 자전거길 인증센터',
    enName: 'Jeju Yongduam Bike Certification Center',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.5162,
    lon: 126.5120,
    ry: -0.25,
    scale: 1.00,
  },

  // --- 8 Regional Airport Terminals ---
  {
    id: 'airport-gimhae-terminal',
    variant: 'airport',
    name: '김해국제공항 여객터미널',
    enName: 'Gimhae International Airport Terminal',
    gu: '부산 강서구',
    enGu: 'Gangseo-gu, Busan',
    lat: 35.1731,
    lon: 128.9465,
    ry: 0.00,
    scale: 1.06,
  },
  {
    id: 'airport-daegu-terminal',
    variant: 'airport',
    name: '대구국제공항 여객터미널',
    enName: 'Daegu International Airport Terminal',
    gu: '대구 동구',
    enGu: 'Dong-gu, Daegu',
    lat: 35.8994,
    lon: 128.6388,
    ry: 0.50,
    scale: 1.04,
  },
  {
    id: 'airport-gwangju-terminal',
    variant: 'airport',
    name: '광주공항 여객터미널',
    enName: 'Gwangju Airport Terminal',
    gu: '광주 광산구',
    enGu: 'Gwangsan-gu, Gwangju',
    lat: 35.1400,
    lon: 126.8107,
    ry: -0.20,
    scale: 1.00,
  },
  {
    id: 'airport-yeosu-terminal',
    variant: 'airport',
    name: '여수공항 여객터미널',
    enName: 'Yeosu Airport Terminal',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.8400,
    lon: 127.6140,
    ry: 0.15,
    scale: 0.98,
  },
  {
    id: 'airport-ulsan-terminal',
    variant: 'airport',
    name: '울산공항 여객터미널',
    enName: 'Ulsan Airport Terminal',
    gu: '울산 북구',
    enGu: 'Buk-gu, Ulsan',
    lat: 35.5933,
    lon: 129.3517,
    ry: 0.05,
    scale: 0.98,
  },
  {
    id: 'airport-pohang-gyeongju',
    variant: 'airport',
    name: '포항경주공항 여객터미널',
    enName: 'Pohang-Gyeongju Airport Terminal',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 35.9878,
    lon: 129.4203,
    ry: -0.35,
    scale: 0.96,
  },
  {
    id: 'airport-yangyang-terminal',
    variant: 'airport',
    name: '양양국제공항 여객터미널',
    enName: 'Yangyang International Airport Terminal',
    gu: '강원 양양군',
    enGu: 'Yangyang, Gangwon',
    lat: 38.0614,
    lon: 128.6692,
    ry: 0.40,
    scale: 1.00,
  },
  {
    id: 'airport-sacheon-terminal',
    variant: 'airport',
    name: '사천공항 여객터미널',
    enName: 'Sacheon Airport Terminal',
    gu: '경남 사천시',
    enGu: 'Sacheon, Gyeongnam',
    lat: 35.0921,
    lon: 128.0865,
    ry: -0.15,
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
  const ownIds = new Set(MBA_SITES.map(s => s.id));
  const ownNames = new Set(MBA_SITES.map(s => s.name));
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
  for (const s of MBA_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, MIN_CLEARANCE_M);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 20 resolved sites in batches of 6.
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
      category: 'marina-bike-airport',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/marinas-bike-airports.json');
  const catalogDoc = {
    catalog: 'reusable-kr-marinas-bike-airports',
    batch: 'reusable-kr-marinas-bike-airports',
    testFile: 'tests/reusable-kr-marinas-bike-airports.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-marinas-bike-airports] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-marinas-bike-airports] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/marinas-bike-airports.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
