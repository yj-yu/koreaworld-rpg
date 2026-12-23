// Generator for 3 reusable Korean Public Civic Hall GLB archetypes plus a
// declarative 18-site nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-convention-center.glb
//   - public/models/heroes/shared-kr-district-court.glb
//   - public/models/heroes/shared-kr-regional-post.glb
//   - contributions/assets/shared-kr-{convention-center,district-court,regional-post}.json
//   - scripts/regional-landmarks/reusable/public-civic-halls.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_public_civic_halls');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Korean Civic Architecture Palette & Helpers (Strict 2 Draw Calls)
// ============================================================================

const CIVIC_PAL = Object.freeze({
  // Granite & limestone civic masonry
  graniteBright: '#dbd6cc',
  graniteLight: '#c8c3b8',
  graniteMid: '#a8a296',
  graniteDark: '#7b766d',
  graniteDeep: '#5d5a53',
  limestoneLight: '#e2dcd0',
  limestoneWarm: '#d5ccb9',
  limestoneMid: '#bfb6a4',
  limestoneDark: '#968e7f',
  plazaLight: '#cfc9be',
  plazaAxis: '#9c968b',
  // Convention aluminum, structural steel & dark bronze
  alumBright: '#e5eaef',
  alumLight: '#cfd7df',
  alumMid: '#aeb8c2',
  steelBlue: '#3c5670',
  steelDark: '#26303b',
  steelMid: '#4c5968',
  steelLight: '#8593a2',
  bronzeDark: '#473a2f',
  bronzeMid: '#6e5742',
  bronzeLight: '#997a54',
  bronzeGold: '#ba924c',
  // Regional central post terracotta-crimson motif (no commercial logos)
  postRed: '#b9362b',
  postRedDark: '#8f261e',
  postTerra: '#c6503b',
  // Glazing encoded in BUCKET.MATTE so drawCalls remains strictly 2
  glassBright: '#5c8aa8',
  glassSky: '#447291',
  glassMid: '#2f5570',
  glassDeep: '#1f394c',
  // Timber, flags & landscaping
  cedarLight: '#bc8850',
  cedarMid: '#946233',
  cedarDark: '#6b4321',
  lawnMid: '#4c6e35',
  soilDark: '#4a4339',
  flagBlue: '#27578c',
  flagWhite: '#eeece6',
  flagCrimson: '#a63335',
  // Warm architectural night glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowLobby: '#f9df96',
  glowSoft: '#fae8b8',
  glowAmber: '#f5c76a',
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
 * Grounded civic plaza bench (cedar/steel or solid granite).
 * Backrest planks embed 2 cm into vertical steel backrest posts (zero air gap).
 */
function addCivicBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.3, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, CIVIC_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, CIVIC_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.82, -0.30, -0.22, CIVIC_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.23, 0.23, CIVIC_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // Backrest plank embeds cleanly into steel posts (-0.24 overlaps post front -0.22)
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.79, -0.24, -0.15, CIVIC_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded civic plaza lamp bollard with enclosed glowing lantern section.
 */
function addCivicBollard(b, { x = 0, z = 0, y = 0, height = 1.04, bodyHex = CIVIC_PAL.graniteDark } = {}) {
  const h = height;
  addBox(b, x - 0.15, x + 0.15, y, y + 0.10, z - 0.15, z + 0.15, CIVIC_PAL.graniteDeep, BUCKET.MATTE);
  addBox(b, x - 0.10, x + 0.10, y + 0.10, y + h - 0.26, z - 0.10, z + 0.10, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.095, x + 0.095, y + h - 0.26, y + h - 0.06, z - 0.095, z + 0.095, CIVIC_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.13, x + 0.13, y + h - 0.06, y + h, z - 0.13, z + 0.13, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Ceremonial granite staircase starting flush at yBot = 0.0 (zero 2 cm slits).
 */
function addCeremonialStairs(b, {
  x0, x1, zTop, zBot, yBot = 0.0, yTop = 0.60, steps = 4,
  stepHex = CIVIC_PAL.graniteBright,
  altHex = CIVIC_PAL.graniteLight,
  cheekHex = CIVIC_PAL.graniteMid,
} = {}) {
  const depth = zBot - zTop;
  const rise = yTop - yBot;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sz1 = zBot - depth * f0;
    const sz0 = zBot - depth * f1;
    const hex = i % 2 === 0 ? stepHex : altHex;
    addBox(b, x0, x1, yBot, sy1, sz0, sz1, hex, BUCKET.MATTE);
  }
  for (const sx of [-1, 1]) {
    const cx0 = sx < 0 ? x0 - 0.58 : x1;
    const cx1 = sx < 0 ? x0 : x1 + 0.58;
    addBox(b, cx0, cx1, yBot, yTop + 0.22, zTop, zBot + 0.12, cheekHex, BUCKET.MATTE);
  }
}

/**
 * Ceremonial 3-flagpole granite plinth with grounded poles and solid anchored banners.
 */
function addFlagpolePlinth(b, {
  cx = 0, cz = 0, y = 0,
  spacing = 1.95,
  heights = [9.8, 11.2, 9.8],
  flagColors = [CIVIC_PAL.flagBlue, CIVIC_PAL.flagWhite, CIVIC_PAL.flagCrimson],
} = {}) {
  const halfSpan = spacing + 0.95;
  addBox(b, cx - halfSpan, cx + halfSpan, y, y + 0.26, cz - 0.88, cz + 0.88, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, cx - halfSpan + 0.26, cx + halfSpan - 0.26, y + 0.26, y + 0.52, cz - 0.62, cz + 0.62, CIVIC_PAL.graniteBright, BUCKET.MATTE);
  const base = y + 0.52;
  for (let i = 0; i < 3; i++) {
    const px = cx + (i - 1) * spacing;
    const h = heights[i];
    addPolyFrustum(b, { cx: px, cz, y0: base - 0.02, y1: base + h, r0: 0.095, r1: 0.055, sides: 6, hex: CIVIC_PAL.alumBright });
    addBox(b, px - 0.09, px + 0.09, base + h, base + h + 0.16, cz - 0.09, cz + 0.09, CIVIC_PAL.bronzeGold, BUCKET.MATTE, { bottom: true });
    // Solid thin rectangular banner anchored cleanly inside flagpole radius (px - 0.01..px + 1.48)
    const fyTop = base + h - 0.24;
    const fyBot = fyTop - 0.96;
    addBox(b, px - 0.01, px + 1.48, fyBot, fyTop, cz - 0.025, cz + 0.025, flagColors[i], BUCKET.MATTE, { bottom: true });
  }
}

/**
 * Grounded civic zelkova tree in a granite planter.
 * Single continuous tapered trunk penetrates deeply into the upper crown blob,
 * and lateral limbs pierce cleanly out from inside the trunk into each lateral blob (0.00 mm gap).
 */
function addCivicZelkova(b, {
  x = 0, z = 0, y = 0, scale = 0.94, seed = 1,
  planterW = 2.6, planterH = 0.44,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.06, z - hw - 0.06, z + hw + 0.06, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.18, x + hw - 0.18, y + planterH - 0.02, y + planterH + 0.08, z - hw + 0.18, z + hw - 0.18, CIVIC_PAL.soilDark, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  // Continuous tapered trunk from planter soil deep into apex crown core
  addPolyFrustum(b, { cx: x, cz: z, y0: by - 0.12, y1: by + 4.45 * s, r0: 0.25 * s, r1: 0.13 * s, sides: 5, hex: '#5b4c3e' });

  addBlob(b, {
    x,
    y: by + 4.55 * s,
    z,
    rx: 2.05 * s,
    ry: 1.18 * s,
    rz: 1.98 * s,
    shadeHex: PALETTE.zelkovaShade,
    midHex: PALETTE.zelkovaMid,
    sunHex: PALETTE.zelkovaSun,
    jit: 0.14,
    sub: 0,
    flattenBottom: 0.65,
    seed: seed + 17,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, by + 2.15 * s, z];
  const limbs = [
    { dx: 1.18, dy: 1.38, dz: 0.55, rx: 1.48, ry: 0.90, rz: 1.42 },
    { dx: -1.14, dy: 1.44, dz: -0.48, rx: 1.44, ry: 0.88, rz: 1.38 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.105 * s, '#6c5a49', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0],
      y: tip[1] + 0.10 * s,
      z: tip[2],
      rx: lb.rx * s,
      ry: lb.ry * s,
      rz: lb.rz * s,
      shadeHex: PALETTE.zelkovaShade,
      midHex: PALETTE.zelkovaMid,
      sunHex: PALETTE.zelkovaSun,
      jit: 0.14,
      sub: 0,
      flattenBottom: 0.65,
      seed: seed + 43 + i * 31,
    });
  }
}

/**
 * Grounded sculpted Korean red pine (sonamu) in a granite courtyard planter.
 * Main leaning trunk and overlapping upper boughs pierce parent walls cleanly (0.00 mm gap).
 */
function addCivicRedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.94,
  leanX = 0.44, leanZ = 0.22, seed = 1,
  planterW = 2.7, planterH = 0.46,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.06, z - hw - 0.06, z + hw + 0.06, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.18, x + hw - 0.18, y + planterH - 0.02, y + planterH + 0.08, z - hw + 0.18, z + hw - 0.18, CIVIC_PAL.lawnMid, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  // Continuous primary leaning trunk from soil directly into apex crown needle pad
  const p0 = [x, by - 0.12, z];
  const pCrown = [x + leanX * 1.04 * s, by + 4.35 * s, z + leanZ * 0.98 * s];
  addStrut(b, p0, pCrown, 0.18 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  // Thicker bark root collar along lower half of trunk (embedded coaxially with wider radius)
  const pLower = [x + leanX * 0.42 * s, by + 1.80 * s, z + leanZ * 0.40 * s];
  addStrut(b, p0, pLower, 0.23 * s, PALETTE.pineBarkBase, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.10 * s,
    z: pCrown[2],
    rx: 1.92 * s,
    ry: 0.66 * s,
    rz: 1.78 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.14,
    sub: 0,
    flattenBottom: 0.56,
    seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.48 * s, by + 2.05 * s, z + leanZ * 0.46 * s];
  const pB2 = [x + leanX * 0.78 * s, by + 3.25 * s, z + leanZ * 0.74 * s];
  const branches = [
    { from: pB1, dx: 1.32, dy: 1.24, dz: 0.56, rx: 1.48, ry: 0.52, rz: 1.36 },
    { from: pB2, dx: -1.20, dy: 0.48, dz: -0.52, rx: 1.38, ry: 0.48, rz: 1.30 },
  ];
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
      flattenBottom: 0.56,
      seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Anchored 3D architectural curtainwall assembly on a solid wall face.
 * Vertical mullions and horizontal spandrel beams are solid 3D boxes penetrating
 * 0.04 m into the parent wall; glass and warm interior glow quads sit cleanly
 * at >= 0.030 m and >= 0.060 m proud of the wall, intersected by the 3D mullions
 * so there are zero floating shells and zero coplanar Z-fighting pairs.
 */
function addAnchoredCurtainWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 6,
  floors = 3,
  mullionHex = CIVIC_PAL.steelDark,
  spandrelHex = CIVIC_PAL.alumMid,
  glassHex = CIVIC_PAL.glassSky,
  glowHex = CIVIC_PAL.glowLobby,
  litMask = null,
  mullionProj = 0.22,
  spandrelProj = 0.14,
  mullionHalfW = 0.09,
  spandrelH = 0.42,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pt = (u, vy, d) => isZ ? [u, vy, wallCoord + sign * d] : [wallCoord + sign * d, vy, u];
  const pushQ = (ua, va, ub, vb, d, hex, bucket) => {
    const p0 = pt(ua, va, d);
    const p1 = pt(ub, va, d);
    const p2 = pt(ub, vb, d);
    const p3 = pt(ua, vb, d);
    if ((isZ && sign > 0) || (!isZ && sign < 0)) b.pushQuad(bucket, p0, p1, p2, p3, hex);
    else b.pushQuad(bucket, p1, p0, p3, p2, hex);
  };
  const pushBar = (ua, ub, va, vb, proj, hex, withBottom = true, embed = 0.055) => {
    const c0 = wallCoord - sign * embed;
    const c1 = wallCoord + sign * proj;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, BUCKET.MATTE, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, BUCKET.MATTE, opts);
  };

  // Recessed tinted glass plane (+0.032 m proud of wall, intersected by 3D mullions/spandrels)
  pushQ(u0, y0, u1, y1, 0.032, glassHex, BUCKET.MATTE);

  // Horizontal 3D spandrel beams + warm interior glow panes (+0.064 m proud, >= 32 mm clear of glass)
  // Glow panes extend horizontally into flanking 3D mullions so every glow quad has 0.00 mm 3D gap.
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    if (f > 0) {
      pushBar(u0, u1, fy0 - spandrelH * 0.5, fy0 + spandrelH * 0.5, spandrelProj, spandrelHex, true, 0.020);
    }
    const gBot = f === 0 ? fy0 + 0.22 : fy0 + spandrelH * 0.5 + 0.14;
    const gTop = f === floors - 1 ? fy1 - 0.22 : fy1 - spandrelH * 0.5 - 0.14;
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : (f === 0 || (i + f) % 2 === 0);
      if (lit && gTop > gBot + 0.25) {
        const bu0 = u0 + i * bayW;
        const bu1 = u0 + (i + 1) * bayW;
        pushQ(bu0, gBot, bu1, gTop, 0.064, glowHex, BUCKET.GLOW);
      }
    }
  }

  // Solid 3D vertical mullions penetrating 5.5 cm into parent wall (35 mm distinct from spandrel back)
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushBar(mu - mullionHalfW, mu + mullionHalfW, y0, y1, mullionProj, mullionHex, false, 0.055);
  }
}

// ============================================================================
// Archetype 1: shared-kr-convention-center.glb
// Large Glass & Aluminum Wave-Canopy Convention Center and Civic Plaza
// Footprint: 54.0 x 34.0 m | Height: 18.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildConventionCenter() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.54, metal: 0.18 },
    emissive: [0.95, 0.80, 0.48],
    seed: 4101,
  });

  // 1) Broad Granite Civic Plaza & Deep Retaining Skirt (54.0 x 34.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -26.4, x1: 26.4, z0: -16.4, z1: 16.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CIVIC_PAL.plazaLight,
    sideHex: CIVIC_PAL.graniteDark,
    copingHex: CIVIC_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Axial civic promenade paving runner grounded solidly on plaza (0.00 mm gap, >= 30 mm step)
  addBox(b, -7.2, 7.2, 0.0, 0.035, 4.8, 16.1, CIVIC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -1.4, 1.4, 0.035, 0.065, 5.1, 15.8, CIVIC_PAL.plazaAxis, BUCKET.MATTE);

  // Main convention hall stone podium (y: 0.0..0.60 m) & broad ceremonial entry stairs (flush at y = 0.0)
  addBox(b, -22.2, 22.2, 0.0, 0.60, -13.6, 2.8, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addCeremonialStairs(b, {
    x0: -11.5, x1: 11.5, zTop: 2.8, zBot: 5.0, yBot: 0.0, yTop: 0.60, steps: 4,
    stepHex: CIVIC_PAL.graniteBright, altHex: CIVIC_PAL.graniteLight, cheekHex: CIVIC_PAL.graniteDark,
  });

  // 2) Analytic Wave-Canopy Roof Profile (exact piecewise-linear across structural X-stations)
  const roofXs = [-23.4, -21.6, -16.2, -10.8, -5.4, 0.0, 5.4, 10.8, 16.2, 21.6, 23.4];
  const roofZ0 = -14.2;
  const roofZ1 = 3.4;
  const roofThick = 0.92;
  const roofTopAt = (x, z) => {
    const u = Math.max(-1, Math.min(1, x / 23.4));
    const v = (z - roofZ0) / (roofZ1 - roofZ0);
    // Sweeping symmetric wave canopy cresting at exactly 18.50 m at (x=0, z=roofZ1)
    const wave = 13.78 + 3.42 * Math.cos(u * Math.PI * 0.5) + 0.50 * Math.cos(u * Math.PI * 1.5);
    return wave + 0.80 * v;
  };
  const roofBotAt = (x, z) => roofTopAt(x, z) - roofThick;

  // Main Exhibition Hall Lower Core Volume (x: -21.6..+21.6, z: -13.2..+0.8, y: 0.60..12.60 m)
  const wallBaseY = 0.60;
  const wallMidY = 12.60;
  addBox(b, -21.6, 21.6, wallBaseY, wallMidY, -13.2, 0.8, CIVIC_PAL.alumLight, BUCKET.MATTE);

  // Upper Clerestory Wall Closure (y: wallMidY -> roofBotAt(x, z) + 0.16, embedded inside roof slab!)
  // Uses exact roofXs[1..9] = [-21.6 .. +21.6] so contact with sloped soffit is 0.00 mm everywhere.
  const wallXs = roofXs.slice(1, roofXs.length - 1);
  for (let i = 0; i < wallXs.length - 1; i++) {
    const xA = wallXs[i];
    const xB = wallXs[i + 1];
    const yFA = roofBotAt(xA, 0.8) + 0.16;
    const yFB = roofBotAt(xB, 0.8) + 0.16;
    const yRA = roofBotAt(xA, -13.2) + 0.16;
    const yRB = roofBotAt(xB, -13.2) + 0.16;
    // Front (+Z) upper glass clerestory spandrel
    b.pushQuad(BUCKET.MATTE, [xA, wallMidY, 0.8], [xB, wallMidY, 0.8], [xB, yFB, 0.8], [xA, yFA, 0.8], CIVIC_PAL.glassMid);
    // Rear (-Z) upper aluminum clerestory wall
    b.pushQuad(BUCKET.MATTE, [xB, wallMidY, -13.2], [xA, wallMidY, -13.2], [xA, yRA, -13.2], [xB, yRB, -13.2], CIVIC_PAL.alumMid);
  }
  // West (-X at -21.6) & East (+X at +21.6) upper sloped wall closures
  b.pushQuad(BUCKET.MATTE, [-21.6, wallMidY, -13.2], [-21.6, wallMidY, 0.8], [-21.6, roofBotAt(-21.6, 0.8) + 0.16, 0.8], [-21.6, roofBotAt(-21.6, -13.2) + 0.16, -13.2], CIVIC_PAL.alumLight);
  b.pushQuad(BUCKET.MATTE, [21.6, wallMidY, 0.8], [21.6, wallMidY, -13.2], [21.6, roofBotAt(21.6, -13.2) + 0.16, -13.2], [21.6, roofBotAt(21.6, 0.8) + 0.16, 0.8], CIVIC_PAL.alumLight);

  // Closed Soaring Wave-Canopy Aluminum & Steel-Blue Roof Slab (all 6 faces outward CCW)
  for (let i = 0; i < roofXs.length - 1; i++) {
    const xA = roofXs[i];
    const xB = roofXs[i + 1];
    const tA0 = roofTopAt(xA, roofZ0), tB0 = roofTopAt(xB, roofZ0);
    const tA1 = roofTopAt(xA, roofZ1), tB1 = roofTopAt(xB, roofZ1);
    const bA0 = tA0 - roofThick, bB0 = tB0 - roofThick;
    const bA1 = tA1 - roofThick, bB1 = tB1 - roofThick;
    const topHex = (i % 2 === 0) ? CIVIC_PAL.alumBright : CIVIC_PAL.steelBlue;
    // Top roof (+Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [xA, tA1, roofZ1], [xB, tB1, roofZ1], [xB, tB0, roofZ0], [xA, tA0, roofZ0], topHex);
    // Closed underside soffit (-Y outward CCW)
    b.pushQuad(BUCKET.MATTE, [xA, bA0, roofZ0], [xB, bB0, roofZ0], [xB, bB1, roofZ1], [xA, bA1, roofZ1], CIVIC_PAL.alumMid);
    // Front (+Z) fascia
    b.pushQuad(BUCKET.MATTE, [xA, bA1, roofZ1], [xB, bB1, roofZ1], [xB, tB1, roofZ1], [xA, tA1, roofZ1], CIVIC_PAL.steelDark);
    // Rear (-Z) fascia
    b.pushQuad(BUCKET.MATTE, [xB, bB0, roofZ0], [xA, bA0, roofZ0], [xA, tA0, roofZ0], [xB, tB0, roofZ0], CIVIC_PAL.steelDark);
  }
  // West (-X) & East (+X) closed wave-roof end caps
  const rxL = roofXs[0];
  const rxR = roofXs[roofXs.length - 1];
  b.pushQuad(BUCKET.MATTE, [rxL, roofBotAt(rxL, roofZ0), roofZ0], [rxL, roofBotAt(rxL, roofZ1), roofZ1], [rxL, roofTopAt(rxL, roofZ1), roofZ1], [rxL, roofTopAt(rxL, roofZ0), roofZ0], CIVIC_PAL.steelDark);
  b.pushQuad(BUCKET.MATTE, [rxR, roofBotAt(rxR, roofZ1), roofZ1], [rxR, roofBotAt(rxR, roofZ0), roofZ0], [rxR, roofTopAt(rxR, roofZ0), roofZ0], [rxR, roofTopAt(rxR, roofZ1), roofZ1], CIVIC_PAL.steelDark);

  // 3) Grand South Curtainwall Facade (z = +0.80) with 3D Anchored Mullions & Warm Lobby Glow
  addAnchoredCurtainWall(b, {
    u0: -19.8, u1: 19.8, y0: 0.70, y1: 12.50, wallCoord: 0.80,
    face: '+z', bays: 8, floors: 3,
    mullionHex: CIVIC_PAL.steelDark, spandrelHex: CIVIC_PAL.alumBright,
    glassHex: CIVIC_PAL.glassSky, glowHex: CIVIC_PAL.glowLobby,
    litMask: (f, i) => f === 0 || (f === 1 && (i === 2 || i === 3 || i === 4 || i === 5)) || (f === 2 && (i === 3 || i === 4)),
    mullionProj: 0.26, spandrelProj: 0.16, mullionHalfW: 0.10, spandrelH: 0.44,
  });
  // Solid vertical steel mullions continuing up through upper clerestory into roof soffit
  for (const mx of [-16.2, -10.8, -5.4, 0.0, 5.4, 10.8, 16.2]) {
    const topY = roofBotAt(mx, 0.8) + 0.14;
    addBox(b, mx - 0.11, mx + 0.11, 12.50, topY, 0.74, 1.06, CIVIC_PAL.steelDark, BUCKET.MATTE);
  }
  // Rear (-Z) exhibition hall ribbon curtainwall
  addAnchoredCurtainWall(b, {
    u0: -18.0, u1: 18.0, y0: 4.40, y1: 12.20, wallCoord: -13.20,
    face: '-z', bays: 4, floors: 2,
    mullionHex: CIVIC_PAL.steelMid, spandrelHex: CIVIC_PAL.alumMid,
    glassHex: CIVIC_PAL.glassMid, glowHex: CIVIC_PAL.glowSoft,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.40,
  });

  // Sculpted Civic Entry Colonnade Columns along front canopy overhang (z = 2.35)
  // Every column top penetrates 0.16 m inside the closed wave-roof soffit (0.00 mm air gap!)
  for (const cx of [-16.2, -10.8, -5.4, 5.4, 10.8, 16.2]) {
    const colTop = roofBotAt(cx, 2.35) + 0.16;
    addBox(b, cx - 0.50, cx + 0.50, 0.60, 1.15, 1.95, 2.75, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, cx - 0.34, cx + 0.34, 1.15, colTop, 2.05, 2.65, CIVIC_PAL.alumBright, BUCKET.MATTE);
  }
  // Grand Entry Portal Canopies & Downward Soffit Glow Strips (recessed flush in solid steel housings)
  addBox(b, -5.4, 5.4, 5.20, 5.75, 0.72, 3.15, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.6, 4.6, 5.14, 5.22, 1.35, 2.65, CIVIC_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });
  // Glowing unbranded horizontal lobby welcome transom frieze anchored onto canopy front
  addBox(b, -4.8, 4.8, 5.34, 5.62, 3.10, 3.24, CIVIC_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // 4) Symmetric Flanking Exhibition Wings (matching coll [-24,-14,2,10,9.5] and [14,24,2,10,9.5])
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -23.6 : 14.2;
    const wx1 = sx < 0 ? -14.2 : 23.6;
    const innerX = sx < 0 ? -14.2 : 14.2;
    const outerX = sx < 0 ? -23.6 : 23.6;
    // Wing stone base & main aluminum/limestone exhibition volume (height 9.35 m)
    addBox(b, wx0, wx1, 0.0, 0.56, 1.4, 9.6, CIVIC_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, wx0 + 0.25, wx1 - 0.25, 0.56, 8.75, 1.6, 9.3, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
    // Projecting dark-steel roof parapet & skylight monitor (peak 9.35 m)
    addBox(b, wx0 - 0.15, wx1 + 0.15, 8.65, 9.25, 1.35, 9.55, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
    addBox(b, wx0 + 1.5, wx1 - 1.5, 9.25, 9.48, 3.2, 7.6, CIVIC_PAL.alumMid, BUCKET.MATTE);
    // South (+Z) wing curtainwall facing the civic plaza
    addAnchoredCurtainWall(b, {
      u0: wx0 + 0.9, u1: wx1 - 0.9, y0: 0.72, y1: 8.20, wallCoord: 9.30,
      face: '+z', bays: 3, floors: 2,
      mullionHex: CIVIC_PAL.steelDark, spandrelHex: CIVIC_PAL.alumBright,
      glassHex: CIVIC_PAL.glassBright, glowHex: CIVIC_PAL.glowWarm,
      litMask: (f, i) => f === 0 || i === 1,
      mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.36,
    });
    // Courtyard-facing inner wall architectural fins & glowing ground atrium band
    const innerFace = sx < 0 ? '+x' : '-x';
    addAnchoredCurtainWall(b, {
      u0: 2.6, u1: 8.4, y0: 0.72, y1: 8.10, wallCoord: innerX + sx * 0.25,
      face: innerFace, bays: 2, floors: 2,
      mullionHex: CIVIC_PAL.steelBlue, spandrelHex: CIVIC_PAL.alumLight,
      glassHex: CIVIC_PAL.glassSky, glowHex: CIVIC_PAL.glowSoft,
      litMask: (f) => f === 0,
      mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.36,
    });
    // Outer wall vertical rhythmic steel louvers anchored 5 cm into wall
    for (const lz of [3.2, 5.4, 7.6]) {
      const fx0 = sx < 0 ? outerX - 0.16 : outerX - 0.25;
      const fx1 = sx < 0 ? outerX + 0.25 : outerX + 0.16;
      addBox(b, fx0, fx1, 0.72, 8.65, lz - 0.14, lz + 0.14, CIVIC_PAL.steelBlue, BUCKET.MATTE);
    }
  }

  // 5) Civic Plaza Details: Ceremonial Flagpoles, Sculptural Wave Monument, Benches, Bollards & Grounded Trees
  addFlagpolePlinth(b, { cx: -9.8, cz: 13.4, y: 0.0, spacing: 1.85, heights: [10.4, 11.8, 10.4] });

  // Sculptural folded civic wave monument on east plaza (x = +9.8, z = 13.4, grounded granite base)
  addBox(b, 7.6, 12.0, 0.0, 0.42, 11.8, 15.0, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 8.2, 11.4, 0.42, 0.78, 12.3, 14.5, CIVIC_PAL.graniteBright, BUCKET.MATTE);
  addStrut(b, [9.2, 0.72, 13.4], [8.6, 3.6, 13.1], 0.24, CIVIC_PAL.steelBlue, BUCKET.MATTE);
  addStrut(b, [8.6, 3.6, 13.1], [10.0, 5.4, 13.4], 0.22, CIVIC_PAL.alumBright, BUCKET.MATTE);
  addStrut(b, [10.4, 0.72, 13.4], [11.0, 3.2, 13.7], 0.22, CIVIC_PAL.bronzeLight, BUCKET.MATTE);
  addStrut(b, [11.0, 3.2, 13.7], [10.0, 5.4, 13.4], 0.18, CIVIC_PAL.bronzeGold, BUCKET.MATTE);
  addBox(b, 9.25, 10.35, 0.78, 0.94, 13.05, 13.75, CIVIC_PAL.glowAmber, BUCKET.GLOW);

  // Grounded plaza zelkova planters at outer corners (zero floating lobes)
  addCivicZelkova(b, { x: -22.2, z: 13.0, y: 0.0, scale: 0.95, seed: 4111 });
  addCivicZelkova(b, { x: 22.2, z: 13.0, y: 0.0, scale: 0.95, seed: 4129 });
  addCivicRedPine(b, { x: -23.6, z: -12.6, y: 0.0, scale: 0.90, leanX: 0.35, leanZ: 0.20, seed: 4147 });
  addCivicRedPine(b, { x: 23.6, z: -12.6, y: 0.0, scale: 0.90, leanX: -0.35, leanZ: 0.20, seed: 4163 });

  // Civic plaza benches & warm lamp bollards framing walkable approach
  addCivicBench(b, { x: -10.8, z: 8.4, y: 0.0, ry: Math.PI * 0.5, length: 2.4, style: 'timber' });
  addCivicBench(b, { x: 10.8, z: 8.4, y: 0.0, ry: -Math.PI * 0.5, length: 2.4, style: 'timber' });
  addCivicBench(b, { x: -4.2, z: 13.8, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  addCivicBench(b, { x: 4.2, z: 13.8, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  for (const [bx, bz] of [
    [-7.8, 10.6], [7.8, 10.6], [-7.8, 6.2], [7.8, 6.2],
  ]) {
    addCivicBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CIVIC_PAL.steelDark });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-district-court.glb
// Regional District Court Granite Courthouse & Justice Plaza
// Footprint: 46.0 x 32.0 m | Height: 22.00 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildDistrictCourt() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.95, 0.79, 0.45],
    seed: 4201,
  });

  // 1) Stepped Light-Granite Courthouse Plinth & Deep Stone Skirt (46.0 x 32.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -22.4, x1: 22.4, z0: -15.4, z1: 15.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CIVIC_PAL.plazaLight,
    sideHex: CIVIC_PAL.graniteDark,
    copingHex: CIVIC_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Formal axial granite justice walkway grounded solidly on plaza (0.00 mm gap, >= 30 mm step)
  addBox(b, -6.4, 6.4, 0.0, 0.035, 4.2, 15.0, CIVIC_PAL.graniteBright, BUCKET.MATTE);
  // Concentric octagonal paving inlay seated flush on axial walkway beneath scales monument at (0, 9.8)
  addPolyFrustum(b, { cx: 0, cz: 9.8, y0: 0.035, y1: 0.075, r0: 3.15, r1: 3.15, sides: 8, hex: CIVIC_PAL.graniteMid });

  // Grounded dark-granite courthouse podium (y: 0.0..1.35 m) & broad ceremonial stairs (flush at y = 0.0)
  addBox(b, -17.4, 17.4, 0.0, 1.35, -13.4, 1.2, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addCeremonialStairs(b, {
    x0: -8.6, x1: 8.6, zTop: 1.2, zBot: 4.2, yBot: 0.0, yTop: 1.35, steps: 5,
    stepHex: CIVIC_PAL.graniteBright, altHex: CIVIC_PAL.graniteLight, cheekHex: CIVIC_PAL.graniteMid,
  });

  // 2) Monumental 5-Story Granite Courthouse Main Block (x: -17.0..+17.0, z: -13.1..-0.9, peak = 22.00 m)
  addBox(b, -17.0, 17.0, 1.35, 19.20, -13.1, -0.9, CIVIC_PAL.graniteLight, BUCKET.MATTE);
  // Rusticated granite ground-story band & flanking horizontal granite belt courses (clear of central portico glazing)
  addBox(b, -17.18, 17.18, 1.35, 5.10, -13.26, -0.74, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -6.25, 6.25, 5.10, 15.30, -0.96, -0.74, CIVIC_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -17.24, -6.28, 5.05, 5.45, -0.96, -0.68, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, 6.28, 17.24, 5.05, 5.45, -0.96, -0.68, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -17.24, 17.24, 5.05, 5.45, -13.32, -13.04, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Monumental projecting granite entablature cornice (y: 19.00..20.35 m)
  addBox(b, -17.45, 17.45, 19.00, 19.65, -13.55, -0.45, CIVIC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, -17.75, 17.75, 19.65, 20.35, -13.85, -0.15, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Recessed central rooftop clerestory/penthouse block peaking cleanly at exact 22.00 m
  addBox(b, -10.8, 10.8, 20.35, 21.65, -10.4, -3.4, CIVIC_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -11.1, 11.1, 21.65, 22.00, -10.7, -3.1, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  // Warm rooftop clerestory light bar embedded 2 cm into bronze bezel (0.00 mm gap, 40 mm proud)
  addBox(b, -8.2, 8.2, 20.72, 21.38, -3.44, -3.28, CIVIC_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.9, 7.9, 20.82, 21.28, -3.30, -3.24, CIVIC_PAL.glowSoft, BUCKET.GLOW, { bottom: true });

  // Rhythmic Granite Pilasters & Recessed Bronze Ribbon Windows across South (+Z) and North (-Z) facades
  // Flanking bay groups on south face: West (-15.8..-6.6) & East (+6.6..+15.8)
  for (const [u0, u1] of [[-15.6, -7.2], [7.2, 15.6]]) {
    addAnchoredCurtainWall(b, {
      u0, u1, y0: 5.55, y1: 18.60, wallCoord: -0.90,
      face: '+z', bays: 3, floors: 4,
      mullionHex: CIVIC_PAL.graniteBright, spandrelHex: CIVIC_PAL.bronzeDark,
      glassHex: CIVIC_PAL.glassDeep, glowHex: CIVIC_PAL.glowWarm,
      litMask: (f, i) => (f === 0 && i === 1) || (f === 1 && i !== 1) || (f === 2 && i === 1) || (f === 3 && i === 0),
      mullionProj: 0.42, spandrelProj: 0.16, mullionHalfW: 0.24, spandrelH: 0.48,
    });
  }
  // Central entrance wall glazing behind portico (x: -6.2..+6.2, y: 1.55..15.10, z = -0.74)
  addAnchoredCurtainWall(b, {
    u0: -5.8, u1: 5.8, y0: 1.50, y1: 14.90, wallCoord: -0.74,
    face: '+z', bays: 4, floors: 4,
    mullionHex: CIVIC_PAL.bronzeDark, spandrelHex: CIVIC_PAL.bronzeMid,
    glassHex: CIVIC_PAL.glassMid, glowHex: CIVIC_PAL.glowLobby,
    litMask: (f, i) => f === 0 || (f === 1 && (i === 1 || i === 2)) || (f === 2 && (i === 1 || i === 2)),
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.10, spandrelH: 0.38,
  });
  // Rear (-Z) formal courthouse facade
  addAnchoredCurtainWall(b, {
    u0: -14.4, u1: 14.4, y0: 5.55, y1: 18.60, wallCoord: -13.10,
    face: '-z', bays: 4, floors: 3,
    mullionHex: CIVIC_PAL.graniteBright, spandrelHex: CIVIC_PAL.bronzeDark,
    glassHex: CIVIC_PAL.glassDeep, glowHex: CIVIC_PAL.glowSoft,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.34, spandrelProj: 0.15, mullionHalfW: 0.22, spandrelH: 0.44,
  });

  // Monumental 4-Column South Granite Portico (x: -6.8..+6.8, z: -0.9..+1.3, y: 1.35..16.55 m)
  for (const px of [-5.8, -2.0, 2.0, 5.8]) {
    addBox(b, px - 0.62, px + 0.62, 1.35, 2.10, 0.05, 1.25, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.46, px + 0.46, 2.10, 14.85, 0.20, 1.10, CIVIC_PAL.graniteBright, BUCKET.MATTE);
    addBox(b, px - 0.58, px + 0.58, 14.85, 15.30, 0.08, 1.22, CIVIC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  }
  // Solid granite portico entablature canopy penetrating back into main facade wall
  addBox(b, -6.9, 6.9, 15.25, 16.55, -0.98, 1.45, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.1, 7.1, 16.25, 16.65, -1.02, 1.62, CIVIC_PAL.graniteMid, BUCKET.MATTE, { bottom: true });
  // Unbranded bronze courthouse emblem plaque anchored solidly into portico entablature (+Z)
  addBox(b, -2.4, 2.4, 15.42, 16.12, 1.38, 1.56, CIVIC_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -0.55, 0.55, 15.54, 16.00, 1.52, 1.62, CIVIC_PAL.bronzeGold, BUCKET.MATTE, { bottom: true });
  // Downward-facing portico soffit LED strip recessed cleanly inside bronze housing
  addBox(b, -5.2, 5.2, 15.16, 15.28, -0.25, 0.45, CIVIC_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.9, 4.9, 15.10, 15.18, -0.18, 0.38, CIVIC_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 3) Symmetric Flanking Court Wings (matching coll [-21,-13,-1.5,6.5,11] and [13,21,-1.5,6.5,11])
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -20.6 : 13.2;
    const wx1 = sx < 0 ? -13.2 : 20.6;
    const innerX = sx < 0 ? -13.2 : 13.2;
    addBox(b, wx0, wx1, 0.0, 0.85, -1.5, 6.2, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, wx0 + 0.20, wx1 - 0.20, 0.85, 10.20, -1.35, 6.0, CIVIC_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, wx0 - 0.15, wx1 + 0.15, 10.15, 10.85, -1.55, 6.25, CIVIC_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    // South (+Z) wing pilasters & recessed bronze ribbon windows
    addAnchoredCurtainWall(b, {
      u0: wx0 + 0.8, u1: wx1 - 0.8, y0: 1.45, y1: 9.55, wallCoord: 6.00,
      face: '+z', bays: 2, floors: 2,
      mullionHex: CIVIC_PAL.graniteBright, spandrelHex: CIVIC_PAL.bronzeDark,
      glassHex: CIVIC_PAL.glassDeep, glowHex: CIVIC_PAL.glowWarm,
      litMask: (f, i) => f === 0 || i === 0,
      mullionProj: 0.30, spandrelProj: 0.15, mullionHalfW: 0.18, spandrelH: 0.42,
    });
    // Courtyard-facing inner facade glazing
    const innerFace = sx < 0 ? '+x' : '-x';
    addAnchoredCurtainWall(b, {
      u0: 0.2, u1: 5.2, y0: 1.45, y1: 9.55, wallCoord: innerX + sx * 0.20,
      face: innerFace, bays: 2, floors: 2,
      mullionHex: CIVIC_PAL.graniteBright, spandrelHex: CIVIC_PAL.bronzeDark,
      glassHex: CIVIC_PAL.glassMid, glowHex: CIVIC_PAL.glowSoft,
      litMask: (f) => f === 0,
      mullionProj: 0.26, spandrelProj: 0.14, mullionHalfW: 0.16, spandrelH: 0.40,
    });
  }

  // 4) Justice Plaza Scales-Inspired Bronze Monument at (0, +9.8) (100% solid connected hierarchy)
  const mx = 0.0;
  const mz = 9.8;
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 0.06, y1: 0.56, r0: 1.72, r1: 1.52, sides: 8, hex: CIVIC_PAL.graniteDark });
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 0.56, y1: 1.02, r0: 1.24, r1: 1.04, sides: 8, hex: CIVIC_PAL.graniteBright });
  // Subtle warm uplight collar embedded cleanly on pedestal top
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 1.00, y1: 1.16, r0: 0.58, r1: 0.52, sides: 8, hex: CIVIC_PAL.glowAmber, bucket: BUCKET.GLOW });
  // Central bronze monument column rising cleanly from pedestal into crown finial
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 1.00, y1: 4.80, r0: 0.32, r1: 0.18, sides: 8, hex: CIVIC_PAL.bronzeDark });
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 4.76, y1: 5.25, r0: 0.17, r1: 0.06, sides: 8, hex: CIVIC_PAL.bronzeGold });
  // Horizontal bronze balance beam penetrating central shaft (x: -1.85..+1.85, y: 4.18..4.40)
  addBox(b, mx - 1.85, mx + 1.85, 4.18, 4.40, mz - 0.14, mz + 0.14, CIVIC_PAL.bronzeLight, BUCKET.MATTE, { bottom: true });
  // Twin vertical suspension struts connecting beam ends solidly into twin bronze scale dishes
  for (const sx of [-1, 1]) {
    const dx = mx + sx * 1.62;
    addStrut(b, [dx, 4.24, mz], [dx, 2.82, mz], 0.055, CIVIC_PAL.bronzeMid, BUCKET.MATTE);
    addPolyFrustum(b, { cx: dx, cz: mz, y0: 2.66, y1: 2.88, r0: 0.42, r1: 0.64, sides: 8, hex: CIVIC_PAL.bronzeGold });
  }

  // 5) Flagpoles, Grounded Korean Red Pines, Granite Benches & Warm Bollards
  addFlagpolePlinth(b, { cx: -9.8, cz: 12.6, y: 0.0, spacing: 1.80, heights: [9.2, 10.6, 9.2] });

  addCivicRedPine(b, { x: -17.8, z: 11.6, y: 0.0, scale: 0.96, leanX: 0.42, leanZ: 0.24, seed: 4211 });
  addCivicRedPine(b, { x: 17.8, z: 11.6, y: 0.0, scale: 0.96, leanX: -0.42, leanZ: 0.24, seed: 4229 });

  addCivicBench(b, { x: -8.8, z: 7.6, y: 0.0, ry: Math.PI * 0.5, length: 2.4, style: 'granite' });
  addCivicBench(b, { x: 8.8, z: 7.6, y: 0.0, ry: -Math.PI * 0.5, length: 2.4, style: 'granite' });
  addCivicBench(b, { x: 9.8, z: 12.6, y: 0.0, ry: 0.0, length: 2.4, style: 'granite' });
  for (const [bx, bz] of [
    [-6.8, 12.2], [6.8, 12.2], [-6.8, 5.4], [6.8, 5.4],
  ]) {
    addCivicBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CIVIC_PAL.bronzeDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-regional-post.glb
// Regional Central Post Office & Urban Granite Forecourt
// Footprint: 38.0 x 28.0 m | Height: 15.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildRegionalPost() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.14 },
    emissive: [0.96, 0.80, 0.46],
    seed: 4301,
  });

  // 1) Urban Granite Forecourt & Deep Retaining Skirt (38.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CIVIC_PAL.plazaLight,
    sideHex: CIVIC_PAL.graniteDark,
    copingHex: CIVIC_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Urban granite forecourt paving runner grounded solidly on plaza (0.00 mm gap, >= 30 mm step)
  addBox(b, -5.6, 5.6, 0.0, 0.035, 2.8, 13.0, CIVIC_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -1.1, 1.1, 0.035, 0.065, 3.0, 12.6, CIVIC_PAL.postTerra, BUCKET.MATTE);

  // Grounded stone podium (y: 0.0..0.60 m) & broad 3-step entry terrace (flush at y = 0.0)
  addBox(b, -15.0, 15.0, 0.0, 0.60, -11.4, 1.0, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addCeremonialStairs(b, {
    x0: -7.2, x1: 7.2, zTop: 1.0, zBot: 2.8, yBot: 0.0, yTop: 0.60, steps: 3,
    stepHex: CIVIC_PAL.graniteBright, altHex: CIVIC_PAL.graniteLight, cheekHex: CIVIC_PAL.graniteDark,
  });

  // 2) Modern Korean Regional Central Post Office Main Block (x: -14.6..+14.6, z: -11.1..-0.4, peak = 15.50 m)
  addBox(b, -14.6, 14.6, 0.60, 12.75, -11.1, -0.4, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  // Iconic terracotta-crimson postal architectural crown fascia (no commercial logos)
  addBox(b, -14.95, 14.95, 12.55, 13.55, -11.45, -0.05, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
  addBox(b, -15.08, 15.08, 13.55, 13.82, -11.58, 0.08, CIVIC_PAL.limestoneWarm, BUCKET.MATTE, { bottom: true });
  // Recessed rooftop skylight & mechanical penthouse peaking cleanly at exact 15.50 m
  addBox(b, -9.2, 9.2, 13.82, 15.18, -9.0, -3.0, CIVIC_PAL.limestoneMid, BUCKET.MATTE);
  addBox(b, -9.45, 9.45, 15.18, 15.50, -9.25, -2.75, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  // Warm rooftop clerestory light bar embedded 2 cm into steel bezel (0.00 mm gap, 40 mm proud)
  addBox(b, -7.2, 7.2, 14.12, 14.86, -3.04, -2.86, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.9, 6.9, 14.22, 14.76, -2.88, -2.82, CIVIC_PAL.glowSoft, BUCKET.GLOW, { bottom: true });

  // Main South (+Z) Facade Curtainwall with Terracotta-Crimson Architectural Sunshade Fins
  addAnchoredCurtainWall(b, {
    u0: -12.8, u1: 12.8, y0: 0.72, y1: 12.25, wallCoord: -0.40,
    face: '+z', bays: 6, floors: 3,
    mullionHex: CIVIC_PAL.postRed, spandrelHex: CIVIC_PAL.limestoneWarm,
    glassHex: CIVIC_PAL.glassSky, glowHex: CIVIC_PAL.glowLobby,
    litMask: (f, i) => f === 0 || (f === 1 && (i === 1 || i === 2 || i === 3 || i === 4)) || (f === 2 && (i === 2 || i === 3)),
    mullionProj: 0.42, spandrelProj: 0.16, mullionHalfW: 0.13, spandrelH: 0.42,
  });
  // Rear (-Z) limestone & glass elevation
  addAnchoredCurtainWall(b, {
    u0: -12.0, u1: 12.0, y0: 4.50, y1: 12.10, wallCoord: -11.10,
    face: '-z', bays: 5, floors: 2,
    mullionHex: CIVIC_PAL.postRedDark, spandrelHex: CIVIC_PAL.limestoneMid,
    glassHex: CIVIC_PAL.glassMid, glowHex: CIVIC_PAL.glowSoft,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.28, spandrelProj: 0.14, mullionHalfW: 0.11, spandrelH: 0.38,
  });

  // Deep Sheltered Glass-and-Crimson Entry Portico (x: -6.8..+6.8, z: -0.4..+2.0, y: 4.65..5.30 m)
  for (const px of [-6.0, -2.2, 2.2, 6.0]) {
    addBox(b, px - 0.38, px + 0.38, 0.60, 1.05, 1.15, 1.85, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.24, px + 0.24, 1.05, 4.78, 1.26, 1.74, CIVIC_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, -6.9, 6.9, 4.68, 5.28, -0.48, 2.15, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.4, 6.4, 4.86, 5.14, 2.10, 2.24, CIVIC_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  // Downward soffit glow diffuser recessed flush inside dark-steel channel
  addBox(b, -5.6, 5.6, 4.58, 4.70, 0.25, 1.10, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -5.3, 5.3, 4.52, 4.60, 0.32, 1.02, CIVIC_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 3) West Parcel-Service Annex Wing (matching coll [-16.5, -10.5, 0.5, 5.5, 6.8])
  addBox(b, -16.2, -10.6, 0.0, 0.52, 0.5, 5.3, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -16.0, -10.8, 0.52, 6.15, 0.7, 5.1, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, -16.3, -10.5, 6.08, 6.68, 0.42, 5.42, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
  addAnchoredCurtainWall(b, {
    u0: -15.4, u1: -11.4, y0: 0.78, y1: 5.55, wallCoord: 5.10,
    face: '+z', bays: 2, floors: 1,
    mullionHex: CIVIC_PAL.steelDark, spandrelHex: CIVIC_PAL.limestoneMid,
    glassHex: CIVIC_PAL.glassBright, glowHex: CIVIC_PAL.glowWarm,
    litMask: () => true,
    mullionProj: 0.18, spandrelProj: 0.12, mullionHalfW: 0.08, spandrelH: 0.30,
  });

  // 4) East Public Postbox Kiosk & Parcel Pavilion (matching coll [10.5, 16.5, 0.5, 5.5, 6.8])
  addBox(b, 10.6, 16.2, 0.0, 0.44, 0.5, 5.3, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  // Rear enclosed parcel-locker kiosk block (z: 0.7..3.4) & sheltered front canopy overhang (z: 0.45..5.35)
  addBox(b, 11.0, 15.8, 0.44, 5.65, 0.7, 3.4, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  addAnchoredCurtainWall(b, {
    u0: 11.5, u1: 15.3, y0: 0.72, y1: 4.85, wallCoord: 3.40,
    face: '+z', bays: 2, floors: 1,
    mullionHex: CIVIC_PAL.steelDark, spandrelHex: CIVIC_PAL.postRed,
    glassHex: CIVIC_PAL.glassSky, glowHex: CIVIC_PAL.glowWarm,
    litMask: () => true,
    mullionProj: 0.16, spandrelProj: 0.12, mullionHalfW: 0.07, spandrelH: 0.28,
  });
  // Pavilion steel corner columns penetrating cleanly into overhanging crimson roof slab
  for (const px of [11.0, 15.8]) {
    addPillar(b, px - 0.16, px + 0.16, 0.44, 5.75, 4.72, 5.04, CIVIC_PAL.steelDark, BUCKET.MATTE);
  }
  addBox(b, 10.55, 16.25, 5.62, 6.35, 0.45, 5.35, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
  addBox(b, 11.4, 15.4, 5.56, 5.64, 3.85, 4.55, CIVIC_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // Twin Iconic Grounded Crimson Korean Public Postboxes under East Pavilion Forecourt
  for (const bx of [12.3, 14.5]) {
    addBox(b, bx - 0.22, bx + 0.22, 0.44, 0.62, 4.15, 4.59, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, bx - 0.12, bx + 0.12, 0.62, 1.32, 4.25, 4.49, CIVIC_PAL.steelDark, BUCKET.MATTE);
    addBox(b, bx - 0.28, bx + 0.28, 1.32, 2.28, 4.12, 4.62, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
    addBox(b, bx - 0.33, bx + 0.33, 2.26, 2.42, 4.06, 4.68, CIVIC_PAL.postRedDark, BUCKET.MATTE, { bottom: true });
    // Mail-slot bar anchored into postbox front (+Z)
    addBox(b, bx - 0.18, bx + 0.18, 1.94, 2.04, 4.58, 4.66, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  }

  // 5) Civic Forecourt Clock Pylon at (x = -7.6, z = 9.0, peak = 6.20 m)
  const cx = -7.6;
  const cz = 9.0;
  addBox(b, cx - 0.92, cx + 0.92, 0.0, 0.42, cz - 0.92, cz + 0.92, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addTaperedBox(b, cx - 0.56, cx + 0.56, cz - 0.56, cz + 0.56, cx - 0.44, cx + 0.44, cz - 0.44, cz + 0.44, 0.42, 4.35, CIVIC_PAL.limestoneLight, true, BUCKET.MATTE);
  // Crimson clock housing cube + twin glowing clock dials (+Z & -Z, embedded 2 cm into steel bezels)
  addBox(b, cx - 0.62, cx + 0.62, 4.35, 5.75, cz - 0.54, cz + 0.54, CIVIC_PAL.postRed, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.68, cx + 0.68, 5.75, 6.02, cz - 0.60, cz + 0.60, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addPolyFrustum(b, { cx, cz, y0: 6.00, y1: 6.22, r0: 0.16, r1: 0.05, sides: 6, hex: CIVIC_PAL.bronzeGold });
  addBox(b, cx - 0.44, cx + 0.44, 4.58, 5.52, cz + 0.50, cz + 0.58, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.36, cx + 0.36, 4.66, 5.44, cz + 0.56, cz + 0.61, CIVIC_PAL.glowSoft, BUCKET.GLOW, { bottom: true });
  addBox(b, cx - 0.44, cx + 0.44, 4.58, 5.52, cz - 0.58, cz - 0.50, CIVIC_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, cx - 0.36, cx + 0.36, 4.66, 5.44, cz - 0.61, cz - 0.56, CIVIC_PAL.glowSoft, BUCKET.GLOW, { bottom: true });

  // 6) Grounded Street Zelkova Trees, Forecourt Benches & Warm Bollard Lights
  addCivicZelkova(b, { x: -14.8, z: 9.8, y: 0.0, scale: 0.92, seed: 4311, planterW: 2.4 });
  addCivicZelkova(b, { x: 14.8, z: 9.8, y: 0.0, scale: 0.92, seed: 4329, planterW: 2.4 });
  addCivicZelkova(b, { x: -15.8, z: -9.8, y: 0.0, scale: 0.86, seed: 4347, planterW: 2.3 });
  addCivicZelkova(b, { x: 15.8, z: -9.8, y: 0.0, scale: 0.86, seed: 4361, planterW: 2.3 });

  addCivicBench(b, { x: 7.4, z: 9.0, y: 0.0, ry: -Math.PI * 0.5, length: 2.3, style: 'timber' });
  addCivicBench(b, { x: -4.2, z: 10.6, y: 0.0, ry: 0.0, length: 2.2, style: 'timber' });
  addCivicBench(b, { x: 4.2, z: 10.6, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  for (const [bx, bz] of [
    [-6.2, 4.6], [6.2, 4.6], [-6.2, 11.8], [6.2, 11.8],
    [-11.2, 9.8], [11.2, 9.8],
  ]) {
    addCivicBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CIVIC_PAL.postRedDark });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  convention: {
    id: 'shared-kr-convention-center',
    prefix: 'kr_civic_convention',
    name: 'Korean Regional Convention Center and Civic Plaza Archetype (한국 대형 유리 컨벤션센터와 광장 아키타입)',
    origin: [129.1361, 35.1691],
    exR: 28,
    tcR: 30,
    near: 1700,
    pre: 340,
    ev: 680,
    emissiveNight: 1.35,
    treePrefix: '컨벤션센터',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional convention centers with broad granite civic plaza and deep retaining skirt, soaring aluminum and blue-steel wave-canopy roof, anchored glass curtainwall mullions with recessed warm lobby glow, symmetric exhibition wings, ceremonial entry colonnade, three-flagpole plinth, civic sculpture, plaza benches, bollards, and grounded zelkova and pine planters (est, approxFacade, approxDims).',
    build: buildConventionCenter,
    makeBaseColl: (h) => [
      [-23, 23, -14, 2, +h.toFixed(2)],
      [-24, -14, 2, 10, 9.5],
      [14, 24, 2, 10, 9.5],
    ],
  },
  court: {
    id: 'shared-kr-district-court',
    prefix: 'kr_civic_court',
    name: 'Korean Regional District Court Granite Courthouse and Justice Plaza Archetype (한국 지방 법원 화강석 청사와 정의의 광장 아키타입)',
    origin: [129.07144, 35.19148],
    exR: 25,
    tcR: 27,
    near: 1650,
    pre: 330,
    ev: 660,
    emissiveNight: 1.25,
    treePrefix: '지방법원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional district courts with stepped light-granite plinth and deep stone skirt, monumental five-story courthouse main block with rhythmic granite pilasters, recessed dark-bronze ribbon windows with warm interior glow, four-column ceremonial portico, symmetric flanking court wings, broad granite steps, scales-inspired bronze courtyard monument, flagpoles, granite benches, bollards, and grounded Korean red pines (est, approxFacade, approxDims).',
    build: buildDistrictCourt,
    makeBaseColl: (h) => [
      [-17.5, 17.5, -13.5, -0.5, +h.toFixed(2)],
      [-21, -13, -1.5, 6.5, 11],
      [13, 21, -1.5, 6.5, 11],
    ],
  },
  post: {
    id: 'shared-kr-regional-post',
    prefix: 'kr_civic_post',
    name: 'Korean Regional Central Post Office and Urban Forecourt Archetype (한국 지방 중앙우체국과 도심 광장 아키타입)',
    origin: [126.6317, 37.4754],
    exR: 22,
    tcR: 24,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.30,
    treePrefix: '중앙우체국',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional central post offices with urban granite forecourt and deep retaining skirt, warm limestone main building with terracotta-crimson architectural sunshade fins and cornice motif without commercial logos, sheltered entry portico with warm soffit lighting, citizen parcel wing, open public postbox pavilion with twin crimson postboxes, illuminated clock pylon, civic benches, bollards, and grounded street zelkova planters (est, approxFacade, approxDims).',
    build: buildRegionalPost,
    makeBaseColl: (h) => [
      [-15, 15, -11.5, 0.5, +h.toFixed(2)],
      [-16.5, -10.5, 0.5, 5.5, 6.8],
      [10.5, 16.5, 0.5, 5.5, 6.8],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Regional Civic Sites (8 convention, 6 court, 4 post)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const PUBLIC_CIVIC_HALL_SITES = [
  {
    id: 'civic-busan-bexco',
    variant: 'convention',
    name: '부산 벡스코 컨벤션센터',
    enName: 'Busan BEXCO Convention Center',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1691,
    lon: 129.1361,
    scale: 1.08,
    ry: 0.2,
    tcLabel: '컨벤션센터 부산 벡스코 컨벤션센터',
  },
  {
    id: 'civic-daegu-exco',
    variant: 'convention',
    name: '대구 엑스코 컨벤션센터',
    enName: 'Daegu EXCO Convention Center',
    gu: '대구 북구',
    enGu: 'Buk-gu, Daegu',
    lat: 35.907,
    lon: 128.6119,
    scale: 1.05,
    ry: 0.1,
    tcLabel: '컨벤션센터 대구 엑스코 컨벤션센터',
  },
  {
    id: 'civic-gwangju-convention',
    variant: 'convention',
    name: '광주 컨벤션센터',
    enName: 'Gwangju Convention Center',
    gu: '광주 서구',
    enGu: 'Seo-gu, Gwangju',
    lat: 35.1467,
    lon: 126.8403,
    scale: 1.04,
    ry: 0.35,
    tcLabel: '컨벤션센터 광주 컨벤션센터',
  },
  {
    id: 'civic-daejeon-convention',
    variant: 'convention',
    name: '대전컨벤션센터',
    enName: 'Daejeon Convention Center',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.37448,
    lon: 127.3917,
    scale: 1.03,
    ry: 0.5,
    tcLabel: '컨벤션센터 대전컨벤션센터',
  },
  {
    id: 'civic-suwon-convention',
    variant: 'convention',
    name: '수원컨벤션센터',
    enName: 'Suwon Convention Center',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.28548,
    lon: 127.0598,
    scale: 1.04,
    ry: 0.4,
    tcLabel: '컨벤션센터 수원컨벤션센터',
  },
  {
    id: 'civic-ulsan-ueco',
    variant: 'convention',
    name: '울산 전시컨벤션센터',
    enName: 'Ulsan Exhibition and Convention Center',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.5612,
    lon: 129.1347,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '컨벤션센터 울산 전시컨벤션센터',
  },
  {
    id: 'civic-incheon-songdo-convensia',
    variant: 'convention',
    name: '인천 송도컨벤시아',
    enName: 'Incheon Songdo Convensia',
    gu: '인천 연수구',
    enGu: 'Yeonsu-gu, Incheon',
    lat: 37.3877168,
    lon: 126.6466212,
    scale: 1.08,
    // Southwest front of KR -59,39 #5. Elevation sampled from the streamed KR mesh.
    ry: -0.7415,
    terrainY: 6.84,
    tcLabel: '컨벤션센터 인천 송도컨벤시아',
  },
  {
    id: 'civic-jeju-icc',
    variant: 'convention',
    name: '제주 국제컨벤션센터',
    enName: 'Jeju International Convention Center',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.2414,
    lon: 126.4249,
    scale: 1.05,
    ry: 0.25,
    tcLabel: '컨벤션센터 제주 국제컨벤션센터',
  },
  {
    id: 'civic-busan-district-court',
    variant: 'court',
    name: '부산지방법원',
    enName: 'Busan District Court',
    gu: '부산 연제구',
    enGu: 'Yeonje-gu, Busan',
    lat: 35.19148,
    lon: 129.07144,
    scale: 1.06,
    ry: 0.12,
    tcLabel: '지방법원 부산지방법원',
  },
  {
    id: 'civic-daegu-district-court',
    variant: 'court',
    name: '대구지방법원',
    enName: 'Daegu District Court',
    gu: '대구 수성구',
    enGu: 'Suseong-gu, Daegu',
    lat: 35.86516,
    lon: 128.62629,
    scale: 1.05,
    ry: 0.08,
    tcLabel: '지방법원 대구지방법원',
  },
  {
    id: 'civic-suwon-district-court',
    variant: 'court',
    name: '수원지방법원',
    enName: 'Suwon District Court',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2896,
    lon: 127.0677,
    scale: 1.04,
    ry: 0.22,
    tcLabel: '지방법원 수원지방법원',
  },
  {
    id: 'civic-chuncheon-district-court',
    variant: 'court',
    name: '춘천지방법원',
    enName: 'Chuncheon District Court',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8758,
    lon: 127.7376,
    scale: 1.0,
    ry: 0.3,
    tcLabel: '지방법원 춘천지방법원',
  },
  {
    id: 'civic-jeonju-district-court',
    variant: 'court',
    name: '전주지방법원',
    enName: 'Jeonju District Court',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8449,
    lon: 127.0819,
    scale: 1.02,
    ry: 0.18,
    tcLabel: '지방법원 전주지방법원',
  },
  {
    id: 'civic-changwon-district-court',
    variant: 'court',
    name: '창원지방법원',
    enName: 'Changwon District Court',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2226,
    lon: 128.6989,
    scale: 1.03,
    ry: 0.05,
    tcLabel: '지방법원 창원지방법원',
  },
  {
    id: 'civic-incheon-central-post',
    variant: 'post',
    name: '인천우체국',
    enName: 'Incheon Central Post Office',
    gu: '인천 중구',
    enGu: 'Jung-gu, Incheon',
    lat: 37.4754,
    lon: 126.6317,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '중앙우체국 인천우체국',
  },
  {
    id: 'civic-gwangju-central-post',
    variant: 'post',
    name: '광주우체국',
    enName: 'Gwangju Central Post Office',
    gu: '광주 동구',
    enGu: 'Dong-gu, Gwangju',
    lat: 35.1497,
    lon: 126.9159,
    scale: 1.02,
    ry: 0.25,
    tcLabel: '중앙우체국 광주우체국',
  },
  {
    id: 'civic-daejeon-central-post',
    variant: 'post',
    name: '대전우체국',
    enName: 'Daejeon Central Post Office',
    gu: '대전 중구',
    enGu: 'Jung-gu, Daejeon',
    lat: 36.327,
    lon: 127.4256,
    scale: 1.02,
    ry: 0.32,
    tcLabel: '중앙우체국 대전우체국',
  },
  {
    id: 'civic-cheongju-central-post',
    variant: 'post',
    name: '청주우체국',
    enName: 'Cheongju Central Post Office',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.63848,
    lon: 127.48997,
    scale: 1.0,
    ry: 0.1,
    tcLabel: '중앙우체국 청주우체국',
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
  const ownIds = new Set(PUBLIC_CIVIC_HALL_SITES.map(s => s.id));
  const ownNames = new Set(PUBLIC_CIVIC_HALL_SITES.map(s => s.name));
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
  for (const s of PUBLIC_CIVIC_HALL_SITES) {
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

    const demY = s.terrainY ?? demYs[i];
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
      category: 'public-civic-hall',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/public-civic-halls.json');
  const catalogDoc = {
    catalog: 'reusable-kr-public-civic-halls',
    batch: 'reusable-kr-public-civic-halls',
    testFile: 'tests/reusable-kr-public-civic-halls.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-public-civic-halls] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-public-civic-halls] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/public-civic-halls.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
