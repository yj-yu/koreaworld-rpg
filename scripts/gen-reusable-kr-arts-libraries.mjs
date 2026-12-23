// Generator for 3 reusable Korean Regional Arts Center, Representative Public Library,
// and Culture Hall GLB archetypes plus a declarative 20-site placement catalog
// (all strictly outside Seoul 25-gu chunks).
// Produces:
//   - public/models/heroes/shared-kr-arts-center.glb
//   - public/models/heroes/shared-kr-public-library.glb
//   - public/models/heroes/shared-kr-culture-hall.glb
//   - contributions/assets/shared-kr-{arts-center,public-library,culture-hall}.json
//   - scripts/regional-landmarks/reusable/arts-libraries.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_arts_libraries';
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Shared Architectural Palette & Helpers (Strict 2-Draw-Call Matte + Glow)
// ============================================================================

const ARTS_PAL = Object.freeze({
  graniteLight: '#cbc5b9',
  graniteMid: '#aea79b',
  graniteDark: '#726f68',
  granitePlinth: '#5d5b56',
  plazaLight: '#cfc9be',
  plazaMid: '#aba59a',
  plazaAccent: '#8e8980',
  limestoneLight: '#e3ddd0',
  limestoneWarm: '#d6ccb8',
  limestoneMid: '#c4bca9',
  limestoneDark: '#968f82',
  slateLight: '#58626e',
  slateMid: '#3f4852',
  slateDark: '#2a313a',
  terracottaLight: '#b9694d',
  terracottaMid: '#a0553c',
  terracottaDark: '#7f412d',
  timberLight: '#c89259',
  timberMid: '#a87442',
  timberDark: '#7a512d',
  bronzeDark: '#3f352d',
  bronzeMid: '#685748',
  bronzeGold: '#b89454',
  steelSilver: '#cfd4da',
  canopyWhite: '#e6e4de',
  roofSlate: '#353c45',
  roofEdge: '#4f5761',
  glassDeep: '#1d3244',
  glassBlue: '#2a4a66',
  glassWarm: '#34495c',
  waterReflect: '#224c5d',
  lawnMid: '#4f7138',
  lawnLight: '#658847',
  soilDark: '#4c453b',
  bannerCrimson: '#96343a',
  bannerNavy: '#26446b',
  bannerOchre: '#b88535',
  glowWarm: '#fce09a',
  glowAmber: '#f5c465',
  glowSoft: '#ffefc2',
  glowCool: '#d8edff',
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
 * tinted glass backing, and selective warm illuminated interior panels.
 */
function addCurtainWall(b, {
  u0, u1, y0, y1, coord,
  face = '+z',
  bays = 6,
  floors = 2,
  mullionHex = ARTS_PAL.bronzeDark,
  spandrelHex = ARTS_PAL.limestoneMid,
  glassHex = ARTS_PAL.glassBlue,
  glowHex = ARTS_PAL.glowWarm,
  litMask = null,
  spandrelFrac = 0.20,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const spanU = u1 - u0;
  const spanY = y1 - y0;
  const bayW = spanU / bays;
  const floorH = spanY / floors;

  const pt = (u, vy, d) => isZ ? [u, vy, coord + sign * d] : [coord + sign * d, vy, u];
  const pushQ = (ua, va, ub, vb, d, hex, bucket) => {
    const p0 = pt(ua, va, d);
    const p1 = pt(ub, va, d);
    const p2 = pt(ub, vb, d);
    const p3 = pt(ua, vb, d);
    if ((isZ && sign > 0) || (!isZ && sign < 0)) b.pushQuad(bucket, p0, p1, p2, p3, hex);
    else b.pushQuad(bucket, p1, p0, p3, p2, hex);
  };

  // Base tinted glass plane
  pushQ(u0, y0, u1, y1, 0.04, glassHex, BUCKET.MATTE);

  // Per-floor spandrel bands and illuminated interior glazing
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    const spH = f === 0 ? 0.14 : floorH * spandrelFrac;
    const glassBot = fy0 + spH + 0.08;
    const glassTop = fy1 - 0.14;
    if (f > 0) {
      pushQ(u0, fy0, u1, fy0 + spH, 0.09, spandrelHex, BUCKET.MATTE);
    }
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : (f === 0 || (i + f) % 2 === 0);
      if (lit && glassTop > glassBot + 0.14) {
        const bu0 = u0 + i * bayW + 0.14;
        const bu1 = u0 + (i + 1) * bayW - 0.14;
        pushQ(bu0, glassBot, bu1, glassTop, 0.07, glowHex, BUCKET.GLOW);
      }
    }
  }

  // Crisp vertical mullions
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushQ(mu - 0.07, y0, mu + 0.07, y1, 0.11, mullionHex, BUCKET.MATTE);
  }
}

/**
 * Rhythmic vertical timber or bronze sunshade louver fins projecting cleanly in front of glazing.
 */
function addVerticalLouvers(b, {
  u0, u1, y0, y1, coord,
  face = '+z',
  count = 12,
  depth = 0.42,
  thick = 0.10,
  hex = ARTS_PAL.timberLight,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const u = u0 + t * (u1 - u0);
    if (isZ) {
      const za = sign > 0 ? coord + 0.08 : coord - 0.08 - depth;
      const zb = sign > 0 ? coord + 0.08 + depth : coord - 0.08;
      addBox(b, u - thick * 0.5, u + thick * 0.5, y0, y1, za, zb, hex, BUCKET.MATTE, { top: false });
    } else {
      const xa = sign > 0 ? coord + 0.08 : coord - 0.08 - depth;
      const xb = sign > 0 ? coord + 0.08 + depth : coord - 0.08;
      addBox(b, xa, xb, y0, y1, u - thick * 0.5, u + thick * 0.5, hex, BUCKET.MATTE, { top: false });
    }
  }
}

/**
 * Wide ceremonial granite approach stairs descending toward +Z (from zTop to zBot).
 */
function addGrandStairs(b, {
  x0, x1, zTop, zBot, yBot, yTop, steps = 5,
  stepHex = ARTS_PAL.graniteLight,
  cheekHex = ARTS_PAL.graniteMid,
  addGlow = true,
} = {}) {
  const depth = zBot - zTop;
  const rise = yTop - yBot;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sz1 = zBot - depth * f0;
    const hex = i % 2 === 0 ? stepHex : ARTS_PAL.plazaLight;
    addBox(b, x0, x1, yBot, sy1, zTop, sz1, hex, BUCKET.MATTE);
    if (addGlow && (i === 0 || i === steps - 1)) {
      b.pushQuad(
        BUCKET.GLOW,
        [x0 + 0.35, sy1 - 0.07, sz1 + 0.02],
        [x1 - 0.35, sy1 - 0.07, sz1 + 0.02],
        [x1 - 0.35, sy1 - 0.01, sz1 + 0.02],
        [x0 + 0.35, sy1 - 0.01, sz1 + 0.02],
        ARTS_PAL.glowWarm
      );
    }
  }
  for (const sx of [-1, 1]) {
    const cx0 = sx < 0 ? x0 - 0.65 : x1;
    const cx1 = sx < 0 ? x0 : x1 + 0.65;
    addBox(b, cx0, cx1, yBot, yTop + 0.22, zTop, zBot + 0.14, cheekHex, BUCKET.MATTE);
  }
}

/**
 * Granite-and-timber cultural plaza bench.
 */
function addPlazaBench(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.92, -0.74, y, y + 0.42, -0.26, 0.26, ARTS_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, 0.74, 0.92, y, y + 0.42, -0.26, 0.26, ARTS_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -1.06, 1.06, y + 0.42, y + 0.50, -0.30, 0.30, ARTS_PAL.timberLight, BUCKET.MATTE);
  addLocalBox(b, xf, -1.04, 1.04, y + 0.62, y + 0.84, -0.30, -0.22, ARTS_PAL.timberDark, BUCKET.MATTE);
}

/**
 * Warm illuminated cultural plaza bollard.
 */
function addPlazaBollard(b, { x = 0, z = 0, y = 0 } = {}) {
  addBox(b, x - 0.11, x + 0.11, y, y + 0.64, z - 0.11, z + 0.11, ARTS_PAL.bronzeDark, BUCKET.MATTE, { top: false });
  addBox(b, x - 0.10, x + 0.10, y + 0.64, y + 0.76, z - 0.10, z + 0.10, ARTS_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, x - 0.12, x + 0.12, y + 0.76, y + 0.84, z - 0.12, z + 0.12, ARTS_PAL.graniteLight, BUCKET.MATTE);
}

/**
 * Lean sculpted zelkova / autumn ginkgo plaza tree (~72 tris) keeping GLB budgets crisp.
 */
function addPlazaZelkova(b, { x = 0, z = 0, y = 0, scale = 0.9, seed = 1, autumn = false, planter = false } = {}) {
  const s = scale;
  let baseY = y;
  if (planter) {
    addBox(b, x - 1.08, x + 1.08, y, y + 0.34, z - 1.08, z + 1.08, ARTS_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - 0.90, x + 0.90, y + 0.30, y + 0.36, z - 0.90, z + 0.90, ARTS_PAL.soilDark, BUCKET.MATTE);
    baseY = y + 0.32;
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: baseY - 0.06, y1: baseY + 2.45 * s, r0: 0.27 * s, r1: 0.16 * s, sides: 5, hex: '#5a4e42' });
  const shadeHex = autumn ? PALETTE.ginkgoAutumnShade : PALETTE.zelkovaShade;
  const midHex = autumn ? PALETTE.ginkgoAutumnMid : PALETTE.zelkovaMid;
  const sunHex = autumn ? PALETTE.ginkgoAutumnSun : PALETTE.zelkovaSun;
  const lobes = [
    { dx: 0.0, dy: 4.5, dz: 0.0, rx: 2.1, ry: 1.3, rz: 2.05 },
    { dx: 1.02, dy: 3.65, dz: 0.42, rx: 1.44, ry: 0.92, rz: 1.42 },
    { dx: -1.0, dy: 3.7, dz: -0.38, rx: 1.4, ry: 0.9, rz: 1.38 },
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
 * Lean sculpted Korean red pine (sonamu, ~80 tris) for cultural courtyards.
 */
function addPlazaPine(b, { x = 0, z = 0, y = 0, scale = 0.92, leanX = 0.42, leanZ = 0.18, seed = 1 } = {}) {
  const s = scale;
  addStrut(b, [x, y - 0.05, z], [x + leanX * 0.55 * s, y + 2.0 * s, z + leanZ * 0.55 * s], 0.19 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, [x + leanX * 0.55 * s, y + 1.9 * s, z + leanZ * 0.55 * s], [x + leanX * s, y + 4.0 * s, z + leanZ * s], 0.13 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pads = [
    { dx: leanX * 0.95, dy: 4.4, dz: leanZ * 0.95, rx: 1.9, ry: 0.54, rz: 1.7 },
    { dx: leanX * 0.45 - 1.0, dy: 3.25, dz: leanZ * 0.45 + 0.52, rx: 1.5, ry: 0.46, rz: 1.36 },
    { dx: leanX * 0.65 + 1.0, dy: 3.65, dz: leanZ * 0.65 - 0.46, rx: 1.44, ry: 0.44, rz: 1.34 },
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
 * Raised granite-curbed lawn bed.
 */
function addLawnBed(b, { x0, x1, z0, z1, y = 0.28, h = 0.24 } = {}) {
  addBox(b, x0, x1, y, y + h, z0, z1, ARTS_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(
    BUCKET.MATTE,
    [x0 + 0.30, y + h + 0.02, z1 - 0.30],
    [x1 - 0.30, y + h + 0.02, z1 - 0.30],
    [x1 - 0.30, y + h + 0.02, z0 + 0.30],
    [x0 + 0.30, y + h + 0.02, z0 + 0.30],
    ARTS_PAL.lawnMid
  );
}

/**
 * Performance banner pylon with abstract non-branded vertical concert banner and edge glow strip.
 */
function addBannerPylon(b, { x, z, y, height = 7.4, bannerHex = ARTS_PAL.bannerCrimson } = {}) {
  addBox(b, x - 0.42, x + 0.42, y, y + 0.36, z - 0.42, z + 0.42, ARTS_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, x - 0.14, x + 0.14, y + 0.36, y + height, z - 0.14, z + 0.14, ARTS_PAL.slateDark, BUCKET.MATTE);
  // Top and bottom steel cross arms holding the vertical banner
  addBox(b, x - 0.95, x + 0.95, y + height - 0.45, y + height - 0.33, z - 0.06, z + 0.06, ARTS_PAL.steelSilver, BUCKET.MATTE);
  addBox(b, x - 0.95, x + 0.95, y + 1.85, y + 1.97, z - 0.06, z + 0.06, ARTS_PAL.steelSilver, BUCKET.MATTE);
  // Abstract dual-tone concert banner panel (double-sided matte)
  b.pushQuad(
    BUCKET.MATTE,
    [x - 0.78, y + 2.0, z + 0.02],
    [x + 0.78, y + 2.0, z + 0.02],
    [x + 0.78, y + height - 0.48, z + 0.02],
    [x - 0.78, y + height - 0.48, z + 0.02],
    bannerHex
  );
  // Glowing vertical edge strips flanking banner
  b.pushQuad(
    BUCKET.GLOW,
    [x - 0.88, y + 2.1, z + 0.04],
    [x - 0.80, y + 2.1, z + 0.04],
    [x - 0.80, y + height - 0.56, z + 0.04],
    [x - 0.88, y + height - 0.56, z + 0.04],
    ARTS_PAL.glowWarm
  );
  b.pushQuad(
    BUCKET.GLOW,
    [x + 0.80, y + 2.1, z + 0.04],
    [x + 0.88, y + 2.1, z + 0.04],
    [x + 0.88, y + height - 0.56, z + 0.04],
    [x + 0.80, y + height - 0.56, z + 0.04],
    ARTS_PAL.glowWarm
  );
}

// ============================================================================
// Archetype 1: shared-kr-arts-center.glb
// Monumental Korean Metropolitan Arts Center (광역 문화예술회관)
// Target Dims: ~50 m x 34 m x 18.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildArtsCenter() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.14 },
    emissive: [0.88, 0.74, 0.48],
    seed: 31011,
  });

  // 1) Deep granite plinth skirt (~50.3 m x 34.3 m, minY = -6.0 m) + grand approach plaza
  addTerrainPlinthSkirt(b, {
    x0: -24.75, x1: 24.75, z0: -16.75, z1: 16.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b8b2a6', sideHex: '#696660', copingHex: '#948f85',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.28;
  const yPodium = 1.65;
  addBox(b, -24.5, 24.5, 0.0, yDeck, -16.5, 16.5, ARTS_PAL.plazaLight, BUCKET.MATTE);
  // Central granite ceremonial carpet leading from plaza edge to grand steps
  b.pushQuad(BUCKET.MATTE, [-10.5, yDeck + 0.02, 16.2], [10.5, yDeck + 0.02, 16.2], [10.5, yDeck + 0.02, 10.6], [-10.5, yDeck + 0.02, 10.6], ARTS_PAL.plazaMid);
  b.pushQuad(BUCKET.MATTE, [-5.2, yDeck + 0.03, 16.2], [5.2, yDeck + 0.03, 16.2], [5.2, yDeck + 0.03, 10.6], [-5.2, yDeck + 0.03, 10.6], ARTS_PAL.plazaAccent);

  // Raised performance hall granite podium
  addBox(b, -23.4, 23.4, yDeck, yPodium, -15.4, 7.6, ARTS_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -23.55, 23.55, yPodium - 0.16, yPodium + 0.02, -15.55, 7.75, ARTS_PAL.graniteLight, BUCKET.MATTE);

  // Grand approach staircase ascending toward the colonnaded portico
  addGrandStairs(b, {
    x0: -11.4, x1: 11.4,
    zTop: 7.5, zBot: 11.8,
    yBot: yDeck, yTop: yPodium,
    steps: 6,
    addGlow: true,
  });

  // Flanking shallow reflecting basins along the front plaza (BUCKET.MATTE keeps strict 2 draws)
  for (const sx of [-1, 1]) {
    const bx0 = sx < 0 ? -21.8 : 13.0;
    const bx1 = sx < 0 ? -13.0 : 21.8;
    addBox(b, bx0, bx1, yDeck, yDeck + 0.34, 9.2, 14.4, ARTS_PAL.graniteDark, BUCKET.MATTE);
    b.pushQuad(
      BUCKET.MATTE,
      [bx0 + 0.35, yDeck + 0.36, 14.05],
      [bx1 - 0.35, yDeck + 0.36, 14.05],
      [bx1 - 0.35, yDeck + 0.36, 9.55],
      [bx0 + 0.35, yDeck + 0.36, 9.55],
      ARTS_PAL.waterReflect
    );
  }

  // 2) Main Auditorium Drum / Concert Hall Volume (x: -17.2..17.2, z: -10.4..2.8, y: 1.65..13.8)
  const yAudTop = 13.8;
  const yFlyTop = 18.5;
  addBox(b, -17.2, 17.2, yPodium, yAudTop, -10.4, 2.8, ARTS_PAL.limestoneLight, BUCKET.MATTE);
  // Stepped acoustic parapet cornice around auditorium roof
  addBox(b, -17.55, 17.55, yAudTop - 0.65, yAudTop + 0.22, -10.75, 3.05, ARTS_PAL.slateMid, BUCKET.MATTE);
  addBox(b, -17.4, 17.4, yAudTop + 0.22, yAudTop + 0.50, -10.6, 2.9, ARTS_PAL.limestoneWarm, BUCKET.MATTE);

  // Rhythmic vertical limestone acoustic pilasters along the upper front wall above portico
  for (let i = 0; i < 9; i++) {
    const px = -15.2 + i * 3.8;
    addBox(b, px - 0.26, px + 0.26, 10.8, yAudTop - 0.6, 2.75, 3.25, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  }
  // Subtle illuminated frieze band under auditorium front cornice
  b.pushQuad(BUCKET.GLOW, [-15.8, yAudTop - 1.15, 2.86], [15.8, yAudTop - 1.15, 2.86], [15.8, yAudTop - 0.72, 2.86], [-15.8, yAudTop - 0.72, 2.86], ARTS_PAL.glowWarm);

  // 3) Tall Fly-Tower Stagehouse rising behind the auditorium (x: -11.6..11.6, z: -14.8..-4.2, exact top = 18.5 m)
  addBox(b, -11.6, 11.6, yPodium, yFlyTop - 0.45, -14.8, -4.2, ARTS_PAL.slateMid, BUCKET.MATTE);
  // Architectural limestone corner piers framing the stagehouse fly-tower
  for (const sx of [-1, 1]) {
    const fx0 = sx < 0 ? -11.85 : 9.4;
    const fx1 = sx < 0 ? -9.4 : 11.85;
    addBox(b, fx0, fx1, yAudTop - 0.5, yFlyTop - 0.2, -15.05, -4.0, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  }
  // Acoustic steel louver bands & recessed crown around the fly-tower
  addBox(b, -9.2, 9.2, 15.1, 16.4, -14.92, -4.1, ARTS_PAL.slateDark, BUCKET.MATTE);
  addBox(b, -12.0, 12.0, yFlyTop - 0.45, yFlyTop, -15.15, -3.9, ARTS_PAL.limestoneLight, BUCKET.MATTE);
  // Warm architectural crown uplight strips on front (+Z) and rear (-Z) of fly-tower
  b.pushQuad(BUCKET.GLOW, [-9.0, yFlyTop - 0.86, -4.16], [9.0, yFlyTop - 0.86, -4.16], [9.0, yFlyTop - 0.54, -4.16], [-9.0, yFlyTop - 0.54, -4.16], ARTS_PAL.glowAmber);
  b.pushQuad(BUCKET.GLOW, [9.0, yFlyTop - 0.86, -14.84], [-9.0, yFlyTop - 0.86, -14.84], [-9.0, yFlyTop - 0.54, -14.84], [9.0, yFlyTop - 0.54, -14.84], ARTS_PAL.glowAmber);
  // Rear (-Z) stagehouse loading canopy & acoustic service wall
  addBox(b, -8.5, 8.5, 5.2, 5.85, -16.1, -14.8, ARTS_PAL.slateDark, BUCKET.MATTE);
  for (const sx of [-6.8, 0, 6.8]) {
    addBox(b, sx - 0.22, sx + 0.22, yPodium, 5.25, -15.9, -15.5, ARTS_PAL.slateLight, BUCKET.MATTE);
  }

  // 4) Flanking Sculptural Stone/Slate Acoustic Side Wings (x: -22.6..-17.2 and 17.2..22.6, z: -10.5..1.5, y: 1.65..9.8)
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -22.6 : 17.2;
    const wx1 = sx < 0 ? -17.2 : 22.6;
    const outerX = sx < 0 ? -22.6 : 22.6;
    const sideFace = sx < 0 ? '-x' : '+x';
    addBox(b, wx0, wx1, yPodium, 9.6, -10.5, 1.5, ARTS_PAL.slateLight, BUCKET.MATTE);
    addBox(b, wx0 - 0.2, wx1 + 0.2, 9.55, 9.95, -10.7, 1.7, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
    // Side gallery curtain wall + vertical stone acoustic fins
    addCurtainWall(b, {
      u0: -8.6, u1: -0.6, y0: yPodium + 0.8, y1: 8.4, coord: outerX,
      face: sideFace, bays: 4, floors: 2,
      spandrelHex: ARTS_PAL.slateMid,
      litMask: (f, i) => f === 0 || i === 1 || i === 2,
    });
    // Projecting sculptural stone ribs on front (+Z) edge of side wings
    for (let k = 0; k < 3; k++) {
      const rx = sx < 0 ? -21.6 + k * 1.8 : 18.0 + k * 1.8;
      addBox(b, rx - 0.22, rx + 0.22, yPodium, 9.55, 1.45, 2.05, ARTS_PAL.limestoneLight, BUCKET.MATTE);
    }
  }

  // 5) Colonnaded Double-Height Glazed Foyer (x: -15.8..15.8, y: 1.65..10.35, z: 2.8)
  addCurtainWall(b, {
    u0: -15.6, u1: 15.6, y0: yPodium + 0.12, y1: 10.3, coord: 2.8,
    face: '+z', bays: 10, floors: 2,
    mullionHex: ARTS_PAL.bronzeDark,
    spandrelHex: ARTS_PAL.bronzeMid,
    glassHex: ARTS_PAL.glassWarm,
    glowHex: ARTS_PAL.glowWarm,
    litMask: () => true,
    spandrelFrac: 0.14,
  });
  // Recessed vestibule entry frame at center foyer
  addBox(b, -5.6, 5.6, yPodium, 5.3, 2.8, 3.65, ARTS_PAL.bronzeDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-4.8, yPodium + 0.15, 3.68], [4.8, yPodium + 0.15, 3.68], [4.8, 4.95, 3.68], [-4.8, 4.95, 3.68], ARTS_PAL.glowSoft);

  // 6) Sweeping Cantilevered Portico Roof & 6 Monumental Colonnade Columns
  // Gently flared tapered portico roof slab projecting out to z = 8.4
  addTaperedBox(
    b,
    -19.6, 19.6, 2.5, 8.2,
    -20.6, 20.6, 2.4, 8.9,
    10.35, 11.45,
    ARTS_PAL.canopyWhite,
    true,
    BUCKET.MATTE
  );
  // Crisp bronze-slate fascia trim & glowing theatrical marquee light strip
  addBox(b, -20.7, 20.7, 10.85, 11.55, 8.65, 9.05, ARTS_PAL.slateDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-16.4, 11.02, 9.08], [16.4, 11.02, 9.08], [16.4, 11.38, 9.08], [-16.4, 11.38, 9.08], ARTS_PAL.glowWarm);
  // Warm illuminated soffit coffer bands under the sweeping cantilevered portico
  b.pushQuad(BUCKET.GLOW, [-17.2, 10.32, 3.6], [17.2, 10.32, 3.6], [17.2, 10.32, 7.2], [-17.2, 10.32, 7.2], ARTS_PAL.glowWarm);

  // 6 monumental colonnade columns supporting the cantilevered portico
  for (const cx of [-17.0, -10.2, -3.4, 3.4, 10.2, 17.0]) {
    addBox(b, cx - 0.62, cx + 0.62, yPodium, yPodium + 0.48, 6.48, 7.72, ARTS_PAL.graniteDark, BUCKET.MATTE);
    addPolyFrustum(b, {
      cx, cz: 7.1, y0: yPodium + 0.48, y1: 10.38,
      r0: 0.46, r1: 0.38, sides: 6,
      hex: ARTS_PAL.limestoneLight,
    });
  }

  // 7) Performance Banner Light Pylons, Benches, Bollards & Sculpted Plaza Trees
  addBannerPylon(b, { x: -16.8, z: 12.2, y: yDeck, height: 7.2, bannerHex: ARTS_PAL.bannerCrimson });
  addBannerPylon(b, { x: 16.8, z: 12.2, y: yDeck, height: 7.2, bannerHex: ARTS_PAL.bannerNavy });

  for (const bx of [-13.4, 13.4]) {
    addPlazaBench(b, { x: bx, z: 15.2, y: yDeck, ry: 0 });
  }
  for (const lx of [-10.8, -5.4, 5.4, 10.8]) {
    addPlazaBollard(b, { x: lx, z: 15.3, y: yDeck });
  }
  addPlazaZelkova(b, { x: -22.2, z: 14.2, y: yDeck, scale: 0.88, seed: 311, planter: true });
  addPlazaZelkova(b, { x: 22.2, z: 14.2, y: yDeck, scale: 0.90, seed: 317, autumn: true, planter: true });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-public-library.glb
// Contemporary Korean Representative Civic Library (현대식 대표 공공도서관)
// Target Dims: ~42 m x 28 m x 14.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildPublicLibrary() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.90, 0.78, 0.50],
    seed: 31022,
  });

  // 1) Deep granite plinth skirt (~42.3 m x 28.3 m, minY = -6.0 m) + landscaped reading terrace
  addTerrainPlinthSkirt(b, {
    x0: -20.75, x1: 20.75, z0: -13.75, z1: 13.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b8b2a6', sideHex: '#6c6962', copingHex: '#989388',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.28;
  const yPodium = 0.96;
  addBox(b, -20.5, 20.5, 0.0, yDeck, -13.5, 13.5, ARTS_PAL.plazaLight, BUCKET.MATTE);
  // Warm timber reading terrace decking on the front-west landscaped lawn zone
  addBox(b, -18.8, -7.8, yDeck, yDeck + 0.14, 5.4, 11.8, ARTS_PAL.timberMid, BUCKET.MATTE);
  // Central stone entry promenade leading to approach stairs
  b.pushQuad(BUCKET.MATTE, [-6.8, yDeck + 0.02, 13.2], [6.8, yDeck + 0.02, 13.2], [6.8, yDeck + 0.02, 7.6], [-6.8, yDeck + 0.02, 7.6], ARTS_PAL.plazaMid);

  // Raised library terrace podium
  addBox(b, -19.2, 19.2, yDeck, yPodium, -12.4, 5.2, ARTS_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -19.35, 19.35, yPodium - 0.14, yPodium + 0.02, -12.55, 5.35, ARTS_PAL.graniteLight, BUCKET.MATTE);

  // Wide gentle reading plaza steps
  addGrandStairs(b, {
    x0: -6.8, x1: 6.8,
    zTop: 5.1, zBot: 7.9,
    yBot: yDeck, yTop: yPodium,
    steps: 4,
    addGlow: true,
  });

  // Landscaped reading garden lawn beds on front terrace flanks
  addLawnBed(b, { x0: 8.2, x1: 18.8, z0: 6.2, z1: 12.2, y: yDeck, h: 0.28 });
  addLawnBed(b, { x0: -18.8, x1: -12.6, z0: 11.8, z1: 13.1, y: yDeck, h: 0.24 });

  // 2) Stepped Terraced Book-Stack Volumes
  // Tier 1 (1F-2F Main Reading Hall): x: -15.6..15.6, z: -11.6..2.4, y: 0.96..6.8
  const yT1 = 6.8;
  const yT2 = 10.6;
  const yTop = 14.0;
  addBox(b, -15.6, 15.6, yPodium, yT1, -11.6, 2.4, ARTS_PAL.limestoneLight, BUCKET.MATTE);
  // East ground reading annex wing (x: 15.6..18.0, z: -9.8..1.2, y: 0.96..6.8)
  addBox(b, 15.6, 18.0, yPodium, yT1, -9.8, 1.2, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, -16.0, 18.3, yT1 - 0.36, yT1 + 0.16, -11.9, 2.75, ARTS_PAL.canopyWhite, BUCKET.MATTE);

  // Front (+Z) double-height glazed reading hall with warm vertical timber-louver sunshades
  addCurtainWall(b, {
    u0: -14.8, u1: 14.8, y0: yPodium + 0.14, y1: yT1 - 0.4, coord: 2.4,
    face: '+z', bays: 10, floors: 2,
    mullionHex: ARTS_PAL.bronzeDark,
    spandrelHex: ARTS_PAL.timberDark,
    glassHex: ARTS_PAL.glassWarm,
    glowHex: ARTS_PAL.glowWarm,
    litMask: () => true,
    spandrelFrac: 0.16,
  });
  // Warm vertical timber louvers flanking the entry doors over the reading hall glazing
  addVerticalLouvers(b, {
    u0: -14.4, u1: -5.8, y0: yPodium + 0.3, y1: yT1 - 0.38, coord: 2.42,
    face: '+z', count: 10, depth: 0.42, thick: 0.11, hex: ARTS_PAL.timberLight,
  });
  addVerticalLouvers(b, {
    u0: 5.8, u1: 14.4, y0: yPodium + 0.3, y1: yT1 - 0.38, coord: 2.42,
    face: '+z', count: 10, depth: 0.42, thick: 0.11, hex: ARTS_PAL.timberLight,
  });

  // Side (+/-X) and rear (-Z) reading room glazing + louvers for 360-degree realism
  addCurtainWall(b, {
    u0: -9.8, u1: 0.6, y0: yPodium + 0.5, y1: yT1 - 0.45, coord: -15.6,
    face: '-x', bays: 4, floors: 2,
    spandrelHex: ARTS_PAL.timberDark,
    litMask: (f, i) => f === 0 || i % 2 === 0,
  });
  addCurtainWall(b, {
    u0: -8.6, u1: 0.0, y0: yPodium + 0.5, y1: yT1 - 0.45, coord: 18.0,
    face: '+x', bays: 3, floors: 2,
    spandrelHex: ARTS_PAL.timberDark,
    litMask: () => true,
  });
  addCurtainWall(b, {
    u0: -13.6, u1: 13.6, y0: yPodium + 0.6, y1: yT1 - 0.45, coord: -11.6,
    face: '-z', bays: 8, floors: 2,
    spandrelHex: ARTS_PAL.limestoneMid,
    litMask: (f, i) => (f + i) % 2 === 0,
  });

  // Tier 2 (3F Stepped Terraced Book-Stack Volume, offset toward west & rear): x: -13.8..13.8, z: -11.2..0.2, y: 6.8..10.6
  addBox(b, -13.8, 13.8, yT1, yT2, -11.2, 0.2, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, -14.2, 14.2, yT2 - 0.32, yT2 + 0.18, -11.5, 0.65, ARTS_PAL.canopyWhite, BUCKET.MATTE);
  // Roof terrace planter strip along front edge of 2F roof ledge (z: 0.6..2.2)
  addBox(b, -14.8, 14.8, yT1 + 0.16, yT1 + 0.68, 1.55, 2.35, ARTS_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [-14.5, yT1 + 0.70, 2.2], [14.5, yT1 + 0.70, 2.2], [14.5, yT1 + 0.70, 1.7], [-14.5, yT1 + 0.70, 1.7], ARTS_PAL.lawnLight);

  // 3F glazed reading ribbon + full-width warm timber louver screen
  addCurtainWall(b, {
    u0: -12.8, u1: 12.8, y0: yT1 + 0.25, y1: yT2 - 0.35, coord: 0.2,
    face: '+z', bays: 8, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    glassHex: ARTS_PAL.glassBlue,
    glowHex: ARTS_PAL.glowWarm,
    litMask: () => true,
  });
  addVerticalLouvers(b, {
    u0: -12.6, u1: 12.6, y0: yT1 + 0.28, y1: yT2 - 0.32, coord: 0.22,
    face: '+z', count: 16, depth: 0.38, thick: 0.10, hex: ARTS_PAL.timberLight,
  });
  addCurtainWall(b, {
    u0: -9.8, u1: -1.4, y0: yT1 + 0.35, y1: yT2 - 0.35, coord: -13.8,
    face: '-x', bays: 3, floors: 1,
    litMask: () => true,
  });
  addCurtainWall(b, {
    u0: -9.8, u1: -1.4, y0: yT1 + 0.35, y1: yT2 - 0.35, coord: 13.8,
    face: '+x', bays: 3, floors: 1,
    litMask: () => true,
  });

  // 3) Tier 3 (4F Luminous Clerestory Reading Lantern & Gently Flared Open-Book Roof reaching exact 14.0 m)
  addBox(b, -10.8, 10.8, yT2, 13.15, -10.0, -1.8, ARTS_PAL.slateMid, BUCKET.MATTE);
  // Continuous luminous clerestory window band wrapping all 4 faces of the upper reading lantern
  b.pushQuad(BUCKET.GLOW, [-10.4, 11.15, -1.76], [10.4, 11.15, -1.76], [10.4, 12.65, -1.76], [-10.4, 12.65, -1.76], ARTS_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [10.4, 11.15, -10.04], [-10.4, 11.15, -10.04], [-10.4, 12.65, -10.04], [10.4, 12.65, -10.04], ARTS_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [-10.84, 11.15, -9.6], [-10.84, 11.15, -2.2], [-10.84, 12.65, -2.2], [-10.84, 12.65, -9.6], ARTS_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [10.84, 11.15, -2.2], [10.84, 11.15, -9.6], [10.84, 12.65, -9.6], [10.84, 12.65, -2.2], ARTS_PAL.glowWarm);
  // Crisp bronze mullions across the front luminous clerestory band
  for (let i = 0; i <= 6; i++) {
    const mx = -10.4 + (i * 20.8) / 6;
    addBox(b, mx - 0.08, mx + 0.08, 11.0, 12.8, -1.84, -1.68, ARTS_PAL.bronzeDark, BUCKET.MATTE, { top: false });
  }
  // Sweeping open-book flared roof slab crowning the clerestory at exact 14.0 m
  addTaperedBox(
    b,
    -11.8, 11.8, -10.8, -1.0,
    -13.4, 13.4, -11.4, -0.2,
    12.95, yTop,
    ARTS_PAL.canopyWhite,
    true,
    BUCKET.MATTE
  );
  // Warm timber roof underside band visible beneath the cantilevered open-book eaves
  addBox(b, -12.6, 12.6, 12.78, 13.0, -10.9, -0.6, ARTS_PAL.timberLight, BUCKET.MATTE, { top: false });

  // 4) Cantilevered Entry Canopy (x: -6.4..6.4, z: 2.4..6.0, y: 4.25..4.95)
  addBox(b, -6.4, 6.4, 4.35, 4.92, 2.4, 6.0, ARTS_PAL.canopyWhite, BUCKET.MATTE);
  addBox(b, -6.5, 6.5, 4.42, 4.98, 5.82, 6.12, ARTS_PAL.bronzeDark, BUCKET.MATTE);
  // Warm timber soffit & glowing entry light strip
  b.pushQuad(BUCKET.GLOW, [-5.2, 4.32, 3.0], [5.2, 4.32, 3.0], [5.2, 4.32, 5.4], [-5.2, 4.32, 5.4], ARTS_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [-4.4, 4.55, 6.15], [4.4, 4.55, 6.15], [4.4, 4.86, 6.15], [-4.4, 4.86, 6.15], ARTS_PAL.glowSoft);
  for (const px of [-5.2, 5.2]) {
    addPolyFrustum(b, { cx: px, cz: 5.3, y0: yPodium, y1: 4.38, r0: 0.24, r1: 0.22, sides: 6, hex: ARTS_PAL.bronzeDark });
  }

  // 5) Reading Terrace Benches, Bollards & Landscaped Trees
  addPlazaBench(b, { x: -14.8, z: 8.6, y: yDeck + 0.14, ry: 0.22 });
  addPlazaBench(b, { x: -10.8, z: 9.8, y: yDeck + 0.14, ry: -0.15 });
  addPlazaBench(b, { x: 11.4, z: 12.7, y: yDeck, ry: 0 });
  for (const lx of [-6.8, -2.6, 2.6, 6.8]) {
    addPlazaBollard(b, { x: lx, z: 12.6, y: yDeck });
  }
  addPlazaZelkova(b, { x: -16.8, z: 10.6, y: yDeck + 0.14, scale: 0.88, seed: 321 });
  addPlazaZelkova(b, { x: 16.4, z: 9.2, y: yDeck + 0.28, scale: 0.92, seed: 327, autumn: true });
  addPlazaZelkova(b, { x: 10.8, z: 8.8, y: yDeck + 0.28, scale: 0.78, seed: 331 });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-culture-hall.glb
// Regional Korean Culture Hall & Gallery Atrium (지역 문화원 / 아트홀)
// Target Dims: ~36 m x 26 m x 12.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildCultureHall() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.65, metal: 0.10 },
    emissive: [0.88, 0.72, 0.44],
    seed: 31033,
  });

  // 1) Deep granite plinth skirt (~36.3 m x 26.3 m, minY = -6.0 m) + cultural entry plaza
  addTerrainPlinthSkirt(b, {
    x0: -17.75, x1: 17.75, z0: -12.75, z1: 12.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b9b2a4', sideHex: '#6c6860', copingHex: '#969086',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.26;
  const yPodium = 0.92;
  addBox(b, -17.5, 17.5, 0.0, yDeck, -12.5, 12.5, ARTS_PAL.plazaLight, BUCKET.MATTE);
  // Warm terracotta-granite banded cultural courtyard promenade
  b.pushQuad(BUCKET.MATTE, [-7.8, yDeck + 0.02, 12.2], [5.8, yDeck + 0.02, 12.2], [5.8, yDeck + 0.02, 6.4], [-7.8, yDeck + 0.02, 6.4], ARTS_PAL.plazaMid);
  b.pushQuad(BUCKET.MATTE, [-3.8, yDeck + 0.03, 12.2], [1.8, yDeck + 0.03, 12.2], [1.8, yDeck + 0.03, 6.4], [-3.8, yDeck + 0.03, 6.4], ARTS_PAL.terracottaMid);

  // Raised culture hall granite podium
  addBox(b, -16.4, 16.4, yDeck, yPodium, -11.8, 4.4, ARTS_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -16.55, 16.55, yPodium - 0.14, yPodium + 0.02, -11.95, 4.55, ARTS_PAL.graniteLight, BUCKET.MATTE);

  // Entry stairs ascending onto the cultural hall podium
  addGrandStairs(b, {
    x0: -7.0, x1: 4.8,
    zTop: 4.3, zBot: 6.9,
    yBot: yDeck, yTop: yPodium,
    steps: 4,
    addGlow: true,
  });

  // 2) Main Terracotta Brick & Limestone Culture Hall Core (x: -13.6..8.2, z: -11.2..2.2, y: 0.92..9.3)
  const yMainTop = 9.3;
  const yWingTop = 7.1;
  const yDrumTop = 12.0;
  addBox(b, -13.6, 8.2, yPodium, yMainTop, -11.2, 2.2, ARTS_PAL.terracottaMid, BUCKET.MATTE);
  // Pale limestone base dado, vertical corner frames, and crisp roof cornice
  addBox(b, -13.75, 8.35, yPodium, yPodium + 1.35, -11.35, 2.35, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, -13.85, 8.45, yMainTop - 0.45, yMainTop + 0.18, -11.45, 2.45, ARTS_PAL.limestoneLight, BUCKET.MATTE);
  for (const px of [-13.6, -7.8, 2.4, 8.2]) {
    addBox(b, px - 0.34, px + 0.34, yPodium, yMainTop, 1.95, 2.42, ARTS_PAL.limestoneLight, BUCKET.MATTE);
  }
  // Upper terracotta facade illuminated louver gallery band above the entry eaves
  addCurtainWall(b, {
    u0: -12.6, u1: 7.2, y0: 6.1, y1: 8.65, coord: 2.2,
    face: '+z', bays: 8, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    glassHex: ARTS_PAL.glassWarm,
    glowHex: ARTS_PAL.glowWarm,
    litMask: (f, i) => i % 2 === 0 || i === 3 || i === 4,
  });
  addVerticalLouvers(b, {
    u0: -12.4, u1: 7.0, y0: 6.15, y1: 8.6, coord: 2.22,
    face: '+z', count: 14, depth: 0.34, thick: 0.10, hex: ARTS_PAL.limestoneWarm,
  });
  // Ground-floor warm glazed foyer wall behind the modern-hanok entry eaves
  addCurtainWall(b, {
    u0: -9.6, u1: 5.8, y0: yPodium + 0.12, y1: 4.75, coord: 2.2,
    face: '+z', bays: 6, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    glassHex: ARTS_PAL.glassWarm,
    glowHex: ARTS_PAL.glowSoft,
    litMask: () => true,
  });
  // West (-X) and rear (-Z) brick-and-limestone facade articulation
  addCurtainWall(b, {
    u0: -9.4, u1: 0.4, y0: 4.2, y1: 8.2, coord: -13.6,
    face: '-x', bays: 4, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    litMask: (f, i) => i === 1 || i === 2,
  });
  addCurtainWall(b, {
    u0: -11.4, u1: 6.4, y0: 4.4, y1: 8.2, coord: -11.2,
    face: '-z', bays: 6, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    litMask: (f, i) => i % 2 === 1,
  });

  // 3) East Exhibition Gallery Wing in Pale Limestone (x: 8.2..15.2, z: -9.8..1.8, y: 0.92..7.1)
  addBox(b, 8.2, 15.2, yPodium, yWingTop, -9.8, 1.8, ARTS_PAL.limestoneWarm, BUCKET.MATTE);
  addBox(b, 8.1, 15.45, yWingTop - 0.36, yWingTop + 0.16, -10.0, 2.05, ARTS_PAL.slateMid, BUCKET.MATTE);
  // Exhibition vitrine glazing on front (+Z) and east (+X) faces
  addCurtainWall(b, {
    u0: 9.0, u1: 14.4, y0: yPodium + 0.45, y1: yWingTop - 0.65, coord: 1.8,
    face: '+z', bays: 3, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    glowHex: ARTS_PAL.glowWarm,
    litMask: () => true,
  });
  addCurtainWall(b, {
    u0: -8.2, u1: 0.2, y0: yPodium + 0.45, y1: yWingTop - 0.65, coord: 15.2,
    face: '+x', bays: 3, floors: 1,
    mullionHex: ARTS_PAL.bronzeDark,
    glowHex: ARTS_PAL.glowWarm,
    litMask: (f, i) => i !== 2,
  });

  // 4) Stepped Gallery Drum / Atrium Lantern rising to exact 12.0 m (cx: -2.4, cz: -3.8)
  addPolyFrustum(b, {
    cx: -2.4, cz: -3.8, y0: yMainTop - 0.2, y1: 10.35,
    r0: 5.5, r1: 5.25, sides: 10,
    hex: ARTS_PAL.terracottaDark,
  });
  // Continuous luminous atrium clerestory lantern ring (BUCKET.GLOW)
  addPolyFrustum(b, {
    cx: -2.4, cz: -3.8, y0: 10.35, y1: 11.42,
    r0: 4.95, r1: 4.95, sides: 10,
    hex: ARTS_PAL.glowWarm,
    bucket: BUCKET.GLOW,
  });
  // Floating circular limestone & slate atrium crown cap at exact 12.0 m
  addPolyFrustum(b, {
    cx: -2.4, cz: -3.8, y0: 11.42, y1: yDrumTop,
    r0: 5.65, r1: 5.85, sides: 10,
    hex: ARTS_PAL.limestoneLight,
  });

  // 5) Subtle Curved Modern-Hanok-Inspired Entry Eaves Canopy (x: -10.8..7.0, z: 2.0..6.0)
  // Warm timber soffit ceiling underside + gently sweeping upturned modern dark-slate eaves
  addBox(b, -10.4, 6.6, 4.68, 4.95, 2.0, 5.4, ARTS_PAL.timberLight, BUCKET.MATTE);
  // Subtle upturned modern-hanok curve crafted from 3 tiered tapered roof slices
  addTaperedBox(
    b,
    -10.6, 6.8, 2.0, 5.7,
    -11.2, 7.4, 1.9, 6.15,
    4.95, 5.42,
    ARTS_PAL.roofSlate,
    true,
    BUCKET.MATTE
  );
  addTaperedBox(
    b,
    -10.2, 6.4, 2.1, 5.3,
    -8.4, 4.6, 2.2, 4.4,
    5.42, 6.18,
    ARTS_PAL.roofEdge,
    true,
    BUCKET.MATTE
  );
  // Crisp modern-hanok ridge beam capping the entry canopy
  addBox(b, -8.5, 4.7, 6.18, 6.38, 2.95, 3.65, ARTS_PAL.slateDark, BUCKET.MATTE);
  // Warm illuminated soffit wash under the modern-hanok entry eaves
  b.pushQuad(BUCKET.GLOW, [-9.2, 4.65, 2.6], [5.4, 4.65, 2.6], [5.4, 4.65, 5.0], [-9.2, 4.65, 5.0], ARTS_PAL.glowWarm);
  // Architectural limestone pier sconces flanking the entrance
  for (const sx of [-13.6, -7.8, 2.4, 8.2]) {
    addBox(b, sx - 0.14, sx + 0.14, 3.4, 4.4, 2.42, 2.54, ARTS_PAL.glowAmber, BUCKET.GLOW);
  }
  // Rhythmic brick pilasters along west (-X) and rear (-Z) facades
  for (const pz of [-9.2, -5.6, -2.0]) {
    addBox(b, -13.85, -13.55, yPodium + 1.35, yMainTop - 0.45, pz - 0.24, pz + 0.24, ARTS_PAL.terracottaLight, BUCKET.MATTE);
  }
  for (const px of [-9.6, -4.6, 0.4, 5.4]) {
    addBox(b, px - 0.24, px + 0.24, yPodium + 1.35, yMainTop - 0.45, -11.45, -11.15, ARTS_PAL.terracottaLight, BUCKET.MATTE);
  }
  // 4 warm timber-and-granite columns supporting the entry canopy
  for (const cx of [-9.4, -4.4, 0.8, 5.6]) {
    addBox(b, cx - 0.34, cx + 0.34, yPodium, yPodium + 0.45, 4.55, 5.25, ARTS_PAL.graniteDark, BUCKET.MATTE);
    addPolyFrustum(b, {
      cx, cz: 4.9, y0: yPodium + 0.45, y1: 4.72,
      r0: 0.24, r1: 0.21, sides: 6,
      hex: ARTS_PAL.timberDark,
    });
  }

  // 6) Outdoor Sculpture Plinth on East Front Plaza (x: 9.4..13.0, z: 7.0..10.6)
  const scX = 11.2;
  const scZ = 8.8;
  addBox(b, scX - 1.8, scX + 1.8, yDeck, yDeck + 0.38, scZ - 1.8, scZ + 1.8, ARTS_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, scX - 1.25, scX + 1.25, yDeck + 0.38, yDeck + 1.08, scZ - 1.25, scZ + 1.25, ARTS_PAL.slateDark, BUCKET.MATTE);
  // Glowing plinth uplight collar
  b.pushQuad(BUCKET.GLOW, [scX - 1.28, yDeck + 0.96, scZ + 1.27], [scX + 1.28, yDeck + 0.96, scZ + 1.27], [scX + 1.28, yDeck + 1.07, scZ + 1.27], [scX - 1.28, yDeck + 1.07, scZ + 1.27], ARTS_PAL.glowAmber);
  // Abstract bronze-and-limestone interlocking arch sculpture (non-branded contemporary Korean public art)
  const scY = yDeck + 1.08;
  addStrut(b, [scX - 0.82, scY, scZ - 0.2], [scX - 0.15, scY + 2.65, scZ + 0.25], 0.22, ARTS_PAL.bronzeGold, BUCKET.MATTE);
  addStrut(b, [scX - 0.15, scY + 2.65, scZ + 0.25], [scX + 0.85, scY + 1.45, scZ - 0.3], 0.20, ARTS_PAL.bronzeGold, BUCKET.MATTE);
  addStrut(b, [scX + 0.85, scY + 1.45, scZ - 0.3], [scX + 0.35, scY, scZ + 0.45], 0.22, ARTS_PAL.bronzeMid, BUCKET.MATTE);
  addStrut(b, [scX - 0.45, scY + 1.1, scZ + 0.4], [scX + 0.55, scY + 2.4, scZ - 0.1], 0.15, ARTS_PAL.limestoneLight, BUCKET.MATTE);

  // 7) Courtyard Benches, Bollards & Korean Pine / Autumn Ginkgo Trees
  addPlazaBench(b, { x: -12.4, z: 9.8, y: yDeck, ry: 0.28 });
  addPlazaBench(b, { x: -8.6, z: 11.4, y: yDeck, ry: 0 });
  for (const lx of [-6.8, -1.2, 4.6]) {
    addPlazaBollard(b, { x: lx, z: 11.4, y: yDeck });
  }
  addPlazaPine(b, { x: -14.8, z: 9.6, y: yDeck, scale: 0.90, leanX: 0.52, leanZ: 0.18, seed: 341 });
  addPlazaZelkova(b, { x: 15.2, z: 10.2, y: yDeck, scale: 0.84, seed: 349, autumn: true, planter: true });

  return b;
}

// ============================================================================
// Archetype Registry & Manifest Metadata
// ============================================================================

const ARCHETYPES = {
  'arts-center': {
    id: 'shared-kr-arts-center',
    prefix: 'kr_arts_center',
    name: 'Korean Metropolitan Arts Center Archetype (광역 문화예술회관 아키타입)',
    origin: [129.0938, 35.1282],
    exclusionRadius: 26,
    treeClearRadius: 28,
    treeClearPrefix: '문예',
    near: 1800,
    pre: 350,
    ev: 650,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a monumental Korean metropolitan arts center with tall fly-tower stagehouse, sweeping cantilevered portico, colonnaded double-height glazed foyer, acoustic stone side wings, granite approach plaza, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildArtsCenter,
    makeBaseColl: baseH => [
      [-17.2, 17.2, -14.8, 2.8, baseH],
      [-22.6, -17.2, -10.5, 1.5, 9.8],
      [17.2, 22.6, -10.5, 1.5, 9.8],
    ],
  },
  library: {
    id: 'shared-kr-public-library',
    prefix: 'kr_public_library',
    name: 'Korean Representative Public Library Archetype (현대식 대표 공공도서관 아키타입)',
    origin: [127.2682, 36.4986],
    exclusionRadius: 24,
    treeClearRadius: 26,
    treeClearPrefix: '도서관',
    near: 1700,
    pre: 320,
    ev: 620,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a contemporary Korean representative civic library with stepped terraced book-stack volumes, warm vertical timber-louver sunshades, cantilevered entry canopy, landscaped reading terrace, luminous clerestory lantern, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildPublicLibrary,
    makeBaseColl: baseH => [
      [-15.6, 15.6, -11.6, 2.4, baseH],
      [15.6, 18.0, -9.8, 1.2, 6.8],
    ],
  },
  'culture-hall': {
    id: 'shared-kr-culture-hall',
    prefix: 'kr_culture_hall',
    name: 'Korean Regional Culture Hall Archetype (지역 문화원 아트홀 아키타입)',
    origin: [127.0363, 37.2636],
    exclusionRadius: 22,
    treeClearRadius: 24,
    treeClearPrefix: '문화관',
    near: 1600,
    pre: 300,
    ev: 600,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a regional Korean culture hall with terracotta brick and limestone facade, subtle curved modern-hanok entry eaves canopy, stepped gallery drum atrium, illuminated facade louvers, outdoor sculpture plinth, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildCultureHall,
    makeBaseColl: baseH => [
      [-13.6, 8.2, -11.2, 2.2, baseH],
      [8.2, 15.2, -9.8, 1.8, 7.1],
      [9.4, 13.0, 7.0, 10.6, 4.2],
    ],
  },
};

// ============================================================================
// 20 Verified Regional Korean Arts Centers, Public Libraries, and Culture Halls
// (7 arts-center, 7 library, 6 culture-hall; strictly outside Seoul 25-gu chunks)
// ============================================================================

const ARTS_LIBRARY_SITES = [
  // 7 Metropolitan Arts Centers (arts-center)
  {
    id: 'arts-busan-cultural',
    variant: 'arts-center',
    name: '부산문화회관',
    enName: 'Busan Cultural Center',
    gu: '부산 남구',
    enGu: 'Nam-gu, Busan',
    lat: 35.1282,
    lon: 129.0938,
    ry: 0.40,
    scale: 1.04,
  },
  {
    id: 'arts-daegu-culture',
    variant: 'arts-center',
    name: '대구문화예술회관',
    enName: 'Daegu Culture and Arts Center',
    gu: '대구 달서구',
    enGu: 'Dalseo-gu, Daegu',
    lat: 35.8477,
    lon: 128.5558,
    ry: -0.20,
    scale: 1.04,
  },
  {
    id: 'arts-incheon-culture',
    variant: 'arts-center',
    name: '인천문화예술회관',
    enName: 'Incheon Culture and Arts Center',
    gu: '인천 남동구',
    enGu: 'Namdong-gu, Incheon',
    lat: 37.4487,
    lon: 126.7042,
    ry: 0.00,
    scale: 1.02,
  },
  {
    id: 'arts-gwangju-center',
    variant: 'arts-center',
    name: '광주예술의전당',
    enName: 'Gwangju Arts Center',
    gu: '광주 북구',
    enGu: 'Buk-gu, Gwangju',
    lat: 35.1774,
    lon: 126.8794,
    ry: 0.30,
    scale: 1.02,
  },
  {
    id: 'arts-daejeon-center',
    variant: 'arts-center',
    name: '대전예술의전당',
    enName: 'Daejeon Arts Center',
    gu: '대전 서구',
    enGu: 'Seo-gu, Daejeon',
    lat: 36.3666,
    lon: 127.3845,
    ry: 0.00,
    scale: 1.04,
  },
  {
    id: 'arts-ulsan-culture',
    variant: 'arts-center',
    name: '울산문화예술회관',
    enName: 'Ulsan Culture and Arts Center',
    gu: '울산 남구',
    enGu: 'Nam-gu, Ulsan',
    lat: 35.5372,
    lon: 129.3278,
    ry: -0.15,
    scale: 1.00,
  },
  {
    id: 'arts-sejong-center',
    variant: 'arts-center',
    name: '세종예술의전당',
    enName: 'Sejong Arts Center',
    gu: '세종특별자치시',
    enGu: 'Sejong Special Self-Governing City',
    lat: 36.4840,
    lon: 127.2602,
    ry: 0.55,
    scale: 1.02,
  },

  // 7 Representative Public Libraries (library)
  {
    id: 'lib-national-sejong',
    variant: 'library',
    name: '국립세종도서관',
    enName: 'National Library of Korea, Sejong',
    gu: '세종특별자치시',
    enGu: 'Sejong Special Self-Governing City',
    lat: 36.4986,
    lon: 127.2682,
    ry: 0.20,
    scale: 1.06,
  },
  {
    id: 'lib-busan-library',
    variant: 'library',
    name: '부산도서관',
    enName: 'Busan Library',
    gu: '부산 사상구',
    enGu: 'Sasang-gu, Busan',
    lat: 35.1759,
    lon: 128.9835,
    ry: -0.35,
    scale: 1.04,
  },
  {
    id: 'lib-suwon-gwanggyo-hongjae',
    variant: 'library',
    name: '수원 광교홍재도서관',
    enName: 'Suwon Gwanggyo Hongjae Library',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2928,
    lon: 127.0502,
    ry: 0.45,
    scale: 1.02,
  },
  {
    id: 'lib-chuncheon-municipal',
    variant: 'library',
    name: '춘천시립도서관',
    enName: 'Chuncheon Municipal Library',
    gu: '강원 춘천시',
    enGu: 'Chuncheon, Gangwon',
    lat: 37.8555,
    lon: 127.7458,
    ry: 0.15,
    scale: 0.98,
  },
  {
    id: 'lib-cheongju-municipal',
    variant: 'library',
    name: '청주시립도서관',
    enName: 'Cheongju Municipal Library',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6335,
    lon: 127.5150,
    ry: -0.45,
    scale: 1.00,
  },

  // 6 Regional Culture Halls (culture-hall)
  {
    id: 'culture-gyeonggi-arts',
    variant: 'culture-hall',
    name: '수원 경기아트센터',
    enName: 'Suwon Gyeonggi Arts Center',
    gu: '경기 수원시',
    enGu: 'Suwon, Gyeonggi',
    lat: 37.2636,
    lon: 127.0363,
    ry: 0.05,
    scale: 1.06,
  },
  {
    id: 'culture-gangneung-arts',
    variant: 'culture-hall',
    name: '강릉아트센터',
    enName: 'Gangneung Arts Center',
    gu: '강원 강릉시',
    enGu: 'Gangneung, Gangwon',
    lat: 37.7689,
    lon: 128.8842,
    ry: 0.50,
    scale: 1.02,
  },
  {
    id: 'culture-yeosu-jinnam',
    variant: 'culture-hall',
    name: '여수 진남문예회관',
    enName: 'Yeosu Jinnam Culture and Arts Hall',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7495,
    lon: 127.7212,
    ry: -0.30,
    scale: 0.98,
  },
  {
    id: 'culture-changwon-seongsan',
    variant: 'culture-hall',
    name: '창원 성산아트홀',
    enName: 'Changwon Seongsan Art Hall',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2289,
    lon: 128.6852,
    ry: 0.00,
    scale: 1.04,
  },
  {
    id: 'culture-pohang-hall',
    variant: 'culture-hall',
    name: '포항문화예술회관',
    enName: 'Pohang Culture and Arts Hall',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0124,
    lon: 129.3652,
    ry: 0.20,
    scale: 1.00,
  },
  {
    id: 'culture-gyeongju-arts',
    variant: 'culture-hall',
    name: '경주예술의전당',
    enName: 'Gyeongju Arts Center',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.8628,
    lon: 129.2089,
    ry: -0.10,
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
  if (initial.minD >= minClearM) {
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

function sampleDemBatched(pointsXZ, cacheDir) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const out = [];
  for (let i = 0; i < pointsXZ.length; i += DEM_BATCH_SIZE) {
    out.push(...sampleDemPoints(pointsXZ.slice(i, i + DEM_BATCH_SIZE), cacheDir));
  }
  return out;
}

async function main() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/world-static.json'), 'utf8'));
  const enJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/i18n/en.json'), 'utf8'));
  const allHeroes = Array.isArray(worldStatic.heroLandmarks) ? worldStatic.heroLandmarks : [];
  const ownIds = new Set(ARTS_LIBRARY_SITES.map(s => s.id));
  const ownNames = new Set(ARTS_LIBRARY_SITES.map(s => s.name));
  // Exclude own IDs so generator remains strictly idempotent before and after registration.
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
  for (const s of ARTS_LIBRARY_SITES) {
    if (s.gu.startsWith('서울') || isInsideSeoul25Gu(s.lat, s.lon)) {
      throw new Error(`${s.id}: site must be outside Seoul 25-gu bounding box`);
    }
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, MIN_CLEARANCE_M);
    resolvedSites.push({
      ...s,
      lat: res.lat,
      lon: res.lon,
      nearestDist: res.nearestDist,
      nearestId: res.nearestId,
      nudgedM: res.nudgedM,
    });
  }

  // 3) Sample real Terrarium DEM elevations for all 20 resolved sites in batches of 6.
  const ptsXZ = resolvedSites.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemBatched(ptsXZ, DEM_CACHE);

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
    const exclusionRadius = arch.exclusionRadius;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'arts-libraries',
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
        emissiveNight: 1.25,
        glb: arch.glbRel,
        ry: s.ry,
        scale: s.scale,
        coll,
        yOff: -1.5,
      },
      treeClear: [s.lat, s.lon, arch.treeClearRadius, `${arch.treeClearPrefix} ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/arts-libraries.json');
  const catalogDoc = {
    catalog: 'reusable-kr-arts-libraries',
    batch: 'reusable-kr-arts-libraries',
    testFile: 'tests/reusable-kr-arts-libraries.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-arts-libraries] Generated 3 reusable Korean arts and library archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-arts-libraries] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/arts-libraries.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
