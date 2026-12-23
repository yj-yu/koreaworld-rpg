// Generator for 3 reusable Korean historic brick cathedral, open-port modern red-brick heritage hall,
// and flagship regional university main-gate plaza GLB archetypes plus a declarative 16-site catalog.
// Produces:
//   - public/models/heroes/shared-kr-historic-cathedral.glb
//   - public/models/heroes/shared-kr-modern-brick-hall.glb
//   - public/models/heroes/shared-kr-univ-gate-plaza.glb
//   - contributions/assets/shared-kr-{historic-cathedral,modern-brick-hall,univ-gate-plaza}.json
//   - scripts/regional-landmarks/reusable/civic-campus.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { withoutOwn } from './lib/own-models.mjs';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
  addTaperedBox,
  addPolyFrustum,
  addBlob,
  addTerrainPlinthSkirt,
  addGinkgoTree,
  getManifestOrigin,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_civic_campus';

// ============================================================================
// Shared Architectural Sub-Components (Strict 2-Draw-Call Matte + Glow)
// ============================================================================

const CIVIC_PAL = Object.freeze({
  brickMain: '#9a3e30',
  brickDeep: '#7f3024',
  brickWarm: '#ab4b3a',
  brickGrey: '#5b6068',
  stoneLight: '#d4cec2',
  stoneMid: '#b5afa3',
  stoneDark: '#8b857b',
  graniteRustic: '#9a948a',
  granitePlaza: '#c2bcb0',
  graniteAxis: '#8c8882',
  graniteDark: '#595b60',
  slateDark: '#2c343e',
  slateMid: '#3a434f',
  slateLight: '#4b5563',
  copperPatina: '#4e8471',
  copperShade: '#3d6b5b',
  copperSun: '#659c87',
  bronzeDark: '#3c342b',
  goldTrim: '#c8a355',
  ironDark: '#252930',
  timberDoor: '#3e291c',
  concreteLight: '#cbc8c0',
  concreteMid: '#aeaba3',
  concreteDark: '#7a7974',
  poolFloor: '#2a4b58',
  poolEdge: '#3b6472',
  glowAmber: '#f7d27d',
  glowWarm: '#fce29c',
  glowCool: '#d9ecff',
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
 * Pitched gable roof aligned along Z (axis='z') or X (axis='x'), with gable end triangles and ridge cap.
 */
function addGableRoof(b, {
  x0, x1, z0, z1, eaveY, ridgeY,
  overhang = 0.45,
  axis = 'z',
  roofHex = CIVIC_PAL.slateDark,
  roofShadeHex = CIVIC_PAL.slateMid,
  gableHex = CIVIC_PAL.brickMain,
  trimHex = CIVIC_PAL.stoneLight,
  ridgeHex = CIVIC_PAL.copperPatina,
  closeGables = true,
} = {}) {
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const thick = 0.22;

  if (axis === 'z') {
    const ex0 = x0 - overhang, ex1 = x1 + overhang;
    const ez0 = z0 - overhang * 0.65, ez1 = z1 + overhang * 0.65;
    // Left (-X) roof slope top + soffit thickness
    b.pushQuad(BUCKET.MATTE, [ex0, eaveY, ez1], [cx, ridgeY, ez1], [cx, ridgeY, ez0], [ex0, eaveY, ez0], roofHex);
    // Right (+X) roof slope
    b.pushQuad(BUCKET.MATTE, [cx, ridgeY, ez1], [ex1, eaveY, ez1], [ex1, eaveY, ez0], [cx, ridgeY, ez0], roofShadeHex);
    // Eave fascia bands
    addBox(b, ex0, ex0 + 0.14, eaveY - thick, eaveY, ez0, ez1, trimHex, BUCKET.MATTE, { top: false });
    addBox(b, ex1 - 0.14, ex1, eaveY - thick, eaveY, ez0, ez1, trimHex, BUCKET.MATTE, { top: false });
    // Ridge beam
    addBox(b, cx - 0.14, cx + 0.14, ridgeY - 0.04, ridgeY + 0.22, ez0 - 0.05, ez1 + 0.05, ridgeHex, BUCKET.MATTE);
    if (closeGables) {
      // +Z gable triangle
      b.pushTri(BUCKET.MATTE, [x0, eaveY, z1], [x1, eaveY, z1], [cx, ridgeY, z1], gableHex);
      // -Z gable triangle
      b.pushTri(BUCKET.MATTE, [x1, eaveY, z0], [x0, eaveY, z0], [cx, ridgeY, z0], gableHex);
      // Stone verge copings on +Z and -Z gables
      for (const gz of [z0 - 0.06, z1 + 0.06]) {
        const dz = gz > cz ? 0.16 : -0.16;
        const za = Math.min(gz, gz + dz), zb = Math.max(gz, gz + dz);
        b.pushQuad(BUCKET.MATTE, [ex0, eaveY + 0.02, zb], [cx, ridgeY + 0.16, zb], [cx, ridgeY + 0.16, za], [ex0, eaveY + 0.02, za], trimHex);
        b.pushQuad(BUCKET.MATTE, [cx, ridgeY + 0.16, zb], [ex1, eaveY + 0.02, zb], [ex1, eaveY + 0.02, za], [cx, ridgeY + 0.16, za], trimHex);
      }
    }
  } else {
    const ex0 = x0 - overhang * 0.65, ex1 = x1 + overhang * 0.65;
    const ez0 = z0 - overhang, ez1 = z1 + overhang;
    // +Z slope
    b.pushQuad(BUCKET.MATTE, [ex0, eaveY, ez1], [ex1, eaveY, ez1], [ex1, ridgeY, cz], [ex0, ridgeY, cz], roofHex);
    // -Z slope
    b.pushQuad(BUCKET.MATTE, [ex1, eaveY, ez0], [ex0, eaveY, ez0], [ex0, ridgeY, cz], [ex1, ridgeY, cz], roofShadeHex);
    addBox(b, ex0, ex1, eaveY - thick, eaveY, ez1 - 0.14, ez1, trimHex, BUCKET.MATTE, { top: false });
    addBox(b, ex0, ex1, eaveY - thick, eaveY, ez0, ez0 + 0.14, trimHex, BUCKET.MATTE, { top: false });
    addBox(b, ex0 - 0.05, ex1 + 0.05, ridgeY - 0.04, ridgeY + 0.22, cz - 0.14, cz + 0.14, ridgeHex, BUCKET.MATTE);
    if (closeGables) {
      b.pushTri(BUCKET.MATTE, [x1, eaveY, z1], [x1, eaveY, z0], [x1, ridgeY, cz], gableHex);
      b.pushTri(BUCKET.MATTE, [x0, eaveY, z0], [x0, eaveY, z1], [x0, ridgeY, cz], gableHex);
    }
  }
}

/**
 * Steep hipped slate roof (for Korean open-port modern red-brick civic halls).
 */
function addHippedRoof(b, {
  x0, x1, z0, z1, eaveY, ridgeY,
  ridgeHalfX = 4.6,
  overhang = 0.55,
  roofHex = CIVIC_PAL.slateDark,
  roofShadeHex = CIVIC_PAL.slateMid,
  ridgeHex = CIVIC_PAL.copperPatina,
} = {}) {
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const ex0 = x0 - overhang, ex1 = x1 + overhang;
  const ez0 = z0 - overhang, ez1 = z1 + overhang;
  const rx0 = cx - ridgeHalfX, rx1 = cx + ridgeHalfX;

  // Front (+Z) trapezoid slope
  b.pushQuad(BUCKET.MATTE, [ex0, eaveY, ez1], [ex1, eaveY, ez1], [rx1, ridgeY, cz], [rx0, ridgeY, cz], roofHex);
  // Back (-Z) trapezoid slope
  b.pushQuad(BUCKET.MATTE, [ex1, eaveY, ez0], [ex0, eaveY, ez0], [rx0, ridgeY, cz], [rx1, ridgeY, cz], roofShadeHex);
  // Right (+X) hip triangle
  b.pushTri(BUCKET.MATTE, [ex1, eaveY, ez1], [ex1, eaveY, ez0], [rx1, ridgeY, cz], roofShadeHex);
  // Left (-X) hip triangle
  b.pushTri(BUCKET.MATTE, [ex0, eaveY, ez0], [ex0, eaveY, ez1], [rx0, ridgeY, cz], roofHex);
  // Ridge beam + eave fascia cornice
  addBox(b, rx0 - 0.10, rx1 + 0.10, ridgeY - 0.05, ridgeY + 0.18, cz - 0.14, cz + 0.14, ridgeHex, BUCKET.MATTE);
  addBox(b, ex0, ex1, eaveY - 0.24, eaveY, ez0, ez1, CIVIC_PAL.stoneLight, BUCKET.MATTE, { top: false });
}

/**
 * Lean arched or lancet glowing window on an axis-aligned facade (+z, -z, +x, -x).
 * Uses a single stone surround relief + projecting granite sill + glowing arched glass + cross mullion.
 */
function addArchedWindow(b, {
  x, y, z, w = 1.15, h = 2.6,
  face = '+z',
  frameHex = CIVIC_PAL.stoneLight,
  sillHex = CIVIC_PAL.stoneMid,
  glowHex = CIVIC_PAL.glowAmber,
  pointed = false,
  mullion = true,
} = {}) {
  const hw = w * 0.5;
  const rectH = h * 0.68;
  const archH = h - rectH;
  const yTopRect = y + rectH;
  const yCrown = y + h;

  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const pt = (u, vy, d) => isZ ? [x + u, vy, z + sign * d] : [x + sign * d, vy, z - u * sign];

  const pushFaceQuad = (u0, vy0, u1, vy1, d, hex, bucket) => {
    const a = pt(u0, vy0, d), pB = pt(u1, vy0, d), c = pt(u1, vy1, d), dd = pt(u0, vy1, d);
    if (sign > 0) b.pushQuad(bucket, a, pB, c, dd, hex);
    else b.pushQuad(bucket, pB, a, dd, c, hex);
  };
  const pushFaceTri = (p0, p1, p2, hex, bucket) => {
    if (sign > 0) b.pushTri(bucket, p0, p1, p2, hex);
    else b.pushTri(bucket, p1, p0, p2, hex);
  };

  // White stone surround relief panel + keystone crown (flat relief on facade, zero wasted back faces)
  const fD = 0.06;
  const gD = 0.085;
  pushFaceQuad(-hw - 0.13, y, hw + 0.13, yTopRect + archH * 0.35, fD, frameHex, BUCKET.MATTE);
  pushFaceTri(pt(-hw - 0.13, yTopRect + archH * 0.35, fD), pt(hw + 0.13, yTopRect + archH * 0.35, fD), pt(0, yCrown + 0.16, fD), frameHex, BUCKET.MATTE);

  // Projecting granite window sill ledge (2 exposed faces: front riser + top tread)
  pushFaceQuad(-hw - 0.17, y - 0.13, hw + 0.17, y + 0.02, 0.16, sillHex, BUCKET.MATTE);
  const sA = pt(-hw - 0.17, y + 0.02, 0.16);
  const sB = pt(hw + 0.17, y + 0.02, 0.16);
  const sC = pt(hw + 0.17, y + 0.02, 0.0);
  const sD = pt(-hw - 0.17, y + 0.02, 0.0);
  if (sign > 0) b.pushQuad(BUCKET.MATTE, sA, sB, sC, sD, frameHex);
  else b.pushQuad(BUCKET.MATTE, sB, sA, sD, sC, frameHex);

  // Glowing stained-glass / evening window surface
  const gw = hw - 0.02;
  pushFaceQuad(-gw, y + 0.02, gw, yTopRect, gD, glowHex, BUCKET.GLOW);
  if (pointed) {
    pushFaceTri(pt(-gw, yTopRect, gD), pt(gw, yTopRect, gD), pt(0, yCrown - 0.02, gD), glowHex, BUCKET.GLOW);
  } else {
    const yMid = yTopRect + archH * 0.65;
    const mw = gw * 0.64;
    pushFaceQuad(-gw, yTopRect, gw, yMid, gD, glowHex, BUCKET.GLOW);
    pushFaceTri(pt(-mw, yMid, gD), pt(mw, yMid, gD), pt(0, yCrown - 0.02, gD), glowHex, BUCKET.GLOW);
  }

  // Crisp dark iron mullion & transom cross over glass
  if (mullion) {
    pushFaceQuad(-0.04, y + 0.02, 0.04, yTopRect + archH * 0.52, gD + 0.02, CIVIC_PAL.ironDark, BUCKET.MATTE);
    pushFaceQuad(-gw, y + rectH * 0.55 - 0.04, gw, y + rectH * 0.55 + 0.04, gD + 0.02, CIVIC_PAL.ironDark, BUCKET.MATTE);
  }
}

/**
 * Lean sculpted mature Zelkova courtyard tree (~75 tris): tapered trunk + 3 broad umbrella canopy lobes.
 */
function addCourtyardZelkova(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1 } = {}) {
  const s = scale;
  const bark = '#5c5145';
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 2.55 * s, r0: 0.34 * s, r1: 0.20 * s, sides: 5, hex: bark });
  const lobes = [
    { dx: 0.0, dy: 4.85, dz: 0.0, rx: 2.25, ry: 1.32, rz: 2.15 },
    { dx: 1.25, dy: 3.90, dz: 0.55, rx: 1.65, ry: 1.02, rz: 1.58 },
    { dx: -1.20, dy: 3.95, dz: -0.50, rx: 1.62, ry: 1.00, rz: 1.56 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    addBlob(b, {
      x: x + l.dx * s,
      y: y + l.dy * s,
      z: z + l.dz * s,
      rx: l.rx * s,
      ry: l.ry * s,
      rz: l.rz * s,
      shadeHex: PALETTE.zelkovaShade,
      midHex: PALETTE.zelkovaMid,
      sunHex: PALETTE.zelkovaSun,
      jit: 0.15,
      sub: 0,
      flattenBottom: 0.68,
      seed: seed + i * 31,
    });
  }
}

/**
 * Cathedral rose window with octagonal stone wheel surround, radial tracery, and glowing stained-glass rosette.
 */
function addRoseWindow(b, {
  cx, cy, cz, r = 1.45, segs = 8,
  stoneHex = CIVIC_PAL.stoneLight,
  glowHex = CIVIC_PAL.glowAmber,
} = {}) {
  const zFrame = cz + 0.12;
  const zGlow = cz + 0.07;
  const rInner = r * 0.80;

  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    b.pushQuad(
      BUCKET.MATTE,
      [cx + c0 * rInner, cy + s0 * rInner, zFrame],
      [cx + c0 * r, cy + s0 * r, zFrame],
      [cx + c1 * r, cy + s1 * r, zFrame],
      [cx + c1 * rInner, cy + s1 * rInner, zFrame],
      stoneHex
    );
    b.pushTri(
      BUCKET.GLOW,
      [cx, cy, zGlow],
      [cx + c0 * rInner, cy + s0 * rInner, zGlow],
      [cx + c1 * rInner, cy + s1 * rInner, zGlow],
      i % 2 === 0 ? glowHex : '#f0b65c'
    );
  }
  b.pushQuad(BUCKET.MATTE, [cx - rInner, cy - 0.06, zFrame + 0.01], [cx + rInner, cy - 0.06, zFrame + 0.01], [cx + rInner, cy + 0.06, zFrame + 0.01], [cx - rInner, cy + 0.06, zFrame + 0.01], stoneHex);
  b.pushQuad(BUCKET.MATTE, [cx - 0.06, cy - rInner, zFrame + 0.01], [cx + 0.06, cy - rInner, zFrame + 0.01], [cx + 0.06, cy + rInner, zFrame + 0.01], [cx - 0.06, cy + rInner, zFrame + 0.01], stoneHex);
}

/**
 * Heritage cast-iron courtyard lamp post with warm amber lantern globe.
 */
function addHeritageLamp(b, { x, z, y = 0, h = 3.5 } = {}) {
  addBox(b, x - 0.22, x + 0.22, y, y + 0.42, z - 0.22, z + 0.22, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.42, y1: y + h - 0.52, r0: 0.11, r1: 0.06, sides: 4, hex: CIVIC_PAL.ironDark });
  addBox(b, x - 0.17, x + 0.17, y + h - 0.46, y + h - 0.12, z - 0.17, z + 0.17, CIVIC_PAL.glowWarm, BUCKET.GLOW);
  addTaperedBox(b, x - 0.24, x + 0.24, z - 0.24, z + 0.24, x - 0.04, x + 0.04, z - 0.04, z + 0.04, y + h - 0.12, y + h + 0.10, CIVIC_PAL.ironDark, true, BUCKET.MATTE);
}

/**
 * Modern granite campus bollard with recessed top warm light collar.
 */
function addCampusBollard(b, { x, z, y = 0 } = {}) {
  addBox(b, x - 0.13, x + 0.13, y, y + 0.72, z - 0.13, z + 0.13, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.11, x + 0.11, y + 0.72, y + 0.84, z - 0.11, z + 0.11, CIVIC_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.14, x + 0.14, y + 0.84, y + 0.92, z - 0.14, z + 0.14, CIVIC_PAL.stoneMid, BUCKET.MATTE);
}

/**
 * Clean granite-and-cedar architectural campus bench.
 */
function addCampusBench(b, { x, z, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.95, -0.72, y, y + 0.42, -0.28, 0.28, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addLocalBox(b, xf, 0.72, 0.95, y, y + 0.42, -0.28, 0.28, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addLocalBox(b, xf, -1.06, 1.06, y + 0.42, y + 0.50, -0.32, 0.32, PALETTE.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -1.04, 1.04, y + 0.62, y + 0.84, -0.32, -0.24, PALETTE.cedarDark, BUCKET.MATTE);
}

/**
 * Alternating white granite corner quoins rendered on the two exterior corner faces (lean zero-waste relief).
 */
function addCornerQuoins(b, { x, z, sx = 1, sz = 1, y0, y1, count = 4, size = 0.46, hex = CIVIC_PAL.stoneLight } = {}) {
  const step = (y1 - y0) / count;
  const off = 0.05;
  for (let i = 0; i < count; i++) {
    const ya = y0 + i * step + 0.05;
    const yb = y0 + (i + 1) * step - 0.08;
    const wX = i % 2 === 0 ? size : size * 0.60;
    const wZ = i % 2 === 0 ? size * 0.60 : size;
    const xf = x + sx * off;
    const zf = z + sz * off;
    // Z-facing quoin strip
    const xA = sx > 0 ? xf - wX : xf;
    const xB = sx > 0 ? xf : xf + wX;
    if (sz > 0) b.pushQuad(BUCKET.MATTE, [xA, ya, zf], [xB, ya, zf], [xB, yb, zf], [xA, yb, zf], hex);
    else b.pushQuad(BUCKET.MATTE, [xB, ya, zf], [xA, ya, zf], [xA, yb, zf], [xB, yb, zf], hex);
    // X-facing quoin strip
    const zA = sz > 0 ? zf - wZ : zf;
    const zB = sz > 0 ? zf : zf + wZ;
    if (sx > 0) b.pushQuad(BUCKET.MATTE, [xf, ya, zB], [xf, ya, zA], [xf, yb, zA], [xf, yb, zB], hex);
    else b.pushQuad(BUCKET.MATTE, [xf, ya, zA], [xf, ya, zB], [xf, yb, zB], [xf, yb, zA], hex);
  }
}

// ============================================================================
// Archetype 1: shared-kr-historic-cathedral.glb
// Early-20th-century Korean red-and-grey brick Romanesque/Gothic Cathedral
// Footprint: ~22 m x 34 m | Height: ~28.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildHistoricCathedral() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.06 },
    emissive: [0.88, 0.66, 0.30],
    seed: 1908,
  });

  // 1) Deep granite retaining terrace skirt (22 m x 34 m, minY = -6.0 m) + courtyard paving.
  addTerrainPlinthSkirt(b, {
    x0: -10.88, x1: 10.88, z0: -16.88, z1: 16.88,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b4aea2', sideHex: '#7d7870', copingHex: '#9c968c',
    batter: 0.35, courses: 2,
  });
  const yYard = 0.32;
  addBox(b, -10.7, 10.7, 0.0, yYard, -16.7, 16.7, CIVIC_PAL.granitePlaza, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-3.1, yYard + 0.02, 16.5], [3.1, yYard + 0.02, 16.5], [3.1, yYard + 0.02, 8.8], [-3.1, yYard + 0.02, 8.8], CIVIC_PAL.graniteAxis);

  // Low brick-and-granite courtyard flank parapet walls + front entrance piers.
  for (const sx of [-1, 1]) {
    addBox(b, sx * 10.35 - 0.25, sx * 10.35 + 0.25, yYard, yYard + 0.96, -15.5, 14.2, CIVIC_PAL.brickDeep, BUCKET.MATTE);
    const xOuter = sx * 10.55;
    const xInner = sx * 4.25;
    addBox(b, Math.min(xOuter, xInner), Math.max(xOuter, xInner), yYard, yYard + 0.96, 15.85, 16.35, CIVIC_PAL.brickDeep, BUCKET.MATTE);
    addBox(b, sx * 4.25 - 0.42, sx * 4.25 + 0.42, yYard, yYard + 1.95, 15.65, 16.55, CIVIC_PAL.brickMain, BUCKET.MATTE);
    addBox(b, sx * 4.25 - 0.48, sx * 4.25 + 0.48, yYard + 1.95, yYard + 2.16, 15.58, 16.62, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  }

  // 2) Wide granite entry stairs (+Z side, stepping up to sanctuary floor y = 1.48 m).
  const yFloor = 1.48;
  const nSteps = 4;
  for (let i = 0; i < nSteps; i++) {
    const sy0 = yYard + (i / nSteps) * (yFloor - yYard);
    const sy1 = yYard + ((i + 1) / nSteps) * (yFloor - yYard);
    const sz1 = 10.6 - i * 0.68;
    addBox(b, -4.6 + i * 0.16, 4.6 - i * 0.16, sy0, sy1, 7.2, sz1, i % 2 === 0 ? CIVIC_PAL.stoneLight : CIVIC_PAL.stoneMid, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    addBox(b, sx * 4.55 - 0.34, sx * 4.55 + 0.34, yYard, yFloor + 0.32, 7.2, 10.65, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  }

  // 3) Rusticated granite foundation plinth & red-and-grey brick basilica nave + transept + apse.
  const yWall0 = yFloor;
  const yEave = 10.4;
  const yRidge = 15.2;

  addBox(b, -6.05, 6.05, yYard, yWall0, -12.25, 7.45, CIVIC_PAL.graniteRustic, BUCKET.MATTE);
  addBox(b, -5.8, 5.8, yWall0, yEave, -12.0, 7.2, CIVIC_PAL.brickMain, BUCKET.MATTE);

  // Horizontal white granite & grey-brick stringcourse bands (authentic Jeondong/Gyesan banding).
  for (const [by0, by1, hex] of [
    [4.75, 5.12, CIVIC_PAL.brickGrey],
    [5.12, 5.36, CIVIC_PAL.stoneLight],
    [10.05, 10.42, CIVIC_PAL.stoneLight],
  ]) {
    addBox(b, -5.92, 5.92, by0, by1, -12.12, 7.32, hex, BUCKET.MATTE);
  }

  // Projecting transept wings (x: -8.1..+8.1, z: -6.2..-1.2)
  addBox(b, -8.3, 8.3, yYard, yWall0, -6.4, -1.0, CIVIC_PAL.graniteRustic, BUCKET.MATTE);
  addBox(b, -8.1, 8.1, yWall0, yEave - 0.3, -6.2, -1.2, CIVIC_PAL.brickMain, BUCKET.MATTE);
  addBox(b, -8.22, 8.22, 5.10, 5.34, -6.32, -1.08, CIVIC_PAL.stoneLight, BUCKET.MATTE);

  // Semicircular/polygonal sanctuary apse at rear (-Z, z = -12.0..-15.2)
  addPolyFrustum(b, { cx: 0, cz: -12.1, y0: yYard, y1: yWall0, r0: 4.35, r1: 4.25, sides: 8, hex: CIVIC_PAL.graniteRustic });
  addPolyFrustum(b, { cx: 0, cz: -12.1, y0: yWall0, y1: 8.75, r0: 4.10, r1: 4.05, sides: 8, hex: CIVIC_PAL.brickMain });
  addPolyFrustum(b, { cx: 0, cz: -12.1, y0: 8.75, y1: 11.8, r0: 4.32, r1: 0.35, sides: 8, hex: CIVIC_PAL.slateDark });

  // Stepped brick nave buttresses along both flanks (lean 2-tier buttresses)
  const buttressZs = [5.4, 2.2, -0.6, -6.8, -10.2];
  for (const sx of [-1, 1]) {
    for (const bz of buttressZs) {
      const bx0 = sx > 0 ? 5.8 : -6.52;
      const bx1 = sx > 0 ? 6.52 : -5.8;
      addBox(b, bx0, bx1, yYard, 5.35, bz - 0.38, bz + 0.38, CIVIC_PAL.brickDeep, BUCKET.MATTE);
      const bx0u = sx > 0 ? 5.8 : -6.30;
      const bx1u = sx > 0 ? 6.30 : -5.8;
      addBox(b, bx0u, bx1u, 5.35, 9.85, bz - 0.30, bz + 0.30, CIVIC_PAL.brickMain, BUCKET.MATTE);
    }
  }

  // Pitched dark-slate nave & transept roofs with copper ridge cresting
  addGableRoof(b, {
    x0: -5.8, x1: 5.8, z0: -12.0, z1: 7.2,
    eaveY: yEave, ridgeY: yRidge, overhang: 0.50, axis: 'z',
    roofHex: CIVIC_PAL.slateDark, roofShadeHex: CIVIC_PAL.slateMid,
    gableHex: CIVIC_PAL.brickMain, trimHex: CIVIC_PAL.stoneLight, ridgeHex: CIVIC_PAL.copperPatina,
  });
  addGableRoof(b, {
    x0: -8.1, x1: 8.1, z0: -6.2, z1: -1.2,
    eaveY: yEave - 0.3, ridgeY: yRidge - 0.9, overhang: 0.45, axis: 'x',
    roofHex: CIVIC_PAL.slateDark, roofShadeHex: CIVIC_PAL.slateMid,
    gableHex: CIVIC_PAL.brickMain, trimHex: CIVIC_PAL.stoneLight, ridgeHex: CIVIC_PAL.copperPatina,
  });

  // 4) Tall cathedral lancet stained-glass windows along nave flanks, transept gables, and apse.
  const naveWinZs = [3.8, 0.8, -8.5];
  for (const sx of [-1, 1]) {
    const face = sx > 0 ? '+x' : '-x';
    for (const wz of naveWinZs) {
      addArchedWindow(b, { x: sx * 5.8, y: 2.75, z: wz, w: 1.28, h: 6.15, face, pointed: true });
    }
    for (const tz of [-4.65, -2.75]) {
      addArchedWindow(b, { x: sx * 8.1, y: 3.10, z: tz, w: 1.25, h: 5.10, face, pointed: true });
    }
  }
  addArchedWindow(b, { x: 0, y: 3.4, z: -15.85, w: 1.25, h: 4.1, face: '-z', pointed: true });

  // 5) Monumental West/Front Arched Red-Brick Facade (z = +7.2): portal, rose window, twin corner turrets.
  addBox(b, -2.55, 2.55, yWall0, 6.2, 7.2, 8.2, CIVIC_PAL.brickWarm, BUCKET.MATTE);
  addBox(b, -2.68, 2.68, 5.95, 6.26, 7.2, 8.32, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  b.pushTri(BUCKET.MATTE, [-2.65, 6.26, 8.22], [2.65, 6.26, 8.22], [0, 8.05, 8.22], CIVIC_PAL.brickMain);
  addGableRoof(b, {
    x0: -2.6, x1: 2.6, z0: 7.1, z1: 8.25,
    eaveY: 6.26, ridgeY: 8.10, overhang: 0.22, axis: 'z',
    roofHex: CIVIC_PAL.copperPatina, roofShadeHex: CIVIC_PAL.copperShade,
    closeGables: false,
  });

  // Recessed arched brick doorway surround + panelled dark oak double doors + glowing arch transom
  addBox(b, -1.62, 1.62, yWall0, 5.45, 8.05, 8.28, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-1.22, yWall0, 8.30], [1.22, yWall0, 8.30], [1.22, 4.05, 8.30], [-1.22, 4.05, 8.30], CIVIC_PAL.timberDoor);
  b.pushQuad(BUCKET.MATTE, [-0.05, yWall0, 8.32], [0.05, yWall0, 8.32], [0.05, 4.05, 8.32], [-0.05, 4.05, 8.32], CIVIC_PAL.goldTrim);
  b.pushQuad(BUCKET.GLOW, [-1.15, 4.10, 8.30], [1.15, 4.10, 8.30], [0.85, 4.92, 8.30], [-0.85, 4.92, 8.30], CIVIC_PAL.glowAmber);

  // Flanking front-facade tall lancets + corner octagonal brick turret pinnacles
  for (const sx of [-1, 1]) {
    addArchedWindow(b, { x: sx * 4.15, y: 2.55, z: 7.2, w: 1.28, h: 6.30, face: '+z', pointed: true });
    const tx = sx * 5.65;
    addPolyFrustum(b, { cx: tx, cz: 7.0, y0: yYard, y1: 11.4, r0: 0.92, r1: 0.86, sides: 6, hex: CIVIC_PAL.brickMain });
    addPolyFrustum(b, { cx: tx, cz: 7.0, y0: 11.4, y1: 11.75, r0: 0.98, r1: 0.98, sides: 6, hex: CIVIC_PAL.stoneLight });
    addPolyFrustum(b, { cx: tx, cz: 7.0, y0: 11.75, y1: 15.1, r0: 0.94, r1: 0.06, sides: 6, hex: CIVIC_PAL.copperPatina });
  }

  // Signature Rose Window centered on front tower facade
  addRoseWindow(b, { cx: 0, cy: 10.65, cz: 7.55, r: 1.55, segs: 8 });

  // 6) Central Towering Brick Bell Spire (rising cleanly to y = 28.5 m with green-patina copper spire + cross).
  const tHalf = 2.35;
  const tz0 = 3.2, tz1 = 7.55;
  const tcz = (tz0 + tz1) * 0.5;
  addBox(b, -tHalf, tHalf, 8.0, 17.6, tz0, tz1, CIVIC_PAL.brickMain, BUCKET.MATTE);
  for (const [cy0, cy1, pad] of [
    [13.40, 13.72, 0.14],
    [17.30, 17.72, 0.24],
  ]) {
    addBox(b, -tHalf - pad, tHalf + pad, cy0, cy1, tz0 - pad, tz1 + pad, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    for (const [sz, sgnZ] of [[tz0, -1], [tz1, 1]]) {
      addCornerQuoins(b, { x: sx * tHalf, z: sz, sx, sz: sgnZ, y0: 10.8, y1: 17.2, count: 4, size: 0.44 });
    }
  }
  // Glowing belfry lancet openings on all 4 sides of the tower (y = 14.3..17.0 m)
  addArchedWindow(b, { x: 0, y: 14.35, z: tz1, w: 1.55, h: 2.65, face: '+z', pointed: true });
  addArchedWindow(b, { x: 0, y: 14.35, z: tz0, w: 1.55, h: 2.65, face: '-z', pointed: true });
  addArchedWindow(b, { x: tHalf, y: 14.35, z: tcz, w: 1.55, h: 2.65, face: '+x', pointed: true });
  addArchedWindow(b, { x: -tHalf, y: 14.35, z: tcz, w: 1.55, h: 2.65, face: '-x', pointed: true });

  // Octagonal brick belfry drum (y = 17.7..20.2 m)
  addPolyFrustum(b, { cx: 0, cz: tcz, y0: 17.72, y1: 20.0, r0: 2.08, r1: 1.96, sides: 8, hex: CIVIC_PAL.brickGrey });
  addPolyFrustum(b, { cx: 0, cz: tcz, y0: 20.0, y1: 20.32, r0: 2.18, r1: 2.18, sides: 8, hex: CIVIC_PAL.stoneLight });

  // Tall octagonal green-patina copper spire (y = 20.32..26.55 m)
  addPolyFrustum(b, { cx: 0, cz: tcz, y0: 20.32, y1: 23.6, r0: 2.05, r1: 1.05, sides: 8, hex: CIVIC_PAL.copperPatina });
  addPolyFrustum(b, { cx: 0, cz: tcz, y0: 23.6, y1: 26.55, r0: 1.05, r1: 0.14, sides: 8, hex: CIVIC_PAL.copperSun });

  // Gilded orb & Latin cross finial reaching exact height y = 28.50 m
  addPolyFrustum(b, { cx: 0, cz: tcz, y0: 26.45, y1: 26.95, r0: 0.24, r1: 0.16, sides: 6, hex: CIVIC_PAL.goldTrim });
  addBox(b, -0.09, 0.09, 26.95, 28.50, tcz - 0.09, tcz + 0.09, CIVIC_PAL.goldTrim, BUCKET.MATTE);
  addBox(b, -0.62, 0.62, 27.80, 27.98, tcz - 0.08, tcz + 0.08, CIVIC_PAL.goldTrim, BUCKET.MATTE);

  // 7) Courtyard lamps, stone benches & 4 mature sculpted zelkova trees framing the cathedral yard.
  addHeritageLamp(b, { x: -4.2, z: 12.6, y: yYard, h: 3.6 });
  addHeritageLamp(b, { x: 4.2, z: 12.6, y: yYard, h: 3.6 });
  addCampusBench(b, { x: -6.8, z: 13.8, y: yYard, ry: 0 });
  addCampusBench(b, { x: 6.8, z: 13.8, y: yYard, ry: 0 });

  const treeSpots = [
    { x: -7.7, z: 11.4, scale: 0.92, seed: 301 },
    { x: 7.7, z: 11.4, scale: 0.88, seed: 317 },
    { x: -7.8, z: -12.6, scale: 0.94, seed: 331 },
    { x: 7.8, z: -12.6, scale: 0.90, seed: 349 },
  ];
  for (const t of treeSpots) {
    addBox(b, t.x - 1.25, t.x + 1.25, yYard, yYard + 0.26, t.z - 1.25, t.z + 1.25, CIVIC_PAL.stoneMid, BUCKET.MATTE);
    addCourtyardZelkova(b, { x: t.x, z: t.z, y: yYard + 0.24, scale: t.scale, seed: t.seed });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-modern-brick-hall.glb
// Early-1900s Korean Open-Port Modern Red-Brick Heritage Hall and Courtyard
// Footprint: ~26 m x 18 m | Height: ~14.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildModernBrickHall() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.08 },
    emissive: [0.88, 0.68, 0.34],
    seed: 1906,
  });

  // 1) Deep granite plinth skirt (26 m x 18 m, minY = -6.0 m) + courtyard paving.
  addTerrainPlinthSkirt(b, {
    x0: -12.88, x1: 12.88, z0: -8.88, z1: 8.88,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b8b2a6', sideHex: '#7e7971', copingHex: '#9e988e',
    batter: 0.35, courses: 2,
  });
  const yYard = 0.32;
  addBox(b, -12.7, 12.7, 0.0, yYard, -8.7, 8.7, CIVIC_PAL.granitePlaza, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-3.5, yYard + 0.02, 8.6], [3.5, yYard + 0.02, 8.6], [3.5, yYard + 0.02, 5.2], [-3.5, yYard + 0.02, 5.2], CIVIC_PAL.graniteAxis);

  // 2) Wrought-iron low perimeter fence with alternating brick & granite posts along front edge (+Z).
  for (const sx of [-1, 1]) {
    const xInner = sx * 3.8;
    const xOuter = sx * 12.4;
    const xMin = Math.min(xInner, xOuter), xMax = Math.max(xInner, xOuter);
    addBox(b, xMin, xMax, yYard, yYard + 0.48, 8.25, 8.60, CIVIC_PAL.graniteRustic, BUCKET.MATTE);
    addBox(b, xMin, xMax, yYard + 1.28, yYard + 1.36, 8.38, 8.47, CIVIC_PAL.ironDark, BUCKET.MATTE);
    addBox(b, xMin, xMax, yYard + 0.60, yYard + 0.66, 8.38, 8.47, CIVIC_PAL.ironDark, BUCKET.MATTE);
    // Crisp double-sided wrought-iron fence pickets (lean quad pairs)
    for (let px = xMin + 1.15; px < xMax - 0.65; px += 1.45) {
      b.pushQuad(BUCKET.MATTE, [px - 0.04, yYard + 0.48, 8.43], [px + 0.04, yYard + 0.48, 8.43], [px + 0.04, yYard + 1.44, 8.43], [px - 0.04, yYard + 1.44, 8.43], CIVIC_PAL.ironDark);
      b.pushQuad(BUCKET.MATTE, [px + 0.04, yYard + 0.48, 8.41], [px - 0.04, yYard + 0.48, 8.41], [px - 0.04, yYard + 1.44, 8.41], [px + 0.04, yYard + 1.44, 8.41], CIVIC_PAL.ironDark);
    }
    for (const px of [sx * 3.8, sx * 8.1, sx * 12.4]) {
      const ph = Math.abs(px) < 4.5 ? 2.10 : 1.65;
      addBox(b, px - 0.36, px + 0.36, yYard, yYard + ph, 8.12, 8.72, CIVIC_PAL.brickMain, BUCKET.MATTE);
      addBox(b, px - 0.42, px + 0.42, yYard + ph, yYard + ph + 0.20, 8.06, 8.78, CIVIC_PAL.stoneLight, BUCKET.MATTE);
    }
  }

  // 3) Main Two-Story Open-Port Red-Brick Hall (x: -9.4..+9.4, z: -5.8..+3.2).
  const yFloor = 1.02;
  const yMid = 4.35;
  const yEave = 8.15;

  addBox(b, -9.65, 9.65, yYard, yFloor, -6.05, 3.45, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addBox(b, -9.4, 9.4, yFloor, yMid, -5.8, 3.2, CIVIC_PAL.graniteRustic, BUCKET.MATTE);
  for (const gy of [2.15, 3.25]) {
    addBox(b, -9.46, 9.46, gy, gy + 0.12, -5.86, 3.26, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  }
  addBox(b, -9.62, 9.62, yMid - 0.14, yMid + 0.24, -6.02, 3.42, CIVIC_PAL.stoneLight, BUCKET.MATTE);

  addBox(b, -9.4, 9.4, yMid + 0.24, yEave, -5.8, 3.2, CIVIC_PAL.brickMain, BUCKET.MATTE);
  addBox(b, -9.72, 9.72, yEave - 0.24, yEave + 0.06, -6.12, 3.52, CIVIC_PAL.stoneLight, BUCKET.MATTE);

  for (const [cx, sx] of [[-9.4, -1], [9.4, 1]]) {
    for (const [cz, sz] of [[-5.8, -1], [3.2, 1]]) {
      addCornerQuoins(b, { x: cx, z: cz, sx, sz, y0: yMid + 0.28, y1: yEave - 0.30, count: 4, size: 0.52 });
    }
  }

  // 4) Central Projecting Triangular-Pediment Portico & Granite Entry Steps (x: -3.5..+3.5, z: +3.2..+5.3).
  for (let i = 0; i < 4; i++) {
    const sy0 = yYard + (i / 4) * (yFloor - yYard);
    const sy1 = yYard + ((i + 1) / 4) * (yFloor - yYard);
    const sz1 = 7.0 - i * 0.50;
    addBox(b, -3.65, 3.65, sy0, sy1, 5.1, sz1, i % 2 === 0 ? CIVIC_PAL.stoneLight : CIVIC_PAL.stoneMid, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    addBox(b, sx * 3.72 - 0.28, sx * 3.72 + 0.28, yYard, yFloor + 0.22, 5.05, 7.05, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  }

  addBox(b, -3.55, 3.55, yYard, yFloor, 3.2, 5.35, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addBox(b, -3.35, 3.35, yFloor, yMid, 3.2, 4.15, CIVIC_PAL.graniteRustic, BUCKET.MATTE);
  addBox(b, -3.35, 3.35, yMid, yEave, 3.2, 4.15, CIVIC_PAL.brickWarm, BUCKET.MATTE);
  for (const cx of [-3.10, -1.55, 1.55, 3.10]) {
    addBox(b, cx - 0.30, cx + 0.30, yFloor, yFloor + 0.45, 4.72, 5.32, CIVIC_PAL.stoneLight, BUCKET.MATTE);
    addPolyFrustum(b, { cx, cz: 5.02, y0: yFloor + 0.45, y1: yEave - 0.45, r0: 0.24, r1: 0.20, sides: 6, hex: CIVIC_PAL.stoneLight });
  }
  addBox(b, -3.62, 3.62, yEave - 0.42, yEave + 0.16, 3.2, 5.42, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  addGableRoof(b, {
    x0: -3.55, x1: 3.55, z0: 3.1, z1: 5.35,
    eaveY: yEave + 0.16, ridgeY: yEave + 2.15, overhang: 0.24, axis: 'z',
    roofHex: CIVIC_PAL.slateDark, roofShadeHex: CIVIC_PAL.slateMid,
    gableHex: CIVIC_PAL.brickMain, trimHex: CIVIC_PAL.stoneLight, ridgeHex: CIVIC_PAL.copperPatina,
  });
  addPolyFrustum(b, { cx: 0, cz: 5.36, y0: yEave + 0.62, y1: yEave + 1.32, r0: 0.36, r1: 0.36, sides: 6, hex: CIVIC_PAL.stoneLight });

  addBox(b, -1.42, 1.42, yFloor, 4.02, 4.05, 4.24, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-1.20, yFloor, 4.26], [1.20, yFloor, 4.26], [1.20, 3.42, 4.26], [-1.20, 3.42, 4.26], CIVIC_PAL.timberDoor);
  b.pushQuad(BUCKET.GLOW, [-1.15, 3.48, 4.26], [1.15, 3.48, 4.26], [0.82, 4.02, 4.26], [-0.82, 4.02, 4.26], CIVIC_PAL.glowAmber);
  addArchedWindow(b, { x: 0, y: 5.05, z: 4.15, w: 1.45, h: 2.35, face: '+z', pointed: false });

  // 5) Arched windows with stone surrounds & warm evening interior glow across all 4 elevations.
  for (const wx of [-7.35, -5.05, 5.05, 7.35]) {
    addArchedWindow(b, { x: wx, y: 1.75, z: 3.2, w: 1.20, h: 2.10, face: '+z' });
    addArchedWindow(b, { x: wx, y: 5.05, z: 3.2, w: 1.20, h: 2.25, face: '+z' });
  }
  for (const wx of [-6.0, 0.0, 6.0]) {
    addArchedWindow(b, { x: wx, y: 1.75, z: -5.8, w: 1.25, h: 2.05, face: '-z' });
    addArchedWindow(b, { x: wx, y: 5.05, z: -5.8, w: 1.25, h: 2.20, face: '-z' });
  }
  for (const sx of [-1, 1]) {
    const face = sx > 0 ? '+x' : '-x';
    for (const wz of [-3.3, 0.7]) {
      addArchedWindow(b, { x: sx * 9.4, y: 1.75, z: wz, w: 1.20, h: 2.05, face });
      addArchedWindow(b, { x: sx * 9.4, y: 5.05, z: wz, w: 1.20, h: 2.20, face });
    }
  }

  // 6) Steep hipped dark-slate roof (y = 8.15..11.10 m) + central clock/ventilation cupola (to y = 14.0 m).
  addHippedRoof(b, {
    x0: -9.4, x1: 9.4, z0: -5.8, z1: 3.2,
    eaveY: yEave + 0.06, ridgeY: 11.05, ridgeHalfX: 4.8, overhang: 0.58,
  });

  for (const dx of [-5.8, 5.8]) {
    addBox(b, dx - 0.72, dx + 0.72, 8.65, 9.75, 1.45, 2.55, CIVIC_PAL.stoneLight, BUCKET.MATTE);
    b.pushQuad(BUCKET.GLOW, [dx - 0.45, 8.90, 2.58], [dx + 0.45, 8.90, 2.58], [dx + 0.45, 9.60, 2.58], [dx - 0.45, 9.60, 2.58], CIVIC_PAL.glowAmber);
    addGableRoof(b, {
      x0: dx - 0.78, x1: dx + 0.78, z0: 1.30, z1: 2.65,
      eaveY: 9.75, ridgeY: 10.42, overhang: 0.16, axis: 'z',
      roofHex: CIVIC_PAL.copperPatina, roofShadeHex: CIVIC_PAL.copperShade,
      gableHex: CIVIC_PAL.stoneLight, trimHex: CIVIC_PAL.stoneLight, ridgeHex: CIVIC_PAL.copperSun,
    });
  }

  const cupZ = -1.3;
  addBox(b, -1.45, 1.45, 10.35, 11.45, cupZ - 1.45, cupZ + 1.45, CIVIC_PAL.brickMain, BUCKET.MATTE);
  addBox(b, -1.58, 1.58, 11.35, 11.58, cupZ - 1.58, cupZ + 1.58, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0, cz: cupZ, y0: 11.58, y1: 12.52, r0: 1.22, r1: 1.18, sides: 8, hex: CIVIC_PAL.stoneLight });
  b.pushQuad(BUCKET.GLOW, [-0.46, 11.72, cupZ + 1.16], [0.46, 11.72, cupZ + 1.16], [0.46, 12.38, cupZ + 1.16], [-0.46, 12.38, cupZ + 1.16], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [0.46, 11.72, cupZ - 1.16], [-0.46, 11.72, cupZ - 1.16], [-0.46, 12.38, cupZ - 1.16], [0.46, 12.38, cupZ - 1.16], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [1.16, 11.72, cupZ + 0.46], [1.16, 11.72, cupZ - 0.46], [1.16, 12.38, cupZ - 0.46], [1.16, 12.38, cupZ + 0.46], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-1.16, 11.72, cupZ - 0.46], [-1.16, 11.72, cupZ + 0.46], [-1.16, 12.38, cupZ + 0.46], [-1.16, 12.38, cupZ - 0.46], CIVIC_PAL.glowWarm);
  addPolyFrustum(b, { cx: 0, cz: cupZ, y0: 12.52, y1: 13.15, r0: 1.32, r1: 0.72, sides: 8, hex: CIVIC_PAL.copperPatina });
  addPolyFrustum(b, { cx: 0, cz: cupZ, y0: 13.15, y1: 13.55, r0: 0.72, r1: 0.14, sides: 8, hex: CIVIC_PAL.copperSun });
  addPolyFrustum(b, { cx: 0, cz: cupZ, y0: 13.55, y1: 14.00, r0: 0.08, r1: 0.02, sides: 4, hex: CIVIC_PAL.goldTrim });

  // 7) Courtyard lamps, heritage monument plaque, benches & 4 courtyard zelkova trees.
  addHeritageLamp(b, { x: -4.4, z: 6.8, y: yYard, h: 3.4 });
  addHeritageLamp(b, { x: 4.4, z: 6.8, y: yYard, h: 3.4 });
  addCampusBench(b, { x: -7.5, z: 6.4, y: yYard, ry: 0 });
  addCampusBench(b, { x: 7.5, z: 6.4, y: yYard, ry: 0 });

  addBox(b, 5.15, 6.25, yYard, yYard + 0.30, 5.4, 6.1, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addBox(b, 5.30, 6.10, yYard + 0.30, yYard + 1.55, 5.58, 5.92, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [5.38, yYard + 0.92, 5.94], [6.02, yYard + 0.92, 5.94], [6.02, yYard + 1.38, 5.94], [5.38, yYard + 1.38, 5.94], CIVIC_PAL.glowWarm);

  for (const [tx, tz, sc, sd] of [
    [-10.6, 5.2, 0.78, 409],
    [10.6, 5.2, 0.76, 421],
    [-10.6, -5.6, 0.80, 439],
    [10.6, -5.6, 0.78, 457],
  ]) {
    addBox(b, tx - 1.0, tx + 1.0, yYard, yYard + 0.24, tz - 1.0, tz + 1.0, CIVIC_PAL.stoneMid, BUCKET.MATTE);
    addCourtyardZelkova(b, { x: tx, z: tz, y: yYard + 0.22, scale: sc, seed: sd });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-univ-gate-plaza.glb
// Flagship Korean Regional National University Main-Gate Plaza
// Footprint: ~34 m x 22 m | Height: ~13.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildUnivGatePlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.10 },
    emissive: [0.82, 0.74, 0.48],
    seed: 1952,
  });

  // 1) Deep granite campus plaza skirt (34 m x 22 m, minY = -6.0 m) + ceremonial promenade deck.
  addTerrainPlinthSkirt(b, {
    x0: -16.88, x1: 16.88, z0: -10.88, z1: 10.88,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#beb9ae', sideHex: '#7d7a74', copingHex: '#9d9992',
    batter: 0.35, courses: 2,
  });
  const yPlaza = 0.34;
  addBox(b, -16.7, 16.7, 0.0, yPlaza, -10.7, 10.7, CIVIC_PAL.granitePlaza, BUCKET.MATTE);
  addBox(b, -5.6, 5.6, yPlaza, yPlaza + 0.04, -10.5, 10.5, CIVIC_PAL.graniteAxis, BUCKET.MATTE);
  for (const pz of [-8.8, -4.4, 0.0, 4.4, 8.8]) {
    addBox(b, -5.6, 5.6, yPlaza + 0.04, yPlaza + 0.06, pz - 0.18, pz + 0.18, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    addBox(b, sx * 10.2 - 3.6, sx * 10.2 + 3.6, yPlaza, yPlaza + 0.18, 8.2, 10.4, CIVIC_PAL.stoneLight, BUCKET.MATTE);
    addBox(b, sx * 10.2 - 3.4, sx * 10.2 + 3.4, yPlaza + 0.18, yPlaza + 0.34, 7.6, 9.8, CIVIC_PAL.stoneMid, BUCKET.MATTE);
  }

  // 2) Monumental Paired Stone-and-Concrete University Gateway Pylons + Architectural Lintel Archway (z = -1.7..+1.7).
  const yGateBot = yPlaza;
  const yLintelBot = 8.45;
  const yLintelTop = 10.85;

  for (const sx of [-1, 1]) {
    const pxIn = sx * 5.85;
    const pxOut = sx * 9.35;
    const x0 = Math.min(pxIn, pxOut), x1 = Math.max(pxIn, pxOut);
    addBox(b, x0 - 0.35, x1 + 0.35, yGateBot, yGateBot + 0.72, -2.05, 2.05, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, x0, x1, yGateBot + 0.72, 11.45, -1.65, 1.65, CIVIC_PAL.concreteLight, BUCKET.MATTE);
    const cx = (x0 + x1) * 0.5;
    for (const dx of [-0.95, 0, 0.95]) {
      addBox(b, cx + dx - 0.22, cx + dx + 0.22, yGateBot + 0.72, 11.20, 1.62, 1.82, CIVIC_PAL.graniteDark, BUCKET.MATTE);
      addBox(b, cx + dx - 0.22, cx + dx + 0.22, yGateBot + 0.72, 11.20, -1.82, -1.62, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    }
    const xSlot = sx > 0 ? x0 - 0.04 : x1 + 0.04;
    if (sx > 0) {
      b.pushQuad(BUCKET.GLOW, [xSlot, yGateBot + 1.1, 0.35], [xSlot, yGateBot + 1.1, -0.35], [xSlot, yLintelBot - 0.2, -0.35], [xSlot, yLintelBot - 0.2, 0.35], CIVIC_PAL.glowWarm);
    } else {
      b.pushQuad(BUCKET.GLOW, [xSlot, yGateBot + 1.1, -0.35], [xSlot, yGateBot + 1.1, 0.35], [xSlot, yLintelBot - 0.2, 0.35], [xSlot, yLintelBot - 0.2, -0.35], CIVIC_PAL.glowWarm);
    }
    addBox(b, x0 - 0.22, x1 + 0.22, 11.45, 11.82, -1.85, 1.85, CIVIC_PAL.graniteDark, BUCKET.MATTE);

    const wx0 = sx > 0 ? 9.35 : -13.6;
    const wx1 = sx > 0 ? 13.6 : -9.35;
    addBox(b, wx0, wx1, yGateBot, 4.35, -0.95, 0.95, CIVIC_PAL.concreteMid, BUCKET.MATTE);
    addBox(b, wx0 - 0.10, wx1 + 0.10, 4.35, 4.65, -1.12, 1.12, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    const fx = sx * 11.5;
    addTaperedBox(b, fx - 0.65, fx + 0.65, -1.15, 1.15, fx - 0.38, fx + 0.38, -0.82, 0.82, 4.65, 7.15, CIVIC_PAL.stoneLight, true, BUCKET.MATTE);
  }

  addBox(b, -10.6, 10.6, yLintelBot, yLintelTop, -1.85, 1.85, CIVIC_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -6.2, 6.2, yLintelBot - 0.22, yLintelBot, -1.35, 1.35, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  for (const lx of [-3.6, 0, 3.6]) {
    b.pushQuad(BUCKET.GLOW, [lx - 0.45, yLintelBot - 0.24, -0.35], [lx + 0.45, yLintelBot - 0.24, -0.35], [lx + 0.45, yLintelBot - 0.24, 0.35], [lx - 0.45, yLintelBot - 0.24, 0.35], CIVIC_PAL.glowWarm);
  }
  addBox(b, -11.3, 11.3, yLintelTop, yLintelTop + 0.48, -2.25, 2.25, CIVIC_PAL.graniteDark, BUCKET.MATTE);

  addTaperedBox(b, -4.4, 4.4, -1.05, 1.05, -2.5, 2.5, -0.68, 0.68, yLintelTop + 0.48, 12.25, CIVIC_PAL.concreteMid, true, BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const xBase0 = sx > 0 ? 0.20 : -2.65;
    const xBase1 = sx > 0 ? 2.65 : -0.20;
    const xTop0 = sx > 0 ? 0.45 : -3.90;
    const xTop1 = sx > 0 ? 3.90 : -0.45;
    addTaperedBox(b, xBase0, xBase1, -0.42, 0.42, xTop0, xTop1, -0.26, 0.26, 12.20, 13.50, CIVIC_PAL.stoneLight, true, BUCKET.MATTE);
  }
  addBox(b, -0.32, 0.32, 12.15, 13.15, -0.32, 0.32, CIVIC_PAL.glowWarm, BUCKET.GLOW);

  for (const sz of [1.86, -1.86]) {
    const out = sz > 0 ? 0.16 : -0.16;
    const za = Math.min(sz, sz + out), zb = Math.max(sz, sz + out);
    addBox(b, -5.6, 5.6, 8.95, 10.42, za, zb, CIVIC_PAL.ironDark, BUCKET.MATTE);
    const zFace = sz > 0 ? zb + 0.02 : za - 0.02;
    const pushSign = (x0, y0, x1, y1, hex, bucket) => {
      if (sz > 0) b.pushQuad(bucket, [x0, y0, zFace], [x1, y0, zFace], [x1, y1, zFace], [x0, y1, zFace], hex);
      else b.pushQuad(bucket, [x1, y0, zFace], [x0, y0, zFace], [x0, y1, zFace], [x1, y1, zFace], hex);
    };
    pushSign(-4.65, 9.25, -3.75, 10.12, CIVIC_PAL.glowCool, BUCKET.GLOW);
    pushSign(-3.15, 9.74, 4.45, 10.04, CIVIC_PAL.glowWarm, BUCKET.GLOW);
    pushSign(-3.15, 9.30, 3.20, 9.52, CIVIC_PAL.glowCool, BUCKET.GLOW);
  }

  addBox(b, 10.2, 13.4, yPlaza, yPlaza + 2.85, -3.4, -1.0, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 9.85, 13.75, yPlaza + 2.85, yPlaza + 3.15, -3.75, -0.75, CIVIC_PAL.concreteLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [10.45, yPlaza + 1.25, -0.97], [13.15, yPlaza + 1.25, -0.97], [13.15, yPlaza + 2.55, -0.97], [10.45, yPlaza + 2.55, -0.97], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [10.17, yPlaza + 1.25, -3.15], [10.17, yPlaza + 1.25, -1.25], [10.17, yPlaza + 2.55, -1.25], [10.17, yPlaza + 2.55, -3.15], CIVIC_PAL.glowWarm);

  // 3) Tiered Granite Reflection Fountain Plaza (campus side, z = -8.4..-4.6, strict 2-draw-call wet slate + LED rim).
  const fz0 = -8.4, fz1 = -4.6;
  const fcz = (fz0 + fz1) * 0.5;
  addBox(b, -4.3, 4.3, yPlaza, yPlaza + 0.48, fz0, fz1, CIVIC_PAL.stoneMid, BUCKET.MATTE);
  addBox(b, -3.9, 3.9, yPlaza + 0.44, yPlaza + 0.52, fz0 + 0.4, fz1 - 0.4, CIVIC_PAL.poolFloor, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-3.85, yPlaza + 0.53, fz1 - 0.35], [3.85, yPlaza + 0.53, fz1 - 0.35], [3.85, yPlaza + 0.53, fz1 - 0.48], [-3.85, yPlaza + 0.53, fz1 - 0.48], CIVIC_PAL.glowCool);
  b.pushQuad(BUCKET.GLOW, [3.85, yPlaza + 0.53, fz0 + 0.35], [-3.85, yPlaza + 0.53, fz0 + 0.35], [-3.85, yPlaza + 0.53, fz0 + 0.48], [3.85, yPlaza + 0.53, fz0 + 0.48], CIVIC_PAL.glowCool);
  addBox(b, -1.25, 1.25, yPlaza + 0.50, yPlaza + 1.05, fcz - 0.95, fcz + 0.95, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0, cz: fcz, y0: yPlaza + 1.05, y1: yPlaza + 2.35, r0: 0.35, r1: 0.16, sides: 8, hex: CIVIC_PAL.poolEdge });
  addBlob(b, {
    x: 0, y: yPlaza + 2.55, z: fcz,
    rx: 0.58, ry: 0.52, rz: 0.58,
    shadeHex: '#6c98a8', midHex: '#9ac0ce', sunHex: '#d9eef5',
    jit: 0.08, sub: 0, flattenBottom: 0.2, seed: 505,
  });

  // 4) Iconic Carved Granite University Monument Stone (pyojiseok) on the front-left plaza (x = -11.2, z = +5.8).
  const mx = -11.2, mz = 5.8;
  addBox(b, mx - 2.3, mx + 2.3, yPlaza, yPlaza + 0.36, mz - 1.1, mz + 1.1, CIVIC_PAL.stoneDark, BUCKET.MATTE);
  addBox(b, mx - 1.85, mx + 1.85, yPlaza + 0.36, yPlaza + 2.45, mz - 0.52, mz + 0.52, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, mx - 1.95, mx + 1.95, yPlaza + 2.45, yPlaza + 2.65, mz - 0.58, mz + 0.58, CIVIC_PAL.stoneLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [mx - 1.45, yPlaza + 1.65, mz + 0.54], [mx + 1.45, yPlaza + 1.65, mz + 0.54], [mx + 1.45, yPlaza + 1.92, mz + 0.54], [mx - 1.45, yPlaza + 1.92, mz + 0.54], CIVIC_PAL.stoneLight);
  b.pushQuad(BUCKET.MATTE, [mx - 1.15, yPlaza + 1.22, mz + 0.54], [mx + 1.15, yPlaza + 1.22, mz + 0.54], [mx + 1.15, yPlaza + 1.40, mz + 0.54], [mx - 1.15, yPlaza + 1.40, mz + 0.54], CIVIC_PAL.goldTrim);
  b.pushQuad(BUCKET.GLOW, [mx - 1.55, yPlaza + 0.38, mz + 0.82], [mx + 1.55, yPlaza + 0.38, mz + 0.82], [mx + 1.55, yPlaza + 0.48, mz + 0.68], [mx - 1.55, yPlaza + 0.48, mz + 0.68], CIVIC_PAL.glowWarm);

  // 5) Campus promenade bollards, modern granite-and-cedar benches, and stately Ginkgo + Zelkova avenue trees.
  for (const sx of [-1, 1]) {
    for (const bz of [-9.4, -5.0, 4.8, 9.2]) {
      addCampusBollard(b, { x: sx * 6.1, z: bz, y: yPlaza });
    }
    addCampusBench(b, { x: sx * 8.4, z: 5.8, y: yPlaza, ry: sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 });
    addCampusBench(b, { x: sx * 8.4, z: -6.4, y: yPlaza, ry: sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5 });
  }

  // Avenue of golden Ginkgo trees (front) & lush Zelkova trees (campus interior) neatly within 34 m x 22 m.
  const ginkgoSpots = [
    { x: -14.1, z: 6.4, scale: 0.86, seed: 601, autumn: true },
    { x: 14.1, z: 6.4, scale: 0.84, seed: 619, autumn: true },
    { x: 11.2, z: 5.8, scale: 0.78, seed: 631, autumn: true },
  ];
  for (const g of ginkgoSpots) {
    addBox(b, g.x - 1.3, g.x + 1.3, yPlaza, yPlaza + 0.36, g.z - 1.3, g.z + 1.3, CIVIC_PAL.stoneMid, BUCKET.MATTE);
    addGinkgoTree(b, { x: g.x, z: g.z, y: yPlaza + 0.34, scale: g.scale, autumn: g.autumn, seed: g.seed, detail: 'low' });
  }

  const zelkovaSpots = [
    { x: -13.6, z: -6.6, scale: 0.90, seed: 647 },
    { x: 13.6, z: -6.6, scale: 0.88, seed: 661 },
  ];
  for (const zt of zelkovaSpots) {
    addBox(b, zt.x - 1.35, zt.x + 1.35, yPlaza, yPlaza + 0.36, zt.z - 1.35, zt.z + 1.35, CIVIC_PAL.stoneMid, BUCKET.MATTE);
    addCourtyardZelkova(b, { x: zt.x, z: zt.z, y: yPlaza + 0.34, scale: zt.scale, seed: zt.seed });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Generators
// ============================================================================

const ARCHETYPES = {
  cathedral: {
    id: 'shared-kr-historic-cathedral',
    prefix: 'shared_kr_historic_cathedral',
    name: 'Korean Historic Red-Brick Cathedral and Courtyard (한국 근대 적벽돌 성당과 광장)',
    origin: [128.5877, 35.8685],
    notes: 'Original reusable procedural GLB of an early-20th-century Korean red-and-grey brick Romanesque/Gothic cathedral and stone courtyard, generated by scripts/gen-reusable-kr-civic-campus.mjs and reused across historic regional cathedrals in scripts/regional-landmarks/reusable/civic-campus.json. Features a 6.0 m deep granite terrace skirt, wide entry stairs, arched brick facade with white stone stringcourses, rose window and lancet stained-glass windows with warm evening glow, central brick bell spire with green-patina copper roof and cross finial, pitched slate nave and transept roofs, heritage lamps, and courtyard zelkova trees (est, approxFacade, approxDims).',
    build: buildHistoricCathedral,
    makeBaseColl: baseH => [
      // Main basilica nave & apse body
      [-5.95, 5.95, -14.9, 7.5, +(baseH * 0.56).toFixed(2)],
      // Projecting transept wings
      [-8.2, 8.2, -6.3, -1.1, +(baseH * 0.50).toFixed(2)],
      // Front bell tower footprint
      [-2.6, 2.6, 3.1, 8.25, +baseH.toFixed(2)],
    ],
  },
  brick_hall: {
    id: 'shared-kr-modern-brick-hall',
    prefix: 'shared_kr_modern_brick_hall',
    name: 'Korean Open-Port Modern Red-Brick Heritage Hall (한국 근대 개항장 적벽돌 역사관과 광장)',
    origin: [126.7115, 35.9908],
    notes: 'Original reusable procedural GLB of an early-1900s Korean open-port modern red-brick civic heritage hall and fenced courtyard, generated by scripts/gen-reusable-kr-civic-campus.mjs and reused across regional open-port heritage buildings in scripts/regional-landmarks/reusable/civic-campus.json. Features a 6.0 m deep granite plinth skirt, rusticated granite ground story, red-brick upper story with white granite corner quoins and arched glowing windows, central triangular-pediment portico with stone stairs, steep hipped dark-slate roof with copper-domed central cupola, wrought-iron low fence, courtyard lamps, and zelkova trees (est, approxFacade, approxDims).',
    build: buildModernBrickHall,
    makeBaseColl: baseH => [
      // Main two-story brick hall footprint
      [-9.55, 9.55, -5.95, 3.35, +baseH.toFixed(2)],
      // Portico flanking column blocks (central entry steps remain open)
      [-3.55, -1.35, 3.35, 5.35, +(baseH * 0.72).toFixed(2)],
      [1.35, 3.55, 3.35, 5.35, +(baseH * 0.72).toFixed(2)],
      // Front wrought-iron fence wing curbs (central 7.6 m gate remains open)
      [-12.6, -3.7, 8.05, 8.75, 2.1],
      [3.7, 12.6, 8.05, 8.75, 2.1],
    ],
  },
  univ_gate: {
    id: 'shared-kr-univ-gate-plaza',
    prefix: 'shared_kr_univ_gate_plaza',
    name: 'Regional University Symbolic Main Gate Plaza (지방 거점대학 정문 상징 게이트와 캠퍼스 광장)',
    origin: [127.3627, 36.3702],
    notes: 'Original reusable procedural GLB of a flagship Korean regional university symbolic main-gate plaza, generated by scripts/gen-reusable-kr-civic-campus.mjs and reused across 8 major regional university entrances in scripts/regional-landmarks/reusable/civic-campus.json. Features a 6.0 m deep granite plaza skirt, wide open pedestrian promenade, paired stone-and-concrete gateway pylons with spanning architectural lintel, winged crest finial, illuminated geometric emblem fascia, campus info booth, granite monument stone, tiered reflection fountain, benches, bollards, and ginkgo and zelkova avenue trees (est, approxFacade, approxDims).',
    build: buildUnivGatePlaza,
    makeBaseColl: baseH => [
      // Left monumental gate pylon + wing wall (center promenade x in [-5.8, +5.8] fully walkable)
      [-13.7, -5.75, -1.95, 1.95, +baseH.toFixed(2)],
      // Right monumental gate pylon + wing wall + info booth
      [5.75, 13.7, -3.55, 1.95, +baseH.toFixed(2)],
      // Tiered reflection fountain basin on campus axis
      [-4.35, 4.35, -8.45, -4.55, 2.9],
      // Granite university monument stone on front-left plaza
      [-13.7, -9.1, 4.65, 6.95, 3.0],
    ],
  },
};

// ============================================================================
// 16 Major Regional Korean Civic, Heritage & Flagship University Sites
// (5 Historic Cathedrals + 5 Open-Port Modern Brick Halls + 8 University Gate Plazas)
// ============================================================================

const CIVIC_CAMPUS_SITES = [
  // --- Historic Cathedrals (5) ---
  // Note: Jeonju Jeondong Cathedral already exists in world-static.json as church-kr-jeondong (~18 m),
  // and Iksan Nabawi has its own model.
  // iksan-nabawi-cathedral: dedicated model, scripts/gen-iksan-nabawi-cathedral.mjs.
  {
    category: 'cathedral',
    id: 'daegu-gyesan-cathedral',
    variant: 'cathedral',
    name: '대구 계산성당',
    enName: 'Daegu Gyesan Cathedral',
    gu: '대구 중구',
    enGu: 'Jung-gu, Daegu',
    lat: 35.8685,
    lon: 128.5877,
    ry: 1.57,
    scale: 1.04,
  },
  {
    category: 'cathedral',
    id: 'incheon-dapdong-cathedral',
    variant: 'cathedral',
    name: '인천 답동성당',
    enName: 'Incheon Dapdong Cathedral',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4729,
    lon: 126.6292,
    ry: -0.78,
    scale: 1.00,
  },
  {
    category: 'cathedral',
    id: 'gongju-jungdong-cathedral',
    variant: 'cathedral',
    name: '공주 중동성당',
    enName: 'Gongju Jungdong Cathedral',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.4533,
    lon: 127.1257,
    ry: 2.18,
    scale: 0.96,
  },
  {
    category: 'cathedral',
    id: 'asan-gongseri-cathedral',
    variant: 'cathedral',
    name: '아산 공세리성당',
    enName: 'Asan Gongseri Cathedral',
    gu: '충남 아산시',
    enGu: 'Asan, Chungnam',
    lat: 36.8834,
    lon: 126.9120,
    ry: 0.52,
    scale: 0.98,
  },

  // --- Open-Port Modern Red-Brick Heritage Halls (5) ---
  // gunsan-old-customs-house: dedicated model, scripts/gen-gunsan-old-customs-house.mjs.
  {
    category: 'brick_hall',
    id: 'busan-provisional-capital-hall',
    variant: 'brick_hall',
    name: '부산 임시수도정부청사',
    enName: 'Busan Provisional Capital Government Building',
    gu: '부산 서구',
    enGu: 'Seo-gu, Busan',
    lat: 35.1040,
    lon: 129.0193,
    ry: -1.12,
    scale: 1.06,
  },
  {
    category: 'brick_hall',
    id: 'incheon-open-port-hall',
    variant: 'brick_hall',
    name: '인천 개항박물관',
    enName: 'Incheon Open Port Museum',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4733,
    lon: 126.6213,
    ry: -2.35,
    scale: 0.98,
  },
  {
    category: 'brick_hall',
    id: 'gwangju-yangnim-missionary-hall',
    variant: 'brick_hall',
    name: '광주 양림동 근대역사관',
    enName: 'Gwangju Yangnim-dong Modern History Hall',
    gu: '광주 남구',
    enGu: 'Nam-gu, Gwangju',
    lat: 35.1387,
    lon: 126.9154,
    ry: 0.85,
    scale: 0.96,
  },
  {
    category: 'brick_hall',
    id: 'daejeon-old-chungnam-office',
    variant: 'brick_hall',
    name: '대전 근현대사전시관 구 충남도청',
    enName: 'Daejeon Modern History Exhibition Hall (Former Chungnam Provincial Office)',
    gu: '대전 중구',
    enGu: 'Jung-gu, Daejeon',
    lat: 36.3263,
    lon: 127.4201,
    ry: 1.42,
    scale: 1.08,
  },

  // --- Flagship Regional University Gate Plazas (8) ---
  {
    category: 'univ_gate',
    id: 'daejeon-kaist-main-gate',
    variant: 'univ_gate',
    name: '대전 카이스트 정문 광장',
    enName: 'KAIST Main Gate Plaza, Daejeon',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.3702,
    lon: 127.3627,
    ry: 0.62,
    scale: 1.02,
  },
  {
    category: 'univ_gate',
    id: 'busan-pnu-main-gate',
    variant: 'univ_gate',
    name: '부산대학교 정문 광장',
    enName: 'Pusan National University Main Gate Plaza',
    gu: '부산 금정구',
    enGu: 'Geumjeong-gu, Busan',
    lat: 35.2314,
    lon: 129.0840,
    ry: 1.48,
    scale: 1.04,
  },
  {
    category: 'univ_gate',
    id: 'daegu-knu-main-gate',
    variant: 'univ_gate',
    name: '경북대학교 북문 광장',
    enName: 'Kyungpook National University North Gate Plaza',
    gu: '대구 북구',
    enGu: 'Buk-gu, Daegu',
    lat: 35.8923,
    lon: 128.6108,
    ry: 3.05,
    scale: 1.02,
  },
  {
    category: 'univ_gate',
    id: 'gwangju-cnu-main-gate',
    variant: 'univ_gate',
    name: '전남대학교 정문 광장',
    enName: 'Chonnam National University Main Gate Plaza',
    gu: '광주 북구',
    enGu: 'Buk-gu, Gwangju',
    lat: 35.1748,
    lon: 126.9041,
    ry: -0.22,
    scale: 1.04,
  },
  {
    category: 'univ_gate',
    id: 'daejeon-cnu-main-gate',
    variant: 'univ_gate',
    name: '충남대학교 정문 광장',
    enName: 'Chungnam National University Main Gate Plaza',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.3624,
    lon: 127.3449,
    ry: -0.45,
    scale: 1.04,
  },
  {
    category: 'univ_gate',
    id: 'jeonju-jbnu-main-gate',
    variant: 'univ_gate',
    name: '전북대학교 구정문 광장',
    enName: 'Jeonbuk National University Old Main Gate Plaza',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8439,
    lon: 127.1292,
    ry: 0.92,
    scale: 1.00,
  },
  {
    category: 'univ_gate',
    id: 'pohang-postech-plaza',
    variant: 'univ_gate',
    name: '포항공과대학교 청암 광장',
    enName: 'POSTECH Cheongam Plaza, Pohang',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0129,
    lon: 129.3220,
    ry: 2.35,
    scale: 1.00,
  },
  {
    category: 'univ_gate',
    id: 'jeju-jnu-main-gate',
    variant: 'univ_gate',
    name: '제주대학교 아라캠퍼스 정문 광장',
    enName: 'Jeju National University Ara Campus Main Gate Plaza',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.4590,
    lon: 126.5612,
    ry: 2.88,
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

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const existingHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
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

  // 2) Sample real Terrarium DEM elevations for all sites in one batch call.
  const ptsXZ = CIVIC_CAMPUS_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemPoints(ptsXZ, DEM_CACHE);

  // 3) Verify unique IDs, unique Korean/English names, and >= 220 m clearance from existing landmarks and siblings.
  const landmarks = [];
  const siteSummary = [];
  const existingIds = new Set(existingHeroes.map(h => h.id));
  const existingNames = new Set(existingHeroes.map(h => h.name));
  const existingEnNames = new Set(Object.values(enJson));
  const seenIds = new Set();
  const seenNames = new Set();
  const seenEnNames = new Set();

  for (let i = 0; i < CIVIC_CAMPUS_SITES.length; i++) {
    const s = CIVIC_CAMPUS_SITES[i];
    const arch = archStats[s.variant];
    if (!arch) throw new Error(`Unknown variant "${s.variant}" for ${s.id}`);
    if (existingIds.has(s.id) || seenIds.has(s.id)) throw new Error(`Duplicate landmark ID: ${s.id}`);
    if (existingNames.has(s.name) || seenNames.has(s.name)) throw new Error(`Duplicate Korean name: ${s.name}`);
    if (existingEnNames.has(s.enName) || seenEnNames.has(s.enName)) throw new Error(`Duplicate English name: ${s.enName}`);
    seenIds.add(s.id);
    seenNames.add(s.name);
    seenEnNames.add(s.enName);

    const demY = demYs[i];
    if (!Number.isFinite(demY)) throw new Error(`Invalid DEM elevation for ${s.id}: ${demY}`);

    // Clearance >= 220 m vs all existing heroLandmarks.
    let nearestHeroDist = Infinity;
    let nearestHeroId = null;
    for (const h of existingHeroes) {
      if (h.id === s.id) continue;
      const d = distM(s.lat, s.lon, h.lat, h.lon);
      if (d < nearestHeroDist) {
        nearestHeroDist = d;
        nearestHeroId = h.id;
      }
    }
    if (nearestHeroDist < 220) {
      throw new Error(`${s.id}: too close to existing landmark ${nearestHeroId} (${nearestHeroDist.toFixed(1)} m < 220 m)`);
    }

    // Clearance >= 220 m vs all sibling sites.
    for (let j = 0; j < CIVIC_CAMPUS_SITES.length; j++) {
      if (i === j) continue;
      const d = distM(s.lat, s.lon, CIVIC_CAMPUS_SITES[j].lat, CIVIC_CAMPUS_SITES[j].lon);
      if (d < 220) {
        throw new Error(`${s.id}: too close to sibling ${CIVIC_CAMPUS_SITES[j].id} (${d.toFixed(1)} m < 220 m)`);
      }
    }

    // Ensure gu i18n matches existing public/i18n/en.json if present.
    if (Object.prototype.hasOwnProperty.call(enJson, s.gu) && enJson[s.gu] !== s.enGu) {
      throw new Error(`${s.id}: enGu "${s.enGu}" conflicts with existing en.json "${enJson[s.gu]}" for "${s.gu}"`);
    }

    const scaledH = +(arch.baseHeight * s.scale).toFixed(2);
    const scaledHalfDiag = arch.halfDiag * s.scale;
    const metaR = Math.ceil(scaledHalfDiag) + 1;
    const exclusionRadius = 18;
    const treeClearR = Math.ceil(scaledHalfDiag) + 4;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: s.category,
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
      treeClear: [s.lat, s.lon, treeClearR, s.name],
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
      nearestM: Math.round(nearestHeroDist),
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/civic-campus.json');
  const catalogDoc = {
    catalog: 'reusable-kr-civic-campus',
    batch: 'reusable-kr-civic-campus',
    testFile: 'tests/reusable-kr-civic-campus.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-civic-campus] Generated 3 reusable civic and campus archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-civic-campus] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/civic-campus.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
