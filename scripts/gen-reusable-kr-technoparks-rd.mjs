// Generator for 3 reusable Korean Technopark, Biomedical R&D, and National
// Industrial Business Plaza GLB archetypes plus a declarative 18-site
// nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-technopark-glass-rd.glb
//   - public/models/heroes/shared-kr-biomed-research-hq.glb
//   - public/models/heroes/shared-kr-industrial-biz-plaza.glb
//   - contributions/assets/shared-kr-{technopark-glass-rd,biomed-research-hq,industrial-biz-plaza}.json
//   - scripts/regional-landmarks/reusable/technoparks-rd.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_technoparks_rd');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Korean Technopark, Biomedical & Industrial Palette (Strict 2 Draws)
// ============================================================================

const TECH_PAL = Object.freeze({
  // Granite & plaza masonry
  graniteBright: '#dfe3e6',
  graniteLight: '#ccd1d6',
  graniteMid: '#a5acb3',
  graniteDark: '#737a82',
  graniteDeep: '#525860',
  plazaLight: '#d3d7da',
  plazaWarm: '#cfc9be',
  plazaAxis: '#919aa3',
  // Brushed aluminum, ceramic white & architectural steel
  ceramicWhite: '#eef2f4',
  ceramicSoft: '#dce3e7',
  ceramicMid: '#bcc6cd',
  alumBright: '#e3eaf0',
  alumLight: '#c8d3dd',
  alumMid: '#9fabba',
  steelDark: '#26323e',
  steelMid: '#485766',
  steelBlue: '#355778',
  titaniumBlue: '#4b7399',
  // Biomedical teal accents
  tealDark: '#1f4e5a',
  tealMid: '#2d6d7c',
  tealBright: '#4a90a0',
  // Industrial granite, slate & architectural bronze
  warmGraniteBright: '#dcd5c9',
  warmGraniteLight: '#c7bfb1',
  warmGraniteMid: '#a29a8d',
  warmGraniteDark: '#787166',
  slateDark: '#363d46',
  slateMid: '#555f6b',
  bronzeDark: '#47392e',
  bronzeMid: '#6f5842',
  bronzeLight: '#9c7c57',
  bronzeGold: '#bd944d',
  // Glazing encoded in BUCKET.MATTE so drawCalls stays strictly 2
  glassBright: '#6193b5',
  glassSky: '#46789c',
  glassTeal: '#3a7a88',
  glassTealDeep: '#265460',
  glassMid: '#2f5570',
  glassDeep: '#1f3a4d',
  // Landscaping, timber & flags
  cedarLight: '#bc8850',
  cedarMid: '#946233',
  lawnMid: '#4b7038',
  soilDark: '#4a4339',
  flagBlue: '#27578c',
  flagWhite: '#eeece6',
  flagTeal: '#2d7a78',
  // Architectural night glow (BUCKET.GLOW)
  glowCool: '#d9f0ff',
  glowCyan: '#c2f0f5',
  glowWarm: '#fce29c',
  glowLobby: '#f7e4ad',
  glowSoft: '#edf6ff',
  glowAmber: '#f4c66c',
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
 * Grounded plaza bench (cedar/steel or solid granite).
 * Backrest planks embed 2 cm into vertical steel backrest posts (zero air gap).
 */
function addTechBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.3, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, TECH_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, TECH_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, TECH_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.045, lx + 0.045, y + 0.44, y + 0.82, -0.30, -0.22, TECH_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.23, 0.23, TECH_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  // Backrest plank embeds cleanly into steel posts (-0.24 overlaps post front -0.22)
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.79, -0.24, -0.15, TECH_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded modern plaza lamp bollard with enclosed glowing lantern section.
 */
function addTechBollard(b, {
  x = 0, z = 0, y = 0, height = 1.04,
  bodyHex = TECH_PAL.steelDark,
  glowHex = TECH_PAL.glowCool,
} = {}) {
  const h = height;
  addBox(b, x - 0.15, x + 0.15, y, y + 0.10, z - 0.15, z + 0.15, TECH_PAL.graniteDeep, BUCKET.MATTE);
  addBox(b, x - 0.10, x + 0.10, y + 0.10, y + h - 0.26, z - 0.10, z + 0.10, bodyHex, BUCKET.MATTE);
  addPillar(b, x - 0.095, x + 0.095, y + h - 0.26, y + h - 0.06, z - 0.095, z + 0.095, glowHex, BUCKET.GLOW);
  addBox(b, x - 0.13, x + 0.13, y + h - 0.06, y + h, z - 0.13, z + 0.13, TECH_PAL.steelDark, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded granite entry staircase starting flush at yBot = 0.0 (zero 2 cm slits).
 */
function addPlazaStairs(b, {
  x0, x1, zTop, zBot, yBot = 0.0, yTop = 0.52, steps = 3,
  stepHex = TECH_PAL.graniteBright,
  altHex = TECH_PAL.graniteLight,
  cheekHex = TECH_PAL.graniteMid,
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
    const cx0 = sx < 0 ? x0 - 0.54 : x1;
    const cx1 = sx < 0 ? x0 : x1 + 0.54;
    addBox(b, cx0, cx1, yBot, yTop + 0.20, zTop, zBot + 0.12, cheekHex, BUCKET.MATTE);
  }
}

/**
 * Ceremonial 3-flagpole granite plinth with grounded poles and solid anchored banners.
 */
function addFlagpolePlinth(b, {
  cx = 0, cz = 0, y = 0,
  spacing = 1.85,
  heights = [9.4, 10.8, 9.4],
  flagColors = [TECH_PAL.flagBlue, TECH_PAL.flagWhite, TECH_PAL.flagTeal],
} = {}) {
  const halfSpan = spacing + 0.92;
  addBox(b, cx - halfSpan, cx + halfSpan, y, y + 0.26, cz - 0.86, cz + 0.86, TECH_PAL.warmGraniteMid, BUCKET.MATTE);
  addBox(b, cx - halfSpan + 0.24, cx + halfSpan - 0.24, y + 0.26, y + 0.50, cz - 0.60, cz + 0.60, TECH_PAL.warmGraniteBright, BUCKET.MATTE);
  const base = y + 0.50;
  for (let i = 0; i < 3; i++) {
    const px = cx + (i - 1) * spacing;
    const h = heights[i];
    addPolyFrustum(b, { cx: px, cz, y0: base - 0.02, y1: base + h, r0: 0.092, r1: 0.052, sides: 6, hex: TECH_PAL.alumBright });
    addBox(b, px - 0.085, px + 0.085, base + h, base + h + 0.16, cz - 0.085, cz + 0.085, TECH_PAL.bronzeGold, BUCKET.MATTE, { bottom: true });
    const fyTop = base + h - 0.24;
    const fyBot = fyTop - 0.94;
    addBox(b, px - 0.01, px + 1.44, fyBot, fyTop, cz - 0.025, cz + 0.025, flagColors[i], BUCKET.MATTE, { bottom: true });
  }
}

/**
 * Grounded ornamental zelkova tree in a granite planter.
 * Continuous tapered trunk penetrates deeply into the upper crown blob,
 * and lateral limbs pierce cleanly out from inside the trunk into each lateral blob.
 */
function addPlazaZelkova(b, {
  x = 0, z = 0, y = 0, scale = 0.92, seed = 1,
  planterW = 2.5, planterH = 0.44,
  planterSideHex = TECH_PAL.graniteMid,
  planterCapHex = TECH_PAL.graniteBright,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, planterSideHex, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.05, z - hw - 0.06, z + hw + 0.06, planterCapHex, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.18, x + hw - 0.18, y + planterH - 0.02, y + planterH + 0.085, z - hw + 0.18, z + hw - 0.18, TECH_PAL.soilDark, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  addPolyFrustum(b, { cx: x, cz: z, y0: by - 0.12, y1: by + 4.40 * s, r0: 0.24 * s, r1: 0.12 * s, sides: 5, hex: '#5b4c3e' });

  addBlob(b, {
    x,
    y: by + 4.50 * s,
    z,
    rx: 2.00 * s,
    ry: 1.15 * s,
    rz: 1.94 * s,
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
  const pMid = [x, by + 2.12 * s, z];
  const limbs = [
    { dx: 1.15, dy: 1.36, dz: 0.52, rx: 1.44, ry: 0.88, rz: 1.38 },
    { dx: -1.12, dy: 1.42, dz: -0.46, rx: 1.40, ry: 0.86, rz: 1.35 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.10 * s, '#6c5a49', BUCKET.MATTE);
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
 * Grounded sculpted Korean red pine (sonamu) in a granite planter.
 */
function addPlazaRedPine(b, {
  x = 0, z = 0, y = 0, scale = 0.90,
  leanX = 0.40, leanZ = 0.20, seed = 1,
  planterW = 2.5, planterH = 0.44,
  planterSideHex = TECH_PAL.warmGraniteMid,
  planterCapHex = TECH_PAL.warmGraniteBright,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const hw = planterW * 0.5;
  addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, planterSideHex, BUCKET.MATTE);
  addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.05, z - hw - 0.06, z + hw + 0.06, planterCapHex, BUCKET.MATTE, { bottom: true });
  addBox(b, x - hw + 0.18, x + hw - 0.18, y + planterH - 0.02, y + planterH + 0.085, z - hw + 0.18, z + hw - 0.18, TECH_PAL.lawnMid, BUCKET.MATTE);
  const by = y + planterH + 0.04;

  const p0 = [x, by - 0.12, z];
  const pCrown = [x + leanX * 1.02 * s, by + 4.30 * s, z + leanZ * 0.96 * s];
  addStrut(b, p0, pCrown, 0.175 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pLower = [x + leanX * 0.40 * s, by + 1.78 * s, z + leanZ * 0.38 * s];
  addStrut(b, p0, pLower, 0.225 * s, PALETTE.pineBarkBase, BUCKET.MATTE);

  addBlob(b, {
    x: pCrown[0],
    y: pCrown[1] + 0.10 * s,
    z: pCrown[2],
    rx: 1.88 * s,
    ry: 0.72 * s,
    rz: 1.74 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.09,
    sub: 0,
    flattenBottom: 0.76,
    seed: seed + 13,
  });

  const a0 = rng() * 0.8;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pB1 = [x + leanX * 0.46 * s, by + 2.02 * s, z + leanZ * 0.44 * s];
  const pB2 = [x + leanX * 0.76 * s, by + 3.20 * s, z + leanZ * 0.72 * s];
  const branches = [
    { from: pB1, dx: 1.28, dy: 1.22, dz: 0.54, rx: 1.44, ry: 0.58, rz: 1.32 },
    { from: pB2, dx: -1.16, dy: 0.46, dz: -0.50, rx: 1.34, ry: 0.55, rz: 1.26 },
  ];
  for (let i = 0; i < branches.length; i++) {
    const br = branches[i];
    const rx = (br.dx * ca - br.dz * sa) * s;
    const rz = (br.dx * sa + br.dz * ca) * s;
    const tip = [br.from[0] + rx, br.from[1] + br.dy * s, br.from[2] + rz];
    addStrut(b, br.from, tip, 0.092 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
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
      jit: 0.09,
      sub: 0,
      flattenBottom: 0.76,
      seed: seed + 39 + i * 29,
    });
  }
}

/**
 * Anchored 3D architectural curtainwall assembly on a solid wall face.
 * Vertical mullions and horizontal spandrel beams are solid 3D boxes penetrating
 * 5.5 cm / 2.0 cm into the parent wall; glass (+32 mm) and interior glow (+64 mm)
 * quads span across and physically intersect the flanking 3D mullions so every
 * pane has 0.00 mm 3D gap and >= 32 mm separation between same-facing planes.
 */
function addAnchoredCurtainWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 6,
  floors = 3,
  mullionHex = TECH_PAL.steelDark,
  spandrelHex = TECH_PAL.alumMid,
  glassHex = TECH_PAL.glassSky,
  glowHex = TECH_PAL.glowCool,
  litMask = null,
  mullionProj = 0.24,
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

  // Recessed tinted glass plane (+0.032 m proud of wall, pierced by 3D mullions/spandrels)
  pushQ(u0, y0, u1, y1, 0.032, glassHex, BUCKET.MATTE);

  // Horizontal 3D spandrel beams + interior glow panes (+0.064 m proud, 32 mm clear of glass)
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

  // Solid 3D vertical mullions penetrating 5.5 cm into parent wall
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushBar(mu - mullionHalfW, mu + mullionHalfW, y0, y1, mullionProj, mullionHex, false, 0.055);
  }
}

// ============================================================================
// Archetype 1: shared-kr-technopark-glass-rd.glb
// Stepped Glass Curtain-Wall Technopark R&D Tower & Innovation Sculpture Plaza
// Footprint: 44.0 x 30.0 m | Height: 18.00 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildTechnoparkGlassRd() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.46, metal: 0.24 },
    emissive: [0.82, 0.94, 1.0],
    seed: 5101,
  });

  // 1) Granite Tech Plaza & Deep Retaining Skirt (exact 44.0 x 30.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: TECH_PAL.plazaLight,
    sideHex: TECH_PAL.graniteDark,
    copingHex: TECH_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded axial promenade paving slab (tucked 5 cm under front stair bottom, 35 mm solid thickness)
  addBox(b, -6.2, 6.2, 0.0, 0.035, 6.05, 14.0, TECH_PAL.graniteBright, BUCKET.MATTE);
  // Flush sunken-style dry-fountain plaza center pad (solid raised granite deck, NO occluded water)
  addBox(b, -4.4, 4.4, 0.035, 0.075, 7.6, 11.8, TECH_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -3.7, 3.7, 0.075, 0.110, 8.2, 11.2, TECH_PAL.steelMid, BUCKET.MATTE);
  // Grounded dry-fountain stainless jet-nozzle linear strips & embedded cool-white LED accent curbs
  for (const fx of [-2.4, 0.0, 2.4]) {
    addBox(b, fx - 0.16, fx + 0.16, 0.110, 0.165, 8.75, 10.65, TECH_PAL.alumBright, BUCKET.MATTE);
  }
  for (const fz of [7.85, 11.55]) {
    addBox(b, -3.6, 3.6, 0.075, 0.135, fz - 0.11, fz + 0.11, TECH_PAL.steelDark, BUCKET.MATTE);
    addBox(b, -3.4, 3.4, 0.135, 0.175, fz - 0.06, fz + 0.06, TECH_PAL.glowCool, BUCKET.GLOW);
  }

  // Main R&D building granite podium (y: 0.0..0.52 m) & ceremonial entry steps (flush at y = 0.0)
  addBox(b, -17.0, 17.0, 0.0, 0.52, -10.5, 4.3, TECH_PAL.graniteDark, BUCKET.MATTE);
  addPlazaStairs(b, {
    x0: -7.8, x1: 7.8, zTop: 4.3, zBot: 6.1, yBot: 0.0, yTop: 0.52, steps: 3,
    stepHex: TECH_PAL.graniteBright, altHex: TECH_PAL.graniteLight, cheekHex: TECH_PAL.graniteMid,
  });

  // 2) Lower 3-Story Stepped R&D Podium Volume (x: -16.6..+16.6, z: -10.2..+3.2, y: 0.52..11.40 m)
  addBox(b, -16.6, 16.6, 0.52, 11.40, -10.2, 3.2, TECH_PAL.alumLight, BUCKET.MATTE);
  // Crisp brushed-aluminum horizontal belt cornice around podium roof edge
  addBox(b, -16.95, 16.95, 11.15, 11.62, -10.55, 3.55, TECH_PAL.alumBright, BUCKET.MATTE, { bottom: true });

  // South (+Z) Grand Glass Curtainwall with Silver Aluminum Vertical Louvers
  addAnchoredCurtainWall(b, {
    u0: -15.4, u1: 15.4, y0: 0.68, y1: 11.02, wallCoord: 3.20,
    face: '+z', bays: 8, floors: 3,
    mullionHex: TECH_PAL.alumBright, spandrelHex: TECH_PAL.steelDark,
    glassHex: TECH_PAL.glassBright, glowHex: TECH_PAL.glowCool,
    litMask: (f, i) => f === 0 || (f === 1 && (i >= 1 && i <= 6)) || (f === 2 && (i === 2 || i === 3 || i === 4 || i === 5)),
    mullionProj: 0.34, spandrelProj: 0.14, mullionHalfW: 0.095, spandrelH: 0.38,
  });
  // Rear (-Z) R&D laboratory elevation
  addAnchoredCurtainWall(b, {
    u0: -14.8, u1: 14.8, y0: 3.90, y1: 10.95, wallCoord: -10.20,
    face: '-z', bays: 4, floors: 2,
    mullionHex: TECH_PAL.alumMid, spandrelHex: TECH_PAL.steelDark,
    glassHex: TECH_PAL.glassMid, glowHex: TECH_PAL.glowSoft,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.24, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.38,
  });
  // West (-X) & East (+X) Podium Curtainwall Bays with Rhythmic Aluminum Fins
  for (const [face, coord] of [['-x', -16.60], ['+x', 16.60]]) {
    addAnchoredCurtainWall(b, {
      u0: -8.6, u1: 1.6, y0: 0.78, y1: 10.95, wallCoord: coord,
      face, bays: 3, floors: 3,
      mullionHex: TECH_PAL.alumBright, spandrelHex: TECH_PAL.steelMid,
      glassHex: TECH_PAL.glassSky, glowHex: TECH_PAL.glowCool,
      litMask: (f, i) => f === 0 || i === 1,
      mullionProj: 0.30, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.38,
    });
  }

  // 3) Upper Stepped Glass R&D Tower & Cantilevered Sky-Bridge Roof Overhang (y: 11.62..18.00 m)
  addBox(b, -12.4, 12.4, 11.62, 16.25, -9.2, 1.8, TECH_PAL.steelMid, BUCKET.MATTE);
  // Upper Tower South (+Z) Curtainwall with Deep Aluminum Fins
  addAnchoredCurtainWall(b, {
    u0: -11.4, u1: 11.4, y0: 11.82, y1: 15.98, wallCoord: 1.80,
    face: '+z', bays: 6, floors: 1,
    mullionHex: TECH_PAL.alumBright, spandrelHex: TECH_PAL.steelDark,
    glassHex: TECH_PAL.glassBright, glowHex: TECH_PAL.glowCool,
    litMask: (_f, i) => i >= 1 && i <= 4,
    mullionProj: 0.36, spandrelProj: 0.14, mullionHalfW: 0.10, spandrelH: 0.36,
  });
  // Upper Tower Rear (-Z) Glazing
  addAnchoredCurtainWall(b, {
    u0: -11.0, u1: 11.0, y0: 11.95, y1: 15.90, wallCoord: -9.20,
    face: '-z', bays: 4, floors: 1,
    mullionHex: TECH_PAL.alumMid, spandrelHex: TECH_PAL.steelDark,
    glassHex: TECH_PAL.glassMid, glowHex: TECH_PAL.glowSoft,
    litMask: (_f, i) => i === 1 || i === 2,
    mullionProj: 0.24, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.36,
  });

  // Cantilevered Sky-Bridge Roof Overhang Slab (x: -16.2..+16.2, z: -9.8..+3.6, y: 16.25..17.12 m)
  addBox(b, -16.2, 16.2, 16.25, 16.82, -9.8, 3.6, TECH_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -16.45, 16.45, 16.82, 17.12, -10.05, 3.85, TECH_PAL.alumBright, BUCKET.MATTE, { bottom: true });
  // Crisp glowing cool-white sky-bridge crown ribbon embedded 2 cm into front fascia
  addBox(b, -13.6, 13.6, 16.42, 16.68, 3.56, 3.68, TECH_PAL.glowCool, BUCKET.GLOW, { bottom: true });
  // Twin Diagonal Structural V-Struts supporting East & West Roof Overhang Cantilevers
  // Seated cleanly at y = 11.55 (embedded 7 cm into podium roof) and capped at y = 16.40 (embedded 15 cm inside roof soffit)
  for (const sx of [-1, 1]) {
    for (const sz of [-7.4, 0.8]) {
      const basePt = [sx * 14.4, 11.55, sz];
      const innerTop = [sx * 13.2, 16.40, sz];
      const outerTop = [sx * 15.5, 16.40, sz];
      addStrut(b, basePt, innerTop, 0.16, TECH_PAL.alumBright, BUCKET.MATTE);
      addStrut(b, basePt, outerTop, 0.16, TECH_PAL.alumBright, BUCKET.MATTE);
    }
  }

  // Rooftop Clean-Tech Penthouse peaking cleanly at exact 18.00 m
  addBox(b, -8.8, 8.8, 17.12, 17.74, -8.0, -2.0, TECH_PAL.alumMid, BUCKET.MATTE);
  addBox(b, -9.05, 9.05, 17.74, 18.00, -8.25, -1.75, TECH_PAL.steelDark, BUCKET.MATTE, { bottom: true });

  // 4) Angled / Cantilevered Tech Entry Canopy (x: -6.4..+6.4, z: 3.1..5.3, y: 4.55..5.10 m)
  // 4 slender dark-steel columns grounded on podium (y: 0.52..4.68, embedded 13 cm into canopy soffit)
  for (const px of [-5.6, -2.2, 2.2, 5.6]) {
    addBox(b, px - 0.30, px + 0.30, 0.52, 0.88, 4.45, 5.05, TECH_PAL.graniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.18, px + 0.18, 0.88, 4.68, 4.57, 4.93, TECH_PAL.steelDark, BUCKET.MATTE);
  }
  // Tapered beveled glass-and-aluminum entry visor penetrating back into south facade wall
  addBox(b, -6.5, 6.5, 4.55, 5.08, 3.12, 5.32, TECH_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.7, 6.7, 5.08, 5.24, 3.12, 5.48, TECH_PAL.alumBright, BUCKET.MATTE, { bottom: true });
  // Glowing unbranded welcome fascia bar embedded 2 cm into canopy front and projecting 8 cm into open air
  addBox(b, -5.4, 5.4, 4.70, 4.96, 5.30, 5.40, TECH_PAL.glowCool, BUCKET.GLOW, { bottom: true });
  // Flush downward soffit LED diffuser recessed inside steel housing ({ top: false, bottom: true })
  addBox(b, -5.2, 5.2, 4.46, 4.58, 3.65, 4.35, TECH_PAL.steelMid, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.9, 4.9, 4.40, 4.48, 3.72, 4.28, TECH_PAL.glowCool, BUCKET.GLOW, { top: false, bottom: true });

  // 5) Brushed-Steel Geometric Spiral / Arch Innovation Sculpture on West Granite Plinth
  // Matches coll [-20.0, -15.5, 5.5, 10.5, 6.5]
  const scx = -17.75;
  const scz = 8.0;
  addPolyFrustum(b, { cx: scx, cz: scz, y0: 0.0, y1: 0.44, r0: 2.05, r1: 1.88, sides: 8, hex: TECH_PAL.graniteDark });
  addPolyFrustum(b, { cx: scx, cz: scz, y0: 0.44, y1: 0.82, r0: 1.62, r1: 1.48, sides: 8, hex: TECH_PAL.graniteBright });
  addPolyFrustum(b, { cx: scx, cz: scz, y0: 0.80, y1: 0.96, r0: 0.68, r1: 0.62, sides: 8, hex: TECH_PAL.glowCool, bucket: BUCKET.GLOW });
  // Interlocking geometric brushed-steel & titanium-blue innovation arch-spiral (100% connected solid struts)
  const ribA = [
    [scx - 1.05, 0.72, scz + 0.40],
    [scx - 1.18, 2.55, scz - 0.35],
    [scx - 0.35, 4.65, scz - 0.82],
    [scx + 0.55, 6.20, scz + 0.05],
  ];
  const ribB = [
    [scx + 1.05, 0.72, scz - 0.40],
    [scx + 1.18, 2.55, scz + 0.35],
    [scx + 0.35, 4.65, scz + 0.82],
    [scx + 0.55, 6.20, scz + 0.05],
  ];
  for (let i = 0; i < 3; i++) {
    addStrut(b, ribA[i], ribA[i + 1], 0.20 - i * 0.02, i % 2 === 0 ? TECH_PAL.alumBright : TECH_PAL.titaniumBlue, BUCKET.MATTE);
    addStrut(b, ribB[i], ribB[i + 1], 0.20 - i * 0.02, i % 2 === 0 ? TECH_PAL.steelBlue : TECH_PAL.alumLight, BUCKET.MATTE);
  }
  // Cross-brace tie struts connecting the twin innovation ribs cleanly
  addStrut(b, ribA[1], ribB[1], 0.12, TECH_PAL.alumBright, BUCKET.MATTE);
  addStrut(b, ribA[2], ribB[2], 0.11, TECH_PAL.titaniumBlue, BUCKET.MATTE);

  // 6) Grounded Ornamental Zelkova Planters, Plaza Benches & Cool-White Lamp Bollards
  addPlazaZelkova(b, { x: 17.6, z: 10.6, y: 0.0, scale: 0.94, seed: 5119 });
  addPlazaZelkova(b, { x: -11.4, z: 11.4, y: 0.0, scale: 0.90, seed: 5129 });
  addPlazaZelkova(b, { x: -18.8, z: -11.6, y: 0.0, scale: 0.88, seed: 5147 });
  addPlazaZelkova(b, { x: 18.8, z: -11.6, y: 0.0, scale: 0.88, seed: 5163 });

  addTechBench(b, { x: -9.6, z: 8.6, y: 0.0, ry: Math.PI * 0.5, length: 2.3, style: 'timber' });
  addTechBench(b, { x: 9.6, z: 8.6, y: 0.0, ry: -Math.PI * 0.5, length: 2.3, style: 'timber' });
  addTechBench(b, { x: 11.6, z: 11.8, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });
  addTechBench(b, { x: -4.2, z: 12.8, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });

  for (const [bx, bz] of [
    [-7.2, 12.4], [7.2, 12.4], [-7.2, 6.8], [7.2, 6.8], [13.4, 7.6], [-13.4, 5.2],
  ]) {
    addTechBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: TECH_PAL.steelDark, glowHex: TECH_PAL.glowCool });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-biomed-research-hq.glb
// Clean-White Ceramic Biomedical HQ with Symmetrical Lab Wings & Helix Plaza
// Footprint: 42.0 x 28.0 m | Height: 16.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildBiomedResearchHq() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.48, metal: 0.16 },
    emissive: [0.76, 0.96, 0.98],
    seed: 5201,
  });

  // 1) Healing-Garden Granite Plaza & Deep Retaining Skirt (exact 42.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -20.4, x1: 20.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: TECH_PAL.plazaLight,
    sideHex: TECH_PAL.graniteDark,
    copingHex: TECH_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded axial biomedical forecourt walkway (tucked 5 cm under front stair bottom) & octagonal medallion pad
  addBox(b, -5.6, 5.6, 0.0, 0.035, 5.75, 13.0, TECH_PAL.ceramicWhite, BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0.0, cz: 9.2, y0: 0.035, y1: 0.075, r0: 2.75, r1: 2.75, sides: 8, hex: TECH_PAL.graniteMid });

  // Main biomedical podium (y: 0.0..0.52 m) & ceremonial entry steps (flush at y = 0.0)
  addBox(b, -16.4, 16.4, 0.0, 0.52, -9.4, 4.2, TECH_PAL.graniteMid, BUCKET.MATTE);
  addPlazaStairs(b, {
    x0: -7.2, x1: 7.2, zTop: 4.2, zBot: 5.8, yBot: 0.0, yTop: 0.52, steps: 3,
    stepHex: TECH_PAL.ceramicWhite, altHex: TECH_PAL.ceramicSoft, cheekHex: TECH_PAL.tealDark,
  });

  // 2) Clean-White Ceramic Main Biomedical HQ Block (x: -16.0..+16.0, z: -9.1..+3.2, y: 0.52..14.10 m)
  addBox(b, -16.0, 16.0, 0.52, 14.10, -9.1, 3.2, TECH_PAL.ceramicWhite, BUCKET.MATTE);
  // Crisp projecting ceramic roof crown & teal-steel accent band
  addBox(b, -16.40, 16.40, 13.95, 14.32, -9.50, 3.60, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -16.55, 16.55, 14.32, 14.62, -9.65, 3.75, TECH_PAL.ceramicWhite, BUCKET.MATTE, { bottom: true });

  // South (+Z) Recessed Teal-Tinted Lab Ribbon Windows & White Ceramic Spandrels
  addAnchoredCurtainWall(b, {
    u0: -14.6, u1: 14.6, y0: 0.72, y1: 13.72, wallCoord: 3.20,
    face: '+z', bays: 7, floors: 4,
    mullionHex: TECH_PAL.ceramicSoft, spandrelHex: TECH_PAL.ceramicWhite,
    glassHex: TECH_PAL.glassTeal, glowHex: TECH_PAL.glowCyan,
    litMask: (f, i) => f === 0 || (f === 1 && (i >= 1 && i <= 5)) || (f === 2 && (i === 2 || i === 3 || i === 4)) || (f === 3 && (i === 3)),
    mullionProj: 0.28, spandrelProj: 0.16, mullionHalfW: 0.11, spandrelH: 0.48,
  });
  // Rear (-Z) Biomedical Laboratory Facade
  addAnchoredCurtainWall(b, {
    u0: -14.0, u1: 14.0, y0: 4.10, y1: 13.60, wallCoord: -9.10,
    face: '-z', bays: 4, floors: 2,
    mullionHex: TECH_PAL.ceramicMid, spandrelHex: TECH_PAL.ceramicSoft,
    glassHex: TECH_PAL.glassTealDeep, glowHex: TECH_PAL.glowSoft,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.10, spandrelH: 0.44,
  });

  // Rooftop Cleanroom Penthouse (peaking cleanly at exact 16.50 m) & Solar Louver Canopies
  addBox(b, -10.2, 10.2, 14.62, 16.16, -7.8, -1.6, TECH_PAL.ceramicSoft, BUCKET.MATTE);
  addBox(b, -10.48, 10.48, 16.16, 16.50, -8.08, -1.32, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
  // Embedded cyan rooftop cleanroom light bar (bezel 4 cm embedded, glow 2 cm embedded & 7 cm proud into open air)
  addBox(b, -7.8, 7.8, 15.02, 15.72, -1.64, -1.46, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.5, 7.5, 15.14, 15.60, -1.48, -1.39, TECH_PAL.glowCyan, BUCKET.GLOW, { bottom: true });

  // Grounded Rooftop Solar Louver Arrays on East & West Terraces (zero floating panels)
  for (const sx of [-1, 1]) {
    const lx0 = sx < 0 ? -15.2 : 11.4;
    const lx1 = sx < 0 ? -11.4 : 15.2;
    for (const lz of [-6.0, -2.6]) {
      // Twin vertical stanchions grounded on roof slab (y: 14.56..15.28)
      addBox(b, lx0 + 0.45, lx0 + 0.65, 14.56, 15.28, lz - 0.12, lz + 0.12, TECH_PAL.steelDark, BUCKET.MATTE);
      addBox(b, lx1 - 0.65, lx1 - 0.45, 14.56, 15.28, lz - 0.12, lz + 0.12, TECH_PAL.steelDark, BUCKET.MATTE);
      // Solid horizontal solar louver blade seated directly across stanchion tops (y: 15.24..15.38)
      addBox(b, lx0, lx1, 15.24, 15.38, lz - 0.72, lz + 0.72, TECH_PAL.tealMid, BUCKET.MATTE, { bottom: true });
    }
  }

  // 3) Symmetrical Curved-Style Faceted Lab Wings
  // Matches coll [-19.5, -13.0, -6.5, 2.5, 11.5] and [13.0, 19.5, -6.5, 2.5, 11.5]
  for (const sx of [-1, 1]) {
    const innerX = sx < 0 ? -15.6 : 15.6;
    const outerX = sx < 0 ? -19.2 : 19.2;
    const wx0 = Math.min(innerX, outerX);
    const wx1 = Math.max(innerX, outerX);
    // Grounded wing plinth
    addBox(b, wx0 - 0.25, wx1 + 0.25, 0.0, 0.52, -6.4, 2.4, TECH_PAL.graniteMid, BUCKET.MATTE);
    // Main rectangular wing core embedded 40 cm into main HQ block
    addBox(b, wx0, wx1, 0.52, 10.95, -6.2, 2.2, TECH_PAL.ceramicSoft, BUCKET.MATTE);
    // Projecting curved-edge octagonal nose pavilion on outer flank (zero coplanar conflict with wing core)
    const noseX = sx < 0 ? -18.2 : 18.2;
    addPolyFrustum(b, { cx: noseX, cz: -2.0, y0: 0.52, y1: 10.85, r0: 1.45, r1: 1.45, sides: 8, hex: TECH_PAL.ceramicWhite });
    // Sculpted wing roof crown cornice (peak 11.40 m)
    addBox(b, wx0 - 0.18, wx1 + 0.18, 10.90, 11.40, -6.45, 2.45, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
    addPolyFrustum(b, { cx: noseX, cz: -2.0, y0: 10.85, y1: 11.35, r0: 1.56, r1: 1.56, sides: 8, hex: TECH_PAL.tealMid });
    // South (+Z) wing teal ribbon glazing (strictly clear of main HQ block |x| > 16.0)
    const gu0 = sx < 0 ? -18.8 : 16.3;
    const gu1 = sx < 0 ? -16.3 : 18.8;
    addAnchoredCurtainWall(b, {
      u0: gu0, u1: gu1, y0: 0.80, y1: 10.50, wallCoord: 2.20,
      face: '+z', bays: 2, floors: 3,
      mullionHex: TECH_PAL.ceramicWhite, spandrelHex: TECH_PAL.tealDark,
      glassHex: TECH_PAL.glassTeal, glowHex: TECH_PAL.glowCyan,
      litMask: (f) => f === 0 || f === 1,
      mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.08, spandrelH: 0.36,
    });
    // Horizontal architectural ceramic wrap ribs along wing flanks (>= 100 mm clear of spandrel & mullions)
    for (const ry of [3.90, 7.30]) {
      addBox(b, wx0 - 0.18, wx1 + 0.18, ry, ry + 0.34, -6.42, 2.52, TECH_PAL.ceramicWhite, BUCKET.MATTE, { bottom: true });
    }
  }

  // 4) Covered Drop-Off Portico (x: -6.2..+6.2, z: 3.12..5.10, y: 4.55..5.20 m)
  for (const px of [-5.4, -2.1, 2.1, 5.4]) {
    addBox(b, px - 0.32, px + 0.32, 0.52, 0.90, 4.25, 4.85, TECH_PAL.tealDark, BUCKET.MATTE);
    addPillar(b, px - 0.19, px + 0.19, 0.90, 4.70, 4.36, 4.74, TECH_PAL.ceramicWhite, BUCKET.MATTE);
  }
  addBox(b, -6.3, 6.3, 4.56, 5.18, 3.12, 5.12, TECH_PAL.ceramicWhite, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.45, 6.45, 5.18, 5.34, 3.12, 5.26, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
  // Cyan-white entry fascia glow bar embedded 2 cm into portico front & projecting 8 cm into open air
  addBox(b, -5.2, 5.2, 4.72, 5.02, 5.10, 5.20, TECH_PAL.glowCyan, BUCKET.GLOW, { bottom: true });
  // Recessed downward soffit diffuser ({ top: false, bottom: true })
  addBox(b, -5.0, 5.0, 4.46, 4.58, 3.65, 4.30, TECH_PAL.tealDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -4.7, 4.7, 4.40, 4.48, 3.72, 4.22, TECH_PAL.glowCyan, BUCKET.GLOW, { top: false, bottom: true });

  // 5) Double-Helix Stylized Courtyard Sculpture Monument at (cx = 0.0, cz = 9.2)
  const hx = 0.0;
  const hz = 9.2;
  addPolyFrustum(b, { cx: hx, cz: hz, y0: 0.06, y1: 0.48, r0: 1.56, r1: 1.38, sides: 8, hex: TECH_PAL.graniteDark });
  addPolyFrustum(b, { cx: hx, cz: hz, y0: 0.48, y1: 0.84, r0: 1.12, r1: 0.96, sides: 8, hex: TECH_PAL.ceramicWhite });
  addPolyFrustum(b, { cx: hx, cz: hz, y0: 0.82, y1: 0.98, r0: 0.56, r1: 0.50, sides: 8, hex: TECH_PAL.glowCyan, bucket: BUCKET.GLOW });
  const hSteps = 5;
  const hRad = 0.62;
  const strandA = [];
  const strandB = [];
  for (let i = 0; i <= hSteps; i++) {
    const t = i / hSteps;
    const ang = t * Math.PI * 1.85;
    const py = 0.74 + t * 4.70;
    strandA.push([hx + Math.cos(ang) * hRad, py, hz + Math.sin(ang) * hRad]);
    strandB.push([hx + Math.cos(ang + Math.PI) * hRad, py, hz + Math.sin(ang + Math.PI) * hRad]);
  }
  for (let i = 0; i < hSteps; i++) {
    addStrut(b, strandA[i], strandA[i + 1], 0.105, TECH_PAL.tealBright, BUCKET.MATTE);
    addStrut(b, strandB[i], strandB[i + 1], 0.105, TECH_PAL.alumBright, BUCKET.MATTE);
    if (i >= 1 && i <= hSteps - 1) {
      addStrut(b, strandA[i], strandB[i], 0.055, TECH_PAL.tealDark, BUCKET.MATTE);
    }
  }
  // Top cap cross-tie connecting both strands cleanly at apex
  addStrut(b, strandA[hSteps], strandB[hSteps], 0.075, TECH_PAL.tealBright, BUCKET.MATTE);

  // 6) Landscaped Healing-Garden Planters, Benches & Warm-Cyan Bollards
  for (const sx of [-1, 1]) {
    const px0 = sx < 0 ? -15.4 : 7.8;
    const px1 = sx < 0 ? -7.8 : 15.4;
    addBox(b, px0, px1, 0.0, 0.42, 6.2, 8.2, TECH_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, px0 - 0.06, px1 + 0.06, 0.36, 0.48, 6.14, 8.26, TECH_PAL.ceramicWhite, BUCKET.MATTE, { bottom: true });
    addBox(b, px0 + 0.18, px1 - 0.18, 0.42, 0.52, 6.38, 8.02, TECH_PAL.lawnMid, BUCKET.MATTE);
  }
  addPlazaZelkova(b, { x: -16.8, z: 10.2, y: 0.0, scale: 0.90, seed: 5211, planterCapHex: TECH_PAL.ceramicWhite });
  addPlazaZelkova(b, { x: 16.8, z: 10.2, y: 0.0, scale: 0.90, seed: 5229, planterCapHex: TECH_PAL.ceramicWhite });
  addPlazaZelkova(b, { x: -17.4, z: -10.8, y: 0.0, scale: 0.86, seed: 5247, planterCapHex: TECH_PAL.ceramicWhite });
  addPlazaZelkova(b, { x: 17.4, z: -10.8, y: 0.0, scale: 0.86, seed: 5263, planterCapHex: TECH_PAL.ceramicWhite });

  addTechBench(b, { x: -9.8, z: 10.8, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });
  addTechBench(b, { x: 9.8, z: 10.8, y: 0.0, ry: 0.0, length: 2.3, style: 'timber' });
  addTechBench(b, { x: -6.4, z: 9.2, y: 0.0, ry: Math.PI * 0.5, length: 2.2, style: 'granite' });
  addTechBench(b, { x: 6.4, z: 9.2, y: 0.0, ry: -Math.PI * 0.5, length: 2.2, style: 'granite' });

  for (const [bx, bz] of [
    [-6.2, 11.8], [6.2, 11.8], [-6.2, 6.4], [6.2, 6.4],
  ]) {
    addTechBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: TECH_PAL.tealDark, glowHex: TECH_PAL.glowCyan });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-industrial-biz-plaza.glb
// National Industrial Complex Business Center, Conference Wing & Civic Plaza
// Footprint: 44.0 x 30.0 m | Height: 17.00 m | Deep Skirt: minY = -6.00 m
// ============================================================================

function buildIndustrialBizPlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.56, metal: 0.16 },
    emissive: [0.96, 0.82, 0.50],
    seed: 5301,
  });

  // 1) Stepped Granite Civic Plaza & Deep Retaining Skirt (exact 44.0 x 30.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -21.4, x1: 21.4, z0: -14.4, z1: 14.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: TECH_PAL.plazaWarm,
    sideHex: TECH_PAL.warmGraniteDark,
    copingHex: TECH_PAL.warmGraniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded granite civic promenade runner aligned with main business-center entrance (tucked 5 cm under bottom stair)
  addBox(b, -8.2, 2.2, 0.0, 0.035, 5.65, 14.0, TECH_PAL.warmGraniteBright, BUCKET.MATTE);
  addBox(b, -4.1, -1.9, 0.035, 0.065, 5.85, 13.6, TECH_PAL.bronzeMid, BUCKET.MATTE);

  // Main business-center & conference-wing stone podium (y: 0.0..0.56 m) & broad steps (flush at y = 0.0)
  addBox(b, -18.0, 19.4, 0.0, 0.56, -10.4, 3.9, TECH_PAL.warmGraniteDark, BUCKET.MATTE);
  addPlazaStairs(b, {
    x0: -9.0, x1: 3.0, zTop: 3.9, zBot: 5.7, yBot: 0.0, yTop: 0.56, steps: 4,
    stepHex: TECH_PAL.warmGraniteBright, altHex: TECH_PAL.warmGraniteLight, cheekHex: TECH_PAL.warmGraniteMid,
  });

  // 2) Grand Granite-and-Glass Main Business Center Block
  // Matches coll [-18.0, 12.0, -10.5, 4.0, 17.0]
  addBox(b, -17.6, 11.8, 0.56, 14.75, -10.1, 3.2, TECH_PAL.warmGraniteLight, BUCKET.MATTE);
  // Projecting slate-and-bronze architectural roof crown cornice
  addBox(b, -17.95, 12.15, 14.65, 15.12, -10.45, 3.55, TECH_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -18.10, 12.30, 15.12, 15.46, -10.60, 3.70, TECH_PAL.warmGraniteBright, BUCKET.MATTE, { bottom: true });

  // Main South (+Z) Curtainwall with Bronze Spandrel Fins & Warm Lobby/Office Glow
  addAnchoredCurtainWall(b, {
    u0: -16.2, u1: 10.4, y0: 0.72, y1: 14.32, wallCoord: 3.20,
    face: '+z', bays: 7, floors: 4,
    mullionHex: TECH_PAL.slateDark, spandrelHex: TECH_PAL.bronzeMid,
    glassHex: TECH_PAL.glassMid, glowHex: TECH_PAL.glowLobby,
    litMask: (f, i) => f === 0 || (f === 1 && (i >= 1 && i <= 5)) || (f === 2 && (i === 1 || i === 3 || i === 5)) || (f === 3 && (i === 2 || i === 3 || i === 4)),
    mullionProj: 0.28, spandrelProj: 0.16, mullionHalfW: 0.10, spandrelH: 0.46,
  });
  // Horizontal projecting bronze architectural fin ribs across upper stories (embedded to 3.08, >= 65 mm clear of mullions/spandrels)
  for (const fy of [7.52, 10.92]) {
    addBox(b, -17.85, 12.05, fy - 0.14, fy + 0.14, 3.08, 3.72, TECH_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  }
  // Rear (-Z) Business Center Elevation
  addAnchoredCurtainWall(b, {
    u0: -15.4, u1: 9.8, y0: 4.10, y1: 14.20, wallCoord: -10.10,
    face: '-z', bays: 4, floors: 2,
    mullionHex: TECH_PAL.slateMid, spandrelHex: TECH_PAL.bronzeDark,
    glassHex: TECH_PAL.glassDeep, glowHex: TECH_PAL.glowWarm,
    litMask: (f, i) => (i + f) % 2 === 0,
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.095, spandrelH: 0.42,
  });
  // West (-X) Facade Glazing (strictly clear of conference wing on east)
  addAnchoredCurtainWall(b, {
    u0: -8.6, u1: 1.6, y0: 0.80, y1: 14.20, wallCoord: -17.60,
    face: '-x', bays: 3, floors: 4,
    mullionHex: TECH_PAL.slateDark, spandrelHex: TECH_PAL.bronzeMid,
    glassHex: TECH_PAL.glassDeep, glowHex: TECH_PAL.glowWarm,
    litMask: (f, i) => f === 0 || (f === 2 && i === 1),
    mullionProj: 0.24, spandrelProj: 0.14, mullionHalfW: 0.09, spandrelH: 0.42,
  });

  // Rooftop Executive Penthouse peaking cleanly at exact 17.00 m
  addBox(b, -12.6, 6.8, 15.46, 16.68, -8.5, -2.0, TECH_PAL.warmGraniteMid, BUCKET.MATTE);
  addBox(b, -12.90, 7.10, 16.68, 17.00, -8.80, -1.70, TECH_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  // Embedded warm rooftop signage light bar (2 cm embedded, 7 cm proud into open air)
  addBox(b, -9.6, 3.8, 15.78, 16.40, -2.04, -1.86, TECH_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -9.3, 3.5, 15.88, 16.30, -1.88, -1.79, TECH_PAL.glowWarm, BUCKET.GLOW, { bottom: true });

  // Grand Bronze-and-Granite Entry Portico (centered at x = -3.0, z: 3.12..5.05)
  for (const px of [-7.6, -4.6, -1.4, 1.6]) {
    addBox(b, px - 0.34, px + 0.34, 0.56, 0.96, 4.15, 4.80, TECH_PAL.warmGraniteDark, BUCKET.MATTE);
    addPillar(b, px - 0.22, px + 0.22, 0.96, 4.78, 4.26, 4.68, TECH_PAL.bronzeDark, BUCKET.MATTE);
  }
  addBox(b, -8.4, 2.4, 4.65, 5.26, 3.12, 5.08, TECH_PAL.bronzeDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -8.55, 2.55, 5.26, 5.42, 3.12, 5.22, TECH_PAL.warmGraniteBright, BUCKET.MATTE, { bottom: true });
  addBox(b, -7.2, 1.2, 4.80, 5.10, 5.06, 5.16, TECH_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  // Recessed downward soffit diffuser ({ top: false, bottom: true })
  addBox(b, -6.8, 0.8, 4.55, 4.67, 3.60, 4.24, TECH_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -6.5, 0.5, 4.49, 4.57, 3.66, 4.18, TECH_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 3) Adjacent Stepped Conference-Hall Wing (matching coll [12.0, 19.5, -9.5, 3.0, 12.0])
  addBox(b, 11.4, 19.2, 0.56, 11.42, -9.3, 2.6, TECH_PAL.warmGraniteBright, BUCKET.MATTE);
  addBox(b, 11.55, 19.48, 11.35, 11.98, -9.58, 2.88, TECH_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  // South (+Z) conference-hall facade (strictly east of main block x >= 12.4)
  addAnchoredCurtainWall(b, {
    u0: 12.4, u1: 18.6, y0: 0.78, y1: 10.95, wallCoord: 2.60,
    face: '+z', bays: 2, floors: 3,
    mullionHex: TECH_PAL.bronzeDark, spandrelHex: TECH_PAL.warmGraniteMid,
    glassHex: TECH_PAL.glassSky, glowHex: TECH_PAL.glowLobby,
    litMask: (f) => f === 0 || f === 1,
    mullionProj: 0.26, spandrelProj: 0.14, mullionHalfW: 0.10, spandrelH: 0.40,
  });
  // East (+X) conference-hall colonnade glazing
  addAnchoredCurtainWall(b, {
    u0: -8.0, u1: 1.4, y0: 0.80, y1: 10.95, wallCoord: 19.20,
    face: '+x', bays: 3, floors: 3,
    mullionHex: TECH_PAL.slateDark, spandrelHex: TECH_PAL.bronzeMid,
    glassHex: TECH_PAL.glassMid, glowHex: TECH_PAL.glowWarm,
    litMask: (f, i) => f === 0 || i === 1,
    mullionProj: 0.26, spandrelProj: 0.14, mullionHalfW: 0.10, spandrelH: 0.40,
  });

  // 4) Geometric Industrial-Gear & Tower Monument on West Plaza
  // Matches coll [-14.0, -9.5, 7.5, 11.5, 5.5]
  const mx = -11.75;
  const mz = 9.5;
  addBox(b, mx - 2.05, mx + 2.05, 0.0, 0.44, mz - 1.90, mz + 1.90, TECH_PAL.warmGraniteDark, BUCKET.MATTE);
  addBox(b, mx - 1.50, mx + 1.50, 0.44, 0.82, mz - 1.40, mz + 1.40, TECH_PAL.warmGraniteBright, BUCKET.MATTE);
  // Subtle warm uplight plinth collar
  addBox(b, mx - 0.68, mx + 0.68, 0.80, 0.96, mz - 0.68, mz + 0.68, TECH_PAL.glowAmber, BUCKET.GLOW);
  // Tapered bronze-and-slate industrial obelisk core rising to 5.40 m
  addTaperedBox(b, mx - 0.48, mx + 0.48, mz - 0.48, mz + 0.48, mx - 0.24, mx + 0.24, mz - 0.24, mz + 0.24, 0.78, 5.05, TECH_PAL.slateDark, true, BUCKET.MATTE);
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 5.00, y1: 5.42, r0: 0.26, r1: 0.07, sides: 8, hex: TECH_PAL.bronzeGold });
  // Solid geometric 8-tooth industrial gear collar encircling tower shaft (y: 2.35..3.05 m)
  addPolyFrustum(b, { cx: mx, cz: mz, y0: 2.35, y1: 3.05, r0: 0.86, r1: 0.86, sides: 8, hex: TECH_PAL.bronzeMid });
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    const xf = makeLocalXf(mx, mz, ang);
    addLocalBox(b, xf, 0.68, 1.18, 2.42, 2.98, -0.15, 0.15, TECH_PAL.bronzeGold, BUCKET.MATTE, { bottom: true });
  }

  // 5) Ceremonial 3-Flagpole Plinth & Shaded Timber-and-Steel Pergola Seating
  addFlagpolePlinth(b, { cx: 6.4, cz: 11.4, y: 0.0, spacing: 1.85, heights: [9.4, 10.8, 9.4] });

  // Grounded Shaded Pergola Seating Pavilion on East Plaza (x: 13.4..18.4, z: 5.6..9.4)
  const pgX0 = 13.4;
  const pgX1 = 18.4;
  const pgZ0 = 5.6;
  const pgZ1 = 9.4;
  addBox(b, pgX0 - 0.25, pgX1 + 0.25, 0.0, 0.04, pgZ0 - 0.25, pgZ1 + 0.25, TECH_PAL.warmGraniteBright, BUCKET.MATTE);
  for (const px of [pgX0 + 0.18, pgX1 - 0.18]) {
    for (const pz of [pgZ0 + 0.18, pgZ1 - 0.18]) {
      addPillar(b, px - 0.11, px + 0.11, 0.04, 3.16, pz - 0.11, pz + 0.11, TECH_PAL.slateDark, BUCKET.MATTE);
    }
    // Longitudinal side steel beams (posts penetrate 12 cm inside beams)
    addBox(b, px - 0.14, px + 0.14, 3.04, 3.30, pgZ0 - 0.08, pgZ1 + 0.08, TECH_PAL.slateDark, BUCKET.MATTE, { bottom: true });
  }
  // 5 Transverse cedar shade slats overlapping side beams by 6 cm (zero air gap!)
  for (let i = 0; i < 5; i++) {
    const sz = pgZ0 + 0.28 + i * ((pgZ1 - pgZ0 - 0.56) / 4);
    addBox(b, pgX0 - 0.12, pgX1 + 0.12, 3.24, 3.42, sz - 0.11, sz + 0.11, TECH_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
  }
  addTechBench(b, { x: 15.9, z: 6.8, y: 0.04, ry: 0.0, length: 2.6, style: 'timber' });
  addTechBench(b, { x: 15.9, z: 8.4, y: 0.04, ry: Math.PI, length: 2.6, style: 'timber' });

  // 6) Grounded Red Pines, Zelkova Planters, Plaza Benches & Warm Bronze Bollards
  addPlazaRedPine(b, { x: -18.2, z: 11.2, y: 0.0, scale: 0.92, leanX: 0.36, leanZ: 0.18, seed: 5311 });
  addPlazaRedPine(b, { x: 18.2, z: 11.8, y: 0.0, scale: 0.88, leanX: -0.36, leanZ: 0.18, seed: 5329 });
  addPlazaZelkova(b, { x: -18.8, z: -11.6, y: 0.0, scale: 0.86, seed: 5347, planterSideHex: TECH_PAL.warmGraniteMid, planterCapHex: TECH_PAL.warmGraniteBright });
  addPlazaZelkova(b, { x: 18.8, z: -11.6, y: 0.0, scale: 0.86, seed: 5363, planterSideHex: TECH_PAL.warmGraniteMid, planterCapHex: TECH_PAL.warmGraniteBright });

  addTechBench(b, { x: 5.8, z: 6.8, y: 0.0, ry: -Math.PI * 0.5, length: 2.3, style: 'granite' });
  addTechBench(b, { x: -6.4, z: 12.2, y: 0.0, ry: 0.0, length: 2.2, style: 'granite' });

  for (const [bx, bz] of [
    [-8.6, 12.0], [2.6, 12.0], [-8.6, 6.4], [2.6, 6.4],
  ]) {
    addTechBollard(b, { x: bx, z: bz, y: 0.0, bodyHex: TECH_PAL.bronzeDark, glowHex: TECH_PAL.glowWarm });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'glass-rd': {
    id: 'shared-kr-technopark-glass-rd',
    prefix: 'kr_tech_glass_rd',
    name: 'Korean Technopark Glass R&D Center and Innovation Sculpture Plaza Archetype (한국 첨단 테크노파크 유리 연구동과 상징 조형광장 아키타입)',
    origin: [127.10558, 37.40293],
    exR: 24,
    tcR: 28,
    near: 1700,
    pre: 340,
    ev: 640,
    emissiveNight: 1.30,
    treePrefix: '테크노파크',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean regional technopark R&D hubs with granite civic plaza and deep retaining skirt, stepped glass curtainwall tower with vertical brushed-aluminum louvers, cantilevered sky-bridge roof overhang on V-struts, sheltered entry canopy with recessed cool-white soffit lighting, dry-fountain plaza deck, interlocking brushed-steel innovation sculpture on west plinth, benches, bollards, and grounded zelkova planters (est, approxFacade, approxDims).',
    build: buildTechnoparkGlassRd,
    makeBaseColl: (h) => [
      [-17.0, 17.0, -10.5, 4.5, +h.toFixed(2)],
      [-20.0, -15.5, 5.5, 10.5, 6.5],
    ],
  },
  'bio-hq': {
    id: 'shared-kr-biomed-research-hq',
    prefix: 'kr_tech_biomed_hq',
    name: 'Korean Biomedical Research Complex Headquarters Archetype (한국 바이오 메디컬 연구단지 본부동 아키타입)',
    origin: [127.32661, 36.63176],
    exR: 24,
    tcR: 26,
    near: 1600,
    pre: 320,
    ev: 620,
    emissiveNight: 1.28,
    treePrefix: '바이오연구',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean biomedical and medical innovation research headquarters with healing-garden granite plaza and deep retaining skirt, clean-white ceramic-panel main block with recessed teal-tinted lab ribbon windows, symmetrical faceted lab wings, rooftop cleanroom penthouse and solar louver arrays, covered drop-off portico with cyan-white fascia glow, double-helix stylized courtyard sculpture, raised garden planters, benches, bollards, and grounded zelkova trees (est, approxFacade, approxDims).',
    build: buildBiomedResearchHq,
    makeBaseColl: (h) => [
      [-16.5, 16.5, -9.5, 4.5, +h.toFixed(2)],
      [-19.5, -13.0, -6.5, 2.5, 11.5],
      [13.0, 19.5, -6.5, 2.5, 11.5],
    ],
  },
  'ind-biz': {
    id: 'shared-kr-industrial-biz-plaza',
    prefix: 'kr_tech_ind_biz',
    name: 'Korean National Industrial Complex Business Center and Civic Plaza Archetype (한국 국가산업단지 비즈니스센터와 광장 아키타입)',
    origin: [128.66105, 35.20681],
    exR: 24,
    tcR: 28,
    near: 1650,
    pre: 330,
    ev: 630,
    emissiveNight: 1.25,
    treePrefix: '국가산단',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean national industrial complex business centers with stepped granite plaza and deep retaining skirt, granite-and-glass main building with horizontal bronze and slate fins, stepped conference-hall wing, ceremonial three-flagpole plinth, geometric industrial-gear obelisk monument on west plinth, shaded timber-and-steel pergola seating, warm lobby curtainwall glow, benches, bollards, and grounded red pines and zelkovas (est, approxFacade, approxDims).',
    build: buildIndustrialBizPlaza,
    makeBaseColl: (h) => [
      [-18.0, 12.0, -10.5, 4.0, +h.toFixed(2)],
      [12.0, 19.5, -9.5, 3.0, 12.0],
      [-14.0, -9.5, 7.5, 11.5, 5.5],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Regional Technopark, Biomedical & Industrial Sites (6/6/6)
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const TECHNOPARKS_RD_SITES = [
  {
    id: 'tech-seongnam-pangyo',
    variant: 'glass-rd',
    name: '성남 판교테크노밸리 광장',
    enName: 'Seongnam Pangyo Techno Valley Plaza',
    gu: '경기 성남시',
    enGu: 'Seongnam, Gyeonggi',
    lat: 37.40293,
    lon: 127.10558,
    scale: 1.05,
    ry: 0.15,
    tcLabel: '테크노파크 성남 판교테크노밸리 광장',
  },
  {
    id: 'tech-suwon-gwanggyo',
    variant: 'bio-hq',
    name: '수원 광교테크노밸리',
    enName: 'Suwon Gwanggyo Techno Valley',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.29313,
    lon: 127.04307,
    scale: 1.02,
    ry: 0.45,
    tcLabel: '바이오연구 수원 광교테크노밸리',
  },
  {
    id: 'tech-incheon-songdo-bio',
    variant: 'bio-hq',
    name: '인천 송도 바이오단지 광장',
    enName: 'Incheon Songdo Bio Cluster Plaza',
    gu: '인천 연수구',
    enGu: 'Yeonsu-gu, Incheon',
    lat: 37.3865,
    lon: 126.66,
    scale: 1.06,
    ry: -0.35,
    tcLabel: '바이오연구 인천 송도 바이오단지 광장',
  },
  {
    id: 'tech-daejeon-daedeok',
    variant: 'glass-rd',
    name: '대전 대덕연구개발특구 광장',
    enName: 'Daejeon Daedeok Innopolis Plaza',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.3822,
    lon: 127.3658,
    scale: 1.06,
    ry: 0.25,
    tcLabel: '테크노파크 대전 대덕연구개발특구 광장',
  },
  {
    id: 'tech-cheongju-osong-bio',
    variant: 'bio-hq',
    name: '청주 오송첨단의료복합단지',
    enName: 'Cheongju Osong Medical Innovation Complex',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.63176,
    lon: 127.32661,
    scale: 1.04,
    ry: 0.6,
    tcLabel: '바이오연구 청주 오송첨단의료복합단지',
  },
  {
    id: 'tech-cheongju-ochang',
    variant: 'glass-rd',
    name: '청주 오창과학산업단지',
    enName: 'Cheongju Ochang Science Industrial Complex',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.7165,
    lon: 127.4315,
    scale: 1.0,
    ry: -0.2,
    tcLabel: '테크노파크 청주 오창과학산업단지',
  },
  {
    id: 'tech-busan-centum',
    variant: 'glass-rd',
    name: '부산 센텀테크노파크',
    enName: 'Busan Centum Technopark',
    gu: '부산 해운대구',
    enGu: 'Haeundae-gu, Busan',
    lat: 35.1765,
    lon: 129.1252,
    scale: 1.04,
    ry: -0.4,
    tcLabel: '테크노파크 부산 센텀테크노파크',
  },
  {
    id: 'tech-daegu-technopolis',
    variant: 'ind-biz',
    name: '대구 테크노폴리스 광장',
    enName: 'Daegu Technopolis Plaza',
    gu: '대구 달성군',
    enGu: 'Dalseong, Daegu',
    lat: 35.69309,
    lon: 128.451,
    scale: 1.02,
    ry: 0.3,
    tcLabel: '국가산단 대구 테크노폴리스 광장',
  },
  {
    id: 'tech-ulsan-techno',
    variant: 'ind-biz',
    name: '울산 테크노산업단지',
    enName: 'Ulsan Techno Industrial Complex',
    gu: '울산 남구',
    enGu: 'Nam-gu, Ulsan',
    lat: 35.515,
    lon: 129.296,
    scale: 1.0,
    ry: 0.75,
    tcLabel: '국가산단 울산 테크노산업단지',
  },
  {
    id: 'tech-changwon-industrial',
    variant: 'ind-biz',
    name: '창원 국가산단 광장',
    enName: 'Changwon National Industrial Complex Plaza',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.20681,
    lon: 128.66105,
    scale: 1.05,
    ry: 0.1,
    tcLabel: '국가산단 창원 국가산단 광장',
  },
  {
    id: 'tech-gumi-industrial',
    variant: 'ind-biz',
    name: '구미 국가산단 광장',
    enName: 'Gumi National Industrial Complex Plaza',
    gu: '경북 구미시',
    enGu: 'Gumi, Gyeongbuk',
    lat: 36.14164,
    lon: 128.43986,
    scale: 1.04,
    ry: -0.25,
    tcLabel: '국가산단 구미 국가산단 광장',
  },
  {
    id: 'tech-pohang-technopark',
    variant: 'bio-hq',
    name: '포항 테크노파크',
    enName: 'Pohang Technopark',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.03618,
    lon: 129.31412,
    scale: 1.0,
    ry: 0.5,
    tcLabel: '바이오연구 포항 테크노파크',
  },
  {
    id: 'tech-jeonju-carbon',
    variant: 'ind-biz',
    name: '전주 탄소소재산단',
    enName: 'Jeonju Carbon Materials Industrial Complex',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8565,
    lon: 127.0762,
    scale: 0.98,
    ry: 0.85,
    tcLabel: '국가산단 전주 탄소소재산단',
  },
  {
    id: 'tech-chuncheon-bio',
    variant: 'bio-hq',
    name: '춘천 바이오산업진흥원',
    enName: 'Chuncheon Bioindustry Foundation',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8925,
    lon: 127.7525,
    scale: 0.96,
    ry: -0.6,
    tcLabel: '바이오연구 춘천 바이오산업진흥원',
  },
  {
    id: 'tech-wonju-medtech',
    variant: 'bio-hq',
    name: '원주 의료기기테크노밸리',
    enName: 'Wonju Medical Industry Technovalley',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.37155,
    lon: 127.87362,
    scale: 0.98,
    ry: 0.35,
    tcLabel: '바이오연구 원주 의료기기테크노밸리',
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
  const ownIds = new Set(TECHNOPARKS_RD_SITES.map(s => s.id));
  const ownNames = new Set(TECHNOPARKS_RD_SITES.map(s => s.name));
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
  for (const s of TECHNOPARKS_RD_SITES) {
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
      category: 'technopark-rd',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/technoparks-rd.json');
  const catalogDoc = {
    catalog: 'reusable-kr-technoparks-rd',
    batch: 'reusable-kr-technoparks-rd',
    testFile: 'tests/reusable-kr-technoparks-rd.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-technoparks-rd] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-technoparks-rd] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/technoparks-rd.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
