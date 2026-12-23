// Generator for 3 reusable Korean Coastal Fishing Port GLB archetypes plus a
// declarative 18-site nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-fishing-port-auction.glb
//   - public/models/heroes/shared-kr-fishing-port-pier.glb
//   - public/models/heroes/shared-kr-fishing-port-plaza.glb
//   - contributions/assets/shared-kr-fishing-port-{auction,pier,plaza}.json
//   - scripts/regional-landmarks/reusable/fishing-ports.json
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
  addJeongjaPavilion,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_fishing_ports');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Coastal Palette & Lean Procedural Helpers (Strict 2 Draw Calls)
// ============================================================================

const PORT_PAL = Object.freeze({
  // Concrete quay, white cladding & galvanized steel
  whiteBright: '#f0f3f6',
  whitePanel: '#e2e7ec',
  silverLight: '#cfd7de',
  concreteLight: '#d0d5da',
  concreteMid: '#aeb5bc',
  concreteDark: '#828991',
  // Granite plaza & basalt seawall stone
  graniteLight: '#c9c4bc',
  graniteMid: '#a5a096',
  graniteDark: '#7a766e',
  basaltMid: '#565c64',
  basaltDark: '#3f444b',
  // Coastal fisheries navy, ocean teal, crate blue & beacon red
  navyDeep: '#15314f',
  navyMid: '#1f4c7a',
  navyBright: '#2c68a3',
  tealDeep: '#14586a',
  tealMid: '#1e768c',
  tealTank: '#2b95ad',
  crateBlue: '#276eb5',
  crateLight: '#5a9bd4',
  beaconRed: '#c82a2e',
  beaconRedDark: '#991e22',
  buoyOrange: '#d96324',
  safetyYellow: '#d9a72a',
  // Structural steel, corrugated slate roofs & rubber fenders
  steelDark: '#26303a',
  steelMid: '#4c5b6a',
  steelLight: '#7d8c9b',
  galvSteel: '#a3aeb8',
  roofSlate: '#334659',
  roofBlue: '#3c5c7a',
  rubberDark: '#22262b',
  // Glazing & harbor water (in BUCKET.MATTE so drawCalls stays strictly 2)
  glassSky: '#4e84a3',
  glassMid: '#376682',
  glassDeep: '#22455b',
  seaDeep: '#16455d',
  seaMid: '#215f7c',
  seaShallow: '#2f7a96',
  // Timber decks, drying racks & benches
  cedarLight: '#bc8850',
  cedarMid: '#946233',
  cedarDark: '#6b4321',
  driedFish: '#dfd1b8',
  // Warm harbor night & beacon glow (BUCKET.GLOW)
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
 * Cast-iron marine mooring bollard on quay apron.
 */
function addMooringBollard(b, { x = 0, z = 0, y = 0.12 } = {}) {
  addBox(b, x - 0.24, x + 0.24, y, y + 0.08, z - 0.24, z + 0.24, PORT_PAL.steelDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.08, y1: y + 0.42, r0: 0.14, r1: 0.11, sides: 6, hex: PORT_PAL.steelMid, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.42, y1: y + 0.54, r0: 0.17, r1: 0.15, sides: 6, hex: PORT_PAL.safetyYellow });
}

/**
 * Warm waterfront bollard lamp.
 */
function addLampBollard(b, { x = 0, z = 0, y = 0, height = 1.06, bodyHex = PORT_PAL.navyDeep } = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, PORT_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.088, x + 0.088, y + h - 0.24, y + h - 0.05, z - 0.088, z + 0.088, PORT_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.11, x + 0.11, y + h - 0.05, y + h, z - 0.11, z + 0.11, PORT_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Harbor light pole with cantilevered arm and warm luminaire head.
 */
function addHarborLightPole(b, { x = 0, z = 0, y = 0, height = 4.6, armDirX = 0, armDirZ = 1 } = {}) {
  addBox(b, x - 0.20, x + 0.20, y, y + 0.28, z - 0.20, z + 0.20, PORT_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.28, y1: y + height, r0: 0.11, r1: 0.065, sides: 6, hex: PORT_PAL.navyDeep });
  const tipX = x + armDirX * 0.95;
  const tipZ = z + armDirZ * 0.95;
  addStrut(b, [x, y + height - 0.18, z], [tipX, y + height + 0.14, tipZ], 0.048, PORT_PAL.steelLight, BUCKET.MATTE);
  addBox(b, tipX - 0.22, tipX + 0.22, y + height + 0.06, y + height + 0.18, tipZ - 0.18, tipZ + 0.18, PORT_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, tipX - 0.18, tipX + 0.18, y + height - 0.04, y + height + 0.06, tipZ - 0.14, tipZ + 0.14, PORT_PAL.glowWarm, BUCKET.GLOW);
}

/**
 * Timber or granite waterfront bench.
 */
function addBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, PORT_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, PORT_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, PORT_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.82, -0.32, -0.24, PORT_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, PORT_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.60, y + 0.80, -0.23, -0.16, PORT_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Grounded wind-sculpted coastal black pine (haesong).
 * Main trunk extends deep into the crown and every lateral pad has an explicit
 * branch strut penetrating >= 0.45 m into the pad center (zero floating lobes).
 */
function addCoastalBlackPine(b, {
  x = 0, z = 0, y = 0, scale = 0.92,
  leanX = 0.48, leanZ = 0.22, seed = 1,
  withPlanter = false,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = 1.42 * Math.min(1, s + 0.1);
    addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, PORT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.07, x + hw + 0.07, y + 0.40, y + 0.52, z - hw - 0.07, z + hw + 0.07, PORT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + 0.44, y + 0.54, z - hw + 0.16, z + hw - 0.16, '#485b35', BUCKET.MATTE);
    by = y + 0.50;
  } else {
    // Grounded coastal rock/soil root collar
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.10, y1: y + 0.22 * s, r0: 0.72 * s, r1: 0.44 * s, sides: 6, hex: PORT_PAL.basaltMid });
    by = y + 0.14 * s;
  }

  // Curved wind-swept trunk from base -> mid -> upper crown core (penetrates deeply into crown pad)
  const p0 = [x, by - 0.14 * s, z];
  const p1 = [x + leanX * 0.48 * s, by + 1.95 * s, z + leanZ * 0.48 * s];
  const p2 = [x + leanX * 0.98 * s, by + 3.65 * s, z + leanZ * 0.92 * s];
  const pCrown = [x + leanX * 1.12 * s, by + 4.45 * s, z + leanZ * 1.05 * s];
  addStrut(b, p0, p1, 0.21 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1, p2, 0.16 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2, pCrown, 0.12 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  // Crown apex needle pad (trunk tip pCrown sits right at its vertical center)
  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.12 * s,
    z: pCrown[2],
    rx: 1.95 * s,
    ry: 0.68 * s,
    rz: 1.78 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.14,
    sub: 0,
    flattenBottom: 0.55,
    seed: seed + 11,
  });

  // Two lateral wind-swept boughs with explicit branch struts entering each pad center
  const a0 = rng() * 0.8;
  const branches = [
    { from: p1, dx: 1.38, dy: 1.25, dz: 0.62, rx: 1.52, ry: 0.54, rz: 1.40 },
    { from: p2, dx: -1.24, dy: 0.42, dz: -0.58, rx: 1.42, ry: 0.50, rz: 1.34 },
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
      flattenBottom: 0.55,
      seed: seed + 37 + i * 29,
    });
  }
}

/**
 * Unbranded Korean coastal fishing trawler moored along X axis (bow toward -X).
 */
function addCoastalTrawler(b, { x = 0, z = 0, yWater = -0.56, scale = 1.0 } = {}) {
  const s = scale;
  const bowX = x - 6.2 * s;
  const midX = x - 2.4 * s;
  const sternX = x + 5.8 * s;
  const halfB = 1.85 * s;
  const deckY = yWater + 1.12 * s;

  // Main navy hull body (midX..sternX) with white bulwark cap & red waterline band
  addTaperedBox(
    b,
    midX, sternX - 0.15 * s, z - halfB * 0.84, z + halfB * 0.84,
    midX, sternX, z - halfB, z + halfB,
    yWater - 0.02, deckY,
    PORT_PAL.navyDeep, true, BUCKET.MATTE
  );
  // Crisp white sheer band along hull flanks (offset +0.025 m proud)
  b.pushQuad(BUCKET.MATTE, [midX, deckY - 0.24 * s, z + halfB + 0.025], [sternX - 0.04, deckY - 0.24 * s, z + halfB + 0.025], [sternX - 0.04, deckY + 0.12 * s, z + halfB + 0.025], [midX, deckY + 0.12 * s, z + halfB + 0.025], PORT_PAL.whiteBright);
  b.pushQuad(BUCKET.MATTE, [sternX - 0.04, deckY - 0.24 * s, z - halfB - 0.025], [midX, deckY - 0.24 * s, z - halfB - 0.025], [midX, deckY + 0.12 * s, z - halfB - 0.025], [sternX - 0.04, deckY + 0.12 * s, z - halfB - 0.025], PORT_PAL.whiteBright);
  // Red boot-top waterline accent band
  b.pushQuad(BUCKET.MATTE, [midX, yWater + 0.08 * s, z + halfB + 0.025], [sternX - 0.04, yWater + 0.08 * s, z + halfB + 0.025], [sternX - 0.04, yWater + 0.26 * s, z + halfB + 0.025], [midX, yWater + 0.26 * s, z + halfB + 0.025], PORT_PAL.beaconRed);
  b.pushQuad(BUCKET.MATTE, [sternX - 0.04, yWater + 0.08 * s, z - halfB - 0.025], [midX, yWater + 0.08 * s, z - halfB - 0.025], [midX, yWater + 0.26 * s, z - halfB - 0.025], [sternX - 0.04, yWater + 0.26 * s, z - halfB - 0.025], PORT_PAL.beaconRed);

  // Flared pointed trawler bow wedge (bowX..midX, bow pointing -X)
  const bowBot = [bowX + 0.55 * s, yWater + 0.04 * s, z];
  const bowTop = [bowX, deckY + 0.42 * s, z];
  const portBot = [midX, yWater - 0.02, z + halfB * 0.84];
  const portTop = [midX, deckY, z + halfB];
  const stbdBot = [midX, yWater - 0.02, z - halfB * 0.84];
  const stbdTop = [midX, deckY, z - halfB];
  // Port (+Z/-X) outward CCW: bowBot -> portBot -> portTop -> bowTop
  b.pushQuad(BUCKET.MATTE, bowBot, portBot, portTop, bowTop, PORT_PAL.navyDeep);
  // Starboard (-Z/-X) outward CCW: stbdBot -> bowBot -> bowTop -> stbdTop
  b.pushQuad(BUCKET.MATTE, stbdBot, bowBot, bowTop, stbdTop, PORT_PAL.navyDeep);
  // Foredeck triangle (+Y outward CCW: portTop -> stbdTop -> bowTop)
  b.pushTri(BUCKET.MATTE, portTop, stbdTop, bowTop, PORT_PAL.concreteLight);

  // Working deck inlay & stacked fish crates / orange buoys on foredeck
  b.pushQuad(BUCKET.MATTE, [midX + 0.1, deckY + 0.025, z + halfB * 0.82], [sternX - 0.2, deckY + 0.025, z + halfB * 0.82], [sternX - 0.2, deckY + 0.025, z - halfB * 0.82], [midX + 0.1, deckY + 0.025, z - halfB * 0.82], PORT_PAL.cedarMid);
  addBox(b, x - 2.1 * s, x - 0.8 * s, deckY + 0.02, deckY + 0.62 * s, z - 1.0 * s, z + 0.1 * s, PORT_PAL.crateBlue, BUCKET.MATTE);
  addBox(b, x - 1.9 * s, x - 1.1 * s, deckY + 0.02, deckY + 0.55 * s, z + 0.35 * s, z + 1.15 * s, PORT_PAL.buoyOrange, BUCKET.MATTE);

  // White coastal wheelhouse cabin (aft-mid) with warm helm windows (BUCKET.GLOW)
  const cabX0 = x + 0.6 * s;
  const cabX1 = x + 4.0 * s;
  const cabY1 = deckY + 2.25 * s;
  addBox(b, cabX0, cabX1, deckY, cabY1, z - 1.25 * s, z + 1.25 * s, PORT_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, cabX0 - 0.18 * s, cabX1 + 0.18 * s, cabY1, cabY1 + 0.24 * s, z - 1.38 * s, z + 1.38 * s, PORT_PAL.navyMid, BUCKET.MATTE);
  // Forward (-X) and side (+Z/-Z) wheelhouse bridge glow panes (offset 0.03 m proud)
  b.pushQuad(BUCKET.GLOW, [cabX0 - 0.03, deckY + 1.18 * s, z - 0.95 * s], [cabX0 - 0.03, deckY + 1.18 * s, z + 0.95 * s], [cabX0 - 0.03, cabY1 - 0.20 * s, z + 0.95 * s], [cabX0 - 0.03, cabY1 - 0.20 * s, z - 0.95 * s], PORT_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [cabX0 + 0.25 * s, deckY + 1.22 * s, z + 1.28 * s], [cabX1 - 0.45 * s, deckY + 1.22 * s, z + 1.28 * s], [cabX1 - 0.45 * s, cabY1 - 0.22 * s, z + 1.28 * s], [cabX0 + 0.25 * s, cabY1 - 0.22 * s, z + 1.28 * s], PORT_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [cabX1 - 0.45 * s, deckY + 1.22 * s, z - 1.28 * s], [cabX0 + 0.25 * s, deckY + 1.22 * s, z - 1.28 * s], [cabX0 + 0.25 * s, cabY1 - 0.22 * s, z - 1.28 * s], [cabX1 - 0.45 * s, cabY1 - 0.22 * s, z - 1.28 * s], PORT_PAL.glowGlass);

  // Exhaust funnel & A-frame gantry mast with overhead deck work light bar
  addPolyFrustum(b, { cx: x + 3.2 * s, cz: z, y0: cabY1 + 0.24 * s, y1: cabY1 + 1.45 * s, r0: 0.26 * s, r1: 0.22 * s, sides: 6, hex: PORT_PAL.beaconRed });
  const mastTop = [x + 1.4 * s, cabY1 + 2.65 * s, z];
  addStrut(b, [x + 1.4 * s, cabY1 + 0.22 * s, z - 0.85 * s], mastTop, 0.07 * s, PORT_PAL.galvSteel, BUCKET.MATTE);
  addStrut(b, [x + 1.4 * s, cabY1 + 0.22 * s, z + 0.85 * s], mastTop, 0.07 * s, PORT_PAL.galvSteel, BUCKET.MATTE);
  addStrut(b, mastTop, [x - 3.6 * s, deckY + 2.65 * s, z], 0.045 * s, PORT_PAL.steelLight, BUCKET.MATTE);
  // Warm fishing lamp bulbs along the wire mast
  for (const lx of [-2.4, -0.8, 0.8]) {
    addBox(b, x + lx * s - 0.14 * s, x + lx * s + 0.14 * s, cabY1 + 2.05 * s, cabY1 + 2.30 * s, z - 0.14 * s, z + 0.14 * s, PORT_PAL.glowBeacon, BUCKET.GLOW);
  }
}

/**
 * Small unbranded coastal FRP/wooden fishing boat moored along Z axis (bow toward +Z).
 */
function addSmallFishingBoat(b, { x = 0, z = 0, yWater = -0.56, scale = 1.0, hullHex = PORT_PAL.whiteBright, stripeHex = PORT_PAL.navyBright, hasCabin = false } = {}) {
  const s = scale;
  const sternZ = z - 2.6 * s;
  const midZ = z + 0.9 * s;
  const bowZ = z + 2.9 * s;
  const halfB = 1.02 * s;
  const deckY = yWater + 0.72 * s;

  addTaperedBox(
    b,
    x - halfB * 0.82, x + halfB * 0.82, sternZ, midZ,
    x - halfB, x + halfB, sternZ, midZ,
    yWater - 0.02, deckY,
    hullHex, true, BUCKET.MATTE
  );
  // Side color sheer stripe (offset 0.022 m proud)
  b.pushQuad(BUCKET.MATTE, [x + halfB + 0.022, deckY - 0.20 * s, midZ], [x + halfB + 0.022, deckY - 0.20 * s, sternZ + 0.04], [x + halfB + 0.022, deckY - 0.02 * s, sternZ + 0.04], [x + halfB + 0.022, deckY - 0.02 * s, midZ], stripeHex);
  b.pushQuad(BUCKET.MATTE, [x - halfB - 0.022, deckY - 0.20 * s, sternZ + 0.04], [x - halfB - 0.022, deckY - 0.20 * s, midZ], [x - halfB - 0.022, deckY - 0.02 * s, midZ], [x - halfB - 0.022, deckY - 0.02 * s, sternZ + 0.04], stripeHex);

  // Pointed bow wedge toward +Z
  const bowBot = [x, yWater + 0.05 * s, bowZ - 0.30 * s];
  const bowTop = [x, deckY + 0.24 * s, bowZ];
  const eBot = [x + halfB * 0.82, yWater - 0.02, midZ];
  const eTop = [x + halfB, deckY, midZ];
  const wBot = [x - halfB * 0.82, yWater - 0.02, midZ];
  const wTop = [x - halfB, deckY, midZ];
  // East (+X/+Z) outward CCW: bowBot -> eBot -> eTop -> bowTop
  b.pushQuad(BUCKET.MATTE, bowBot, eBot, eTop, bowTop, hullHex);
  // West (-X/+Z) outward CCW: wBot -> bowBot -> bowTop -> wTop
  b.pushQuad(BUCKET.MATTE, wBot, bowBot, bowTop, wTop, hullHex);
  // Foredeck (+Y outward CCW: wTop -> bowTop -> eTop)
  b.pushTri(BUCKET.MATTE, wTop, bowTop, eTop, PORT_PAL.whitePanel);

  // Inner timber cockpit floor & blue fishing basket
  b.pushQuad(BUCKET.MATTE, [x - halfB * 0.72, deckY + 0.02, midZ - 0.1], [x + halfB * 0.72, deckY + 0.02, midZ - 0.1], [x + halfB * 0.72, deckY + 0.02, sternZ + 0.18], [x - halfB * 0.72, deckY + 0.02, sternZ + 0.18], PORT_PAL.cedarLight);
  addBox(b, x - 0.45 * s, x + 0.35 * s, deckY + 0.02, deckY + 0.44 * s, z + 0.05 * s, z + 0.75 * s, PORT_PAL.buoyOrange, BUCKET.MATTE);

  if (hasCabin) {
    // Compact white steering wheelhouse + mast lamp
    addBox(b, x - 0.72 * s, x + 0.72 * s, deckY, deckY + 1.48 * s, sternZ + 0.45 * s, z - 0.25 * s, PORT_PAL.whiteBright, BUCKET.MATTE);
    addBox(b, x - 0.78 * s, x + 0.78 * s, deckY + 1.48 * s, deckY + 1.64 * s, sternZ + 0.35 * s, z - 0.15 * s, stripeHex, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [x - 0.56 * s, deckY + 0.75 * s, z - 0.22 * s], [x + 0.56 * s, deckY + 0.75 * s, z - 0.22 * s], [x + 0.56 * s, deckY + 1.32 * s, z - 0.22 * s], [x - 0.56 * s, deckY + 1.32 * s, z - 0.22 * s], PORT_PAL.glowWarm);
    addPolyFrustum(b, { cx: x, cz: z - 1.15 * s, y0: deckY + 1.64 * s, y1: deckY + 2.90 * s, r0: 0.06 * s, r1: 0.04 * s, sides: 4, hex: PORT_PAL.galvSteel });
    addBox(b, x - 0.14 * s, x + 0.14 * s, deckY + 2.90 * s, deckY + 3.12 * s, z - 1.29 * s, z - 1.01 * s, PORT_PAL.glowBeacon, BUCKET.GLOW);
  } else {
    // Open tiller console & short flag/work-lamp post
    addBox(b, x - 0.42 * s, x + 0.42 * s, deckY, deckY + 1.02 * s, sternZ + 0.55 * s, sternZ + 1.25 * s, PORT_PAL.whitePanel, BUCKET.MATTE);
    addBox(b, x - 0.45 * s, x + 0.45 * s, deckY + 0.96 * s, deckY + 1.12 * s, sternZ + 0.50 * s, sternZ + 1.30 * s, stripeHex, BUCKET.MATTE);
    addPolyFrustum(b, { cx: x, cz: sternZ + 0.90 * s, y0: deckY + 1.12 * s, y1: deckY + 2.45 * s, r0: 0.05 * s, r1: 0.035 * s, sides: 4, hex: PORT_PAL.galvSteel });
    addBox(b, x - 0.12 * s, x + 0.12 * s, deckY + 2.45 * s, deckY + 2.66 * s, sternZ + 0.78 * s, sternZ + 1.02 * s, PORT_PAL.glowWarm, BUCKET.GLOW);
  }
}

// ============================================================================
// Archetype 1: National Fishing Port Live-Fish Auction Hall & Breakwater
// (46.0 x 28.0 x 11.50 m, deep basalt seawall skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildFishingPortAuction() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.14 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9401,
  });

  // 1) Deep Basalt Seawall Plinth Skirt with topSurface: false so harbor mooring slip is unoccluded!
  // Base footprint: 46.0 x 28.0 m (x: -23..+23, z: -14..+14), minY = -6.00 m.
  addTerrainPlinthSkirt(b, {
    x0: -22.4, x1: 22.4, z0: -13.4, z1: 13.4,
    topY: -0.58,
    skirtDepth: 5.42,
    topHex: PORT_PAL.concreteLight,
    sideHex: PORT_PAL.basaltMid,
    copingHex: PORT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded recessed harbor water slip on seaward south side (x: -22.45..+15.7, z: +8.2..+13.45)
  b.pushQuad(BUCKET.MATTE, [-22.45, -0.58, 13.45], [15.7, -0.58, 13.45], [15.7, -0.58, 8.18], [-22.45, -0.58, 8.18], PORT_PAL.seaDeep);
  b.pushQuad(BUCKET.MATTE, [-21.2, -0.555, 13.0], [14.8, -0.555, 13.0], [14.8, -0.555, 8.5], [-21.2, -0.555, 8.5], PORT_PAL.seaMid);

  // Main Concrete Quay Apron Deck (landward + working promenade z: -13.45..+8.2, walkable z: +3..+8.2)
  addBox(b, -22.45, 22.45, -0.58, 0.12, -13.45, 8.20, PORT_PAL.concreteLight, BUCKET.MATTE);
  // Subtle concrete apron working strip & safety yellow quay edge stripe (offset +0.022 m)
  b.pushQuad(BUCKET.MATTE, [-22.0, 0.142, 8.14], [15.6, 0.142, 8.14], [15.6, 0.142, 7.78], [-22.0, 0.142, 7.78], PORT_PAL.safetyYellow);
  b.pushQuad(BUCKET.MATTE, [-21.5, 0.138, 7.40], [15.2, 0.138, 7.40], [15.2, 0.138, 3.20], [-21.5, 0.138, 3.20], PORT_PAL.concreteMid);

  // Mooring bollards along quay edge & dark rubber fenders on vertical seaward quay wall (z = 8.22..8.36)
  for (const bx of [-19.0, -13.0, -7.0, -1.0, 5.0, 11.0]) {
    addMooringBollard(b, { x: bx, z: 7.45, y: 0.12 });
    addBox(b, bx - 0.65, bx + 0.65, -0.42, 0.04, 8.22, 8.38, PORT_PAL.rubberDark, BUCKET.MATTE);
  }

  // 2) Clear-Span Arched-Roof Live-Fish Auction Hall (x: -16.0..+6.0, z: -11.0..+3.0, height 9.20 m)
  addBox(b, -16.0, 6.0, 0.12, 0.34, -11.0, 3.0, PORT_PAL.graniteMid, BUCKET.MATTE);
  // Solid corrugated north rear wall & partial side walls (seaward +Z bays remain wide open!)
  addBox(b, -16.0, 6.0, 0.34, 5.45, -11.0, -10.65, PORT_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -16.0, -15.62, 0.34, 5.45, -10.65, -1.8, PORT_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, 5.62, 6.0, 0.34, 5.45, -10.65, -1.8, PORT_PAL.whitePanel, BUCKET.MATTE);
  // Exterior navy wainscot dado & crisp vertical corrugated accent ribs on north/west walls
  addBox(b, -16.04, 6.04, 0.34, 1.85, -11.04, -10.98, PORT_PAL.navyMid, BUCKET.MATTE);
  for (const cx of [-15.7, -11.3, -6.9, -2.5, 1.9, 5.7]) {
    addPillar(b, cx - 0.18, cx + 0.18, 0.34, 5.65, 2.62, 2.98, PORT_PAL.galvSteel, BUCKET.MATTE);
    addPillar(b, cx - 0.18, cx + 0.18, 0.34, 5.65, -10.98, -10.62, PORT_PAL.galvSteel, BUCKET.MATTE);
    // Steel knee-brace struts supporting the clear-span barrel roof
    addStrut(b, [cx, 4.45, 2.78], [cx, 5.75, 1.65], 0.08, PORT_PAL.steelMid, BUCKET.MATTE);
    addStrut(b, [cx, 4.45, -10.78], [cx, 5.75, -9.65], 0.08, PORT_PAL.steelMid, BUCKET.MATTE);
  }

  // Barrel-Arched Steel Auction Hall Roof (6 smooth Z-stations, cresting cleanly at y = 9.20 m)
  const archStations = [
    { z: -11.7, yBot: 5.20, yTop: 5.62 },
    { z: -8.6,  yBot: 7.45, yTop: 7.90 },
    { z: -5.5,  yBot: 8.55, yTop: 9.05 },
    { z: -3.5,  yBot: 8.70, yTop: 9.20 },
    { z: -0.4,  yBot: 7.60, yTop: 8.05 },
    { z: 3.9,   yBot: 5.35, yTop: 5.78 },
  ];
  const ax0 = -16.5;
  const ax1 = 6.5;
  for (let i = 0; i < archStations.length - 1; i++) {
    const a = archStations[i];
    const c = archStations[i + 1];
    // Top roof (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [ax0, c.yTop, c.z], [ax1, c.yTop, c.z], [ax1, a.yTop, a.z], [ax0, a.yTop, a.z], i % 2 === 0 ? PORT_PAL.roofBlue : PORT_PAL.roofSlate);
    // Underside soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [ax0, a.yBot, a.z], [ax1, a.yBot, a.z], [ax1, c.yBot, c.z], [ax0, c.yBot, c.z], PORT_PAL.silverLight);
    // West (-X) & East (+X) arch gable tympanum rims
    b.pushQuad(BUCKET.MATTE, [ax0, a.yBot, a.z], [ax0, c.yBot, c.z], [ax0, c.yTop, c.z], [ax0, a.yTop, a.z], PORT_PAL.whiteBright);
    b.pushQuad(BUCKET.MATTE, [ax1, c.yBot, c.z], [ax1, a.yBot, a.z], [ax1, a.yTop, a.z], [ax1, c.yTop, c.z], PORT_PAL.whiteBright);
  }
  const as0 = archStations[0];
  const asL = archStations[archStations.length - 1];
  // Front (+Z) & Rear (-Z) unbranded navy fisheries fascia + warm eave light bar (offset 0.03 m proud)
  b.pushQuad(BUCKET.MATTE, [ax1, as0.yBot, as0.z], [ax0, as0.yBot, as0.z], [ax0, as0.yTop, as0.z], [ax1, as0.yTop, as0.z], PORT_PAL.navyDeep);
  b.pushQuad(BUCKET.MATTE, [ax0, asL.yBot, asL.z], [ax1, asL.yBot, asL.z], [ax1, asL.yTop, asL.z], [ax0, asL.yTop, asL.z], PORT_PAL.navyDeep);
  addBox(b, -15.6, 5.6, 5.42, 6.22, 3.65, 3.96, PORT_PAL.navyMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-14.8, 5.54, 3.99], [4.8, 5.54, 3.99], [4.8, 5.74, 3.99], [-14.8, 5.74, 3.99], PORT_PAL.glowWarm);
  // Overhead interior auction bay strip lights mounted in solid steel housings suspended from barrel soffit
  for (const [lz, rodTopY] of [[-5.8, 8.62], [-1.6, 8.18]]) {
    // Solid dark-steel luminaire housing directly above glow diffuser (+0.015 m clearance)
    addBox(b, -14.12, 4.12, 5.235, 5.44, lz - 0.34, lz + 0.34, PORT_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    // Vertical steel pendant rods connecting housing cleanly into barrel-arch roof soffit
    for (const px of [-12.5, -7.5, -2.5, 2.5]) {
      addPillar(b, px - 0.045, px + 0.045, 5.42, rodTopY, lz - 0.045, lz + 0.045, PORT_PAL.steelMid, BUCKET.MATTE);
    }
    // Downward-facing (-Y) linear LED diffuser strip
    b.pushQuad(BUCKET.GLOW, [-14.0, 5.22, lz - 0.28], [4.0, 5.22, lz - 0.28], [4.0, 5.22, lz + 0.28], [-14.0, 5.22, lz + 0.28], PORT_PAL.glowSoft);
  }

  // Interior Live-Fish Auction Floor: 4 Tiled Blue-Teal Live-Fish Tanks + Fish Crates + Auctioneer Podium
  for (let i = 0; i < 4; i++) {
    const tx0 = -14.4 + i * 4.6;
    const tx1 = tx0 + 3.8;
    addBox(b, tx0, tx1, 0.34, 1.38, -9.8, -7.2, PORT_PAL.whitePanel, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [tx0 + 0.18, 1.40, -7.38], [tx1 - 0.18, 1.40, -7.38], [tx1 - 0.18, 1.40, -9.62], [tx0 + 0.18, 1.40, -9.62], PORT_PAL.tealTank);
    b.pushQuad(BUCKET.MATTE, [tx0 + 0.16, 0.56, -7.17], [tx1 - 0.16, 0.56, -7.17], [tx1 - 0.16, 1.24, -7.17], [tx0 + 0.16, 1.24, -7.17], PORT_PAL.tealMid);
  }
  // Stacked blue and white insulated live-fish crates on pallets across the open seaward floor
  for (const [cx, cz, stackH, hex] of [
    [-13.4, -4.4, 0.96, PORT_PAL.crateBlue],
    [-10.2, -4.2, 0.72, PORT_PAL.whiteBright],
    [-6.6, -4.4, 1.05, PORT_PAL.crateLight],
    [-3.2, -4.2, 0.84, PORT_PAL.crateBlue],
    [0.4, -4.4, 0.92, PORT_PAL.whiteBright],
    [-12.2, -0.8, 0.68, PORT_PAL.crateLight],
    [-8.4, -0.6, 0.82, PORT_PAL.crateBlue],
    [-4.6, -0.8, 0.64, PORT_PAL.whiteBright],
    [-0.8, -0.6, 0.76, PORT_PAL.crateBlue],
  ]) {
    addBox(b, cx - 1.05, cx + 1.05, 0.34, 0.46, cz - 0.75, cz + 0.75, PORT_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, cx - 0.96, cx + 0.96, 0.46, 0.46 + stackH, cz - 0.68, cz + 0.68, hex, BUCKET.MATTE);
  }
  // Auctioneer Podium & Glowing Digital Price Display at east bay
  addBox(b, 2.4, 4.8, 0.34, 1.48, -3.2, -1.0, PORT_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, 2.2, 5.0, 2.75, 4.15, -10.58, -10.30, PORT_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [2.35, 2.90, -10.27], [4.85, 2.90, -10.27], [4.85, 4.00, -10.27], [2.35, 4.00, -10.27], PORT_PAL.glowBeacon);

  // 3) 2-Story Fisheries Co-op Office & Vertical Ice Tower (x: +7.0..+17.0, z: -10.0..+2.0, peak 11.50 m)
  const offY1 = 7.75;
  addBox(b, 7.0, 15.6, 0.12, 0.42, -9.8, 2.0, PORT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 7.2, 15.4, 0.42, offY1, -9.6, 1.8, PORT_PAL.whiteBright, BUCKET.MATTE);
  // Horizontal navy co-op belt courses & roof parapet
  addBox(b, 7.12, 15.48, 3.85, 4.35, -9.68, 1.88, PORT_PAL.navyMid, BUCKET.MATTE);
  addBox(b, 7.08, 15.52, offY1 - 0.45, offY1 + 0.25, -9.72, 1.92, PORT_PAL.navyDeep, BUCKET.MATTE);
  // Projecting seaward (+Z) entry canopy over co-op entrance
  addBox(b, 8.2, 14.4, 3.45, 3.85, 1.80, 3.05, PORT_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [8.6, 3.42, 2.05], [14.0, 3.42, 2.05], [14.0, 3.42, 2.85], [8.6, 3.42, 2.85], PORT_PAL.glowWarm);
  // Glazed office windows on +Z (seaward) & -Z (landward), offset 0.03 m proud
  for (let i = 0; i < 3; i++) {
    const wx0 = 7.8 + i * 2.4;
    const wx1 = wx0 + 2.0;
    const lit1 = i !== 0;
    const lit2 = i === 1;
    // +Z windows (outward +Z)
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [wx0, 1.25, 1.83], [wx1, 1.25, 1.83], [wx1, 3.30, 1.83], [wx0, 3.30, 1.83], lit1 ? PORT_PAL.glowGlass : PORT_PAL.glassSky);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [wx0, 4.75, 1.83], [wx1, 4.75, 1.83], [wx1, 6.85, 1.83], [wx0, 6.85, 1.83], lit2 ? PORT_PAL.glowSoft : PORT_PAL.glassSky);
    // -Z windows (outward -Z)
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [wx1, 4.75, -9.63], [wx0, 4.75, -9.63], [wx0, 6.85, -9.63], [wx1, 6.85, -9.63], lit2 ? PORT_PAL.glowSoft : PORT_PAL.glassMid);
  }
  // Vertical Flake-Ice Tower (x: +13.4..+16.9, z: -9.76..-4.36, peaking cleanly at 11.50 m)
  addBox(b, 13.4, 16.9, 0.42, 10.65, -9.76, -4.36, PORT_PAL.silverLight, BUCKET.MATTE);
  addBox(b, 13.30, 17.00, 9.85, 10.75, -9.86, -4.26, PORT_PAL.navyBright, BUCKET.MATTE);
  addBox(b, 13.70, 16.60, 10.75, 11.20, -9.30, -4.82, PORT_PAL.concreteDark, BUCKET.MATTE);
  // Roof warning beacon mast reaching 11.50 m
  addPolyFrustum(b, { cx: 15.15, cz: -7.06, y0: 11.20, y1: 11.50, r0: 0.24, r1: 0.16, sides: 6, hex: PORT_PAL.glowBeacon, bucket: BUCKET.GLOW });
  // Angled galvanized steel ice-delivery chute arm extending toward quay apron
  addStrut(b, [15.15, 7.6, -4.36], [15.15, 4.2, 2.2], 0.22, PORT_PAL.galvSteel, BUCKET.MATTE);
  addStrut(b, [15.15, 4.2, 2.2], [15.15, 2.8, 2.2], 0.18, PORT_PAL.steelDark, BUCKET.MATTE);

  // 4) Concrete Breakwater Arm & Red/White Harbor Beacon (x: +16.0..+22.0, z: +6.0..+13.0, peak 10.20 m)
  addBox(b, 15.7, 22.45, -0.58, 0.56, 8.20, 13.45, PORT_PAL.concreteMid, BUCKET.MATTE);
  // Step transition apron connecting quay deck to raised breakwater arm
  addBox(b, 15.7, 22.40, 0.12, 0.56, 5.85, 8.20, PORT_PAL.concreteMid, BUCKET.MATTE);
  // Raised concrete wave parapet wall along outer east/south breakwater edge (non-overlapping corner)
  addBox(b, 21.35, 22.40, 0.56, 1.72, 6.0, 12.42, PORT_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 15.72, 22.40, 0.56, 1.72, 12.42, 13.42, PORT_PAL.concreteLight, BUCKET.MATTE);
  // Iconic Red-and-White Breakwater Lighthouse Beacon at (19.0, 9.8), peaking cleanly at 10.20 m
  const bcX = 19.0;
  const bcZ = 9.8;
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 0.56, y1: 1.95, r0: 1.75, r1: 1.48, sides: 8, hex: PORT_PAL.concreteDark });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 1.95, y1: 3.90, r0: 1.32, r1: 1.18, sides: 8, hex: PORT_PAL.beaconRed, capTop: false });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 3.90, y1: 5.85, r0: 1.18, r1: 1.04, sides: 8, hex: PORT_PAL.whiteBright, capTop: false });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 5.85, y1: 7.75, r0: 1.04, r1: 0.90, sides: 8, hex: PORT_PAL.beaconRed, capTop: false });
  // Gallery deck & dark collar
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 7.75, y1: 8.20, r0: 1.24, r1: 1.24, sides: 8, hex: PORT_PAL.whiteBright });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 8.20, y1: 8.38, r0: 1.26, r1: 1.26, sides: 8, hex: PORT_PAL.steelDark, capTop: false });
  // Glowing red-amber harbor beacon lantern room (BUCKET.GLOW)
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 8.38, y1: 9.36, r0: 0.72, r1: 0.72, sides: 8, hex: PORT_PAL.glowRed, bucket: BUCKET.GLOW, capTop: false });
  // Domed red lantern cap & finial reaching 10.20 m
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 9.36, y1: 9.88, r0: 0.88, r1: 0.34, sides: 8, hex: PORT_PAL.beaconRed });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 9.88, y1: 10.20, r0: 0.14, r1: 0.04, sides: 6, hex: PORT_PAL.whiteBright });

  // 5) Unbranded Coastal Fishing Trawler Moored in the Harbor Basin (z = +10.8, yWater = -0.56 m)
  addCoastalTrawler(b, { x: -6.5, z: 10.85, yWater: -0.56, scale: 1.04 });

  // 6) Harbor Light Poles, Bench & Grounded Coastal Pine Planter
  addHarborLightPole(b, { x: -19.8, z: 4.5, y: 0.12, height: 4.8, armDirX: 0, armDirZ: 1 });
  addHarborLightPole(b, { x: -19.8, z: -4.5, y: 0.12, height: 4.8, armDirX: 1, armDirZ: 0 });
  addHarborLightPole(b, { x: 19.8, z: 1.2, y: 0.12, height: 4.8, armDirX: -1, armDirZ: 0 });
  addBench(b, { x: -19.5, z: 0.4, y: 0.12, ry: Math.PI * 0.5, length: 2.4, style: 'timber' });
  addCoastalBlackPine(b, { x: -19.6, z: -10.2, y: 0.12, scale: 0.88, leanX: 0.42, leanZ: 0.25, seed: 9417, withPlanter: true });

  return b;
}

// ============================================================================
// Archetype 2: Village Cove Pavilion & Timber Fishing Pier
// (36.0 x 26.0 x 8.80 m, basalt cove skirt minY = -6.0 m, unoccluded cove!)
// ============================================================================
function buildFishingPortPier() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.10 },
    emissive: [0.95, 0.78, 0.42],
    seed: 9501,
  });

  // 1) Deep Basalt Cove Embankment Skirt with topSurface: false so cove water & boats are 100% unoccluded!
  // Base footprint: 36.0 x 26.0 m (x: -18..+18, z: -13..+13), minY = -6.00 m.
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -12.4, z1: 12.4,
    topY: -0.58,
    skirtDepth: 5.42,
    topHex: PORT_PAL.graniteLight,
    sideHex: PORT_PAL.basaltMid,
    copingHex: PORT_PAL.basaltDark,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Unoccluded recessed coastal cove water surface (+Z half, z: +1.5..+12.48)
  b.pushQuad(BUCKET.MATTE, [-17.48, -0.58, 12.48], [17.48, -0.58, 12.48], [17.48, -0.58, 1.48], [-17.48, -0.58, 1.48], PORT_PAL.seaDeep);
  b.pushQuad(BUCKET.MATTE, [-15.2, -0.555, 11.9], [16.4, -0.555, 11.9], [16.4, -0.555, 1.9], [-15.2, -0.555, 1.9], PORT_PAL.seaShallow);

  // Landward Basalt-and-Granite Cove Embankment Deck (z: -12.48..+1.52, y: -0.58..+0.20)
  addBox(b, -17.48, 17.48, -0.58, 0.14, -12.48, 1.52, PORT_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -17.38, 17.38, 0.14, 0.22, -12.38, 1.48, PORT_PAL.graniteLight, BUCKET.MATTE);
  // Stone seawall coping along the cove embankment edge (z: +1.15..+1.58)
  addBox(b, -17.42, 17.42, 0.16, 0.30, 1.15, 1.58, PORT_PAL.graniteMid, BUCKET.MATTE);
  // Sheltered west basalt headland promontory (x: -17.48..-11.6, z: +1.52..+6.80, non-overlapping with deck)
  addBox(b, -17.48, -11.6, -0.58, 0.32, 1.52, 6.80, PORT_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -17.20, -11.9, 0.32, 0.42, 1.70, 6.50, PORT_PAL.graniteMid, BUCKET.MATTE);

  // 2) Hexagonal Coastal Wooden Pavilion on Granite Plinth (cx = -8.0, cz = -3.0, peak = 8.80 m)
  addJeongjaPavilion(b, {
    x: -8.0,
    z: -3.0,
    y: 0.22,
    radius: 3.55,
    sides: 6,
    ry: Math.PI / 6,
    podiumH: 1.32,
    colH: 3.16,
    roofH: 3.12,
    openBay: 1,
    glow: true,
    skirtDepth: 0,
  });

  // 3) Timber-Deck Fishing Pier Extending Seaward (x: +2.2..+8.4, z: +1.58..+11.4, walkable!)
  // Pier concrete pilings reaching cleanly down to cove floor (-0.60)
  for (const px of [2.65, 7.95]) {
    for (const pz of [3.2, 6.0, 8.8, 11.0]) {
      addPolyFrustum(b, { cx: px, cz: pz, y0: -0.60, y1: -0.14, r0: 0.24, r1: 0.22, sides: 6, hex: PORT_PAL.concreteDark, capTop: false });
    }
  }
  // Concrete pier deck beam & warm cedar timber plank deck (cleanly abutting coping at z = 1.58)
  addBox(b, 2.20, 8.40, -0.14, 0.06, 1.58, 11.40, PORT_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, 2.24, 8.36, 0.06, 0.24, 1.58, 11.36, PORT_PAL.cedarLight, BUCKET.MATTE);
  // Subtle dark timber plank seam curbs along pier edge (offset proud above timber deck)
  addBox(b, 2.22, 2.42, 0.24, 0.32, 1.60, 11.34, PORT_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, 8.18, 8.38, 0.24, 0.32, 1.60, 11.34, PORT_PAL.cedarDark, BUCKET.MATTE);

  // Crisp White Steel Safety Railings along West edge (x = 2.32) and Seaward end (z = 11.24)
  // Posts terminate cleanly under top rail (y = 1.14), and horizontal rails stand >= 0.02 m proud!
  for (const rz of [1.85, 4.2, 6.6, 9.0, 11.24]) {
    addPillar(b, 2.28, 2.36, 0.32, 1.14, rz - 0.04, rz + 0.04, PORT_PAL.whiteBright, BUCKET.MATTE);
  }
  addBox(b, 2.25, 2.39, 1.14, 1.24, 1.80, 11.30, PORT_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, 2.26, 2.38, 0.68, 0.75, 1.89, 11.18, PORT_PAL.whitePanel, BUCKET.MATTE);
  for (const rx of [4.3, 6.3, 8.24]) {
    addPillar(b, rx - 0.04, rx + 0.04, 0.32, 1.14, 11.20, 11.28, PORT_PAL.whiteBright, BUCKET.MATTE);
  }
  addBox(b, 2.40, 8.30, 1.14, 1.24, 11.18, 11.30, PORT_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, 2.40, 8.20, 0.68, 0.75, 11.18, 11.30, PORT_PAL.whitePanel, BUCKET.MATTE);

  // East mooring side cleats & dark rubber dock fenders (x = 8.40..8.54)
  for (const cz of [3.5, 6.5, 9.5]) {
    addBox(b, 8.05, 8.36, 0.32, 0.44, cz - 0.22, cz + 0.22, PORT_PAL.steelDark, BUCKET.MATTE);
    addBox(b, 8.40, 8.54, -0.34, 0.14, cz - 0.65, cz + 0.65, PORT_PAL.rubberDark, BUCKET.MATTE);
  }
  // Pier-head navigation beacon post with warm lantern at (2.75, 10.85)
  addPolyFrustum(b, { cx: 2.75, cz: 10.85, y0: 0.24, y1: 2.85, r0: 0.14, r1: 0.10, sides: 6, hex: PORT_PAL.whiteBright, capTop: false });
  addPolyFrustum(b, { cx: 2.75, cz: 10.85, y0: 2.85, y1: 3.25, r0: 0.18, r1: 0.18, sides: 6, hex: PORT_PAL.glowBeacon, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: 2.75, cz: 10.85, y0: 3.25, y1: 3.48, r0: 0.22, r1: 0.06, sides: 6, hex: PORT_PAL.beaconRed });

  // 4) 2 Small Unbranded Coastal Fishing Boats Moored Alongside East Side of Pier
  addSmallFishingBoat(b, { x: 11.4, z: 4.5, yWater: -0.56, scale: 0.96, hullHex: PORT_PAL.whiteBright, stripeHex: PORT_PAL.navyBright, hasCabin: false });
  addSmallFishingBoat(b, { x: 12.6, z: 8.6, yWater: -0.56, scale: 1.04, hullHex: PORT_PAL.whitePanel, stripeHex: PORT_PAL.tealMid, hasCabin: true });

  // 5) Village Fisheries Kiosk & Coastal Fish Drying Rack (x: +6.0..+14.0, z: -10.5..-5.5, h ~4.35 m)
  // Village Fisheries Kiosk (x: +6.1..+11.1, z: -10.2..-6.0)
  addBox(b, 6.0, 11.2, 0.22, 0.44, -10.3, -5.9, PORT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 6.2, 11.0, 0.44, 3.10, -10.1, -6.1, PORT_PAL.whiteBright, BUCKET.MATTE);
  addBox(b, 6.16, 11.04, 0.44, 1.35, -10.14, -6.06, PORT_PAL.basaltMid, BUCKET.MATTE);
  // Glowing seaward counter window & blue striped awning facing cove (+Z at z = -6.07)
  b.pushQuad(BUCKET.GLOW, [6.75, 1.48, -6.07], [10.45, 1.48, -6.07], [10.45, 2.65, -6.07], [6.75, 2.65, -6.07], PORT_PAL.glowWarm);
  addBox(b, 6.45, 10.75, 2.68, 2.96, -6.10, -5.15, PORT_PAL.navyMid, BUCKET.MATTE);
  // Crisp pitched gable roof over kiosk (peaking at y = 4.35 m)
  const kx0 = 5.75;
  const kx1 = 11.45;
  const kRidgeZ = -8.10;
  const kEaveY = 3.10;
  const kPeakY = 4.35;
  // South slope (+Z/+Y outward CCW)
  b.pushQuad(BUCKET.MATTE, [kx0, kEaveY, -5.55], [kx1, kEaveY, -5.55], [kx1, kPeakY, kRidgeZ], [kx0, kPeakY, kRidgeZ], PORT_PAL.roofBlue);
  // North slope (-Z/+Y outward CCW)
  b.pushQuad(BUCKET.MATTE, [kx1, kEaveY, -10.65], [kx0, kEaveY, -10.65], [kx0, kPeakY, kRidgeZ], [kx1, kPeakY, kRidgeZ], PORT_PAL.roofSlate);
  // West (-X) & East (+X) gable triangles (starting cleanly at y = 3.10)
  b.pushTri(BUCKET.MATTE, [6.2, kEaveY, -10.1], [6.2, kEaveY, -6.1], [6.2, kPeakY - 0.1, kRidgeZ], PORT_PAL.whitePanel);
  b.pushTri(BUCKET.MATTE, [11.0, kEaveY, -6.1], [11.0, kEaveY, -10.1], [11.0, kPeakY - 0.1, kRidgeZ], PORT_PAL.whitePanel);
  // Stacked blue fish trays & orange traps beside kiosk
  addBox(b, 6.5, 8.1, 0.22, 0.78, -5.65, -4.85, PORT_PAL.crateBlue, BUCKET.MATTE);
  addBox(b, 8.4, 9.7, 0.22, 0.68, -5.65, -4.90, PORT_PAL.buoyOrange, BUCKET.MATTE);

  // Traditional Wooden Coastal Fish-Drying Rack (x: +11.8..+14.0, z: -9.8..-6.0)
  for (const rz of [-9.6, -7.9, -6.2]) {
    addStrut(b, [12.0, 0.22, rz], [12.9, 2.65, rz], 0.065, PORT_PAL.cedarDark, BUCKET.MATTE);
    addStrut(b, [13.8, 0.22, rz], [12.9, 2.65, rz], 0.065, PORT_PAL.cedarDark, BUCKET.MATTE);
  }
  addBox(b, 12.82, 12.98, 2.55, 2.68, -9.75, -6.05, PORT_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, 12.25, 12.39, 1.65, 1.76, -9.75, -6.05, PORT_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, 13.41, 13.55, 1.65, 1.76, -9.75, -6.05, PORT_PAL.cedarMid, BUCKET.MATTE);
  // Rows of sun-drying seafood strips hanging from the cedar crossbars
  for (const dz of [-9.1, -8.35, -7.45, -6.7]) {
    addBox(b, 12.78, 13.02, 1.85, 2.55, dz - 0.24, dz + 0.24, PORT_PAL.driedFish, BUCKET.MATTE);
  }

  // 6) Two Grounded Wind-Sculpted Coastal Black Pines (haesong, zero floating canopies!)
  addCoastalBlackPine(b, { x: -14.6, z: -9.0, y: 0.22, scale: 1.02, leanX: 0.56, leanZ: 0.42, seed: 9511, withPlanter: false });
  addCoastalBlackPine(b, { x: -14.5, z: 4.0, y: 0.42, scale: 0.94, leanX: 0.62, leanZ: 0.34, seed: 9529, withPlanter: false });

  // 7) Cove Promenade Benches & Warm Waterfront Lamp Bollards
  addBench(b, { x: -2.0, z: -0.4, y: 0.22, ry: 0.0, length: 2.3, style: 'timber' });
  addBench(b, { x: 12.5, z: -1.4, y: 0.22, ry: 0.0, length: 2.3, style: 'granite' });
  for (const [lx, lz, ly] of [
    [-12.6, 1.25, 0.30], [-4.2, 1.25, 0.30], [0.8, 1.25, 0.30],
    [10.4, 1.25, 0.30], [15.4, 1.25, 0.30], [-14.2, 6.2, 0.42],
  ]) {
    addLampBollard(b, { x: lx, z: lz, y: ly, bodyHex: PORT_PAL.basaltDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: Specialty Seafood Port Plaza & Wave-Arched Tank Canopies
// (42.0 x 28.0 x 9.60 m, granite waterfront skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildFishingPortPlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.15 },
    emissive: [0.95, 0.80, 0.44],
    seed: 9601,
  });

  // 1) Deep Granite Waterfront Plaza & Quay Plinth Skirt (base 42.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: PORT_PAL.graniteLight,
    sideHex: PORT_PAL.basaltMid,
    copingHex: PORT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Waterfront Timber Boardwalk Promenade along seaward +Z edge (z: +9.8..+13.1, offset +0.025 m)
  b.pushQuad(BUCKET.MATTE, [-20.0, 0.025, 13.1], [20.0, 0.025, 13.1], [20.0, 0.025, 9.8], [-20.0, 0.025, 9.8], PORT_PAL.cedarLight);
  // Quay edge curb & low nautical stainless rail along seaward edge (z = +13.15)
  addBox(b, -20.2, 20.2, 0.0, 0.14, 13.08, 13.38, PORT_PAL.graniteMid, BUCKET.MATTE);
  for (let i = 0; i <= 8; i++) {
    const rx = -19.2 + i * 4.8;
    addPillar(b, rx - 0.05, rx + 0.05, 0.14, 0.96, 13.16, 13.26, PORT_PAL.steelLight, BUCKET.MATTE);
  }
  addBox(b, -19.28, 19.28, 0.96, 1.06, 13.13, 13.29, PORT_PAL.navyDeep, BUCKET.MATTE);

  // Central Plaza Promenade Walkway & Compass Rose Medallion at (0, +3.6) (stepped +0.02 m per layer!)
  b.pushQuad(BUCKET.MATTE, [-1.9, 0.022, 9.8], [1.9, 0.022, 9.8], [1.9, 0.022, -10.8], [-1.9, 0.022, -10.8], PORT_PAL.graniteMid);
  addPolyFrustum(b, { cx: 0, cz: 3.6, y0: 0.02, y1: 0.05, r0: 3.25, r1: 3.25, sides: 12, hex: PORT_PAL.graniteMid });
  addPolyFrustum(b, { cx: 0, cz: 3.6, y0: 0.05, y1: 0.075, r0: 2.55, r1: 2.55, sides: 12, hex: PORT_PAL.navyDeep });
  addPolyFrustum(b, { cx: 0, cz: 3.6, y0: 0.075, y1: 0.095, r0: 1.90, r1: 1.90, sides: 12, hex: PORT_PAL.graniteLight });
  // 4 Non-Overlapping Compass Rose Star Points + Raised Central Hub
  const crY = 0.115;
  b.pushTri(BUCKET.MATTE, [-0.34, crY, 3.26], [0.34, crY, 3.26], [0, crY, 1.45], PORT_PAL.tealMid);
  b.pushTri(BUCKET.MATTE, [0.34, crY, 3.94], [-0.34, crY, 3.94], [0, crY, 5.75], PORT_PAL.navyBright);
  b.pushTri(BUCKET.MATTE, [0.34, crY, 3.94], [2.15, crY, 3.6], [0.34, crY, 3.26], PORT_PAL.tealMid);
  b.pushTri(BUCKET.MATTE, [-0.34, crY, 3.26], [-2.15, crY, 3.6], [-0.34, crY, 3.94], PORT_PAL.navyBright);
  addPolyFrustum(b, { cx: 0, cz: 3.6, y0: 0.095, y1: 0.145, r0: 0.48, r1: 0.44, sides: 8, hex: PORT_PAL.navyDeep });

  // Helper for Twin Wave-Arched Seafood Market Canopies with Terraced Live-Fish Tanks
  function addWaveMarketCanopy({ x0, x1, z0, z1, peakY, fasciaHex, nStalls = 4 }) {
    // Raised tiled market platform
    addBox(b, x0, x1, 0.0, 0.28, z0, z1, PORT_PAL.concreteLight, BUCKET.MATTE);
    // Rear service & cold-storage backdrop wall along z0
    addBox(b, x0 + 0.3, x1 - 0.3, 0.28, 4.55, z0 + 0.15, z0 + 2.45, PORT_PAL.whitePanel, BUCKET.MATTE);
    addBox(b, x0 + 0.24, x1 - 0.24, 3.85, 4.58, z0 + 2.40, z0 + 2.58, fasciaHex, BUCKET.MATTE);
    // Warm back-wall market stall signboard glow strip (offset 0.03 m proud)
    b.pushQuad(BUCKET.GLOW, [x0 + 0.9, 3.15, z0 + 2.50], [x1 - 0.9, 3.15, z0 + 2.50], [x1 - 0.9, 3.75, z0 + 2.50], [x0 + 0.9, 3.75, z0 + 2.50], PORT_PAL.glowSoft);

    // Structural tubular steel wave-arch columns along front and rear
    const spanX = x1 - x0;
    for (let k = 0; k < 4; k++) {
      const cx = x0 + 0.55 + (k / 3) * (spanX - 1.10);
      addPillar(b, cx - 0.14, cx + 0.14, 0.28, 5.15, z1 - 0.65, z1 - 0.37, PORT_PAL.steelDark, BUCKET.MATTE);
      addPillar(b, cx - 0.14, cx + 0.14, 0.28, 5.15, z0 + 0.45, z0 + 0.73, PORT_PAL.steelDark, BUCKET.MATTE);
      addStrut(b, [cx, 4.25, z1 - 0.50], [cx, 5.50, z1 - 1.85], 0.08, PORT_PAL.steelLight, BUCKET.MATTE);
    }

    // Sweeping Sea-Wave Membrane Canopy Roof (6 Z-stations cresting smoothly at peakY)
    const zSpan = z1 - z0;
    const zMid1 = z0 + zSpan * 0.22;
    const zMid2 = z0 + zSpan * 0.52;
    const zMid3 = z0 + zSpan * 0.78;
    const waveStations = [
      { z: z0 - 0.65, yBot: 5.05, yTop: 5.45 },
      { z: zMid1,     yBot: peakY - 1.65, yTop: peakY - 1.18 },
      { z: zMid2,     yBot: peakY - 0.48, yTop: peakY },
      { z: zMid3,     yBot: peakY - 1.45, yTop: peakY - 0.98 },
      { z: z1 + 0.75, yBot: 5.20, yTop: 5.62 },
    ];
    const rx0 = x0 - 0.55;
    const rx1 = x1 + 0.55;
    for (let i = 0; i < waveStations.length - 1; i++) {
      const a = waveStations[i];
      const c = waveStations[i + 1];
      b.pushQuad(BUCKET.MATTE, [rx0, c.yTop, c.z], [rx1, c.yTop, c.z], [rx1, a.yTop, a.z], [rx0, a.yTop, a.z], i % 2 === 0 ? PORT_PAL.whiteBright : PORT_PAL.silverLight);
      b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx1, a.yBot, a.z], [rx1, c.yBot, c.z], [rx0, c.yBot, c.z], PORT_PAL.whitePanel);
      b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx0, c.yBot, c.z], [rx0, c.yTop, c.z], [rx0, a.yTop, a.z], fasciaHex);
      b.pushQuad(BUCKET.MATTE, [rx1, c.yBot, c.z], [rx1, a.yBot, a.z], [rx1, a.yTop, a.z], [rx1, c.yTop, c.z], fasciaHex);
    }
    const w0 = waveStations[0];
    const wL = waveStations[waveStations.length - 1];
    b.pushQuad(BUCKET.MATTE, [rx1, w0.yBot, w0.z], [rx0, w0.yBot, w0.z], [rx0, w0.yTop, w0.z], [rx1, w0.yTop, w0.z], fasciaHex);
    b.pushQuad(BUCKET.MATTE, [rx0, wL.yBot, wL.z], [rx1, wL.yBot, wL.z], [rx1, wL.yTop, wL.z], [rx0, wL.yTop, wL.z], fasciaHex);
    // Unbranded navy/teal market front fascia & warm linear stall LED strip (offset 0.03 m proud)
    addBox(b, x0 + 0.2, x1 - 0.2, 4.55, 5.30, z1 + 0.35, z1 + 0.68, fasciaHex, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [x0 + 0.8, 4.66, z1 + 0.71], [x1 - 0.8, 4.66, z1 + 0.71], [x1 - 0.8, 4.86, z1 + 0.71], [x0 + 0.8, 4.86, z1 + 0.71], PORT_PAL.glowWarm);
    // Overhead linear stall lights mounted in solid steel housings suspended from wave canopy soffit
    addBox(b, x0 + 0.90, x1 - 0.90, 4.965, 5.16, zMid2 - 0.30, zMid2 + 0.30, PORT_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    for (let r = 0; r < 3; r++) {
      const rx = (x0 + 2.0) + (r / 2) * ((x1 - 2.0) - (x0 + 2.0));
      addPillar(b, rx - 0.045, rx + 0.045, 5.14, peakY - 0.32, zMid2 - 0.045, zMid2 + 0.045, PORT_PAL.steelMid, BUCKET.MATTE);
    }
    b.pushQuad(BUCKET.GLOW, [x0 + 1.0, 4.95, zMid2 - 0.25], [x1 - 1.0, 4.95, zMid2 - 0.25], [x1 - 1.0, 4.95, zMid2 + 0.25], [x0 + 1.0, 4.95, zMid2 + 0.25], PORT_PAL.glowWarm);

    // Terraced Blue-Teal Live-Fish Display Tanks (sujo) arranged across front & mid bays
    const stallW = (spanX - 1.6) / nStalls;
    for (let i = 0; i < nStalls; i++) {
      const sx0 = x0 + 0.8 + i * stallW + 0.14;
      const sx1 = sx0 + stallW - 0.28;
      // Lower front display tank tier (z1 - 3.6 .. z1 - 1.8)
      addBox(b, sx0, sx1, 0.28, 1.32, z1 - 3.55, z1 - 1.85, PORT_PAL.silverLight, BUCKET.MATTE);
      b.pushQuad(BUCKET.MATTE, [sx0 + 0.10, 0.56, z1 - 1.82], [sx1 - 0.10, 0.56, z1 - 1.82], [sx1 - 0.10, 1.22, z1 - 1.82], [sx0 + 0.10, 1.22, z1 - 1.82], PORT_PAL.tealTank);
      b.pushQuad(BUCKET.MATTE, [sx0 + 0.12, 1.345, z1 - 1.95], [sx1 - 0.12, 1.345, z1 - 1.95], [sx1 - 0.12, 1.345, z1 - 3.45], [sx0 + 0.12, 1.345, z1 - 3.45], PORT_PAL.tealTank);
      // Upper stepped rear display tank tier (z1 - 5.5 .. z1 - 3.9)
      addBox(b, sx0, sx1, 0.28, 1.92, z1 - 5.45, z1 - 3.95, PORT_PAL.whitePanel, BUCKET.MATTE);
      b.pushQuad(BUCKET.MATTE, [sx0 + 0.10, 1.02, z1 - 3.92], [sx1 - 0.10, 1.02, z1 - 3.92], [sx1 - 0.10, 1.80, z1 - 3.92], [sx0 + 0.10, 1.80, z1 - 3.92], PORT_PAL.tealMid);
      b.pushQuad(BUCKET.MATTE, [sx0 + 0.12, 1.945, z1 - 4.05], [sx1 - 0.12, 1.945, z1 - 4.05], [sx1 - 0.12, 1.945, z1 - 5.35], [sx0 + 0.12, 1.945, z1 - 5.35], PORT_PAL.tealTank);
    }
  }

  // 2) West Wave-Arched Seafood Market Canopy (x: -17.0..-1.5, z: -10.0..+2.0, crest = 9.60 m)
  addWaveMarketCanopy({ x0: -16.6, x1: -1.8, z0: -9.8, z1: 1.6, peakY: 9.60, fasciaHex: PORT_PAL.navyMid, nStalls: 4 });

  // 3) East Wave-Arched Seafood Market Canopy (x: +2.5..+17.0, z: -10.0..+1.0, crest = 9.20 m)
  addWaveMarketCanopy({ x0: 2.8, x1: 16.6, z0: -9.8, z1: 0.8, peakY: 9.20, fasciaHex: PORT_PAL.tealDeep, nStalls: 4 });

  // 4) Sculptural Sea-Wave Entry Arch over Central Promenade (x: -5.0..+5.0, z: +6.0..+9.5, peak = 7.80 m)
  // Twin grounded granite-and-navy piers leaving central passage x: -2.5..+2.5 completely open!
  for (const sx of [-1, 1]) {
    const px = sx * 3.75;
    addBox(b, px - 1.15, px + 1.15, 0.0, 0.55, 6.4, 9.1, PORT_PAL.graniteDark, BUCKET.MATTE);
    addTaperedBox(
      b,
      px - 0.82, px + 0.82, 6.75, 8.75,
      px - 0.58, px + 0.58, 7.00, 8.50,
      0.55, 5.15,
      PORT_PAL.navyDeep, true, BUCKET.MATTE
    );
    // Warm vertical accent glow strip on seaward (+Z) pier face
    b.pushQuad(BUCKET.GLOW, [px - 0.16, 1.10, 8.78], [px + 0.16, 1.10, 8.78], [px + 0.12, 4.70, 8.54], [px - 0.12, 4.70, 8.54], PORT_PAL.glowWarm);
  }
  // Curved sculptural double-wave arch ribs spanning cleanly across x: -4.2..+4.2, cresting at 7.80 m
  const archPts = [
    [-3.75, 5.05],
    [-2.55, 6.65],
    [-1.15, 7.55],
    [0.0,   7.80],
    [1.15,  7.55],
    [2.55,  6.65],
    [3.75,  5.05],
  ];
  for (let i = 0; i < archPts.length - 1; i++) {
    const [xA, yA] = archPts[i];
    const [xB, yB] = archPts[i + 1];
    // Upper cobalt-and-white sculptural wave arch beam
    addStrut(b, [xA, yA, 7.75], [xB, yB, 7.75], 0.34, i % 2 === 0 ? PORT_PAL.navyBright : PORT_PAL.tealMid, BUCKET.MATTE);
    // Secondary white crest wave rib sweeping slightly seaward
    addStrut(b, [xA, yA - 0.52, 8.22], [xB, yB - 0.52, 8.22], 0.18, PORT_PAL.whiteBright, BUCKET.MATTE);
    // Warm glowing arch soffit bar on central span (offset cleanly below main arch)
    if (i >= 1 && i <= 4) {
      addStrut(b, [xA, yA - 0.44, 7.75], [xB, yB - 0.44, 7.75], 0.08, PORT_PAL.glowBeacon, BUCKET.GLOW);
    }
  }

  // 5) Harbor Light Poles, Waterfront Benches & Grounded Coastal Pine Planters
  for (const [lx, lz, dx, dz] of [
    [-18.2, 11.4, 0, -1],
    [-9.6,  11.4, 0, -1],
    [9.6,   11.4, 0, -1],
    [18.2,  11.4, 0, -1],
    [-18.6, 2.2,  1, 0],
    [18.6,  2.2,  -1, 0],
  ]) {
    addHarborLightPole(b, { x: lx, z: lz, y: 0.025, height: 4.5, armDirX: dx, armDirZ: dz });
  }
  addBench(b, { x: -12.6, z: 7.4, y: 0.0, ry: 0.0, length: 2.5, style: 'timber' });
  addBench(b, { x: 12.6,  z: 7.4, y: 0.0, ry: 0.0, length: 2.5, style: 'timber' });
  addBench(b, { x: -7.2,  z: 3.6, y: 0.0, ry: Math.PI * 0.5, length: 2.2, style: 'granite' });
  addBench(b, { x: 7.2,   z: 3.6, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'granite' });
  addCoastalBlackPine(b, { x: -18.4, z: 6.4, y: 0.0, scale: 0.86, leanX: 0.36, leanZ: 0.20, seed: 9613, withPlanter: true });
  addCoastalBlackPine(b, { x: 18.4,  z: 6.4, y: 0.0, scale: 0.84, leanX: -0.34, leanZ: 0.22, seed: 9629, withPlanter: true });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  auction: {
    id: 'shared-kr-fishing-port-auction',
    prefix: 'kr_fport_auction',
    name: 'Korean National Fishing Port Live-Fish Auction Hall and Breakwater Archetype (한국 국가어항 활어위판장과 방파제 아키타입)',
    origin: [128.83257, 37.8924],
    exR: 24,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.25,
    treePrefix: '국가어항',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean national fishing ports with concrete quay apron, basalt seawall skirt, clear-span arched-roof live-fish auction hall with open seaward bays, blue and white fish crates and aerated tanks, two-story fisheries cooperative office and vertical ice tower, concrete breakwater arm with red-and-white harbor beacon, and unbranded moored coastal fishing trawler (est, approxFacade, approxDims).',
    build: buildFishingPortAuction,
    makeBaseColl: (h) => [
      [-16.0, 6.0, -11.0, 3.0, 9.20],
      [7.0, 17.0, -10.0, 2.0, +h.toFixed(2)],
      [16.0, 22.0, 6.0, 13.0, 10.20],
    ],
  },
  pier: {
    id: 'shared-kr-fishing-port-pier',
    prefix: 'kr_fport_pier',
    name: 'Korean Fishing Village Cove Pavilion and Boat Pier Archetype (한국 어촌마을 포구 정자와 어선 선착장 아키타입)',
    origin: [128.70329, 34.83162],
    exR: 20,
    tcR: 22,
    near: 1400,
    pre: 280,
    ev: 560,
    emissiveNight: 1.20,
    treePrefix: '어촌포구',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean coastal fishing village coves with basalt seawall embankment, unoccluded recessed harbor water, traditional wooden coastal pavilion on granite plinth with crimson columns and giwa roof, seaward timber-deck fishing pier with white steel railings and mooring cleats, two moored unbranded coastal fishing boats, village fisheries kiosk with wooden drying rack, and grounded wind-sculpted coastal black pines (est, approxFacade, approxDims).',
    build: buildFishingPortPier,
    makeBaseColl: (h) => [
      [-12.5, -3.5, -7.5, 1.5, +h.toFixed(2)],
      [6.0, 14.0, -10.5, -5.5, 4.40],
      [9.5, 15.5, 2.0, 11.0, 3.80],
    ],
  },
  plaza: {
    id: 'shared-kr-fishing-port-plaza',
    prefix: 'kr_fport_plaza',
    name: 'Korean Specialty Seafood Port Plaza and Tank Canopy Archetype (한국 수산특화 어항 광장과 수조 캐노피 아키타입)',
    origin: [128.6095, 38.1743],
    exR: 22,
    tcR: 24,
    near: 1450,
    pre: 290,
    ev: 580,
    emissiveNight: 1.30,
    treePrefix: '수산어항',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean specialty seafood fishing ports with granite waterfront plaza and deep seawall skirt, twin wave-arched steel-and-membrane seafood market canopies over terraced blue-teal live-fish display tanks and warm linear stall lights, central compass paving medallion, waterfront timber boardwalk promenade, harbor light poles, grounded coastal pine planters, and sculptural sea-wave entry arch (est, approxFacade, approxDims).',
    build: buildFishingPortPlaza,
    makeBaseColl: (h) => [
      [-17.0, -1.5, -10.0, 2.0, +h.toFixed(2)],
      [2.5, 17.0, -10.0, 1.0, 9.20],
      [-5.0, -2.5, 6.0, 9.5, 7.80],
      [2.5, 5.0, 6.0, 9.5, 7.80],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Korean Coastal Fishing Ports (6 auction, 6 pier, 6 plaza)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const FISHING_PORT_SITES = [
  {
    id: 'fport-sokcho-daepo',
    variant: 'plaza',
    name: '속초 대포항',
    enName: 'Sokcho Daepo Port',
    gu: '강원 속초시',
    enGu: 'Sokcho, Gangwon',
    lat: 38.1743,
    lon: 128.6095,
    scale: 1.02,
    ry: 0.4,
    tcLabel: '수산어항 속초 대포항',
  },
  {
    id: 'fport-gangneung-jumunjin',
    variant: 'auction',
    name: '강릉 주문진항',
    enName: 'Gangneung Jumunjin Port',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.8924,
    lon: 128.83257,
    scale: 1.04,
    ry: 0.25,
    tcLabel: '국가어항 강릉 주문진항',
  },
  {
    id: 'fport-yeongdeok-ganggu',
    variant: 'plaza',
    name: '영덕 강구항',
    enName: 'Yeongdeok Ganggu Port',
    gu: '경북 영덕군',
    enGu: 'Yeongdeok, Gyeongbuk',
    lat: 36.3586,
    lon: 129.3894,
    scale: 1.02,
    ry: 1.1,
    tcLabel: '수산어항 영덕 강구항',
  },
  {
    id: 'fport-uljin-jukbyeon',
    variant: 'auction',
    name: '울진 죽변항',
    enName: 'Uljin Jukbyeon Port',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 37.0558,
    lon: 129.4227,
    scale: 1.0,
    ry: 0.6,
    tcLabel: '국가어항 울진 죽변항',
  },
  {
    id: 'fport-pohang-guryongpo',
    variant: 'auction',
    name: '포항 구룡포항',
    enName: 'Pohang Guryongpo Port',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 35.98905,
    lon: 129.55507,
    scale: 1.05,
    ry: 1.85,
    tcLabel: '국가어항 포항 구룡포항',
  },
  {
    id: 'fport-busan-daebyeon',
    variant: 'plaza',
    name: '부산 기장 대변항',
    enName: 'Busan Gijang Daebyeon Port',
    gu: '부산 기장군',
    enGu: 'Gijang, Busan',
    lat: 35.22497,
    lon: 129.2281,
    scale: 1.0,
    ry: 0.9,
    tcLabel: '수산어항 부산 기장 대변항',
  },
  {
    id: 'fport-geoje-jisepo',
    variant: 'pier',
    name: '거제 지세포항',
    enName: 'Geoje Jisepo Port',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.83162,
    lon: 128.70329,
    scale: 1.0,
    ry: 2.15,
    tcLabel: '어촌포구 거제 지세포항',
  },
  {
    id: 'fport-namhae-mijo',
    variant: 'pier',
    name: '남해 미조항',
    enName: 'Namhae Mijo Port',
    gu: '경남 남해군',
    enGu: 'Namhae, Gyeongnam',
    lat: 34.71322,
    lon: 128.04691,
    scale: 1.02,
    ry: 1.4,
    tcLabel: '어촌포구 남해 미조항',
  },
  {
    id: 'fport-yeosu-gukdong',
    variant: 'auction',
    name: '여수 국동항',
    enName: 'Yeosu Gukdong Port',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.72998,
    lon: 127.7219,
    scale: 1.06,
    ry: 2.6,
    tcLabel: '국가어항 여수 국동항',
  },
  {
    id: 'fport-mokpo-bukhang',
    variant: 'plaza',
    name: '목포 북항',
    enName: 'Mokpo North Port',
    gu: '전남 목포시',
    enGu: 'Mokpo, Jeonnam',
    lat: 34.8014,
    lon: 126.36187,
    scale: 1.04,
    ry: 2.95,
    tcLabel: '수산어항 목포 북항',
  },
  {
    id: 'fport-seocheon-hongwon',
    variant: 'pier',
    name: '서천 홍원항',
    enName: 'Seocheon Hongwon Port',
    gu: '충남 서천군',
    enGu: 'Seocheon, Chungnam',
    lat: 36.1566,
    lon: 126.5015,
    scale: 1.0,
    ry: 3.1,
    tcLabel: '어촌포구 서천 홍원항',
  },
  {
    id: 'fport-boryeong-ocheon',
    variant: 'pier',
    name: '보령 오천항',
    enName: 'Boryeong Ocheon Port',
    gu: '충남 보령시',
    enGu: 'Boryeong, Chungnam',
    lat: 36.43971,
    lon: 126.519,
    scale: 1.0,
    ry: 2.7,
    tcLabel: '어촌포구 보령 오천항',
  },
  {
    id: 'fport-taean-anheung',
    variant: 'auction',
    name: '태안 안흥항',
    enName: 'Taean Anheung Port',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.6808,
    lon: 126.1355,
    scale: 1.02,
    ry: 3.5,
    tcLabel: '국가어항 태안 안흥항',
  },
  {
    id: 'fport-hwaseong-gungpyeong',
    variant: 'plaza',
    name: '화성 궁평항',
    enName: 'Hwaseong Gungpyeong Port',
    gu: '경기 화성시',
    enGu: 'Hwaseong, Gyeonggi',
    lat: 37.11614,
    lon: 126.67969,
    scale: 1.02,
    ry: 3.2,
    tcLabel: '수산어항 화성 궁평항',
  },
  {
    id: 'fport-incheon-jindu',
    variant: 'pier',
    name: '인천 영흥 진두항',
    enName: 'Incheon Yeongheung Jindu Port',
    gu: '인천 옹진군',
    enGu: 'Ongjin, Incheon',
    lat: 37.25586,
    lon: 126.49337,
    scale: 1.0,
    ry: 2.1,
    tcLabel: '어촌포구 인천 영흥 진두항',
  },
  {
    id: 'fport-jeju-moseulpo',
    variant: 'auction',
    name: '제주 모슬포항',
    enName: 'Jeju Moseulpo Port',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.2182,
    lon: 126.2508,
    scale: 1.04,
    ry: 2.85,
    tcLabel: '국가어항 제주 모슬포항',
  },
  {
    id: 'fport-seogwipo-wimi',
    variant: 'pier',
    name: '서귀포 위미항',
    enName: 'Seogwipo Wimi Port',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.27082,
    lon: 126.6634,
    scale: 1.0,
    ry: 1.7,
    tcLabel: '어촌포구 서귀포 위미항',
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
  const ownIds = new Set(FISHING_PORT_SITES.map(s => s.id));
  const ownNames = new Set(FISHING_PORT_SITES.map(s => s.name));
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
  for (const s of FISHING_PORT_SITES) {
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
      category: 'fishing-port',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/fishing-ports.json');
  const catalogDoc = {
    catalog: 'reusable-kr-fishing-ports',
    batch: 'reusable-kr-fishing-ports',
    testFile: 'tests/reusable-kr-fishing-ports.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-fishing-ports] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-fishing-ports] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/fishing-ports.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
