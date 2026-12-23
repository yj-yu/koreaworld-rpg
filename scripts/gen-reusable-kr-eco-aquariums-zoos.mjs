// Generator for 3 reusable Korean Eco Biodome, Marine Aquarium, and Regional Zoo Gate
// GLB archetypes plus a declarative 18-site nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-eco-dome.glb
//   - public/models/heroes/shared-kr-marine-aquarium.glb
//   - public/models/heroes/shared-kr-regional-zoo-gate.glb
//   - contributions/assets/shared-kr-{eco-dome,marine-aquarium,regional-zoo-gate}.json
//   - scripts/regional-landmarks/reusable/eco-aquariums-zoos.json
import fs from 'node:fs';
import os from 'node:os';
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_eco_aquariums_zoos');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Eco, Marine & Park Palette and Lean Procedural Helpers (Strict 2 Draws)
// ============================================================================

const ECO_PAL = Object.freeze({
  // Architectural stone, granite plinths & crisp white cladding
  whiteBright: '#f1f5f7',
  whitePanel: '#e2e8ec',
  silverLight: '#ced7de',
  graniteLight: '#cbc6be',
  graniteMid: '#a7a298',
  graniteDark: '#7b766e',
  basaltMid: '#555b63',
  basaltDark: '#3c4249',
  sandstone: '#c9b79c',
  terracotta: '#b6694a',
  plasterWarm: '#e7dfd0',
  // Structural steel & slate
  steelDark: '#26313b',
  steelMid: '#485968',
  steelLight: '#7b8d9c',
  bronzeDark: '#4a3d31',
  roofSlate: '#394b59',
  // Biodome glazing, wetland water & marine cobalt
  domeGlassA: '#3f8391',
  domeGlassB: '#5399a6',
  domeGlassC: '#2f6a77',
  wetlandDeep: '#1b555c',
  wetlandShallow: '#2d7a7f',
  cobaltDeep: '#163c5e',
  cobaltMid: '#215885',
  cobaltGlass: '#2b6f9e',
  aquaBright: '#3aa0bd',
  navyDeep: '#15314d',
  // Cedar timber, foliage & wetland reeds
  cedarLight: '#bf8b52',
  cedarMid: '#946233',
  cedarDark: '#694220',
  reedGreen: '#4f7a42',
  reedTip: '#7d9e58',
  soilDark: '#475934',
  // Warm atrium, lantern & cyan aquarium night glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowSoft: '#f9e6b2',
  glowAmber: '#ffca6b',
  glowCyan: '#8be8fa',
  glowAqua: '#6cd4eb',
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
 * Architectural pathway bollard lamp.
 */
function addLampBollard(b, {
  x = 0, z = 0, y = 0, height = 1.04,
  bodyHex = ECO_PAL.steelDark, glowHex = ECO_PAL.glowWarm,
} = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, ECO_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.088, x + 0.088, y + h - 0.24, y + h - 0.06, z - 0.088, z + 0.088, glowHex, BUCKET.GLOW);
  addBox(b, x - 0.11, x + 0.11, y + h - 0.06, y + h, z - 0.11, z + 0.11, ECO_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Promenade light pole with cantilevered arm and solid luminaire head.
 */
function addPromenadeLightPole(b, {
  x = 0, z = 0, y = 0, height = 4.6,
  armDirX = 0, armDirZ = 1,
  poleHex = ECO_PAL.navyDeep, glowHex = ECO_PAL.glowWarm,
} = {}) {
  addBox(b, x - 0.20, x + 0.20, y, y + 0.26, z - 0.20, z + 0.20, ECO_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.26, y1: y + height, r0: 0.11, r1: 0.065, sides: 6, hex: poleHex });
  const tipX = x + armDirX * 0.92;
  const tipZ = z + armDirZ * 0.92;
  addStrut(b, [x, y + height - 0.18, z], [tipX, y + height + 0.12, tipZ], 0.048, ECO_PAL.steelLight, BUCKET.MATTE);
  addBox(b, tipX - 0.22, tipX + 0.22, y + height + 0.06, y + height + 0.18, tipZ - 0.18, tipZ + 0.18, poleHex, BUCKET.MATTE, { bottom: true });
  addBox(b, tipX - 0.17, tipX + 0.17, y + height - 0.04, y + height + 0.06, tipZ - 0.14, tipZ + 0.14, glowHex, BUCKET.GLOW, { top: false, bottom: true });
}

/**
 * Timber or granite park bench.
 */
function addBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, ECO_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, ECO_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, ECO_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.82, -0.30, -0.19, ECO_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, ECO_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.60, y + 0.80, -0.22, -0.15, ECO_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Grounded Korean pine in planter or root mound.
 * Main trunk and every lateral bough strut penetrate deeply into their canopy lobe centers.
 */
function addAnchoredPine(b, {
  x = 0, z = 0, y = 0, scale = 0.90,
  leanX = 0.36, leanZ = 0.20, seed = 1,
  withPlanter = true,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = 1.44 * Math.min(1, s + 0.12);
    addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, ECO_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.07, x + hw + 0.07, y + 0.44, y + 0.54, z - hw - 0.07, z + hw + 0.07, ECO_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x - hw + 0.18, x + hw - 0.18, y + 0.54, y + 0.60, z - hw + 0.18, z + hw - 0.18, ECO_PAL.soilDark, BUCKET.MATTE);
    by = y + 0.56;
  } else {
    addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 0.22 * s, r0: 0.70 * s, r1: 0.42 * s, sides: 6, hex: ECO_PAL.basaltMid });
    by = y + 0.14 * s;
  }

  const p0 = [x, by - 0.14 * s, z];
  const p1 = [x + leanX * 0.46 * s, by + 1.90 * s, z + leanZ * 0.46 * s];
  const p2 = [x + leanX * 0.94 * s, by + 3.55 * s, z + leanZ * 0.90 * s];
  const pCrown = [x + leanX * 1.08 * s, by + 4.35 * s, z + leanZ * 1.02 * s];
  addStrut(b, p0, p1, 0.20 * s, '#523b2c', BUCKET.MATTE);
  addStrut(b, p1, p2, 0.15 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, p2, pCrown, 0.11 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.10 * s, z: pCrown[2],
    rx: 1.90 * s, ry: 0.66 * s, rz: 1.74 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.14, sub: 0, flattenBottom: 0.55, seed: seed + 11,
  });

  const a0 = rng() * 0.9;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const branches = [
    { from: p1, dx: 1.32, dy: 1.20, dz: 0.58, rx: 1.48, ry: 0.52, rz: 1.36 },
    { from: p2, dx: -1.20, dy: 0.38, dz: -0.54, rx: 1.38, ry: 0.48, rz: 1.30 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.09 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.06 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.14, sub: 0, flattenBottom: 0.55, seed: seed + 37 + i * 29,
    });
  }
}

/**
 * Grounded spreading Korean zelkova (neutinamu) in stone park planter.
 * Main trunk and all 3 fork limbs penetrate deeply into their canopy lobes.
 */
function addAnchoredZelkova(b, {
  x = 0, z = 0, y = 0, scale = 0.96, seed = 1,
} = {}) {
  const s = scale;
  const hw = 1.56 * Math.min(1, s + 0.08);
  addBox(b, x - hw, x + hw, y, y + 0.44, z - hw, z + hw, ECO_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.08, x + hw + 0.08, y + 0.44, y + 0.54, z - hw - 0.08, z + hw + 0.08, ECO_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, x - hw + 0.20, x + hw - 0.20, y + 0.54, y + 0.60, z - hw + 0.20, z + hw - 0.20, ECO_PAL.soilDark, BUCKET.MATTE);
  const by = y + 0.56;

  const p0 = [x, by - 0.14 * s, z];
  const pFork = [x, by + 2.15 * s, z];
  const pTop = [x, by + 4.15 * s, z];
  addStrut(b, p0, pFork, 0.24 * s, PALETTE.walnut, BUCKET.MATTE);
  addStrut(b, pFork, pTop, 0.14 * s, PALETTE.walnut, BUCKET.MATTE);

  // Central crown dome penetrated deeply by pTop
  addBlob(b, {
    x: pTop[0], y: pTop[1] + 0.18 * s, z: pTop[2],
    rx: 2.15 * s, ry: 1.38 * s, rz: 2.05 * s,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
    jit: 0.14, sub: 0, flattenBottom: 0.72, seed: seed + 5,
  });

  // 3 radiating fork branches penetrating deeply into lush outer canopy lobes
  const angles = [0.35, 2.45, 4.55];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const tip = [x + Math.cos(a) * 1.48 * s, by + 3.55 * s, z + Math.sin(a) * 1.48 * s];
    addStrut(b, pFork, tip, 0.11 * s, PALETTE.walnut, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: 1.52 * s, ry: 1.05 * s, rz: 1.46 * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.14, sub: 0, flattenBottom: 0.72, seed: seed + 19 + i * 23,
    });
  }
}

/**
 * Faceted elliptical steel-and-glass biodome vault with outward CCW winding,
 * solid elliptical concrete base plinth, raised steel meridian arch ribs,
 * optional glowing front atrium band, and crown skylight ring.
 */
function addEllipticalBiodome(b, {
  cx = 0, cz = 0, rx = 10.0, rz = 7.0,
  plinthY0 = 0.06, baseY = 1.40, peakY = 16.50,
  ringSegs = 12, latSteps = 4,
  ribCount = 6,
  hasCrownLantern = false,
  hasAtriumGlow = true,
} = {}) {
  const n = Math.max(8, ringSegs);
  const ringPt = (a, scaleR, y, dr = 0) => [
    cx + (rx * scaleR + dr) * Math.cos(a),
    y,
    cz + (rz * scaleR + dr) * Math.sin(a),
  ];

  // 1) Elliptical granite/concrete base podium drum (plinthY0 .. baseY)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ai = (i / n) * Math.PI * 2;
    const aj = (j / n) * Math.PI * 2;
    const pBi = ringPt(ai, 1.01, plinthY0);
    const pBj = ringPt(aj, 1.01, plinthY0);
    const pTi = ringPt(ai, 1.00, baseY);
    const pTj = ringPt(aj, 1.00, baseY);
    // Outward CCW: bot[j] -> bot[i] -> top[i] -> top[j]
    b.pushQuad(BUCKET.MATTE, pBj, pBi, pTi, pTj, i % 2 === 0 ? ECO_PAL.graniteMid : ECO_PAL.graniteLight);
  }

  // 2) Elliptical faceted dome shell (latSteps rings up to crown / apex)
  const domeTopY = hasCrownLantern ? peakY - 1.15 : peakY;
  const maxPhi = hasCrownLantern ? Math.PI * 0.44 : Math.PI * 0.5;
  const rings = [];
  for (let k = 0; k <= latSteps; k++) {
    const frac = k / latSteps;
    const phi = frac * maxPhi;
    const rScale = k === latSteps && !hasCrownLantern ? 0 : Math.cos(phi);
    const y = baseY + (domeTopY - baseY) * (Math.sin(phi) / Math.sin(maxPhi));
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push(ringPt(a, rScale, y));
    }
    rings.push({ rScale, y, pts });
  }

  for (let k = 0; k < latSteps; k++) {
    const r0 = rings[k];
    const r1 = rings[k + 1];
    const isApex = k === latSteps - 1 && !hasCrownLantern;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const hex = (i + k) % 2 === 0 ? ECO_PAL.domeGlassA : (k >= latSteps - 2 ? ECO_PAL.domeGlassB : ECO_PAL.domeGlassC);
      if (isApex) {
        b.pushTri(BUCKET.MATTE, r0.pts[j], r0.pts[i], [cx, peakY, cz], hex);
      } else {
        b.pushQuad(BUCKET.MATTE, r0.pts[j], r0.pts[i], r1.pts[i], r1.pts[j], hex);
      }
    }
  }

  // 3) Crown skylight ring and cap peaking cleanly at peakY
  if (hasCrownLantern) {
    const topRing = rings[latSteps];
    const collarY = peakY - 0.55;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ai = (i / n) * Math.PI * 2;
      const aj = (j / n) * Math.PI * 2;
      const c0i = ringPt(ai, topRing.rScale, topRing.y, 0.08);
      const c0j = ringPt(aj, topRing.rScale, topRing.y, 0.08);
      const c1i = ringPt(ai, topRing.rScale * 0.94, collarY, 0.08);
      const c1j = ringPt(aj, topRing.rScale * 0.94, collarY, 0.08);
      // Glowing crown clerestory ring (BUCKET.GLOW)
      b.pushQuad(BUCKET.GLOW, c0j, c0i, c1i, c1j, ECO_PAL.glowSoft);
      // Dark steel skylight cap rising to peakY
      b.pushTri(BUCKET.MATTE, c1j, c1i, [cx, peakY, cz], ECO_PAL.steelDark);
    }
  }

  // 4) Proud exterior meridional steel arch ribs (offset +0.11 m outside glazing to prevent Z-fighting)
  const ribStep = Math.max(1, Math.round(n / ribCount));
  for (let i = 0; i < n; i += ribStep) {
    const a = (i / n) * Math.PI * 2;
    for (let k = 0; k < latSteps; k++) {
      const pA = ringPt(a, rings[k].rScale, rings[k].y, 0.11);
      const isApex = k === latSteps - 1 && !hasCrownLantern;
      const pB = isApex ? [cx, peakY + 0.02, cz] : ringPt(a, rings[k + 1].rScale, rings[k + 1].y, 0.11);
      addStrut(b, pA, pB, 0.095, ECO_PAL.steelDark, BUCKET.MATTE);
    }
  }

  // 5) Warm glowing front-facing atrium clerestory window band (offset +0.05 m proud on +Z half)
  if (hasAtriumGlow) {
    const gY0 = baseY + 0.25;
    const gY1 = baseY + (domeTopY - baseY) * 0.26;
    const f0 = (gY0 - baseY) / (domeTopY - baseY);
    const f1 = (gY1 - baseY) / (domeTopY - baseY);
    const s0 = Math.cos(Math.asin(Math.min(0.98, f0 * Math.sin(maxPhi))));
    const s1 = Math.cos(Math.asin(Math.min(0.98, f1 * Math.sin(maxPhi))));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ai = (i / n) * Math.PI * 2;
      const aj = (j / n) * Math.PI * 2;
      const midSin = Math.sin((ai + aj) * 0.5);
      // Emit warm glow windows along seaward/front (+Z) and side arcs
      if (midSin < 0.05) continue;
      const p0i = ringPt(ai, s0, gY0, 0.055);
      const p0j = ringPt(aj, s0, gY0, 0.055);
      const p1i = ringPt(ai, s1, gY1, 0.055);
      const p1j = ringPt(aj, s1, gY1, 0.055);
      b.pushQuad(BUCKET.GLOW, p0j, p0i, p1i, p1j, ECO_PAL.glowWarm);
    }
  }
}

/**
 * Extruded wave-curved architectural roof fin along X with strict outward CCW winding
 * on top, bottom, front (+Z), back (-Z), and west/east end caps.
 */
function addWaveRoofFin(b, stations, z0, z1, topHex, sideHex, soffitHex) {
  for (let i = 0; i < stations.length - 1; i++) {
    const a = stations[i];
    const c = stations[i + 1];
    // Top (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yTop, z1], [c.x, c.yTop, z1], [c.x, c.yTop, z0], [a.x, a.yTop, z0], topHex);
    // Bottom soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yBot, z0], [c.x, c.yBot, z0], [c.x, c.yBot, z1], [a.x, a.yBot, z1], soffitHex);
    // Front (+Z outward CCW)
    b.pushQuad(BUCKET.MATTE, [a.x, a.yBot, z1], [c.x, c.yBot, z1], [c.x, c.yTop, z1], [a.x, a.yTop, z1], sideHex);
    // Back (-Z outward CCW)
    b.pushQuad(BUCKET.MATTE, [c.x, c.yBot, z0], [a.x, a.yBot, z0], [a.x, a.yTop, z0], [c.x, c.yTop, z0], sideHex);
  }
  const s0 = stations[0];
  const sL = stations[stations.length - 1];
  // West end cap (-X outward CCW)
  b.pushQuad(BUCKET.MATTE, [s0.x, s0.yBot, z0], [s0.x, s0.yBot, z1], [s0.x, s0.yTop, z1], [s0.x, s0.yTop, z0], sideHex);
  // East end cap (+X outward CCW)
  b.pushQuad(BUCKET.MATTE, [sL.x, sL.yBot, z1], [sL.x, sL.yBot, z0], [sL.x, sL.yTop, z0], [sL.x, sL.yTop, z1], sideHex);
}

// ============================================================================
// Archetype 1: Large Curved Glass Biodome / Ecorium
// (44.0 x 30.0 x 16.50 m, deep granite plinth minY = -6.0 m, unoccluded wetland)
// ============================================================================
function buildEcoDome() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.56, metal: 0.16 },
    emissive: [0.95, 0.80, 0.46],
    seed: 9701,
  });

  // 1) Deep Granite Plinth Skirt with topSurface: false so recessed wetland pools are 100% unoccluded!
  // Base outer footprint: 44.0 x 30.0 m (x: -22..+22, z: -15..+15), minY = -6.00 m.
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -14.4, z1: 14.4,
    topY: -0.36,
    skirtDepth: 5.64,
    topHex: ECO_PAL.graniteLight,
    sideHex: ECO_PAL.basaltMid,
    copingHex: ECO_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: false,
  });

  // Non-overlapping granite courtyard deck slabs framing twin recessed wetland reflecting pools
  // Main north & dome plaza slab (z: -14.48..+8.80)
  addBox(b, -21.48, 21.48, -0.36, 0.06, -14.48, 8.80, ECO_PAL.graniteLight, BUCKET.MATTE);
  // Central entrance granite bridge crossing between the twin wetland pools (x: -4.20..+4.20, z: +8.80..+14.48)
  addBox(b, -4.20, 4.20, -0.36, 0.06, 8.80, 14.48, ECO_PAL.graniteMid, BUCKET.MATTE);
  // West & east wing promenade slabs flanking the pools (z: +8.80..+14.48)
  addBox(b, -21.48, -17.20, -0.36, 0.06, 8.80, 14.48, ECO_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 17.20, 21.48, -0.36, 0.06, 8.80, 14.48, ECO_PAL.graniteLight, BUCKET.MATTE);
  // Front south promenade border strips along pool edges (z: +13.60..+14.48)
  addBox(b, -17.20, -4.20, -0.36, 0.06, 13.60, 14.48, ECO_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 4.20, 17.20, -0.36, 0.06, 13.60, 14.48, ECO_PAL.graniteLight, BUCKET.MATTE);

  // Subtle cedar boardwalk inlay on the central entrance bridge (offset +0.025 m proud)
  b.pushQuad(BUCKET.MATTE, [-3.35, 0.085, 14.20], [3.35, 0.085, 14.20], [3.35, 0.085, 6.20], [-3.35, 0.085, 6.20], ECO_PAL.cedarLight);

  // Twin Recessed Wetland Reflecting Pools (West: -17.20..-4.20, East: +4.20..+17.20, z: +8.80..+13.60)
  for (const [px0, px1] of [[-17.20, -4.20], [4.20, 17.20]]) {
    // Deep water floor at y = -0.34 (+Y outward) and shallow emerald sheen at y = -0.315 (+0.025 m proud)
    b.pushQuad(BUCKET.MATTE, [px0, -0.34, 13.60], [px1, -0.34, 13.60], [px1, -0.34, 8.80], [px0, -0.34, 8.80], ECO_PAL.wetlandDeep);
    b.pushQuad(BUCKET.MATTE, [px0 + 0.55, -0.315, 13.10], [px1 - 0.55, -0.315, 13.10], [px1 - 0.55, -0.315, 9.30], [px0 + 0.55, -0.315, 9.30], ECO_PAL.wetlandShallow);
    // Clean non-overlapping granite pool curbs along north & south pool rims
    addBox(b, px0, px1, 0.06, 0.22, 8.56, 8.82, ECO_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, px0, px1, 0.06, 0.22, 13.58, 13.84, ECO_PAL.graniteDark, BUCKET.MATTE);
    // Emergent wetland boulders & reed clumps rooted into the basin floor (-0.35 m)
    const midX = (px0 + px1) * 0.5;
    for (const [rx, rz] of [[midX - 3.0, 10.6], [midX + 2.6, 12.1]]) {
      addPolyFrustum(b, { cx: rx, cz: rz, y0: -0.35, y1: 0.14, r0: 0.72, r1: 0.48, sides: 6, hex: ECO_PAL.basaltMid });
      for (const [dx, dz, h] of [[-0.24, -0.14, 0.92], [0.18, 0.12, 1.08], [0.02, -0.22, 0.78]]) {
        addStrut(b, [rx + dx, -0.28, rz + dz], [rx + dx * 1.4, h, rz + dz * 1.3], 0.045, ECO_PAL.reedGreen, BUCKET.MATTE);
      }
    }
  }

  // 2) Three Stepped Faceted Elliptical Steel-and-Glass Biodome Vaults
  // Central Tropical Biodome (peaking cleanly at 16.50 m with crown skylight lantern)
  addEllipticalBiodome(b, {
    cx: 0.0, cz: -1.8, rx: 9.8, rz: 7.4,
    plinthY0: 0.06, baseY: 1.45, peakY: 16.50,
    ringSegs: 12, latSteps: 4, ribCount: 6,
    hasCrownLantern: true, hasAtriumGlow: true,
  });
  // West Temperate Biodome (peaking at 10.50 m)
  addEllipticalBiodome(b, {
    cx: -14.8, cz: -1.2, rx: 5.5, rz: 5.2,
    plinthY0: 0.06, baseY: 1.25, peakY: 10.50,
    ringSegs: 10, latSteps: 3, ribCount: 5,
    hasCrownLantern: false, hasAtriumGlow: true,
  });
  // East Mediterranean/Polar Biodome (peaking at 10.50 m)
  addEllipticalBiodome(b, {
    cx: 14.8, cz: -1.2, rx: 5.5, rz: 5.2,
    plinthY0: 0.06, baseY: 1.25, peakY: 10.50,
    ringSegs: 10, latSteps: 3, ribCount: 5,
    hasCrownLantern: false, hasAtriumGlow: true,
  });

  // Glazed steel-framed transition galleries linking central dome to west & east domes
  for (const sx of [-1, 1]) {
    const gx0 = sx < 0 ? -11.2 : 8.2;
    const gx1 = sx < 0 ? -8.2 : 11.2;
    addBox(b, gx0, gx1, 0.06, 5.45, -3.6, 1.4, ECO_PAL.domeGlassC, BUCKET.MATTE);
    addBox(b, gx0 - 0.12, gx1 + 0.12, 5.45, 5.90, -3.8, 1.6, ECO_PAL.steelDark, BUCKET.MATTE);
    // Glowing front gallery pane (+Z offset +0.03 m)
    b.pushQuad(BUCKET.GLOW, [gx0 + 0.35, 1.55, 1.43], [gx1 - 0.35, 1.55, 1.43], [gx1 - 0.35, 4.75, 1.43], [gx0 + 0.35, 4.75, 1.43], ECO_PAL.glowSoft);
  }

  // 3) Cantilevered Granite Entrance Canopy & Atrium Lobby Portal (x: -5.4..+5.4, z: +4.4..+8.4)
  // Glazed atrium lobby vestibule
  addBox(b, -4.4, 4.4, 0.06, 4.45, 3.8, 6.2, ECO_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-3.8, 0.45, 6.23], [3.8, 0.45, 6.23], [3.8, 4.05, 6.23], [-3.8, 4.05, 6.23], ECO_PAL.glowWarm);
  // Sweeping cantilevered granite entrance canopy roof (with solid bottom soffit)
  addBox(b, -5.8, 5.8, 4.45, 5.15, 5.2, 8.3, ECO_PAL.graniteLight, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.9, 5.9, 4.90, 5.24, 5.15, 8.38, ECO_PAL.steelDark, BUCKET.MATTE);
  // 4 sleek angled steel columns supporting outer canopy corners
  for (const cx of [-4.9, -2.6, 2.6, 4.9]) {
    addStrut(b, [cx, 0.06, 7.65], [cx * 0.94, 4.46, 7.95], 0.13, ECO_PAL.steelMid, BUCKET.MATTE);
  }
  // Solid dark-steel luminaire housing flush to canopy soffit + warm recessed LED diffuser (ZERO floating strips!)
  addBox(b, -4.55, 4.55, 4.30, 4.45, 6.70, 7.36, ECO_PAL.steelDark, BUCKET.MATTE, { top: false, bottom: true });
  b.pushQuad(BUCKET.GLOW, [-4.35, 4.28, 6.78], [4.35, 4.28, 6.78], [4.35, 4.28, 7.28], [-4.35, 4.28, 7.28], ECO_PAL.glowSoft);

  // 4) Fossil / Botanical Sculptural Courtyard Plinths flanking the Entrance Axis
  for (const sx of [-1, 1]) {
    const px = sx * 6.8;
    const pz = 7.1;
    addBox(b, px - 1.25, px + 1.25, 0.06, 0.62, pz - 0.95, pz + 0.95, ECO_PAL.graniteMid, BUCKET.MATTE);
    addTaperedBox(b, px - 0.85, px + 0.85, pz - 0.58, pz + 0.58, px - 0.56, px + 0.56, pz - 0.36, pz + 0.36, 0.62, 1.38, ECO_PAL.graniteDark, true, BUCKET.MATTE);
    // Stylized sculpted botanical-leaf / fossil-spiral monolith crest
    addPolyFrustum(b, { cx: px, cz: pz, y0: 1.38, y1: 2.75, r0: 0.42, r1: 0.14, sides: 6, hex: ECO_PAL.sandstone });
  }

  // 5) Grounded Pine Planters, Courtyard Benches & Warm Pathway Bollards
  addAnchoredPine(b, { x: -19.3, z: 11.4, y: 0.06, scale: 0.88, leanX: 0.35, leanZ: 0.18, seed: 9711, withPlanter: true });
  addAnchoredPine(b, { x: 19.3, z: 11.4, y: 0.06, scale: 0.86, leanX: -0.34, leanZ: 0.22, seed: 9723, withPlanter: true });
  addAnchoredPine(b, { x: -19.0, z: -11.4, y: 0.06, scale: 0.92, leanX: 0.40, leanZ: -0.18, seed: 9739, withPlanter: true });
  addAnchoredPine(b, { x: 19.0, z: -11.4, y: 0.06, scale: 0.90, leanX: -0.38, leanZ: -0.20, seed: 9751, withPlanter: true });

  addBench(b, { x: -10.8, z: 7.4, y: 0.06, ry: 0.0, length: 2.3, style: 'timber' });
  addBench(b, { x: 10.8, z: 7.4, y: 0.06, ry: 0.0, length: 2.3, style: 'timber' });
  addBench(b, { x: -19.2, z: 5.2, y: 0.06, ry: Math.PI * 0.5, length: 2.2, style: 'granite' });
  addBench(b, { x: 19.2, z: 5.2, y: 0.06, ry: -Math.PI * 0.5, length: 2.2, style: 'granite' });

  for (const [lx, lz] of [
    [-3.7, 13.6], [3.7, 13.6], [-3.7, 9.6], [3.7, 9.6],
  ]) {
    addLampBollard(b, { x: lx, z: lz, y: 0.06, bodyHex: ECO_PAL.steelDark, glowHex: ECO_PAL.glowWarm });
  }

  return b;
}

// ============================================================================
// Archetype 2: Coastal Marine Aquarium / Ocean Science Pavilion
// (42.0 x 28.0 x 15.00 m, deep coastal granite skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildMarineAquarium() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.54, metal: 0.18 },
    emissive: [0.64, 0.92, 0.98],
    seed: 9801,
  });

  // 1) Deep Coastal Granite Plinth Skirt (outer footprint 42.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: ECO_PAL.graniteLight,
    sideHex: ECO_PAL.basaltMid,
    copingHex: ECO_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Coastal Cedar Timber Boardwalk Promenade along seaward south front (z: +9.6..+13.1, offset +0.025 m)
  b.pushQuad(BUCKET.MATTE, [-20.0, 0.025, 13.1], [20.0, 0.025, 13.1], [20.0, 0.025, 9.6], [-20.0, 0.025, 9.6], ECO_PAL.cedarLight);
  // Seaward coastal curb & nautical steel-and-timber balustrade (posts terminate cleanly under top rail)
  addBox(b, -20.1, 20.1, 0.0, 0.14, 13.06, 13.36, ECO_PAL.graniteDark, BUCKET.MATTE);
  for (let i = 0; i <= 8; i++) {
    const rx = -19.2 + i * 4.8;
    addPillar(b, rx - 0.05, rx + 0.05, 0.14, 0.98, 13.16, 13.26, ECO_PAL.steelLight, BUCKET.MATTE);
  }
  addBox(b, -19.28, 19.28, 0.98, 1.08, 13.12, 13.30, ECO_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, -19.12, 19.12, 0.56, 0.62, 13.18, 13.24, ECO_PAL.steelLight, BUCKET.MATTE);

  // 2) Sweeping Wave-Curved White Aluminum-Panel Coastal Pavilion (x: -16.2..+14.2, z: -9.2..+5.2)
  // Ground-floor coastal granite & cobalt glass base hall (y: 0.0..7.20)
  addBox(b, -16.2, 14.2, 0.0, 1.25, -9.2, 5.2, ECO_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, -16.0, 14.0, 1.25, 7.20, -9.0, 5.0, ECO_PAL.whiteBright, BUCKET.MATTE);

  // Deep-sea cobalt glass curtain wall panels on front (+Z) and rear (-Z) facades (offset 0.03 m proud)
  b.pushQuad(BUCKET.MATTE, [-14.8, 1.55, 5.03], [12.8, 1.55, 5.03], [12.8, 6.75, 5.03], [-14.8, 6.75, 5.03], ECO_PAL.cobaltDeep);
  b.pushQuad(BUCKET.MATTE, [12.8, 1.55, -9.03], [-14.8, 1.55, -9.03], [-14.8, 6.75, -9.03], [12.8, 6.75, -9.03], ECO_PAL.cobaltDeep);
  // Glowing cyan-blue lower aquarium viewing window band (offset +0.055 m proud, BUCKET.GLOW)
  b.pushQuad(BUCKET.GLOW, [-13.6, 2.35, 5.055], [11.6, 2.35, 5.055], [11.6, 5.15, 5.055], [-13.6, 5.15, 5.055], ECO_PAL.glowAqua);
  b.pushQuad(BUCKET.GLOW, [11.6, 2.85, -9.055], [-13.6, 2.85, -9.055], [-13.6, 5.25, -9.055], [11.6, 5.25, -9.055], ECO_PAL.glowCyan);
  // Crisp white aluminum curtain-wall mullions proud of glazing (+0.075..+0.20 m)
  for (let i = 0; i <= 6; i++) {
    const mx = -14.2 + i * 4.4;
    addPillar(b, mx - 0.11, mx + 0.11, 1.25, 7.20, 5.075, 5.24, ECO_PAL.whiteBright, BUCKET.MATTE);
    addPillar(b, mx - 0.11, mx + 0.11, 1.25, 7.20, -9.24, -9.075, ECO_PAL.whitePanel, BUCKET.MATTE);
  }

  // Cantilevered Upper Ocean-View Deck & Exhibition Gallery (z: -8.6..+6.4, y: 7.20..11.40)
  addBox(b, -15.8, 13.8, 7.20, 7.72, -8.8, 6.45, ECO_PAL.whitePanel, BUCKET.MATTE, { bottom: true });
  // Flush soffit luminaire housing beneath front cantilever (+Z: 5.45..6.05) + glow diffuser (ZERO floating strips!)
  addBox(b, -13.6, 11.6, 7.04, 7.20, 5.45, 6.05, ECO_PAL.steelDark, BUCKET.MATTE, { top: false, bottom: true });
  b.pushQuad(BUCKET.GLOW, [-13.3, 7.02, 5.54], [11.3, 7.02, 5.54], [11.3, 7.02, 5.96], [-13.3, 7.02, 5.96], ECO_PAL.glowCyan);
  // Upper panoramic gallery volume & cobalt glass ribbon
  addBox(b, -15.2, 13.2, 7.72, 11.20, -8.4, 5.8, ECO_PAL.whiteBright, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-14.4, 8.20, 5.83], [12.4, 8.20, 5.83], [12.4, 10.65, 5.83], [-14.4, 10.65, 5.83], ECO_PAL.cobaltMid);
  b.pushQuad(BUCKET.GLOW, [-13.8, 8.75, 5.855], [11.8, 8.75, 5.855], [11.8, 10.10, 5.855], [-13.8, 10.10, 5.855], ECO_PAL.glowCyan);
  // West (-X) facade ocean glass band
  b.pushQuad(BUCKET.MATTE, [-15.23, 8.20, -7.2], [-15.23, 8.20, 4.6], [-15.23, 10.65, 4.6], [-15.23, 10.65, -7.2], ECO_PAL.cobaltGlass);
  // Cantilevered upper ocean-view roof deck parapet
  addBox(b, -15.6, 13.6, 11.20, 11.68, -8.7, 6.2, ECO_PAL.silverLight, BUCKET.MATTE);

  // 3) Twin Curved Sculptural Wave Roof Fins (Primary rear wave cresting at 15.00 m, front wave at 13.45 m)
  const primaryWave = [
    { x: -16.8, yBot: 11.68, yTop: 12.25 },
    { x: -12.0, yBot: 12.65, yTop: 13.40 },
    { x: -6.2,  yBot: 13.95, yTop: 14.80 },
    { x: -1.5,  yBot: 14.15, yTop: 15.00 },
    { x: 4.0,   yBot: 13.55, yTop: 14.35 },
    { x: 9.5,   yBot: 12.50, yTop: 13.20 },
    { x: 14.4,  yBot: 11.68, yTop: 12.20 },
  ];
  addWaveRoofFin(b, primaryWave, -7.6, -2.2, ECO_PAL.whiteBright, ECO_PAL.aquaBright, ECO_PAL.silverLight);

  const secondaryWave = [
    { x: -16.2, yBot: 11.68, yTop: 12.15 },
    { x: -10.5, yBot: 12.10, yTop: 12.75 },
    { x: -4.8,  yBot: 12.78, yTop: 13.45 },
    { x: 1.5,   yBot: 12.55, yTop: 13.20 },
    { x: 7.8,   yBot: 12.05, yTop: 12.65 },
    { x: 13.8,  yBot: 11.68, yTop: 12.10 },
  ];
  addWaveRoofFin(b, secondaryWave, 0.2, 5.2, ECO_PAL.whitePanel, ECO_PAL.cobaltGlass, ECO_PAL.silverLight);
  // Structural dark-steel support piers anchoring both wave roof fins solidly onto the y = 11.68 roof deck
  for (const [px, pyTop] of [[-14.4, 12.48], [-6.2, 14.35], [4.0, 13.95], [12.0, 12.38]]) {
    addPillar(b, px - 0.18, px + 0.18, 11.60, pyTop, -6.8, -3.0, ECO_PAL.steelDark, BUCKET.MATTE);
  }
  for (const [px, pyTop] of [[-14.2, 12.08], [-4.8, 13.10], [1.5, 12.85], [12.0, 12.02]]) {
    addPillar(b, px - 0.18, px + 0.18, 11.60, pyTop, 1.0, 4.4, ECO_PAL.steelDark, BUCKET.MATTE);
  }

  // 4) East Octagonal Ocean Science Observatory Drum Wing (cx: +14.8, cz: -2.0, h = 12.50 m)
  const ox = 14.8;
  const oz = -2.0;
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 0.0, y1: 1.35, r0: 4.15, r1: 4.05, sides: 8, hex: ECO_PAL.navyDeep, capTop: false });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 1.35, y1: 7.40, r0: 3.95, r1: 3.95, sides: 8, hex: ECO_PAL.whiteBright, capTop: false });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 7.40, y1: 10.65, r0: 4.08, r1: 4.08, sides: 8, hex: ECO_PAL.cobaltDeep, capTop: false });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 8.35, y1: 9.75, r0: 4.14, r1: 4.14, sides: 8, hex: ECO_PAL.glowCyan, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 10.65, y1: 11.65, r0: 4.35, r1: 4.25, sides: 8, hex: ECO_PAL.whiteBright });
  addPolyFrustum(b, { cx: ox, cz: oz, y0: 11.65, y1: 12.50, r0: 2.85, r1: 2.55, sides: 8, hex: ECO_PAL.cobaltMid });

  // 5) Front Plaza Stylized Marine Wave Sculpture at (-7.4, +7.6)
  const scX = -7.4;
  const scZ = 7.6;
  addPolyFrustum(b, { cx: scX, cz: scZ, y0: 0.0, y1: 0.42, r0: 2.25, r1: 2.05, sides: 10, hex: ECO_PAL.graniteMid });
  addPolyFrustum(b, { cx: scX, cz: scZ, y0: 0.42, y1: 0.62, r0: 1.55, r1: 1.45, sides: 10, hex: ECO_PAL.glowAqua, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: scX, cz: scZ, y0: 0.62, y1: 0.82, r0: 1.48, r1: 1.38, sides: 10, hex: ECO_PAL.navyDeep });
  // Sweeping twin sculptural ocean wave arches rising cleanly from the granite plinth to 4.10 m
  const waveArcA = [
    [scX - 1.05, 0.80, scZ + 0.10],
    [scX - 0.82, 2.35, scZ + 0.05],
    [scX - 0.05, 3.65, scZ],
    [scX + 0.92, 4.05, scZ - 0.05],
    [scX + 1.38, 3.35, scZ - 0.08],
  ];
  const waveArcB = [
    [scX - 0.52, 0.80, scZ - 0.35],
    [scX - 0.20, 1.95, scZ - 0.25],
    [scX + 0.55, 2.85, scZ - 0.12],
    [scX + 1.15, 2.45, scZ],
  ];
  for (let i = 0; i < waveArcA.length - 1; i++) {
    addStrut(b, waveArcA[i], waveArcA[i + 1], 0.21 - i * 0.025, i % 2 === 0 ? ECO_PAL.aquaBright : ECO_PAL.whiteBright, BUCKET.MATTE);
  }
  for (let i = 0; i < waveArcB.length - 1; i++) {
    addStrut(b, waveArcB[i], waveArcB[i + 1], 0.15 - i * 0.02, ECO_PAL.cobaltGlass, BUCKET.MATTE);
  }

  // 6) Anchored Coastal Black Pines, Light Poles, Benches & Nautical Bollards
  addAnchoredPine(b, { x: -18.3, z: 7.4, y: 0.0, scale: 0.88, leanX: 0.42, leanZ: 0.24, seed: 9811, withPlanter: true });
  addAnchoredPine(b, { x: 18.2, z: 7.4, y: 0.0, scale: 0.86, leanX: -0.38, leanZ: 0.22, seed: 9829, withPlanter: true });

  for (const [lx, lz, dx, dz] of [
    [-16.4, 11.4, 0, -1], [-5.2, 11.4, 0, -1], [6.4, 11.4, 0, -1], [16.8, 11.4, 0, -1],
  ]) {
    addPromenadeLightPole(b, { x: lx, z: lz, y: 0.025, height: 4.5, armDirX: dx, armDirZ: dz, poleHex: ECO_PAL.navyDeep, glowHex: ECO_PAL.glowCyan });
  }

  addBench(b, { x: -12.0, z: 10.8, y: 0.025, ry: 0.0, length: 2.4, style: 'timber' });
  addBench(b, { x: 1.0, z: 10.8, y: 0.025, ry: 0.0, length: 2.4, style: 'timber' });
  addBench(b, { x: 11.8, z: 10.8, y: 0.025, ry: 0.0, length: 2.4, style: 'timber' });

  for (const [bx, bz] of [
    [-14.2, 7.6], [-2.0, 7.6], [4.5, 7.6], [11.5, 7.6], [-18.4, 1.5], [18.4, -8.5],
  ]) {
    addLampBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: ECO_PAL.navyDeep, glowHex: ECO_PAL.glowCyan });
  }

  return b;
}

// ============================================================================
// Archetype 3: Regional Park Zoo Entrance Plaza and Shelter
// (36.0 x 26.0 x 11.50 m, deep park granite skirt minY = -6.0 m, 2 draws)
// ============================================================================
function buildRegionalZooGate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.08 },
    emissive: [0.96, 0.78, 0.40],
    seed: 9901,
  });

  // 1) Deep Park Granite Plinth Skirt (outer footprint 36.0 x 26.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -12.4, z1: 12.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: ECO_PAL.graniteLight,
    sideHex: ECO_PAL.graniteDark,
    copingHex: ECO_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Central Walk-Through Park Promenade Axis (x: -5.2..+5.2, completely open!)
  b.pushQuad(BUCKET.MATTE, [-5.1, 0.024, 12.1], [5.1, 0.024, 12.1], [5.1, 0.024, -12.1], [-5.1, 0.024, -12.1], ECO_PAL.sandstone);
  // Circular Welcome Plaza Medallion at (0, +7.6) with stepped vertical clearance (+0.022 m per tier)
  addPolyFrustum(b, { cx: 0, cz: 7.6, y0: 0.024, y1: 0.052, r0: 3.10, r1: 3.10, sides: 12, hex: ECO_PAL.graniteMid });
  addPolyFrustum(b, { cx: 0, cz: 7.6, y0: 0.052, y1: 0.076, r0: 2.35, r1: 2.35, sides: 12, hex: ECO_PAL.terracotta });
  addPolyFrustum(b, { cx: 0, cz: 7.6, y0: 0.076, y1: 0.100, r0: 1.48, r1: 1.48, sides: 12, hex: ECO_PAL.plasterWarm });

  // 2) Symmetric Stone-and-Timber Ticket Booth & Visitor Info Kiosk Wings
  // West wing: x: -15.2..-5.8, East wing: x: +5.8..+15.2, z: -4.8..+3.8, h = 8.45 m
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -15.2 : 5.8;
    const x1 = sx < 0 ? -5.8 : 15.2;
    const xInner = sx < 0 ? -5.8 : 5.8;
    const xOuter = sx < 0 ? -15.2 : 15.2;

    // Stone-clad base plinth and walls
    addBox(b, x0, x1, 0.0, 0.36, -4.8, 3.8, ECO_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, x0 + 0.25, x1 - 0.25, 0.36, 2.25, -4.45, 3.45, ECO_PAL.graniteMid, BUCKET.MATTE);
    // Warm timber-and-plaster upper kiosk enclosure
    addBox(b, x0 + 0.35, x1 - 0.35, 2.25, 5.45, -4.35, 3.35, ECO_PAL.plasterWarm, BUCKET.MATTE);
    // Cedar corner pilasters offset cleanly outside plaster wall
    for (const px of [x0 + 0.45, x1 - 0.45]) {
      for (const pz of [-4.30, 3.30]) {
        addPillar(b, px - 0.22, px + 0.22, 0.36, 5.65, pz - 0.22, pz + 0.22, ECO_PAL.cedarDark, BUCKET.MATTE);
      }
    }

    // Glowing Ticket / Visitor Info Counter Window facing South Plaza (+Z, offset +0.03 m proud)
    b.pushQuad(BUCKET.GLOW, [x0 + 1.35, 1.45, 3.38], [x1 - 1.35, 1.45, 3.38], [x1 - 1.35, 3.40, 3.38], [x0 + 1.35, 3.40, 3.38], ECO_PAL.glowWarm);
    // Ticket counter stone shelf & projecting timber sunshade awning
    addBox(b, x0 + 1.15, x1 - 1.15, 1.15, 1.40, 3.38, 3.92, ECO_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x0 + 0.85, x1 - 0.85, 3.55, 3.88, 3.35, 4.45, ECO_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
    // Glowing Kiosk Fascia Sign Band facing South (+Z, offset +0.03 m proud)
    addBox(b, x0 + 0.55, x1 - 0.55, 4.35, 5.15, 3.35, 3.58, ECO_PAL.terracotta, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [x0 + 1.05, 4.52, 3.61], [x1 - 1.05, 4.52, 3.61], [x1 - 1.05, 4.98, 3.61], [x0 + 1.05, 4.98, 3.61], ECO_PAL.glowSoft);

    // Inner passage-facing ticket window (toward central axis x = 0, strictly on upper plaster wall y >= 2.25)
    const ix = sx < 0 ? xInner - 0.32 : xInner + 0.32;
    if (sx < 0) {
      // Outward +X face
      b.pushQuad(BUCKET.GLOW, [ix, 2.32, 1.65], [ix, 2.32, -2.65], [ix, 3.65, -2.65], [ix, 3.65, 1.65], ECO_PAL.glowSoft);
    } else {
      // Outward -X face
      b.pushQuad(BUCKET.GLOW, [ix, 2.32, -2.65], [ix, 2.32, 1.65], [ix, 3.65, 1.65], [ix, 3.65, -2.65], ECO_PAL.glowSoft);
    }

    // Gently Curved Cedar-and-Slate Wing Roof (peaking at 8.45 m, solid top + soffit + gable ends)
    const rx0 = x0 - 0.60;
    const rx1 = x1 + 0.60;
    const wStations = [
      { z: -5.35, yBot: 5.38, yTop: 5.76 },
      { z: -2.85, yBot: 7.05, yTop: 7.48 },
      { z: -0.50, yBot: 8.00, yTop: 8.45 },
      { z: 1.85,  yBot: 7.05, yTop: 7.48 },
      { z: 4.35,  yBot: 5.38, yTop: 5.76 },
    ];
    for (let i = 0; i < wStations.length - 1; i++) {
      const a = wStations[i];
      const c = wStations[i + 1];
      b.pushQuad(BUCKET.MATTE, [rx0, c.yTop, c.z], [rx1, c.yTop, c.z], [rx1, a.yTop, a.z], [rx0, a.yTop, a.z], i % 2 === 0 ? ECO_PAL.roofSlate : ECO_PAL.cedarDark);
      b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx1, a.yBot, a.z], [rx1, c.yBot, c.z], [rx0, c.yBot, c.z], ECO_PAL.cedarLight);
      b.pushQuad(BUCKET.MATTE, [rx0, a.yBot, a.z], [rx0, c.yBot, c.z], [rx0, c.yTop, c.z], [rx0, a.yTop, a.z], ECO_PAL.cedarMid);
      b.pushQuad(BUCKET.MATTE, [rx1, c.yBot, c.z], [rx1, a.yBot, a.z], [rx1, a.yTop, a.z], [rx1, c.yTop, c.z], ECO_PAL.cedarMid);
    }
    const ws0 = wStations[0];
    const wsL = wStations[wStations.length - 1];
    b.pushQuad(BUCKET.MATTE, [rx1, ws0.yBot, ws0.z], [rx0, ws0.yBot, ws0.z], [rx0, ws0.yTop, ws0.z], [rx1, ws0.yTop, ws0.z], ECO_PAL.cedarDark);
    b.pushQuad(BUCKET.MATTE, [rx0, wsL.yBot, wsL.z], [rx1, wsL.yBot, wsL.z], [rx1, wsL.yTop, wsL.z], [rx0, wsL.yTop, wsL.z], ECO_PAL.cedarDark);

    // Grounded Stone Arch Buttress Pier anchoring the Twin Central Timber Arches
    const pierX = sx * 6.05;
    addTaperedBox(
      b,
      pierX - 0.92, pierX + 0.92, -3.1, 2.5,
      pierX - 0.70, pierX + 0.70, -2.8, 2.2,
      0.36, 5.95,
      ECO_PAL.sandstone, true, BUCKET.MATTE
    );
    // Warm vertical accent sconce on outer pier face (+Z)
    addBox(b, pierX - 0.24, pierX + 0.24, 2.15, 3.85, 2.38, 2.54, ECO_PAL.bronzeDark, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [pierX - 0.16, 2.28, 2.56], [pierX + 0.16, 2.28, 2.56], [pierX + 0.16, 3.72, 2.56], [pierX - 0.16, 3.72, 2.56], ECO_PAL.glowWarm);

    // Outer wing decorative wood accent column
    addPillar(b, xOuter + (sx < 0 ? 0.6 : -0.9), xOuter + (sx < 0 ? 0.9 : -0.6), 0.36, 5.45, -0.65, -0.35, ECO_PAL.cedarDark, BUCKET.MATTE);
  }

  // 3) Twin Curved Glulam Timber-and-Steel Entrance Arches spanning x = -6.05..+6.05, cresting cleanly at 11.50 m
  const archSpanPts = [
    [-6.05, 5.75],
    [-4.55, 8.65],
    [-2.35, 10.60],
    [0.00,  11.24],
    [2.35,  10.60],
    [4.55,  8.65],
    [6.05,  5.75],
  ];
  const archZs = [1.40, -1.95];
  for (const az of archZs) {
    for (let i = 0; i < archSpanPts.length - 1; i++) {
      const [xA, yA] = archSpanPts[i];
      const [xB, yB] = archSpanPts[i + 1];
      // Primary laminated cedar timber arch rib (radius 0.26 m -> apex reaches 11.24 + 0.26 = 11.50 m!)
      addStrut(b, [xA, yA, az], [xB, yB, az], 0.26, ECO_PAL.cedarMid, BUCKET.MATTE);
      // Secondary lower bronze steel chord rib cleanly offset below timber arch
      addStrut(b, [xA * 0.96, yA - 0.72, az], [xB * 0.96, yB - 0.72, az], 0.10, ECO_PAL.bronzeDark, BUCKET.MATTE);
    }
  }
  // Curved timber-slat canopy purlins & structural cross-ties connecting the twin arches (z: -1.95..+1.40)
  for (let i = 1; i < archSpanPts.length - 1; i++) {
    const [ax, ay] = archSpanPts[i];
    addStrut(b, [ax, ay - 0.05, archZs[1] - 0.25], [ax, ay - 0.05, archZs[0] + 0.25], 0.13, ECO_PAL.cedarLight, BUCKET.MATTE);
    addStrut(b, [ax * 0.96, ay - 0.72, archZs[1]], [ax * 0.96, ay - 0.72, archZs[0]], 0.07, ECO_PAL.steelDark, BUCKET.MATTE);
  }
  // Curved terracotta-and-cedar roof crest canopy spanning central arch bays (indices 1..5)
  const canopyArc = archSpanPts.slice(1, 6).map(([ax, ay]) => ({ x: ax, yBot: ay - 0.22, yTop: ay + 0.04 }));
  addWaveRoofFin(b, canopyArc, -1.85, 1.30, ECO_PAL.terracotta, ECO_PAL.cedarDark, ECO_PAL.cedarLight);

  // Suspended Warm Park Entrance Lantern Garland (strictly attached to lower steel cross-ties via solid rods!)
  for (let i = 2; i <= 4; i++) {
    const [lx, ly] = archSpanPts[i];
    const hangX = lx * 0.96;
    const anchorY = ly - 0.72;
    const bulbTopY = anchorY - 0.40;
    const bulbBotY = bulbTopY - 0.44;
    // Steel hanger stem rooted cleanly into the cross-tie
    addPillar(b, hangX - 0.035, hangX + 0.035, bulbTopY, anchorY, -0.34, -0.27, ECO_PAL.steelDark, BUCKET.MATTE);
    // Solid bronze top lantern cap & bottom base frame enclosing the glowing core
    addPolyFrustum(b, { cx: hangX, cz: -0.305, y0: bulbTopY - 0.08, y1: bulbTopY + 0.04, r0: 0.26, r1: 0.10, sides: 4, hex: ECO_PAL.bronzeDark });
    addPolyFrustum(b, { cx: hangX, cz: -0.305, y0: bulbBotY, y1: bulbTopY - 0.08, r0: 0.20, r1: 0.22, sides: 4, hex: ECO_PAL.glowAmber, bucket: BUCKET.GLOW, capTop: false, capBot: false });
    addPolyFrustum(b, { cx: hangX, cz: -0.305, y0: bulbBotY - 0.07, y1: bulbBotY, r0: 0.14, r1: 0.22, sides: 4, hex: ECO_PAL.bronzeDark, capTop: false, capBot: true });
  }

  // 4) Rear Shaded Cedar Pergola Rest Shelters (aligned cleanly with coll boxes [-12,-10.5,-10.5,-8.5,4.2] & [10.5,12,-10.5,-8.5,4.2])
  for (const sx of [-1, 1]) {
    const px = sx * 11.25;
    const pz = -9.50;
    // Heavy stone-clad pergola pier column (top omitted where beam soffit meets at y = 3.65)
    addBox(b, px - 0.65, px + 0.65, 0.0, 2.20, pz - 0.80, pz + 0.80, ECO_PAL.graniteMid, BUCKET.MATTE);
    addPillar(b, px - 0.42, px + 0.42, 2.20, 3.65, pz - 0.55, pz + 0.55, ECO_PAL.cedarDark, BUCKET.MATTE);
    // Cantilevered cedar pergola roof canopy beams & shade slats (y: 3.65..4.18)
    addBox(b, px - 2.65, px + 2.65, 3.65, 3.92, pz - 1.55, pz + 1.55, ECO_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
    for (let k = -1; k <= 1; k++) {
      const sz = pz + k * 0.96;
      addBox(b, px - 2.85, px + 2.85, 3.92, 4.16, sz - 0.14, sz + 0.14, ECO_PAL.cedarLight, BUCKET.MATTE);
    }
    // Flush under-pergola luminaire housing (top: false avoids coplanar overlap at y = 3.65!) + warm light strip
    addBox(b, px - 1.45, px + 1.45, 3.53, 3.65, pz - 0.22, pz + 0.22, ECO_PAL.bronzeDark, BUCKET.MATTE, { top: false, bottom: true });
    b.pushQuad(BUCKET.GLOW, [px - 1.32, 3.51, pz - 0.16], [px + 1.32, 3.51, pz - 0.16], [px + 1.32, 3.51, pz + 0.16], [px - 1.32, 3.51, pz + 0.16], ECO_PAL.glowSoft);
    // Shaded timber park bench facing the central walkway
    addBench(b, { x: px - sx * 1.45, z: pz, y: 0.0, ry: sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, length: 2.3, style: 'timber' });
  }

  // 5) Grounded Zelkova & Pine Park Tree Planters, Unbranded Map Totems, Benches & Warm Bollards
  addAnchoredZelkova(b, { x: -14.6, z: 9.2, y: 0.0, scale: 0.94, seed: 9911 });
  addAnchoredZelkova(b, { x: 14.6, z: 9.2, y: 0.0, scale: 0.92, seed: 9923 });
  addAnchoredPine(b, { x: -15.2, z: -9.6, y: 0.0, scale: 0.86, leanX: 0.34, leanZ: -0.18, seed: 9937, withPlanter: true });
  addAnchoredPine(b, { x: 15.2, z: -9.6, y: 0.0, scale: 0.88, leanX: -0.32, leanZ: -0.20, seed: 9953, withPlanter: true });

  // Unbranded park trail-map signage totems flanking the entrance plaza
  for (const sx of [-1, 1]) {
    const tx = sx * 6.8;
    const tz = 8.4;
    addBox(b, tx - 0.85, tx + 0.85, 0.0, 0.32, tz - 0.34, tz + 0.34, ECO_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, tx - 0.72, tx - 0.58, 0.32, 2.35, tz - 0.08, tz + 0.08, ECO_PAL.cedarDark, BUCKET.MATTE);
    addPillar(b, tx + 0.58, tx + 0.72, 0.32, 2.35, tz - 0.08, tz + 0.08, ECO_PAL.cedarDark, BUCKET.MATTE);
    addBox(b, tx - 0.62, tx + 0.62, 0.95, 2.20, tz - 0.06, tz + 0.06, ECO_PAL.plasterWarm, BUCKET.MATTE);
    addBox(b, tx - 0.78, tx + 0.78, 2.20, 2.40, tz - 0.16, tz + 0.16, ECO_PAL.terracotta, BUCKET.MATTE);
  }

  addBench(b, { x: -10.4, z: 8.6, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });
  addBench(b, { x: 10.4, z: 8.6, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });

  for (const [lx, lz] of [
    [-4.8, 11.2], [4.8, 11.2], [-4.8, -11.2], [4.8, -11.2],
  ]) {
    addLampBollard(b, { x: lx, z: lz, y: 0.0, bodyHex: ECO_PAL.bronzeDark, glowHex: ECO_PAL.glowWarm });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'eco-dome': {
    id: 'shared-kr-eco-dome',
    prefix: 'kr_eco_dome',
    name: 'Korean Curved Glass Biodome and Ecological Center Archetype (한국 대형 곡면 유리 생태관 에코리움 아키타입)',
    origin: [126.71815, 36.02886],
    exR: 24,
    tcR: 28,
    near: 1600,
    pre: 320,
    ev: 620,
    emissiveNight: 1.25,
    treePrefix: '생태관 동물원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean ecological centers, ecoriums, and natural history museums with three stepped faceted elliptical steel-and-glass biodome vaults, cantilevered granite entrance canopy with soffit lighting, unoccluded recessed wetland reflecting pools with reeds and granite curbs, fossil and botanical courtyard plinths, grounded pine planters, benches, and warm pathway bollards (est, approxFacade, approxDims).',
    build: buildEcoDome,
    makeBaseColl: (h) => [
      [-16.0, 16.0, -9.5, 6.5, +h.toFixed(2)],
      [-20.5, -15.5, -6.5, 4.5, 10.50],
      [15.5, 20.5, -6.5, 4.5, 10.50],
    ],
  },
  'marine-aquarium': {
    id: 'shared-kr-marine-aquarium',
    prefix: 'kr_marine_aqua',
    name: 'Korean Coastal Marine Aquarium and Ocean Science Pavilion Archetype (한국 해안 아쿠아리움 해양과학관 아키타입)',
    origin: [129.40937, 37.0706],
    exR: 24,
    tcR: 26,
    near: 1600,
    pre: 320,
    ev: 620,
    emissiveNight: 1.30,
    treePrefix: '생태관 동물원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean coastal marine aquariums and ocean science pavilions with white aluminum-panel wave-curved upper gallery, deep-sea cobalt glass curtain wall with glowing cyan aquarium window bands, twin sculptural curved wave roof fins, octagonal ocean observatory wing, seaward timber boardwalk promenade with nautical balustrade, plaza wave sculpture, grounded coastal pines, and nautical bollards (est, approxFacade, approxDims).',
    build: buildMarineAquarium,
    makeBaseColl: (h) => [
      [-16.5, 14.5, -9.5, 5.5, +h.toFixed(2)],
      [11.0, 19.0, -7.0, 3.0, 12.50],
    ],
  },
  'regional-zoo-gate': {
    id: 'shared-kr-regional-zoo-gate',
    prefix: 'kr_zoo_gate',
    name: 'Korean Regional Park Zoo Entrance Plaza and Shelter Archetype (한국 지방 공원형 동물원 정문 광장과 쉼터 아키타입)',
    origin: [127.1436, 35.8548],
    exR: 22,
    tcR: 24,
    near: 1300,
    pre: 260,
    ev: 520,
    emissiveNight: 1.20,
    treePrefix: '생태관 동물원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional park zoos with twin curved glulam timber-and-stone entrance arches spanning a wide open walk-through central axis, symmetric ticket booths and visitor info kiosks with glowing fascia and warm suspended arch lanterns, rear shaded cedar pergola rest shelters with benches, grounded zelkova and pine park planters, unbranded trail-map signage totems, and warm bollards (est, approxFacade, approxDims).',
    build: buildRegionalZooGate,
    makeBaseColl: () => [
      [-15.5, -5.5, -5.0, 4.0, 8.50],
      [5.5, 15.5, -5.0, 4.0, 8.50],
      [-12.0, -10.5, -10.5, -8.5, 4.20],
      [10.5, 12.0, -10.5, -8.5, 4.20],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Korean Eco Centers, Marine Aquariums & Regional Zoos
// (7 eco-dome, 5 marine-aquarium, 6 regional-zoo-gate)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; brand-neutralized
// ============================================================================

const ECO_AQUARIUM_ZOO_SITES = [
  {
    id: 'eco-seocheon-ecorium',
    variant: 'eco-dome',
    name: '서천 국립생태원 에코리움',
    enName: 'National Institute of Ecology Ecorium, Seocheon',
    gu: '충남 서천군',
    enGu: 'Seocheon, Chungnam',
    lat: 36.02886,
    lon: 126.71815,
    scale: 1.05,
    ry: 0.15,
    tcLabel: '생태관 동물원 서천 국립생태원 에코리움',
  },
  {
    id: 'aqua-seocheon-mabik',
    variant: 'marine-aquarium',
    name: '서천 국립해양생물자원관',
    enName: 'National Marine Biodiversity Institute, Seocheon',
    gu: '충남 서천군',
    enGu: 'Seocheon, Chungnam',
    lat: 36.0258,
    lon: 126.6746,
    scale: 1.02,
    ry: -0.25,
    tcLabel: '생태관 동물원 서천 국립해양생물자원관',
  },
  {
    id: 'aqua-uljin-ocean-science',
    variant: 'marine-aquarium',
    name: '울진 국립해양과학관',
    enName: 'National Ocean Science Museum, Uljin',
    gu: '경북 울진군',
    enGu: 'Uljin, Gyeongbuk',
    lat: 37.0706,
    lon: 129.40937,
    scale: 1.04,
    ry: 0.4,
    tcLabel: '생태관 동물원 울진 국립해양과학관',
  },
  {
    id: 'eco-changnyeong-upo',
    variant: 'eco-dome',
    name: '창녕 우포늪생태관',
    enName: 'Upo Wetland Ecological Center, Changnyeong',
    gu: '경남 창녕군',
    enGu: 'Changnyeong, Gyeongnam',
    lat: 35.5495,
    lon: 128.41113,
    scale: 0.95,
    ry: -0.3,
    tcLabel: '생태관 동물원 창녕 우포늪생태관',
  },
  {
    id: 'eco-suncheonman-nature',
    variant: 'eco-dome',
    name: '순천만 자연생태관',
    enName: 'Suncheon Bay Eco Museum',
    gu: '전남 순천시',
    enGu: 'Suncheon, Jeonnam',
    lat: 34.8861,
    lon: 127.5089,
    scale: 1.0,
    ry: 0.2,
    tcLabel: '생태관 동물원 순천만 자연생태관',
  },
  {
    id: 'aqua-yeosu-expo',
    variant: 'marine-aquarium',
    name: '여수 엑스포 해양아쿠아리움',
    enName: 'Yeosu Expo Marine Aquarium',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7466,
    lon: 127.7478,
    scale: 1.05,
    ry: 0.55,
    tcLabel: '생태관 동물원 여수 엑스포 해양아쿠아리움',
  },
  {
    id: 'aqua-jeju-seongsan',
    variant: 'marine-aquarium',
    name: '제주 성산 해양아쿠아리움',
    enName: 'Jeju Seongsan Marine Aquarium',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.4326,
    lon: 126.9277,
    scale: 1.06,
    ry: -0.65,
    tcLabel: '생태관 동물원 제주 성산 해양아쿠아리움',
  },
  {
    id: 'aqua-busan-haeundae',
    variant: 'marine-aquarium',
    name: '부산 해운대 해양아쿠아리움 광장',
    enName: 'Busan Haeundae Marine Aquarium Plaza',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.15914,
    lon: 129.1647,
    scale: 1.02,
    ry: 0.35,
    tcLabel: '생태관 동물원 부산 해운대 해양아쿠아리움 광장',
  },
  {
    id: 'zoo-daegu-gachang',
    variant: 'regional-zoo-gate',
    name: '대구 가창 생태동물원',
    enName: 'Daegu Gachang Eco Zoo',
    gu: '대구 달성군',
    enGu: 'Dalseong, Daegu',
    lat: 35.7897,
    lon: 128.6366,
    scale: 0.98,
    ry: 0.1,
    tcLabel: '생태관 동물원 대구 가창 생태동물원',
  },
  {
    id: 'zoo-daejeon-bomunsan',
    variant: 'regional-zoo-gate',
    name: '대전 보문산 동물원 광장',
    enName: 'Daejeon Bomunsan Zoo Plaza',
    gu: '대전 중구',
    enGu: 'Jung-gu, Daejeon',
    lat: 36.2886,
    lon: 127.3976,
    scale: 1.04,
    ry: -0.2,
    tcLabel: '생태관 동물원 대전 보문산 동물원 광장',
  },
  {
    id: 'zoo-gwangju-uchi',
    variant: 'regional-zoo-gate',
    name: '광주 우치공원 동물원',
    enName: 'Gwangju Uchi Park Zoo',
    gu: '광주 북구',
    enGu: 'Buk-gu, Gwangju',
    lat: 35.22322,
    lon: 126.88969,
    scale: 1.0,
    ry: 0.45,
    tcLabel: '생태관 동물원 광주 우치공원 동물원',
  },
  {
    id: 'zoo-jeonju-park',
    variant: 'regional-zoo-gate',
    name: '전주 동물원',
    enName: 'Jeonju Zoo',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8548,
    lon: 127.1436,
    scale: 1.0,
    ry: -0.15,
    tcLabel: '생태관 동물원 전주 동물원',
  },
  {
    id: 'zoo-cheongju-park',
    variant: 'regional-zoo-gate',
    name: '청주 동물원',
    enName: 'Cheongju Zoo',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.65394,
    lon: 127.5236,
    scale: 0.98,
    ry: 0.3,
    tcLabel: '생태관 동물원 청주 동물원',
  },
  {
    id: 'eco-ulsan-grandpark',
    variant: 'eco-dome',
    name: '울산 대공원 생태관',
    enName: 'Ulsan Grand Park Ecological Hall',
    gu: '울산 남구',
    enGu: 'Nam-gu, Ulsan',
    lat: 35.52688,
    lon: 129.28055,
    scale: 0.98,
    ry: -0.45,
    tcLabel: '생태관 동물원 울산 대공원 생태관',
  },
  {
    id: 'zoo-jinju-jinyangho',
    variant: 'regional-zoo-gate',
    name: '진주 진양호 동물원',
    enName: 'Jinju Jinyangho Zoo',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.17394,
    lon: 128.03541,
    scale: 0.96,
    ry: 0.6,
    tcLabel: '생태관 동물원 진주 진양호 동물원',
  },
  {
    id: 'eco-taebaek-paleozoic',
    variant: 'eco-dome',
    name: '태백 고생대자연사박물관',
    enName: 'Taebaek Paleozoic Natural History Museum',
    gu: '강원 태백시',
    enGu: 'Taebaek, Gangwon',
    lat: 37.09276,
    lon: 129.03686,
    scale: 0.96,
    ry: -0.35,
    tcLabel: '생태관 동물원 태백 고생대자연사박물관',
  },
  {
    id: 'eco-goseong-dinosaur',
    variant: 'eco-dome',
    name: '고성 공룡박물관',
    enName: 'Goseong Dinosaur Museum',
    gu: '경남 고성군',
    enGu: 'Goseong, Gyeongnam',
    lat: 34.90984,
    lon: 128.15396,
    scale: 1.02,
    ry: 0.5,
    tcLabel: '생태관 동물원 고성 공룡박물관',
  },
  {
    id: 'eco-haenam-dinosaur',
    variant: 'eco-dome',
    name: '해남 공룡박물관',
    enName: 'Haenam Dinosaur Museum',
    gu: '전남 해남군',
    enGu: 'Haenam, Jeonnam',
    lat: 34.6245,
    lon: 126.45463,
    scale: 1.02,
    ry: -0.5,
    tcLabel: '생태관 동물원 해남 공룡박물관',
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
  const ownIds = new Set(ECO_AQUARIUM_ZOO_SITES.map(s => s.id));
  const ownNames = new Set(ECO_AQUARIUM_ZOO_SITES.map(s => s.name));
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
  for (const s of ECO_AQUARIUM_ZOO_SITES) {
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
      category: 'eco-aquarium-zoo',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/eco-aquariums-zoos.json');
  const catalogDoc = {
    catalog: 'reusable-kr-eco-aquariums-zoos',
    batch: 'reusable-kr-eco-aquariums-zoos',
    testFile: 'tests/reusable-kr-eco-aquariums-zoos.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-eco-aquariums-zoos] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-eco-aquariums-zoos] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/eco-aquariums-zoos.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
