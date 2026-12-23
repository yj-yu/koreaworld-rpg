// Generator for 3 reusable Korean regional intercity and express bus terminal GLB archetypes
// plus a declarative 18-site placement catalog.
// Produces:
//   - public/models/heroes/shared-kr-terminal-hub.glb
//   - public/models/heroes/shared-kr-terminal-city.glb
//   - public/models/heroes/shared-kr-terminal-town.glb
//   - contributions/assets/shared-kr-terminal-{hub,city,town}.json
//   - scripts/regional-landmarks/reusable/terminals.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_terminals';

// ============================================================================
// Shared Architectural Palette & Helpers (Strict 2-Draw-Call Matte + Glow)
// ============================================================================

const TERM_PAL = Object.freeze({
  graniteLight: '#c4bfb4',
  graniteMid: '#a5a096',
  graniteDark: '#6e6d68',
  plazaTile: '#beb9af',
  plazaAxis: '#959189',
  concreteLight: '#d3d0c8',
  concreteMid: '#b2afa7',
  concreteDark: '#787773',
  asphaltDark: '#363a40',
  asphaltMid: '#434850',
  curbLight: '#c8c4bc',
  claddingSilver: '#cbd0d6',
  claddingMid: '#9aa3ad',
  claddingSlate: '#4b5563',
  claddingCream: '#dfd8c8',
  brickWarm: '#9d4c39',
  brickDeep: '#7d3929',
  steelDark: '#2a323c',
  steelMid: '#4d5866',
  canopyWhite: '#e0e4e8',
  canopySoffit: '#8b949e',
  transitNavy: '#1e3c5e',
  transitBlue: '#275c94',
  transitTeal: '#205e66',
  glassDark: '#23384a',
  glassMid: '#35536b',
  lineWhite: '#e6e4de',
  tactileYellow: '#d9ae28',
  tireDark: '#202328',
  coachCream: '#e4e0d5',
  coachSilver: '#cfd5db',
  coachPearl: '#dde3e1',
  coachChampagne: '#dcd4c4',
  coachBlue: '#285587',
  coachBurgundy: '#883440',
  coachTeal: '#2b6a64',
  coachNavy: '#314763',
  glowWarm: '#fce09a',
  glowAmber: '#f6c86a',
  glowCool: '#d4ecff',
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
 * Lean sculpted avenue tree (zelkova or golden ginkgo) in a stone planter (~75 tris).
 */
function addAvenueTree(b, { x = 0, z = 0, y = 0, scale = 0.85, seed = 1, autumn = false, planter = true } = {}) {
  const s = scale;
  let baseY = y;
  if (planter) {
    addBox(b, x - 1.15, x + 1.15, y, y + 0.34, z - 1.15, z + 1.15, TERM_PAL.concreteMid, BUCKET.MATTE);
    addBox(b, x - 0.96, x + 0.96, y + 0.30, y + 0.36, z - 0.96, z + 0.96, '#4d463c', BUCKET.MATTE, { top: true });
    baseY = y + 0.32;
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: baseY - 0.05, y1: baseY + 2.4 * s, r0: 0.28 * s, r1: 0.17 * s, sides: 5, hex: '#5a4f44' });
  const shadeHex = autumn ? PALETTE.ginkgoAutumnShade : PALETTE.zelkovaShade;
  const midHex = autumn ? PALETTE.ginkgoAutumnMid : PALETTE.zelkovaMid;
  const sunHex = autumn ? PALETTE.ginkgoAutumnSun : PALETTE.zelkovaSun;
  const lobes = [
    { dx: 0.0, dy: 4.5, dz: 0.0, rx: 2.05, ry: 1.28, rz: 2.0 },
    { dx: 1.05, dy: 3.65, dz: 0.45, rx: 1.45, ry: 0.95, rz: 1.42 },
    { dx: -1.02, dy: 3.7, dz: -0.42, rx: 1.42, ry: 0.92, rz: 1.4 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s,
      y: baseY + l.dy * s,
      z: z + l.dz * s,
      rx: l.rx * s,
      ry: l.ry * s,
      rz: l.rz * s,
      shadeHex,
      midHex,
      sunHex,
      jit: 0.14,
      sub: 0,
      flattenBottom: 0.68,
      seed: seed + i * 29,
    });
  }
}

/**
 * Generic Korean express / intercity coach silhouette (zero real brands or emblems).
 * Oriented along local Z (+Z = front windshield nose, -Z = rear).
 */
function addCoach(b, {
  x = 0, z = 0, y = 0, ry = 0,
  length = 11.2, width = 2.52, height = 3.35,
  bodyHex = TERM_PAL.coachCream,
  bandHex = TERM_PAL.coachBlue,
} = {}) {
  const xf = makeLocalXf(x, z, ry);
  const hw = width * 0.5;
  const hl = length * 0.5;

  // Dark undercarriage chassis + wheel blocks (front & rear axles)
  addLocalBox(b, xf, -hw + 0.12, hw - 0.12, y + 0.18, y + 0.55, -hl + 0.35, hl - 0.35, TERM_PAL.tireDark, BUCKET.MATTE, { top: false });
  for (const wz of [-hl + 2.35, hl - 2.15]) {
    for (const sx of [-1, 1]) {
      const wx0 = sx > 0 ? hw - 0.34 : -hw + 0.04;
      const wx1 = sx > 0 ? hw - 0.04 : -hw + 0.34;
      addLocalBox(b, xf, wx0, wx1, y, y + 0.88, wz - 0.44, wz + 0.44, TERM_PAL.tireDark, BUCKET.MATTE, { top: false });
    }
  }

  // Lower colored livery skirt + upper coach body shell
  addLocalBox(b, xf, -hw, hw, y + 0.52, y + 1.48, -hl, hl, bandHex, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -hw, hw, y + 1.48, y + height - 0.18, -hl, hl - 0.12, bodyHex, BUCKET.MATTE);

  // Subtle roof A/C pod centered along coach roof
  addLocalBox(b, xf, -hw * 0.58, hw * 0.58, y + height - 0.18, y + height + 0.24, -hl * 0.36, hl * 0.32, TERM_PAL.claddingSilver, BUCKET.MATTE);

  // Panoramic side tinted windows (left & right flush relief quads)
  const wY0 = y + 1.56, wY1 = y + height - 0.48;
  const sideZ0 = -hl + 0.55, sideZ1 = hl - 0.48;
  b.pushQuad(BUCKET.MATTE, xf(hw + 0.02, wY0, sideZ1), xf(hw + 0.02, wY0, sideZ0), xf(hw + 0.02, wY1, sideZ0), xf(hw + 0.02, wY1, sideZ1), TERM_PAL.glassDark);
  b.pushQuad(BUCKET.MATTE, xf(-hw - 0.02, wY0, sideZ0), xf(-hw - 0.02, wY0, sideZ1), xf(-hw - 0.02, wY1, sideZ1), xf(-hw - 0.02, wY1, sideZ0), TERM_PAL.glassDark);

  // Front windshield (+Z) + glowing LED destination banner + headlights
  b.pushQuad(BUCKET.MATTE, xf(-hw + 0.14, y + 1.22, hl + 0.02), xf(hw - 0.14, y + 1.22, hl + 0.02), xf(hw - 0.18, y + height - 0.36, hl - 0.06), xf(-hw + 0.18, y + height - 0.36, hl - 0.06), TERM_PAL.glassDark);
  b.pushQuad(BUCKET.GLOW, xf(-hw * 0.52, y + height - 0.62, hl + 0.03), xf(hw * 0.52, y + height - 0.62, hl + 0.03), xf(hw * 0.52, y + height - 0.38, hl + 0.01), xf(-hw * 0.52, y + height - 0.38, hl + 0.01), TERM_PAL.glowAmber);
  for (const sx of [-1, 1]) {
    const hx0 = sx > 0 ? hw - 0.56 : -hw + 0.18;
    const hx1 = sx > 0 ? hw - 0.18 : -hw + 0.56;
    b.pushQuad(BUCKET.GLOW, xf(hx0, y + 0.72, hl + 0.03), xf(hx1, y + 0.72, hl + 0.03), xf(hx1, y + 0.96, hl + 0.03), xf(hx0, y + 0.96, hl + 0.03), TERM_PAL.glowWarm);
  }
}

/**
 * Flush architectural curtain wall elevation with vertical mullions, spandrel bands,
 * reflective glass bays, and warm illuminated terminal interior panels.
 */
function addCurtainWall(b, {
  x0, x1, y0, y1, z,
  face = '+z',
  bays = 6,
  floors = 3,
  mullionHex = TERM_PAL.steelDark,
  spandrelHex = TERM_PAL.claddingSlate,
  glassHex = TERM_PAL.glassDark,
  glowHex = TERM_PAL.glowWarm,
  litMask = null,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const u0 = x0, u1 = x1;
  const spanU = u1 - u0;
  const spanY = y1 - y0;
  const bayW = spanU / bays;
  const floorH = spanY / floors;

  const pt = (u, vy, d) => isZ ? [u, vy, z + sign * d] : [z + sign * d, vy, u];
  const pushQ = (ua, va, ub, vb, d, hex, bucket) => {
    const p0 = pt(ua, va, d), p1 = pt(ub, va, d), p2 = pt(ub, vb, d), p3 = pt(ua, vb, d);
    if ((isZ && sign > 0) || (!isZ && sign < 0)) b.pushQuad(bucket, p0, p1, p2, p3, hex);
    else b.pushQuad(bucket, p1, p0, p3, p2, hex);
  };

  // Base dark glass backing across entire curtain wall
  pushQ(u0, y0, u1, y1, 0.05, glassHex, BUCKET.MATTE);

  // Per-floor illuminated interior glazing bands + spandrel strips
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    const glassBot = fy0 + (f === 0 ? 0.18 : 0.72);
    const glassTop = fy1 - 0.34;
    // Spandrel apron between floors
    if (f > 0) {
      pushQ(u0, fy0, u1, fy0 + 0.66, 0.09, spandrelHex, BUCKET.MATTE);
    }
    // Select glowing interior bays (ground floor concourse stays brightly lit)
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays) : (f === 0 || (i + f) % 2 === 0);
      if (lit) {
        const bu0 = u0 + i * bayW + 0.14;
        const bu1 = u0 + (i + 1) * bayW - 0.14;
        pushQ(bu0, glassBot, bu1, glassTop, 0.075, glowHex, BUCKET.GLOW);
      }
    }
  }

  // Crisp vertical aluminum mullions
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushQ(mu - 0.09, y0, mu + 0.09, y1, 0.11, mullionHex, BUCKET.MATTE);
  }
}

/**
 * Modern taxi drop-off shelter with steel canopy, glass windbreak screen, and illuminated sign strip.
 */
function addTaxiShelter(b, {
  x = 0, z = 0, y = 0, length = 7.4, depth = 2.3,
  accentHex = TERM_PAL.transitBlue,
} = {}) {
  const hl = length * 0.5;
  const hd = depth * 0.5;
  // Low granite curb pad + yellow tactile front line
  addBox(b, x - hl - 0.3, x + hl + 0.3, y, y + 0.16, z - hd - 0.25, z + hd + 0.25, TERM_PAL.curbLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [x - hl - 0.2, y + 0.17, z + hd + 0.22], [x + hl + 0.2, y + 0.17, z + hd + 0.22], [x + hl + 0.2, y + 0.17, z + hd - 0.04], [x - hl - 0.2, y + 0.17, z + hd - 0.04], TERM_PAL.tactileYellow);

  // Steel support columns along rear line
  const nCols = 3;
  for (let i = 0; i < nCols; i++) {
    const cx = x - hl + 0.55 + (i / (nCols - 1)) * (length - 1.1);
    addBox(b, cx - 0.09, cx + 0.09, y + 0.16, y + 2.85, z - hd + 0.12, z - hd + 0.30, TERM_PAL.steelDark, BUCKET.MATTE, { top: false });
  }
  // Rear dark-glass windbreak panel
  addBox(b, x - hl + 0.45, x + hl - 0.45, y + 0.38, y + 2.45, z - hd + 0.17, z - hd + 0.25, TERM_PAL.glassMid, BUCKET.MATTE);
  // Cantilevered shelter roof slab + transit accent fascia + warm illuminated taxi strip
  addBox(b, x - hl - 0.25, x + hl + 0.25, y + 2.82, y + 3.06, z - hd - 0.10, z + hd + 0.18, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, x - hl - 0.28, x + hl + 0.28, y + 2.84, y + 3.12, z + hd + 0.10, z + hd + 0.22, accentHex, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [x - hl * 0.65, y + 2.89, z + hd + 0.24], [x + hl * 0.65, y + 2.89, z + hd + 0.24], [x + hl * 0.65, y + 3.07, z + hd + 0.24], [x - hl * 0.65, y + 3.07, z + hd + 0.24], TERM_PAL.glowAmber);
  // Under-canopy light strip
  b.pushQuad(BUCKET.GLOW, [x - hl * 0.72, y + 2.80, z - 0.22], [x + hl * 0.72, y + 2.80, z - 0.22], [x + hl * 0.72, y + 2.80, z + 0.22], [x - hl * 0.72, y + 2.80, z + 0.22], TERM_PAL.glowWarm);
}

/**
 * Clean granite-and-cedar transit plaza bench.
 */
function addTerminalBench(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.92, -0.72, y, y + 0.42, -0.26, 0.26, TERM_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, 0.72, 0.92, y, y + 0.42, -0.26, 0.26, TERM_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -1.04, 1.04, y + 0.42, y + 0.50, -0.30, 0.30, PALETTE.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -1.02, 1.02, y + 0.62, y + 0.84, -0.30, -0.22, PALETTE.cedarDark, BUCKET.MATTE);
}

/**
 * Granite pedestrian bollard with recessed top warm light ring.
 */
function addPlazaBollard(b, { x = 0, z = 0, y = 0 } = {}) {
  addBox(b, x - 0.12, x + 0.12, y, y + 0.68, z - 0.12, z + 0.12, TERM_PAL.steelDark, BUCKET.MATTE, { top: false });
  addBox(b, x - 0.11, x + 0.11, y + 0.68, y + 0.80, z - 0.11, z + 0.11, TERM_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, x - 0.13, x + 0.13, y + 0.80, y + 0.88, z - 0.13, z + 0.13, TERM_PAL.graniteMid, BUCKET.MATTE);
}

/**
 * Illuminated departure-bay divider gate frame with glowing bay header signboard.
 */
function addBayGateFrame(b, { x = 0, z = 0, y = 0, ry = 0, accentHex = TERM_PAL.transitBlue, glowHex = TERM_PAL.glowCool } = {}) {
  const xf = makeLocalXf(x, z, ry);
  // Vertical steel gate stanchion + glazed windbreak panel
  addLocalBox(b, xf, -0.10, 0.10, y, y + 3.45, -0.10, 0.10, TERM_PAL.steelDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -0.05, 0.05, y + 0.35, y + 2.25, -1.45, -0.10, TERM_PAL.glassMid, BUCKET.MATTE);
  // Overhead illuminated bay number header box
  addLocalBox(b, xf, -0.68, 0.68, y + 2.85, y + 3.42, -0.18, 0.18, accentHex, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, xf(-0.56, y + 2.94, 0.20), xf(0.56, y + 2.94, 0.20), xf(0.56, y + 3.33, 0.20), xf(-0.56, y + 3.33, 0.20), glowHex);
  b.pushQuad(BUCKET.GLOW, xf(0.56, y + 2.94, -0.20), xf(-0.56, y + 2.94, -0.20), xf(-0.56, y + 3.33, -0.20), xf(0.56, y + 3.33, -0.20), glowHex);
}

// ============================================================================
// Archetype 1: shared-kr-terminal-hub.glb
// Contemporary Korean Regional Intercity/Express Bus Terminal Hub (광역 복합 고속버스터미널)
// Footprint: ~52 m x 32 m | Height: ~15.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildTerminalHub() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.14 },
    emissive: [0.82, 0.78, 0.56],
    seed: 20261,
  });

  // 1) Deep granite plinth skirt (~52 m x 32 m, minY = -6.0 m) + split transit plaza / bus apron deck.
  addTerrainPlinthSkirt(b, {
    x0: -25.85, x1: 25.85, z0: -15.85, z1: 15.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b4afa4', sideHex: '#6c6b66', copingHex: '#949088',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.28;
  // Front pedestrian plaza (+Z)
  addBox(b, -25.6, 25.6, 0.0, yDeck, -2.4, 15.6, TERM_PAL.plazaTile, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-7.2, yDeck + 0.02, 15.4], [7.2, yDeck + 0.02, 15.4], [7.2, yDeck + 0.02, 8.6], [-7.2, yDeck + 0.02, 8.6], TERM_PAL.plazaAxis);
  // Rear bus departure asphalt apron (-Z)
  addBox(b, -25.6, 25.6, 0.0, yDeck - 0.06, -15.6, -2.4, TERM_PAL.asphaltDark, BUCKET.MATTE);
  const yApron = yDeck - 0.05;

  // Raised concrete passenger boarding platform along rear of concourse (z = -4.2..-2.0)
  addBox(b, -21.8, 21.8, yApron, yDeck + 0.18, -4.2, -2.0, TERM_PAL.curbLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-21.6, yDeck + 0.19, -4.16], [21.6, yDeck + 0.19, -4.16], [21.6, yDeck + 0.19, -3.86], [-21.6, yDeck + 0.19, -3.86], TERM_PAL.tactileYellow);

  // Crisp white bus bay lane markings on the rear asphalt apron (7 bays across x = -21..+21)
  for (let i = 0; i <= 7; i++) {
    const lx = -21.0 + i * 6.0;
    b.pushQuad(BUCKET.MATTE, [lx - 0.10, yApron + 0.02, -4.35], [lx + 0.10, yApron + 0.02, -4.35], [lx + 0.10, yApron + 0.02, -15.0], [lx - 0.10, yApron + 0.02, -15.0], TERM_PAL.lineWhite);
  }

  // 2) Imposing 3-Story Curtain-Wall Glass Concourse Building (x: -21.0..+21.0, z: -2.0..+8.5, h = 12.2 m).
  const yFloor = yDeck + 0.14;
  const yMainTop = 12.2;
  // Core massing in dark structural granite & silver composite cladding
  addBox(b, -21.0, 21.0, yDeck, yFloor + 0.45, -2.0, 8.5, TERM_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -21.0, 21.0, yFloor + 0.45, yMainTop, -2.0, 8.5, TERM_PAL.claddingSilver, BUCKET.MATTE);

  // End-wall architectural stone-and-composite side fins framing the glass concourse
  for (const sx of [-1, 1]) {
    const fx0 = sx > 0 ? 18.6 : -21.25;
    const fx1 = sx > 0 ? 21.25 : -18.6;
    addBox(b, fx0, fx1, yDeck, yMainTop + 0.45, -2.2, 8.75, TERM_PAL.claddingSlate, BUCKET.MATTE);
    // Vertical architectural aluminum accent rib on side facade
    addCurtainWall(b, {
      x0: -1.4, x1: 7.4, y0: yFloor + 0.6, y1: yMainTop - 0.9, z: sx * 21.25,
      face: sx > 0 ? '+x' : '-x',
      bays: 4, floors: 3,
      litMask: (f, i) => f === 0 || i === 1 || i === 2,
    });
  }

  // Front (+Z) 3-story curtain-wall glass concourse flanking the central atrium
  addCurtainWall(b, {
    x0: -18.4, x1: -7.5, y0: yFloor + 0.35, y1: yMainTop - 1.15, z: 8.5,
    face: '+z', bays: 4, floors: 3,
    litMask: (f, i) => f === 0 || (f === 1 && i !== 0) || (f === 2 && i >= 2),
  });
  addCurtainWall(b, {
    x0: 7.5, x1: 18.4, y0: yFloor + 0.35, y1: yMainTop - 1.15, z: 8.5,
    face: '+z', bays: 4, floors: 3,
    litMask: (f, i) => f === 0 || (f === 1 && i !== 3) || (f === 2 && i <= 1),
  });

  // Rear (-Z) concourse departure glass elevation facing the boarding platform
  addCurtainWall(b, {
    x0: -18.4, x1: 18.4, y0: yFloor + 0.35, y1: yMainTop - 1.25, z: -2.0,
    face: '-z', bays: 9, floors: 3,
    litMask: (f, i) => f === 0 || (f === 1 && i % 2 === 0),
  });

  // 3) Grand Central Double-Height Entrance Atrium Projection (x: -7.5..+7.5, z: +8.5..+10.5) + Illuminated Fascia Band.
  addBox(b, -7.5, 7.5, yDeck, yMainTop + 0.65, 8.5, 10.45, TERM_PAL.transitNavy, BUCKET.MATTE);
  addCurtainWall(b, {
    x0: -6.9, x1: 6.9, y0: yFloor + 0.10, y1: yMainTop - 1.45, z: 10.45,
    face: '+z', bays: 5, floors: 3,
    litMask: () => true,
  });
  // Automatic sliding entrance door canopy frame
  addBox(b, -8.8, 8.8, 4.35, 4.82, 10.45, 13.1, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -8.85, 8.85, 4.35, 4.86, 12.95, 13.18, TERM_PAL.transitBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-6.4, 4.32, 10.8], [6.4, 4.32, 10.8], [6.4, 4.32, 12.5], [-6.4, 4.32, 12.5], TERM_PAL.glowWarm);
  for (const px of [-7.8, -3.4, 3.4, 7.8]) {
    addPolyFrustum(b, { cx: px, cz: 12.55, y0: yDeck, y1: 4.36, r0: 0.22, r1: 0.18, sides: 6, hex: TERM_PAL.steelDark });
  }

  // Bold illuminated terminal fascia band running along top cornice of entire front elevation
  addBox(b, -21.4, 21.4, yMainTop - 1.15, yMainTop + 0.45, 8.52, 8.85, TERM_PAL.transitNavy, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-18.2, yMainTop - 0.68, 8.88], [-7.8, yMainTop - 0.68, 8.88], [-7.8, yMainTop - 0.26, 8.88], [-18.2, yMainTop - 0.26, 8.88], TERM_PAL.glowCool);
  b.pushQuad(BUCKET.GLOW, [7.8, yMainTop - 0.68, 8.88], [18.2, yMainTop - 0.68, 8.88], [18.2, yMainTop - 0.26, 8.88], [7.8, yMainTop - 0.26, 8.88], TERM_PAL.glowCool);
  // Central atrium glowing terminal header signboard (geometric bars, no real brands)
  addBox(b, -7.7, 7.7, yMainTop - 1.30, yMainTop + 0.72, 10.45, 10.82, TERM_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-6.8, yMainTop - 0.85, 10.85], [6.8, yMainTop - 0.85, 10.85], [6.8, yMainTop + 0.25, 10.85], [-6.8, yMainTop + 0.25, 10.85], TERM_PAL.glowCool);
  // Subtle geometric horizontal accent bar across header
  b.pushQuad(BUCKET.MATTE, [-6.8, yMainTop - 0.45, 10.87], [6.8, yMainTop - 0.45, 10.87], [6.8, yMainTop - 0.34, 10.87], [-6.8, yMainTop - 0.34, 10.87], TERM_PAL.transitNavy);

  // 4) Soaring Sculpted Winged Roof Canopy & Mechanical Penthouse (rising cleanly to y = 15.50 m).
  addBox(b, -15.5, 15.5, yMainTop, 13.75, -0.5, 6.2, TERM_PAL.claddingMid, BUCKET.MATTE);
  // Cantilevered dynamic winged terminal roof sweeping upwards toward the front plaza (+Z)
  addTaperedBox(b, -22.2, 22.2, -2.6, 10.6, -23.0, 23.0, -1.8, 11.6, 13.75, 14.55, TERM_PAL.canopyWhite, true, BUCKET.MATTE);
  // Central raised skylight crown spine reaching exact height y = 15.50 m
  addTaperedBox(b, -11.5, 11.5, 0.2, 8.6, -9.8, 9.8, 1.2, 7.8, 14.55, 15.50, TERM_PAL.claddingSlate, true, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.2, 14.78, 8.45], [9.2, 14.78, 8.45], [8.6, 15.32, 7.95], [-8.6, 15.32, 7.95], TERM_PAL.glowWarm);

  // 5) Wide Cantilevered Rear Bus Boarding Canopy (-Z, z = -10.6..-2.0) + V-Columns + Bay Dividers + 4 Express Coaches.
  const yCanopy = 5.45;
  addBox(b, -21.8, 21.8, yCanopy, yCanopy + 0.48, -10.4, -2.0, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -21.9, 21.9, yCanopy - 0.04, yCanopy + 0.54, -10.65, -10.35, TERM_PAL.transitBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-20.8, yCanopy + 0.14, -10.68], [20.8, yCanopy + 0.14, -10.68], [20.8, yCanopy + 0.36, -10.68], [-20.8, yCanopy + 0.36, -10.68], TERM_PAL.glowCool);

  // Structural V-struts supporting the wide cantilevered boarding roof along the platform edge
  for (const cx of [-18.0, -12.0, -6.0, 0.0, 6.0, 12.0, 18.0]) {
    addStrut(b, [cx, yDeck + 0.18, -3.55], [cx - 0.75, yCanopy, -6.4], 0.14, TERM_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [cx, yDeck + 0.18, -3.55], [cx + 0.75, yCanopy, -6.4], 0.14, TERM_PAL.steelDark, BUCKET.MATTE);
  }
  // Numbered bay divider gates & illuminated overhead bay signboards (6 dividers creating 7 bays)
  for (const bx of [-15.0, -9.0, -3.0, 3.0, 9.0, 15.0]) {
    addBayGateFrame(b, { x: bx, z: -3.75, y: yDeck + 0.18, ry: 0, accentHex: TERM_PAL.transitNavy, glowHex: TERM_PAL.glowCool });
  }

  // 4 parked generic Korean express buses docked nose-in at the boarding bays
  const hubCoaches = [
    { x: -18.0, z: -9.9, ry: 0, bodyHex: TERM_PAL.coachCream, bandHex: TERM_PAL.coachBlue },
    { x: -6.0, z: -9.8, ry: 0, bodyHex: TERM_PAL.coachSilver, bandHex: TERM_PAL.coachBurgundy },
    { x: 6.0, z: -9.9, ry: 0, bodyHex: TERM_PAL.coachPearl, bandHex: TERM_PAL.coachTeal },
    { x: 18.0, z: -9.8, ry: 0, bodyHex: TERM_PAL.coachChampagne, bandHex: TERM_PAL.coachNavy },
  ];
  for (const c of hubCoaches) {
    addCoach(b, { ...c, y: yApron, length: 10.6, width: 2.52, height: 3.35 });
  }

  // 6) Front Forecourt: Taxi Drop-Off Shelter, Benches, Bollards, Wayfinding Totem & 4 Avenue Trees.
  addTaxiShelter(b, { x: -14.2, z: 13.4, y: yDeck, length: 8.6, depth: 2.4, accentHex: TERM_PAL.transitBlue });
  // Wayfinding departure totem on right side of front promenade
  addBox(b, 9.8, 11.4, yDeck, yDeck + 2.85, 12.6, 13.05, TERM_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [9.95, yDeck + 0.95, 13.08], [11.25, yDeck + 0.95, 13.08], [11.25, yDeck + 2.65, 13.08], [9.95, yDeck + 2.65, 13.08], TERM_PAL.glowCool);

  for (const bx of [-6.4, -3.2, 3.2, 6.4, 13.0, 16.4]) {
    addPlazaBollard(b, { x: bx, z: 14.8, y: yDeck });
  }
  addTerminalBench(b, { x: -11.4, z: 10.6, y: yDeck, ry: 0 });
  addTerminalBench(b, { x: 12.6, z: 10.6, y: yDeck, ry: 0 });
  addTerminalBench(b, { x: 16.2, z: 10.6, y: yDeck, ry: 0 });

  for (const [tx, tz, sc, sd, aut] of [
    [-22.6, 12.8, 0.88, 101, false],
    [22.6, 12.8, 0.88, 131, false],
    [-22.8, 5.2, 0.82, 167, true],
    [22.8, 5.2, 0.82, 193, true],
  ]) {
    addAvenueTree(b, { x: tx, z: tz, y: yDeck, scale: sc, seed: sd, autumn: aut });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-terminal-city.glb
// Clean 2-Story Municipal Korean Intercity Bus Terminal (도시 종합버스터미널)
// Footprint: ~42 m x 26 m | Height: ~11.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildTerminalCity() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.10 },
    emissive: [0.85, 0.76, 0.48],
    seed: 20262,
  });

  // 1) Deep concrete base skirt (~42 m x 26 m, minY = -6.0 m) + pedestrian forecourt & rear bus apron.
  addTerrainPlinthSkirt(b, {
    x0: -20.85, x1: 20.85, z0: -12.85, z1: 12.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b8b5ad', sideHex: '#73736e', copingHex: '#96948d',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.26;
  addBox(b, -20.6, 20.6, 0.0, yDeck, -2.1, 12.6, TERM_PAL.plazaTile, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-6.0, yDeck + 0.02, 12.4], [6.0, yDeck + 0.02, 12.4], [6.0, yDeck + 0.02, 6.4], [-6.0, yDeck + 0.02, 6.4], TERM_PAL.plazaAxis);
  addBox(b, -20.6, 20.6, 0.0, yDeck - 0.06, -12.6, -2.1, TERM_PAL.asphaltDark, BUCKET.MATTE);
  const yApron = yDeck - 0.05;

  // 2) Clean 2-Story Municipal Intercity Terminal Building (x: -16.5..+16.5, z: -2.0..+6.4, h = 9.0 m).
  const yFloor = yDeck + 0.14;
  const yRoof = 8.95;
  addBox(b, -16.5, 16.5, yDeck, yFloor + 0.42, -2.0, 6.4, TERM_PAL.concreteDark, BUCKET.MATTE);
  addBox(b, -16.5, 16.5, yFloor + 0.42, yRoof, -2.0, 6.4, TERM_PAL.concreteLight, BUCKET.MATTE);

  // Rhythmic precast concrete vertical pilaster ribs along upper 2nd story
  for (let px = -15.6; px <= 15.61; px += 3.9) {
    if (Math.abs(px) < 6.8) continue;
    addBox(b, px - 0.24, px + 0.24, yFloor + 0.42, yRoof + 0.25, 6.38, 6.72, TERM_PAL.concreteMid, BUCKET.MATTE);
  }
  // Bold dark-teal municipal transit fascia crown band around roofline
  addBox(b, -16.75, 16.75, yRoof - 0.85, yRoof + 0.35, -2.2, 6.68, TERM_PAL.transitTeal, BUCKET.MATTE);

  // Central 2-story glass ticket lobby (x: -7.4..+7.4) with warm night glow
  addCurtainWall(b, {
    x0: -7.4, x1: 7.4, y0: yFloor + 0.08, y1: yRoof - 0.92, z: 6.4,
    face: '+z', bays: 6, floors: 2,
    litMask: () => true,
  });
  // Flanking 2-story glazed waiting-hall ribbons
  addCurtainWall(b, {
    x0: -15.4, x1: -8.2, y0: yFloor + 0.65, y1: yRoof - 1.15, z: 6.4,
    face: '+z', bays: 3, floors: 2,
    litMask: (f, i) => f === 0 || i === 1,
  });
  addCurtainWall(b, {
    x0: 8.2, x1: 15.4, y0: yFloor + 0.65, y1: yRoof - 1.15, z: 6.4,
    face: '+z', bays: 3, floors: 2,
    litMask: (f, i) => f === 0 || i === 1,
  });
  // Rear (-Z) departure hall glass & side windows
  addCurtainWall(b, {
    x0: -14.8, x1: 14.8, y0: yFloor + 0.45, y1: yRoof - 1.15, z: -2.0,
    face: '-z', bays: 8, floors: 2,
    litMask: (f, i) => f === 0 || i % 2 === 1,
  });
  for (const sx of [-1, 1]) {
    addCurtainWall(b, {
      x0: -1.1, x1: 5.5, y0: yFloor + 0.75, y1: yRoof - 1.25, z: sx * 16.5,
      face: sx > 0 ? '+x' : '-x', bays: 3, floors: 2,
      litMask: (f) => f === 0,
    });
  }

  // 3) Bold Horizontal Projecting Entry Canopy (x: -11.4..+11.4, z: +6.4..+9.4) + Illuminated Fascia Signboard.
  addBox(b, -11.4, 11.4, 4.35, 5.12, 6.4, 9.4, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -11.5, 11.5, 4.38, 5.22, 9.25, 9.52, TERM_PAL.transitTeal, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-8.6, 4.54, 9.55], [8.6, 4.54, 9.55], [8.6, 5.04, 9.55], [-8.6, 5.04, 9.55], TERM_PAL.glowCool);
  b.pushQuad(BUCKET.GLOW, [-9.2, 4.32, 6.8], [9.2, 4.32, 6.8], [9.2, 4.32, 8.9], [-9.2, 4.32, 8.9], TERM_PAL.glowWarm);
  for (const cx of [-10.2, -5.2, 5.2, 10.2]) {
    addPolyFrustum(b, { cx, cz: 8.85, y0: yDeck, y1: 4.36, r0: 0.20, r1: 0.18, sides: 6, hex: TERM_PAL.steelDark });
  }

  // Central Raised Clerestory Light-Monitor & Rooftop Mechanical Screen (reaching y = 11.50 m).
  addBox(b, -9.2, 9.2, yRoof + 0.35, 10.95, 0.0, 5.2, TERM_PAL.claddingSlate, BUCKET.MATTE);
  addBox(b, -9.6, 9.6, 10.95, 11.50, -0.35, 5.55, TERM_PAL.canopyWhite, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-8.2, 9.65, 5.24], [8.2, 9.65, 5.24], [8.2, 10.72, 5.24], [-8.2, 10.72, 5.24], TERM_PAL.glowWarm);

  // 4) Angled Sawtooth Bus Departure Bays on Rear Apron (-Z, z = -12.0..-2.0) + Sloped Canopy + 3 Coaches.
  const bayAngle = 0.32; // ~18.3 deg sawtooth angle
  const bayXs = [-12.2, -6.1, 0.0, 6.1, 12.2];
  // Continuous rear platform deck + angled sawtooth curb wedges
  addBox(b, -17.2, 17.2, yApron, yDeck + 0.16, -3.55, -2.0, TERM_PAL.curbLight, BUCKET.MATTE);
  for (let i = 0; i < bayXs.length; i++) {
    const bx = bayXs[i];
    const xfSaw = makeLocalXf(bx, -3.95, bayAngle);
    addLocalBox(b, xfSaw, -2.2, 2.2, yApron, yDeck + 0.16, -0.75, 0.75, TERM_PAL.curbLight, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, xfSaw(-2.1, yDeck + 0.17, -0.72), xfSaw(2.1, yDeck + 0.17, -0.72), xfSaw(2.1, yDeck + 0.17, -0.45), xfSaw(-2.1, yDeck + 0.17, -0.45), TERM_PAL.tactileYellow);
    // Angled bay divider post with glowing gate header
    addBayGateFrame(b, { x: bx - 2.35, z: -3.75, y: yDeck + 0.16, ry: bayAngle, accentHex: TERM_PAL.transitTeal, glowHex: TERM_PAL.glowCool });
    // Angled white bay stripe painted on the rear asphalt apron
    const xfLine = makeLocalXf(bx + 2.45, -7.8, bayAngle);
    b.pushQuad(BUCKET.MATTE, xfLine(-0.09, yApron + 0.02, -3.9), xfLine(0.09, yApron + 0.02, -3.9), xfLine(0.09, yApron + 0.02, 3.6), xfLine(-0.09, yApron + 0.02, 3.6), TERM_PAL.lineWhite);
  }
  // Sloped cantilevered boarding canopy covering the sawtooth departure edge
  addTaperedBox(b, -17.4, 17.4, -7.8, -2.0, -17.4, 17.4, -7.8, -2.0, 4.95, 5.42, TERM_PAL.canopyWhite, true, BUCKET.MATTE);
  addBox(b, -17.5, 17.5, 4.92, 5.46, -8.02, -7.76, TERM_PAL.transitTeal, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-16.2, 5.06, -8.05], [16.2, 5.06, -8.05], [16.2, 5.30, -8.05], [-16.2, 5.30, -8.05], TERM_PAL.glowCool);
  for (const px of [-15.2, -7.6, 0.0, 7.6, 15.2]) {
    addPolyFrustum(b, { cx: px, cz: -3.35, y0: yDeck + 0.16, y1: 4.96, r0: 0.17, r1: 0.15, sides: 6, hex: TERM_PAL.steelDark });
  }

  // 3 generic intercity coaches parked along the angled sawtooth bays
  for (const c of [
    { x: -13.1, z: -8.35, ry: bayAngle, bodyHex: TERM_PAL.coachCream, bandHex: TERM_PAL.coachTeal },
    { x: -0.9, z: -8.35, ry: bayAngle, bodyHex: TERM_PAL.coachSilver, bandHex: TERM_PAL.coachBlue },
    { x: 11.3, z: -8.35, ry: bayAngle, bodyHex: TERM_PAL.coachPearl, bandHex: TERM_PAL.coachBurgundy },
  ]) {
    addCoach(b, { ...c, y: yApron, length: 9.2, width: 2.48, height: 3.25 });
  }

  // 5) Front Pedestrian Plaza: Taxi Stand Shelter, Bollards, Benches & 4 Avenue Trees.
  addTaxiShelter(b, { x: 11.8, z: 10.6, y: yDeck, length: 7.0, depth: 2.2, accentHex: TERM_PAL.transitTeal });
  for (const bx of [-13.5, -9.8, -5.8, -2.8, 2.8, 5.8]) {
    addPlazaBollard(b, { x: bx, z: 11.9, y: yDeck });
  }
  addTerminalBench(b, { x: -11.4, z: 9.6, y: yDeck, ry: 0 });
  addTerminalBench(b, { x: -14.8, z: 9.6, y: yDeck, ry: 0 });

  for (const [tx, tz, sc, sd, aut] of [
    [-18.2, 9.8, 0.80, 211, false],
    [18.2, 9.8, 0.80, 229, false],
    [-18.4, 2.4, 0.76, 251, true],
    [18.4, 2.4, 0.76, 277, true],
  ]) {
    addAvenueTree(b, { x: tx, z: tz, y: yDeck, scale: sc, seed: sd, autumn: aut });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-terminal-town.glb
// Recognizable Korean Regional Town Intercity Bus Terminal (지방 시외버스터미널)
// Footprint: ~32 m x 22 m | Height: ~8.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildTerminalTown() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.88, 0.74, 0.44],
    seed: 20263,
  });

  // 1) Deep concrete base skirt (~32 m x 22 m, minY = -6.0 m) + warm concrete plaza & compact bus apron.
  addTerrainPlinthSkirt(b, {
    x0: -15.85, x1: 15.85, z0: -10.85, z1: 10.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#bcb8ae', sideHex: '#767570', copingHex: '#99968e',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.24;
  addBox(b, -15.6, 15.6, 0.0, yDeck, -1.6, 10.6, TERM_PAL.plazaTile, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-4.5, yDeck + 0.02, 10.4], [4.5, yDeck + 0.02, 10.4], [4.5, yDeck + 0.02, 4.8], [-4.5, yDeck + 0.02, 4.8], TERM_PAL.plazaAxis);
  addBox(b, -15.6, 15.6, 0.0, yDeck - 0.06, -10.6, -1.6, TERM_PAL.asphaltMid, BUCKET.MATTE);
  const yApron = yDeck - 0.05;

  // 2) Warm Cream / Brick & Blue-Accent Korean Town Bus Terminal Building (x: -11.8..+11.8, z: -1.5..+4.8).
  const yFloor = yDeck + 0.14;
  const yWallMid = 2.45;
  const yRoof = 6.35;
  // Lower warm brick wainscoting + upper cream plaster story
  addBox(b, -11.8, 11.8, yDeck, yWallMid, -1.5, 4.8, TERM_PAL.brickWarm, BUCKET.MATTE);
  addBox(b, -11.95, 11.95, yWallMid - 0.12, yWallMid + 0.14, -1.62, 4.92, TERM_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -11.8, 11.8, yWallMid + 0.14, yRoof, -1.5, 4.8, TERM_PAL.claddingCream, BUCKET.MATTE);

  // Corner terracotta-brick pilasters for regional Korean civic warmth
  for (const sx of [-1, 1]) {
    for (const sz of [-1.5, 4.8]) {
      addBox(b, sx * 11.8 - 0.55, sx * 11.8 + 0.55, yDeck, yRoof + 0.15, sz - 0.35, sz + 0.35, TERM_PAL.brickDeep, BUCKET.MATTE);
    }
  }
  // Signature Korean intercity blue-accent fascia parapet wrapping the roofline
  addBox(b, -12.1, 12.1, yRoof - 0.55, yRoof + 0.45, -1.72, 5.02, TERM_PAL.transitBlue, BUCKET.MATTE);
  addBox(b, -12.22, 12.22, yRoof + 0.45, yRoof + 0.65, -1.80, 5.10, TERM_PAL.canopyWhite, BUCKET.MATTE);

  // Raised central parapet signboard crown & clock/rooftop housing reaching exact height y = 8.50 m
  addBox(b, -6.2, 6.2, yRoof + 0.45, 8.22, 1.2, 5.02, TERM_PAL.transitNavy, BUCKET.MATTE);
  addBox(b, -6.5, 6.5, 8.22, 8.50, 0.95, 5.22, TERM_PAL.canopyWhite, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-5.3, 7.05, 5.06], [5.3, 7.05, 5.06], [5.3, 7.95, 5.06], [-5.3, 7.95, 5.06], TERM_PAL.glowCool);

  // Glowing ticketing-hall entrance glazing & warm waiting-room windows
  addCurtainWall(b, {
    x0: -4.8, x1: 4.8, y0: yFloor + 0.06, y1: yRoof - 0.72, z: 4.8,
    face: '+z', bays: 4, floors: 2,
    spandrelHex: TERM_PAL.transitBlue,
    litMask: () => true,
  });
  for (const sx of [-1, 1]) {
    const xA = sx > 0 ? 5.6 : -10.8;
    const xB = sx > 0 ? 10.8 : -5.6;
    addCurtainWall(b, {
      x0: xA, x1: xB, y0: yFloor + 0.85, y1: yRoof - 0.95, z: 4.8,
      face: '+z', bays: 2, floors: 2,
      spandrelHex: TERM_PAL.claddingCream,
      litMask: (f) => f === 0,
    });
    // Flank side windows
    addCurtainWall(b, {
      x0: -0.6, x1: 3.9, y0: yFloor + 0.85, y1: yRoof - 0.95, z: sx * 11.8,
      face: sx > 0 ? '+x' : '-x', bays: 2, floors: 2,
      spandrelHex: TERM_PAL.claddingCream,
      litMask: (f) => f === 0,
    });
  }
  // Rear (-Z) departure hall glass doors facing the 4 boarding bays
  addCurtainWall(b, {
    x0: -10.2, x1: 10.2, y0: yFloor + 0.25, y1: yRoof - 0.85, z: -1.5,
    face: '-z', bays: 6, floors: 2,
    spandrelHex: TERM_PAL.transitBlue,
    litMask: (f, i) => f === 0 || i === 2 || i === 3,
  });

  // 3) Overhanging Ticketing-Hall Entrance Canopy (x: -8.2..+8.2, z: +4.8..+7.3).
  addBox(b, -8.2, 8.2, 3.65, 4.18, 4.8, 7.35, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -8.28, 8.28, 3.68, 4.24, 7.22, 7.45, TERM_PAL.transitBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-6.8, 3.78, 7.48], [6.8, 3.78, 7.48], [6.8, 4.12, 7.48], [-6.8, 4.12, 7.48], TERM_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-6.6, 3.63, 5.2], [6.6, 3.63, 5.2], [6.6, 3.63, 6.9], [-6.6, 3.63, 6.9], TERM_PAL.glowWarm);
  for (const cx of [-7.4, -3.4, 3.4, 7.4]) {
    addPolyFrustum(b, { cx, cz: 6.9, y0: yDeck, y1: 3.66, r0: 0.16, r1: 0.14, sides: 6, hex: TERM_PAL.steelDark });
  }

  // 4) Compact 4-Bay Rear Boarding Awning (z: -6.8..-1.5, x: -11.5..+11.5) + Departure Signboard Glow + 2 Buses.
  addBox(b, -11.6, 11.6, yApron, yDeck + 0.14, -3.15, -1.5, TERM_PAL.curbLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-11.4, yDeck + 0.15, -3.12], [11.4, yDeck + 0.15, -3.12], [11.4, yDeck + 0.15, -2.84], [-11.4, yDeck + 0.15, -2.84], TERM_PAL.tactileYellow);
  for (let i = 0; i <= 4; i++) {
    const lx = -11.0 + i * 5.5;
    b.pushQuad(BUCKET.MATTE, [lx - 0.08, yApron + 0.02, -3.3], [lx + 0.08, yApron + 0.02, -3.3], [lx + 0.08, yApron + 0.02, -10.3], [lx - 0.08, yApron + 0.02, -10.3], TERM_PAL.lineWhite);
  }
  addBox(b, -11.8, 11.8, 4.35, 4.74, -6.5, -1.5, TERM_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -11.9, 11.9, 4.32, 4.78, -6.72, -6.48, TERM_PAL.transitBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-10.8, 4.44, -6.75], [10.8, 4.44, -6.75], [10.8, 4.66, -6.75], [-10.8, 4.66, -6.75], TERM_PAL.glowCool);
  for (const px of [-10.8, -5.4, 0.0, 5.4, 10.8]) {
    addPolyFrustum(b, { cx: px, cz: -2.85, y0: yDeck + 0.14, y1: 4.36, r0: 0.14, r1: 0.12, sides: 6, hex: TERM_PAL.steelDark });
  }
  for (const bx of [-5.5, 0.0, 5.5]) {
    addBayGateFrame(b, { x: bx, z: -2.95, y: yDeck + 0.14, ry: 0, accentHex: TERM_PAL.transitBlue, glowHex: TERM_PAL.glowAmber });
  }

  // 2 generic regional intercity buses parked at the compact boarding apron
  for (const c of [
    { x: -8.25, z: -6.95, ry: 0, bodyHex: TERM_PAL.coachCream, bandHex: TERM_PAL.coachBlue },
    { x: 2.75, z: -6.95, ry: 0, bodyHex: TERM_PAL.coachPearl, bandHex: TERM_PAL.coachTeal },
  ]) {
    addCoach(b, { ...c, y: yApron, length: 7.4, width: 2.42, height: 3.15 });
  }

  // 5) Front Plaza: Taxi Waiting Bay Shelter, Benches, Bollards & 4 Planter Trees.
  addTaxiShelter(b, { x: -10.7, z: 8.7, y: yDeck, length: 5.0, depth: 2.0, accentHex: TERM_PAL.transitBlue });
  // Taxi waiting bay paint outline along curb in front of shelter
  b.pushQuad(BUCKET.MATTE, [-13.2, yDeck + 0.02, 10.15], [-8.2, yDeck + 0.02, 10.15], [-8.2, yDeck + 0.02, 10.02], [-13.2, yDeck + 0.02, 10.02], TERM_PAL.tactileYellow);

  for (const bx of [-5.4, -2.6, 2.6, 5.4, 8.6]) {
    addPlazaBollard(b, { x: bx, z: 10.0, y: yDeck });
  }
  addTerminalBench(b, { x: 8.6, z: 8.0, y: yDeck, ry: 0 });
  addTerminalBench(b, { x: 11.4, z: 8.0, y: yDeck, ry: 0 });

  for (const [tx, tz, sc, sd, aut] of [
    [-13.8, 5.8, 0.72, 311, false],
    [13.8, 8.4, 0.72, 337, false],
    [-13.8, 0.6, 0.70, 353, true],
    [13.8, 1.8, 0.70, 379, true],
  ]) {
    addAvenueTree(b, { x: tx, z: tz, y: yDeck, scale: sc, seed: sd, autumn: aut });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Generators
// ============================================================================

const ARCHETYPES = {
  hub: {
    id: 'shared-kr-terminal-hub',
    prefix: 'shared_kr_terminal_hub',
    name: 'Korean Regional Express Bus Terminal Hub (한국 광역 복합 고속버스터미널)',
    origin: [129.0953, 35.2849],
    notes: 'Original reusable procedural GLB of a contemporary Korean regional intercity and express bus terminal hub, generated by scripts/gen-reusable-kr-terminals.mjs and reused across major metropolitan bus terminals in scripts/regional-landmarks/reusable/terminals.json. Features a 6.0 m deep granite plinth skirt, 3-story curtain-wall glass concourse with warm illuminated departure hall interior, soaring winged roof canopy, wide cantilevered rear bus boarding canopy with numbered bay dividers and parked generic express coach silhouettes, illuminated terminal fascia band, front taxi drop-off shelter, benches, bollards, and avenue trees (est, approxFacade, approxDims).',
    build: buildTerminalHub,
    makeBaseColl: baseH => [
      // Main 3-story concourse hall (front plaza and rear boarding apron remain walkable)
      [-21.25, 21.25, -2.2, 8.75, +baseH.toFixed(2)],
      // Central projecting front entrance atrium
      [-7.7, 7.7, 8.75, 10.8, +(baseH * 0.84).toFixed(2)],
      // Front-left taxi drop-off shelter rear screen
      [-18.5, -9.9, 12.1, 12.6, 3.2],
    ],
  },
  city: {
    id: 'shared-kr-terminal-city',
    prefix: 'shared_kr_terminal_city',
    name: 'Korean Municipal Intercity Bus Terminal (한국 도시 종합버스터미널)',
    origin: [128.5567, 35.8390],
    notes: 'Original reusable procedural GLB of a clean 2-story municipal Korean intercity bus terminal, generated by scripts/gen-reusable-kr-terminals.mjs and reused across regional city bus terminals in scripts/regional-landmarks/reusable/terminals.json. Features a 6.0 m deep concrete base skirt, bold horizontal projecting entry canopy, glass ticket lobby with warm evening glow, rooftop clerestory monitor, angled sawtooth bus departure bays with canopy and parked generic intercity coaches on the rear apron, front pedestrian plaza with taxi stand shelter, bollards, benches, and avenue trees (est, approxFacade, approxDims).',
    build: buildTerminalCity,
    makeBaseColl: baseH => [
      // Main 2-story municipal terminal building
      [-16.75, 16.75, -2.2, 6.68, +baseH.toFixed(2)],
      // Front-right taxi stand shelter rear screen
      [8.2, 15.4, 9.4, 9.9, 3.2],
    ],
  },
  town: {
    id: 'shared-kr-terminal-town',
    prefix: 'shared_kr_terminal_town',
    name: 'Korean Regional Town Intercity Bus Terminal (한국 지방 시외버스터미널)',
    origin: [127.4926, 34.9465],
    notes: 'Original reusable procedural GLB of a recognizable Korean regional town intercity bus terminal, generated by scripts/gen-reusable-kr-terminals.mjs and reused across regional town bus terminals in scripts/regional-landmarks/reusable/terminals.json. Features a 6.0 m deep concrete base skirt, warm cream plaster and brick wainscoting facade with transit blue-accent fascia, overhanging ticketing-hall canopy, compact 4-bay rear boarding awning with glowing departure signboards and generic regional buses, taxi waiting bay shelter, benches, bollards, and planter trees (est, approxFacade, approxDims).',
    build: buildTerminalTown,
    makeBaseColl: baseH => [
      // Main regional town terminal building
      [-12.1, 12.1, -1.75, 5.05, +baseH.toFixed(2)],
      // Front-left taxi waiting bay shelter rear screen
      [-13.3, -8.1, 7.6, 8.05, 3.1],
    ],
  },
};

// ============================================================================
// 18 Major Regional Korean Intercity & Express Bus Terminals
// (Explicitly excluding Gwangju U-Square and Dongdaegu Complex Transfer Center,
//  which are already modeled by public/props/terminal-bays.js.)
// ============================================================================

const TERMINAL_SITES = [
  {
    id: 'terminal-busan-nopo',
    variant: 'hub',
    name: '부산 종합버스터미널 노포',
    enName: 'Busan Central Bus Terminal Nopo',
    gu: '부산 금정구',
    enGu: 'Geumjeong-gu, Busan',
    lat: 35.2849,
    lon: 129.0953,
    ry: 0.35,
    scale: 1.04,
  },
  {
    id: 'terminal-busan-sasang',
    variant: 'hub',
    name: '부산 서부 시외버스터미널',
    enName: 'Busan Seobu Intercity Bus Terminal',
    gu: '부산 사상구',
    enGu: 'Sasang-gu, Busan',
    lat: 35.1626,
    lon: 128.9793,
    ry: -0.48,
    scale: 1.00,
  },
  {
    id: 'terminal-daegu-seobu',
    variant: 'city',
    name: '대구 서부정류장 터미널',
    enName: 'Daegu Seobu Bus Terminal',
    gu: '대구 남구',
    enGu: 'Nam-gu, Daegu',
    lat: 35.8390,
    lon: 128.5567,
    ry: 1.12,
    scale: 1.02,
  },
  {
    id: 'terminal-incheon',
    variant: 'hub',
    name: '인천 종합버스터미널',
    enName: 'Incheon Bus Terminal',
    gu: '인천 미추홀구',
    enGu: 'Michuhol-gu, Incheon',
    lat: 37.4422,
    lon: 126.7016,
    ry: 0.08,
    scale: 1.04,
  },
  {
    id: 'terminal-daejeon',
    variant: 'hub',
    name: '대전 복합터미널',
    enName: 'Daejeon Complex Bus Terminal',
    gu: '대전 동구',
    enGu: 'Dong-gu, Daejeon',
    lat: 36.3511,
    lon: 127.4375,
    ry: -1.32,
    scale: 1.05,
  },
  {
    id: 'terminal-ulsan',
    variant: 'city',
    name: '울산 고속버스터미널',
    enName: 'Ulsan Express Bus Terminal',
    gu: '울산 남구',
    enGu: 'Nam-gu, Ulsan',
    lat: 35.5372,
    lon: 129.3389,
    ry: 1.57,
    scale: 1.00,
  },
  {
    id: 'terminal-suwon',
    variant: 'hub',
    name: '수원 종합버스터미널',
    enName: 'Suwon Bus Terminal',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2506,
    lon: 127.0195,
    ry: 2.15,
    scale: 1.02,
  },
  {
    id: 'terminal-chuncheon',
    variant: 'city',
    name: '춘천 시외버스터미널',
    enName: 'Chuncheon Intercity Bus Terminal',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8639,
    lon: 127.7176,
    ry: -0.76,
    scale: 0.98,
  },
  {
    id: 'terminal-gangneung',
    variant: 'city',
    name: '강릉 고속버스터미널',
    enName: 'Gangneung Express Bus Terminal',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7544,
    lon: 128.8794,
    ry: 0.94,
    scale: 0.98,
  },
  {
    id: 'terminal-wonju',
    variant: 'city',
    name: '원주 고속버스터미널',
    enName: 'Wonju Express Bus Terminal',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.3455,
    lon: 127.9301,
    ry: -2.05,
    scale: 0.96,
  },
  {
    id: 'terminal-cheongju',
    variant: 'hub',
    name: '청주 고속버스터미널',
    enName: 'Cheongju Express Bus Terminal',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6258,
    lon: 127.4326,
    ry: 0.42,
    scale: 1.00,
  },
  {
    id: 'terminal-cheonan',
    variant: 'hub',
    name: '천안 종합버스터미널',
    enName: 'Cheonan Bus Terminal',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.8195,
    lon: 127.1563,
    ry: 2.68,
    scale: 1.02,
  },
  {
    id: 'terminal-suncheon',
    variant: 'town',
    name: '순천 종합버스터미널',
    enName: 'Suncheon Bus Terminal',
    gu: '전남 순천시',
    enGu: 'Suncheon, Jeonnam',
    lat: 34.9465,
    lon: 127.4926,
    ry: 1.24,
    scale: 1.02,
  },
  {
    id: 'terminal-yeosu',
    variant: 'town',
    name: '여수 종합버스터미널',
    enName: 'Yeosu Bus Terminal',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7568,
    lon: 127.7155,
    ry: -1.62,
    scale: 1.00,
  },
  {
    id: 'terminal-pohang',
    variant: 'city',
    name: '포항 시외버스터미널',
    enName: 'Pohang Intercity Bus Terminal',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0138,
    lon: 129.3490,
    ry: 0.65,
    scale: 1.00,
  },
  {
    id: 'terminal-changwon',
    variant: 'city',
    name: '창원 종합버스터미널',
    enName: 'Changwon Bus Terminal',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2383,
    lon: 128.6366,
    ry: -0.95,
    scale: 1.02,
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
 * and already-accepted sibling sites. If within minClearM, search gentle radial nudges
 * onto the adjacent terminal apron.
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
  throw new Error(`${site.id}: unable to achieve >= ${minClearM} m clearance (nearest ${initial.nearestId} at ${initial.minD.toFixed(1)} m)`);
}

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(TERMINAL_SITES.map(s => s.id));
  const ownNames = new Set(TERMINAL_SITES.map(s => s.name));
  // Exclude own IDs so generator stays strictly idempotent before and after integration.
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
  for (const s of TERMINAL_SITES) {
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, 250);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 18 resolved sites in one batch call.
  const ptsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemPoints(ptsXZ, DEM_CACHE);

  // 4) Validate IDs, Korean/English names, gu consistency, and build declarative catalog entries.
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

    // Double-check clearance >= 250 m vs all siblings.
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
    const exclusionRadius = 24;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'terminal',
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
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 25, `버스터미널 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/terminals.json');
  const catalogDoc = {
    catalog: 'reusable-kr-terminals',
    batch: 'reusable-kr-terminals',
    testFile: 'tests/reusable-kr-terminals.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-terminals] Generated 3 reusable Korean bus terminal archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-terminals] Wrote declarative catalog with ${landmarks.length} regional bus terminals to scripts/regional-landmarks/reusable/terminals.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
