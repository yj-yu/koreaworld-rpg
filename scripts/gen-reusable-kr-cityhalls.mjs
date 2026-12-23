// Generator for 3 reusable Korean Provincial Office & Regional City Hall + Civic Plaza GLB archetypes
// plus a declarative 20-site placement catalog (outside Seoul 25-gu chunks).
// Produces:
//   - public/models/heroes/shared-kr-cityhall-metro.glb
//   - public/models/heroes/shared-kr-cityhall-province.glb
//   - public/models/heroes/shared-kr-cityhall-municipal.glb
//   - contributions/assets/shared-kr-cityhall-{metro,province,municipal}.json
//   - scripts/regional-landmarks/reusable/cityhalls.json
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
  addStrut,
  addBlob,
  addPaljakRoof,
  addTerrainPlinthSkirt,
  getManifestOrigin,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_cityhalls';

// ============================================================================
// Shared Architectural Palette & Helpers (Strict 2-Draw-Call Matte + Glow)
// ============================================================================

const CIVIC_PAL = Object.freeze({
  graniteLight: '#c8c3b8',
  graniteMid: '#aba59a',
  graniteDark: '#737069',
  granitePlinth: '#5f5e59',
  plazaLight: '#cbc6bc',
  plazaMid: '#a7a299',
  plazaAxis: '#8c8880',
  limestoneLight: '#dfd9cc',
  limestoneMid: '#c6bfb0',
  limestoneWarm: '#d4cab6',
  limestoneDark: '#968f82',
  stoneSlate: '#4a535e',
  steelDark: '#2b333d',
  steelMid: '#55606e',
  steelSilver: '#cfd4da',
  canopyWhite: '#e4e6e8',
  civicNavy: '#1f3b5c',
  civicBlue: '#2c5985',
  civicBronze: '#59483b',
  glassDeep: '#1f364a',
  glassBlue: '#2b4d6b',
  glassTeal: '#284a5a',
  waterReflect: '#235163',
  waterDeep: '#193b49',
  waterJet: '#d6e6ef',
  lawnMid: '#4c6e35',
  lawnLight: '#608342',
  soilDark: '#4d463c',
  flagWhite: '#eceae4',
  flagBlue: '#28568a',
  flagCrimson: '#9c3234',
  flagGold: '#c99b3b',
  glowWarm: '#fce29e',
  glowAmber: '#f6c96c',
  glowCool: '#d6ecff',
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
 * Flush architectural curtain wall with spandrels, vertical mullions,
 * blue-tinted glass backing, and selective warm illuminated interior panels.
 */
function addCurtainWall(b, {
  x0, x1, y0, y1, z,
  face = '+z',
  bays = 6,
  floors = 4,
  mullionHex = CIVIC_PAL.steelDark,
  spandrelHex = CIVIC_PAL.limestoneMid,
  glassHex = CIVIC_PAL.glassBlue,
  glowHex = CIVIC_PAL.glowWarm,
  litMask = null,
  spandrelFrac = 0.24,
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

  // Base tinted glass plane
  pushQ(u0, y0, u1, y1, 0.05, glassHex, BUCKET.MATTE);

  // Per-floor spandrel strips and illuminated window bays
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    const spH = f === 0 ? 0.14 : floorH * spandrelFrac;
    const glassBot = fy0 + spH + 0.08;
    const glassTop = fy1 - 0.16;
    if (f > 0) {
      pushQ(u0, fy0, u1, fy0 + spH, 0.095, spandrelHex, BUCKET.MATTE);
    }
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : (f === 0 || (i + f) % 2 === 0);
      if (lit && glassTop > glassBot + 0.15) {
        const bu0 = u0 + i * bayW + 0.14;
        const bu1 = u0 + (i + 1) * bayW - 0.14;
        pushQ(bu0, glassBot, bu1, glassTop, 0.075, glowHex, BUCKET.GLOW);
      }
    }
  }

  // Crisp vertical mullions
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushQ(mu - 0.08, y0, mu + 0.08, y1, 0.115, mullionHex, BUCKET.MATTE);
  }
}

/**
 * Wide ceremonial granite staircase descending toward +Z (from zTop to zBot).
 */
function addCeremonialStairs(b, {
  x0, x1, zTop, zBot, yBot, yTop, steps = 5,
  stepHex = CIVIC_PAL.graniteLight,
  cheekHex = CIVIC_PAL.graniteMid,
  addGlow = true,
} = {}) {
  const depth = zBot - zTop;
  const rise = yTop - yBot;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sz1 = zBot - depth * f0;
    const sz0 = zTop;
    const hex = i % 2 === 0 ? stepHex : CIVIC_PAL.plazaLight;
    addBox(b, x0, x1, yBot, sy1, sz0, sz1, hex, BUCKET.MATTE);
    if (addGlow && (i === 0 || i === steps - 1)) {
      b.pushQuad(BUCKET.GLOW, [x0 + 0.3, sy1 - 0.07, sz1 + 0.02], [x1 - 0.3, sy1 - 0.07, sz1 + 0.02], [x1 - 0.3, sy1 - 0.01, sz1 + 0.02], [x0 + 0.3, sy1 - 0.01, sz1 + 0.02], CIVIC_PAL.glowWarm);
    }
  }
  // Stepped granite cheek walls flanking staircase
  for (const sx of [-1, 1]) {
    const cx0 = sx < 0 ? x0 - 0.65 : x1;
    const cx1 = sx < 0 ? x0 : x1 + 0.65;
    addBox(b, cx0, cx1, yBot, yTop + 0.24, zTop, zBot + 0.15, cheekHex, BUCKET.MATTE);
  }
}

/**
 * Ceremonial 3-flagpole granite plinth array with clean non-branded geometric banners.
 */
function addFlagpolePlinth(b, {
  cx = 0, cz = 0, y = 0,
  spacing = 2.0,
  heights = [10.6, 11.8, 10.6],
  flagColors = [CIVIC_PAL.flagBlue, CIVIC_PAL.flagWhite, CIVIC_PAL.flagCrimson],
} = {}) {
  const halfSpan = spacing + 1.05;
  addBox(b, cx - halfSpan, cx + halfSpan, y, y + 0.28, cz - 0.95, cz + 0.95, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, cx - halfSpan + 0.3, cx + halfSpan - 0.3, y + 0.28, y + 0.56, cz - 0.68, cz + 0.68, CIVIC_PAL.graniteLight, BUCKET.MATTE);
  const base = y + 0.56;
  for (let i = 0; i < 3; i++) {
    const px = cx + (i - 1) * spacing;
    const h = heights[i];
    addPolyFrustum(b, { cx: px, cz, y0: base, y1: base + h, r0: 0.09, r1: 0.045, sides: 5, hex: CIVIC_PAL.steelSilver });
    // Small brass finial ball at top
    addBox(b, px - 0.09, px + 0.09, base + h, base + h + 0.18, cz - 0.09, cz + 0.09, CIVIC_PAL.flagGold, BUCKET.MATTE);
    // Clean gently waving geometric flag banner (non-branded)
    const fyTop = base + h - 0.28;
    const fyBot = fyTop - 1.05;
    const fCol = flagColors[i];
    b.pushQuad(BUCKET.MATTE, [px + 0.06, fyBot, cz], [px + 1.55, fyBot + 0.08, cz + 0.18], [px + 1.55, fyTop + 0.04, cz + 0.18], [px + 0.06, fyTop, cz], fCol);
    if (i === 1) {
      // Subtle geometric red/blue horizontal center accent on middle white flag
      b.pushQuad(BUCKET.MATTE, [px + 0.58, fyBot + 0.34, cz + 0.09], [px + 1.02, fyBot + 0.36, cz + 0.14], [px + 1.02, fyTop - 0.34, cz + 0.14], [px + 0.58, fyTop - 0.34, cz + 0.09], CIVIC_PAL.flagCrimson);
    }
  }
}

/**
 * Clean granite-and-cedar civic plaza bench.
 */
function addCivicBench(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.95, -0.75, y, y + 0.42, -0.26, 0.26, CIVIC_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, 0.75, 0.95, y, y + 0.42, -0.26, 0.26, CIVIC_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -1.08, 1.08, y + 0.42, y + 0.50, -0.30, 0.30, PALETTE.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -1.06, 1.06, y + 0.62, y + 0.84, -0.30, -0.22, PALETTE.cedarDark, BUCKET.MATTE);
}

/**
 * Granite civic plaza lighting bollard.
 */
function addCivicBollard(b, { x = 0, z = 0, y = 0 } = {}) {
  addBox(b, x - 0.12, x + 0.12, y, y + 0.66, z - 0.12, z + 0.12, CIVIC_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addBox(b, x - 0.11, x + 0.11, y + 0.66, y + 0.78, z - 0.11, z + 0.11, CIVIC_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, x - 0.13, x + 0.13, y + 0.78, y + 0.86, z - 0.13, z + 0.13, CIVIC_PAL.graniteLight, BUCKET.MATTE);
}

/**
 * Lean sculpted zelkova / ginkgo plaza tree (~72 tris) keeping GLB budgets crisp.
 */
function addPlazaZelkova(b, { x = 0, z = 0, y = 0, scale = 0.9, seed = 1, autumn = false, planter = false } = {}) {
  const s = scale;
  let baseY = y;
  if (planter) {
    addBox(b, x - 1.1, x + 1.1, y, y + 0.34, z - 1.1, z + 1.1, CIVIC_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - 0.92, x + 0.92, y + 0.30, y + 0.36, z - 0.92, z + 0.92, CIVIC_PAL.soilDark, BUCKET.MATTE);
    baseY = y + 0.32;
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: baseY - 0.06, y1: baseY + 2.5 * s, r0: 0.28 * s, r1: 0.17 * s, sides: 5, hex: '#5a4e42' });
  const shadeHex = autumn ? PALETTE.ginkgoAutumnShade : PALETTE.zelkovaShade;
  const midHex = autumn ? PALETTE.ginkgoAutumnMid : PALETTE.zelkovaMid;
  const sunHex = autumn ? PALETTE.ginkgoAutumnSun : PALETTE.zelkovaSun;
  const lobes = [
    { dx: 0.0, dy: 4.6, dz: 0.0, rx: 2.15, ry: 1.32, rz: 2.10 },
    { dx: 1.05, dy: 3.7, dz: 0.45, rx: 1.48, ry: 0.95, rz: 1.45 },
    { dx: -1.02, dy: 3.75, dz: -0.40, rx: 1.44, ry: 0.92, rz: 1.40 },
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
      seed: seed + i * 31,
    });
  }
}

/**
 * Lean sculpted Korean red pine (sonamu, ~80 tris) with reddish leaning trunk and tiered flat needle pads.
 */
function addPlazaPine(b, { x = 0, z = 0, y = 0, scale = 0.95, leanX = 0.45, leanZ = 0.2, seed = 1 } = {}) {
  const s = scale;
  addStrut(b, [x, y - 0.05, z], [x + leanX * 0.55 * s, y + 2.1 * s, z + leanZ * 0.55 * s], 0.20 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, [x + leanX * 0.55 * s, y + 2.0 * s, z + leanZ * 0.55 * s], [x + leanX * s, y + 4.2 * s, z + leanZ * s], 0.13 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pads = [
    { dx: leanX * 0.95, dy: 4.55, dz: leanZ * 0.95, rx: 1.95, ry: 0.56, rz: 1.75 },
    { dx: leanX * 0.45 - 1.05, dy: 3.35, dz: leanZ * 0.45 + 0.55, rx: 1.55, ry: 0.48, rz: 1.40 },
    { dx: leanX * 0.65 + 1.05, dy: 3.75, dz: leanZ * 0.65 - 0.48, rx: 1.48, ry: 0.46, rz: 1.38 },
  ];
  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    addBlob(b, {
      x: x + p.dx * s,
      y: y + p.dy * s,
      z: z + p.dz * s,
      rx: p.rx * s,
      ry: p.ry * s,
      rz: p.rz * s,
      shadeHex: PALETTE.pineShade,
      midHex: PALETTE.pineMid,
      sunHex: PALETTE.pineSun,
      jit: 0.16,
      sub: 0,
      flattenBottom: 0.56,
      seed: seed + i * 37,
    });
  }
}

/**
 * Framed rectangular green lawn bed with low granite seating curb.
 */
function addLawnIsland(b, { x0, x1, z0, z1, y = 0.28, h = 0.24 } = {}) {
  addBox(b, x0, x1, y, y + h, z0, z1, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [x0 + 0.34, y + h + 0.02, z1 - 0.34], [x1 - 0.34, y + h + 0.02, z1 - 0.34], [x1 - 0.34, y + h + 0.02, z0 + 0.34], [x0 + 0.34, y + h + 0.02, z0 + 0.34], CIVIC_PAL.lawnMid);
}

// ============================================================================
// Archetype 1: shared-kr-cityhall-metro.glb
// Contemporary Korean Metropolitan City Hall & Civic Plaza (광역시청사 및 시민광장)
// Footprint: ~54 m x 36 m | Height: 38.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildCityHallMetro() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.14 },
    emissive: [0.84, 0.78, 0.56],
    seed: 20271,
  });

  // 1) Deep granite plaza plinth skirt (~54 m x 36 m, minY = -6.0 m) + civic plaza deck.
  addTerrainPlinthSkirt(b, {
    x0: -26.85, x1: 26.85, z0: -17.85, z1: 17.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b9b4a8', sideHex: '#6b6963', copingHex: '#969188',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.28;
  const yPodium = 1.48;
  addBox(b, -26.6, 26.6, 0.0, yDeck, -17.6, 17.6, CIVIC_PAL.plazaLight, BUCKET.MATTE);
  // Central ceremonial granite promenade axis & cross-banding
  b.pushQuad(BUCKET.MATTE, [-8.8, yDeck + 0.02, 17.3], [8.8, yDeck + 0.02, 17.3], [8.8, yDeck + 0.02, 6.8], [-8.8, yDeck + 0.02, 6.8], CIVIC_PAL.plazaMid);
  b.pushQuad(BUCKET.MATTE, [-4.2, yDeck + 0.03, 17.3], [4.2, yDeck + 0.03, 17.3], [4.2, yDeck + 0.03, 6.8], [-4.2, yDeck + 0.03, 6.8], CIVIC_PAL.plazaAxis);

  // Raised ceremonial granite podium supporting the main tower & council wing
  addBox(b, -25.2, 25.2, yDeck, yPodium, -16.0, 3.2, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -25.35, 25.35, yPodium - 0.16, yPodium + 0.02, -16.15, 3.35, CIVIC_PAL.graniteLight, BUCKET.MATTE);

  // Wide ceremonial granite entry stairs ascending to the civic podium
  addCeremonialStairs(b, {
    x0: -10.2, x1: 10.2,
    zTop: 3.1, zBot: 7.1,
    yBot: yDeck, yTop: yPodium,
    steps: 5,
    addGlow: true,
  });

  // 2) Tall Symmetrical Glass-and-Limestone Office Tower (x: -17.0..+17.0, z: -14.8..-2.2, h = 38.0 m).
  const yBaseTop = 7.8;
  const yTowerMain = 34.4;
  const yCrownTop = 38.0;

  // Main tower core volume
  addBox(b, -17.0, 17.0, yPodium, yBaseTop, -14.8, -2.2, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -16.8, 16.8, yBaseTop, yTowerMain, -14.8, -2.2, CIVIC_PAL.limestoneLight, BUCKET.MATTE);

  // Symmetrical monumental limestone outer frame piers / corner towers
  for (const sx of [-1, 1]) {
    const px0 = sx > 0 ? 12.6 : -17.15;
    const px1 = sx > 0 ? 17.15 : -12.6;
    addBox(b, px0, px1, yPodium, yTowerMain + 1.15, -15.0, -2.0, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
    // Crisp horizontal limestone stringcourse bands wrapping corner piers
    for (const sy of [13.2, 19.8, 26.4, 33.0]) {
      addBox(b, px0 - 0.14, px1 + 0.14, sy, sy + 0.36, -15.14, -1.86, CIVIC_PAL.graniteLight, BUCKET.MATTE);
    }
    // Side curtain-wall glass strips on upper tower flanks (above low wings)
    addCurtainWall(b, {
      x0: -12.4, x1: -4.6, y0: 13.6, y1: yTowerMain - 0.8, z: sx * 17.15,
      face: sx > 0 ? '+x' : '-x',
      bays: 3, floors: 6,
      spandrelHex: CIVIC_PAL.limestoneMid,
      litMask: (f, i) => f === 5 || (f + i) % 3 === 0,
    });
  }

  // Front (+Z) illuminated double-height civic lobby curtain wall + upper 8-floor symmetrical glass tower
  addCurtainWall(b, {
    x0: -12.4, x1: 12.4, y0: yPodium + 0.15, y1: yBaseTop - 0.35, z: -2.2,
    face: '+z', bays: 8, floors: 2,
    spandrelHex: CIVIC_PAL.civicNavy,
    litMask: () => true,
  });
  addCurtainWall(b, {
    x0: -12.4, x1: 12.4, y0: yBaseTop + 0.25, y1: yTowerMain - 0.6, z: -2.2,
    face: '+z', bays: 8, floors: 7,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: (f, i) => f === 6 || (f === 0 && i >= 2 && i <= 5) || (f % 2 === 1 && (i === 1 || i === 3 || i === 4 || i === 6)) || (f === 4 && (i === 2 || i === 5)),
  });

  // Symmetrical projecting central glass atrium & limestone sky-frame spine
  addBox(b, -5.6, 5.6, yPodium, yTowerMain + 0.8, -2.2, -0.75, CIVIC_PAL.stoneSlate, BUCKET.MATTE);
  addCurtainWall(b, {
    x0: -5.1, x1: 5.1, y0: yPodium + 0.12, y1: yBaseTop - 0.3, z: -0.75,
    face: '+z', bays: 4, floors: 2,
    spandrelHex: CIVIC_PAL.civicNavy,
    litMask: () => true,
  });
  addCurtainWall(b, {
    x0: -5.1, x1: 5.1, y0: yBaseTop + 0.25, y1: yTowerMain - 0.5, z: -0.75,
    face: '+z', bays: 4, floors: 7,
    spandrelHex: CIVIC_PAL.civicNavy,
    glassHex: CIVIC_PAL.glassDeep,
    litMask: (f, i) => f === 6 || f === 0 || (f % 2 === 0 && (i === 1 || i === 2)),
  });

  // Rear (-Z) symmetrical office curtain wall so tower reads richly from 360 degrees
  addCurtainWall(b, {
    x0: -12.2, x1: 12.2, y0: yBaseTop + 0.4, y1: yTowerMain - 0.8, z: -14.8,
    face: '-z', bays: 6, floors: 7,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: (f, i) => f === 6 || (f + i) % 3 === 1,
  });

  // Monumental rooftop sky-portal crown & louvered mechanical penthouse reaching exact 38.0 m
  addBox(b, -17.35, 17.35, yTowerMain, yTowerMain + 1.15, -15.1, -0.6, CIVIC_PAL.civicNavy, BUCKET.MATTE);
  addBox(b, -13.6, 13.6, yTowerMain + 1.15, 37.35, -13.0, -3.2, CIVIC_PAL.stoneSlate, BUCKET.MATTE);
  addBox(b, -14.4, 14.4, 37.35, yCrownTop, -13.5, -2.5, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  // Subtle illuminated sky-gallery & crown accent bands
  b.pushQuad(BUCKET.GLOW, [-12.2, 35.85, -3.16], [12.2, 35.85, -3.16], [12.2, 36.85, -3.16], [-12.2, 36.85, -3.16], CIVIC_PAL.glowCool);
  b.pushQuad(BUCKET.GLOW, [12.2, 35.85, -13.04], [-12.2, 35.85, -13.04], [-12.2, 36.85, -13.04], [12.2, 36.85, -13.04], CIVIC_PAL.glowCool);

  // 3) Grand Entry Portico Canopy (x: -11.4..+11.4, z: -0.75..+3.5) with Tall Granite Piers.
  addBox(b, -11.4, 11.4, 6.25, 7.15, -0.75, 3.55, CIVIC_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -11.55, 11.55, 6.30, 7.25, 3.35, 3.72, CIVIC_PAL.civicNavy, BUCKET.MATTE);
  // Illuminated civic header bar (abstract geometric light strip, zero brands)
  b.pushQuad(BUCKET.GLOW, [-8.6, 6.55, 3.75], [8.6, 6.55, 3.75], [8.6, 7.02, 3.75], [-8.6, 7.02, 3.75], CIVIC_PAL.glowWarm);
  // Warm soffit ceiling light under entry canopy
  b.pushQuad(BUCKET.GLOW, [-9.0, 6.22, -0.2], [9.0, 6.22, -0.2], [9.0, 6.22, 2.8], [-9.0, 6.22, 2.8], CIVIC_PAL.glowWarm);
  for (const px of [-9.6, -4.4, 4.4, 9.6]) {
    addPolyFrustum(b, { cx: px, cz: 2.95, y0: yPodium, y1: 6.26, r0: 0.42, r1: 0.36, sides: 6, hex: CIVIC_PAL.limestoneWarm });
  }

  // 4) Low Civic Council Wing (시의회동, East flank: x = 17.0..24.8, z = -12.6..+3.0, h = 12.6 m).
  const yCouncilTop = 12.6;
  addBox(b, 17.0, 24.8, yPodium, yCouncilTop, -12.6, 2.6, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, 16.9, 25.0, yCouncilTop - 0.7, yCouncilTop + 0.45, -12.8, 2.8, CIVIC_PAL.civicNavy, BUCKET.MATTE);
  // Front council assembly hall glass bay (+Z) & side colonnade window elevation (+X)
  addCurtainWall(b, {
    x0: 17.8, x1: 24.0, y0: yPodium + 0.35, y1: yCouncilTop - 1.1, z: 2.6,
    face: '+z', bays: 3, floors: 3,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: (f) => f === 0 || f === 1,
  });
  addCurtainWall(b, {
    x0: -11.2, x1: 1.4, y0: yPodium + 0.45, y1: yCouncilTop - 1.1, z: 24.8,
    face: '+x', bays: 5, floors: 3,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: (f, i) => f === 0 || (f === 1 && i >= 1 && i <= 3),
  });
  // Rooftop council garden parapet border
  b.pushQuad(BUCKET.MATTE, [17.8, yCouncilTop + 0.47, 1.8], [24.0, yCouncilTop + 0.47, 1.8], [24.0, yCouncilTop + 0.47, -11.8], [17.8, yCouncilTop + 0.47, -11.8], CIVIC_PAL.lawnMid);

  // Matching Low Citizen Service Annex on West flank (x = -24.8..-17.0, z = -13.0..-1.6, h = 9.8 m)
  const yAnnexTop = 9.8;
  addBox(b, -24.8, -17.0, yPodium, yAnnexTop, -13.0, -1.6, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, -25.0, -16.9, yAnnexTop - 0.65, yAnnexTop + 0.35, -13.2, -1.4, CIVIC_PAL.stoneSlate, BUCKET.MATTE);
  addCurtainWall(b, {
    x0: -24.0, x1: -17.8, y0: yPodium + 0.3, y1: yAnnexTop - 0.95, z: -1.6,
    face: '+z', bays: 3, floors: 2,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: () => true,
  });
  addCurtainWall(b, {
    x0: -11.6, x1: -2.8, y0: yPodium + 0.4, y1: yAnnexTop - 0.95, z: -24.8,
    face: '-x', bays: 4, floors: 2,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: (f) => f === 0,
  });

  // 5) Civic Plaza Forecourt: Flagpoles, Green Lawn Islands, Benches, Bollards & Zelkova/Pine Trees.
  addFlagpolePlinth(b, { cx: -14.8, cz: 11.8, y: yDeck, spacing: 2.0, heights: [11.2, 12.6, 11.2] });

  // Manicured green lawn plaza islands flanking the ceremonial stone promenade
  addLawnIsland(b, { x0: -25.0, x1: -12.0, z0: 4.4, z1: 9.2, y: yDeck, h: 0.24 });
  addLawnIsland(b, { x0: 12.0, x1: 25.0, z0: 6.4, z1: 15.2, y: yDeck, h: 0.24 });
  addLawnIsland(b, { x0: -25.0, x1: -19.2, z0: 10.6, z1: 15.4, y: yDeck, h: 0.24 });

  // Civic plaza benches & warm illuminated bollards along the promenade
  for (const [bx, bz, ry] of [
    [-11.2, 14.8, 0],
    [11.2, 14.8, 0],
    [15.4, 5.4, 0],
    [19.4, 5.4, 0],
  ]) {
    addCivicBench(b, { x: bx, z: bz, y: yDeck, ry });
  }
  for (const bx of [-8.4, -4.4, 4.4, 8.4]) {
    addCivicBollard(b, { x: bx, z: 16.2, y: yDeck });
    addCivicBollard(b, { x: bx, z: 9.4, y: yDeck });
  }

  // Sculpted zelkova and Korean pine trees on the green lawn islands
  addPlazaZelkova(b, { x: -21.8, z: 6.8, y: yDeck + 0.24, scale: 0.92, seed: 101 });
  addPlazaZelkova(b, { x: 21.6, z: 12.6, y: yDeck + 0.24, scale: 0.95, seed: 137 });
  addPlazaPine(b, { x: -22.2, z: 13.0, y: yDeck + 0.24, scale: 0.92, leanX: 0.55, leanZ: 0.2, seed: 173 });
  addPlazaPine(b, { x: 15.8, z: 9.6, y: yDeck + 0.24, scale: 0.88, leanX: -0.5, leanZ: 0.25, seed: 211 });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-cityhall-province.glb
// Dignified Korean Provincial Government Complex & Plaza (도청사 및 도민광장)
// Footprint: ~56 m x 36 m | Height: 22.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildCityHallProvince() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.64, metal: 0.08 },
    emissive: [0.88, 0.74, 0.44],
    seed: 20272,
  });

  // 1) Deep granite podium skirt (~56 m x 36 m, minY = -6.0 m) + broad provincial plaza.
  addTerrainPlinthSkirt(b, {
    x0: -27.85, x1: 27.85, z0: -17.85, z1: 17.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#bab5a9', sideHex: '#6c6a64', copingHex: '#99948b',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.30;
  const yPodium = 1.70;
  addBox(b, -27.6, 27.6, 0.0, yDeck, -17.6, 17.6, CIVIC_PAL.plazaLight, BUCKET.MATTE);
  // Central ceremonial stone axis around reflecting fountain
  b.pushQuad(BUCKET.MATTE, [-10.5, yDeck + 0.02, 17.2], [10.5, yDeck + 0.02, 17.2], [10.5, yDeck + 0.02, 4.2], [-10.5, yDeck + 0.02, 4.2], CIVIC_PAL.plazaMid);

  // Elevated ceremonial granite terrace podium supporting the U-shaped provincial complex
  addBox(b, -25.8, 25.8, yDeck, yPodium, -16.0, 4.4, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -26.0, 26.0, yPodium - 0.18, yPodium + 0.02, -16.2, 4.6, CIVIC_PAL.graniteLight, BUCKET.MATTE);

  // Grand ceremonial civic staircase ascending to the central courtyard podium
  addCeremonialStairs(b, {
    x0: -9.2, x1: 9.2,
    zTop: 4.3, zBot: 7.9,
    yBot: yDeck, yTop: yPodium,
    steps: 6,
    addGlow: true,
  });

  // 2) Symmetrical Stone-Clad 4-Story Provincial Complex (Main Hall + East/West Forecourt Wings).
  const yMainWall = 13.8;
  const yWingWall = 12.6;

  // Main rear-central stone hall (x: -24.6..+24.6, z: -14.8..-3.2)
  addBox(b, -24.6, 24.6, yPodium, yPodium + 1.1, -14.8, -3.2, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -24.6, 24.6, yPodium + 1.1, yMainWall, -14.8, -3.2, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);

  // Projecting symmetrical East & West administrative wings framing the central ceremonial forecourt
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? 14.4 : -24.6;
    const wx1 = sx > 0 ? 24.6 : -14.4;
    addBox(b, wx0, wx1, yPodium, yPodium + 1.1, -3.2, 3.6, CIVIC_PAL.graniteDark, BUCKET.MATTE);
    addBox(b, wx0, wx1, yPodium + 1.1, yWingWall, -3.2, 3.6, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
    // Horizontal stone stringcourse & cornice trim on wing pavilions
    addBox(b, wx0 - 0.18, wx1 + 0.18, 6.2, 6.52, -3.35, 3.78, CIVIC_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, wx0 - 0.25, wx1 + 0.25, yWingWall - 0.45, yWingWall + 0.15, -3.45, 3.85, CIVIC_PAL.graniteMid, BUCKET.MATTE);

    // Front (+Z) glazed wing elevation with warm facade lighting
    addCurtainWall(b, {
      x0: wx0 + 1.1, x1: wx1 - 1.1, y0: yPodium + 1.1, y1: yWingWall - 0.85, z: 3.6,
      face: '+z', bays: 4, floors: 3,
      mullionHex: CIVIC_PAL.civicBronze,
      spandrelHex: CIVIC_PAL.limestoneMid,
      glassHex: CIVIC_PAL.glassDeep,
      litMask: (f, i) => f === 0 || i === 1 || i === 2,
    });
    // Outer flank (+X / -X) continuous administrative window wall
    addCurtainWall(b, {
      x0: -13.2, x1: 2.2, y0: yPodium + 1.1, y1: yWingWall - 0.9, z: sx * 24.6,
      face: sx > 0 ? '+x' : '-x', bays: 6, floors: 3,
      mullionHex: CIVIC_PAL.civicBronze,
      spandrelHex: CIVIC_PAL.limestoneMid,
      glassHex: CIVIC_PAL.glassDeep,
      litMask: (f, i) => f === 0 || (f + i) % 2 === 0,
    });
  }

  // Central monumental granite colonnade portico along main facade (x: -12.6..+12.6, z: -3.2..-0.4)
  addBox(b, -12.8, 12.8, 6.35, 7.15, -3.2, -0.25, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-11.4, 6.32, -2.8], [11.4, 6.32, -2.8], [11.4, 6.32, -0.5], [-11.4, 6.32, -0.5], CIVIC_PAL.glowWarm);
  for (const px of [-11.4, -7.2, -3.0, 3.0, 7.2, 11.4]) {
    addPolyFrustum(b, { cx: px, cz: -0.85, y0: yPodium, y1: 6.36, r0: 0.42, r1: 0.36, sides: 6, hex: CIVIC_PAL.limestoneLight });
  }
  // Central facade glazed curtain wall (lobby + upper ceremonial floors) & rear elevation
  addCurtainWall(b, {
    x0: -13.2, x1: 13.2, y0: yPodium + 0.15, y1: 6.2, z: -3.2,
    face: '+z', bays: 6, floors: 1,
    mullionHex: CIVIC_PAL.civicBronze,
    spandrelHex: CIVIC_PAL.limestoneMid,
    litMask: () => true,
  });
  addCurtainWall(b, {
    x0: -13.4, x1: 13.4, y0: 7.25, y1: yMainWall - 0.65, z: -3.2,
    face: '+z', bays: 8, floors: 2,
    mullionHex: CIVIC_PAL.civicBronze,
    spandrelHex: CIVIC_PAL.limestoneMid,
    glassHex: CIVIC_PAL.glassDeep,
    litMask: (f, i) => f === 0 || (i >= 2 && i <= 5),
  });
  addCurtainWall(b, {
    x0: -21.0, x1: 21.0, y0: yPodium + 1.2, y1: yMainWall - 0.9, z: -14.8,
    face: '-z', bays: 8, floors: 3,
    mullionHex: CIVIC_PAL.civicBronze,
    spandrelHex: CIVIC_PAL.limestoneMid,
    glassHex: CIVIC_PAL.glassDeep,
    litMask: (f, i) => f === 0 || (f === 1 && i % 2 === 1),
  });

  // 3) Stately Dark-Giwa Neo-Hanok Hipped Roof Pavilion at Center (exact apex y = 22.0 m) + Wing Giwa Roofs.
  // Traditional-modern clerestory attic beneath the central paljak roof
  addBox(b, -13.8, 13.8, yMainWall, 16.55, -13.2, -4.4, CIVIC_PAL.civicBronze, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-12.2, 14.45, -4.36], [12.2, 14.45, -4.36], [12.2, 15.85, -4.36], [-12.2, 15.85, -4.36], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [12.2, 14.45, -13.24], [-12.2, 14.45, -13.24], [-12.2, 15.85, -13.24], [12.2, 15.85, -13.24], CIVIC_PAL.glowWarm);

  // Monumental central dark-giwa paljak-jibung hipped-and-gable pavilion roof with warm eave glow
  addPaljakRoof(b, {
    cx: 0, cz: -8.8,
    eaveX: 16.8, eaveZ: 6.8,
    ridgeX: 10.4,
    eaveH: 16.15, ridgeH: 21.05, topH: 22.0,
    ridgeLift: 0.44, eaveLift: 0.56,
    xSegs: 6, zSegs: 3,
    addGlow: true,
    glowHex: CIVIC_PAL.glowWarm,
    gableHex: CIVIC_PAL.limestoneLight,
    tileHexA: '#2d333c', tileHexB: '#373e48',
  });

  // Symmetrical secondary dark-giwa hipped roofs crowning East & West projecting wing pavilions
  for (const sx of [-1, 1]) {
    addPaljakRoof(b, {
      cx: sx * 19.5, cz: -2.6,
      eaveX: 7.4, eaveZ: 6.2,
      ridgeX: 4.0,
      eaveH: 12.45, ridgeH: 15.35, topH: 15.95,
      ridgeLift: 0.24, eaveLift: 0.34,
      xSegs: 4, zSegs: 2,
      rot90: true,
      addGlow: true,
      glowHex: CIVIC_PAL.glowAmber,
      gableHex: CIVIC_PAL.limestoneLight,
      tileHexA: '#2e343d', tileHexB: '#383f49',
    });
  }

  // 4) Plaza Reflecting Fountain centered on the Provincial Square (z = 10.0..15.4, strict 2-draw-call).
  const fZ0 = 10.0, fZ1 = 15.2, fX0 = -7.2, fX1 = 7.2;
  addBox(b, fX0, fX1, yDeck, yDeck + 0.46, fZ0, fZ1, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  // Reflective dark-teal water surface + deep central basin accent (MATTE bucket keeps drawCalls === 2)
  b.pushQuad(BUCKET.MATTE, [fX0 + 0.45, yDeck + 0.48, fZ1 - 0.45], [fX1 - 0.45, yDeck + 0.48, fZ1 - 0.45], [fX1 - 0.45, yDeck + 0.48, fZ0 + 0.45], [fX0 + 0.45, yDeck + 0.48, fZ0 + 0.45], CIVIC_PAL.waterReflect);
  b.pushQuad(BUCKET.MATTE, [fX0 + 1.6, yDeck + 0.50, fZ1 - 1.2], [fX1 - 1.6, yDeck + 0.50, fZ1 - 1.2], [fX1 - 1.6, yDeck + 0.50, fZ0 + 1.2], [fX0 + 1.6, yDeck + 0.50, fZ0 + 1.2], CIVIC_PAL.waterDeep);
  // Illuminated warm submerged rim accent along front and rear fountain edges
  b.pushQuad(BUCKET.GLOW, [fX0 + 0.8, yDeck + 0.49, fZ1 - 0.55], [fX1 - 0.8, yDeck + 0.49, fZ1 - 0.55], [fX1 - 0.8, yDeck + 0.49, fZ1 - 0.72], [fX0 + 0.8, yDeck + 0.49, fZ1 - 0.72], CIVIC_PAL.glowCool);
  b.pushQuad(BUCKET.GLOW, [fX0 + 0.8, yDeck + 0.49, fZ0 + 0.72], [fX1 - 0.8, yDeck + 0.49, fZ0 + 0.72], [fX1 - 0.8, yDeck + 0.49, fZ0 + 0.55], [fX0 + 0.8, yDeck + 0.49, fZ0 + 0.55], CIVIC_PAL.glowCool);
  // Sculpted granite fountain plinths + 3 gentle rising water jet plumes
  for (const [jx, jh] of [[-3.2, 1.55], [0.0, 2.25], [3.2, 1.55]]) {
    addBox(b, jx - 0.48, jx + 0.48, yDeck + 0.46, yDeck + 0.82, 12.15, 13.05, CIVIC_PAL.graniteLight, BUCKET.MATTE);
    addPolyFrustum(b, { cx: jx, cz: 12.6, y0: yDeck + 0.80, y1: yDeck + 0.80 + jh, r0: 0.14, r1: 0.24, sides: 5, hex: CIVIC_PAL.waterJet });
  }

  // 5) Ceremonial Flagpoles, Civic Monument Stele & Pine Garden Groves flanking the Provincial Plaza.
  addFlagpolePlinth(b, { cx: -11.6, cz: 12.4, y: yDeck, spacing: 1.8, heights: [10.4, 11.6, 10.4] });
  // Balancing provincial civic granite stele monument on East side of reflecting fountain
  addBox(b, 9.8, 13.4, yDeck, yDeck + 0.42, 11.4, 13.6, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 10.7, 12.5, yDeck + 0.42, yDeck + 3.25, 12.1, 12.9, CIVIC_PAL.graniteLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [10.85, yDeck + 1.2, 12.93], [12.35, yDeck + 1.2, 12.93], [12.35, yDeck + 2.85, 12.93], [10.85, yDeck + 2.85, 12.93], CIVIC_PAL.glowWarm);

  // Pine garden groves on West and East plaza lawns
  addLawnIsland(b, { x0: -26.2, x1: -15.4, z0: 5.6, z1: 16.0, y: yDeck, h: 0.26 });
  addLawnIsland(b, { x0: 15.4, x1: 26.2, z0: 5.6, z1: 16.0, y: yDeck, h: 0.26 });

  const pineSpecs = [
    { x: -23.0, z: 8.6, scale: 1.02, leanX: 0.65, leanZ: 0.25, seed: 301 },
    { x: -18.4, z: 13.2, scale: 0.90, leanX: 0.45, leanZ: -0.30, seed: 337 },
    { x: -23.6, z: 14.0, scale: 0.82, leanX: -0.40, leanZ: 0.35, seed: 379 },
    { x: 23.0, z: 8.6, scale: 1.02, leanX: -0.65, leanZ: 0.25, seed: 401 },
    { x: 18.4, z: 13.2, scale: 0.90, leanX: -0.45, leanZ: -0.30, seed: 433 },
    { x: 23.6, z: 14.0, scale: 0.82, leanX: 0.40, leanZ: 0.35, seed: 467 },
  ];
  for (const p of pineSpecs) {
    addPlazaPine(b, { ...p, y: yDeck + 0.26 });
  }

  for (const bx of [-10.2, -5.2, 5.2, 10.2]) {
    addCivicBollard(b, { x: bx, z: 16.4, y: yDeck });
  }
  addCivicBench(b, { x: -12.6, z: 8.8, y: yDeck, ry: 0 });
  addCivicBench(b, { x: 12.6, z: 8.8, y: yDeck, ry: 0 });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-cityhall-municipal.glb
// Clean Mid-Rise Korean Municipal City Hall & Open Plaza (주요 시군청사 및 열린광장)
// Footprint: ~44 m x 30 m | Height: 20.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildCityHallMunicipal() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.84, 0.78, 0.54],
    seed: 20273,
  });

  // 1) Deep granite base skirt (~44 m x 30 m, minY = -6.0 m) + open citizen plaza.
  addTerrainPlinthSkirt(b, {
    x0: -21.85, x1: 21.85, z0: -14.85, z1: 14.85,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#bcb7ac', sideHex: '#6f6e68', copingHex: '#98948b',
    batter: 0.35, courses: 2,
  });
  const yDeck = 0.26;
  const yPodium = 1.06;
  addBox(b, -21.6, 21.6, 0.0, yDeck, -14.6, 14.6, CIVIC_PAL.plazaLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-7.8, yDeck + 0.02, 14.2], [7.8, yDeck + 0.02, 14.2], [7.8, yDeck + 0.02, 6.2], [-7.8, yDeck + 0.02, 6.2], CIVIC_PAL.plazaMid);

  // Raised granite entrance terrace & wide plaza steps
  addBox(b, -19.8, 19.8, yDeck, yPodium, -13.4, 4.4, CIVIC_PAL.graniteMid, BUCKET.MATTE);
  addCeremonialStairs(b, {
    x0: -10.2, x1: 10.2,
    zTop: 4.3, zBot: 6.7,
    yBot: yDeck, yTop: yPodium,
    steps: 4,
    addGlow: true,
  });

  // 2) Clean 5-Story Municipal City Hall with Horizontal Limestone Sun-Louvers & Blue Glass (h = 20.0 m).
  const yMainTop = 17.6;
  const yCrownTop = 20.0;
  addBox(b, -17.6, 17.6, yPodium, yPodium + 1.0, -12.6, -1.8, CIVIC_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -17.6, 17.6, yPodium + 1.0, yMainTop, -12.6, -1.8, CIVIC_PAL.limestoneLight, BUCKET.MATTE);

  // Solid warm-limestone stair & core end-blocks framing the glass-and-louver facade
  for (const sx of [-1, 1]) {
    const cx0 = sx > 0 ? 13.8 : -17.85;
    const cx1 = sx > 0 ? 17.85 : -13.8;
    addBox(b, cx0, cx1, yPodium, yMainTop + 0.55, -12.8, -1.6, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
    // Side glass ribbon windows
    addCurtainWall(b, {
      x0: -10.6, x1: -3.4, y0: yPodium + 1.2, y1: yMainTop - 1.1, z: sx * 17.85,
      face: sx > 0 ? '+x' : '-x', bays: 3, floors: 4,
      spandrelHex: CIVIC_PAL.limestoneMid,
      glassHex: CIVIC_PAL.glassBlue,
      litMask: (f, i) => f === 0 || (f + i) % 2 === 1,
    });
  }

  // Front (+Z) & Rear (-Z) blue-tinted curtain-wall glass elevations
  addCurtainWall(b, {
    x0: -13.6, x1: 13.6, y0: yPodium + 3.2, y1: yMainTop - 0.6, z: -1.8,
    face: '+z', bays: 8, floors: 4,
    mullionHex: CIVIC_PAL.steelDark,
    spandrelHex: CIVIC_PAL.civicBlue,
    glassHex: CIVIC_PAL.glassBlue,
    litMask: (f, i) => f === 0 || (f === 3 && i >= 2 && i <= 5) || ((f + i) % 2 === 0),
  });
  addCurtainWall(b, {
    x0: -13.6, x1: 13.6, y0: yPodium + 1.2, y1: yMainTop - 0.8, z: -12.6,
    face: '-z', bays: 7, floors: 4,
    mullionHex: CIVIC_PAL.steelDark,
    spandrelHex: CIVIC_PAL.limestoneMid,
    glassHex: CIVIC_PAL.glassBlue,
    litMask: (f, i) => f === 0 || (f + i) % 3 === 0,
  });

  // Signature crisp horizontal limestone sun-louvers (brise-soleil ledges) wrapping every floor
  for (const ly of [4.45, 7.65, 10.85, 14.05, 17.25]) {
    addBox(b, -14.1, 14.1, ly, ly + 0.34, -1.85, -1.22, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
    addBox(b, -14.1, 14.1, ly, ly + 0.28, -13.05, -12.55, CIVIC_PAL.limestoneMid, BUCKET.MATTE);
  }
  // Slender vertical limestone shading fins subdividing front louver elevation
  for (const fx of [-10.2, -3.4, 3.4, 10.2]) {
    addBox(b, fx - 0.14, fx + 0.14, 4.45, yMainTop + 0.1, -1.85, -1.25, CIVIC_PAL.limestoneWarm, BUCKET.MATTE);
  }

  // Clean rooftop architectural cornice frame & recessed penthouse reaching exact 20.0 m
  addBox(b, -18.0, 18.0, yMainTop, yMainTop + 0.65, -12.9, -1.5, CIVIC_PAL.civicNavy, BUCKET.MATTE);
  addBox(b, -10.8, 10.8, yMainTop + 0.65, 19.55, -10.6, -4.0, CIVIC_PAL.stoneSlate, BUCKET.MATTE);
  addBox(b, -11.4, 11.4, 19.55, yCrownTop, -11.0, -3.6, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.6, 18.55, -3.96], [9.6, 18.55, -3.96], [9.6, 19.25, -3.96], [-9.6, 19.25, -3.96], CIVIC_PAL.glowCool);

  // 3) Protruding Citizen Service Lobby & Illuminated Entry Canopy (민원실 로비).
  addBox(b, -8.8, 8.8, yPodium, 5.75, -1.8, 2.3, CIVIC_PAL.limestoneLight, BUCKET.MATTE);
  addCurtainWall(b, {
    x0: -8.3, x1: 8.3, y0: yPodium + 0.12, y1: 5.35, z: 2.3,
    face: '+z', bays: 6, floors: 1,
    mullionHex: CIVIC_PAL.steelDark,
    glassHex: CIVIC_PAL.glassBlue,
    litMask: () => true,
  });
  for (const sx of [-1, 1]) {
    addCurtainWall(b, {
      x0: -1.4, x1: 1.9, y0: yPodium + 0.15, y1: 5.35, z: sx * 8.8,
      face: sx > 0 ? '+x' : '-x', bays: 2, floors: 1,
      litMask: () => true,
    });
  }
  // Wide cantilevered entrance canopy projecting over the plaza steps
  addBox(b, -10.6, 10.6, 4.72, 5.32, 2.1, 4.95, CIVIC_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -10.72, 10.72, 4.76, 5.38, 4.78, 5.06, CIVIC_PAL.civicBlue, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-8.0, 4.90, 5.09], [8.0, 4.90, 5.09], [8.0, 5.26, 5.09], [-8.0, 5.26, 5.09], CIVIC_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-8.4, 4.69, 2.5], [8.4, 4.69, 2.5], [8.4, 4.69, 4.5], [-8.4, 4.69, 4.5], CIVIC_PAL.glowWarm);
  for (const cx of [-9.4, -4.0, 4.0, 9.4]) {
    addPolyFrustum(b, { cx, cz: 4.55, y0: yPodium, y1: 4.74, r0: 0.24, r1: 0.20, sides: 6, hex: CIVIC_PAL.steelDark });
  }

  // 4) Open Civic Plaza (열린광장): Flagpoles, Flanking Lawn Strips, Benches, Bollards & Avenue Trees.
  addFlagpolePlinth(b, { cx: -11.4, cz: 11.4, y: yDeck, spacing: 1.75, heights: [9.8, 11.0, 9.8] });

  addLawnIsland(b, { x0: -20.4, x1: -15.2, z0: 4.8, z1: 13.0, y: yDeck, h: 0.22 });
  addLawnIsland(b, { x0: 15.2, x1: 20.4, z0: 4.8, z1: 13.0, y: yDeck, h: 0.22 });

  for (const [bx, bz, ry] of [
    [9.4, 11.2, 0],
    [12.8, 11.2, 0],
    [-11.8, 7.6, 0],
    [11.8, 7.6, 0],
  ]) {
    addCivicBench(b, { x: bx, z: bz, y: yDeck, ry });
  }
  for (const bx of [-7.4, -3.6, 3.6, 7.4]) {
    addCivicBollard(b, { x: bx, z: 13.6, y: yDeck });
  }

  for (const [tx, tz, sc, sd, aut] of [
    [-17.8, 7.2, 0.86, 501, false],
    [17.8, 7.2, 0.86, 523, false],
    [-17.8, 11.6, 0.80, 547, true],
    [17.8, 11.6, 0.80, 577, true],
  ]) {
    addPlazaZelkova(b, { x: tx, z: tz, y: yDeck + 0.22, scale: sc, seed: sd, autumn: aut });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Walkable Collision Generators
// ============================================================================

const ARCHETYPES = {
  metro: {
    id: 'shared-kr-cityhall-metro',
    prefix: 'shared_kr_cityhall_metro',
    name: 'Korean Metropolitan City Hall and Civic Plaza (한국 광역시청사 및 시민광장)',
    origin: [129.0750, 35.1798],
    notes: 'Original reusable procedural GLB of a contemporary Korean metropolitan city hall and civic plaza, generated by scripts/gen-reusable-kr-cityhalls.mjs and reused across major metropolitan city halls and provincial urban government centers in scripts/regional-landmarks/reusable/cityhalls.json. Features a 6.0 m deep granite plaza skirt, symmetrical glass-and-limestone office tower with illuminated civic lobby and upper office window bands, low civic council wing and citizen annex, ceremonial entry stairs and portico canopy, flagpoles on granite plinths, green lawn islands, benches, bollards, and zelkova and pine trees (est, approxFacade, approxDims).',
    build: buildCityHallMetro,
    makeBaseColl: baseH => [
      // Main symmetrical glass-and-limestone office tower (front civic plaza and stairs remain walkable)
      [-17.15, 17.15, -15.0, -0.75, +baseH.toFixed(2)],
      // East low civic council wing
      [17.0, 25.0, -12.8, 2.8, 13.1],
      // West low citizen service annex
      [-25.0, -17.0, -13.2, -1.4, 10.2],
    ],
  },
  province: {
    id: 'shared-kr-cityhall-province',
    prefix: 'shared_kr_cityhall_province',
    name: 'Korean Provincial Government Complex and Plaza (한국 도청사 및 도민광장)',
    origin: [128.5056, 36.5760],
    notes: 'Original reusable procedural GLB of a dignified Korean provincial government complex and civic plaza, generated by scripts/gen-reusable-kr-cityhalls.mjs and reused across provincial government offices in scripts/regional-landmarks/reusable/cityhalls.json. Features a 6.0 m deep granite podium skirt, symmetrical stone-clad administrative wings crowned with a central dark-giwa neo-hanok hipped roof pavilion and flanking wing roofs, grand civic staircase, plaza reflecting fountain, flagpoles on granite plinths, warm evening facade and eave lighting, and pine garden groves (est, approxFacade, approxDims).',
    build: buildCityHallProvince,
    makeBaseColl: baseH => [
      // Central stone-clad administrative hall under central neo-hanok giwa pavilion
      [-24.6, 24.6, -14.8, -3.2, +baseH.toFixed(2)],
      // West projecting wing pavilion
      [-24.6, -14.4, -3.2, 3.6, 16.0],
      // East projecting wing pavilion
      [14.4, 24.6, -3.2, 3.6, 16.0],
    ],
  },
  municipal: {
    id: 'shared-kr-cityhall-municipal',
    prefix: 'shared_kr_cityhall_municipal',
    name: 'Korean Municipal City Hall and Open Plaza (한국 주요 시군청사 및 열린광장)',
    origin: [127.0286, 37.2636],
    notes: 'Original reusable procedural GLB of a clean mid-rise Korean municipal city hall and open plaza, generated by scripts/gen-reusable-kr-cityhalls.mjs and reused across major regional municipal city halls in scripts/regional-landmarks/reusable/cityhalls.json. Features a 6.0 m deep granite base skirt, 5-story municipal office facade with horizontal limestone sun-louvers and blue-tinted curtain-wall glass, protruding citizen service lobby and illuminated canopy, wide granite plaza steps, flagpoles, benches, bollards, and manicured avenue trees (est, approxFacade, approxDims).',
    build: buildCityHallMunicipal,
    makeBaseColl: baseH => [
      // Main 5-story municipal city hall building
      [-17.85, 17.85, -12.8, -1.6, +baseH.toFixed(2)],
      // Protruding citizen service lobby vestibule
      [-8.8, 8.8, -1.6, 2.3, 5.8],
    ],
  },
};

// ============================================================================
// 19 Major Regional Provincial Offices & City Halls (Outside Seoul 25-gu)
// ============================================================================

const CITYHALL_SITES = [
  {
    id: 'civic-busan-city-hall',
    variant: 'metro',
    name: '부산광역시청',
    enName: 'Busan Metropolitan City Hall',
    gu: '부산 연제구',
    enGu: 'Yeonje-gu, Busan',
    lat: 35.1798,
    lon: 129.0750,
    ry: 0.12,
    scale: 1.05,
  },
  {
    id: 'civic-daegu-city-hall',
    variant: 'metro',
    name: '대구광역시청 산격청사',
    enName: 'Daegu Metropolitan City Hall Sangyeok',
    gu: '대구 북구',
    enGu: 'Buk-gu, Daegu',
    lat: 35.8924,
    lon: 128.6015,
    ry: -0.22,
    scale: 1.00,
  },
  {
    id: 'civic-incheon-city-hall',
    variant: 'metro',
    name: '인천광역시청',
    enName: 'Incheon Metropolitan City Hall',
    gu: '인천 남동구',
    enGu: 'Namdong-gu, Incheon',
    lat: 37.4563,
    lon: 126.7052,
    ry: 0.04,
    scale: 1.04,
  },
  // Gwangju City Hall has its own model: scripts/gen-civic-gwangju-city-hall.mjs
  {
    id: 'civic-daejeon-city-hall',
    variant: 'metro',
    name: '대전광역시청',
    enName: 'Daejeon Metropolitan City Hall',
    gu: '대전 서구',
    enGu: 'Seo-gu, Daejeon',
    lat: 36.3504,
    lon: 127.3845,
    ry: 0.0,
    scale: 1.04,
  },
  {
    id: 'civic-ulsan-city-hall',
    variant: 'metro',
    name: '울산광역시청',
    enName: 'Ulsan Metropolitan City Hall',
    gu: '울산 남구',
    enGu: 'Nam-gu, Ulsan',
    lat: 35.5396,
    lon: 129.3115,
    ry: 0.36,
    scale: 1.00,
  },
  {
    id: 'civic-sejong-city-hall',
    variant: 'metro',
    name: '세종특별자치시청',
    enName: 'Sejong City Hall',
    gu: '세종특별자치시',
    enGu: 'Sejong Special Self-Governing City',
    lat: 36.4801,
    lon: 127.2890,
    ry: -0.18,
    scale: 1.00,
  },
  {
    id: 'civic-gyeonggi-office',
    variant: 'metro',
    name: '경기도청 광교청사',
    enName: 'Gyeonggi Provincial Government Gwanggyo',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2894,
    lon: 127.0535,
    ry: 0.44,
    scale: 1.06,
  },
  {
    id: 'civic-gangwon-office',
    variant: 'province',
    name: '강원특별자치도청',
    enName: 'Gangwon Provincial Government',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8854,
    lon: 127.7298,
    ry: 0.28,
    scale: 0.98,
  },
  {
    id: 'civic-chungbuk-office',
    variant: 'province',
    name: '충청북도청',
    enName: 'Chungbuk Provincial Government',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6357,
    lon: 127.4914,
    ry: -0.14,
    scale: 0.98,
  },
  {
    id: 'civic-chungnam-office',
    variant: 'province',
    name: '충청남도청 내포청사',
    enName: 'Chungnam Provincial Government Naepo',
    gu: '충남 홍성군',
    enGu: 'Hongseong, Chungnam',
    lat: 36.6588,
    lon: 126.6728,
    ry: 0.52,
    scale: 1.04,
  },
  {
    id: 'civic-jeonbuk-office',
    variant: 'province',
    name: '전북특별자치도청',
    enName: 'Jeonbuk Provincial Government',
    gu: '전북 전주시',
    enGu: 'Jeonju, Jeonbuk',
    lat: 35.8204,
    lon: 127.1088,
    ry: -0.35,
    scale: 1.02,
  },
  {
    id: 'civic-jeonnam-office',
    variant: 'province',
    name: '전라남도청 남악청사',
    enName: 'Jeonnam Provincial Government Namak',
    gu: '전남 무안군',
    enGu: 'Muan, Jeonnam',
    lat: 34.8161,
    lon: 126.4629,
    ry: 0.16,
    scale: 1.04,
  },
  {
    id: 'civic-gyeongbuk-office',
    variant: 'province',
    name: '경상북도청 안동청사',
    enName: 'Gyeongbuk Provincial Government Andong',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5760,
    lon: 128.5056,
    ry: 0.08,
    scale: 1.06,
  },
  {
    id: 'civic-gyeongnam-office',
    variant: 'province',
    name: '경상남도청',
    enName: 'Gyeongnam Provincial Government',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2383,
    lon: 128.6924,
    ry: -0.42,
    scale: 1.02,
  },
  {
    id: 'civic-jeju-office',
    variant: 'province',
    name: '제주특별자치도청',
    enName: 'Jeju Provincial Government',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.4890,
    lon: 126.4983,
    ry: 0.64,
    scale: 0.98,
  },
  {
    id: 'civic-suwon-city-hall',
    variant: 'municipal',
    name: '수원특례시청',
    enName: 'Suwon Special City Hall',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2636,
    lon: 127.0286,
    ry: -0.10,
    scale: 1.04,
  },
  {
    id: 'civic-changwon-city-hall',
    variant: 'municipal',
    name: '창원특례시청',
    enName: 'Changwon Special City Hall',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2280,
    lon: 128.6811,
    ry: 0.24,
    scale: 1.04,
  },
  {
    id: 'civic-cheonan-city-hall',
    variant: 'municipal',
    name: '천안시청',
    enName: 'Cheonan City Hall',
    gu: '충남 천안시',
    enGu: 'Cheonan, Chungnam',
    lat: 36.8151,
    lon: 127.1139,
    ry: -0.58,
    scale: 1.02,
  },
  {
    id: 'civic-pohang-city-hall',
    variant: 'municipal',
    name: '포항시청',
    enName: 'Pohang City Hall',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0190,
    lon: 129.3435,
    ry: 0.32,
    scale: 1.00,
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
 * onto the adjacent civic plaza.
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
  const ownIds = new Set(CITYHALL_SITES.map(s => s.id));
  const ownNames = new Set(CITYHALL_SITES.map(s => s.name));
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
  for (const s of CITYHALL_SITES) {
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, 250);
    resolvedSites.push({ ...s, lat: res.lat, lon: res.lon, nearestDist: res.nearestDist, nearestId: res.nearestId, nudgedM: res.nudgedM });
  }

  // 3) Sample real Terrarium DEM elevations for all 20 resolved sites in one batch call.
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
    const exclusionRadius = 26;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'cityhall',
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
        emissiveNight: 1.25,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, 28, `청사 ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/cityhalls.json');
  const catalogDoc = {
    catalog: 'reusable-kr-cityhalls',
    batch: 'reusable-kr-cityhalls',
    testFile: 'tests/reusable-kr-cityhalls.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-cityhalls] Generated 3 reusable Korean city hall archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-cityhalls] Wrote declarative catalog with ${landmarks.length} regional city halls to scripts/regional-landmarks/reusable/cityhalls.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
