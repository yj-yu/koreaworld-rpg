// Generator for 3 reusable Korean Coastal Ferry Terminal, Island Ferry Pier,
// and Excursion Ferry Pier GLB archetypes plus a declarative 18-site nationwide
// placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-ferry-terminal.glb
//   - public/models/heroes/shared-kr-ferry-island-pier.glb
//   - public/models/heroes/shared-kr-ferry-excursion.glb
//   - contributions/assets/shared-kr-ferry-{terminal,island-pier,excursion}.json
//   - scripts/regional-landmarks/reusable/ferry-piers.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_ferry_piers';
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Shared Coastal Ferry Palette and Lean Procedural Helpers (2 Draw Calls)
// ============================================================================

const FERRY_PAL = Object.freeze({
  // Architectural concrete & white composite marine panels
  whitePanel: '#eaedf0',
  concreteLight: '#d5d9dc',
  concreteMid: '#b4b9be',
  concreteDark: '#868c94',
  // Granite, basalt seawall & quay paving
  graniteLight: '#c7c3ba',
  graniteMid: '#a5a198',
  graniteDark: '#7a7770',
  basaltMid: '#5c6066',
  basaltDark: '#44484e',
  asphaltQuay: '#686e75',
  asphaltDark: '#51565d',
  // Nautical navy, coastal teal & safety accents
  navyDeep: '#183454',
  navyMid: '#234c78',
  navyBright: '#2f659c',
  tealAccent: '#1f6478',
  safetyYellow: '#d6a62c',
  safetyOrange: '#cf482b',
  // Structural steel & zinc roofs
  steelDark: '#26303a',
  steelMid: '#485664',
  steelLight: '#7c8b99',
  galvSteel: '#9ea8b2',
  roofSlate: '#33404e',
  roofBlue: '#274763',
  // Marine glazing & harbor water (in BUCKET.MATTE for strict 2 draw calls)
  glassSky: '#4e839e',
  glassMid: '#376782',
  glassDeep: '#254a61',
  seaDeep: '#1a4961',
  seaMid: '#24627d',
  seaEdge: '#397f99',
  // Timber decks, soffits & benches
  cedarLight: '#b8834b',
  cedarMid: '#946233',
  cedarDark: '#6c4422',
  // Bumper fenders & cast-iron bollards
  rubberDark: '#24272b',
  // Warm night glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowGlass: '#f7dc92',
  glowSoft: '#fae8b8',
  glowBeacon: '#ffcb6b',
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
 * Cast-iron marine mooring bollard along quay and pontoon edges.
 */
function addMooringBollard(b, { x = 0, z = 0, y = 0, scale = 1, yellow = false } = {}) {
  const s = scale;
  const bodyHex = yellow ? FERRY_PAL.safetyYellow : FERRY_PAL.steelDark;
  addBox(b, x - 0.24 * s, x + 0.24 * s, y, y + 0.09 * s, z - 0.24 * s, z + 0.24 * s, FERRY_PAL.steelMid, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.09 * s, y1: y + 0.50 * s, r0: 0.14 * s, r1: 0.12 * s, sides: 6, hex: bodyHex, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.50 * s, y1: y + 0.62 * s, r0: 0.18 * s, r1: 0.16 * s, sides: 6, hex: bodyHex });
}

/**
 * Dark rubber harbor bumper fender mounted along the seaward quay or pontoon edge.
 */
function addDockFender(b, { x = 0, z = 0, y0 = -1.2, y1 = -0.05, width = 1.1, depth = 0.26 } = {}) {
  const hw = width * 0.5;
  addBox(b, x - hw, x + hw, y0, y1, z - depth, z, FERRY_PAL.rubberDark, BUCKET.MATTE);
  addBox(b, x - hw + 0.08, x + hw - 0.08, y1 - 0.14, y1 + 0.02, z - depth - 0.04, z + 0.02, FERRY_PAL.safetyYellow, BUCKET.MATTE);
}

/**
 * Warm waterfront promenade bollard lamp.
 */
function addPromenadeBollard(b, { x = 0, z = 0, y = 0, height = 1.08 } = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, FERRY_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, FERRY_PAL.navyDeep, BUCKET.MATTE);
  addPillar(b, x - 0.085, x + 0.085, y + h - 0.24, y + h - 0.05, z - 0.085, z + 0.085, FERRY_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.11, x + 0.11, y + h - 0.05, y + h, z - 0.11, z + 0.11, FERRY_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Waterfront safety life-ring rescue post (white stand with bright orange ring).
 */
function addLifeRingPost(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.18, 0.18, y, y + 0.10, -0.18, 0.18, FERRY_PAL.graniteDark, BUCKET.MATTE);
  addLocalBox(b, xf, -0.06, 0.06, y + 0.10, y + 1.56, -0.06, 0.06, FERRY_PAL.whitePanel, BUCKET.MATTE);
  // Square life-ring rescue frame (4 bars around center opening)
  addLocalBox(b, xf, -0.34, 0.34, y + 1.32, y + 1.46, 0.06, 0.16, FERRY_PAL.safetyOrange, BUCKET.MATTE);
  addLocalBox(b, xf, -0.34, 0.34, y + 0.84, y + 0.98, 0.06, 0.16, FERRY_PAL.safetyOrange, BUCKET.MATTE);
  addLocalBox(b, xf, -0.34, -0.20, y + 0.98, y + 1.32, 0.06, 0.16, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addLocalBox(b, xf, 0.20, 0.34, y + 0.98, y + 1.32, 0.06, 0.16, FERRY_PAL.whitePanel, BUCKET.MATTE);
}

/**
 * Coastal timber or granite waterfront bench.
 */
function addCoastalBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, FERRY_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, FERRY_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, FERRY_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, FERRY_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, FERRY_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, FERRY_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Backlit coastal ferry timetable and route map signboard kiosk.
 */
function addFerryRouteSignboard(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -1.35 * s, 1.35 * s, y, y + 0.18 * s, -0.45 * s, 0.45 * s, FERRY_PAL.graniteMid, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 1.04 * s;
    addLocalBox(b, xf, px - 0.08 * s, px + 0.08 * s, y + 0.18 * s, y + 2.48 * s, -0.08 * s, 0.08 * s, FERRY_PAL.navyDeep, BUCKET.MATTE, { top: false });
  }
  addLocalBox(b, xf, -0.98 * s, 0.98 * s, y + 0.86 * s, y + 2.20 * s, -0.10 * s, 0.10 * s, FERRY_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.88 * s, y + 0.96 * s, 0.12 * s),
    xf(0.88 * s, y + 0.96 * s, 0.12 * s),
    xf(0.88 * s, y + 1.92 * s, 0.12 * s),
    xf(-0.88 * s, y + 1.92 * s, 0.12 * s),
    FERRY_PAL.glowSoft
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.90 * s, y + 1.92 * s, 0.12 * s),
    xf(0.90 * s, y + 1.92 * s, 0.12 * s),
    xf(0.90 * s, y + 2.12 * s, 0.12 * s),
    xf(-0.90 * s, y + 2.12 * s, 0.12 * s),
    FERRY_PAL.navyBright
  );
  addLocalBox(b, xf, -1.38 * s, 1.38 * s, y + 2.44 * s, y + 2.66 * s, -0.62 * s, 0.62 * s, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addLocalBox(b, xf, -1.40 * s, 1.40 * s, y + 2.52 * s, y + 2.64 * s, 0.56 * s, 0.65 * s, FERRY_PAL.navyMid, BUCKET.MATTE);
}

/**
 * Wind-sculpted coastal Korean black pine (haesong) in a raised granite planter.
 */
function addCoastalPinePlanter(b, { x = 0, z = 0, y = 0, scale = 0.92, leanX = 0.45, leanZ = 0.20, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  // Raised granite planter curb + soil bed
  addBox(b, x - 1.55, x + 1.55, y, y + 0.46, z - 1.55, z + 1.55, FERRY_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - 1.62, x + 1.62, y + 0.42, y + 0.54, z - 1.62, z + 1.62, FERRY_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x - 1.36, x + 1.36, y + 0.46, y + 0.56, z - 1.36, z + 1.36, '#4a5c36', BUCKET.MATTE);

  const by = y + 0.52;
  const mx = x + leanX * 0.55 * s;
  const mz = z + leanZ * 0.55 * s;
  const tx = x + leanX * s;
  const tz = z + leanZ * s;
  addPolyFrustum(b, { cx: x, cz: z, y0: by, y1: by + 2.1 * s, r0: 0.24 * s, r1: 0.18 * s, sides: 4, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [mx, by + 1.9 * s, mz], [tx, by + 4.2 * s, tz], 0.14 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  const pads = [
    { dx: 0.0, dy: 4.8, dz: 0.0, rx: 2.15, ry: 0.72, rz: 1.95 },
    { dx: 1.35, dy: 3.9, dz: 0.60, rx: 1.58, ry: 0.56, rz: 1.48 },
    { dx: -1.25, dy: 4.0, dz: -0.55, rx: 1.50, ry: 0.54, rz: 1.42 },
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
      jit: 0.15,
      sub: 0,
      flattenBottom: 0.56,
      seed: seed + 19 + i * 29,
    });
  }
}

/**
 * Coastal coin-operated harbor viewing telescope.
 */
function addHarborTelescope(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.20, 0.20, y, y + 0.10, -0.20, 0.20, FERRY_PAL.steelDark, BUCKET.MATTE);
  addLocalBox(b, xf, -0.06, 0.06, y + 0.10, y + 1.30, -0.06, 0.06, FERRY_PAL.steelMid, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -0.14, 0.14, y + 1.30, y + 1.52, -0.26, 0.20, FERRY_PAL.whitePanel, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: Major Korean Coastal Ferry Terminal
// (48.0 x 30.0 x 15.0 m, deep coastal seawall skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildFerryTerminal() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.90, 0.74, 0.38],
    seed: 8101,
  });

  // 1) Deep coastal granite seawall plinth & terminal quay apron (outer base 48.0 x 30.0 m, minY = -6.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -23.4, x1: 23.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: FERRY_PAL.graniteLight,
    sideHex: FERRY_PAL.basaltMid,
    copingHex: FERRY_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Sea-side working quay apron (-Z) and land-side passenger drop-off lane (+Z).
  b.pushQuad(BUCKET.MATTE, [-23.0, 0.03, -7.2], [23.0, 0.03, -7.2], [23.0, 0.03, -14.1], [-23.0, 0.03, -14.1], FERRY_PAL.asphaltQuay);
  b.pushQuad(BUCKET.MATTE, [-23.0, 0.04, -13.6], [23.0, 0.04, -13.6], [23.0, 0.04, -14.25], [-23.0, 0.04, -14.25], FERRY_PAL.safetyYellow);
  b.pushQuad(BUCKET.MATTE, [-22.6, 0.03, 13.8], [22.6, 0.03, 13.8], [22.6, 0.03, 9.6], [-22.6, 0.03, 9.6], FERRY_PAL.asphaltDark);
  // Crisp pedestrian crosswalk stripes across the drop-off lane toward the portico.
  for (let i = 0; i < 6; i++) {
    const cx = -5.5 + i * 1.9;
    b.pushQuad(BUCKET.MATTE, [cx, 0.045, 13.3], [cx + 0.85, 0.045, 13.3], [cx + 0.85, 0.045, 10.1], [cx, 0.045, 10.1], FERRY_PAL.whitePanel);
  }
  // Seaward mooring bollards and rubber fenders along the north berth wall (-Z).
  for (const bx of [-20.5, -14.0, -8.2, 2.8, 9.6, 16.5, 21.0]) {
    addMooringBollard(b, { x: bx, z: -13.65, y: 0.04, scale: 1.05, yellow: Math.abs(bx) > 15 });
  }
  for (const fx of [-18.5, -11.5, 5.5, 13.5, 19.8]) {
    addDockFender(b, { x: fx, z: -14.46, y0: -1.65, y1: -0.08, width: 1.45, depth: 0.30 });
  }

  // 2) Two-Story Glazed Coastal Departure Concourse (x: -16.4..+12.4, z: -6.8..+5.6, y: 0..9.6 m).
  const podY = 0.45;
  const midY = 4.95;
  const topY = 9.55;
  addBox(b, -16.8, 12.8, 0.0, podY, -7.0, 5.8, FERRY_PAL.graniteMid, BUCKET.MATTE);

  // Structural corner & side piers in white composite and granite.
  addBox(b, -16.5, -14.0, podY, topY, -6.8, 5.6, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, 10.0, 12.5, podY, topY, -6.8, 5.6, FERRY_PAL.whitePanel, BUCKET.MATTE);
  // Nautical navy vertical accent ribs on the west and east flank facades.
  for (const rz of [-4.6, -1.6, 1.4, 4.0]) {
    addBox(b, -16.65, -16.45, podY + 0.4, topY - 0.3, rz - 0.18, rz + 0.18, FERRY_PAL.navyMid, BUCKET.MATTE);
    addBox(b, 12.45, 12.65, podY + 0.4, topY - 0.3, rz - 0.18, rz + 0.18, FERRY_PAL.navyMid, BUCKET.MATTE);
  }

  // Interior structural floor slab and opaque ceiling deck so concourse reads solid from every angle.
  addBox(b, -14.1, 10.1, podY, podY + 0.45, -6.6, 5.4, FERRY_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, -14.1, 10.1, midY - 0.25, midY + 0.32, -6.75, 5.55, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -14.1, 10.1, topY - 0.45, topY + 0.05, -6.75, 5.55, FERRY_PAL.navyDeep, BUCKET.MATTE);
  // Crisp horizontal navy nautical belt band along mid-floor slab on both +Z and -Z elevations.
  addBox(b, -16.55, 12.55, midY - 0.12, midY + 0.20, 5.56, 5.72, FERRY_PAL.navyMid, BUCKET.MATTE);
  addBox(b, -16.55, 12.55, midY - 0.12, midY + 0.20, -6.92, -6.76, FERRY_PAL.navyMid, BUCKET.MATTE);

  // Two-story curtain-wall glazing bays on both landside (+Z) and seaside (-Z) facades (8 bays).
  const nBays = 8;
  const bayW = (10.0 - (-14.0)) / nBays;
  for (let i = 0; i < nBays; i++) {
    const bx0 = -14.0 + i * bayW;
    const bx1 = bx0 + bayW;
    const g0 = bx0 + 0.14;
    const g1 = bx1 - 0.14;
    const isGlow1 = i >= 1 && i <= 6;
    const isGlow2 = i >= 1 && i <= 6 && i % 2 === 1;

    // Landside (+Z) 1F and 2F glazing
    b.pushQuad(isGlow1 ? BUCKET.GLOW : BUCKET.MATTE, [g0, podY + 0.45, 5.48], [g1, podY + 0.45, 5.48], [g1, midY - 0.26, 5.48], [g0, midY - 0.26, 5.48], isGlow1 ? FERRY_PAL.glowGlass : FERRY_PAL.glassSky);
    b.pushQuad(isGlow2 ? BUCKET.GLOW : BUCKET.MATTE, [g0, midY + 0.34, 5.48], [g1, midY + 0.34, 5.48], [g1, topY - 0.46, 5.48], [g0, topY - 0.46, 5.48], isGlow2 ? FERRY_PAL.glowSoft : FERRY_PAL.glassMid);

    // Seaside (-Z) 1F and 2F panoramic glazing
    b.pushQuad(isGlow1 ? BUCKET.GLOW : BUCKET.MATTE, [g1, podY + 0.45, -6.68], [g0, podY + 0.45, -6.68], [g0, midY - 0.26, -6.68], [g1, midY - 0.26, -6.68], isGlow1 ? FERRY_PAL.glowGlass : FERRY_PAL.glassSky);
    b.pushQuad(!isGlow2 ? BUCKET.GLOW : BUCKET.MATTE, [g1, midY + 0.34, -6.68], [g0, midY + 0.34, -6.68], [g0, topY - 0.46, -6.68], [g1, topY - 0.46, -6.68], !isGlow2 ? FERRY_PAL.glowSoft : FERRY_PAL.glassSky);

    // Dark steel curtain-wall mullions
    addPillar(b, bx0 - 0.10, bx0 + 0.10, podY, topY, 5.42, 5.62, FERRY_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, bx0 - 0.10, bx0 + 0.10, podY, topY, -6.82, -6.62, FERRY_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, 9.90, 10.10, podY, topY, 5.42, 5.62, FERRY_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, 9.90, 10.10, podY, topY, -6.82, -6.62, FERRY_PAL.steelDark, BUCKET.MATTE);

  // Projecting Glass Ticket Vestibule Entry Box (+Z, x: -5.4..+3.4, z: +5.5..+6.8).
  addBox(b, -5.5, 3.5, podY, 4.45, 5.5, 6.8, FERRY_PAL.steelDark, BUCKET.MATTE, { top: true });
  b.pushQuad(BUCKET.GLOW, [-5.1, podY + 0.10, 6.82], [3.1, podY + 0.10, 6.82], [3.1, 4.10, 6.82], [-5.1, 4.10, 6.82], FERRY_PAL.glowWarm);
  for (const mx of [-2.4, 0.4]) {
    addPillar(b, mx - 0.08, mx + 0.08, podY, 4.35, 6.76, 6.90, FERRY_PAL.steelDark, BUCKET.MATTE);
  }

  // 3) Sweeping Curved Wave-Wing Coastal Roof (x: -19.2..+15.2, z: -8.8..+7.6, peaking at 12.2 m).
  // Built as 8 sculpted cross-section stations along Z with double wave crest silhouette.
  const waveStations = [
    { z: -8.8, yBot: 11.45, yTop: 12.05 },
    { z: -6.4, yBot: 11.85, yTop: 12.45 },
    { z: -3.6, yBot: 11.15, yTop: 11.75 },
    { z: -0.8, yBot: 10.35, yTop: 10.95 },
    { z: 2.0,  yBot: 10.20, yTop: 10.78 },
    { z: 4.8,  yBot: 10.55, yTop: 11.12 },
    { z: 7.6,  yBot: 10.90, yTop: 11.42 },
  ];
  const rx0 = -19.2;
  const rx1 = 15.2;
  for (let i = 0; i < waveStations.length - 1; i++) {
    const a = waveStations[i];
    const c = waveStations[i + 1];
    // Top roof skin (coastal slate-blue with slight banding)
    const roofHex = i % 2 === 0 ? FERRY_PAL.roofBlue : FERRY_PAL.roofSlate;
    b.pushQuad(BUCKET.MATTE, [rx0, c.yTop, c.z], [rx1, c.yTop, c.z], [rx1, a.yTop, a.z], [rx0, a.yTop, a.z], roofHex);
    // Warm cedar-slat acoustic soffit underside
    b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx1, a.yBot, a.z], [rx1, c.yBot, c.z], [rx0, c.yBot, c.z], FERRY_PAL.cedarLight);
    // Crisp white wave-wing gable edge fascia on west (-X) and east (+X) wings
    b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx0, c.yBot, c.z], [rx0, c.yTop, c.z], [rx0, a.yTop, a.z], FERRY_PAL.whitePanel);
    b.pushQuad(BUCKET.MATTE, [rx1, c.yBot, c.z], [rx1, a.yBot, a.z], [rx1, a.yTop, a.z], [rx1, c.yTop, c.z], FERRY_PAL.whitePanel);
    // Nautical navy wave accent strip along west/east fascia midpoint
    const myA = (a.yBot + a.yTop) * 0.5;
    const myC = (c.yBot + c.yTop) * 0.5;
    b.pushQuad(BUCKET.MATTE, [rx0 - 0.04, myA - 0.14, a.z], [rx0 - 0.04, myC - 0.14, c.z], [rx0 - 0.04, myC + 0.10, c.z], [rx0 - 0.04, myA + 0.10, a.z], FERRY_PAL.navyBright);
    b.pushQuad(BUCKET.MATTE, [rx1 + 0.04, myC - 0.14, c.z], [rx1 + 0.04, myA - 0.14, a.z], [rx1 + 0.04, myA + 0.10, a.z], [rx1 + 0.04, myC + 0.10, c.z], FERRY_PAL.navyBright);
  }
  // Front (+Z) and rear (-Z) wave-wing eave nose fascia + continuous glowing coastal beacon line.
  const firstSt = waveStations[0];
  const lastSt = waveStations[waveStations.length - 1];
  b.pushQuad(BUCKET.MATTE, [rx1, firstSt.yBot, firstSt.z], [rx0, firstSt.yBot, firstSt.z], [rx0, firstSt.yTop, firstSt.z], [rx1, firstSt.yTop, firstSt.z], FERRY_PAL.whitePanel);
  b.pushQuad(BUCKET.MATTE, [rx0, lastSt.yBot, lastSt.z], [rx1, lastSt.yBot, lastSt.z], [rx1, lastSt.yTop, lastSt.z], [rx0, lastSt.yTop, lastSt.z], FERRY_PAL.whitePanel);
  b.pushQuad(BUCKET.GLOW, [rx0 + 0.8, lastSt.yBot + 0.14, lastSt.z + 0.04], [rx1 - 0.8, lastSt.yBot + 0.14, lastSt.z + 0.04], [rx1 - 0.8, lastSt.yBot + 0.34, lastSt.z + 0.04], [rx0 + 0.8, lastSt.yBot + 0.34, lastSt.z + 0.04], FERRY_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [rx1 - 0.8, firstSt.yBot + 0.14, firstSt.z - 0.04], [rx0 + 0.8, firstSt.yBot + 0.14, firstSt.z - 0.04], [rx0 + 0.8, firstSt.yBot + 0.34, firstSt.z - 0.04], [rx1 - 0.8, firstSt.yBot + 0.34, firstSt.z - 0.04], FERRY_PAL.glowWarm);

  // Diagonal coastal steel struts tying the overhanging wave-wing eaves back to the 2F structural frame.
  for (const sx of [-16.0, -9.0, -2.0, 5.0, 12.0]) {
    addStrut(b, [sx, topY - 0.5, -6.5], [sx, 11.75, -8.3], 0.13, FERRY_PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [sx, topY - 0.5, 5.3], [sx, 10.95, 7.1], 0.13, FERRY_PAL.steelLight, BUCKET.MATTE);
  }
  // Glowing clerestory skylight monitor running along the roof valley.
  addBox(b, -12.8, 8.8, 10.95, 11.75, -2.4, 0.8, FERRY_PAL.glowSoft, BUCKET.GLOW, { top: false });
  addBox(b, -13.3, 9.3, 11.75, 12.08, -2.8, 1.2, FERRY_PAL.whitePanel, BUCKET.MATTE);

  // 4) Elevated Sea-Facing Boarding Skybridge Arm (-Z, x: -6.0..-1.8, z: -6.8..-13.8, y: 4.9..8.4 m).
  addBox(b, -6.0, -1.8, 4.90, 5.35, -13.6, -6.7, FERRY_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -6.0, -1.8, 7.95, 8.42, -13.8, -6.7, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -6.08, -1.72, 8.08, 8.34, -13.85, -6.75, FERRY_PAL.navyBright, BUCKET.MATTE);
  // Glazed passenger bridge sidewalls with warm backlit interior glow.
  b.pushQuad(BUCKET.GLOW, [-5.96, 5.36, -6.9], [-5.96, 5.36, -13.4], [-5.96, 7.94, -13.4], [-5.96, 7.94, -6.9], FERRY_PAL.glowGlass);
  b.pushQuad(BUCKET.GLOW, [-1.84, 5.36, -13.4], [-1.84, 5.36, -6.9], [-1.84, 7.94, -6.9], [-1.84, 7.94, -13.4], FERRY_PAL.glowGlass);
  // Seaward boarding gate head frame & telescopic gangway rubber bumper rim.
  addBox(b, -6.2, -1.6, 4.80, 8.45, -13.95, -13.45, FERRY_PAL.steelMid, BUCKET.MATTE);
  addBox(b, -5.6, -2.2, 5.35, 7.80, -14.08, -13.92, FERRY_PAL.rubberDark, BUCKET.MATTE);
  // Structural vertical mullions & twin tapered coastal support piers with V-braces.
  for (const bz of [-8.8, -11.2, -13.4]) {
    addPillar(b, -6.04, -5.88, 5.30, 8.00, bz - 0.08, bz + 0.08, FERRY_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, -1.92, -1.76, 5.30, 8.00, bz - 0.08, bz + 0.08, FERRY_PAL.steelDark, BUCKET.MATTE);
  }
  for (const px of [-5.4, -2.4]) {
    addTaperedBox(b, px - 0.34, px + 0.34, -12.0, -11.3, px - 0.24, px + 0.24, -11.9, -11.4, 0.0, 4.92, FERRY_PAL.concreteLight, true, BUCKET.MATTE);
    addStrut(b, [px, 2.2, -11.6], [px, 4.92, -8.8], 0.16, FERRY_PAL.steelMid, BUCKET.MATTE);
  }

  // 5) Sheltered Drop-Off Portico Canopy (+Z, x: -10.4..+7.6, z: +5.6..+10.3, y: 4.55..5.20 m).
  addBox(b, -10.4, 7.6, 4.55, 5.18, 5.6, 10.3, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -10.5, 7.7, 4.72, 5.12, 10.22, 10.38, FERRY_PAL.navyMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.6, 4.52, 9.4], [6.8, 4.52, 9.4], [6.8, 4.52, 9.9], [-9.6, 4.52, 9.9], FERRY_PAL.glowWarm);
  for (const cx of [-9.2, -3.4, 2.2, 6.6]) {
    addPillar(b, cx - 0.16, cx + 0.16, 0.0, 4.58, 9.45, 9.77, FERRY_PAL.whitePanel, BUCKET.MATTE);
    addStrut(b, [cx, 3.1, 9.6], [cx, 4.58, 7.8], 0.10, FERRY_PAL.steelMid, BUCKET.MATTE);
  }

  // 6) Coastal Clock and Harbor Signal Pylon on East Plaza (x: +15.8..+19.2, z: -3.8..+0.0, peaking at 15.0 m).
  const pyX = 17.5;
  const pyZ = -1.9;
  addTaperedBox(b, pyX - 1.9, pyX + 1.9, pyZ - 1.9, pyZ + 1.9, pyX - 1.5, pyX + 1.5, pyZ - 1.5, pyZ + 1.5, 0.0, 1.35, FERRY_PAL.graniteMid, true, BUCKET.MATTE);
  // Twin curved-fin white nautical pylon blades rising to 13.0 m
  addTaperedBox(b, pyX - 1.05, pyX - 0.24, pyZ - 0.72, pyZ + 0.72, pyX - 0.56, pyX - 0.14, pyZ - 0.42, pyZ + 0.42, 1.35, 13.10, FERRY_PAL.whitePanel, true, BUCKET.MATTE);
  addTaperedBox(b, pyX + 0.24, pyX + 1.05, pyZ - 0.72, pyZ + 0.72, pyX + 0.14, pyX + 0.56, pyZ - 0.42, pyZ + 0.42, 1.35, 12.60, FERRY_PAL.concreteLight, true, BUCKET.MATTE);
  // Vertical luminous harbor signal light spine between the twin pylon fins
  addTaperedBox(b, pyX - 0.22, pyX + 0.22, pyZ - 0.28, pyZ + 0.28, pyX - 0.12, pyX + 0.12, pyZ - 0.18, pyZ + 0.18, 1.40, 12.50, FERRY_PAL.glowBeacon, true, BUCKET.GLOW);
  // Octagonal harbor clock & marine weather drum at y = 10.6..12.1 m
  addPolyFrustum(b, { cx: pyX, cz: pyZ, y0: 10.55, y1: 12.05, r0: 1.24, r1: 1.20, sides: 8, hex: FERRY_PAL.navyDeep, altHex: FERRY_PAL.navyMid });
  b.pushQuad(BUCKET.GLOW, [pyX - 0.65, 10.85, pyZ + 1.24], [pyX + 0.65, 10.85, pyZ + 1.24], [pyX + 0.65, 11.75, pyZ + 1.24], [pyX - 0.65, 11.75, pyZ + 1.24], FERRY_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [pyX + 0.65, 10.85, pyZ - 1.24], [pyX - 0.65, 10.85, pyZ - 1.24], [pyX - 0.65, 11.75, pyZ - 1.24], [pyX + 0.65, 11.75, pyZ - 1.24], FERRY_PAL.glowWarm);
  // Crown navigation beacon lantern and signal spire peaking cleanly at 15.0 m
  addPolyFrustum(b, { cx: pyX, cz: pyZ, y0: 13.05, y1: 13.85, r0: 0.42, r1: 0.42, sides: 6, hex: FERRY_PAL.glowBeacon, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: pyX, cz: pyZ, y0: 13.85, y1: 15.00, r0: 0.56, r1: 0.05, sides: 6, hex: FERRY_PAL.navyDeep });

  // 7) Coastal Plaza Signboard, Benches, Promenade Bollards, and Wind-Sculpted Coastal Pines.
  addFerryRouteSignboard(b, { x: 14.8, z: 6.4, y: 0.03, ry: -0.20, scale: 1.0 });
  addCoastalBench(b, { x: -13.6, z: 8.2, y: 0.03, ry: 0.0, length: 2.4, style: 'granite' });
  addCoastalBench(b, { x: 10.8, z: 8.2, y: 0.03, ry: 0.0, length: 2.4, style: 'granite' });
  addCoastalBench(b, { x: 14.5, z: -9.4, y: 0.03, ry: Math.PI, length: 2.2, style: 'timber' });
  addLifeRingPost(b, { x: -19.8, z: -12.6, y: 0.04, ry: 0.0 });
  addLifeRingPost(b, { x: 19.6, z: -12.6, y: 0.04, ry: 0.0 });
  for (const [lx, lz] of [
    [-16.2, 8.8], [-10.8, 8.8], [8.4, 8.8], [16.4, 8.8],
    [-16.8, -9.2], [4.2, -9.2], [18.8, -9.2],
  ]) {
    addPromenadeBollard(b, { x: lx, z: lz, y: 0.03 });
  }
  addCoastalPinePlanter(b, { x: -20.2, z: 6.4, y: 0.03, scale: 0.88, leanX: 0.38, leanZ: 0.16, seed: 8111 });
  addCoastalPinePlanter(b, { x: 20.4, z: 5.8, y: 0.03, scale: 0.86, leanX: -0.36, leanZ: 0.18, seed: 8129 });

  return b;
}

// ============================================================================
// Archetype 2: Island Ferry Pier Waiting Hall & Floating Pontoon Dock
// (36.0 x 28.0 x 10.5 m, deep basalt seawall skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildIslandPier() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.10 },
    emissive: [0.90, 0.72, 0.36],
    seed: 8201,
  });

  // 1) Deep Basalt & Granite Island Seawall Plinth (outer base 36.0 x 28.0 m, minY = -6.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -13.4, z1: 13.4,
    topY: -0.58,
    skirtDepth: 5.42,
    topHex: FERRY_PAL.graniteLight,
    sideHex: FERRY_PAL.basaltDark,
    copingHex: FERRY_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Recessed harbor basin water surface on the seaward half (-Z, z: -13.48..-2.2) in BUCKET.MATTE (strict 2 draw calls).
  b.pushQuad(BUCKET.MATTE, [-17.48, -0.58, -2.2], [17.48, -0.58, -2.2], [17.48, -0.58, -13.48], [-17.48, -0.58, -13.48], FERRY_PAL.seaDeep);
  b.pushQuad(BUCKET.MATTE, [-15.8, -0.55, -2.5], [15.8, -0.55, -2.5], [15.8, -0.55, -8.2], [-15.8, -0.55, -8.2], FERRY_PAL.seaMid);
  // Raised basalt stone quay deck on landward side (+Z, z: -2.2..+13.48) with coastal masonry seawall lip.
  addBox(b, -17.48, 17.48, -0.60, 0.08, -2.2, 13.48, FERRY_PAL.asphaltQuay, BUCKET.MATTE);
  addBox(b, -17.48, 17.48, -0.55, 0.14, -2.45, -1.95, FERRY_PAL.graniteLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-16.8, 0.155, -2.02], [16.8, 0.155, -2.02], [16.8, 0.155, -2.35], [-16.8, 0.155, -2.35], FERRY_PAL.safetyYellow);
  // Flanking stone breakwater finger arms framing the pontoon slip.
  addBox(b, -17.48, -14.2, -0.60, 0.12, -13.48, -2.2, FERRY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, 14.2, 17.48, -0.60, 0.12, -13.48, -2.2, FERRY_PAL.basaltMid, BUCKET.MATTE);
  addBox(b, -17.50, -14.15, 0.08, 0.22, -13.50, -2.15, FERRY_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 14.15, 17.50, 0.08, 0.22, -13.50, -2.15, FERRY_PAL.graniteLight, BUCKET.MATTE);

  // 2) Compact Pitched-Roof Island Waiting Hall (x: -13.4..+2.4, z: +1.8..+10.2, ridge height 8.4 m).
  const podY = 0.42;
  const wallY = 5.45;
  const ridgeY = 8.40;
  addBox(b, -13.7, 8.4, 0.06, podY, 1.6, 10.4, FERRY_PAL.basaltMid, BUCKET.MATTE);
  // Main waiting hall white walls & dark basalt wainscot base.
  addBox(b, -13.4, 2.4, podY, podY + 1.10, 1.9, 10.1, FERRY_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, -13.4, 2.4, podY + 1.10, wallY, 1.9, 10.1, FERRY_PAL.whitePanel, BUCKET.MATTE);

  // Harbor-facing (-Z) & landward (+Z) glazed waiting bays with warm evening interior glow.
  for (let i = 0; i < 5; i++) {
    const wx0 = -12.4 + i * 2.95;
    const wx1 = wx0 + 2.35;
    const lit = i >= 1 && i <= 3;
    b.pushQuad(lit ? BUCKET.GLOW : BUCKET.MATTE, [wx1, podY + 1.15, 1.88], [wx0, podY + 1.15, 1.88], [wx0, wallY - 0.65, 1.88], [wx1, wallY - 0.65, 1.88], lit ? FERRY_PAL.glowGlass : FERRY_PAL.glassSky);
    b.pushQuad(lit ? BUCKET.GLOW : BUCKET.MATTE, [wx0, podY + 1.15, 10.12], [wx1, podY + 1.15, 10.12], [wx1, wallY - 0.65, 10.12], [wx0, wallY - 0.65, 10.12], lit ? FERRY_PAL.glowSoft : FERRY_PAL.glassMid);
    addPillar(b, wx0 - 0.08, wx0 + 0.08, podY + 1.10, wallY - 0.55, 1.82, 1.94, FERRY_PAL.navyDeep, BUCKET.MATTE);
  }
  // Nautical blue coastal trim band under the eaves.
  addBox(b, -13.48, 2.48, wallY - 0.45, wallY - 0.05, 1.84, 10.16, FERRY_PAL.navyMid, BUCKET.MATTE);

  // Pitched coastal steel gable roof over the waiting hall (y = 5.35..8.40 m, overhanging eaves).
  const rX0 = -14.2;
  const rX1 = 3.2;
  const rZ0 = 0.95;
  const rZ1 = 11.05;
  const rZc = 6.0;
  // Front & back pitched roof planes + cedar soffit undersides
  b.pushQuad(BUCKET.MATTE, [rX0, wallY - 0.10, rZ1], [rX1, wallY - 0.10, rZ1], [rX1, ridgeY, rZc], [rX0, ridgeY, rZc], FERRY_PAL.roofBlue);
  b.pushQuad(BUCKET.MATTE, [rX1, wallY - 0.10, rZ0], [rX0, wallY - 0.10, rZ0], [rX0, ridgeY, rZc], [rX1, ridgeY, rZc], FERRY_PAL.navyDeep);
  b.pushQuad(BUCKET.MATTE, [rX1, wallY - 0.30, rZ1], [rX0, wallY - 0.30, rZ1], [rX0, ridgeY - 0.25, rZc], [rX1, ridgeY - 0.25, rZc], FERRY_PAL.cedarLight);
  b.pushQuad(BUCKET.MATTE, [rX0, wallY - 0.30, rZ0], [rX1, wallY - 0.30, rZ0], [rX1, ridgeY - 0.25, rZc], [rX0, ridgeY - 0.25, rZc], FERRY_PAL.cedarLight);
  // Gable end triangles + crisp ridge beam cap
  b.pushTri(BUCKET.MATTE, [rX1 - 0.78, wallY, rZ1 - 0.90], [rX1 - 0.78, wallY, rZ0 + 0.90], [rX1 - 0.78, ridgeY - 0.08, rZc], FERRY_PAL.whitePanel);
  b.pushTri(BUCKET.MATTE, [rX0 + 0.78, wallY, rZ0 + 0.90], [rX0 + 0.78, wallY, rZ1 - 0.90], [rX0 + 0.78, ridgeY - 0.08, rZc], FERRY_PAL.whitePanel);
  addBox(b, rX0 - 0.1, rX1 + 0.1, ridgeY - 0.14, ridgeY + 0.14, rZc - 0.24, rZc + 0.24, FERRY_PAL.whitePanel, BUCKET.MATTE);
  // Small glowing clerestory gable windows on both east and west ends
  b.pushTri(BUCKET.GLOW, [rX1 - 0.74, wallY + 0.55, rZc + 1.35], [rX1 - 0.74, wallY + 0.55, rZc - 1.35], [rX1 - 0.74, ridgeY - 0.95, rZc], FERRY_PAL.glowWarm);
  b.pushTri(BUCKET.GLOW, [rX0 + 0.74, wallY + 0.55, rZc - 1.35], [rX0 + 0.74, wallY + 0.55, rZc + 1.35], [rX0 + 0.74, ridgeY - 0.95, rZc], FERRY_PAL.glowWarm);

  // Attached Ticket & Island Freight Kiosk Wing (x: +2.4..+8.2, z: +3.8..+9.4, height 4.6 m).
  addBox(b, 2.4, 8.1, podY, 4.15, 3.8, 9.4, FERRY_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 2.4, 8.5, 4.10, 4.58, 3.3, 9.8, FERRY_PAL.navyMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [7.4, podY + 1.05, 3.78], [3.2, podY + 1.05, 3.78], [3.2, 3.35, 3.78], [7.4, 3.35, 3.78], FERRY_PAL.glowWarm);
  b.pushQuad(BUCKET.MATTE, [8.12, podY + 0.20, 4.6], [8.12, podY + 0.20, 8.6], [8.12, 3.45, 8.6], [8.12, 3.45, 4.6], FERRY_PAL.steelMid);

  // 3) Wind-Shelter Coastal Boarding Canopy extending over quay apron (x: -11.4..+5.4, z: -1.8..+1.9).
  addBox(b, -11.6, 5.6, 3.85, 4.35, -1.9, 2.0, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -11.65, 5.65, 3.92, 4.28, -1.96, -1.82, FERRY_PAL.navyBright, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-11.0, 3.83, -1.4], [5.0, 3.83, -1.4], [5.0, 3.83, -0.9], [-11.0, 3.83, -0.9], FERRY_PAL.glowWarm);
  for (const cx of [-10.8, -5.6, -0.4, 4.8]) {
    addPillar(b, cx - 0.13, cx + 0.13, 0.08, 3.88, -1.55, -1.29, FERRY_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [cx, 2.75, -1.42], [cx, 3.88, 0.65], 0.09, FERRY_PAL.galvSteel, BUCKET.MATTE);
  }

  // 4) Sloped Steel-Truss Gangway Ramp to Floating Pontoon Dock (Bujangyo).
  // Fixed concrete gangway abutment on the quay edge (x: -2.0..+2.0, z: -2.9..-1.9).
  addBox(b, -2.0, 2.0, -0.58, 0.24, -2.9, -1.9, FERRY_PAL.concreteMid, BUCKET.MATTE);
  // Sloped gangway deck (z: -2.8..-8.2, descending from y = 0.24 m to y = 0.02 m)
  const gwX0 = -1.65;
  const gwX1 = 1.65;
  const gwZ0 = -2.8;
  const gwZ1 = -8.2;
  const gwY0 = 0.24;
  const gwY1 = 0.02;
  b.pushQuad(BUCKET.MATTE, [gwX0, gwY0, gwZ0], [gwX1, gwY0, gwZ0], [gwX1, gwY1, gwZ1], [gwX0, gwY1, gwZ1], FERRY_PAL.galvSteel);
  b.pushQuad(BUCKET.MATTE, [gwX1, gwY0 - 0.18, gwZ0], [gwX0, gwY0 - 0.18, gwZ0], [gwX0, gwY1 - 0.18, gwZ1], [gwX1, gwY1 - 0.18, gwZ1], FERRY_PAL.steelDark);
  // Left & right steel-truss side chords, vertical posts, and diagonal Warren truss struts.
  for (const sx of [gwX0, gwX1]) {
    addStrut(b, [sx, gwY0, gwZ0], [sx, gwY1, gwZ1], 0.08, FERRY_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [sx, gwY0 + 1.25, gwZ0], [sx, gwY1 + 1.25, gwZ1], 0.07, FERRY_PAL.navyMid, BUCKET.MATTE);
    for (let k = 0; k < 4; k++) {
      const t0 = k / 4;
      const t1 = (k + 1) / 4;
      const za = gwZ0 + (gwZ1 - gwZ0) * t0;
      const zb = gwZ0 + (gwZ1 - gwZ0) * t1;
      const ya = gwY0 + (gwY1 - gwY0) * t0;
      const yb = gwY0 + (gwY1 - gwY0) * t1;
      addStrut(b, [sx, ya, za], [sx, ya + 1.25, za], 0.055, FERRY_PAL.steelMid, BUCKET.MATTE);
      addStrut(b, [sx, ya, za], [sx, yb + 1.25, zb], 0.05, FERRY_PAL.galvSteel, BUCKET.MATTE);
    }
    addStrut(b, [sx, gwY1, gwZ1], [sx, gwY1 + 1.25, gwZ1], 0.055, FERRY_PAL.steelMid, BUCKET.MATTE);
  }

  // Floating Pontoon Dock (Bujangyo) in the harbor basin (x: -11.6..+11.6, z: -12.6..-8.0, y: -0.52..+0.02 m).
  addBox(b, -11.6, 11.6, -0.52, 0.02, -12.6, -8.0, FERRY_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -11.65, 11.65, -0.58, -0.20, -12.65, -7.95, FERRY_PAL.navyDeep, BUCKET.MATTE, { top: false });
  // Yellow safety border along the pontoon berth edge + rubber bumper fenders + mooring bollards.
  b.pushQuad(BUCKET.MATTE, [-11.3, 0.025, -12.15], [11.3, 0.025, -12.15], [11.3, 0.025, -12.55], [-11.3, 0.025, -12.55], FERRY_PAL.safetyYellow);
  for (const bx of [-9.4, -4.6, 4.6, 9.4]) {
    addMooringBollard(b, { x: bx, z: -12.1, y: 0.02, scale: 0.92, yellow: true });
    addDockFender(b, { x: bx, z: -12.66, y0: -0.56, y1: 0.0, width: 1.4, depth: 0.26 });
  }
  // Twin steel mooring guide dolphin piles anchoring the floating pontoon.
  for (const dx of [-11.1, 11.1]) {
    addPolyFrustum(b, { cx: dx, cz: -10.3, y0: -0.65, y1: 3.15, r0: 0.36, r1: 0.34, sides: 8, hex: FERRY_PAL.whitePanel });
    addPolyFrustum(b, { cx: dx, cz: -10.3, y0: 2.45, y1: 2.90, r0: 0.38, r1: 0.38, sides: 8, hex: FERRY_PAL.navyBright, capTop: false });
    addPolyFrustum(b, { cx: dx, cz: -10.3, y0: 3.15, y1: 3.48, r0: 0.24, r1: 0.24, sides: 6, hex: FERRY_PAL.glowBeacon, bucket: BUCKET.GLOW });
  }

  // 5) Harbor Entry Beacon Tower (x: +11.8..+14.8, z: +1.8..+4.8, peaking cleanly at 10.5 m).
  const bcX = 13.3;
  const bcZ = 3.3;
  addTaperedBox(b, bcX - 1.55, bcX + 1.55, bcZ - 1.55, bcZ + 1.55, bcX - 1.25, bcX + 1.25, bcZ - 1.25, bcZ + 1.25, 0.08, 1.35, FERRY_PAL.basaltMid, true, BUCKET.MATTE);
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 1.35, y1: 7.75, r0: 1.05, r1: 0.72, sides: 8, hex: FERRY_PAL.whitePanel, altHex: FERRY_PAL.concreteLight, capTop: false });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 5.20, y1: 6.10, r0: 0.88, r1: 0.84, sides: 8, hex: FERRY_PAL.navyBright, capTop: false });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 7.75, y1: 8.15, r0: 1.06, r1: 1.06, sides: 8, hex: FERRY_PAL.navyDeep });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 8.15, y1: 9.25, r0: 0.58, r1: 0.58, sides: 8, hex: FERRY_PAL.glowBeacon, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: bcX, cz: bcZ, y0: 9.25, y1: 10.50, r0: 0.78, r1: 0.05, sides: 8, hex: FERRY_PAL.navyDeep });

  // 6) Island Quay Amenities: Route Signboard, Life-Ring Posts, Mooring Bollards, Benches, Promenade Lamps.
  addFerryRouteSignboard(b, { x: 11.4, z: 8.8, y: 0.08, ry: -0.18, scale: 0.96 });
  addLifeRingPost(b, { x: -15.4, z: -5.2, y: 0.22, ry: Math.PI * 0.5 });
  addLifeRingPost(b, { x: 15.4, z: -5.2, y: 0.22, ry: -Math.PI * 0.5 });
  addMooringBollard(b, { x: -15.5, z: -11.6, y: 0.22, scale: 0.96 });
  addMooringBollard(b, { x: 15.5, z: -11.6, y: 0.22, scale: 0.96 });
  addCoastalBench(b, { x: -8.6, z: 0.2, y: 0.08, ry: Math.PI, length: 2.2, style: 'timber' });
  addCoastalBench(b, { x: 2.6, z: 0.2, y: 0.08, ry: Math.PI, length: 2.2, style: 'timber' });
  addCoastalBench(b, { x: -6.8, z: 11.6, y: 0.08, ry: 0.0, length: 2.3, style: 'granite' });
  for (const [lx, lz] of [
    [-14.6, 11.4], [-1.2, 11.4], [9.6, 11.4],
    [-15.4, -2.8], [15.4, -2.8], [10.4, -0.6],
  ]) {
    addPromenadeBollard(b, { x: lx, z: lz, y: 0.12 });
  }

  return b;
}

// ============================================================================
// Archetype 3: Scenic Excursion Ferry Pier & Waterfront Timber Deck
// (34.0 x 24.0 x 9.5 m, deep granite jetty skirt minY = -6.0 m, 2 draw calls)
// ============================================================================
function buildExcursionPier() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.10 },
    emissive: [0.92, 0.74, 0.36],
    seed: 8301,
  });

  // 1) Deep Coastal Granite Promenade Plinth & Jetty Skirt (outer base 34.0 x 24.0 m, minY = -6.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -11.4, z1: 11.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: FERRY_PAL.graniteLight,
    sideHex: FERRY_PAL.graniteDark,
    copingHex: FERRY_PAL.graniteLight,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Wide Timber Waterfront Observation Deck (x: -15.6..+15.6, z: -11.1..-1.0) with plank striping.
  addBox(b, -15.6, 15.6, 0.0, 0.24, -11.1, -1.0, FERRY_PAL.cedarDark, BUCKET.MATTE);
  for (let i = 0; i < 10; i++) {
    const px0 = -15.4 + i * 3.08;
    b.pushQuad(
      BUCKET.MATTE,
      [px0, 0.26, -1.1],
      [px0 + 2.94, 0.26, -1.1],
      [px0 + 2.94, 0.26, -10.95],
      [px0, 0.26, -10.95],
      i % 2 === 0 ? FERRY_PAL.cedarLight : FERRY_PAL.cedarMid
    );
  }
  // Coastal granite entrance forecourt (+Z, z: -1.0..+11.1) and central timber promenade inlay.
  b.pushQuad(BUCKET.MATTE, [-15.6, 0.03, 11.0], [15.6, 0.03, 11.0], [15.6, 0.03, -1.0], [-15.6, 0.03, -1.0], FERRY_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-3.4, 0.045, 10.6], [3.4, 0.045, 10.6], [3.4, 0.045, -1.0], [-3.4, 0.045, -1.0], FERRY_PAL.graniteMid);
  // Wide granite step transitioning from forecourt onto the raised waterfront timber deck.
  addBox(b, -15.6, 15.6, 0.0, 0.13, -1.0, -0.45, FERRY_PAL.graniteMid, BUCKET.MATTE);

  // Jetty edge safety curbing, rubber fenders, mooring bollards, and glass-steel waterfront railings
  // (leaving the central excursion boarding berth x: -4.2..+4.2 open).
  b.pushQuad(BUCKET.MATTE, [-15.6, 0.27, -10.85], [15.6, 0.27, -10.85], [15.6, 0.27, -11.18], [-15.6, 0.27, -11.18], FERRY_PAL.safetyYellow);
  for (const fx of [-12.2, -6.5, 0.0, 6.5, 12.2]) {
    addDockFender(b, { x: fx, z: -11.46, y0: -1.45, y1: -0.06, width: 1.35, depth: 0.28 });
  }
  for (const bx of [-14.2, -5.2, 5.2, 14.2]) {
    addMooringBollard(b, { x: bx, z: -10.8, y: 0.26, scale: 0.92, yellow: Math.abs(bx) < 6 });
  }
  // Glass-and-steel observation deck railings on west (-15.5..-4.4) and east (+4.4..+15.5) flanks.
  const railY = 1.34;
  for (const [rx0, rx1] of [[-15.5, -4.4], [4.4, 15.5]]) {
    addBox(b, rx0, rx1, railY - 0.06, railY, -11.08, -10.96, FERRY_PAL.steelDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [rx1, 0.40, -11.02], [rx0, 0.40, -11.02], [rx0, railY - 0.10, -11.02], [rx1, railY - 0.10, -11.02], FERRY_PAL.glassSky);
    const steps = 3;
    for (let k = 0; k <= steps; k++) {
      const px = rx0 + (k / steps) * (rx1 - rx0);
      addPillar(b, px - 0.05, px + 0.05, 0.24, railY + 0.03, -11.07, -10.97, FERRY_PAL.steelDark, BUCKET.MATTE);
    }
  }
  // Warm linear under-lip accent glow along the waterfront timber deck edge.
  b.pushQuad(BUCKET.GLOW, [14.8, -0.18, -11.44], [-14.8, -0.18, -11.44], [-14.8, -0.04, -11.44], [14.8, -0.04, -11.44], FERRY_PAL.glowWarm);

  // 2) Curved Timber-and-Steel Wave Canopy Ticket Pavilion (x: -12.6..+1.8, z: +1.6..+8.6).
  const pavPodY = 0.36;
  const pavWallY = 4.95;
  addBox(b, -12.8, 2.0, 0.03, pavPodY, 1.5, 8.8, FERRY_PAL.graniteMid, BUCKET.MATTE);
  // Warm timber-clad back & side enclosures with crisp white corner pilasters.
  addBox(b, -12.5, 1.7, pavPodY, pavWallY, 4.6, 8.5, FERRY_PAL.whitePanel, BUCKET.MATTE);
  addBox(b, -12.6, -10.8, pavPodY, pavWallY, 1.7, 8.6, FERRY_PAL.cedarMid, BUCKET.MATTE);
  addBox(b, 0.0, 1.8, pavPodY, pavWallY, 1.7, 8.6, FERRY_PAL.cedarMid, BUCKET.MATTE);
  // Vertical timber louver ribs on west & rear walls for rich coastal texture.
  for (let i = 0; i < 6; i++) {
    const lx = -10.2 + i * 2.0;
    addBox(b, lx - 0.10, lx + 0.10, pavPodY + 0.3, pavWallY - 0.2, 8.48, 8.64, FERRY_PAL.cedarDark, BUCKET.MATTE);
  }
  // Seaward-facing (-Z) panoramic ticket counter glazing & warm night lobby glow.
  for (let i = 0; i < 4; i++) {
    const gx0 = -10.7 + i * 2.65;
    const gx1 = gx0 + 2.45;
    const isGlow = i >= 1 && i <= 2;
    b.pushQuad(isGlow ? BUCKET.GLOW : BUCKET.MATTE, [gx1, pavPodY + 0.85, 1.72], [gx0, pavPodY + 0.85, 1.72], [gx0, pavWallY - 0.45, 1.72], [gx1, pavWallY - 0.45, 1.72], isGlow ? FERRY_PAL.glowGlass : FERRY_PAL.glassSky);
    addBox(b, gx0, gx1, pavPodY, pavPodY + 0.85, 1.68, 1.92, FERRY_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, gx0 - 0.08, gx0 + 0.08, pavPodY, pavWallY, 1.66, 1.84, FERRY_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, -0.18, -0.02, pavPodY, pavWallY, 1.66, 1.84, FERRY_PAL.steelDark, BUCKET.MATTE);

  // Sweeping Curved Timber-and-Steel Wave Canopy over the Ticket Pavilion (x: -14.2..+3.4, z: -0.2..+9.8, peaking at 7.55 m).
  const pavWave = [
    { z: -0.2, yBot: 5.55, yTop: 6.02 },
    { z: 2.0,  yBot: 6.55, yTop: 7.05 },
    { z: 4.6,  yBot: 7.05, yTop: 7.55 },
    { z: 7.2,  yBot: 6.45, yTop: 6.92 },
    { z: 9.8,  yBot: 5.35, yTop: 5.80 },
  ];
  const px0 = -14.2;
  const px1 = 3.4;
  for (let i = 0; i < pavWave.length - 1; i++) {
    const a = pavWave[i];
    const c = pavWave[i + 1];
    b.pushQuad(BUCKET.MATTE, [px0, c.yTop, c.z], [px1, c.yTop, c.z], [px1, a.yTop, a.z], [px0, a.yTop, a.z], i % 2 === 0 ? FERRY_PAL.whitePanel : FERRY_PAL.concreteLight);
    b.pushQuad(BUCKET.MATTE, [px0, a.yBot, a.z], [px1, a.yBot, a.z], [px1, c.yBot, c.z], [px0, c.yBot, c.z], FERRY_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [px0, a.yBot, a.z], [px0, c.yBot, c.z], [px0, c.yTop, c.z], [px0, a.yTop, a.z], FERRY_PAL.tealAccent);
    b.pushQuad(BUCKET.MATTE, [px1, c.yBot, c.z], [px1, a.yBot, a.z], [px1, a.yTop, a.z], [px1, c.yTop, c.z], FERRY_PAL.tealAccent);
  }
  const pw0 = pavWave[0];
  const pwLast = pavWave[pavWave.length - 1];
  b.pushQuad(BUCKET.MATTE, [px1, pw0.yBot, pw0.z], [px0, pw0.yBot, pw0.z], [px0, pw0.yTop, pw0.z], [px1, pw0.yTop, pw0.z], FERRY_PAL.tealAccent);
  b.pushQuad(BUCKET.MATTE, [px0, pwLast.yBot, pwLast.z], [px1, pwLast.yBot, pwLast.z], [px1, pwLast.yTop, pwLast.z], [px0, pwLast.yTop, pwLast.z], FERRY_PAL.tealAccent);
  b.pushQuad(BUCKET.GLOW, [px1 - 0.6, pw0.yBot + 0.14, pw0.z - 0.04], [px0 + 0.6, pw0.yBot + 0.14, pw0.z - 0.04], [px0 + 0.6, pw0.yBot + 0.30, pw0.z - 0.04], [px1 - 0.6, pw0.yBot + 0.30, pw0.z - 0.04], FERRY_PAL.glowWarm);
  // Angled coastal steel V-struts supporting the wave canopy cantilever.
  for (const sx of [-12.2, -5.4, 1.4]) {
    addStrut(b, [sx, 0.26, 0.6], [sx - 0.45, 5.72, 0.1], 0.11, FERRY_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [sx, 0.26, 0.6], [sx + 0.45, 6.25, 1.8], 0.11, FERRY_PAL.steelDark, BUCKET.MATTE);
  }

  // 3) Illuminated Coastal Boarding Arch Gate (x: -5.4..+5.4, z: -4.6..-2.4, peaking cleanly at 9.5 m).
  // Twin granite & navy-steel pier pedestals framing the wide walkable central excursion corridor.
  for (const sx of [-1, 1]) {
    const ax = sx * 4.6;
    addTaperedBox(b, ax - 0.95, ax + 0.95, -4.4, -2.6, ax - 0.75, ax + 0.75, -4.2, -2.8, 0.24, 1.65, FERRY_PAL.graniteMid, true, BUCKET.MATTE);
    addBox(b, ax - 0.56, ax + 0.56, 1.65, 5.85, -3.95, -3.05, FERRY_PAL.whitePanel, BUCKET.MATTE);
    addBox(b, ax - 0.60, ax + 0.60, 2.20, 5.50, -3.62, -3.38, FERRY_PAL.navyBright, BUCKET.MATTE);
    // Warm vertical light slot on inner pier faces illuminating passengers walking onto the jetty
    const ix = sx * 4.02;
    b.pushQuad(BUCKET.GLOW, [ix, 1.85, -3.72], [ix, 1.85, -3.28], [ix, 5.40, -3.28], [ix, 5.40, -3.72], FERRY_PAL.glowWarm);
  }
  // Sculpted Parabolic Arch Crown sweeping over the boarding corridor from x = -4.6 to +4.6, peaking at 9.5 m.
  const archSegs = 8;
  const archSpan = 4.65;
  const archBaseY = 5.75;
  const archRise = 3.75; // 5.75 + 3.75 = 9.50 m
  const archPt = (k, yOff = 0) => {
    const t = -1 + (2 * k) / archSegs;
    const x = t * archSpan;
    const y = archBaseY + archRise * (1 - t * t) + yOff;
    return [x, y];
  };
  for (let i = 0; i < archSegs; i++) {
    const [x0, y0] = archPt(i, 0);
    const [x1, y1] = archPt(i + 1, 0);
    const [xb0, yb0] = archPt(i, -0.58);
    const [xb1, yb1] = archPt(i + 1, -0.58);
    // Twin arch ribs along z = -3.95 and z = -3.05 with solid top & underside
    b.pushQuad(BUCKET.MATTE, [x0, y0, -3.05], [x1, y1, -3.05], [x1, y1, -3.95], [x0, y0, -3.95], i % 2 === 0 ? FERRY_PAL.whitePanel : FERRY_PAL.concreteLight);
    b.pushQuad(BUCKET.MATTE, [x1, yb1, -3.05], [x0, yb0, -3.05], [x0, yb0, -3.95], [x1, yb1, -3.95], FERRY_PAL.cedarLight);
    b.pushQuad(BUCKET.MATTE, [x0, yb0, -3.05], [x1, yb1, -3.05], [x1, y1, -3.05], [x0, y0, -3.05], FERRY_PAL.navyMid);
    b.pushQuad(BUCKET.MATTE, [x1, yb1, -3.95], [x0, yb0, -3.95], [x0, y0, -3.95], [x1, y1, -3.95], FERRY_PAL.navyMid);
    // Glowing continuous inner arch-rib LED strip facing both land and sea
    const g0 = (y0 + yb0) * 0.5;
    const g1 = (y1 + yb1) * 0.5;
    b.pushQuad(BUCKET.GLOW, [x0, g0 - 0.11, -3.02], [x1, g1 - 0.11, -3.02], [x1, g1 + 0.11, -3.02], [x0, g0 + 0.11, -3.02], FERRY_PAL.glowBeacon);
    b.pushQuad(BUCKET.GLOW, [x1, g1 - 0.11, -3.98], [x0, g0 - 0.11, -3.98], [x0, g0 + 0.11, -3.98], [x1, g1 + 0.11, -3.98], FERRY_PAL.glowBeacon);
  }
  // Suspended nautical excursion header signboard beam inside the boarding arch (y = 5.4..6.25 m).
  addBox(b, -3.85, 3.85, 5.45, 6.25, -3.72, -3.28, FERRY_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-3.55, 5.62, -3.25], [3.55, 5.62, -3.25], [3.55, 6.08, -3.25], [-3.55, 6.08, -3.25], FERRY_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [3.55, 5.62, -3.75], [-3.55, 5.62, -3.75], [-3.55, 6.08, -3.75], [3.55, 6.08, -3.75], FERRY_PAL.glowWarm);

  // 4) East Waterfront Timber Shade Pergola & Café Terrace (x: +7.4..+13.8, z: +2.2..+7.6).
  addBox(b, 7.2, 14.0, 0.03, 0.28, 2.0, 7.8, FERRY_PAL.cedarMid, BUCKET.MATTE);
  for (const [cx, cz] of [[7.6, 2.4], [13.6, 2.4], [7.6, 7.4], [13.6, 7.4]]) {
    addPillar(b, cx - 0.14, cx + 0.14, 0.28, 3.85, cz - 0.14, cz + 0.14, FERRY_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, 7.3, 13.9, 3.75, 4.02, 2.1, 2.45, FERRY_PAL.steelDark, BUCKET.MATTE);
  addBox(b, 7.3, 13.9, 3.75, 4.02, 7.35, 7.70, FERRY_PAL.steelDark, BUCKET.MATTE);
  for (let i = 0; i < 6; i++) {
    const sx = 7.8 + i * 1.12;
    addBox(b, sx - 0.14, sx + 0.14, 3.92, 4.16, 2.05, 7.75, FERRY_PAL.cedarLight, BUCKET.MATTE);
  }
  addCoastalBench(b, { x: 10.6, z: 3.6, y: 0.28, ry: 0.0, length: 2.6, style: 'timber' });
  addCoastalBench(b, { x: 10.6, z: 6.2, y: 0.28, ry: Math.PI, length: 2.6, style: 'timber' });

  // 5) Jetty Life-Ring Posts, Telescopes, Benches, Route Signboard, Promenade Bollards, and Pines.
  addLifeRingPost(b, { x: -12.6, z: -10.3, y: 0.26, ry: 0.0 });
  addLifeRingPost(b, { x: -4.9, z: -10.3, y: 0.26, ry: 0.0 });
  addLifeRingPost(b, { x: 4.9, z: -10.3, y: 0.26, ry: 0.0 });
  addLifeRingPost(b, { x: 12.6, z: -10.3, y: 0.26, ry: 0.0 });
  addHarborTelescope(b, { x: -9.6, z: -10.2, y: 0.26, ry: 0.0 });
  addHarborTelescope(b, { x: 9.6, z: -10.2, y: 0.26, ry: 0.0 });
  addCoastalBench(b, { x: -10.4, z: -6.4, y: 0.26, ry: Math.PI, length: 2.3, style: 'timber' });
  addCoastalBench(b, { x: 10.4, z: -6.4, y: 0.26, ry: Math.PI, length: 2.3, style: 'timber' });
  addFerryRouteSignboard(b, { x: 5.0, z: 7.4, y: 0.03, ry: -0.22, scale: 0.96 });
  for (const [lx, lz, ly] of [
    [-14.4, -8.4, 0.26], [-6.6, -8.4, 0.26], [6.6, -8.4, 0.26], [14.4, -8.4, 0.26],
    [-4.6, 1.4, 0.03], [4.6, 1.4, 0.03], [-4.6, 9.4, 0.03], [4.6, 9.4, 0.03],
  ]) {
    addPromenadeBollard(b, { x: lx, z: lz, y: ly });
  }
  addCoastalPinePlanter(b, { x: -13.8, z: 9.2, y: 0.03, scale: 0.80, leanX: 0.34, leanZ: 0.14, seed: 8311 });
  addCoastalPinePlanter(b, { x: 14.0, z: 9.2, y: 0.03, scale: 0.78, leanX: -0.32, leanZ: 0.16, seed: 8327 });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  terminal: {
    id: 'shared-kr-ferry-terminal',
    prefix: 'kr_ferry_terminal',
    name: 'Korean Coastal Passenger Ferry Terminal Archetype (한국 연안여객터미널 아키타입)',
    origin: [129.0488, 35.1157],
    exR: 24,
    tcR: 26,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing major Korean coastal passenger ferry terminals with curved wave-wing coastal roof, two-story glazed departure concourse, elevated sea-facing boarding skybridge arm, coastal clock and harbor signal pylon, sheltered drop-off portico, quay bollards, and warm evening illumination (est, approxFacade, approxDims).',
    build: buildFerryTerminal,
    makeBaseColl: (h) => [
      [-16.6, 12.6, -6.9, 5.7, +(Math.min(h, 12.4)).toFixed(2)],
      [-6.2, -1.6, -13.8, -6.9, 8.45],
      [-5.6, 3.6, 5.7, 6.9, 4.55],
      [15.4, 19.6, -4.0, 0.2, +h.toFixed(2)],
    ],
  },
  island: {
    id: 'shared-kr-ferry-island-pier',
    prefix: 'kr_ferry_island_pier',
    name: 'Korean Island Ferry Pier and Floating Pontoon Archetype (한국 섬 여객선선착장 부잔교 아키타입)',
    origin: [130.9082, 37.4827],
    exR: 20,
    tcR: 22,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean island ferry piers with pitched-roof waiting hall on a basalt and granite seawall plinth, wind-shelter canopy, sloped steel-truss gangway ramp descending to a floating pontoon dock with mooring bollards and fenders, and harbor entry beacon tower (est, approxFacade, approxDims).',
    build: buildIslandPier,
    makeBaseColl: (h) => [
      [-13.6, 2.6, 1.7, 10.3, 8.45],
      [2.6, 8.4, 3.6, 9.6, 4.65],
      [11.6, 15.0, 1.6, 5.0, +h.toFixed(2)],
    ],
  },
  excursion: {
    id: 'shared-kr-ferry-excursion',
    prefix: 'kr_ferry_excursion',
    name: 'Korean Coastal Excursion Ferry Pier Archetype (한국 해안 유람선선착장 아키타입)',
    origin: [128.4201, 34.8396],
    exR: 20,
    tcR: 22,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean coastal excursion ferry piers with curved timber-and-steel wave canopy ticket pavilion, wide waterfront timber observation deck, illuminated coastal boarding arch gate, shade pergola, life-ring rescue posts, and warm promenade bollards (est, approxFacade, approxDims).',
    build: buildExcursionPier,
    makeBaseColl: (h) => [
      [-12.8, 2.0, 1.5, 8.8, 7.60],
      [-5.6, -3.6, -4.5, -2.5, +h.toFixed(2)],
      [3.6, 5.6, -4.5, -2.5, +h.toFixed(2)],
      [7.2, 14.0, 2.0, 7.8, 4.20],
    ],
  },
};

// ============================================================================
// 18 Verified Korean Coastal Ferry Terminals, Island Piers & Excursion Piers
// (7 terminal, 6 island, 5 excursion; outside Seoul 25-gu; >= 250 m clearance)
// ============================================================================

const FERRY_SITES = [
  {
    id: 'ferry-incheon-coastal',
    variant: 'terminal',
    name: '인천항 연안여객터미널',
    enName: 'Incheon Coastal Passenger Terminal',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4543,
    lon: 126.6020,
    ry: 2.35,
    scale: 1.05,
  },
  {
    id: 'ferry-busan-intl',
    variant: 'terminal',
    name: '부산항 국제여객터미널',
    enName: 'Busan Port International Passenger Terminal',
    gu: '부산 동구',
    enGu: 'Dong-gu, Busan',
    lat: 35.1157,
    lon: 129.0488,
    ry: 2.65,
    scale: 1.08,
  },
  {
    id: 'ferry-mokpo-coastal',
    variant: 'terminal',
    name: '목포항 연안여객터미널',
    enName: 'Mokpo Coastal Passenger Terminal',
    gu: '전남 목포시',
    enGu: 'Mokpo, Jeonnam',
    lat: 34.7820,
    lon: 126.3845,
    ry: 0.45,
    scale: 1.02,
  },
  {
    id: 'ferry-yeosu-coastal',
    variant: 'terminal',
    name: '여수항 연안여객선터미널',
    enName: 'Yeosu Coastal Ferry Terminal',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7372,
    lon: 127.7418,
    ry: 2.80,
    scale: 1.00,
  },
  {
    id: 'ferry-wando-coastal',
    variant: 'terminal',
    name: '완도항 연안여객터미널',
    enName: 'Wando Coastal Ferry Terminal',
    gu: '전남 완도군',
    enGu: 'Wando, Jeonnam',
    lat: 34.3168,
    lon: 126.7582,
    ry: 1.50,
    scale: 1.00,
  },
  {
    id: 'ferry-pohang-coastal',
    variant: 'terminal',
    name: '포항항 여객선터미널',
    enName: 'Pohang Coastal Ferry Terminal',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0462,
    lon: 129.3812,
    ry: 1.95,
    scale: 0.98,
  },
  {
    id: 'ferry-jeju-coastal',
    variant: 'terminal',
    name: '제주항 연안여객터미널',
    enName: 'Jeju Coastal Passenger Terminal',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.5198,
    lon: 126.5355,
    ry: 0.10,
    scale: 1.04,
  },
  {
    id: 'ferry-ulleung-dodong',
    variant: 'island',
    name: '울릉도 도동항 여객선선착장',
    enName: 'Ulleungdo Dodong Port Ferry Pier',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.4827,
    lon: 130.9082,
    ry: 2.30,
    scale: 1.02,
  },
  {
    id: 'ferry-ulleung-jeodong',
    variant: 'island',
    name: '울릉도 저동항 여객선선착장',
    enName: 'Ulleungdo Jeodong Port Ferry Pier',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.4926,
    lon: 130.9137,
    ry: 2.10,
    scale: 0.98,
  },
  {
    id: 'ferry-baengnyeong-yonggipo',
    variant: 'island',
    name: '백령도 용기포항 여객선선착장',
    enName: 'Baengnyeongdo Yonggipo Ferry Pier',
    gu: '인천 옹진군',
    enGu: 'Ongjin, Incheon',
    lat: 37.9628,
    lon: 124.7145,
    ry: 2.45,
    scale: 1.00,
  },
  {
    id: 'ferry-seongsanpo',
    variant: 'island',
    name: '서귀포 성산포항 종합여객터미널',
    enName: 'Seogwipo Seongsanpo Port Ferry Pier',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.4712,
    lon: 126.9303,
    ry: 1.35,
    scale: 1.04,
  },
  {
    id: 'ferry-goheung-nokdong',
    variant: 'island',
    name: '고흥 녹동신항 여객선터미널',
    enName: 'Goheung Nokdong Port Ferry Pier',
    gu: '전남 고흥군',
    enGu: 'Goheung, Jeonnam',
    lat: 34.5210,
    lon: 127.1415,
    ry: 0.70,
    scale: 1.00,
  },
  {
    id: 'ferry-boryeong-daecheon',
    variant: 'island',
    name: '보령 대천항 연안여객선터미널',
    enName: 'Boryeong Daecheon Port Ferry Pier',
    gu: '충남 보령시',
    enGu: 'Boryeong, Chungnam',
    lat: 36.3270,
    lon: 126.5125,
    ry: -1.40,
    scale: 0.98,
  },
  {
    id: 'ferry-tongyeong-coastal',
    variant: 'excursion',
    name: '통영항 여객유람선터미널',
    enName: 'Tongyeong Ferry and Excursion Pier',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.8396,
    lon: 128.4201,
    ry: 0.25,
    scale: 1.04,
  },
  {
    id: 'ferry-donghae-mukho',
    variant: 'excursion',
    name: '동해 묵호항 여객선선착장',
    enName: 'Donghae Mukho Port Excursion Pier',
    gu: '강원 동해시',
    enGu: 'Donghae, Gangwon',
    lat: 37.5515,
    lon: 129.1156,
    ry: 1.60,
    scale: 1.00,
  },
  {
    id: 'ferry-gangneung-port',
    variant: 'excursion',
    name: '강릉항 여객선 유람선선착장',
    enName: 'Gangneung Port Ferry and Excursion Pier',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7728,
    lon: 128.9529,
    ry: 1.75,
    scale: 1.00,
  },
  {
    id: 'ferry-gunsan-coastal',
    variant: 'excursion',
    name: '군산항 연안여객유람선터미널',
    enName: 'Gunsan Coastal Ferry and Excursion Pier',
    gu: '전북 군산시',
    enGu: 'Gunsan, Jeonbuk',
    lat: 35.9735,
    lon: 126.6203,
    ry: -0.60,
    scale: 1.02,
  },
  {
    id: 'ferry-geoje-jangseungpo',
    variant: 'excursion',
    name: '거제 장승포 유람선선착장',
    enName: 'Geoje Jangseungpo Excursion Pier',
    gu: '경남 거제시',
    enGu: 'Geoje, Gyeongnam',
    lat: 34.8648,
    lon: 128.7248,
    ry: 0.90,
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
  const ownIds = new Set(FERRY_SITES.map(s => s.id));
  const ownNames = new Set(FERRY_SITES.map(s => s.name));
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
  for (const s of FERRY_SITES) {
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
      category: 'ferry-pier',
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
      treeClear: [s.lat, s.lon, arch.tcR, `연안여객 선착장 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/ferry-piers.json');
  const catalogDoc = {
    catalog: 'reusable-kr-ferry-piers',
    batch: 'reusable-kr-ferry-piers',
    testFile: 'tests/reusable-kr-ferry-piers.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-ferry-piers] Generated 3 reusable Korean coastal ferry archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-ferry-piers] Wrote declarative catalog with ${landmarks.length} regional ferry piers to scripts/regional-landmarks/reusable/ferry-piers.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
