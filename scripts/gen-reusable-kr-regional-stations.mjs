// Generator for 3 reusable Korean Regional Railway Station GLB archetypes
// (KTX High-Speed Rail Station, Mid-Size Regional City Train Station, and
// Regional Tourist/Wayside Branch Station) plus a declarative 20-site
// placement catalog (all strictly outside Seoul 25-gu chunks).
// Produces:
//   - public/models/heroes/shared-kr-station-ktx.glb
//   - public/models/heroes/shared-kr-station-city.glb
//   - public/models/heroes/shared-kr-station-branch.glb
//   - contributions/assets/shared-kr-station-{ktx,city,branch}.json
//   - scripts/regional-landmarks/reusable/regional-stations.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_kr_regional_stations';
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.425 && lat < 37.705 && lon > 126.76 && lon < 127.19;
}

// ============================================================================
// Shared Railway Architecture Palette & Geometry Helpers (Strict 2-Draw-Call)
// ============================================================================

const RAIL_PAL = Object.freeze({
  graniteLight: '#cfc9be',
  graniteMid: '#b0aa9f',
  graniteDark: '#736f68',
  granitePlinth: '#5f5c57',
  plazaLight: '#d4cec4',
  plazaMid: '#b5afa5',
  plazaAccent: '#908c84',
  asphaltDark: '#474b52',
  asphaltLane: '#5a5f68',
  crosswalkWhite: '#e6e4de',
  tactileYellow: '#d4a738',
  silverLight: '#dfe4ea',
  silverMid: '#c5ccd4',
  silverDark: '#8e97a3',
  steelDark: '#3c4550',
  steelMid: '#5a6573',
  navyDeep: '#1b355c',
  navyAccent: '#254a7d',
  skyTransit: '#3b6ca8',
  limestoneLight: '#e4dfd3',
  limestoneWarm: '#d6cebe',
  brickLight: '#b9694c',
  brickMid: '#9f543b',
  brickDark: '#7d402c',
  stuccoCream: '#e8e0cf',
  stuccoWarm: '#d8ceb9',
  slateRoof: '#3d4652',
  slateRidge: '#2a313b',
  terracottaRoof: '#9d4d38',
  terracottaEdge: '#7b3a2a',
  timberLight: '#c48d55',
  timberMid: '#9e6b3b',
  timberDark: '#6b4626',
  glassDeep: '#1d3448',
  glassBlue: '#2c4f6e',
  glassWarm: '#344c61',
  signGreen: '#265c45',
  signCream: '#eae4d6',
  soilDark: '#4d463c',
  lawnMid: '#51743a',
  cherryShade: '#c47b8c',
  cherryMid: '#dfa2b0',
  cherrySun: '#f2cad3',
  glowWarm: '#fde29e',
  glowAmber: '#f5c465',
  glowSoft: '#fff0c7',
  glowCool: '#d9eeff',
  glowClock: '#fff6da',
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
 * Outward-facing architectural curtain wall with spandrels, mullions, tinted glass,
 * and warm illuminated concourse glazing offset cleanly to avoid Z-fighting.
 */
function addCurtainWall(b, {
  u0, u1, y0, y1, coord,
  face = '+z',
  bays = 8,
  floors = 2,
  mullionHex = RAIL_PAL.steelDark,
  spandrelHex = RAIL_PAL.silverMid,
  glassHex = RAIL_PAL.glassBlue,
  glowHex = RAIL_PAL.glowWarm,
  litMask = null,
  spandrelFrac = 0.18,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const spanU = u1 - u0;
  const spanY = y1 - y0;
  const bayW = spanU / bays;
  const floorH = spanY / floors;

  const pt = (u, vy, d) => (isZ ? [u, vy, coord + sign * d] : [coord + sign * d, vy, u]);
  const pushQ = (ua, va, ub, vb, d, hex, bucket) => {
    const p0 = pt(ua, va, d);
    const p1 = pt(ub, va, d);
    const p2 = pt(ub, vb, d);
    const p3 = pt(ua, vb, d);
    if ((isZ && sign > 0) || (!isZ && sign < 0)) b.pushQuad(bucket, p0, p1, p2, p3, hex);
    else b.pushQuad(bucket, p1, p0, p3, p2, hex);
  };

  pushQ(u0, y0, u1, y1, 0.04, glassHex, BUCKET.MATTE);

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

  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    pushQ(mu - 0.07, y0, mu + 0.07, y1, 0.11, mullionHex, BUCKET.MATTE);
  }
}

/**
 * Wide stepped granite approach staircase descending toward +Z (zTop -> zBot).
 */
function addGrandStairs(b, {
  x0, x1, zTop, zBot, yBot, yTop, steps = 5,
  stepHex = RAIL_PAL.graniteLight,
  cheekHex = RAIL_PAL.graniteMid,
  addGlow = true,
} = {}) {
  const depth = zBot - zTop;
  const rise = yTop - yBot;
  for (let i = 0; i < steps; i++) {
    const f0 = i / steps;
    const f1 = (i + 1) / steps;
    const sy1 = yBot + rise * f1;
    const sz1 = zBot - depth * f0;
    const hex = i % 2 === 0 ? stepHex : RAIL_PAL.plazaLight;
    addBox(b, x0, x1, yBot, sy1, zTop, sz1, hex, BUCKET.MATTE);
    if (addGlow && (i === 0 || i === steps - 1)) {
      b.pushQuad(
        BUCKET.GLOW,
        [x0 + 0.35, sy1 - 0.07, sz1 + 0.02],
        [x1 - 0.35, sy1 - 0.07, sz1 + 0.02],
        [x1 - 0.35, sy1 - 0.01, sz1 + 0.02],
        [x0 + 0.35, sy1 - 0.01, sz1 + 0.02],
        RAIL_PAL.glowWarm
      );
    }
  }
  for (const sx of [-1, 1]) {
    const cx0 = sx < 0 ? x0 - 0.62 : x1;
    const cx1 = sx < 0 ? x0 : x1 + 0.62;
    addBox(b, cx0, cx1, yBot, yTop + 0.20, zTop, zBot + 0.14, cheekHex, BUCKET.MATTE);
  }
}

/**
 * Station plaza bench in dark granite and warm timber.
 */
function addPlazaBench(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.92, -0.74, y, y + 0.42, -0.26, 0.26, RAIL_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, 0.74, 0.92, y, y + 0.42, -0.26, 0.26, RAIL_PAL.graniteDark, BUCKET.MATTE, { top: false });
  addLocalBox(b, xf, -1.08, 1.08, y + 0.42, y + 0.50, -0.30, 0.30, RAIL_PAL.timberLight, BUCKET.MATTE);
  addLocalBox(b, xf, -1.04, 1.04, y + 0.62, y + 0.84, -0.30, -0.22, RAIL_PAL.timberDark, BUCKET.MATTE);
}

/**
 * Warm illuminated station square bollard.
 */
function addPlazaBollard(b, { x = 0, z = 0, y = 0 } = {}) {
  addBox(b, x - 0.11, x + 0.11, y, y + 0.62, z - 0.11, z + 0.11, RAIL_PAL.steelDark, BUCKET.MATTE, { top: false });
  addBox(b, x - 0.10, x + 0.10, y + 0.62, y + 0.76, z - 0.10, z + 0.10, RAIL_PAL.glowWarm, BUCKET.GLOW, { top: false });
  addBox(b, x - 0.12, x + 0.12, y + 0.76, y + 0.84, z - 0.12, z + 0.12, RAIL_PAL.silverMid, BUCKET.MATTE);
}

/**
 * Circular dual-sided or front-facing illuminated station clock disc (8-gon bezel + hands).
 */
function addRoundClock(b, { cx, cy, cz, radius = 0.72, face = '+z', doubleSided = false } = {}) {
  const sides = 10;
  const pushDisc = (zPlane, signZ, r, hex, bucket) => {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const p0 = [cx, cy, zPlane];
      const p1 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, zPlane];
      const p2 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, zPlane];
      if (signZ > 0) b.pushTri(bucket, p0, p1, p2, hex);
      else b.pushTri(bucket, p0, p2, p1, hex);
    }
  };
  const addFace = signZ => {
    const zBase = cz + signZ * 0.02;
    const zGlow = cz + signZ * 0.05;
    const zHand = cz + signZ * 0.08;
    pushDisc(zBase, signZ, radius, RAIL_PAL.steelDark, BUCKET.MATTE);
    pushDisc(zGlow, signZ, radius * 0.84, RAIL_PAL.glowClock, BUCKET.GLOW);
    // Crisp clock hands pointing to 10:10
    const hw = radius * 0.08;
    const pushHand = (x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * hw;
      const ny = (dx / len) * hw;
      const q0 = [x0 - nx, y0 - ny, zHand];
      const q1 = [x1 - nx, y1 - ny, zHand];
      const q2 = [x1 + nx, y1 + ny, zHand];
      const q3 = [x0 + nx, y0 + ny, zHand];
      if (signZ > 0) b.pushQuad(BUCKET.MATTE, q0, q1, q2, q3, RAIL_PAL.navyDeep);
      else b.pushQuad(BUCKET.MATTE, q1, q0, q3, q2, RAIL_PAL.navyDeep);
    };
    pushHand(cx, cy, cx - radius * 0.44, cy + radius * 0.28);
    pushHand(cx, cy, cx + radius * 0.56, cy + radius * 0.36);
  };
  const dir = face === '-z' ? -1 : 1;
  addFace(dir);
  if (doubleSided) addFace(-dir);
}

/**
 * Lean sculpted zelkova / autumn ginkgo / spring cherry avenue tree (~72 tris).
 */
function addPlazaTree(b, { x = 0, z = 0, y = 0, scale = 0.88, seed = 1, style = 'zelkova', planter = false } = {}) {
  const s = scale;
  let baseY = y;
  if (planter) {
    addBox(b, x - 1.06, x + 1.06, y, y + 0.34, z - 1.06, z + 1.06, RAIL_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - 0.88, x + 0.88, y + 0.32, y + 0.38, z - 0.88, z + 0.88, RAIL_PAL.soilDark, BUCKET.MATTE);
    baseY = y + 0.34;
  }
  addPolyFrustum(b, { cx: x, cz: z, y0: baseY - 0.06, y1: baseY + 3.95 * s, r0: 0.26 * s, r1: 0.15 * s, sides: 5, hex: '#5a4e42' });
  let shadeHex = PALETTE.zelkovaShade;
  let midHex = PALETTE.zelkovaMid;
  let sunHex = PALETTE.zelkovaSun;
  if (style === 'autumn') {
    shadeHex = PALETTE.ginkgoAutumnShade;
    midHex = PALETTE.ginkgoAutumnMid;
    sunHex = PALETTE.ginkgoAutumnSun;
  } else if (style === 'cherry') {
    shadeHex = RAIL_PAL.cherryShade;
    midHex = RAIL_PAL.cherryMid;
    sunHex = RAIL_PAL.cherrySun;
  }
  const lobes = [
    { dx: 0.0, dy: 4.4, dz: 0.0, rx: 2.05, ry: 1.28, rz: 2.0 },
    { dx: 0.98, dy: 3.6, dz: 0.40, rx: 1.40, ry: 0.90, rz: 1.38 },
    { dx: -0.96, dy: 3.65, dz: -0.36, rx: 1.36, ry: 0.88, rz: 1.34 },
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
 * Lean sculpted Korean red pine (sonamu, ~80 tris) for wayside station yards.
 */
function addPlazaPine(b, { x = 0, z = 0, y = 0, scale = 0.88, leanX = 0.44, leanZ = 0.16, seed = 1 } = {}) {
  const s = scale;
  addStrut(b, [x, y - 0.05, z], [x + leanX * 0.55 * s, y + 1.95 * s, z + leanZ * 0.55 * s], 0.18 * s, PALETTE.pineBarkBase, BUCKET.MATTE);
  addStrut(b, [x + leanX * 0.55 * s, y + 1.85 * s, z + leanZ * 0.55 * s], [x + leanX * s, y + 3.9 * s, z + leanZ * s], 0.13 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  const pads = [
    { dx: leanX * 0.95, dy: 4.3, dz: leanZ * 0.95, rx: 1.85, ry: 0.52, rz: 1.65 },
    { dx: leanX * 0.45 - 0.95, dy: 3.2, dz: leanZ * 0.45 + 0.50, rx: 1.45, ry: 0.44, rz: 1.32 },
    { dx: leanX * 0.65 + 0.95, dy: 3.6, dz: leanZ * 0.65 - 0.44, rx: 1.40, ry: 0.42, rz: 1.30 },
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
 * Extruded wave-profile roof shell spanning x0..x1 along a polyline of (z, yTop, thick) points.
 * All faces use strict outward-facing winding.
 */
function addProfiledRoofSpan(b, { x0, x1, profile, topHex, botHex, endHex }) {
  const n = profile.length;
  for (let i = 0; i < n - 1; i++) {
    const a = profile[i];
    const c = profile[i + 1];
    const at = a.y;
    const ab = a.y - a.t;
    const ct = c.y;
    const cb = c.y - c.t;
    // Top skin (+Y outward when z increases from a.z to c.z)
    b.pushQuad(BUCKET.MATTE, [x0, ct, c.z], [x1, ct, c.z], [x1, at, a.z], [x0, at, a.z], topHex);
    // Bottom soffit skin (-Y outward)
    b.pushQuad(BUCKET.MATTE, [x0, ab, a.z], [x1, ab, a.z], [x1, cb, c.z], [x0, cb, c.z], botHex);
    // Left end cap (-X outward)
    b.pushQuad(BUCKET.MATTE, [x0, ab, a.z], [x0, cb, c.z], [x0, ct, c.z], [x0, at, a.z], endHex);
    // Right end cap (+X outward)
    b.pushQuad(BUCKET.MATTE, [x1, cb, c.z], [x1, ab, a.z], [x1, at, a.z], [x1, ct, c.z], endHex);
  }
  // Rear edge cap (-Z outward at profile[0])
  const pStart = profile[0];
  b.pushQuad(
    BUCKET.MATTE,
    [x1, pStart.y - pStart.t, pStart.z],
    [x0, pStart.y - pStart.t, pStart.z],
    [x0, pStart.y, pStart.z],
    [x1, pStart.y, pStart.z],
    endHex
  );
  // Front edge cap (+Z outward at profile[n-1])
  const pEnd = profile[n - 1];
  b.pushQuad(
    BUCKET.MATTE,
    [x0, pEnd.y - pEnd.t, pEnd.z],
    [x1, pEnd.y - pEnd.t, pEnd.z],
    [x1, pEnd.y, pEnd.z],
    [x0, pEnd.y, pEnd.z],
    endHex
  );
}

// ============================================================================
// Archetype 1: shared-kr-station-ktx.glb
// Modern Korean KTX High-Speed Rail Station (신축 KTX 고속철도 역사)
// Target Dims: ~56.0 m x 34.0 m x 18.0 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildStationKtx() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.56, metal: 0.18 },
    emissive: [0.90, 0.78, 0.52],
    seed: 51011,
  });

  // 1) Deep granite plinth skirt (~56.2 m x 34.2 m, minY = -6.0 m) + stepped station square
  addTerrainPlinthSkirt(b, {
    x0: -27.75, x1: 27.75, z0: -16.75, z1: 16.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b8b2a8', sideHex: '#67645e', copingHex: '#959087',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.28;
  const yPodium = 1.40;
  addBox(b, -27.5, 27.5, 0.0, yDeck, -16.5, 16.5, RAIL_PAL.plazaLight, BUCKET.MATTE);

  // Forecourt drop-off lane & raised pedestrian boarding island (clean vertical separation)
  b.pushQuad(BUCKET.MATTE, [-26.2, yDeck + 0.02, 14.6], [26.2, yDeck + 0.02, 14.6], [26.2, yDeck + 0.02, 10.6], [-26.2, yDeck + 0.02, 10.6], RAIL_PAL.asphaltDark);
  // Crisp pedestrian crosswalk stripes connecting outer plaza to forecourt stairs
  for (let i = -3; i <= 3; i++) {
    const cx = i * 1.45;
    b.pushQuad(BUCKET.MATTE, [cx - 0.36, yDeck + 0.04, 14.2], [cx + 0.36, yDeck + 0.04, 14.2], [cx + 0.36, yDeck + 0.04, 11.0], [cx - 0.36, yDeck + 0.04, 11.0], RAIL_PAL.crosswalkWhite);
  }
  // Raised drop-off islands flanking the central crosswalk
  for (const sx of [-1, 1]) {
    const ix0 = sx < 0 ? -21.8 : 7.6;
    const ix1 = sx < 0 ? -7.6 : 21.8;
    addBox(b, ix0, ix1, yDeck, yDeck + 0.16, 13.8, 16.0, RAIL_PAL.graniteMid, BUCKET.MATTE);
    b.pushQuad(BUCKET.MATTE, [ix0 + 0.25, yDeck + 0.18, 14.18], [ix1 - 0.25, yDeck + 0.18, 14.18], [ix1 - 0.25, yDeck + 0.18, 13.94], [ix0 + 0.25, yDeck + 0.18, 13.94], RAIL_PAL.tactileYellow);
  }

  // Raised KTX concourse granite podium (z: -15.6..7.4)
  addBox(b, -26.2, 26.2, yDeck, yPodium, -15.6, 7.4, RAIL_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -26.35, 26.35, yPodium - 0.14, yPodium + 0.02, -15.75, 7.55, RAIL_PAL.graniteLight, BUCKET.MATTE);
  // Wide ceremonial station stairs from forecourt up to departure concourse
  addGrandStairs(b, {
    x0: -11.2, x1: 11.2,
    zTop: 7.3, zBot: 10.4,
    yBot: yDeck, yTop: yPodium,
    steps: 5,
    addGlow: true,
  });

  // 2) Main Central Concourse Hall (x: -17.0..17.0, z: -10.8..2.6, y: 1.40..13.6)
  addBox(b, -17.0, 17.0, yPodium, 13.6, -10.8, 2.6, RAIL_PAL.silverMid, BUCKET.MATTE);
  // Deep navy transit fascia band across the upper concourse brow
  addBox(b, -17.4, 17.4, 11.6, 13.65, -11.0, 2.85, RAIL_PAL.navyDeep, BUCKET.MATTE);
  // Full-height front (+Z) glazed concourse curtain wall
  addCurtainWall(b, {
    u0: -16.2, u1: 16.2, y0: yPodium + 0.12, y1: 11.55, coord: 2.6,
    face: '+z', bays: 12, floors: 2,
    mullionHex: RAIL_PAL.silverLight,
    spandrelHex: RAIL_PAL.navyAccent,
    glassHex: RAIL_PAL.glassBlue,
    glowHex: RAIL_PAL.glowWarm,
    litMask: () => true,
    spandrelFrac: 0.14,
  });
  // Recessed sliding-door departure vestibule at center concourse
  addBox(b, -5.8, 5.8, yPodium, 5.15, 2.6, 3.8, RAIL_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-5.0, yPodium + 0.14, 3.84], [5.0, yPodium + 0.14, 3.84], [5.0, 4.75, 3.84], [-5.0, 4.75, 3.84], RAIL_PAL.glowSoft);
  // Glowing transit departure indicator strip centered on the navy concourse fascia
  b.pushQuad(BUCKET.GLOW, [-12.0, 12.15, 2.90], [12.0, 12.15, 2.90], [12.0, 12.65, 2.90], [-12.0, 12.65, 2.90], RAIL_PAL.glowCool);

  // Rear (-Z) trackside elevated concourse & platform stairhead gallery (z: -14.8..-10.8)
  addBox(b, -17.0, 17.0, yPodium, 10.6, -14.8, -10.8, RAIL_PAL.silverDark, BUCKET.MATTE);
  addBox(b, -17.4, 17.4, 9.8, 10.8, -15.1, -10.6, RAIL_PAL.navyDeep, BUCKET.MATTE);
  addCurtainWall(b, {
    u0: -15.8, u1: 15.8, y0: yPodium + 1.4, y1: 9.65, coord: -14.8,
    face: '-z', bays: 10, floors: 2,
    mullionHex: RAIL_PAL.silverLight,
    spandrelHex: RAIL_PAL.steelDark,
    glassHex: RAIL_PAL.glassDeep,
    glowHex: RAIL_PAL.glowWarm,
    litMask: (f, i) => f === 1 || i % 2 === 0,
  });

  // 3) Flanking Escalator & Ticket Wings (x: -24.2..-17.0 and 17.0..24.2, z: -10.0..1.4, y: 1.40..10.6)
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -24.2 : 17.0;
    const wx1 = sx < 0 ? -17.0 : 24.2;
    const outerX = sx < 0 ? -24.2 : 24.2;
    const sideFace = sx < 0 ? '-x' : '+x';
    addBox(b, wx0, wx1, yPodium, 10.6, -10.0, 1.4, RAIL_PAL.limestoneLight, BUCKET.MATTE);
    addBox(b, wx0 - 0.35, wx1 + 0.35, 9.7, 10.9, -10.3, 1.75, RAIL_PAL.navyDeep, BUCKET.MATTE);
    // Front (+Z) wing curtain wall
    addCurtainWall(b, {
      u0: wx0 + 0.7, u1: wx1 - 0.7, y0: yPodium + 0.4, y1: 9.5, coord: 1.4,
      face: '+z', bays: 3, floors: 2,
      mullionHex: RAIL_PAL.steelDark,
      spandrelHex: RAIL_PAL.silverMid,
      glowHex: RAIL_PAL.glowWarm,
      litMask: () => true,
    });
    // Outer side glazing on escalator wing
    addCurtainWall(b, {
      u0: -8.6, u1: 0.2, y0: yPodium + 1.2, y1: 9.2, coord: outerX,
      face: sideFace, bays: 4, floors: 2,
      mullionHex: RAIL_PAL.steelDark,
      spandrelHex: RAIL_PAL.silverMid,
      glowHex: RAIL_PAL.glowWarm,
      litMask: (f, i) => f === 0 || i === 1 || i === 2,
    });
    // Wing aerodynamic silver winglet roof extending gently beyond the side walls
    addTaperedBox(
      b,
      sx < 0 ? -25.4 : 16.8, sx < 0 ? -16.8 : 25.4, -10.8, 2.8,
      sx < 0 ? -26.2 : 16.6, sx < 0 ? -16.6 : 26.2, -10.2, 3.6,
      10.9, 12.15,
      RAIL_PAL.silverLight,
      true,
      BUCKET.MATTE
    );
  }

  // 4) Sweeping Aerodynamic KTX Wave Roof crowning the central concourse (exact peak = 18.0 m)
  // Smooth multi-segment wave profile sweeping from rear trackside (-15.8) over central arch peak (18.0)
  // and cantilevering forward as a graceful silver airfoil brow over the drop-off plaza (+9.8).
  const ktxWaveProfile = [
    { z: -15.8, y: 12.6, t: 0.85 },
    { z: -12.0, y: 15.2, t: 1.05 },
    { z: -6.2, y: 17.5, t: 1.15 },
    { z: -1.8, y: 18.0, t: 1.20 },
    { z: 3.0, y: 16.2, t: 1.10 },
    { z: 7.4, y: 13.6, t: 0.90 },
    { z: 10.0, y: 14.3, t: 0.72 },
  ];
  addProfiledRoofSpan(b, {
    x0: -21.2, x1: 21.2,
    profile: ktxWaveProfile,
    topHex: RAIL_PAL.silverLight,
    botHex: RAIL_PAL.silverDark,
    endHex: RAIL_PAL.navyDeep,
  });
  // Central silver aerodynamic spine ribs accenting the wave roof crown
  for (const rx of [-15.0, -7.5, 0.0, 7.5, 15.0]) {
    addBox(b, rx - 0.24, rx + 0.24, 16.8, 17.98, -6.4, 2.2, RAIL_PAL.silverMid, BUCKET.MATTE);
  }
  // Luminous glazed skylight ribbon under the crest of the front wave brow
  b.pushQuad(BUCKET.GLOW, [-18.5, 13.78, 10.04], [18.5, 13.78, 10.04], [18.5, 14.12, 10.04], [-18.5, 14.12, 10.04], RAIL_PAL.glowCool);

  // 5) Lower Cantilevered Drop-Off Canopy & Structural V-Strut Columns (z: 2.6..9.6)
  addTaperedBox(
    b,
    -18.8, 18.8, 2.6, 8.8,
    -19.8, 19.8, 2.6, 9.7,
    6.45, 7.25,
    RAIL_PAL.silverLight,
    true,
    BUCKET.MATTE
  );
  // Crisp navy transit fascia along the drop-off canopy leading edge + warm soffit light panel
  addBox(b, -19.9, 19.9, 6.72, 7.32, 9.45, 9.82, RAIL_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-16.6, 6.86, 9.86], [16.6, 6.86, 9.86], [16.6, 7.16, 9.86], [-16.6, 7.16, 9.86], RAIL_PAL.glowWarm);
  // Downward-facing (-Y) illuminated soffit ceiling wash under the drop-off canopy
  b.pushQuad(BUCKET.GLOW, [-16.4, 6.42, 3.6], [16.4, 6.42, 3.6], [16.4, 6.42, 8.2], [-16.4, 6.42, 8.2], RAIL_PAL.glowSoft);

  // 4 pairs of sculptural V-strut steel columns supporting the high wave roof & drop-off canopy
  for (const cx of [-16.2, -6.2, 6.2, 16.2]) {
    addBox(b, cx - 0.56, cx + 0.56, yPodium, yPodium + 0.45, 6.1, 7.2, RAIL_PAL.graniteDark, BUCKET.MATTE);
    addStrut(b, [cx, yPodium + 0.40, 6.65], [cx - 0.95, 13.4, 7.1], 0.24, RAIL_PAL.steelMid, BUCKET.MATTE);
    addStrut(b, [cx, yPodium + 0.40, 6.65], [cx + 0.95, 13.4, 7.1], 0.24, RAIL_PAL.steelMid, BUCKET.MATTE);
  }

  // 6) KTX Departure Clock Pylon, Transit Totems, Benches, Bollards & Avenue Trees
  const pX = -17.6;
  const pZ = 14.9;
  addBox(b, pX - 0.85, pX + 0.85, yDeck + 0.16, yDeck + 0.65, pZ - 0.68, pZ + 0.68, RAIL_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, pX - 0.55, pX + 0.55, yDeck + 0.65, 9.6, pZ - 0.40, pZ + 0.40, RAIL_PAL.navyDeep, BUCKET.MATTE);
  addBox(b, pX - 0.68, pX + 0.68, 9.15, 9.75, pZ - 0.48, pZ + 0.48, RAIL_PAL.silverLight, BUCKET.MATTE);
  // Illuminated departure board vertical strip on pylon front
  b.pushQuad(BUCKET.GLOW, [pX - 0.34, 2.2, pZ + 0.43], [pX + 0.34, 2.2, pZ + 0.43], [pX + 0.34, 6.4, pZ + 0.43], [pX - 0.34, 6.4, pZ + 0.43], RAIL_PAL.glowCool);
  addRoundClock(b, { cx: pX, cy: 7.9, cz: pZ + 0.42, radius: 0.72, face: '+z', doubleSided: false });
  addRoundClock(b, { cx: pX, cy: 7.9, cz: pZ - 0.42, radius: 0.72, face: '-z', doubleSided: false });

  // Right forecourt drop-off transit shelter on the east boarding island
  addBox(b, 10.6, 18.8, 3.25, 3.55, 14.1, 15.8, RAIL_PAL.silverLight, BUCKET.MATTE);
  addBox(b, 10.5, 18.9, 3.38, 3.60, 15.65, 15.90, RAIL_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [11.2, 3.22, 14.4], [18.2, 3.22, 14.4], [18.2, 3.22, 15.5], [11.2, 3.22, 15.5], RAIL_PAL.glowWarm);
  for (const sx of [11.2, 14.7, 18.2]) {
    addBox(b, sx - 0.12, sx + 0.12, yDeck + 0.16, 3.28, 15.35, 15.60, RAIL_PAL.steelDark, BUCKET.MATTE);
  }

  for (const bx of [-12.2, 12.2, 16.8]) {
    addPlazaBench(b, { x: bx, z: 15.0, y: yDeck + 0.16, ry: 0 });
  }
  for (const lx of [-10.4, -5.2, 5.2, 10.4]) {
    addPlazaBollard(b, { x: lx, z: 10.15, y: yDeck });
  }
  addPlazaTree(b, { x: -24.4, z: 14.8, y: yDeck, scale: 0.90, seed: 511, style: 'zelkova', planter: true });
  addPlazaTree(b, { x: 24.4, z: 14.8, y: yDeck, scale: 0.92, seed: 517, style: 'autumn', planter: true });

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-station-city.glb
// Mid-Size Korean Regional City Train Station (중견 도시 기차역사)
// Target Dims: ~44.0 m x 28.0 m x 13.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildStationCity() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.12 },
    emissive: [0.90, 0.76, 0.48],
    seed: 51022,
  });

  // 1) Deep granite plinth skirt (~44.2 m x 28.2 m, minY = -6.0 m) + station square
  addTerrainPlinthSkirt(b, {
    x0: -21.75, x1: 21.75, z0: -13.75, z1: 13.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#b9b3a8', sideHex: '#6b6761', copingHex: '#969087',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.26;
  const yPodium = 1.10;
  addBox(b, -21.5, 21.5, 0.0, yDeck, -13.5, 13.5, RAIL_PAL.plazaLight, BUCKET.MATTE);

  // Forecourt taxi/bus drop-off loop lane + pedestrian boarding island
  b.pushQuad(BUCKET.MATTE, [-20.4, yDeck + 0.02, 12.2], [20.4, yDeck + 0.02, 12.2], [20.4, yDeck + 0.02, 8.4], [-20.4, yDeck + 0.02, 8.4], RAIL_PAL.asphaltDark);
  for (let i = -2; i <= 2; i++) {
    const cx = i * 1.4;
    b.pushQuad(BUCKET.MATTE, [cx - 0.34, yDeck + 0.04, 11.9], [cx + 0.34, yDeck + 0.04, 11.9], [cx + 0.34, yDeck + 0.04, 8.7], [cx - 0.34, yDeck + 0.04, 8.7], RAIL_PAL.crosswalkWhite);
  }
  addBox(b, -16.8, -5.6, yDeck, yDeck + 0.16, 11.4, 13.2, RAIL_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 5.6, 16.8, yDeck, yDeck + 0.16, 11.4, 13.2, RAIL_PAL.graniteMid, BUCKET.MATTE);

  // Raised station podium (front plaza to trackside edge)
  addBox(b, -20.4, 20.4, yDeck, yPodium, -13.1, 5.8, RAIL_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -20.55, 20.55, yPodium - 0.14, yPodium + 0.02, -13.25, 5.95, RAIL_PAL.graniteLight, BUCKET.MATTE);
  // Tactile yellow safety edge along rear trackside platform edge (-Z)
  b.pushQuad(BUCKET.MATTE, [-19.6, yPodium + 0.04, -12.45], [19.6, yPodium + 0.04, -12.45], [19.6, yPodium + 0.04, -12.88], [-19.6, yPodium + 0.04, -12.88], RAIL_PAL.tactileYellow);

  // Central approach steps ascending from forecourt to arrival portico
  addGrandStairs(b, {
    x0: -7.8, x1: 7.8,
    zTop: 5.7, zBot: 8.2,
    yBot: yDeck, yTop: yPodium,
    steps: 4,
    addGlow: true,
  });

  // 2) Central Glazed Arrival Atrium (x: -11.4..11.4, z: -9.8..2.4, y: 1.10..11.1)
  addBox(b, -11.4, 11.4, yPodium, 11.1, -9.8, 2.4, RAIL_PAL.limestoneLight, BUCKET.MATTE);
  // Stepped pale-stone corner piers & top cornice framing the arrival atrium
  for (const px of [-11.4, -5.6, 5.6, 11.4]) {
    addBox(b, px - 0.42, px + 0.42, yPodium, 11.15, 2.05, 2.62, RAIL_PAL.limestoneWarm, BUCKET.MATTE);
  }
  addBox(b, -11.8, 11.8, 10.45, 11.25, -10.1, 2.72, RAIL_PAL.navyDeep, BUCKET.MATTE);

  // Double-height glazed arrival atrium curtain wall (+Z and -Z)
  addCurtainWall(b, {
    u0: -10.6, u1: 10.6, y0: yPodium + 0.12, y1: 10.35, coord: 2.4,
    face: '+z', bays: 8, floors: 2,
    mullionHex: RAIL_PAL.steelDark,
    spandrelHex: RAIL_PAL.navyAccent,
    glassHex: RAIL_PAL.glassWarm,
    glowHex: RAIL_PAL.glowWarm,
    litMask: () => true,
    spandrelFrac: 0.16,
  });
  addCurtainWall(b, {
    u0: -10.2, u1: 10.2, y0: yPodium + 0.35, y1: 10.2, coord: -9.8,
    face: '-z', bays: 8, floors: 2,
    mullionHex: RAIL_PAL.steelDark,
    spandrelHex: RAIL_PAL.steelMid,
    glassHex: RAIL_PAL.glassBlue,
    glowHex: RAIL_PAL.glowWarm,
    litMask: (f, i) => f === 0 || i % 2 === 0,
  });
  // Recessed center entrance vestibule
  addBox(b, -4.4, 4.4, yPodium, 4.45, 2.4, 3.25, RAIL_PAL.steelDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-3.8, yPodium + 0.14, 3.29], [3.8, yPodium + 0.14, 3.29], [3.8, 4.15, 3.29], [-3.8, 4.15, 3.29], RAIL_PAL.glowSoft);

  // 3) Pitched Glazed Skylight Monitor rising cleanly to exact 13.5 m
  addBox(b, -9.8, 9.8, 11.1, 12.1, -8.2, 0.8, RAIL_PAL.steelDark, BUCKET.MATTE);
  // Glowing clerestory lantern bands on all 4 sides of skylight monitor
  b.pushQuad(BUCKET.GLOW, [-9.3, 11.25, 0.84], [9.3, 11.25, 0.84], [9.3, 12.02, 0.84], [-9.3, 12.02, 0.84], RAIL_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [9.3, 11.25, -8.24], [-9.3, 11.25, -8.24], [-9.3, 12.02, -8.24], [9.3, 12.02, -8.24], RAIL_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [-9.84, 11.25, -7.8], [-9.84, 11.25, 0.4], [-9.84, 12.02, 0.4], [-9.84, 12.02, -7.8], RAIL_PAL.glowWarm);
  b.pushQuad(BUCKET.GLOW, [9.84, 11.25, 0.4], [9.84, 11.25, -7.8], [9.84, 12.02, -7.8], [9.84, 12.02, 0.4], RAIL_PAL.glowWarm);
  // Tapered pitched skylight monitor roof cap reaching exact 13.5 m
  addTaperedBox(
    b,
    -10.4, 10.4, -8.7, 1.3,
    -8.4, 8.4, -4.4, -3.0,
    12.08, 13.50,
    RAIL_PAL.silverLight,
    true,
    BUCKET.MATTE
  );

  // 4) Symmetric Warm-Brick & Stone Flanking Station Wings (x: -19.2..-11.4 and 11.4..19.2)
  for (const sx of [-1, 1]) {
    const wx0 = sx < 0 ? -19.2 : 11.4;
    const wx1 = sx < 0 ? -11.4 : 19.2;
    const outerX = sx < 0 ? -19.2 : 19.2;
    const sideFace = sx < 0 ? '-x' : '+x';
    addBox(b, wx0, wx1, yPodium, 8.4, -9.2, 1.6, RAIL_PAL.brickMid, BUCKET.MATTE);
    // Pale limestone base dado & upper cornice
    addBox(b, wx0 - 0.14, wx1 + 0.14, yPodium, yPodium + 1.35, -9.34, 1.74, RAIL_PAL.limestoneWarm, BUCKET.MATTE);
    addBox(b, wx0 - 0.25, wx1 + 0.25, 7.95, 8.58, -9.45, 1.85, RAIL_PAL.limestoneLight, BUCKET.MATTE);
    // Waiting-hall front ribbon glazing
    addCurtainWall(b, {
      u0: wx0 + 0.8, u1: wx1 - 0.8, y0: yPodium + 1.55, y1: 7.4, coord: 1.6,
      face: '+z', bays: 3, floors: 2,
      mullionHex: RAIL_PAL.steelDark,
      spandrelHex: RAIL_PAL.limestoneLight,
      glowHex: RAIL_PAL.glowWarm,
      litMask: () => true,
    });
    // Outer side & rear windows
    addCurtainWall(b, {
      u0: -7.8, u1: 0.2, y0: yPodium + 1.6, y1: 7.3, coord: outerX,
      face: sideFace, bays: 3, floors: 2,
      mullionHex: RAIL_PAL.steelDark,
      spandrelHex: RAIL_PAL.limestoneWarm,
      glowHex: RAIL_PAL.glowWarm,
      litMask: (f, i) => f === 0 || i === 1,
    });
    addCurtainWall(b, {
      u0: wx0 + 0.8, u1: wx1 - 0.8, y0: yPodium + 1.6, y1: 7.3, coord: -9.2,
      face: '-z', bays: 3, floors: 2,
      mullionHex: RAIL_PAL.steelDark,
      spandrelHex: RAIL_PAL.limestoneWarm,
      glowHex: RAIL_PAL.glowWarm,
      litMask: (f, i) => f === 0 || i % 2 === 0,
    });
  }

  // 5) Cantilevered Steel-Glass Entrance Portico (x: -12.4..12.4, z: 2.4..6.6)
  addTaperedBox(
    b,
    -12.0, 12.0, 2.4, 6.2,
    -12.6, 12.6, 2.4, 6.8,
    5.05, 5.72,
    RAIL_PAL.silverLight,
    true,
    BUCKET.MATTE
  );
  addBox(b, -12.7, 12.7, 5.22, 5.78, 6.62, 6.92, RAIL_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-9.6, 5.36, 6.96], [9.6, 5.36, 6.96], [9.6, 5.66, 6.96], [-9.6, 5.66, 6.96], RAIL_PAL.glowSoft);
  b.pushQuad(BUCKET.GLOW, [-10.8, 5.02, 3.0], [10.8, 5.02, 3.0], [10.8, 5.02, 5.8], [-10.8, 5.02, 5.8], RAIL_PAL.glowWarm);
  for (const cx of [-10.6, -4.6, 4.6, 10.6]) {
    addPolyFrustum(b, { cx, cz: 5.4, y0: yPodium, y1: 5.08, r0: 0.25, r1: 0.22, sides: 6, hex: RAIL_PAL.steelDark });
  }

  // Rear (-Z) trackside covered platform canopy (x: -18.8..18.8, z: -13.0..-9.2)
  addBox(b, -18.8, 18.8, 5.05, 5.48, -13.0, -9.2, RAIL_PAL.silverMid, BUCKET.MATTE);
  addBox(b, -18.9, 18.9, 5.18, 5.55, -13.15, -12.88, RAIL_PAL.navyDeep, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-17.2, 5.02, -12.4], [17.2, 5.02, -12.4], [17.2, 5.02, -10.2], [-17.2, 5.02, -10.2], RAIL_PAL.glowWarm);
  for (const px of [-16.2, -9.6, -3.2, 3.2, 9.6, 16.2]) {
    addBox(b, px - 0.16, px + 0.16, yPodium, 5.08, -11.9, -11.55, RAIL_PAL.steelDark, BUCKET.MATTE);
  }

  // 6) Forecourt Station Clock Monolith, Drop-Off Shelter, Benches, Bollards & Trees
  const cmX = 12.6;
  const cmZ = 12.25;
  addBox(b, cmX - 0.72, cmX + 0.72, yDeck + 0.16, yDeck + 0.56, cmZ - 0.55, cmZ + 0.55, RAIL_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, cmX - 0.46, cmX + 0.46, yDeck + 0.56, 7.4, cmZ - 0.34, cmZ + 0.34, RAIL_PAL.steelDark, BUCKET.MATTE);
  addBox(b, cmX - 0.54, cmX + 0.54, 7.05, 7.55, cmZ - 0.42, cmZ + 0.42, RAIL_PAL.silverLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [cmX - 0.24, 1.8, cmZ + 0.37], [cmX + 0.24, 1.8, cmZ + 0.37], [cmX + 0.24, 4.9, cmZ + 0.37], [cmX - 0.24, 4.9, cmZ + 0.37], RAIL_PAL.glowWarm);
  addRoundClock(b, { cx: cmX, cy: 6.1, cz: cmZ + 0.36, radius: 0.62, face: '+z', doubleSided: false });
  addRoundClock(b, { cx: cmX, cy: 6.1, cz: cmZ - 0.36, radius: 0.62, face: '-z', doubleSided: false });

  // Taxi boarding shelter on west island
  addBox(b, -15.6, -8.4, 3.1, 3.38, 11.55, 13.05, RAIL_PAL.silverLight, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-15.0, 3.07, 11.8], [-9.0, 3.07, 11.8], [-9.0, 3.07, 12.8], [-15.0, 3.07, 12.8], RAIL_PAL.glowWarm);
  for (const sx of [-15.0, -12.0, -9.0]) {
    addBox(b, sx - 0.10, sx + 0.10, yDeck + 0.16, 3.12, 12.65, 12.88, RAIL_PAL.steelDark, BUCKET.MATTE);
  }

  for (const bx of [-12.0, 8.6]) {
    addPlazaBench(b, { x: bx, z: 12.3, y: yDeck + 0.16, ry: 0 });
  }
  for (const lx of [-8.2, -3.6, 3.6, 8.2]) {
    addPlazaBollard(b, { x: lx, z: 7.9, y: yDeck });
  }
  addPlazaTree(b, { x: -19.2, z: 12.1, y: yDeck, scale: 0.88, seed: 521, style: 'zelkova', planter: true });
  addPlazaTree(b, { x: 19.2, z: 12.1, y: yDeck, scale: 0.88, seed: 527, style: 'autumn', planter: true });

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-station-branch.glb
// Korean Regional Tourist / Wayside Branch Station (지역 관광 간이역사)
// Target Dims: ~32.0 m x 20.0 m x 9.5 m | Deep skirt: minY = -6.0 m | 2 draws
// ============================================================================

function buildStationBranch() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.92, 0.76, 0.46],
    seed: 51033,
  });

  // 1) Deep granite plinth skirt (~32.2 m x 20.2 m, minY = -6.0 m) + wayside forecourt & trackside platform
  addTerrainPlinthSkirt(b, {
    x0: -15.75, x1: 15.75, z0: -9.75, z1: 9.75,
    topY: 0.0, skirtDepth: 6.0,
    topHex: '#bab3a7', sideHex: '#6c6860', copingHex: '#969086',
    batter: 0.35, courses: 2,
  });

  const yDeck = 0.24;
  const yPorch = 0.72;
  const yPlat = 0.88;
  addBox(b, -15.5, 15.5, 0.0, yDeck, -9.5, 9.5, RAIL_PAL.plazaLight, BUCKET.MATTE);
  // Warm stone forecourt walkway approaching wooden station porch
  b.pushQuad(BUCKET.MATTE, [-4.8, yDeck + 0.02, 9.2], [4.8, yDeck + 0.02, 9.2], [4.8, yDeck + 0.02, 4.2], [-4.8, yDeck + 0.02, 4.2], RAIL_PAL.plazaMid);

  // Rear (-Z) trackside raised concrete passenger platform (z: -9.4..-4.6)
  addBox(b, -15.2, 15.2, yDeck, yPlat, -9.4, -4.6, RAIL_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -15.3, 15.3, yPlat - 0.10, yPlat + 0.02, -9.5, -4.55, RAIL_PAL.graniteLight, BUCKET.MATTE);
  // Tactile yellow safety edge along trackside platform edge
  b.pushQuad(BUCKET.MATTE, [-14.8, yPlat + 0.04, -8.82], [14.8, yPlat + 0.04, -8.82], [14.8, yPlat + 0.04, -9.22], [-14.8, yPlat + 0.04, -9.22], RAIL_PAL.tactileYellow);

  // Front raised timber station porch & steps (z: 1.6..4.4)
  addBox(b, -10.0, 10.0, yDeck, yPorch, -4.6, 4.2, RAIL_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, -9.8, 9.8, yPorch - 0.08, yPorch + 0.02, 1.5, 4.2, RAIL_PAL.timberMid, BUCKET.MATTE);
  addGrandStairs(b, {
    x0: -3.6, x1: 3.6,
    zTop: 4.1, zBot: 5.5,
    yBot: yDeck, yTop: yPorch,
    steps: 3,
    stepHex: RAIL_PAL.timberLight,
    cheekHex: RAIL_PAL.graniteMid,
    addGlow: false,
  });

  // 2) Main Pitched-Roof Gabled Station House (x: -9.6..9.6, z: -4.6..1.6, eaves 5.05 m, ridge 9.5 m)
  addBox(b, -9.6, 9.6, yPorch, 5.05, -4.6, 1.6, RAIL_PAL.stuccoCream, BUCKET.MATTE);
  // Granite stone wainscot base around the station house
  addBox(b, -9.75, 9.75, yPorch, yPorch + 1.10, -4.75, 1.75, RAIL_PAL.graniteMid, BUCKET.MATTE);
  // Corner timber pilasters framing the cream stucco walls
  for (const px of [-9.6, -4.4, 4.4, 9.6]) {
    addBox(b, px - 0.22, px + 0.22, yPorch, 5.05, 1.48, 1.78, RAIL_PAL.timberDark, BUCKET.MATTE);
    addBox(b, px - 0.22, px + 0.22, yPorch, 5.05, -4.78, -4.48, RAIL_PAL.timberDark, BUCKET.MATTE);
  }

  // Warm illuminated ticket-hall & waiting-room muntin windows on front (+Z) and platform (-Z) walls
  addCurtainWall(b, {
    u0: -8.6, u1: -4.8, y0: yPorch + 1.25, y1: 4.15, coord: 1.6,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RAIL_PAL.timberDark,
    glassHex: RAIL_PAL.glassWarm,
    glowHex: RAIL_PAL.glowWarm,
    litMask: () => true,
  });
  addCurtainWall(b, {
    u0: 4.8, u1: 8.6, y0: yPorch + 1.25, y1: 4.15, coord: 1.6,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RAIL_PAL.timberDark,
    glassHex: RAIL_PAL.glassWarm,
    glowHex: RAIL_PAL.glowWarm,
    litMask: () => true,
  });
  // Center wooden ticket-hall entrance doorway with warm transom glow
  addBox(b, -2.5, 2.5, yPorch, 3.95, 1.6, 1.95, RAIL_PAL.timberDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-2.05, yPorch + 0.14, 1.99], [2.05, yPorch + 0.14, 1.99], [2.05, 3.65, 1.99], [-2.05, 3.65, 1.99], RAIL_PAL.glowSoft);
  // Warm vintage wall lantern sconces flanking the entrance door
  for (const sx of [-2.85, 2.85]) {
    addBox(b, sx - 0.14, sx + 0.14, 2.85, 3.45, 1.75, 2.02, RAIL_PAL.glowAmber, BUCKET.GLOW);
    addBox(b, sx - 0.18, sx + 0.18, 3.45, 3.58, 1.72, 2.06, RAIL_PAL.steelDark, BUCKET.MATTE);
  }
  // Trackside (-Z) and side (+/-X) glowing station windows
  addCurtainWall(b, {
    u0: -8.2, u1: 8.2, y0: yPorch + 1.25, y1: 4.05, coord: -4.6,
    face: '-z', bays: 6, floors: 1,
    mullionHex: RAIL_PAL.timberDark,
    glassHex: RAIL_PAL.glassWarm,
    glowHex: RAIL_PAL.glowWarm,
    litMask: (f, i) => i !== 2,
  });
  addCurtainWall(b, {
    u0: -3.2, u1: 0.4, y0: yPorch + 1.25, y1: 4.05, coord: -9.6,
    face: '-x', bays: 2, floors: 1,
    mullionHex: RAIL_PAL.timberDark,
    glassHex: RAIL_PAL.glassWarm,
    glowHex: RAIL_PAL.glowWarm,
    litMask: () => true,
  });

  // Main pitched slate-and-terracotta gable roof (eaves 4.95 m -> ridge 8.75 m)
  addTaperedBox(
    b,
    -10.7, 10.7, -5.4, 2.5,
    -10.4, 10.4, -1.7, -1.3,
    4.95, 8.75,
    RAIL_PAL.terracottaRoof,
    true,
    BUCKET.MATTE
  );
  addBox(b, -10.55, 10.55, 8.65, 8.95, -1.78, -1.22, RAIL_PAL.slateRidge, BUCKET.MATTE);

  // Projecting front entrance cross-gable dormer with exposed timber gable truss & round clock (peaks at exact 9.5 m!)
  addBox(b, -4.3, 4.3, 4.2, 5.2, 1.5, 4.3, RAIL_PAL.timberLight, BUCKET.MATTE);
  // Triangular front timber gable wall face (z = 4.0)
  b.pushTri(BUCKET.MATTE, [-4.1, 5.15, 4.0], [4.1, 5.15, 4.0], [0.0, 8.95, 4.0], RAIL_PAL.stuccoWarm);
  b.pushTri(BUCKET.MATTE, [4.1, 5.15, 3.85], [-4.1, 5.15, 3.85], [0.0, 8.95, 3.85], RAIL_PAL.timberDark);
  // Cross-gable pitched terracotta/slate roof planes sweeping from x = ±4.75 up to central crest (9.50 m)
  addStrut(b, [-4.65, 4.95, 4.25], [0.0, 9.25, 4.25], 0.22, RAIL_PAL.timberDark, BUCKET.MATTE);
  addStrut(b, [4.65, 4.95, 4.25], [0.0, 9.25, 4.25], 0.22, RAIL_PAL.timberDark, BUCKET.MATTE);
  addStrut(b, [-3.3, 5.15, 4.12], [3.3, 5.15, 4.12], 0.16, RAIL_PAL.timberDark, BUCKET.MATTE);
  addStrut(b, [0.0, 5.15, 4.12], [0.0, 8.8, 4.12], 0.16, RAIL_PAL.timberDark, BUCKET.MATTE);
  // Cross-gable roof slopes (left and right inclined slabs meeting at ridge y = 9.50 m)
  addTaperedBox(
    b,
    -4.8, 4.8, -1.5, 4.5,
    -0.35, 0.35, -1.5, 4.55,
    5.05, 9.50,
    RAIL_PAL.slateRoof,
    true,
    BUCKET.MATTE
  );
  // Round illuminated station clock centered on the front timber gable truss
  addRoundClock(b, { cx: 0.0, cy: 6.75, cz: 4.18, radius: 0.78, face: '+z', doubleSided: false });

  // Front wooden porch roof columns & warm porch ceiling wash
  b.pushQuad(BUCKET.GLOW, [-3.6, 4.18, 2.0], [3.6, 4.18, 2.0], [3.6, 4.18, 3.9], [-3.6, 4.18, 3.9], RAIL_PAL.glowWarm);
  for (const cx of [-4.0, -2.2, 2.2, 4.0]) {
    addBox(b, cx - 0.16, cx + 0.16, yPorch, 4.25, 3.72, 4.04, RAIL_PAL.timberDark, BUCKET.MATTE);
  }
  // Low wooden porch handrail on left & right of porch steps
  for (const sx of [-1, 1]) {
    const rx0 = sx < 0 ? -9.6 : 3.8;
    const rx1 = sx < 0 ? -3.8 : 9.6;
    addBox(b, rx0, rx1, yPorch + 0.72, yPorch + 0.84, 3.95, 4.12, RAIL_PAL.timberDark, BUCKET.MATTE);
    for (const px of [rx0 + 0.2, (rx0 + rx1) * 0.5, rx1 - 0.2]) {
      addBox(b, px - 0.09, px + 0.09, yPorch, yPorch + 0.78, 3.96, 4.11, RAIL_PAL.timberMid, BUCKET.MATTE);
    }
  }

  // East compact luggage/signal annex shed (x: 9.6..13.0, z: -4.4..0.8, y: yPorch..4.8)
  addBox(b, 9.6, 13.0, yPorch, 4.1, -4.4, 0.8, RAIL_PAL.stuccoWarm, BUCKET.MATTE);
  addTaperedBox(b, 9.5, 13.4, -4.7, 1.1, 9.5, 13.2, -2.0, -1.6, 4.05, 4.85, RAIL_PAL.terracottaRoof, true, BUCKET.MATTE);

  // 3) Rear (-Z) Trackside Covered Platform Canopy & Vintage Station Signpost
  addTaperedBox(
    b,
    -13.8, 13.8, -8.8, -4.6,
    -13.8, 13.8, -6.9, -6.5,
    4.05, 4.72,
    RAIL_PAL.slateRoof,
    true,
    BUCKET.MATTE
  );
  b.pushQuad(BUCKET.GLOW, [-12.6, 4.02, -8.0], [12.6, 4.02, -8.0], [12.6, 4.02, -5.6], [-12.6, 4.02, -5.6], RAIL_PAL.glowWarm);
  for (const px of [-12.2, -6.4, 0.0, 6.4, 12.2]) {
    addBox(b, px - 0.14, px + 0.14, yPlat, 4.08, -7.2, -6.92, RAIL_PAL.steelDark, BUCKET.MATTE);
    addStrut(b, [px, 3.25, -7.06], [px, 4.06, -8.25], 0.09, RAIL_PAL.timberMid, BUCKET.MATTE);
    addStrut(b, [px, 3.25, -7.06], [px, 4.06, -5.75], 0.09, RAIL_PAL.timberMid, BUCKET.MATTE);
  }
  // Trackside waiting shelter windbreak + vintage green-and-cream station signpost
  addBox(b, -12.6, -10.6, yPlat, 3.4, -7.6, -6.0, RAIL_PAL.timberMid, BUCKET.MATTE);
  addBox(b, -12.4, -10.8, 1.5, 2.9, -7.66, -7.54, RAIL_PAL.glowWarm, BUCKET.GLOW);
  // Vintage station name signpost at east platform end
  const spX = 11.4;
  const spZ = -7.6;
  addBox(b, spX - 0.95, spX - 0.83, yPlat, yPlat + 2.55, spZ - 0.07, spZ + 0.07, RAIL_PAL.steelDark, BUCKET.MATTE);
  addBox(b, spX + 0.83, spX + 0.95, yPlat, yPlat + 2.55, spZ - 0.07, spZ + 0.07, RAIL_PAL.steelDark, BUCKET.MATTE);
  addBox(b, spX - 1.1, spX + 1.1, yPlat + 1.55, yPlat + 2.45, spZ - 0.10, spZ + 0.10, RAIL_PAL.signGreen, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [spX - 0.96, yPlat + 1.68, spZ + 0.13], [spX + 0.96, yPlat + 1.68, spZ + 0.13], [spX + 0.96, yPlat + 2.32, spZ + 0.13], [spX - 0.96, yPlat + 2.32, spZ + 0.13], RAIL_PAL.signCream);
  b.pushQuad(BUCKET.GLOW, [spX + 0.96, yPlat + 1.68, spZ - 0.13], [spX - 0.96, yPlat + 1.68, spZ - 0.13], [spX - 0.96, yPlat + 2.32, spZ - 0.13], [spX + 0.96, yPlat + 2.32, spZ - 0.13], RAIL_PAL.signCream);

  // 4) Low Wooden Perimeter Fence, Benches, Bollards & Cherry / Korean Red Pine Accents
  for (const sx of [-1, 1]) {
    const fx0 = sx < 0 ? -14.8 : 5.4;
    const fx1 = sx < 0 ? -5.4 : 14.8;
    addBox(b, fx0, fx1, yDeck + 0.72, yDeck + 0.84, 8.65, 8.80, RAIL_PAL.timberMid, BUCKET.MATTE);
    addBox(b, fx0, fx1, yDeck + 0.34, yDeck + 0.44, 8.66, 8.79, RAIL_PAL.timberLight, BUCKET.MATTE);
    for (let k = 0; k <= 4; k++) {
      const px = fx0 + (k * (fx1 - fx0)) / 4;
      addBox(b, px - 0.08, px + 0.08, yDeck, yDeck + 0.94, 8.63, 8.82, RAIL_PAL.timberDark, BUCKET.MATTE);
    }
  }
  addPlazaBench(b, { x: -6.8, z: 6.4, y: yDeck, ry: 0.15 });
  addPlazaBench(b, { x: 6.8, z: 6.4, y: yDeck, ry: -0.15 });
  addPlazaBench(b, { x: 0.0, z: -6.2, y: yPlat, ry: Math.PI });
  for (const lx of [-4.6, 4.6]) {
    addPlazaBollard(b, { x: lx, z: 8.6, y: yDeck });
  }
  addPlazaTree(b, { x: -12.6, z: 5.8, y: yDeck, scale: 0.86, seed: 531, style: 'cherry', planter: true });
  addPlazaPine(b, { x: 12.6, z: 6.0, y: yDeck, scale: 0.86, leanX: -0.42, leanZ: 0.16, seed: 537 });

  return b;
}

// ============================================================================
// Archetype Registry & Manifest Metadata
// ============================================================================

const ARCHETYPES = {
  ktx: {
    id: 'shared-kr-station-ktx',
    prefix: 'kr_station_ktx',
    name: 'Korean KTX High-Speed Rail Station Archetype (신축 KTX 고속철도 역사 아키타입)',
    origin: [127.1046, 36.7937],
    exclusionRadius: 26,
    treeClearRadius: 28,
    treeClearPrefix: '기차역',
    near: 1400,
    pre: 280,
    ev: 560,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a modern Korean KTX high-speed rail station with sweeping aerodynamic silver wave roof, cantilevered drop-off canopy, full-height glazed concourse curtain wall, deep navy transit fascia, departure clock pylon, stepped granite station square, avenue trees, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildStationKtx,
    makeBaseColl: baseH => [
      [-17.0, 17.0, -14.8, 2.6, baseH],
      [-24.2, -17.0, -10.0, 1.4, 10.8],
      [17.0, 24.2, -10.0, 1.4, 10.8],
    ],
  },
  city: {
    id: 'shared-kr-station-city',
    prefix: 'kr_station_city',
    name: 'Korean Regional City Train Station Archetype (중견 도시 기차역사 아키타입)',
    origin: [128.5771, 35.2362],
    exclusionRadius: 24,
    treeClearRadius: 26,
    treeClearPrefix: '기차역',
    near: 1400,
    pre: 280,
    ev: 560,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a mid-size Korean regional city train station with symmetric stone and warm-brick facade, tall glazed arrival atrium with pitched skylight monitor, cantilevered steel-glass entrance portico, front drop-off island, station clock monolith, trackside platform canopy, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildStationCity,
    makeBaseColl: baseH => [
      [-11.4, 11.4, -9.8, 2.4, baseH],
      [-19.2, -11.4, -9.2, 1.6, 8.4],
      [11.4, 19.2, -9.2, 1.6, 8.4],
    ],
  },
  branch: {
    id: 'shared-kr-station-branch',
    prefix: 'kr_station_branch',
    name: 'Korean Regional Wayside Branch Station Archetype (지역 관광 간이역사 아키타입)',
    origin: [128.4300, 37.5622],
    exclusionRadius: 18,
    treeClearRadius: 20,
    treeClearPrefix: '기차역',
    near: 1400,
    pre: 280,
    ev: 560,
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing a Korean regional tourist and wayside branch railway station with pitched terracotta and slate gabled station house, exposed timber gable truss, round station clock, wooden front porch, trackside covered platform canopy, vintage signpost, cherry and pine accents, and deep terrain skirt (est, approxFacade, approxDims).',
    build: buildStationBranch,
    makeBaseColl: baseH => [
      [-9.6, 9.6, -4.6, 1.6, baseH],
      [-12.8, -10.4, -7.8, -5.8, 4.4],
      [9.6, 13.0, -4.4, 0.8, 4.8],
    ],
  },
};

// ============================================================================
// 20 Verified Regional Korean Railway Stations (8 KTX, 8 city, 4 branch)
// Outside Seoul 25-gu chunks. Keep 250 m separation except mapped neighbours
// sharing a site, where we check edge clearance at the original anchor.
// ============================================================================

const REGIONAL_STATION_SITES = [
  // 8 KTX High-Speed Rail Stations (ktx)
  {
    id: 'station-ktx-cheonan-asan',
    variant: 'ktx',
    name: '천안아산역 KTX 역사',
    enName: 'Cheonan-Asan KTX Station',
    gu: '충남 아산시',
    enGu: 'Asan, Chungnam',
    lat: 36.7937,
    lon: 127.1046,
    ry: 0.05,
    scale: 1.04,
  },
  {
    id: 'station-ktx-osong',
    variant: 'ktx',
    name: '오송역 KTX 역사',
    enName: 'Osong KTX Station',
    gu: '충북 청주시',
    enGu: 'Cheongju, Chungbuk',
    lat: 36.6199,
    lon: 127.3278,
    ry: 0.40,
    scale: 1.06,
  },
  {
    id: 'station-ktx-gimcheon-gumi',
    variant: 'ktx',
    name: '김천구미역 KTX 역사',
    enName: 'Gimcheon-Gumi KTX Station',
    gu: '경북 김천시',
    enGu: 'Gimcheon, Gyeongbuk',
    lat: 36.1135,
    lon: 128.1810,
    ry: -0.35,
    scale: 1.00,
  },
  {
    id: 'station-ktx-gyeongju',
    variant: 'ktx',
    name: '경주역 KTX 역사',
    enName: 'Gyeongju KTX Station',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.7984,
    lon: 129.1390,
    ry: 0.10,
    scale: 1.02,
  },
  {
    id: 'station-ktx-ulsan',
    variant: 'ktx',
    name: '울산역 KTX 역사',
    enName: 'Ulsan KTX Station',
    gu: '울산 울주군',
    enGu: 'Ulju, Ulsan',
    lat: 35.5515,
    lon: 129.1384,
    ry: -0.10,
    scale: 1.04,
  },
  {
    id: 'station-ktx-changwon-jungang',
    variant: 'ktx',
    name: '창원중앙역 KTX 역사',
    enName: 'Changwon Jungang KTX Station',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2422,
    lon: 128.7013,
    ry: 0.20,
    scale: 1.00,
  },
  {
    id: 'station-ktx-pohang',
    variant: 'ktx',
    name: '포항역 KTX 역사',
    enName: 'Pohang KTX Station',
    gu: '경북 포항시',
    enGu: 'Pohang, Gyeongbuk',
    lat: 36.0722,
    lon: 129.3433,
    ry: -0.25,
    scale: 1.02,
  },
  {
    id: 'station-ktx-yeosu-expo',
    neighbour: { id: 'yeosu-sky-tower', gap: 50 },
    variant: 'ktx',
    name: '여수엑스포역 KTX 역사',
    enName: 'Yeosu Expo KTX Station',
    gu: '전남 여수시',
    enGu: 'Yeosu, Jeonnam',
    lat: 34.7530,
    lon: 127.7488,
    ry: 0.55,
    scale: 0.98,
  },

  // 8 Mid-Size Regional City Train Stations (city)
  {
    id: 'station-city-masan',
    variant: 'city',
    name: '마산역 역사',
    enName: 'Masan Train Station',
    gu: '경남 창원시',
    enGu: 'Changwon, Gyeongnam',
    lat: 35.2362,
    lon: 128.5771,
    ry: 0.15,
    scale: 1.04,
  },
  {
    id: 'station-city-jinju',
    variant: 'city',
    name: '진주역 역사',
    enName: 'Jinju Train Station',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.1507,
    lon: 128.1181,
    ry: -0.20,
    scale: 1.00,
  },
  {
    id: 'station-city-iksan',
    variant: 'city',
    name: '익산역 역사',
    enName: 'Iksan Train Station',
    gu: '전북 익산시',
    enGu: 'Iksan, Jeonbuk',
    lat: 35.9404,
    lon: 126.9458,
    ry: 0.00,
    scale: 1.06,
  },
  {
    id: 'station-city-mokpo',
    variant: 'city',
    name: '목포역 역사',
    enName: 'Mokpo Train Station',
    gu: '전남 목포시',
    enGu: 'Mokpo, Jeonnam',
    lat: 34.7911,
    lon: 126.3868,
    ry: 0.30,
    scale: 1.02,
  },
  {
    id: 'station-city-suncheon',
    variant: 'city',
    name: '순천역 역사',
    enName: 'Suncheon Train Station',
    gu: '전남 순천시',
    enGu: 'Suncheon, Jeonnam',
    lat: 34.9458,
    lon: 127.5033,
    ry: -0.15,
    scale: 1.02,
  },
  {
    id: 'station-city-wonju',
    variant: 'city',
    name: '원주역 역사',
    enName: 'Wonju Train Station',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.3161,
    lon: 127.9217,
    ry: 0.25,
    scale: 1.00,
  },
  {
    id: 'station-city-andong',
    variant: 'city',
    name: '안동역 역사',
    enName: 'Andong Train Station',
    gu: '경북 안동시',
    enGu: 'Andong, Gyeongbuk',
    lat: 36.5750,
    lon: 128.6747,
    ry: -0.30,
    scale: 1.00,
  },
  {
    id: 'station-city-jecheon',
    variant: 'city',
    name: '제천역 역사',
    enName: 'Jecheon Train Station',
    gu: '충북 제천시',
    enGu: 'Jecheon, Chungbuk',
    lat: 37.1279,
    lon: 128.2055,
    ry: 0.45,
    scale: 0.98,
  },

  // 4 Regional Tourist / Wayside Branch Stations (branch)
  {
    id: 'station-branch-pyeongchang',
    variant: 'branch',
    name: '평창역 관광역사',
    enName: 'Pyeongchang Station',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.5622,
    lon: 128.4300,
    ry: -0.40,
    scale: 1.02,
  },
  {
    id: 'station-branch-jeongeup',
    variant: 'branch',
    name: '정읍역 역사',
    enName: 'Jeongeup Train Station',
    gu: '전북 정읍시',
    enGu: 'Jeongeup, Jeonbuk',
    lat: 35.5756,
    lon: 126.8423,
    ry: 0.10,
    scale: 1.04,
  },
  {
    id: 'station-branch-yeongju',
    variant: 'branch',
    name: '영주역 역사',
    enName: 'Yeongju Train Station',
    gu: '경북 영주시',
    enGu: 'Yeongju, Gyeongbuk',
    lat: 36.8111,
    lon: 128.6249,
    ry: -0.05,
    scale: 1.04,
  },
  {
    id: 'station-branch-taebaek',
    variant: 'branch',
    name: '태백역 간이역사',
    enName: 'Taebaek Mountain Station',
    gu: '강원 태백시',
    enGu: 'Taebaek, Gangwon',
    lat: 37.1760,
    lon: 128.9839,
    ry: 0.35,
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

function resolveClearedCoord(site, externalHeroes, acceptedSites, distM, radii, siteRadius) {
  const nearestDist = (lat, lon) => {
    let minD = Infinity;
    let minId = null;
    let clear = true;
    for (const h of externalHeroes) {
      const d = distM(lat, lon, h.lat, h.lon);
      if (d < minD) { minD = d; minId = h.id; }
      // The station and Sky Tower share the Expo grounds. Keep their actual
      // separation in the report. Never relax clearance for a nudged position.
      if (site.neighbour?.id === h.id && lat === site.lat && lon === site.lon) {
        const radius = radii.get(h.id);
        if (!(radius > 0 && d >= siteRadius + radius + site.neighbour.gap)) {
          throw new Error(`${site.id}: insufficient clearance from mapped neighbour ${h.id}`);
        }
      } else if (d < MIN_CLEARANCE_M) clear = false;
    }
    for (const o of acceptedSites) {
      const d = distM(lat, lon, o.lat, o.lon);
      if (d < minD) { minD = d; minId = o.id; }
      if (d < MIN_CLEARANCE_M) clear = false;
    }
    return { minD, minId, clear };
  };

  const initial = nearestDist(site.lat, site.lon);
  if (initial.clear) {
    return { lat: site.lat, lon: site.lon, nearestDist: initial.minD, nearestId: initial.minId, nudgedM: 0 };
  }

  const [bx, bz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
  for (const r of [60, 120, 180, 260, 320]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const [cLat, cLon] = xzToLatLon(bx + Math.cos(a) * r, bz + Math.sin(a) * r, REPO_ROOT);
      if (isInsideSeoul25Gu(cLat, cLon)) continue;
      const chk = nearestDist(cLat, cLon);
      if (chk.clear) {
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
  throw new Error(`${site.id}: unable to achieve >= ${MIN_CLEARANCE_M} m clearance (nearest ${initial.minId} at ${initial.minD.toFixed(1)} m)`);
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
  const ownIds = new Set(REGIONAL_STATION_SITES.map(s => s.id));
  const ownNames = new Set(REGIONAL_STATION_SITES.map(s => s.name));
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

  // 2) Resolve clearance against world-static.json heroLandmarks and sibling sites.
  const { meta } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/landmarks-meta.json'), 'utf8'));
  const radii = new Map(meta.map(m => [m.id, m.r]));
  const resolvedSites = [];
  for (const s of REGIONAL_STATION_SITES) {
    if (s.gu.startsWith('서울') || isInsideSeoul25Gu(s.lat, s.lon)) {
      throw new Error(`${s.id}: site must be outside Seoul 25-gu bounding box`);
    }
    const radius = Math.ceil(archStats[s.variant].halfDiag * s.scale) + 1;
    const res = resolveClearedCoord(s, externalHeroes, resolvedSites, distM, radii, radius);
    resolvedSites.push({
      ...s,
      radius,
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
    const metaR = s.radius;
    const exclusionRadius = arch.exclusionRadius;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      category: 'regional-stations',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/regional-stations.json');
  const catalogDoc = {
    catalog: 'reusable-kr-regional-stations',
    batch: 'reusable-kr-regional-stations',
    testFile: 'tests/reusable-kr-regional-stations.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-regional-stations] Generated 3 reusable Korean regional station archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-regional-stations] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/regional-stations.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
