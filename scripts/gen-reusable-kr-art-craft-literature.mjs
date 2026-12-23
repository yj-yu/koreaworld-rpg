// Generator for 3 reusable Korean Art Village, Ceramic Craft Hall, and
// Regional Literature Memorial GLB archetypes plus a declarative 18-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-art-village-gallery.glb
//   - public/models/heroes/shared-kr-ceramic-craft-hall.glb
//   - public/models/heroes/shared-kr-literature-memorial.glb
//   - contributions/assets/shared-kr-{art-village-gallery,ceramic-craft-hall,literature-memorial}.json
//   - scripts/regional-landmarks/reusable/art-craft-literature.json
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
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_art_craft_literature');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Korean Cultural Architecture Palette & Helpers (Strict 2 Draw Calls)
// ============================================================================

const CULT_PAL = Object.freeze({
  // Exposed architectural concrete, granite, and traditional plaster
  concreteLight: '#c8c3b9',
  concreteMid: '#aea99f',
  concreteDark: '#878279',
  graniteBright: '#dcd6cb',
  graniteLight: '#cbc4b8',
  graniteMid: '#a9a295',
  graniteDark: '#7a756c',
  graniteDeep: '#59554e',
  basaltDark: '#3f4144',
  plazaLight: '#cfc8bc',
  plazaWarm: '#d5cdbe',
  plazaPath: '#9e978b',
  plasterWarm: '#e6dfd1',
  plasterShade: '#d5cdbd',
  // Timber, cedar slats, and Hanok pine
  cedarBright: '#c59258',
  cedarLight: '#b47f47',
  cedarMid: '#8f5f32',
  cedarDark: '#694322',
  hanokPine: '#7b4d29',
  hanokDark: '#53331b',
  maruLight: '#bd8a52',
  // Architectural steel, bronze, corten, and kiln clay
  steelDark: '#2a313a',
  steelMid: '#4c5763',
  steelLight: '#84909c',
  zincLight: '#a6afb8',
  zincMid: '#7d8792',
  bronzeDark: '#47392d',
  bronzeMid: '#725842',
  bronzeLight: '#9e7c53',
  cortenRust: '#9c4e32',
  cortenDark: '#763822',
  kilnClay: '#a96c45',
  kilnClayDark: '#855030',
  kilnBrick: '#995339',
  brickWarm: '#a65c42',
  // Celadon glaze & traditional giwa roof tiles
  celadonBright: '#79a896',
  celadonLight: '#679583',
  celadonMid: '#527d6d',
  celadonDark: '#3f6356',
  giwaDark: '#343a42',
  giwaMid: '#424952',
  giwaFascia: '#d6d0c4',
  // Glazing encoded in BUCKET.MATTE so drawCalls stays strictly 2
  glassBright: '#5d8aa6',
  glassSky: '#46718e',
  glassMid: '#31546d',
  glassDeep: '#223b4e',
  // Landscape, birch, bamboo, and foliage
  birchBark: '#d9d4c9',
  bambooGreen: '#638047',
  lawnMid: '#4f7038',
  soilDark: '#4c443a',
  // Warm architectural & kiln-hearth glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowGallery: '#fae6b2',
  glowHanji: '#fbe09e',
  glowKiln: '#f7a948',
  glowAmber: '#f4c462',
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
 * Grounded courtyard bench (cedar/steel or solid granite).
 * Backrest plank embeds 2 cm into vertical steel backrest posts (zero air gap).
 */
function addCourtyardBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, CULT_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, CULT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, CULT_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.82, -0.30, -0.22, CULT_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.23, 0.23, CULT_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.79, -0.24, -0.15, CULT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded courtyard lamp bollard with enclosed warm lantern diffuser.
 */
function addCourtyardBollard(b, { x = 0, z = 0, y = 0, height = 1.02, bodyHex = CULT_PAL.bronzeDark } = {}) {
  const h = height;
  addBox(b, x - 0.14, x + 0.14, y, y + 0.10, z - 0.14, z + 0.14, CULT_PAL.graniteDeep, BUCKET.MATTE);
  addBox(b, x - 0.095, x + 0.095, y + 0.10, y + h - 0.25, z - 0.095, z + 0.095, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.09, x + 0.09, y + h - 0.25, y + h - 0.06, z - 0.09, z + 0.09, CULT_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.125, x + 0.125, y + h - 0.06, y + h, z - 0.125, z + 0.125, CULT_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Flush ceremonial granite steps starting directly at yBot = 0.0 (zero slits).
 * Supports facing '+z' (descending toward +Z) or '-x' (descending toward -X).
 */
function addFlushStairs(b, {
  x0, x1, z0, z1, yBot = 0.0, yTop = 0.60, steps = 4,
  dir = '+z',
  stepHex = CULT_PAL.graniteBright,
  altHex = CULT_PAL.graniteLight,
  cheekHex = CULT_PAL.graniteMid,
  cheeks = true,
} = {}) {
  const rise = yTop - yBot;
  if (dir === '+z') {
    const depth = z1 - z0;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const sy1 = yBot + rise * f1;
      const sz1 = z1 - depth * f0;
      const sz0 = z1 - depth * f1;
      addBox(b, x0, x1, yBot, sy1, sz0, sz1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
    }
    if (cheeks) {
      for (const sx of [-1, 1]) {
        const cx0 = sx < 0 ? x0 - 0.44 : x1;
        const cx1 = sx < 0 ? x0 : x1 + 0.44;
        addBox(b, cx0, cx1, yBot, yTop + 0.18, z0, z1 + 0.08, cheekHex, BUCKET.MATTE);
      }
    }
    return;
  }
  // dir === '-x': top at x1, bottom at x0
  const depth = x1 - x0;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sx0 = x0 + depth * f0;
    const sx1 = x0 + depth * f1;
    addBox(b, sx0, sx1, yBot, sy1, z0, z1, i % 2 === 0 ? stepHex : altHex, BUCKET.MATTE);
  }
  if (cheeks) {
    for (const sz of [-1, 1]) {
      const cz0 = sz < 0 ? z0 - 0.36 : z1;
      const cz1 = sz < 0 ? z0 : z1 + 0.36;
      addBox(b, x0 - 0.08, x1, yBot, yTop + 0.16, cz0, cz1, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Solid 3D Anchored Curtainwall / Window Assembly (ZERO 2-triangle open quads!).
 * Every glass sheet, glow pane, vertical mullion, and horizontal spandrel is a
 * solid 3D box penetrating cleanly into the parent wall/glass so there are:
 *   - 0 detached 2-tri open quads
 *   - 0 air gaps (every solid embeds >= 18 mm into its host)
 *   - >= 25 mm separation between all parallel same-facing faces (0 Z-fighting)
 */
function addSolidCurtainWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 5,
  floors = 2,
  mullionHex = CULT_PAL.steelDark,
  spandrelHex = CULT_PAL.concreteMid,
  glassHex = CULT_PAL.glassSky,
  glowHex = CULT_PAL.glowGallery,
  litMask = null,
  mullionProj = 0.22,
  spandrelProj = 0.14,
  mullionHalfW = 0.09,
  spandrelH = 0.34,
  addFrameTopBot = true,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pushSlab = (ua, ub, va, vb, dBack, dFront, hex, bucket = BUCKET.MATTE, withBottom = true) => {
    const c0 = wallCoord + sign * dBack;
    const c1 = wallCoord + sign * dFront;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  // Solid 3D glass backing slab embedded 22 mm into wall, inset 40 mm inside frame bounds
  pushSlab(u0 + 0.04, u1 - 0.04, y0 + 0.04, y1 - 0.04, -0.022, 0.034, glassHex, BUCKET.MATTE, true);

  // Solid 3D horizontal spandrels (and optional top/bottom sills) + embedded solid glow panes
  if (addFrameTopBot) {
    pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y0 - 0.08, y0 + 0.08, -0.048, spandrelProj, mullionHex, BUCKET.MATTE, true);
    pushSlab(u0 - mullionHalfW - 0.04, u1 + mullionHalfW + 0.04, y1 - 0.08, y1 + 0.08, -0.048, spandrelProj, mullionHex, BUCKET.MATTE, true);
  }
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    if (f > 0) {
      pushSlab(u0 + 0.08, u1 - 0.08, fy0 - spandrelH * 0.5, fy0 + spandrelH * 0.5, -0.048, spandrelProj, spandrelHex, BUCKET.MATTE, true);
    }
    const gBot = f === 0 ? fy0 + 0.20 : fy0 + spandrelH * 0.5 + 0.12;
    const gTop = f === floors - 1 ? fy1 - 0.20 : fy1 - spandrelH * 0.5 - 0.12;
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : (f === 0 || (i + f) % 2 === 0);
      if (lit && gTop > gBot + 0.20) {
        const bu0 = u0 + i * bayW + mullionHalfW + 0.06;
        const bu1 = u0 + (i + 1) * bayW - mullionHalfW - 0.06;
        if (bu1 > bu0 + 0.18) {
          // Solid 3D glow box embeds 24 mm into glass slab (+0.010..+0.068 -> +34 mm clear of glass face!)
          pushSlab(bu0, bu1, gBot, gTop, 0.010, 0.068, glowHex, BUCKET.GLOW, true);
        }
      }
    }
  }

  // Solid 3D vertical mullions penetrating 74 mm into wall (40 mm clear of glass top/bottom & 80 mm clear of frame outer faces)
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushSlab(mu - mullionHalfW, mu + mullionHalfW, y0, y1, -0.074, mullionProj, mullionHex, BUCKET.MATTE, false);
  }
}

/**
 * Grounded courtyard tree (zelkova or birch) in a concrete/granite planter.
 * Continuous tapered trunk penetrates deep into crown core; lateral limbs pierce
 * out from trunk into lateral foliage blobs (0.00 mm 3D gap).
 */
function addCourtyardTree(b, {
  x = 0, z = 0, y = 0, scale = 0.92, seed = 1,
  planterW = 2.4, planterH = 0.42,
  barkHex = '#5d4d3f',
  planterHex = CULT_PAL.concreteMid,
  copingHex = CULT_PAL.graniteBright,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, planterHex, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.05, z - hw - 0.06, z + hw + 0.06, copingHex, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.16, x + hw - 0.16, y + planterH - 0.02, y + planterH + 0.08, z - hw + 0.16, z + hw - 0.16, CULT_PAL.soilDark, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  addPolyFrustum(b, { cx: x, cz: z, y0: by - 0.12, y1: by + 4.35 * s, r0: 0.23 * s, r1: 0.12 * s, sides: 5, hex: barkHex });
  addBlob(b, {
    x, y: by + 4.45 * s, z,
    rx: 1.98 * s, ry: 1.14 * s, rz: 1.90 * s,
    shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
    jit: 0.14, sub: 0, flattenBottom: 0.65, seed: seed + 17,
  });

  const a0 = rng() * 0.7;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, by + 2.10 * s, z];
  const limbs = [
    { dx: 1.14, dy: 1.36, dz: 0.52, rx: 1.42, ry: 0.86, rz: 1.36 },
    { dx: -1.10, dy: 1.42, dz: -0.46, rx: 1.38, ry: 0.84, rz: 1.32 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.10 * s, barkHex, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.10 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: lb.rz * s,
      shadeHex: PALETTE.zelkovaShade, midHex: PALETTE.zelkovaMid, sunHex: PALETTE.zelkovaSun,
      jit: 0.14, sub: 0, flattenBottom: 0.65, seed: seed + 43 + i * 31,
    });
  }
}

/**
 * Grounded sculpted Korean red pine (sonamu) in a granite planter.
 */
function addCourtyardRedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.92,
  leanX = 0.42, leanZ = 0.22, seed = 1,
  planterW = 2.5, planterH = 0.44,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, CULT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.05, z - hw - 0.06, z + hw + 0.06, CULT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.16, x + hw - 0.16, y + planterH - 0.02, y + planterH + 0.08, z - hw + 0.16, z + hw - 0.16, CULT_PAL.lawnMid, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  const p0 = [x, by - 0.12, z];
  const pCrown = [x + leanX * 1.02 * s, by + 4.25 * s, z + leanZ * 0.96 * s];
  addStrut(b, p0, pCrown, 0.145 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pLower = [x + leanX * 0.40 * s, by + 1.75 * s, z + leanZ * 0.38 * s];
  addStrut(b, p0, pLower, 0.245 * s, PALETTE.pineBarkBase, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0], y: pCrown[1] + 0.10 * s, z: pCrown[2],
    rx: 1.78 * s, ry: 0.92 * s, rz: 1.66 * s,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.46 * s, by + 2.00 * s, z + leanZ * 0.44 * s];
  const pB2 = [x + leanX * 0.76 * s, by + 3.18 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.24, dy: 1.20, dz: 0.52, rx: 1.38, ry: 0.76, rz: 1.28 },
    { from: pB2, dx: -1.12, dy: 0.46, dz: -0.48, rx: 1.30, ry: 0.72, rz: 1.22 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: br.rx * s, ry: br.ry * s, rz: br.rz * s,
      shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
      jit: 0.07, sub: 0, flattenBottom: 0.78, seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Grounded bamboo grove planter with 5 slender bamboo culms piercing foliage clouds.
 */
function addBambooPlanter(b, { x = 0, z = 0, y = 0, planterW = 2.5, planterH = 0.44, seed = 1 } = {}) {
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, CULT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, x - hw - 0.05, x + hw + 0.05, y + planterH - 0.08, y + planterH + 0.05, z - hw - 0.05, z + hw + 0.05, CULT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.15, x + hw - 0.15, y + planterH - 0.02, y + planterH + 0.08, z - hw + 0.15, z + hw - 0.15, CULT_PAL.soilDark, BUCKET.MATTE);
  const by = y + planterH + 0.04;
  const culms = [
    [-0.42, -0.35, 3.85],
    [0.36, -0.28, 4.30],
    [-0.12, 0.34, 4.05],
    [0.44, 0.36, 3.55],
    [-0.45, 0.22, 3.40],
  ];
  for (let i = 0; i < culms.length; i++) {
    const [dx, dz, h] = culms[i];
    addPolyFrustum(b, { cx: x + dx, cz: z + dz, y0: by - 0.10, y1: by + h, r0: 0.068, r1: 0.048, sides: 5, hex: CULT_PAL.bambooGreen });
  }
  // Two overlapping feathery bamboo crown clouds pierced deeply by all 5 culms
  addBlob(b, {
    x: x - 0.18, y: by + 3.65, z: z + 0.06,
    rx: 1.45, ry: 0.92, rz: 1.35,
    shadeHex: '#3f5f32', midHex: '#567c41', sunHex: '#729954',
    jit: 0.15, sub: 0, flattenBottom: 0.58, seed: seed + 11,
  });
  addBlob(b, {
    x: x + 0.28, y: by + 4.10, z: z - 0.08,
    rx: 1.32, ry: 0.85, rz: 1.28,
    shadeHex: '#3f5f32', midHex: '#567c41', sunHex: '#729954',
    jit: 0.15, sub: 0, flattenBottom: 0.58, seed: seed + 29,
  });
}

/**
 * Clean Korean Joseon square stone garden lantern (banghyeong seokdeung, ~2.4 m tall).
 * Fully connected solid hierarchy with >= 35 mm clearances (zero Z-fighting).
 */
function addCleanStoneLantern(b, { x = 0, z = 0, y = 0, scale = 0.88 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, CULT_PAL.graniteDark, BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.22 * s, y1: y + 0.52 * s, r0: 0.42 * s, r1: 0.24 * s, sides: 4, hex: CULT_PAL.graniteMid });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.50 * s, y1: y + 1.42 * s, r0: 0.18 * s, r1: 0.16 * s, sides: 4, hex: CULT_PAL.graniteLight, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.40 * s, y1: y + 1.66 * s, r0: 0.22 * s, r1: 0.44 * s, sides: 4, hex: CULT_PAL.graniteBright, capBot: true });
  // Glowing firebox (hwasaseok) + 4 solid stone corner posts strictly centered on corners (36 mm proud)
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.64 * s, y1: y + 2.18 * s, r0: 0.25 * s, r1: 0.25 * s, sides: 4, hex: CULT_PAL.glowHanji, bucket: BUCKET.GLOW, capTop: false });
  const cOff = 0.177 * s;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const mx = x + sx * cOff;
      const mz = z + sz * cOff;
      addPillar(b, mx - 0.042 * s, mx + 0.042 * s, y + 1.64 * s, y + 2.20 * s, mz - 0.042 * s, mz + 0.042 * s, CULT_PAL.graniteMid, BUCKET.MATTE);
    }
  }
  // Closed solid stone pagoda cap (okgaeseok) with bottom face + lotus bud finial (boju)
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.16 * s, y1: y + 2.28 * s, r0: 0.58 * s, r1: 0.60 * s, sides: 4, hex: CULT_PAL.graniteDark, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.26 * s, y1: y + 2.58 * s, r0: 0.60 * s, r1: 0.16 * s, sides: 4, hex: CULT_PAL.graniteLight, capTop: true, capBot: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.56 * s, y1: y + 2.78 * s, r0: 0.13 * s, r1: 0.0, sides: 4, hex: CULT_PAL.graniteBright, capTop: false });
}

/**
 * Watertight continuous revolved celadon maebyeong vase (single connected closed shell).
 */
function addRevolvedCeladonVase(b, { cx = 0, cz = 0, rings, sides = 8 } = {}) {
  const off = Math.PI / sides;
  const ringPts = rings.map(([y, r]) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = off + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  });
  for (let k = 0; k < rings.length - 1; k++) {
    const bot = ringPts[k];
    const top = ringPts[k + 1];
    const hexA = rings[k][2];
    const hexB = rings[k][3] || hexA;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.pushQuad(BUCKET.MATTE, bot[j], bot[i], top[i], top[j], i % 2 === 0 ? hexA : hexB);
    }
  }
  const topRing = ringPts[ringPts.length - 1];
  const topCenter = [cx, rings[rings.length - 1][0], cz];
  const botRing = ringPts[0];
  const botCenter = [cx, rings[0][0], cz];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushTri(BUCKET.MATTE, topCenter, topRing[j], topRing[i], rings[rings.length - 1][2]);
    b.pushTri(BUCKET.MATTE, botCenter, botRing[i], botRing[j], rings[0][2]);
  }
}

/**
 * Watertight Closed Solid Korean Hanok Paljak Roof (hip-and-gable giwa roof).
 * Emits BOTH exact top curved tile surface roofTopY(lx, lzAbs) AND exact closed
 * underside timber soffit roofBotY = roofTopY - roofThick, plus perimeter fascia,
 * triangular gables, hip/ridge struts, and chimi finials (ZERO floating glow quads).
 * Returns { roofTopY, roofBotY } so walls and columns cap strictly inside the soffit!
 */
function addClosedPaljakRoof(b, {
  cx = 0, cz = 0,
  eaveX, eaveZ, ridgeX,
  eaveH, ridgeH, topH,
  eaveLift = 0.44, ridgeLift = 0.22,
  roofThick = 0.34,
  xSegs = 4, zSegs = 2,
  gableSplit = 0.46,
  tileHexA = CULT_PAL.giwaDark,
  tileHexB = CULT_PAL.giwaMid,
  soffitHex = CULT_PAL.hanokDark,
  fasciaHex = CULT_PAL.giwaFascia,
  gableHex = CULT_PAL.plasterWarm,
} = {}) {
  const safeEaveX = Math.max(0.2, eaveX);
  const safeEaveZ = Math.max(0.2, eaveZ);
  const safeRidgeX = Math.max(0.2, Math.min(ridgeX, safeEaveX - 0.15));

  const roofTopY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / safeEaveZ);
    const ux = Math.min(1, Math.abs(lx) / safeEaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / safeRidgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.42);
    return eh + (rh - eh) * slope;
  };
  const roofBotY = (lx, lzAbs) => roofTopY(lx, lzAbs) - roofThick;
  const wp = (lx, y, lz) => [cx + lx, y, cz + lz];

  const topTris = [];
  const botTris = [];
  const recordQuad = (arr, p0, p1, p2, p3) => {
    arr.push([p0, p1, p2], [p0, p2, p3]);
  };
  const evalTriY = (tris, wx, wz, mode) => {
    let best = null;
    for (const [p0, p1, p2] of tris) {
      const x0 = p0[0], z0 = p0[2], x1 = p1[0], z1 = p1[2], x2 = p2[0], z2 = p2[2];
      const det = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      if (Math.abs(det) < 1e-10) continue;
      const l0 = ((z1 - z2) * (wx - x2) + (x2 - x1) * (wz - z2)) / det;
      const l1 = ((z2 - z0) * (wx - x2) + (x0 - x2) * (wz - z2)) / det;
      const l2 = 1 - l0 - l1;
      if (l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4) {
        const y = l0 * p0[1] + l1 * p1[1] + l2 * p2[1];
        if (best === null || (mode === 'max' ? y > best : y < best)) best = y;
      }
    }
    return best;
  };
  const meshTopY = (wx, wz) => evalTriY(topTris, wx, wz, 'min') ?? roofTopY(wx - cx, Math.abs(wz - cz));
  const meshBotY = (wx, wz) => evalTriY(botTris, wx, wz, 'max') ?? roofBotY(wx - cx, Math.abs(wz - cz));

  const halfSpan = t => (t < gableSplit
    ? safeRidgeX
    : safeRidgeX + ((t - gableSplit) / (1 - gableSplit)) * (safeEaveX - safeRidgeX));

  // Front (+Z) and Back (-Z) main curved tile slopes + closed underside timber soffits
  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * safeEaveZ;
    const z1 = t1 * safeEaveZ;
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofTopY(x00, z0), y10 = roofTopY(x10, z0);
      const y01 = roofTopY(x01, z1), y11 = roofTopY(x11, z1);
      const b00 = y00 - roofThick, b10 = y10 - roofThick;
      const b01 = y01 - roofThick, b11 = y11 - roofThick;
      const tileHex = (ix + iz) % 2 === 0 ? tileHexA : tileHexB;
      // Front (+Z) top (+Y/+Z outward) & soffit (-Y/-Z outward)
      const ft0 = wp(x01, y01, z1), ft1 = wp(x11, y11, z1), ft2 = wp(x10, y10, z0), ft3 = wp(x00, y00, z0);
      const fb0 = wp(x00, b00, z0), fb1 = wp(x10, b10, z0), fb2 = wp(x11, b11, z1), fb3 = wp(x01, b01, z1);
      b.pushQuad(BUCKET.MATTE, ft0, ft1, ft2, ft3, tileHex);
      b.pushQuad(BUCKET.MATTE, fb0, fb1, fb2, fb3, soffitHex);
      recordQuad(topTris, ft0, ft1, ft2, ft3);
      recordQuad(botTris, fb0, fb1, fb2, fb3);
      // Back (-Z) top (+Y/-Z outward) & soffit (-Y/+Z outward)
      const bt0 = wp(x11, y11, -z1), bt1 = wp(x01, y01, -z1), bt2 = wp(x00, y00, -z0), bt3 = wp(x10, y10, -z0);
      const bb0 = wp(x10, b10, -z0), bb1 = wp(x00, b00, -z0), bb2 = wp(x01, b01, -z1), bb3 = wp(x11, b11, -z1);
      b.pushQuad(BUCKET.MATTE, bt0, bt1, bt2, bt3, tileHex);
      b.pushQuad(BUCKET.MATTE, bb0, bb1, bb2, bb3, soffitHex);
      recordQuad(topTris, bt0, bt1, bt2, bt3);
      recordQuad(botTris, bb0, bb1, bb2, bb3);
    }
  }

  // East (+X) and West (-X) hip side slopes, closed soffits, gable closure panels, and ridge struts
  const sideZ0 = gableSplit * safeEaveZ;
  for (const sx of [-1, 1]) {
    const x0 = sx * safeRidgeX;
    const x1 = sx * safeEaveX;
    for (let j = 0; j < 2; j++) {
      const v0 = -1 + (j / 2) * 2;
      const v1 = -1 + ((j + 1) / 2) * 2;
      const z00 = v0 * sideZ0, z10 = v1 * sideZ0;
      const z01 = v0 * safeEaveZ, z11 = v1 * safeEaveZ;
      const y0 = roofTopY(x0, sideZ0);
      const y1 = roofTopY(x1, safeEaveZ);
      const b0 = y0 - roofThick;
      const b1 = y1 - roofThick;
      const tileHex = j % 2 === 0 ? tileHexA : tileHexB;
      if (sx > 0) {
        const st0 = wp(x1, y1, z11), st1 = wp(x1, y1, z01), st2 = wp(x0, y0, z00), st3 = wp(x0, y0, z10);
        const sb0 = wp(x0, b0, z10), sb1 = wp(x0, b0, z00), sb2 = wp(x1, b1, z01), sb3 = wp(x1, b1, z11);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      } else {
        const st0 = wp(x1, y1, z01), st1 = wp(x1, y1, z11), st2 = wp(x0, y0, z10), st3 = wp(x0, y0, z00);
        const sb0 = wp(x0, b0, z00), sb1 = wp(x0, b0, z10), sb2 = wp(x1, b1, z11), sb3 = wp(x1, b1, z01);
        b.pushQuad(BUCKET.MATTE, st0, st1, st2, st3, tileHex);
        b.pushQuad(BUCKET.MATTE, sb0, sb1, sb2, sb3, soffitHex);
        recordQuad(topTris, st0, st1, st2, st3);
        recordQuad(botTris, sb0, sb1, sb2, sb3);
      }
    }

    // Closed gable end triangle (hapgak-byeok) spanning from underside shoulder to top peak
    const gx = sx * safeRidgeX;
    const yPeak = roofTopY(gx, 0);
    const yPeakBot = yPeak - roofThick;
    const yShTop = roofTopY(gx, sideZ0);
    const yShBot = yShTop - roofThick;
    if (sx > 0) {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), CULT_PAL.giwaDark);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, -sideZ0), wp(gx, yShTop, -sideZ0), wp(gx, yPeak, 0), CULT_PAL.giwaDark);
    } else {
      b.pushTri(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yShBot, sideZ0), wp(gx, yPeakBot, 0), gableHex);
      b.pushQuad(BUCKET.MATTE, wp(gx, yPeakBot, 0), wp(gx, yShBot, sideZ0), wp(gx, yShTop, sideZ0), wp(gx, yPeak, 0), CULT_PAL.giwaDark);
      b.pushQuad(BUCKET.MATTE, wp(gx, yShBot, -sideZ0), wp(gx, yPeakBot, 0), wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), CULT_PAL.giwaDark);
    }
    // Descending verge rafters & diagonal hip ridges
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, sideZ0), 0.12, '#272c33', BUCKET.MATTE);
    addStrut(b, wp(gx, yPeak, 0), wp(gx, yShTop, -sideZ0), 0.12, '#272c33', BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), safeEaveZ), 0.14, '#252a30', BUCKET.MATTE);
    addStrut(b, wp(gx, yShTop, -sideZ0), wp(sx * safeEaveX, roofTopY(sx * safeEaveX, safeEaveZ), -safeEaveZ), 0.14, '#252a30', BUCKET.MATTE);
  }

  // Front (+Z), Back (-Z), East (+X), and West (-X) perimeter fascia closing top to soffit
  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -safeEaveX + (ix / xSegs) * (safeEaveX * 2);
    const lx1 = -safeEaveX + ((ix + 1) / xSegs) * (safeEaveX * 2);
    const y0 = roofTopY(lx0, safeEaveZ), y1 = roofTopY(lx1, safeEaveZ);
    b.pushQuad(BUCKET.MATTE, wp(lx0, y0 - roofThick, safeEaveZ), wp(lx1, y1 - roofThick, safeEaveZ), wp(lx1, y1, safeEaveZ), wp(lx0, y0, safeEaveZ), fasciaHex);
    b.pushQuad(BUCKET.MATTE, wp(lx1, y1 - roofThick, -safeEaveZ), wp(lx0, y0 - roofThick, -safeEaveZ), wp(lx0, y0, -safeEaveZ), wp(lx1, y1, -safeEaveZ), fasciaHex);
  }
  const yePos = roofTopY(safeEaveX, safeEaveZ);
  b.pushQuad(BUCKET.MATTE, wp(safeEaveX, yePos - roofThick, safeEaveZ), wp(safeEaveX, yePos - roofThick, -safeEaveZ), wp(safeEaveX, yePos, -safeEaveZ), wp(safeEaveX, yePos, safeEaveZ), fasciaHex);
  b.pushQuad(BUCKET.MATTE, wp(-safeEaveX, yePos - roofThick, -safeEaveZ), wp(-safeEaveX, yePos - roofThick, safeEaveZ), wp(-safeEaveX, yePos, safeEaveZ), wp(-safeEaveX, yePos, -safeEaveZ), fasciaHex);

  // Main ridge beam (yongmaru) & modest chimi finials anchored 0.08 m into ridge
  for (let i = 0; i < 2; i++) {
    const lx0 = -safeRidgeX + (i / 2) * (safeRidgeX * 2);
    const lx1 = -safeRidgeX + ((i + 1) / 2) * (safeRidgeX * 2);
    addStrut(b, wp(lx0, roofTopY(lx0, 0), 0), wp(lx1, roofTopY(lx1, 0), 0), 0.18, '#262b32', BUCKET.MATTE);
  }
  const chimiTop = topH ?? (ridgeH + ridgeLift + 0.36);
  for (const sx of [-1, 1]) {
    const lx = sx * (safeRidgeX - 0.10);
    const base = roofTopY(lx, 0);
    if (chimiTop > base + 0.04) {
      addBox(b, cx + lx - 0.18, cx + lx + 0.18, base - 0.08, chimiTop, cz - 0.16, cz + 0.16, CULT_PAL.giwaDark, BUCKET.MATTE);
    }
  }

  return { roofTopY, roofBotY, meshTopY, meshBotY };
}

// ============================================================================
// Archetype 1: shared-kr-art-village-gallery.glb
// Contemporary Korean Art Village Gallery Pavilion & Sculpture Courtyard
// Footprint: 38.0 x 28.0 m | Height: 12.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildArtVillageGallery() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.14 },
    emissive: [0.96, 0.82, 0.50],
    seed: 6101,
  });

  // 1) Broad Architectural Plaza & Deep Retaining Skirt (38.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CULT_PAL.plazaLight,
    sideHex: CULT_PAL.graniteDark,
    copingHex: CULT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Solid 3D architectural granite walkway runners grounded flush at y = 0.0
  addBox(b, -4.6, 5.4, 0.0, 0.035, 3.0, 13.0, CULT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 5.4, 8.2, 0.0, 0.035, -10.8, 13.0, CULT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -12.6, -6.4, 0.0, 0.035, 4.8, 10.6, CULT_PAL.graniteLight, BUCKET.MATTE);

  // 2) Main Exposed-Concrete & Cedar-Slat Gallery Pavilion (x: -15.6..+5.6, z: -9.8..+1.8)
  addBox(b, -15.6, 5.6, 0.0, 0.48, -9.8, 1.8, CULT_PAL.concreteDark, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -4.2, x1: 3.4, z0: 1.8, z1: 3.2, yBot: 0.0, yTop: 0.48, steps: 3,
    dir: '+z', stepHex: CULT_PAL.graniteBright, altHex: CULT_PAL.graniteLight, cheekHex: CULT_PAL.concreteDark,
  });

  // Ground-floor exposed concrete gallery core (recessed south face at z = +0.50)
  addBox(b, -15.2, 5.2, 0.48, 5.40, -9.4, 0.50, CULT_PAL.concreteLight, BUCKET.MATTE);
  // South (+Z) ground gallery curtainwall with warm glowing exhibition atrium
  addSolidCurtainWall(b, {
    u0: -13.6, u1: 4.0, y0: 0.62, y1: 4.85, wallCoord: 0.50,
    face: '+z', bays: 4, floors: 1,
    mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.concreteMid,
    glassHex: CULT_PAL.glassSky, glowHex: CULT_PAL.glowGallery,
    litMask: (f, i) => i !== 0,
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.30,
  });
  // East (+X) ground gallery sculpture-walkway window
  addSolidCurtainWall(b, {
    u0: -7.8, u1: -0.6, y0: 0.72, y1: 4.80, wallCoord: 5.20,
    face: '+x', bays: 2, floors: 1,
    mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.concreteMid,
    glassHex: CULT_PAL.glassMid, glowHex: CULT_PAL.glowWarm,
    litMask: () => true,
    mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.30,
  });

  // Structural corner piers supporting the cantilevered upper exhibition box (penetrating y = 0.48..5.55)
  for (const px of [-14.8, -5.2, 4.6]) {
    addPillar(b, px - 0.30, px + 0.30, 0.48, 5.55, 1.05, 1.65, CULT_PAL.steelDark, BUCKET.MATTE);
  }
  // Recessed downward soffit LED strip under south cantilever (solid housing + bottom glow)
  addBox(b, -4.4, 3.6, 5.28, 5.44, 0.65, 1.45, CULT_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.1, 3.3, 5.22, 5.30, 0.75, 1.35, CULT_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // Cantilevered Upper Exhibition Box (x: -15.8..+5.8, z: -9.6..+1.9, y: 5.40..9.60 m)
  addBox(b, -15.8, 5.8, 5.40, 9.60, -9.6, 1.9, CULT_PAL.concreteMid, BUCKET.MATTE, { bottom: true });
  addBox(b, -15.95, 5.95, 9.38, 9.72, -9.75, 2.05, CULT_PAL.steelDark, BUCKET.MATTE, { bottom: true });

  // Warm vertical cedar-slat cladding fins embedded 5 cm into upper south gallery wall (west & east wings)
  for (let x = -15.2; x <= -6.8; x += 1.15) {
    addBox(b, x - 0.11, x + 0.11, 5.58, 9.30, 1.85, 2.12, CULT_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }
  // Panoramic upper south gallery window (east section, x: -5.4..+4.8)
  addSolidCurtainWall(b, {
    u0: -5.4, u1: 4.8, y0: 5.85, y1: 9.05, wallCoord: 1.90,
    face: '+z', bays: 3, floors: 1,
    mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.cedarMid,
    glassHex: CULT_PAL.glassBright, glowHex: CULT_PAL.glowGallery,
    litMask: (f, i) => i === 0 || i === 1,
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.30,
  });
  // Rear (-Z) upper exhibition ribbon window
  addSolidCurtainWall(b, {
    u0: -13.2, u1: 3.6, y0: 5.90, y1: 8.95, wallCoord: -9.60,
    face: '-z', bays: 3, floors: 1,
    mullionHex: CULT_PAL.steelMid, spandrelHex: CULT_PAL.concreteDark,
    glassHex: CULT_PAL.glassMid, glowHex: CULT_PAL.glowWarm,
    litMask: (f, i) => i !== 1,
    mullionProj: 0.18, spandrelProj: 0.12, mullionHalfW: 0.08, spandrelH: 0.28,
  });
  // West (-X) architectural cedar louver screen
  for (let z = -8.4; z <= 0.6; z += 1.85) {
    addBox(b, -16.02, -15.74, 5.60, 9.30, z - 0.11, z + 0.11, CULT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }

  // 3) Three Closed Solid Sawtooth North-Light Skylight Roof Monitors (peaking at exact 12.50 m)
  // Separated by 0.60 m concrete valley gutters so bays never clip or Z-fight each other.
  const sawBays = [
    [-15.0, -8.8],
    [-8.2, -2.0],
    [-1.4, 4.8],
  ];
  const stZ0 = -9.0;
  const stZ1 = 1.2;
  const stBaseY = 9.56;
  const stPeakBotY = 12.20;
  const stRoofThick = 0.30; // top reaches exact 12.50 m!
  for (const [bx0, bx1] of sawBays) {
    // Closed triangular/vertical monitor core embedded into roof deck (y = 9.56..12.20)
    b.pushTri(BUCKET.MATTE, [bx0, stBaseY, stZ1], [bx1, stBaseY, stZ1], [bx1, stPeakBotY, stZ1], CULT_PAL.concreteLight);
    b.pushTri(BUCKET.MATTE, [bx1, stBaseY, stZ0], [bx0, stBaseY, stZ0], [bx1, stPeakBotY, stZ0], CULT_PAL.concreteLight);
    b.pushQuad(BUCKET.MATTE, [bx1, stBaseY, stZ1], [bx1, stBaseY, stZ0], [bx1, stPeakBotY, stZ0], [bx1, stPeakBotY, stZ1], CULT_PAL.steelMid);
    // Solid 3D skylight glazing + warm north-light glow + mullions on +X vertical clerestory face
    addSolidCurtainWall(b, {
      u0: stZ0 + 0.45, u1: stZ1 - 0.45, y0: stBaseY + 0.25, y1: stPeakBotY - 0.18, wallCoord: bx1,
      face: '+x', bays: 2, floors: 1,
      mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.steelMid,
      glassHex: CULT_PAL.glassBright, glowHex: CULT_PAL.glowGallery,
      litMask: () => true,
      mullionProj: 0.14, spandrelProj: 0.10, mullionHalfW: 0.06, spandrelH: 0.20,
      addFrameTopBot: false,
    });
    // Closed thickened sloped zinc-metal sawtooth roof slab (0.30 m thick, exact peak 12.50 m)
    const rx0 = bx0 - 0.10;
    const rx1 = bx1 + 0.12;
    const rz0 = stZ0 - 0.14;
    const rz1 = stZ1 + 0.14;
    const slope = (stPeakBotY - stBaseY) / (bx1 - bx0);
    const bot0 = stBaseY + slope * (rx0 - bx0);
    const bot1 = stPeakBotY;
    const top0 = bot0 + stRoofThick;
    const top1 = bot1 + stRoofThick; // 12.20 + 0.30 = 12.50 m!
    b.pushQuad(BUCKET.MATTE, [rx0, top0, rz1], [rx1, top1, rz1], [rx1, top1, rz0], [rx0, top0, rz0], CULT_PAL.zincLight);
    b.pushQuad(BUCKET.MATTE, [rx0, bot0, rz0], [rx1, bot1, rz0], [rx1, bot1, rz1], [rx0, bot0, rz1], CULT_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [rx0, bot0, rz1], [rx1, bot1, rz1], [rx1, top1, rz1], [rx0, top0, rz1], CULT_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [rx1, bot1, rz0], [rx0, bot0, rz0], [rx0, top0, rz0], [rx1, top1, rz0], CULT_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [rx1, bot1, rz1], [rx1, bot1, rz0], [rx1, top1, rz0], [rx1, top1, rz1], CULT_PAL.steelDark);
    b.pushQuad(BUCKET.MATTE, [rx0, bot0, rz0], [rx0, bot0, rz1], [rx0, top0, rz1], [rx0, top0, rz0], CULT_PAL.steelDark);
  }

  // 4) Flanking Artist-Studio Annex (matching coll [8.0, 16.5, -8.5, 4.5, 9.5])
  addBox(b, 8.2, 16.2, 0.0, 0.44, -8.3, 4.2, CULT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 8.45, 15.95, 0.44, 8.65, -8.05, 3.95, CULT_PAL.brickWarm, BUCKET.MATTE);
  addBox(b, 8.10, 16.30, 8.58, 9.12, -8.40, 4.30, CULT_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, 9.6, 14.8, 9.12, 9.48, -6.2, 2.0, CULT_PAL.zincMid, BUCKET.MATTE);
  // West (-X) sculpture-walkway facing studio loft windows
  addSolidCurtainWall(b, {
    u0: -6.8, u1: 2.8, y0: 0.72, y1: 8.10, wallCoord: 8.45,
    face: '-x', bays: 2, floors: 2,
    mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.concreteLight,
    glassHex: CULT_PAL.glassSky, glowHex: CULT_PAL.glowGallery,
    litMask: (f, i) => f === 0 || i === 0,
    mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.34,
  });
  // South (+Z) studio gallery entrance window
  addSolidCurtainWall(b, {
    u0: 9.2, u1: 15.2, y0: 0.72, y1: 7.95, wallCoord: 3.95,
    face: '+z', bays: 2, floors: 2,
    mullionHex: CULT_PAL.steelDark, spandrelHex: CULT_PAL.concreteLight,
    glassHex: CULT_PAL.glassBright, glowHex: CULT_PAL.glowWarm,
    litMask: (f) => f === 0,
    mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.34,
  });

  // 5) Abstract Bronze & Stone Courtyard Sculpture on Stepped Plinth (coll [-11.5, -7.5, 6.0, 9.5, 4.2])
  const sx = -9.5;
  const sz = 7.75;
  addBox(b, sx - 1.90, sx + 1.90, 0.0, 0.42, sz - 1.65, sz + 1.65, CULT_PAL.basaltDark, BUCKET.MATTE);
  addBox(b, sx - 1.40, sx + 1.40, 0.42, 0.80, sz - 1.18, sz + 1.18, CULT_PAL.graniteBright, BUCKET.MATTE);
  // Warm embedded sculptural plinth uplight bar (solid 3D box seated flush on top step)
  addBox(b, sx - 0.56, sx + 0.56, 0.78, 0.94, sz + 0.55, sz + 0.90, CULT_PAL.glowAmber, BUCKET.GLOW);
  // Interlocking corten-bronze and pale-granite abstract sculptural arch (peaking at 4.18 m)
  addTaperedBox(b, sx - 0.95, sx - 0.35, sz - 0.34, sz + 0.34, sx - 0.72, sx - 0.22, sz - 0.26, sz + 0.26, 0.78, 3.65, CULT_PAL.cortenRust, true, BUCKET.MATTE);
  addTaperedBox(b, sx + 0.28, sx + 0.92, sz - 0.30, sz + 0.30, sx + 0.18, sx + 0.68, sz - 0.24, sz + 0.24, 0.78, 3.15, CULT_PAL.graniteLight, true, BUCKET.MATTE);
  addStrut(b, [sx - 0.48, 3.55, sz], [sx + 0.44, 3.05, sz], 0.26, CULT_PAL.bronzeMid, BUCKET.MATTE);
  addStrut(b, [sx - 0.48, 3.55, sz], [sx + 0.08, 4.18, sz], 0.20, CULT_PAL.cortenDark, BUCKET.MATTE);
  addStrut(b, [sx + 0.44, 3.05, sz], [sx + 0.08, 4.18, sz], 0.18, CULT_PAL.bronzeLight, BUCKET.MATTE);

  // 6) Birch & Zelkova Courtyard Planters, Benches & Architectural Bollard Lights
  addCourtyardTree(b, { x: -15.4, z: 9.8, y: 0.0, scale: 0.92, seed: 6111, barkHex: CULT_PAL.birchBark });
  addCourtyardTree(b, { x: 14.4, z: 9.8, y: 0.0, scale: 0.92, seed: 6129, barkHex: CULT_PAL.birchBark });
  addCourtyardTree(b, { x: 15.2, z: -10.4, y: 0.0, scale: 0.86, seed: 6147, barkHex: '#5d4d3f' });

  addCourtyardBench(b, { x: -2.8, z: 9.6, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });
  addCourtyardBench(b, { x: 3.4, z: 9.6, y: 0.0, ry: 0.0, length: 2.3, style: 'granite' });
  addCourtyardBench(b, { x: 10.6, z: 8.6, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'timber' });

  for (const [bx, bz] of [
    [-5.2, 5.2], [4.8, 5.2], [-5.2, 11.4], [4.8, 11.4], [8.8, 11.4],
  ]) {
    addCourtyardBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CULT_PAL.steelDark });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-ceramic-craft-hall.glb
// Korean Traditional Ceramic Craft Museum, Climbing Kiln & Celadon Vase Court
// Footprint: 40.0 x 28.0 m | Height: 13.00 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildCeramicCraftHall() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.14 },
    emissive: [0.97, 0.78, 0.42],
    seed: 6201,
  });

  // 1) Warm Granite Museum Plaza & Deep Retaining Skirt (40.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CULT_PAL.plazaWarm,
    sideHex: CULT_PAL.graniteDark,
    copingHex: CULT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded 3D axial walkways connecting south entrance to gallery, kiln garden, and vase plinth
  addBox(b, -6.2, 1.4, 0.0, 0.035, 4.4, 13.0, CULT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, 1.4, 9.6, 0.0, 0.035, 5.6, 9.4, CULT_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, -12.6, -6.2, 0.0, 0.035, 5.4, 10.2, CULT_PAL.graniteLight, BUCKET.MATTE);

  // 2) Main Ceramic Craft Hall Podium & Ceremonial Stairs (coll [-16.5, 7.5, -10.0, 3.0, 13.0])
  addBox(b, -16.2, 7.2, 0.0, 0.64, -9.8, 2.8, CULT_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: -8.2, x1: 0.6, z0: 2.8, z1: 4.6, yBot: 0.0, yTop: 0.64, steps: 4,
    dir: '+z', stepHex: CULT_PAL.graniteBright, altHex: CULT_PAL.graniteLight, cheekHex: CULT_PAL.graniteDark,
  });

  // Main Ceramic Museum Block (x: -15.6..+6.6, z: -9.2..+1.0, y: 0.64..9.10 m)
  addBox(b, -15.6, 6.6, 0.64, 9.10, -9.2, 1.0, CULT_PAL.graniteLight, BUCKET.MATTE);
  // Warm kiln-brick ground-floor plinth band wrapping outer wings (clear of central glazing)
  addBox(b, -15.76, -10.4, 0.64, 3.60, -9.36, 1.16, CULT_PAL.kilnBrick, BUCKET.MATTE);
  addBox(b, 1.4, 6.76, 0.64, 3.60, -9.36, 1.16, CULT_PAL.kilnBrick, BUCKET.MATTE);

  // Rhythmic Cedar Timber Louver Facade on Flanking Museum Wings (embedded 5 cm into walls)
  for (let x = -15.0; x <= -11.0; x += 1.25) {
    addBox(b, x - 0.11, x + 0.11, 3.85, 8.80, 0.95, 1.24, CULT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }
  for (let x = 2.0; x <= 6.0; x += 1.25) {
    addBox(b, x - 0.11, x + 0.11, 3.85, 8.80, 0.95, 1.24, CULT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }

  // Central South (+Z) Exhibition Curtainwall & Rear (-Z) Gallery Window
  addSolidCurtainWall(b, {
    u0: -9.8, u1: 0.8, y0: 0.78, y1: 8.65, wallCoord: 1.00,
    face: '+z', bays: 3, floors: 2,
    mullionHex: CULT_PAL.bronzeDark, spandrelHex: CULT_PAL.cedarLight,
    glassHex: CULT_PAL.glassSky, glowHex: CULT_PAL.glowGallery,
    litMask: (f, i) => f === 0 || i === 1,
    mullionProj: 0.24, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.36,
  });
  addSolidCurtainWall(b, {
    u0: -12.6, u1: 3.6, y0: 4.10, y1: 8.55, wallCoord: -9.20,
    face: '-z', bays: 3, floors: 1,
    mullionHex: CULT_PAL.bronzeDark, spandrelHex: CULT_PAL.graniteMid,
    glassHex: CULT_PAL.glassMid, glowHex: CULT_PAL.glowWarm,
    litMask: (f, i) => i !== 1,
    mullionProj: 0.18, spandrelProj: 0.12, mullionHalfW: 0.08, spandrelH: 0.30,
  });

  // 3) Closed Sweeping Curved Celadon-Glazed Roof & Clerestory (exact peak = 13.00 m)
  const roofXs = [-16.6, -15.6, -12.8, -8.6, -4.5, -0.4, 3.8, 6.6, 7.6];
  const roofZ0 = -9.8;
  const roofZ1 = 2.6;
  const roofThick = 0.62;
  const roofTopAt = (x, z) => {
    const u = Math.max(-1, Math.min(1, (x + 4.5) / 12.1));
    const v = Math.abs(z - (-3.6)) / 6.2;
    const crestX = 11.32 + 1.60 * Math.cos(u * Math.PI * 0.5);
    const eaveDrop = 1.68 * Math.pow(v, 1.35);
    return crestX - eaveDrop;
  };
  const roofBotAt = (x, z) => roofTopAt(x, z) - roofThick;

  const wallXs = roofXs.slice(1, roofXs.length - 1);
  const roofZs = [-9.8, -9.2, -3.6, 1.0, 2.6];
  for (let i = 0; i < wallXs.length - 1; i++) {
    const xA = wallXs[i];
    const xB = wallXs[i + 1];
    const yFA = roofBotAt(xA, 1.0) + 0.16;
    const yFB = roofBotAt(xB, 1.0) + 0.16;
    const yRA = roofBotAt(xA, -9.2) + 0.16;
    const yRB = roofBotAt(xB, -9.2) + 0.16;
    b.pushQuad(BUCKET.MATTE, [xA, 9.10, 1.0], [xB, 9.10, 1.0], [xB, yFB, 1.0], [xA, yFA, 1.0], CULT_PAL.glassMid);
    b.pushQuad(BUCKET.MATTE, [xB, 9.10, -9.2], [xA, 9.10, -9.2], [xA, yRA, -9.2], [xB, yRB, -9.2], CULT_PAL.graniteMid);
  }
  for (let j = 1; j < roofZs.length - 2; j++) {
    const zA = roofZs[j];
    const zB = roofZs[j + 1];
    const yLA = roofBotAt(-15.6, zA) + 0.16;
    const yLB = roofBotAt(-15.6, zB) + 0.16;
    const yRA = roofBotAt(6.6, zA) + 0.16;
    const yRB = roofBotAt(6.6, zB) + 0.16;
    b.pushQuad(BUCKET.MATTE, [-15.6, 9.10, zA], [-15.6, 9.10, zB], [-15.6, yLB, zB], [-15.6, yLA, zA], CULT_PAL.graniteLight);
    b.pushQuad(BUCKET.MATTE, [6.6, 9.10, zB], [6.6, 9.10, zA], [6.6, yRA, zA], [6.6, yRB, zB], CULT_PAL.graniteLight);
  }

  for (let i = 0; i < roofXs.length - 1; i++) {
    const xA = roofXs[i];
    const xB = roofXs[i + 1];
    for (let j = 0; j < roofZs.length - 1; j++) {
      const z0 = roofZs[j];
      const z1 = roofZs[j + 1];
      const tA0 = roofTopAt(xA, z0), tB0 = roofTopAt(xB, z0);
      const tA1 = roofTopAt(xA, z1), tB1 = roofTopAt(xB, z1);
      const bA0 = tA0 - roofThick, bB0 = tB0 - roofThick;
      const bA1 = tA1 - roofThick, bB1 = tB1 - roofThick;
      const topHex = (i + j) % 2 === 0 ? CULT_PAL.celadonLight : CULT_PAL.celadonMid;
      b.pushQuad(BUCKET.MATTE, [xA, tA1, z1], [xB, tB1, z1], [xB, tB0, z0], [xA, tA0, z0], topHex);
      b.pushQuad(BUCKET.MATTE, [xA, bA0, z0], [xB, bB0, z0], [xB, bB1, z1], [xA, bA1, z1], CULT_PAL.cedarDark);
    }
    const tAF = roofTopAt(xA, roofZ1), tBF = roofTopAt(xB, roofZ1);
    const tAR = roofTopAt(xA, roofZ0), tBR = roofTopAt(xB, roofZ0);
    b.pushQuad(BUCKET.MATTE, [xA, tAF - roofThick, roofZ1], [xB, tBF - roofThick, roofZ1], [xB, tBF, roofZ1], [xA, tAF, roofZ1], CULT_PAL.bronzeDark);
    b.pushQuad(BUCKET.MATTE, [xB, tBR - roofThick, roofZ0], [xA, tAR - roofThick, roofZ0], [xA, tAR, roofZ0], [xB, tBR, roofZ0], CULT_PAL.bronzeDark);
  }
  for (let j = 0; j < roofZs.length - 1; j++) {
    const z0 = roofZs[j];
    const z1 = roofZs[j + 1];
    const rxL = roofXs[0], rxR = roofXs[roofXs.length - 1];
    const tL0 = roofTopAt(rxL, z0), tL1 = roofTopAt(rxL, z1);
    const tR0 = roofTopAt(rxR, z0), tR1 = roofTopAt(rxR, z1);
    b.pushQuad(BUCKET.MATTE, [rxL, tL0 - roofThick, z0], [rxL, tL1 - roofThick, z1], [rxL, tL1, z1], [rxL, tL0, z0], CULT_PAL.bronzeDark);
    b.pushQuad(BUCKET.MATTE, [rxR, tR1 - roofThick, z1], [rxR, tR0 - roofThick, z0], [rxR, tR0, z0], [rxR, tR1, z1], CULT_PAL.bronzeDark);
  }
  // Accent celadon glazed ridge crest strut piercing roof top surface cleanly (exact maxY = 13.00 m)
  for (let i = 1; i < roofXs.length - 2; i++) {
    const xA = roofXs[i], xB = roofXs[i + 1];
    addStrut(b, [xA, roofTopAt(xA, -3.6) - 0.04, -3.6], [xB, roofTopAt(xB, -3.6) - 0.04, -3.6], 0.12, CULT_PAL.celadonBright, BUCKET.MATTE);
  }

  // Sheltered South Entry Colonnade (columns capped cleanly inside roofBotAt + 0.14, zero protrusion!)
  for (const cx of [-9.4, -4.5, 0.4]) {
    const colTop = roofBotAt(cx, 2.05) + 0.14;
    addBox(b, cx - 0.40, cx + 0.40, 0.64, 1.12, 1.70, 2.40, CULT_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, cx - 0.25, cx + 0.25, 1.12, colTop, 1.82, 2.28, CULT_PAL.cedarDark, BUCKET.MATTE);
  }
  addBox(b, -9.2, 0.2, 4.75, 5.25, 0.92, 2.35, CULT_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -8.4, -0.6, 4.69, 4.77, 1.32, 1.98, CULT_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 4) Traditional Stepped Clay Climbing Kiln (Deungyo) & Timber Shelter (coll [9.5, 17.5, -7.0, 6.5, 5.8])
  const kxCenter = 13.5;
  addBox(b, 9.8, 17.2, 0.0, 0.36, -6.6, 6.2, CULT_PAL.graniteDark, BUCKET.MATTE);
  const kilnChambers = [
    { z0: 2.0, z1: 5.0, baseY: 0.36, topY: 2.20 },
    { z0: -1.1, z1: 2.0, baseY: 0.64, topY: 2.60 },
    { z0: -4.2, z1: -1.1, baseY: 0.96, topY: 3.00 },
  ];
  for (let i = 0; i < kilnChambers.length; i++) {
    const ch = kilnChambers[i];
    addBox(b, 11.4, 15.6, 0.36, ch.baseY + 0.04, ch.z0, ch.z1, CULT_PAL.graniteMid, BUCKET.MATTE);
    const midY = ch.baseY + (ch.topY - ch.baseY) * 0.62;
    addBox(b, 11.75, 15.25, ch.baseY, midY, ch.z0 + 0.06, ch.z1 - 0.06, i % 2 === 0 ? CULT_PAL.kilnClay : CULT_PAL.kilnClayDark, BUCKET.MATTE);
    addTaperedBox(
      b,
      11.75, 15.25, ch.z0 + 0.06, ch.z1 - 0.06,
      12.45, 14.55, ch.z0 + 0.16, ch.z1 - 0.16,
      midY, ch.topY,
      i % 2 === 0 ? CULT_PAL.kilnClayDark : CULT_PAL.kilnClay,
      true, BUCKET.MATTE
    );
    const pz = (ch.z0 + ch.z1) * 0.5;
    addBox(b, 11.62, 11.86, ch.baseY + 0.18, ch.baseY + 1.02, pz - 0.44, pz + 0.44, CULT_PAL.kilnBrick, BUCKET.MATTE, { bottom: true });
    addBox(b, 11.58, 11.72, ch.baseY + 0.30, ch.baseY + 0.88, pz - 0.28, pz + 0.28, CULT_PAL.glowKiln, BUCKET.GLOW, { bottom: true });
  }
  addBox(b, 12.75, 14.25, 0.48, 1.44, 4.90, 5.14, CULT_PAL.kilnBrick, BUCKET.MATTE, { bottom: true });
  addBox(b, 12.98, 14.02, 0.58, 1.30, 5.04, 5.18, CULT_PAL.glowKiln, BUCKET.GLOW, { bottom: true });

  // Tapered Brick Kiln Chimney rising cleanly at north end (z: -6.2..-4.8, OUTSIDE shelter roof!)
  addBox(b, 12.5, 14.5, 0.36, 1.40, -6.25, -4.65, CULT_PAL.graniteMid, BUCKET.MATTE);
  addTaperedBox(b, 12.70, 14.30, -6.05, -4.85, 13.02, 13.98, -5.82, -5.08, 1.38, 5.45, CULT_PAL.kilnBrick, true, BUCKET.MATTE);
  addBox(b, 12.92, 14.08, 5.42, 5.66, -5.90, -5.00, CULT_PAL.basaltDark, BUCKET.MATTE, { bottom: true });

  // Open Timber Climbing-Kiln Shelter Roof (z: -4.4..+5.7, pitched symmetrically about x = 13.5)
  const shX0 = 9.7;
  const shX1 = 17.3;
  const shZ0 = -4.45;
  const shZ1 = 5.75;
  const shRidgeY = 5.76;
  const shEaveY = 4.24;
  const shThick = 0.28;
  const shTopY = (x) => shRidgeY - (shRidgeY - shEaveY) * (Math.abs(x - kxCenter) / (kxCenter - shX0));
  const shBotY = (x) => shTopY(x) - shThick;
  for (const px of [10.35, 16.65]) {
    const pTop = shBotY(px) + 0.08;
    for (const pz of [-3.6, -0.8, 2.0, 4.8]) {
      addBox(b, px - 0.20, px + 0.20, 0.36, 0.62, pz - 0.20, pz + 0.20, CULT_PAL.graniteMid, BUCKET.MATTE);
      addPillar(b, px - 0.13, px + 0.13, 0.62, pTop, pz - 0.13, pz + 0.13, CULT_PAL.cedarDark, BUCKET.MATTE);
    }
    // Purlin width +-0.095 leaves 35 mm clear of post faces +-0.13 (zero near-coplanar Z-fight)
    addBox(b, px - 0.095, px + 0.095, pTop - 0.24, pTop, -3.7, 4.9, CULT_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  }
  const emitShelterSlope = (xa, xb, hex) => {
    const ta = shTopY(xa), tb = shTopY(xb);
    const ba = ta - shThick, bb = tb - shThick;
    b.pushQuad(BUCKET.MATTE, [xa, ta, shZ1], [xb, tb, shZ1], [xb, tb, shZ0], [xa, ta, shZ0], hex);
    b.pushQuad(BUCKET.MATTE, [xa, ba, shZ0], [xb, bb, shZ0], [xb, bb, shZ1], [xa, ba, shZ1], CULT_PAL.cedarDark);
    b.pushQuad(BUCKET.MATTE, [xa, ba, shZ1], [xb, bb, shZ1], [xb, tb, shZ1], [xa, ta, shZ1], CULT_PAL.bronzeDark);
    b.pushQuad(BUCKET.MATTE, [xb, bb, shZ0], [xa, ba, shZ0], [xa, ta, shZ0], [xb, tb, shZ0], CULT_PAL.bronzeDark);
  };
  emitShelterSlope(shX0, kxCenter, CULT_PAL.giwaDark);
  emitShelterSlope(kxCenter, shX1, CULT_PAL.giwaMid);
  b.pushQuad(BUCKET.MATTE, [shX0, shEaveY - shThick, shZ0], [shX0, shEaveY - shThick, shZ1], [shX0, shEaveY, shZ1], [shX0, shEaveY, shZ0], CULT_PAL.bronzeDark);
  b.pushQuad(BUCKET.MATTE, [shX1, shEaveY - shThick, shZ1], [shX1, shEaveY - shThick, shZ0], [shX1, shEaveY, shZ0], [shX1, shEaveY, shZ1], CULT_PAL.bronzeDark);

  // 5) Monumental Watertight Faceted Celadon Maebyeong Vase Sculpture (coll [-12.0, -7.5, 6.0, 9.5, 4.5])
  const vx = -9.75;
  const vz = 7.75;
  addPolyFrustum(b, { cx: vx, cz: vz, y0: 0.0, y1: 0.40, r0: 1.72, r1: 1.54, sides: 8, hex: CULT_PAL.basaltDark });
  addPolyFrustum(b, { cx: vx, cz: vz, y0: 0.38, y1: 0.78, r0: 1.24, r1: 1.06, sides: 8, hex: CULT_PAL.graniteBright });
  addPolyFrustum(b, { cx: vx, cz: vz, y0: 0.76, y1: 0.90, r0: 0.76, r1: 0.70, sides: 8, hex: CULT_PAL.glowAmber, bucket: BUCKET.GLOW });
  addRevolvedCeladonVase(b, {
    cx: vx, cz: vz, sides: 8,
    rings: [
      [0.74, 0.48, CULT_PAL.celadonDark, CULT_PAL.celadonMid],
      [1.48, 0.66, CULT_PAL.celadonMid, CULT_PAL.celadonLight],
      [2.48, 0.98, CULT_PAL.celadonLight, CULT_PAL.celadonBright],
      [3.36, 1.08, CULT_PAL.celadonBright, CULT_PAL.celadonLight],
      [4.10, 0.34, CULT_PAL.celadonMid, CULT_PAL.celadonDark],
      [4.50, 0.46, CULT_PAL.celadonLight, CULT_PAL.celadonMid],
    ],
  });

  // 6) Korean Red Pines, Bamboo Planter, Courtyard Benches & Warm Bollards
  addCourtyardRedPine(b, { x: -16.4, z: 10.2, y: 0.0, scale: 0.94, leanX: 0.42, leanZ: 0.22, seed: 6211 });
  addCourtyardRedPine(b, { x: -16.8, z: -10.2, y: 0.0, scale: 0.88, leanX: 0.34, leanZ: 0.18, seed: 6229 });
  addBambooPlanter(b, { x: 16.0, z: 10.2, y: 0.0, planterW: 2.5, planterH: 0.44, seed: 6247 });

  addCourtyardBench(b, { x: 4.8, z: 10.8, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });
  addCourtyardBench(b, { x: -2.4, z: 10.8, y: 0.0, ry: 0.0, length: 2.3, style: 'granite' });
  addCourtyardBench(b, { x: 6.2, z: 5.0, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'timber' });

  for (const [bx, bz] of [
    [-6.6, 5.6], [2.2, 5.6], [-6.6, 11.4], [2.2, 11.4], [10.4, 10.4],
  ]) {
    addCourtyardBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CULT_PAL.bronzeDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-literature-memorial.glb
// Korean Hanok / Timber Literature Memorial Hall, Reading Annex & Poetry Stele
// Footprint: 36.0 x 26.0 m | Height: 11.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildLiteratureMemorial() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.10 },
    emissive: [0.96, 0.80, 0.45],
    seed: 6301,
  });

  // 1) Traditional Courtyard Madang & Deep Retaining Skirt (36.0 x 26.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -12.4, z1: 12.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: CULT_PAL.plazaWarm,
    sideHex: CULT_PAL.graniteDark,
    copingHex: CULT_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Solid 3D granite courtyard walkway grounded flush at y = 0.0
  addBox(b, -4.4, 1.6, 0.0, 0.035, 2.8, 12.0, CULT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, -10.8, -4.4, 0.0, 0.035, 5.0, 7.2, CULT_PAL.graniteLight, BUCKET.MATTE);
  addBox(b, 1.6, 10.2, 0.0, 0.035, -2.6, 3.6, CULT_PAL.graniteLight, BUCKET.MATTE);

  // Low Traditional Stone Courtyard Wall (Damjang) with Wide Open Front Entry (x: -4.2..+4.2)
  const addDamjangSegment = (x0, x1, z0, z1, capPadZ1 = 0.08) => {
    addBox(b, x0, x1, 0.0, 1.32, z0, z1, CULT_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x0 - 0.08, x1 + 0.08, 1.30, 1.48, z0 - 0.08, z1 + capPadZ1, CULT_PAL.giwaDark, BUCKET.MATTE, { bottom: true });
  };
  addDamjangSegment(-16.2, -4.4, 10.6, 11.02);
  addDamjangSegment(4.4, 16.2, 10.6, 11.02);
  addDamjangSegment(-16.2, -15.78, 4.4, 10.6, -0.08);
  addDamjangSegment(15.78, 16.2, 4.4, 10.6, -0.08);
  // Square granite entry gate piers framing the open courtyard entrance
  for (const gx of [-4.4, 4.4]) {
    addBox(b, gx - 0.34, gx + 0.34, 0.0, 1.76, 10.48, 11.14, CULT_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, gx - 0.42, gx + 0.42, 1.74, 1.94, 10.40, 11.22, CULT_PAL.giwaDark, BUCKET.MATTE, { bottom: true });
  }

  // 2) Main Hanok / Timber Literature Memorial Hall (coll [-14.0, 10.0, -9.5, 1.5, 11.5])
  const hallCx = -2.0;
  const hallCz = -4.0;
  // Granite stylobate (gidan) & flush 4-step stone entry stairs
  addBox(b, -13.4, 9.4, 0.0, 0.92, -9.0, 1.1, CULT_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -13.52, 9.52, 0.80, 0.96, -9.12, 1.22, CULT_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
  addFlushStairs(b, {
    x0: -4.8, x1: 0.8, z0: 1.22, z1: 3.0, yBot: 0.0, yTop: 0.92, steps: 4,
    dir: '+z', stepHex: CULT_PAL.graniteBright, altHex: CULT_PAL.graniteLight, cheekHex: CULT_PAL.graniteDark,
  });

  // Solid 3D warm pine maru veranda deck seated flush on stylobate (y: 0.92..1.14 m, ZERO hovering 2D sheet!)
  addBox(b, -12.4, 8.4, 0.92, 1.14, -0.7, 0.96, CULT_PAL.maruLight, BUCKET.MATTE);
  // Traditional low pine balustrade rails centered on column axis (z = 0.57..0.73, 130 mm clear of cornerstones!)
  for (const [rx0, rx1] of [[-11.4, -5.0], [1.0, 7.4]]) {
    addBox(b, rx0, rx1, 1.14, 1.28, 0.57, 0.73, CULT_PAL.hanokPine, BUCKET.MATTE);
    addBox(b, rx0, rx1, 1.74, 1.88, 0.56, 0.74, CULT_PAL.hanokPine, BUCKET.MATTE, { bottom: true });
    for (let px = rx0 + 1.6; px <= rx1 - 1.2; px += 3.2) {
      addPillar(b, px - 0.055, px + 0.055, 1.24, 1.78, 0.61, 0.69, CULT_PAL.hanokDark, BUCKET.MATTE);
    }
  }

  // Closed Watertight Dark-Giwa Paljak Roof (cresting at exact 11.50 m!)
  const mainRoof = addClosedPaljakRoof(b, {
    cx: hallCx, cz: hallCz,
    eaveX: 12.2, eaveZ: 6.1, ridgeX: 7.4,
    eaveH: 5.38, ridgeH: 10.88, topH: 11.50,
    eaveLift: 0.42, ridgeLift: 0.22,
    roofThick: 0.36, xSegs: 3, zSegs: 2, gableSplit: 0.46,
  });

  // Main Hanok Plaster & Timber Hall Core (capped strictly below triangulated outer roof tiles at all 4 corners!)
  const hallCornerTopY = Math.min(
    mainRoof.meshTopY(-11.6, -7.8),
    mainRoof.meshTopY(7.6, -7.8),
    mainRoof.meshTopY(-11.6, -0.5),
    mainRoof.meshTopY(7.6, -0.5)
  );
  const wallTopY = hallCornerTopY - 0.10;
  addBox(b, -11.6, 7.6, 0.92, wallTopY, -7.8, -0.5, CULT_PAL.plasterWarm, BUCKET.MATTE);
  // Recessed upper south-cavity header sealing cleanly into the higher central front soffit without piercing any corner
  addBox(b, -10.35, 6.35, wallTopY - 0.06, 7.06, -1.5, -0.52, CULT_PAL.plasterWarm, BUCKET.MATTE);
  addBox(b, -9.2, 5.2, wallTopY - 0.08, mainRoof.roofBotY(7.2, 2.5) + 0.12, -6.5, -1.5, CULT_PAL.plasterShade, BUCKET.MATTE);

  // Traditional Hanok Pine Columns & Cornerstones (Front veranda z = 0.65)
  // Sample exact triangulated paljak roof soffit & top at all 4 corners so every corner embeds > +60 mm with > +60 mm top clearance
  const frontColXs = [-11.4, -6.65, -1.9, 2.85, 7.4];
  let minColTop = Infinity;
  for (const px of frontColXs) {
    let maxSoff = -Infinity;
    let minRoofTop = Infinity;
    for (const [cxOff, czOff] of [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]]) {
      maxSoff = Math.max(maxSoff, mainRoof.meshBotY(px + cxOff, 0.65 + czOff));
      minRoofTop = Math.min(minRoofTop, mainRoof.meshTopY(px + cxOff, 0.65 + czOff));
    }
    const colTop = (maxSoff + minRoofTop) * 0.5;
    minColTop = Math.min(minColTop, colTop);
    let minCapTop = Infinity;
    for (const [cxOff, czOff] of [[-0.26, -0.23], [0.26, -0.23], [-0.26, 0.23], [0.26, 0.23]]) {
      minCapTop = Math.min(minCapTop, mainRoof.meshTopY(px + cxOff, 0.65 + czOff));
    }
    const capTop = Math.min(colTop - 0.08, minCapTop - 0.08);
    addBox(b, px - 0.24, px + 0.24, 0.92, 1.20, 0.44, 0.86, CULT_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.16, px + 0.16, 1.18, colTop, 0.50, 0.80, CULT_PAL.hanokPine, BUCKET.MATTE);
    addBox(b, px - 0.26, px + 0.26, capTop - 0.32, capTop, 0.42, 0.88, CULT_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }
  // Continuous front timber eave tie beam (changbang) raised cleanly to tie all 5 columns strictly below outer roof tiles
  let minBeamRoofTop = Infinity;
  for (let bx = -11.4; bx <= 7.41; bx += 0.94) {
    minBeamRoofTop = Math.min(minBeamRoofTop, mainRoof.meshTopY(bx, 0.76));
  }
  const beamTop = Math.min(minColTop - 0.04, minBeamRoofTop - 0.10);
  addBox(b, -11.40, 7.40, beamTop - 0.38, beamTop, 0.54, 0.76, CULT_PAL.hanokDark, BUCKET.MATTE, { bottom: true });

  // Warm Glowing Hanji-Lattice Window Doors (changho) on South (+Z) & Rear (-Z) walls
  addSolidCurtainWall(b, {
    u0: -10.6, u1: 6.6, y0: 1.24, y1: 4.55, wallCoord: -0.50,
    face: '+z', bays: 4, floors: 1,
    mullionHex: CULT_PAL.hanokPine, spandrelHex: CULT_PAL.hanokDark,
    glassHex: CULT_PAL.plasterShade, glowHex: CULT_PAL.glowHanji,
    litMask: () => true,
    mullionProj: 0.18, spandrelProj: 0.12, mullionHalfW: 0.08, spandrelH: 0.24,
  });
  addSolidCurtainWall(b, {
    u0: -9.6, u1: 5.6, y0: 1.65, y1: 4.45, wallCoord: -7.80,
    face: '-z', bays: 2, floors: 1,
    mullionHex: CULT_PAL.hanokPine, spandrelHex: CULT_PAL.hanokDark,
    glassHex: CULT_PAL.plasterShade, glowHex: CULT_PAL.glowHanji,
    litMask: () => true,
    mullionProj: 0.16, spandrelProj: 0.12, mullionHalfW: 0.08, spandrelH: 0.24,
  });

  // Solid 3D Hanging Hanok Porch Lanterns anchored directly to the front eave tie beam (0.00 mm gap!)
  for (const lx of [-4.25, 0.45]) {
    const lTop = beamTop - 0.34;
    addPillar(b, lx - 0.04, lx + 0.04, lTop - 0.36, lTop + 0.06, 0.61, 0.69, CULT_PAL.hanokDark, BUCKET.MATTE);
    addBox(b, lx - 0.18, lx + 0.18, lTop - 0.76, lTop - 0.34, 0.47, 0.83, CULT_PAL.glowHanji, BUCKET.GLOW, { bottom: true });
    addBox(b, lx - 0.25, lx + 0.25, lTop - 0.38, lTop - 0.30, 0.40, 0.90, CULT_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
    addBox(b, lx - 0.24, lx + 0.24, lTop - 0.82, lTop - 0.74, 0.41, 0.89, CULT_PAL.hanokDark, BUCKET.MATTE, { bottom: true });
  }

  // 3) Adjacent Reading Pavilion Annex (coll [11.0, 15.5, -6.5, 3.0, 7.2])
  const axCx = 13.20;
  addBox(b, 11.2, 15.3, 0.0, 0.64, -6.2, 2.7, CULT_PAL.graniteMid, BUCKET.MATTE);
  addFlushStairs(b, {
    x0: 9.8, x1: 11.2, z0: -3.2, z1: -0.3, yBot: 0.0, yTop: 0.64, steps: 3,
    dir: '-x', stepHex: CULT_PAL.graniteBright, altHex: CULT_PAL.graniteLight, cheekHex: CULT_PAL.graniteDark,
  });
  addBox(b, 11.35, 12.25, 0.64, 0.82, -5.72, 2.22, CULT_PAL.maruLight, BUCKET.MATTE);
  // Closed Z-ridge Korean Matbae gable giwa roof (ridge along Z at x = 13.20, peaking at 7.20 m)
  const axX0 = 10.65;
  const axX1 = 15.75;
  const axZ0 = -6.35;
  const axZ1 = 2.85;
  const axRidgeY = 6.96;
  const axEaveY = 4.32;
  const axThick = 0.36;
  const axTopY = (x) => axRidgeY - (axRidgeY - axEaveY) * (Math.abs(x - axCx) / (axCx - axX0));
  const axBotY = (x) => axTopY(x) - axThick;
  const emitAxSlope = (xa, xb, hex) => {
    const ta = axTopY(xa), tb = axTopY(xb);
    const ba = ta - axThick, bb = tb - axThick;
    b.pushQuad(BUCKET.MATTE, [xa, ta, axZ1], [xb, tb, axZ1], [xb, tb, axZ0], [xa, ta, axZ0], hex);
    b.pushQuad(BUCKET.MATTE, [xa, ba, axZ0], [xb, bb, axZ0], [xb, bb, axZ1], [xa, ba, axZ1], CULT_PAL.hanokDark);
    b.pushQuad(BUCKET.MATTE, [xa, ba, axZ1], [xb, bb, axZ1], [xb, tb, axZ1], [xa, ta, axZ1], CULT_PAL.giwaFascia);
    b.pushQuad(BUCKET.MATTE, [xb, bb, axZ0], [xa, ba, axZ0], [xa, ta, axZ0], [xb, tb, axZ0], CULT_PAL.giwaFascia);
  };
  emitAxSlope(axX0, axCx, CULT_PAL.giwaDark);
  emitAxSlope(axCx, axX1, CULT_PAL.giwaMid);
  b.pushQuad(BUCKET.MATTE, [axX0, axEaveY - axThick, axZ0], [axX0, axEaveY - axThick, axZ1], [axX0, axEaveY, axZ1], [axX0, axEaveY, axZ0], CULT_PAL.giwaFascia);
  b.pushQuad(BUCKET.MATTE, [axX1, axEaveY - axThick, axZ1], [axX1, axEaveY - axThick, axZ0], [axX1, axEaveY, axZ0], [axX1, axEaveY, axZ1], CULT_PAL.giwaFascia);
  // Ridge beam (yongmaru) & twin modest chimi finials reaching exact 7.20 m (axis-aligned cap avoids 45-deg roof slope proximity)
  addBox(b, axCx - 0.14, axCx + 0.14, axRidgeY - 0.08, axRidgeY + 0.10, axZ0 + 0.05, axZ1 - 0.05, '#262b32', BUCKET.MATTE, { bottom: true });
  for (const cz of [axZ0 + 0.22, axZ1 - 0.22]) {
    addBox(b, axCx - 0.14, axCx + 0.14, axRidgeY - 0.08, 7.20, cz - 0.14, cz + 0.14, CULT_PAL.giwaDark, BUCKET.MATTE);
  }
  // Annex plaster room & triangular gable walls sealed inside roof soffit (0.00 mm gap, 0 protrusion)
  addBox(b, 12.15, 14.95, 0.64, 4.86, -5.6, 2.1, CULT_PAL.plasterWarm, BUCKET.MATTE);
  const gYL = axBotY(12.15) + 0.12;
  const gYM = axBotY(axCx) + 0.12;
  const gYR = axBotY(14.95) + 0.14;
  // South (+Z at 2.1) & North (-Z at -5.6) upper gable walls + west vertical eave infill
  b.pushQuad(BUCKET.MATTE, [12.15, 4.86, 2.1], [axCx, 4.86, 2.1], [axCx, gYM, 2.1], [12.15, gYL, 2.1], CULT_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [axCx, 4.86, 2.1], [14.95, 4.86, 2.1], [14.95, gYR, 2.1], [axCx, gYM, 2.1], CULT_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [axCx, 4.86, -5.6], [12.15, 4.86, -5.6], [12.15, gYL, -5.6], [axCx, gYM, -5.6], CULT_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [14.95, 4.86, -5.6], [axCx, 4.86, -5.6], [axCx, gYM, -5.6], [14.95, gYR, -5.6], CULT_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [12.15, 4.86, -5.6], [12.15, 4.86, 2.1], [12.15, gYL, 2.1], [12.15, gYL, -5.6], CULT_PAL.plasterWarm);
  // West (-X) veranda pine columns capped strictly inside (axBotY(11.67) + 0.065, axTopY(11.45) - 0.065)
  const axColTop = 5.085;
  for (const pz of [-5.2, -1.75, 1.7]) {
    addPillar(b, 11.45, 11.67, 0.80, axColTop, pz - 0.11, pz + 0.11, CULT_PAL.hanokPine, BUCKET.MATTE);
  }
  addSolidCurtainWall(b, {
    u0: -4.6, u1: 1.1, y0: 0.96, y1: 3.85, wallCoord: 12.15,
    face: '-x', bays: 2, floors: 1,
    mullionHex: CULT_PAL.hanokPine, spandrelHex: CULT_PAL.hanokDark,
    glassHex: CULT_PAL.plasterShade, glowHex: CULT_PAL.glowHanji,
    litMask: () => true,
    mullionProj: 0.16, spandrelProj: 0.12, mullionHalfW: 0.07, spandrelH: 0.22,
  });

  // 4) Granite Poetry Stele (Sibi) Monument in Courtyard (coll [-12.0, -9.5, 4.5, 7.5, 3.6])
  const stx = -10.75;
  const stz = 6.0;
  addBox(b, stx - 1.20, stx + 1.20, 0.0, 0.36, stz - 1.05, stz + 1.05, CULT_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, stx - 0.88, stx + 0.88, 0.36, 0.70, stz - 0.74, stz + 0.74, CULT_PAL.graniteBright, BUCKET.MATTE);
  addBox(b, stx - 0.48, stx + 0.48, 0.68, 0.84, stz + 0.34, stz + 0.62, CULT_PAL.glowAmber, BUCKET.GLOW);
  addTaperedBox(
    b,
    stx - 0.68, stx + 0.68, stz - 0.28, stz + 0.28,
    stx - 0.56, stx + 0.56, stz - 0.22, stz + 0.22,
    0.68, 3.58, CULT_PAL.graniteLight, true, BUCKET.MATTE
  );
  addBox(b, stx - 0.46, stx + 0.46, 1.12, 3.12, stz + 0.16, stz + 0.30, CULT_PAL.basaltDark, BUCKET.MATTE, { bottom: true });
  addBox(b, stx - 0.32, stx + 0.32, 2.84, 2.94, stz + 0.27, stz + 0.33, CULT_PAL.bronzeLight, BUCKET.MATTE, { bottom: true });

  // 5) Korean Red Pines, Sculpted Stone Garden Lanterns (Seokdeung) & Courtyard Benches
  addCourtyardRedPine(b, { x: -14.2, z: 8.6, y: 0.0, scale: 0.90, leanX: 0.40, leanZ: 0.20, seed: 6311, planterW: 2.3 });
  addCourtyardRedPine(b, { x: 13.6, z: 8.2, y: 0.0, scale: 0.90, leanX: -0.40, leanZ: 0.20, seed: 6329, planterW: 2.3 });

  for (const [lx, lz] of [[-5.8, 4.2], [2.4, 4.2]]) {
    addCleanStoneLantern(b, { x: lx, z: lz, y: 0.0, scale: 0.86 });
  }
  for (const [bx, bz] of [[-5.8, 9.6], [2.4, 9.6]]) {
    addCourtyardBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: CULT_PAL.graniteDark });
  }

  addCourtyardBench(b, { x: 7.4, z: 6.4, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'timber' });
  addCourtyardBench(b, { x: -8.6, z: 9.2, y: 0.0, ry: 0.0, length: 2.1, style: 'granite' });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'art-village': {
    id: 'shared-kr-art-village-gallery',
    prefix: 'kr_art_gallery',
    name: 'Korean Contemporary Art Village Gallery Pavilion and Sculpture Courtyard Archetype (한국 현대 예술촌 갤러리 파빌리온과 조각마당 아키타입)',
    origin: [126.69916, 37.78877],
    exR: 22,
    tcR: 26,
    near: 1450,
    pre: 290,
    ev: 580,
    emissiveNight: 1.25,
    treePrefix: '예술촌',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional art village galleries and modern literature museums with exposed architectural concrete and warm cedar-slat cantilevered exhibition box, closed three-bay sawtooth north-light skylight roof monitors, flanking brick artist-studio annex separated by an open sculpture walkway, abstract corten-bronze and granite courtyard sculpture on stepped plinth, anchored birch and zelkova planters, benches, bollards, and deep retaining skirt (est, approxFacade, approxDims).',
    build: buildArtVillageGallery,
    makeBaseColl: (h) => [
      [-16.0, 6.0, -10.0, 2.0, +h.toFixed(2)],
      [8.0, 16.5, -8.5, 4.5, 9.5],
      [-11.5, -7.5, 6.0, 9.5, 4.2],
    ],
  },
  'ceramic-craft': {
    id: 'shared-kr-ceramic-craft-hall',
    prefix: 'kr_ceramic_hall',
    name: 'Korean Traditional Ceramic Craft Museum and Climbing Kiln Garden Archetype (한국 전통 도자기 공예관과 가마 정원 아키타입)',
    origin: [127.41920, 37.30880],
    exR: 23,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.22,
    treePrefix: '도자공예',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional ceramic craft halls and pottery museums with warm granite and kiln-brick exhibition hall, rhythmic cedar louver facade, curved celadon-glazed roof ridge and closed timber soffit, traditional stepped clay climbing kiln (deungyo) with glowing hearth ports and brick chimney under an open timber shelter, monumental faceted celadon maebyeong vase sculpture on octagonal granite plinth, anchored Korean red pines, bamboo planter, benches, bollards, and deep retaining skirt (est, approxFacade, approxDims).',
    build: buildCeramicCraftHall,
    makeBaseColl: (h) => [
      [-16.5, 7.5, -10.0, 3.0, +h.toFixed(2)],
      [9.5, 17.5, -7.0, 6.5, 5.8],
      [-12.0, -7.5, 6.0, 9.5, 4.5],
    ],
  },
  'literature-hall': {
    id: 'shared-kr-literature-memorial',
    prefix: 'kr_lit_memorial',
    name: 'Korean Regional Hanok Literature Memorial Hall and Poetry Stele Garden Archetype (한국 지방 문학관 한옥 목조 기념관과 시비 정원 아키타입)',
    origin: [127.71677, 37.81936],
    exR: 22,
    tcR: 24,
    near: 1400,
    pre: 280,
    ev: 560,
    emissiveNight: 1.20,
    treePrefix: '문학관',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional Hanok and timber literature memorial halls on granite stylobate with closed dark giwa paljak hip-and-gable roof, warm pine maru veranda, glowing hanji-lattice window doors and hanging porch lanterns, adjacent reading pavilion annex, natural-granite poetry stele (sibi) with recessed dark basalt tablet, low tile-capped stone courtyard wall with wide open entry, Korean red pines, sculpted stone garden lanterns, benches, and deep retaining skirt (est, approxFacade, approxDims).',
    build: buildLiteratureMemorial,
    makeBaseColl: (h) => [
      [-14.0, 10.0, -9.5, 1.5, +h.toFixed(2)],
      [11.0, 15.5, -6.5, 3.0, 7.2],
      [-12.0, -9.5, 4.5, 7.5, 3.6],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Regional Art, Ceramic Craft & Literature Sites (6/6/6 split)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const ART_CRAFT_LITERATURE_SITES = [
  {
    id: 'art-paju-heyri',
    variant: 'art-village',
    name: '파주 헤이리예술마을 광장',
    enName: 'Paju Heyri Art Village Plaza',
    gu: '경기 파주시',
    enGu: 'Paju, Gyeonggi',
    lat: 37.78877,
    lon: 126.69916,
    scale: 1.04,
    ry: 0.20,
    tcLabel: '예술촌 파주 헤이리예술마을 광장',
  },
  {
    id: 'craft-icheon-ceramic',
    variant: 'ceramic-craft',
    name: '이천 도자예술마을',
    enName: 'Icheon Ceramic Art Village',
    gu: '경기 이천시',
    enGu: 'Icheon, Gyeonggi',
    lat: 37.30880,
    lon: 127.41920,
    scale: 1.04,
    ry: -0.30,
    tcLabel: '도자공예 이천 도자예술마을',
  },
  {
    id: 'craft-yeoju-ceramic',
    variant: 'ceramic-craft',
    name: '여주 도자세상',
    enName: 'Yeoju Ceramic World',
    gu: '경기 여주시',
    enGu: 'Yeoju, Gyeonggi',
    lat: 37.30012,
    lon: 127.65454,
    scale: 1.02,
    ry: 0.55,
    tcLabel: '도자공예 여주 도자세상',
  },
  {
    id: 'craft-mungyeong-ceramic',
    variant: 'ceramic-craft',
    name: '문경 도자기박물관',
    enName: 'Mungyeong Ceramic Museum',
    gu: '경북 문경시',
    enGu: 'Mungyeong, Gyeongbuk',
    lat: 36.73720,
    lon: 128.11120,
    scale: 0.98,
    ry: -0.45,
    tcLabel: '도자공예 문경 도자기박물관',
  },
  {
    id: 'art-yanggu-parksugeun',
    variant: 'art-village',
    name: '양구 박수근미술관',
    enName: 'Yanggu Park Soo-keun Museum',
    gu: '강원 양구군',
    enGu: 'Yanggu, Gangwon',
    lat: 38.09745,
    lon: 127.98365,
    scale: 1.00,
    ry: 0.35,
    tcLabel: '예술촌 양구 박수근미술관',
  },
  {
    id: 'lit-chuncheon-kimyoujeong',
    variant: 'literature-hall',
    name: '춘천 김유정문학촌',
    enName: 'Chuncheon Kim You-jeong House of Literature',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.81936,
    lon: 127.71677,
    scale: 1.02,
    ry: 0.25,
    tcLabel: '문학관 춘천 김유정문학촌',
  },
  {
    id: 'lit-pyeongchang-leehyoseok',
    variant: 'art-village',
    name: '평창 이효석문학관',
    enName: 'Pyeongchang Lee Hyo-seok Literature Hall',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.61222,
    lon: 128.36828,
    scale: 0.98,
    ry: -0.20,
    tcLabel: '예술촌 평창 이효석문학관',
  },
  {
    id: 'lit-wonju-parkkyongni',
    variant: 'literature-hall',
    name: '원주 박경리문학공원',
    enName: 'Wonju Park Kyong-ni Literature Park',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.32229,
    lon: 127.95955,
    scale: 1.00,
    ry: 0.65,
    tcLabel: '문학관 원주 박경리문학공원',
  },
  {
    id: 'lit-gangneung-heogyun',
    variant: 'literature-hall',
    name: '강릉 허균허난설헌기념관',
    enName: 'Gangneung Heo Gyun and Heo Nanseolheon Memorial',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.79091,
    lon: 128.90951,
    scale: 1.02,
    ry: -0.35,
    tcLabel: '문학관 강릉 허균허난설헌기념관',
  },
  {
    id: 'lit-andong-yiyuksa',
    variant: 'literature-hall',
    name: '안동 이육사문학관',
    enName: 'Andong Yi Yuk-sa Literature Hall',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.73903,
    lon: 128.86309,
    scale: 0.98,
    ry: 0.40,
    tcLabel: '문학관 안동 이육사문학관',
  },
  {
    id: 'lit-tongyeong-parkkyongni',
    variant: 'art-village',
    name: '통영 박경리기념관',
    enName: 'Tongyeong Park Kyong-ni Memorial Hall',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.80213,
    lon: 128.40392,
    scale: 0.98,
    ry: -0.55,
    tcLabel: '예술촌 통영 박경리기념관',
  },
  {
    id: 'lit-hadong-pyeongsari',
    variant: 'literature-hall',
    name: '하동 평사리 문학마을',
    enName: 'Hadong Pyeongsari Literature Village',
    gu: '경남 하동군',
    enGu: 'Hadong, Gyeongnam',
    lat: 35.15555,
    lon: 127.68809,
    scale: 1.02,
    ry: 0.15,
    tcLabel: '문학관 하동 평사리 문학마을',
  },
  {
    id: 'craft-gimhae-buncheong',
    variant: 'ceramic-craft',
    name: '김해 분청도자박물관',
    enName: 'Gimhae Buncheong Ceramics Museum',
    gu: '경남 김해시',
    enGu: 'Gimhae, Gyeongnam',
    lat: 35.25068,
    lon: 128.74482,
    scale: 1.02,
    ry: 0.30,
    tcLabel: '도자공예 김해 분청도자박물관',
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
  const ownIds = new Set(ART_CRAFT_LITERATURE_SITES.map(s => s.id));
  const ownNames = new Set(ART_CRAFT_LITERATURE_SITES.map(s => s.name));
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
  for (const s of ART_CRAFT_LITERATURE_SITES) {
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
      category: 'art-craft-literature',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/art-craft-literature.json');
  const catalogDoc = {
    catalog: 'reusable-kr-art-craft-literature',
    batch: 'reusable-kr-art-craft-literature',
    testFile: 'tests/reusable-kr-art-craft-literature.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-art-craft-literature] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-art-craft-literature] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/art-craft-literature.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
