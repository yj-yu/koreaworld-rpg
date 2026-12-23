// Generator for 3 reusable Korean Expressway Tollgate / Hi-Pass Plaza GLB archetypes
// plus a declarative 18-site placement catalog (outside Seoul 25-gu chunks).
// Produces:
//   - public/models/heroes/shared-kr-tollgate-mainline.glb
//   - public/models/heroes/shared-kr-tollgate-hanok.glb
//   - public/models/heroes/shared-kr-tollgate-ic.glb
//   - contributions/assets/shared-kr-tollgate-{mainline,hanok,ic}.json
//   - scripts/regional-landmarks/reusable/tollgates.json
//
// Drive-through geometry guarantee:
//   Highway runs along local Z axis; canopy spans across local X axis.
//   Central carriageway (|x| < 14 m for mainline/hanok, |x| < 10.5 m for IC)
//   is completely open below y = 5.5 m with zero solid walls and zero colliders.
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
  addEntasisPillar,
  addStrut,
  addPaljakRoof,
  addStoneLantern,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_tollgates';

// ============================================================================
// Shared Korean Expressway Architectural Palette (2 Draw Calls: Matte + Glow)
// ============================================================================

const TOLL_PAL = Object.freeze({
  concreteLight: '#d2d4d6',
  concreteMid: '#aeb3b8',
  concreteDark: '#7a8088',
  concreteSkirt: '#646970',
  curbLight: '#c4c7ca',
  curbDark: '#52575e',
  steelDark: '#2c343f',
  steelMid: '#55606e',
  steelSilver: '#cfd6de',
  canopyWhite: '#eceff2',
  canopyShade: '#d5dce3',
  soffitLight: '#dce2e8',
  soffitRib: '#495360',
  exBlue: '#1c5aa6',
  exBlueDark: '#133d73',
  exBlueBright: '#2a72c8',
  exNavy: '#192f4d',
  glassDeep: '#1d3448',
  glassBlue: '#2a4d6d',
  hazardYellow: '#e0b024',
  hazardBlack: '#22262b',
  signDark: '#1c232c',
  signBorder: '#8c96a2',
  bollardOrange: '#d45a28',
  bollardWhite: '#eceef0',
  hipassCyan: '#3ad0ff',
  openGreen: '#3ee87c',
  glowWarm: '#fce29c',
  glowCool: '#d8f2ff',
  glowWhite: '#f4f8ff',
});

// ============================================================================
// Shared Structural & Architectural Helpers
// ============================================================================

/**
 * Add a multi-segment arched beam / wave fin spanning across X at fixed Z.
 * Keeps every vertex strictly above y >= 5.8 m so drive-through clearance is intact.
 */
function addArchedFin(b, {
  x0, x1, zCenter, halfThickZ = 0.28,
  yBotFn, yTopFn, segs = 16,
  sideHex = TOLL_PAL.canopyWhite,
  topHex = TOLL_PAL.steelSilver,
  botHex = TOLL_PAL.canopyShade,
  bucket = BUCKET.MATTE,
} = {}) {
  const za = zCenter - halfThickZ;
  const zb = zCenter + halfThickZ;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const xa = x0 + (x1 - x0) * t0;
    const xb = x0 + (x1 - x0) * t1;
    const yb0 = yBotFn(xa, t0), yt0 = yTopFn(xa, t0);
    const yb1 = yBotFn(xb, t1), yt1 = yTopFn(xb, t1);
    // +Z side
    b.pushQuad(bucket, [xa, yb0, zb], [xb, yb1, zb], [xb, yt1, zb], [xa, yt0, zb], sideHex);
    // -Z side
    b.pushQuad(bucket, [xb, yb1, za], [xa, yb0, za], [xa, yt0, za], [xb, yt1, za], sideHex);
    // Top cap
    b.pushQuad(bucket, [xa, yt0, zb], [xb, yt1, zb], [xb, yt1, za], [xa, yt0, za], topHex);
    // Bottom soffit
    b.pushQuad(bucket, [xa, yb0, za], [xb, yb1, za], [xb, yb1, zb], [xa, yb0, zb], botHex);
  }
  // End caps at x0 and x1
  const ybL = yBotFn(x0, 0), ytL = yTopFn(x0, 0);
  const ybR = yBotFn(x1, 1), ytR = yTopFn(x1, 1);
  b.pushQuad(bucket, [x0, ybL, za], [x0, ybL, zb], [x0, ytL, zb], [x0, ytL, za], sideHex);
  b.pushQuad(bucket, [x1, ybR, zb], [x1, ybR, za], [x1, ytR, za], [x1, ytR, zb], sideHex);
}

/**
 * Add an overhead lane status indicator housing on both +Z and -Z canopy faces.
 * Always positioned at y >= 5.55 m to preserve >= 5.5 m vertical clearance.
 */
function addOverheadLaneSignals(b, {
  lanes,
  zFront,
  yBot = 5.62,
  yTop = 6.48,
  housingW = 2.6,
  frameHex = TOLL_PAL.signDark,
} = {}) {
  for (const lane of lanes) {
    const cx = lane.x;
    const isHipass = lane.type === 'hipass';
    const ledHex = isHipass ? TOLL_PAL.hipassCyan : TOLL_PAL.openGreen;
    const accentHex = isHipass ? TOLL_PAL.exBlueBright : '#228b4c';
    const hw = housingW * 0.5;
    for (const sz of [-1, 1]) {
      const zFace = sz * zFront;
      const zOut = sz * (zFront + 0.24);
      const zGlow = sz * (zFront + 0.26);
      // Dark aluminum signal bezel box
      addBox(b, cx - hw, cx + hw, yBot, yTop, Math.min(zFace, zOut), Math.max(zFace, zOut), frameHex, BUCKET.MATTE, { bottom: true });
      // Colored header band
      const hY0 = yTop - 0.24;
      const hY1 = yTop - 0.05;
      // Glowing LED strip / lane icon panel
      const gY0 = yBot + 0.14;
      const gY1 = yTop - 0.30;
      if (sz > 0) {
        b.pushQuad(BUCKET.MATTE, [cx - hw + 0.08, hY0, zGlow - 0.01], [cx + hw - 0.08, hY0, zGlow - 0.01], [cx + hw - 0.08, hY1, zGlow - 0.01], [cx - hw + 0.08, hY1, zGlow - 0.01], accentHex);
        b.pushQuad(BUCKET.GLOW, [cx - hw + 0.22, gY0, zGlow], [cx + hw - 0.22, gY0, zGlow], [cx + hw - 0.22, gY1, zGlow], [cx - hw + 0.22, gY1, zGlow], ledHex);
        // Subtle glowing downward arrow chevron
        b.pushTri(BUCKET.GLOW, [cx - 0.42, gY0 + 0.28, zGlow + 0.02], [cx + 0.42, gY0 + 0.28, zGlow + 0.02], [cx, gY0 + 0.04, zGlow + 0.02], TOLL_PAL.glowWhite);
      } else {
        b.pushQuad(BUCKET.MATTE, [cx + hw - 0.08, hY0, zGlow + 0.01], [cx - hw + 0.08, hY0, zGlow + 0.01], [cx - hw + 0.08, hY1, zGlow + 0.01], [cx + hw - 0.08, hY1, zGlow + 0.01], accentHex);
        b.pushQuad(BUCKET.GLOW, [cx + hw - 0.22, gY0, zGlow], [cx - hw + 0.22, gY0, zGlow], [cx - hw + 0.22, gY1, zGlow], [cx + hw - 0.22, gY1, zGlow], ledHex);
        b.pushTri(BUCKET.GLOW, [cx + 0.42, gY0 + 0.28, zGlow - 0.02], [cx - 0.42, gY0 + 0.28, zGlow - 0.02], [cx, gY0 + 0.04, zGlow - 0.02], TOLL_PAL.glowWhite);
      }
    }
  }
}

/**
 * Flush architectural curtain wall with mullions, spandrels, and warm lit office bays.
 */
function addOfficeCurtainWall(b, {
  u0, u1, y0, y1, coord,
  face = '+z',
  bays = 4,
  floors = 2,
  mullionHex = TOLL_PAL.steelDark,
  spandrelHex = TOLL_PAL.concreteMid,
  glassHex = TOLL_PAL.glassBlue,
  glowHex = TOLL_PAL.glowWarm,
  litMask = null,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pt = (u, vy, d) => (isZ ? [u, vy, coord + sign * d] : [coord + sign * d, vy, u]);
  const pushQ = (ua, va, ub, vb, d, hex, bucket) => {
    const p0 = pt(ua, va, d), p1 = pt(ub, va, d), p2 = pt(ub, vb, d), p3 = pt(ua, vb, d);
    if ((isZ && sign > 0) || (!isZ && sign < 0)) b.pushQuad(bucket, p0, p1, p2, p3, hex);
    else b.pushQuad(bucket, p1, p0, p3, p2, hex);
  };

  pushQ(u0, y0, u1, y1, 0.04, glassHex, BUCKET.MATTE);

  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    const spH = f === 0 ? 0.16 : floorH * 0.24;
    const gBot = fy0 + spH + 0.08;
    const gTop = fy1 - 0.16;
    if (f > 0) pushQ(u0, fy0, u1, fy0 + spH, 0.08, spandrelHex, BUCKET.MATTE);
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i) : (f === 0 || (i + f) % 2 === 0);
      if (lit && gTop > gBot + 0.12) {
        pushQ(u0 + i * bayW + 0.12, gBot, u0 + (i + 1) * bayW - 0.12, gTop, 0.065, glowHex, BUCKET.GLOW);
      }
    }
  }

  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushQ(mu - 0.06, y0, mu + 0.06, y1, 0.10, mullionHex, BUCKET.MATTE);
  }
}

/**
 * Add striped yellow-and-black highway crash attenuator cushion at island nose.
 */
function addCrashCushion(b, cx, zBase, dirZ, width = 1.6, length = 1.8) {
  const segs = 2;
  for (let i = 0; i < segs; i++) {
    const f0 = i / segs;
    const f1 = (i + 1) / segs;
    const hw0 = width * 0.5 * (1 - f0 * 0.32);
    const hw1 = width * 0.5 * (1 - f1 * 0.32);
    const za = zBase + dirZ * (f0 * length);
    const zb = zBase + dirZ * (f1 * length);
    const hex = i % 2 === 0 ? TOLL_PAL.hazardYellow : TOLL_PAL.hazardBlack;
    addTaperedBox(
      b,
      cx - hw0, cx + hw0, Math.min(za, zb), Math.max(za, zb),
      cx - hw1, cx + hw1, Math.min(za, zb), Math.max(za, zb),
      0.0, 0.92 - f0 * 0.14, hex, true, BUCKET.MATTE
    );
  }
}

/**
 * Add an outer safety bollard (strictly outside central carriageway).
 */
function addSafetyBollard(b, x, z, yBase = 0.0) {
  addPolyFrustum(b, { cx: x, cz: z, y0: yBase, y1: yBase + 0.72, r0: 0.11, r1: 0.10, sides: 6, hex: TOLL_PAL.bollardOrange });
  addPolyFrustum(b, { cx: x, cz: z, y0: yBase + 0.72, y1: yBase + 0.92, r0: 0.10, r1: 0.09, sides: 6, hex: TOLL_PAL.bollardWhite });
}

/**
 * Add an outer toll plaza floodlight pole (strictly outside central carriageway).
 */
function addPlazaLightPole(b, x, z, h = 9.2, armDirX = 0) {
  addPolyFrustum(b, { cx: x, cz: z, y0: 0.0, y1: 0.45, r0: 0.24, r1: 0.18, sides: 6, hex: TOLL_PAL.concreteDark });
  addPolyFrustum(b, { cx: x, cz: z, y0: 0.45, y1: h, r0: 0.12, r1: 0.08, sides: 6, hex: TOLL_PAL.steelMid });
  const lx = x + armDirX * 1.1;
  addBox(b, Math.min(x, lx) - 0.08, Math.max(x, lx) + 0.08, h - 0.12, h + 0.06, z - 0.12, z + 0.12, TOLL_PAL.steelDark, BUCKET.MATTE);
  addBox(b, lx - 0.36, lx + 0.36, h - 0.22, h - 0.08, z - 0.24, z + 0.24, TOLL_PAL.glowCool, BUCKET.GLOW, { bottom: true });
}

/**
 * Add a glazed outer toll attendant booth on the side island (outside main highway).
 */
function addOuterAttendantBooth(b, {
  x0, x1, z0, z1, yBase = 0.35, h = 3.1,
  wallHex = TOLL_PAL.canopyWhite,
  trimHex = TOLL_PAL.exBlue,
  roofHex = TOLL_PAL.steelDark,
} = {}) {
  const yTop = yBase + h;
  const ySill = yBase + 1.05;
  const yLint = yTop - 0.42;
  // Lower insulated body
  addBox(b, x0, x1, yBase, ySill, z0, z1, wallHex, BUCKET.MATTE);
  // Corner steel posts
  const pw = 0.18;
  for (const px of [x0, x1 - pw]) {
    for (const pz of [z0, z1 - pw]) {
      addBox(b, px, px + pw, ySill, yLint, pz, pz + pw, TOLL_PAL.steelDark, BUCKET.MATTE);
    }
  }
  // Recessed warm illuminated booth glazing on all 4 sides
  addBox(b, x0 + 0.12, x1 - 0.12, ySill + 0.06, yLint - 0.04, z0 + 0.12, z1 - 0.12, TOLL_PAL.glowWarm, BUCKET.GLOW);
  // Roof fascia & overhanging cap
  addBox(b, x0 - 0.22, x1 + 0.22, yLint, yTop - 0.14, z0 - 0.22, z1 + 0.22, trimHex, BUCKET.MATTE, { bottom: true });
  addBox(b, x0 - 0.28, x1 + 0.28, yTop - 0.14, yTop + 0.08, z0 - 0.28, z1 + 0.28, roofHex, BUCKET.MATTE, { bottom: true });
}

// ============================================================================
// Archetype 1: Korean Mainline Expressway Tollgate (한국 본선 대형 고속도로 요금소)
// Span ~48 m x 16 m, height 12.5 m, deep outer skirt -5.5 m, open center |x| < 14 m
// ============================================================================

function buildMainlineTollgate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.52, metal: 0.18 },
    emissive: [0.42, 0.80, 0.96],
    seed: 7101,
  });

  // 1) Deep outer concrete foundation skirts ONLY under outer wings (|x| >= 14.6 m).
  //    Central highway |x| < 14.6 m stays 100% open at y = 0 for flush road drive-through.
  addBox(b, -23.6, -14.6, -5.5, 0.0, -7.8, 7.8, TOLL_PAL.concreteSkirt, BUCKET.MATTE);
  addBox(b, 14.6, 24.0, -5.5, 0.0, -7.8, 7.8, TOLL_PAL.concreteSkirt, BUCKET.MATTE);

  // 2) Raised outer safety islands & crash attenuator cushions (|x| >= 14.6 m).
  addBox(b, -23.4, -14.6, 0.0, 0.36, -7.4, 7.4, TOLL_PAL.curbLight, BUCKET.MATTE);
  addBox(b, 14.6, 23.8, 0.0, 0.36, -7.4, 7.4, TOLL_PAL.curbLight, BUCKET.MATTE);
  // Concrete safety Jersey barriers along inner curb face at |x| = 14.7..15.1
  for (const sx of [-1, 1]) {
    const bx0 = sx < 0 ? -15.1 : 14.7;
    const bx1 = sx < 0 ? -14.7 : 15.1;
    addTaperedBox(b, bx0, bx1, -7.2, 7.2, bx0 + 0.08, bx1 - 0.08, -7.0, 7.0, 0.36, 1.12, TOLL_PAL.concreteLight, true, BUCKET.MATTE);
    addCrashCushion(b, sx * 15.3, 7.3, 1, 1.5, 1.5);
    addCrashCushion(b, sx * 15.3, -7.3, -1, 1.5, 1.5);
  }

  // 3) Sculpted outer pylon columns & inclined structural V-struts (|x| >= 15.2 m).
  const pylonCoords = [
    [-15.8, -5.2], [-15.8, 0.0], [-15.8, 5.2],
    [-21.2, -5.0], [-21.2, 5.0],
    [15.8, -5.2], [15.8, 0.0], [15.8, 5.2],
  ];
  for (const [px, pz] of pylonCoords) {
    // Tapered precast concrete pedestal
    addTaperedBox(b, px - 0.68, px + 0.68, pz - 0.68, pz + 0.68, px - 0.52, px + 0.52, pz - 0.52, pz + 0.52, 0.36, 2.4, TOLL_PAL.concreteMid, true, BUCKET.MATTE);
    // Steel upper column shaft up to canopy deck (y = 5.95 m)
    addPolyFrustum(b, { cx: px, cz: pz, y0: 2.4, y1: 6.05, r0: 0.46, r1: 0.42, sides: 6, hex: TOLL_PAL.canopyWhite, altHex: TOLL_PAL.steelSilver });
    // Blue architectural collar ring
    addBox(b, px - 0.58, px + 0.58, 5.45, 5.95, pz - 0.58, pz + 0.58, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
  }
  // Inclined diagonal steel struts fanning outward toward canopy (all outside |x| >= 14.5 m!)
  for (const pz of [-5.2, 5.2]) {
    addStrut(b, [-15.8, 3.2, pz], [-14.5, 6.0, pz], 0.22, TOLL_PAL.steelMid);
    addStrut(b, [-15.8, 3.2, pz], [-18.2, 6.0, pz], 0.22, TOLL_PAL.steelMid);
    addStrut(b, [15.8, 3.2, pz], [14.5, 6.0, pz], 0.22, TOLL_PAL.steelMid);
    addStrut(b, [15.8, 3.2, pz], [18.2, 6.0, pz], 0.22, TOLL_PAL.steelMid);
  }

  // 4) Left outer toll attendant booth & service shelter (x = -20.2 .. -17.0).
  addOuterAttendantBooth(b, {
    x0: -20.0, x1: -17.2, z0: -3.2, z1: 3.2, yBase: 0.36, h: 3.2,
    wallHex: TOLL_PAL.canopyWhite, trimHex: TOLL_PAL.exBlue, roofHex: TOLL_PAL.steelDark,
  });
  // Outer safety bollards on left apron
  for (const bz of [-5.8, 5.8]) {
    addSafetyBollard(b, -22.6, bz, 0.36);
  }

  // 5) Right 2-Story Tollgate Operations Office Building (x = +17.2 .. +23.8, z = -6.8 .. +6.8, y = 0.36 .. 8.8 m).
  addBox(b, 17.2, 23.8, 0.36, 7.6, -6.6, 6.6, TOLL_PAL.concreteLight, BUCKET.MATTE);
  // Dark precast stone ground plinth trim
  addBox(b, 17.05, 23.95, 0.36, 1.35, -6.75, 6.75, TOLL_PAL.concreteDark, BUCKET.MATTE);
  // Blue corporate cornice band wrapping office roof
  addBox(b, 17.0, 24.0, 7.4, 8.15, -6.8, 6.8, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
  // Roof parapet & mechanical penthouse
  addBox(b, 17.4, 23.6, 8.15, 8.55, -6.4, 6.4, TOLL_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, 18.6, 22.8, 8.55, 9.65, -3.2, 3.2, TOLL_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, 18.45, 22.95, 9.55, 9.8, -3.35, 3.35, TOLL_PAL.steelDark, BUCKET.MATTE);
  // Tall slender communications mast on outer roof corner
  addPolyFrustum(b, { cx: 22.4, cz: -2.4, y0: 9.65, y1: 12.1, r0: 0.14, r1: 0.05, sides: 6, hex: TOLL_PAL.steelSilver });
  // Warm evening curtain-wall office windows on +Z, -Z, and +X faces
  addOfficeCurtainWall(b, { u0: 17.8, u1: 23.2, y0: 1.4, y1: 7.2, coord: 6.6, face: '+z', bays: 3, floors: 2 });
  addOfficeCurtainWall(b, { u0: 17.8, u1: 23.2, y0: 1.4, y1: 7.2, coord: -6.6, face: '-z', bays: 3, floors: 2 });
  addOfficeCurtainWall(b, { u0: -5.6, u1: 5.6, y0: 1.4, y1: 7.2, coord: 23.8, face: '+x', bays: 4, floors: 2 });

  // 6) Sweeping Curved White-and-Blue Mainline Expressway Canopy (x = -23.6 .. +23.6, z = -7.6 .. +7.6, y = 5.85 .. 12.50 m).
  //    Main structural flat soffit deck above y = 5.85 m (gives >= 5.80 m clean tunnel height!).
  addBox(b, -23.4, 23.4, 5.85, 6.22, -7.4, 7.4, TOLL_PAL.soffitLight, BUCKET.MATTE, { bottom: true });
  // Bold Korean Expressway white-and-cobalt perimeter fascia wrapping all 4 edges
  addBox(b, -23.8, 23.8, 6.18, 7.12, -7.65, 7.65, TOLL_PAL.canopyWhite, BUCKET.MATTE, { bottom: true });
  addBox(b, -23.95, 23.95, 6.32, 6.94, -7.75, 7.75, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
  // Upper silver drip edge trim
  addBox(b, -23.7, 23.7, 7.10, 7.34, -7.6, 7.6, TOLL_PAL.steelSilver, BUCKET.MATTE);

  // Underside space-frame structural transverse ribs & recessed linear canopy ceiling downlights
  for (let ix = -18; ix <= 18; ix += 6) {
    addBox(b, ix - 0.16, ix + 0.16, 5.74, 5.88, -7.1, 7.1, TOLL_PAL.soffitRib, BUCKET.MATTE, { bottom: true });
  }
  const laneCenters = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];
  for (const lx of laneCenters) {
    // Recessed cool-white ceiling light bar along each drive-through lane
    addBox(b, lx - 0.32, lx + 0.32, 5.78, 5.86, -5.8, 5.8, TOLL_PAL.glowWhite, BUCKET.GLOW, { bottom: true });
  }

  // Sculpted Wave-Arch Roof Fins (5 sweeping curved steel arches peaking at y = 12.50 m)
  const waveZPositions = [-6.4, -3.2, 0.0, 3.2, 6.4];
  for (let wi = 0; wi < waveZPositions.length; wi++) {
    const wz = waveZPositions[wi];
    const zWeight = 1 - Math.pow(Math.abs(wz) / 7.2, 2) * 0.22;
    const isOuter = wi === 0 || wi === waveZPositions.length - 1;
    addArchedFin(b, {
      x0: -22.6,
      x1: 22.6,
      zCenter: wz,
      halfThickZ: isOuter ? 0.36 : 0.26,
      segs: 10,
      yBotFn: (x) => {
        const u = x / 22.6;
        return 7.25 + Math.max(0, 1 - u * u) * 2.2 * zWeight;
      },
      yTopFn: (x) => {
        const u = x / 22.6;
        // Graceful Korean expressway twin-shoulder wave peaking at 12.50 m at center
        const arch = Math.pow(Math.max(0, 1 - u * u), 0.78);
        const crest = 1.0 + 0.14 * Math.cos(u * Math.PI * 2);
        return 7.75 + 4.16 * arch * crest * zWeight;
      },
      sideHex: isOuter ? TOLL_PAL.exBlue : TOLL_PAL.canopyWhite,
      topHex: isOuter ? TOLL_PAL.exBlueBright : TOLL_PAL.steelSilver,
      botHex: TOLL_PAL.canopyShade,
    });
  }
  // Curved longitudinal sky-ribs / roof deck membranes tying the wave arches together
  const deckXs = [-18, -12, -6, 0, 6, 12, 18];
  for (let i = 0; i < deckXs.length - 1; i++) {
    const xa = deckXs[i], xb = deckXs[i + 1];
    const ua = xa / 22.6, ub = xb / 22.6;
    const ya = 7.45 + 3.25 * Math.pow(Math.max(0, 1 - ua * ua), 0.85);
    const yb = 7.45 + 3.25 * Math.pow(Math.max(0, 1 - ub * ub), 0.85);
    const hex = i % 2 === 0 ? TOLL_PAL.canopyWhite : TOLL_PAL.canopyShade;
    b.pushQuad(BUCKET.MATTE, [xa, ya, 6.4], [xb, yb, 6.4], [xb, yb, -6.4], [xa, ya, -6.4], hex);
  }
  // Central luminous arch header plaque on +Z and -Z faces (no brand logo, pure architectural light bar)
  for (const sz of [-1, 1]) {
    const z0 = sz > 0 ? 7.75 : -8.02;
    const z1 = sz > 0 ? 8.02 : -7.75;
    addBox(b, -8.2, 8.2, 7.12, 8.32, z0, z1, TOLL_PAL.exNavy, BUCKET.MATTE, { bottom: true });
    const zg = sz > 0 ? 8.04 : -8.04;
    if (sz > 0) {
      b.pushQuad(BUCKET.GLOW, [-7.6, 7.32, zg], [7.6, 7.32, zg], [7.6, 8.12, zg], [-7.6, 8.12, zg], TOLL_PAL.glowCool);
    } else {
      b.pushQuad(BUCKET.GLOW, [7.6, 7.32, zg], [-7.6, 7.32, zg], [-7.6, 8.12, zg], [7.6, 8.12, zg], TOLL_PAL.glowCool);
    }
  }

  // 7) Overhead Hi-Pass (center 4 lanes) & Open-Lane (outer 2 lanes) LED indicators on +Z and -Z faces.
  addOverheadLaneSignals(b, {
    lanes: [
      { x: -10.5, type: 'open' },
      { x: -6.3, type: 'hipass' },
      { x: -2.1, type: 'hipass' },
      { x: 2.1, type: 'hipass' },
      { x: 6.3, type: 'hipass' },
      { x: 10.5, type: 'open' },
    ],
    zFront: 7.76,
    yBot: 5.62,
    yTop: 6.46,
    housingW: 2.7,
  });

  // 8) Outer plaza floodlight poles on the far corners (|x| = 22.8 m).
  addPlazaLightPole(b, -22.8, 6.8, 9.6, 1);
  addPlazaLightPole(b, -22.8, -6.8, 9.6, 1);

  return b;
}

// ============================================================================
// Archetype 2: Traditional Korean Giwa-Roof Expressway Tollgate (전통 기와지붕형)
// Gyeongju, Jeonju, Andong, Gongju, Suncheon heritage style
// Span ~44 m x 16 m, height 13.5 m, deep outer skirt -5.5 m, open center |x| < 14 m
// ============================================================================

function buildHanokTollgate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.06 },
    emissive: [0.82, 0.72, 0.44],
    seed: 7202,
  });

  // 1) Deep granite masonry foundation skirts ONLY under outer flanking piers & pavilion (|x| >= 14.5 m).
  addBox(b, -21.4, -14.5, -5.5, 0.0, -7.8, 7.8, PALETTE.graniteFooting, BUCKET.MATTE);
  addBox(b, 14.5, 22.0, -5.5, 0.0, -7.8, 7.8, PALETTE.graniteFooting, BUCKET.MATTE);

  // 2) Stepped granite safety island plinths & crash cushions (|x| >= 14.5 m).
  addBox(b, -21.2, -14.5, 0.0, 0.42, -7.4, 7.4, PALETTE.graniteMid, BUCKET.MATTE);
  addBox(b, 14.5, 21.8, 0.0, 0.42, -7.4, 7.4, PALETTE.graniteMid, BUCKET.MATTE);
  // Traditional dressed granite curb rail along inner edge (|x| = 14.6..15.1)
  for (const sx of [-1, 1]) {
    const bx0 = sx < 0 ? -15.2 : 14.6;
    const bx1 = sx < 0 ? -14.6 : 15.2;
    addTaperedBox(b, bx0, bx1, -7.1, 7.1, bx0 + 0.08, bx1 - 0.08, -6.9, 6.9, 0.42, 1.25, PALETTE.graniteLight, true, BUCKET.MATTE);
    addCrashCushion(b, sx * 15.3, 7.2, 1, 1.4, 1.4);
    addCrashCushion(b, sx * 15.3, -7.2, -1, 1.4, 1.4);
  }

  // 3) Paired Crimson-Lacquered Korean Gate Columns on Granite Cornerstones (|x| >= 15.4 m).
  const pillarCoords = [
    [-18.4, -4.6], [-18.4, 4.6],
    [-15.6, -4.6], [-15.6, 4.6],
    [15.6, -4.6], [15.6, 4.6],
  ];
  for (const [px, pz] of pillarCoords) {
    // Carved granite pedestal (choseok)
    addTaperedBox(b, px - 0.58, px + 0.58, pz - 0.58, pz + 0.58, px - 0.46, px + 0.46, pz - 0.46, pz + 0.46, 0.42, 1.35, PALETTE.graniteLight, true, BUCKET.MATTE);
    // Crimson wooden column with subtle entasis rising to architrave at y = 6.25 m
    addEntasisPillar(b, px, pz, 1.35, 6.25, 0.38, 0.41, 0.35, PALETTE.crimson, 6);
    // Celadon dancheong capital block (judu)
    addBox(b, px - 0.48, px + 0.48, 5.95, 6.32, pz - 0.48, pz + 0.48, PALETTE.celadon, BUCKET.MATTE, { bottom: true });
  }
  // Timber cross-ties between paired outer columns (strictly outside |x| >= 15.2 m!)
  for (const pz of [-4.6, 4.6]) {
    addBox(b, -18.8, -15.2, 5.2, 5.75, pz - 0.24, pz + 0.24, PALETTE.walnut, BUCKET.MATTE, { bottom: true });
    addBox(b, 15.2, 18.8, 5.2, 5.75, pz - 0.24, pz + 0.24, PALETTE.walnut, BUCKET.MATTE, { bottom: true });
  }

  // 4) Full-Span Dancheong Timber Architrave & Coffered Soffit Ceiling (x = -20.2 .. +20.2, y = 5.82 .. 6.82 m).
  //    Strictly above y = 5.80 m so central highway |x| < 14 m has >= 5.8 m clearance!
  addBox(b, -19.8, 19.8, 5.85, 6.22, -6.4, 6.4, PALETTE.walnut, BUCKET.MATTE, { bottom: true });
  // Celadon & ochre dancheong frieze band along +Z, -Z, +X, -X
  addBox(b, -20.1, 20.1, 6.18, 6.58, -6.65, 6.65, PALETTE.celadon, BUCKET.MATTE, { bottom: true });
  addBox(b, -20.2, 20.2, 6.52, 6.76, -6.75, 6.75, PALETTE.crimson, BUCKET.MATTE, { bottom: true });
  addBox(b, -19.9, 19.9, 6.74, 6.92, -6.55, 6.55, PALETTE.ochre, BUCKET.MATTE);

  // Carved gongpo bracket sets rhythmically spaced under the eaves on +Z and -Z
  for (let bx = -18.0; bx <= 18.0; bx += 6.0) {
    for (const sz of [-1, 1]) {
      const bz0 = sz > 0 ? 6.5 : -7.15;
      const bz1 = sz > 0 ? 7.15 : -6.5;
      addBox(b, bx - 0.28, bx + 0.28, 6.28, 6.74, bz0, bz1, PALETTE.ochre, BUCKET.MATTE, { bottom: true });
    }
  }

  // Coffered timber ceiling ribs and recessed warm downlights across the 6 lanes
  for (let ix = -15; ix <= 15; ix += 5) {
    addBox(b, ix - 0.16, ix + 0.16, 5.76, 5.88, -6.2, 6.2, PALETTE.crimson, BUCKET.MATTE, { bottom: true });
  }
  const laneCenters = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];
  for (const lx of laneCenters) {
    addBox(b, lx - 0.28, lx + 0.28, 5.78, 5.86, -5.0, 5.0, PALETTE.glowWarm, BUCKET.GLOW, { bottom: true });
  }

  // 5) Stately Sweeping Dark-Giwa Korean Hip-and-Gable Roof (팔작지붕, y = 6.7 .. 13.50 m).
  addPaljakRoof(b, {
    cx: 0,
    cz: 0,
    eaveX: 21.8,
    eaveZ: 7.9,
    ridgeX: 14.6,
    eaveH: 6.72,
    ridgeH: 12.55,
    topH: 13.50,
    eaveLift: 0.64,
    ridgeLift: 0.26,
    xSegs: 6,
    zSegs: 3,
    gableSplit: 0.44,
    glowHex: PALETTE.glowWarm,
    addGlow: true,
    gableHex: PALETTE.plaster,
    tileHexA: PALETTE.giwaDark,
    tileHexB: PALETTE.giwaMid,
  });

  // Central traditional Korean signboard plaque framed in dark wood on +Z and -Z
  for (const sz of [-1, 1]) {
    const z0 = sz > 0 ? 6.85 : -7.18;
    const z1 = sz > 0 ? 7.18 : -6.85;
    addBox(b, -4.6, 4.6, 6.52, 7.68, z0, z1, PALETTE.walnut, BUCKET.MATTE, { bottom: true });
    const zg = sz > 0 ? 7.22 : -7.22;
    if (sz > 0) {
      b.pushQuad(BUCKET.GLOW, [-4.0, 6.78, zg], [4.0, 6.78, zg], [4.0, 7.42, zg], [-4.0, 7.42, zg], PALETTE.glowWarm);
    } else {
      b.pushQuad(BUCKET.GLOW, [4.0, 6.78, zg], [-4.0, 6.78, zg], [-4.0, 7.42, zg], [4.0, 7.42, zg], PALETTE.glowWarm);
    }
  }

  // 6) Overhead Hi-Pass (center 4) & Open-Lane (outer 2) LED signals tucked under eave (y = 5.60 .. 6.40 m).
  addOverheadLaneSignals(b, {
    lanes: [
      { x: -10.5, type: 'open' },
      { x: -6.3, type: 'hipass' },
      { x: -2.1, type: 'hipass' },
      { x: 2.1, type: 'hipass' },
      { x: 6.3, type: 'hipass' },
      { x: 10.5, type: 'open' },
    ],
    zFront: 6.76,
    yBot: 5.60,
    yTop: 6.40,
    housingW: 2.5,
    frameHex: PALETTE.walnut,
  });

  // 7) Flanking Hanok-Style Operations Pavilion on Right Edge (x = +16.2 .. +21.4, z = -5.4 .. +5.4, y = 0.42 .. 6.1 m).
  addBox(b, 16.4, 21.2, 0.42, 1.35, -5.2, 5.2, PALETTE.graniteLight, BUCKET.MATTE);
  addBox(b, 16.5, 21.1, 1.35, 4.35, -5.0, 5.0, PALETTE.plaster, BUCKET.MATTE);
  // Crimson corner & intermediate pavilion posts
  for (const px of [16.5, 21.1]) {
    for (const pz of [-5.0, 0.0, 5.0]) {
      addBox(b, px - 0.16, px + 0.16, 1.35, 4.45, pz - 0.16, pz + 0.16, PALETTE.crimson, BUCKET.MATTE);
    }
  }
  // Warm changhoji-style lit windows on +Z, -Z, and +X walls of pavilion
  addOfficeCurtainWall(b, {
    u0: 17.0, u1: 20.6, y0: 1.55, y1: 3.95, coord: 5.0, face: '+z',
    bays: 2, floors: 1, mullionHex: PALETTE.walnut, glassHex: PALETTE.walnut, glowHex: PALETTE.glowWarm,
  });
  addOfficeCurtainWall(b, {
    u0: 17.0, u1: 20.6, y0: 1.55, y1: 3.95, coord: -5.0, face: '-z',
    bays: 2, floors: 1, mullionHex: PALETTE.walnut, glassHex: PALETTE.walnut, glowHex: PALETTE.glowWarm,
  });
  addOfficeCurtainWall(b, {
    u0: -4.4, u1: 4.4, y0: 1.55, y1: 3.95, coord: 21.1, face: '+x',
    bays: 3, floors: 1, mullionHex: PALETTE.walnut, glassHex: PALETTE.walnut, glowHex: PALETTE.glowWarm,
  });
  // Secondary giwa hipped roof crowning the side pavilion (neatly below main paljak eave!)
  addPaljakRoof(b, {
    cx: 18.8,
    cz: 0,
    eaveX: 3.2,
    eaveZ: 6.1,
    ridgeX: 1.6,
    eaveH: 4.42,
    ridgeH: 5.95,
    topH: 6.22,
    eaveLift: 0.22,
    ridgeLift: 0.10,
    xSegs: 3,
    zSegs: 2,
    glowHex: PALETTE.glowWarm,
    addGlow: true,
    tileHexA: PALETTE.giwaDark,
    tileHexB: PALETTE.giwaMid,
  });

  // 8) Left outer attendant booth + flanking heritage park lamps at outer corners.
  addOuterAttendantBooth(b, {
    x0: -20.4, x1: -17.4, z0: -2.4, z1: 2.4, yBase: 0.42, h: 3.0,
    wallHex: PALETTE.plaster, trimHex: PALETTE.crimson, roofHex: PALETTE.giwaDark,
  });
  addStoneLantern(b, { x: -20.2, z: 6.2, y: 0.42, scale: 1.05, style: 'park' });
  addStoneLantern(b, { x: 20.4, z: 6.4, y: 0.42, scale: 1.05, style: 'park' });

  return b;
}

// ============================================================================
// Archetype 3: Regional Interchange (IC) Tollgate (한국 지방 나들목 IC 톨게이트)
// Span ~34 m x 14 m, height 10.5 m, deep outer skirt -5.5 m, open center |x| < 10.5 m
// ============================================================================

function buildIcTollgate() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.48, metal: 0.22 },
    emissive: [0.42, 0.80, 0.96],
    seed: 7303,
  });

  // 1) Deep outer concrete foundation skirts ONLY under outer flanking piers & office (|x| >= 11.0 m).
  addBox(b, -16.8, -11.0, -5.5, 0.0, -6.8, 6.8, TOLL_PAL.concreteSkirt, BUCKET.MATTE);
  addBox(b, 11.0, 17.0, -5.5, 0.0, -6.8, 6.8, TOLL_PAL.concreteSkirt, BUCKET.MATTE);

  // 2) Raised outer safety islands, concrete curbs & crash attenuators (|x| >= 11.0 m).
  addBox(b, -16.6, -11.0, 0.0, 0.34, -6.5, 6.5, TOLL_PAL.curbLight, BUCKET.MATTE);
  addBox(b, 11.0, 16.8, 0.0, 0.34, -6.5, 6.5, TOLL_PAL.curbLight, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const bx0 = sx < 0 ? -11.45 : 11.05;
    const bx1 = sx < 0 ? -11.05 : 11.45;
    addTaperedBox(b, bx0, bx1, -6.2, 6.2, bx0 + 0.06, bx1 - 0.06, -6.0, 6.0, 0.34, 1.05, TOLL_PAL.concreteLight, true, BUCKET.MATTE);
    addCrashCushion(b, sx * 11.6, 6.3, 1, 1.3, 1.35);
    addCrashCushion(b, sx * 11.6, -6.3, -1, 1.3, 1.35);
  }

  // 3) Slanted Maritime-Blue & Silver Steel Support Piers (|x| >= 11.4 m).
  for (const sx of [-1, 1]) {
    const px = sx * 11.9;
    for (const pz of [-4.2, 0.0, 4.2]) {
      addTaperedBox(b, px - 0.52, px + 0.52, pz - 0.52, pz + 0.52, px - 0.40, px + 0.40, pz - 0.40, pz + 0.40, 0.34, 1.9, TOLL_PAL.concreteMid, true, BUCKET.MATTE);
      addPolyFrustum(b, { cx: px, cz: pz, y0: 1.9, y1: 5.82, r0: 0.36, r1: 0.32, sides: 6, hex: TOLL_PAL.steelSilver, altHex: TOLL_PAL.canopyWhite });
      addBox(b, px - 0.44, px + 0.44, 5.28, 5.75, pz - 0.44, pz + 0.44, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
    }
    // Angled steel tension struts fanning toward canopy deck (all outside |x| >= 10.9 m!)
    for (const pz of [-4.2, 4.2]) {
      addStrut(b, [px, 2.8, pz], [sx * 10.95, 5.75, pz], 0.18, TOLL_PAL.exBlue);
      addStrut(b, [px, 2.8, pz], [sx * 14.2, 5.75, pz], 0.18, TOLL_PAL.steelMid);
    }
  }

  // 4) Left outer attendant booth & safety bollards (x = -15.6 .. -12.8).
  addOuterAttendantBooth(b, {
    x0: -15.4, x1: -12.8, z0: -2.2, z1: 2.2, yBase: 0.34, h: 3.0,
    wallHex: TOLL_PAL.canopyWhite, trimHex: TOLL_PAL.exBlue, roofHex: TOLL_PAL.steelDark,
  });
  for (const bz of [-5.4, 5.4]) {
    addSafetyBollard(b, -16.0, bz, 0.34);
    addSafetyBollard(b, 16.2, bz, 0.34);
  }

  // 5) Right Flanking IC Operations Office & Control Booth (x = +12.6 .. +16.8, z = -5.2 .. +5.2, y = 0.34 .. 5.2 m).
  addBox(b, 12.8, 16.7, 0.34, 4.65, -5.0, 5.0, TOLL_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, 12.7, 16.8, 0.34, 1.15, -5.1, 5.1, TOLL_PAL.concreteDark, BUCKET.MATTE);
  addBox(b, 12.6, 16.9, 4.55, 5.15, -5.2, 5.2, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
  addBox(b, 13.6, 15.8, 5.15, 5.65, -2.0, 2.0, TOLL_PAL.concreteMid, BUCKET.MATTE);
  // Warm lit control-room ribbon windows on +Z, -Z, +X
  addOfficeCurtainWall(b, { u0: 13.2, u1: 16.3, y0: 1.25, y1: 4.35, coord: 5.0, face: '+z', bays: 2, floors: 1 });
  addOfficeCurtainWall(b, { u0: 13.2, u1: 16.3, y0: 1.25, y1: 4.35, coord: -5.0, face: '-z', bays: 2, floors: 1 });
  addOfficeCurtainWall(b, { u0: -4.3, u1: 4.3, y0: 1.25, y1: 4.35, coord: 16.7, face: '+x', bays: 3, floors: 1 });

  // 6) Angled Silver-White & Maritime-Blue Cantilevered Canopy (x = -16.8 .. +16.8, z = -6.6 .. +6.6, y = 5.65 .. 10.50 m).
  //    Clean ceiling soffit at y = 5.68 m (>= 5.60 m drive-through clearance!)
  addBox(b, -16.6, 16.6, 5.68, 6.02, -6.4, 6.4, TOLL_PAL.soffitLight, BUCKET.MATTE, { bottom: true });
  // Angled composite fascia bands
  addBox(b, -16.9, 16.9, 5.98, 6.72, -6.65, 6.65, TOLL_PAL.canopyWhite, BUCKET.MATTE, { bottom: true });
  addBox(b, -17.0, 17.0, 6.12, 6.58, -6.75, 6.75, TOLL_PAL.exBlue, BUCKET.MATTE, { bottom: true });
  addBox(b, -16.8, 16.8, 6.70, 6.92, -6.6, 6.6, TOLL_PAL.steelSilver, BUCKET.MATTE);

  // Transverse soffit ribs & recessed LED lane ceiling strips
  for (let ix = -12; ix <= 12; ix += 6) {
    addBox(b, ix - 0.14, ix + 0.14, 5.58, 5.70, -6.2, 6.2, TOLL_PAL.soffitRib, BUCKET.MATTE, { bottom: true });
  }
  const icLaneCenters = [-6.9, -2.3, 2.3, 6.9];
  for (const lx of icLaneCenters) {
    addBox(b, lx - 0.28, lx + 0.28, 5.62, 5.69, -4.8, 4.8, TOLL_PAL.glowWhite, BUCKET.GLOW, { bottom: true });
  }

  // Contemporary Angled Twin-Wing Cantilevered Roof Fins (peaking at y = 10.50 m!)
  const finZs = [-5.4, -2.7, 0.0, 2.7, 5.4];
  for (let fi = 0; fi < finZs.length; fi++) {
    const fz = finZs[fi];
    const isEdge = fi === 0 || fi === finZs.length - 1;
    const zScale = 1 - Math.pow(Math.abs(fz) / 6.6, 2) * 0.18;
    addArchedFin(b, {
      x0: -16.4,
      x1: 16.4,
      zCenter: fz,
      halfThickZ: isEdge ? 0.30 : 0.22,
      segs: 8,
      yBotFn: (x) => {
        const u = Math.abs(x) / 16.4;
        return 6.85 + (1 - u) * 1.45 * zScale;
      },
      yTopFn: (x) => {
        const u = Math.abs(x) / 16.4;
        // Crisp contemporary chevron-wing silhouette rising smoothly to 10.50 m peak
        return 7.35 + 3.15 * Math.pow(Math.max(0, 1 - u), 0.82) * zScale;
      },
      sideHex: isEdge ? TOLL_PAL.exBlue : TOLL_PAL.canopyWhite,
      topHex: isEdge ? TOLL_PAL.exBlueBright : TOLL_PAL.steelSilver,
      botHex: TOLL_PAL.canopyShade,
    });
  }
  // Angled metal-seam roof deck panels spanning between wings
  const roofXs = [-14.0, -7.0, 0.0, 7.0, 14.0];
  for (let i = 0; i < roofXs.length - 1; i++) {
    const xa = roofXs[i], xb = roofXs[i + 1];
    const ya = 7.05 + 2.45 * Math.pow(Math.max(0, 1 - Math.abs(xa) / 16.4), 0.86);
    const yb = 7.05 + 2.45 * Math.pow(Math.max(0, 1 - Math.abs(xb) / 16.4), 0.86);
    const hex = i % 2 === 0 ? TOLL_PAL.canopyWhite : TOLL_PAL.steelSilver;
    b.pushQuad(BUCKET.MATTE, [xa, ya, 5.4], [xb, yb, 5.4], [xb, yb, -5.4], [xa, ya, -5.4], hex);
  }

  // Luminous horizontal signage header strip on +Z and -Z faces
  for (const sz of [-1, 1]) {
    const z0 = sz > 0 ? 6.75 : -6.98;
    const z1 = sz > 0 ? 6.98 : -6.75;
    addBox(b, -6.2, 6.2, 6.68, 7.62, z0, z1, TOLL_PAL.exNavy, BUCKET.MATTE, { bottom: true });
    const zg = sz > 0 ? 7.00 : -7.00;
    if (sz > 0) {
      b.pushQuad(BUCKET.GLOW, [-5.7, 6.84, zg], [5.7, 6.84, zg], [5.7, 7.46, zg], [-5.7, 7.46, zg], TOLL_PAL.glowCool);
    } else {
      b.pushQuad(BUCKET.GLOW, [5.7, 6.84, zg], [-5.7, 6.84, zg], [-5.7, 7.46, zg], [5.7, 7.46, zg], TOLL_PAL.glowCool);
    }
  }

  // 7) Overhead Hi-Pass (center 2 lanes) & Open-Lane (outer 2 lanes) LED indicators.
  addOverheadLaneSignals(b, {
    lanes: [
      { x: -6.9, type: 'open' },
      { x: -2.3, type: 'hipass' },
      { x: 2.3, type: 'hipass' },
      { x: 6.9, type: 'open' },
    ],
    zFront: 6.76,
    yBot: 5.56,
    yTop: 6.38,
    housingW: 2.5,
  });

  // 8) Outer floodlight poles on far left corners (x = -16.0).
  addPlazaLightPole(b, -16.0, 5.8, 8.8, 1);
  addPlazaLightPole(b, -16.0, -5.8, 8.8, 1);

  return b;
}

// ============================================================================
// Archetype Registry & Outer-Only Drive-Through-Safe Collision Boxes
// ============================================================================

const ARCHETYPES = {
  mainline: {
    id: 'shared-kr-tollgate-mainline',
    prefix: 'shared_kr_tollgate_mainline',
    name: '한국 본선 대형 고속도로 요금소 (재사용 공용 아키타입)',
    origin: [127.1032, 37.3662],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a large Korean mainline expressway tollgate plaza generated by scripts/gen-reusable-kr-tollgates.mjs. Features deep -5.5 m foundation skirts strictly beneath the outer flanking pylon and operations wings, 100% unobstructed drive-through central carriageway (|x| < 14 m, vertical clearance >= 5.6 m), sweeping white-and-blue wave-arch canopy peaking at ~12.5 m (~48 x 16 m span), glowing cyan-blue Hi-Pass and green open-lane overhead LED indicators, outer glazed attendant booth, and a flanking 2-story toll operations office with warm evening windows. Shared across 9 mainline Korean expressway tollgates in scripts/regional-landmarks/reusable/tollgates.json (est, approxFacade, approxDims).',
    build: buildMainlineTollgate,
    clearHalfX: 14.0,
    makeBaseColl: () => [
      // Left outer pylon & attendant island (strictly x <= -14.6 m)
      [-23.6, -14.6, -7.6, 7.6, 8.2],
      // Right outer pylon & 2-story operations office (strictly x >= +14.6 m)
      [14.6, 24.0, -7.6, 7.6, 9.6],
    ],
  },
  hanok: {
    id: 'shared-kr-tollgate-hanok',
    prefix: 'shared_kr_tollgate_hanok',
    name: '한국 전통 기와지붕형 고속도로 톨게이트 (재사용 공용 아키타입)',
    origin: [129.1886, 35.8147],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a heritage-style Korean giwa-roof expressway tollgate generated by scripts/gen-reusable-kr-tollgates.mjs. Features deep -5.5 m granite masonry foundation skirts strictly beneath the outer flanking wings, 100% unobstructed drive-through central carriageway (|x| < 14 m, vertical clearance >= 5.6 m), stately sweeping dark-giwa paljak roof canopy peaking at 13.5 m (~44 x 16 m span), crimson-lacquered wooden gate columns on granite pedestals, dancheong frieze and brackets, glowing cyan-blue Hi-Pass and green open-lane overhead LED indicators, warm eave illumination, granite stone lanterns, and a flanking hanok operations pavilion. Shared across 5 regional heritage expressway tollgates in scripts/regional-landmarks/reusable/tollgates.json (est, approxFacade, approxDims).',
    build: buildHanokTollgate,
    clearHalfX: 14.0,
    makeBaseColl: () => [
      // Left outer granite pier & attendant booth wing (strictly x <= -14.5 m)
      [-21.4, -14.5, -7.6, 7.6, 7.2],
      // Right outer granite pier & operations pavilion (strictly x >= +14.5 m)
      [14.5, 22.0, -7.6, 7.6, 7.2],
    ],
  },
  ic: {
    id: 'shared-kr-tollgate-ic',
    prefix: 'shared_kr_tollgate_ic',
    name: '한국 지방 나들목 IC 톨게이트 (재사용 공용 아키타입)',
    origin: [128.8548, 37.7523],
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB archetype of a contemporary Korean regional interchange (IC) expressway tollgate generated by scripts/gen-reusable-kr-tollgates.mjs. Features deep -5.5 m concrete foundation skirts strictly beneath the outer flanking piers and control office, 100% unobstructed drive-through central carriageway (|x| < 10.5 m, vertical clearance >= 5.5 m), angled silver-white and maritime-blue cantilevered canopy peaking at 10.5 m (~34 x 14 m span), glowing cyan-blue Hi-Pass and green open-lane overhead LED indicators, flanking control office and attendant booth, crash attenuator cushions, and outer safety bollards. Shared across 4 regional interchange tollgates in scripts/regional-landmarks/reusable/tollgates.json (est, approxFacade, approxDims).',
    build: buildIcTollgate,
    clearHalfX: 10.5,
    makeBaseColl: () => [
      // Left outer pier & attendant booth wing (strictly x <= -11.0 m)
      [-16.8, -11.0, -6.8, 6.8, 6.2],
      // Right outer pier & IC operations office (strictly x >= +11.0 m)
      [11.0, 17.0, -6.8, 6.8, 6.2],
    ],
  },
};

// ============================================================================
// 18 Iconic Korean Expressway Tollgates Nationwide (Outside Seoul 25-gu Chunks)
// ============================================================================

const TOLLGATE_SITES = [
  // 9 Mainline Korean Expressway Tollgates
  { id: 'toll-seoul-gungnae', name: '서울요금소', enName: 'Seoul Tollgate', gu: '경기 성남시', enGu: 'Seongnam, Gyeonggi', variant: 'mainline', lat: 37.3662, lon: 127.1032, ry: 0.24, scale: 1.06 },
  { id: 'toll-dongseoul', name: '동서울요금소', enName: 'Dongseoul Tollgate', gu: '경기 하남시', enGu: 'Hanam, Gyeonggi', variant: 'mainline', lat: 37.5159, lon: 127.1995, ry: 0.42, scale: 1.04 },
  { id: 'toll-seoseoul', name: '서서울요금소', enName: 'Seoseoul Tollgate', gu: '경기 안산시', enGu: 'Ansan, Gyeonggi', variant: 'mainline', lat: 37.3502, lon: 126.8632, ry: -0.35, scale: 1.04 },
  { id: 'toll-busan-nopo', name: '부산요금소', enName: 'Busan Tollgate', gu: '부산 금정구', enGu: 'Geumjeong-gu, Busan', variant: 'mainline', lat: 35.2809, lon: 129.1045, ry: -0.28, scale: 1.04 },
  { id: 'toll-daegu-buk', name: '북대구영업소', enName: 'Bukdaegu Tollgate', gu: '대구 북구', enGu: 'Buk-gu, Daegu', variant: 'mainline', lat: 35.9154, lon: 128.5673, ry: 1.18, scale: 1.00 },
  { id: 'toll-incheon-main', name: '인천영업소', enName: 'Incheon Tollgate', gu: '인천 부평구', enGu: 'Bupyeong-gu, Incheon', variant: 'mainline', lat: 37.4926, lon: 126.7429, ry: 1.52, scale: 1.02 },
  { id: 'toll-daejeon-ic', name: '대전영업소', enName: 'Daejeon Tollgate', gu: '대전 대덕구', enGu: 'Daedeok-gu, Daejeon', variant: 'mainline', lat: 36.3652, lon: 127.4480, ry: 0.72, scale: 1.00 },
  { id: 'toll-gwangju-dong', name: '동광주영업소', enName: 'Donggwangju Tollgate', gu: '광주 북구', enGu: 'Buk-gu, Gwangju', variant: 'mainline', lat: 35.1820, lon: 126.9429, ry: -0.78, scale: 1.00 },
  { id: 'toll-ulsan-main', name: '울산영업소', enName: 'Ulsan Tollgate', gu: '울산 남구', enGu: 'Nam-gu, Ulsan', variant: 'mainline', lat: 35.5453, lon: 129.2471, ry: 1.48, scale: 1.00 },

  // 5 Traditional Giwa-Roof Regional Heritage Tollgates
  { id: 'toll-gyeongju-ic', name: '경주영업소', enName: 'Gyeongju Tollgate', gu: '경북 경주시', enGu: 'Gyeongju, Gyeongbuk', variant: 'hanok', lat: 35.8147, lon: 129.1886, ry: -0.45, scale: 1.04 },
  { id: 'toll-andong-ic', name: '서안동영업소', enName: 'Seoandong Tollgate', gu: '경북 안동시', enGu: 'Andong, Gyeongbuk', variant: 'hanok', lat: 36.5829, lon: 128.6134, ry: 0.52, scale: 1.00 },
  { id: 'toll-gongju-ic', name: '공주영업소', enName: 'Gongju Tollgate', gu: '충남 공주시', enGu: 'Gongju, Chungnam', variant: 'hanok', lat: 36.4730, lon: 127.1520, ry: -1.18, scale: 1.00 },

  // 4 Regional Interchange (IC) Tollgates
  { id: 'toll-gangneung-ic', name: '강릉영업소', enName: 'Gangneung Tollgate', gu: '강원 강릉시', enGu: 'Gangneung, Gangwon', variant: 'ic', lat: 37.7523, lon: 128.8548, ry: 1.45, scale: 1.02 },
  { id: 'toll-chuncheon-ic', name: '춘천영업소', enName: 'Chuncheon Tollgate', gu: '강원 춘천시', enGu: 'Chuncheon, Gangwon', variant: 'ic', lat: 37.8447, lon: 127.7377, ry: 0.14, scale: 1.02 },
  { id: 'toll-cheongju-ic', name: '청주영업소', enName: 'Cheongju Tollgate', gu: '충북 청주시', enGu: 'Cheongju, Chungbuk', variant: 'ic', lat: 36.6476, lon: 127.3812, ry: 0.62, scale: 1.02 },
  { id: 'toll-suwon-singal', name: '수원신갈영업소', enName: 'Suwon Singal Tollgate', gu: '경기 용인시', enGu: 'Yongin, Gyeonggi', variant: 'ic', lat: 37.2721, lon: 127.0998, ry: 0.12, scale: 1.04 },
];

function scaleColl(baseColl, scale) {
  return baseColl.map(box => box.map(v => +(v * scale).toFixed(2)));
}

/**
 * Quantize NORMAL (Int8) and COLOR_0 (Uint8) and deduplicate vertices using KHR_mesh_quantization.
 */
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
 * Verify that ZERO mesh vertices obstruct the central drive-through highway tunnel
 * (|x| < clearHalfX && y < 5.45 m).
 */
function assertDriveThroughClearance(builder, id, clearHalfX, minClearY = 5.45) {
  for (const bk of builder.buckets) {
    const pos = bk.pos;
    for (let i = 0; i < pos.length; i += 3) {
      const px = pos[i], py = pos[i + 1], pz = pos[i + 2];
      if (Math.abs(px) < clearHalfX && py < minClearY) {
        throw new Error(`${id}: vertex (${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)}) intrudes into drive-through clearance (|x| < ${clearHalfX}, y < ${minClearY})`);
      }
    }
  }
}

/**
 * Ensure candidate site has >= minClearM clearance from all external heroLandmarks
 * and already-accepted sibling sites. If within minClearM, search gentle radial nudges
 * along the toll plaza apron.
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
  throw new Error(`${site.id}: unable to achieve >= ${minClearM} m clearance (nearest ${initial.minId} at ${initial.minD.toFixed(1)} m)`);
}

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(TOLLGATE_SITES.map(s => s.id));
  const ownNames = new Set(TOLLGATE_SITES.map(s => s.name));
  // Exclude own IDs so generator stays strictly idempotent before and after integration.
  const externalHeroes = allHeroes.filter(h => !ownIds.has(h.id));
  const O = getManifestOrigin(REPO_ROOT);
  const distM = (lat1, lon1, lat2, lon2) => Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);

  // 1) Build the 3 shared reusable GLB archetypes and write their CC-BY-SA-4.0 manifests.
  const archStats = {};
  const archetypeCatalog = [];
  for (const [variant, spec] of Object.entries(ARCHETYPES)) {
    const builder = spec.build();
    assertDriveThroughClearance(builder, spec.id, spec.clearHalfX, 5.45);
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
  for (const s of TOLLGATE_SITES) {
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
    const exclusionRadius = 12;
    const coll = scaleColl(arch.baseColl, s.scale);

    // Guarantee NO collider blocks central highway lanes (|x| < 10 m).
    for (const box of coll) {
      if (box[0] < 10 && box[1] > -10) {
        throw new Error(`${s.id}: collider box ${JSON.stringify(box)} intrudes into central carriageway |x| < 10 m`);
      }
    }

    landmarks.push({
      category: 'tollgate',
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
        emissiveNight: 1.45,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: 0,
      },
      treeClear: [s.lat, s.lon, 20, `톨게이트 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/tollgates.json');
  const catalogDoc = {
    catalog: 'reusable-kr-tollgates',
    batch: 'reusable-kr-tollgates',
    testFile: 'tests/reusable-kr-tollgates.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-tollgates] Generated 3 reusable Korean expressway tollgate archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-tollgates] Wrote declarative catalog with ${landmarks.length} regional expressway tollgates to scripts/regional-landmarks/reusable/tollgates.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
