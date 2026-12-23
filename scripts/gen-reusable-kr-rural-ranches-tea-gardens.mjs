// Generator for 3 reusable Korean Highland Ranch, Tea Terrace, and Rural Eco
// Park GLB archetypes plus a declarative 18-site nationwide placement catalog
// (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-highland-ranch.glb
//   - public/models/heroes/shared-kr-tea-terrace-pavilion.glb
//   - public/models/heroes/shared-kr-rural-eco-park.glb
//   - contributions/assets/shared-kr-{highland-ranch,tea-terrace-pavilion,rural-eco-park}.json
//   - scripts/regional-landmarks/reusable/rural-ranches-tea-gardens.json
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_rural_ranches_tea_gardens');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Korean Rural Ranch, Tea Garden & Eco Park Palette (Strict 2 Draw Calls)
// ============================================================================

const RURAL_PAL = Object.freeze({
  // Highland meadow, tea bushes & landscaping
  meadowBright: '#668c48',
  meadowMid: '#557a3c',
  meadowDeep: '#43662f',
  teaSun: '#4c8e3d',
  teaMid: '#3a7531',
  teaShade: '#2c5e27',
  coniferSun: '#386334',
  coniferMid: '#2a4f29',
  coniferShade: '#1f3d21',
  camelliaShade: '#244726',
  camelliaMid: '#315e32',
  camelliaSun: '#447a41',
  camelliaBloom: '#c94a58',
  lavenderBloom: '#866ab8',
  marigoldBloom: '#dd9b38',
  roseBloom: '#c75a6b',
  soilDark: '#4d4337',
  soilTerrace: '#655746',
  gravelPath: '#cfc7b6',
  flagstoneLight: '#c4bcb0',
  flagstoneMid: '#a59e92',
  // Stone masonry & granite
  fieldstoneLight: '#b8b1a4',
  fieldstoneMid: '#948d80',
  fieldstoneDark: '#736d63',
  fieldstoneDeep: '#59544c',
  graniteBright: '#dcd7cd',
  graniteLight: '#c8c2b6',
  graniteMid: '#a7a195',
  graniteDark: '#7b756c',
  // Timber, cedar, plaster & fences
  cedarBright: '#c9965c',
  cedarLight: '#b78149',
  cedarMid: '#8f5e31',
  cedarDark: '#643f1f',
  timberBeam: '#4f331b',
  fenceWhite: '#ebe8df',
  fenceShadow: '#d6d2c7',
  plasterCream: '#e8e2d3',
  plasterWarm: '#dcd3c0',
  // Roof tiles, slate, greenhouse steel & glazing (BUCKET.MATTE keeps drawCalls = 2)
  alpineSlate: '#3c4650',
  alpineSlateDark: '#2b333b',
  alpineRedRoof: '#8c3d32',
  alpineRedDark: '#6b2c24',
  giwaDark: '#363e47',
  giwaMid: '#48525c',
  giwaEave: '#d4cfc5',
  steelWhite: '#e6eaee',
  steelLight: '#c6cfd8',
  steelMid: '#586878',
  steelDark: '#2d3742',
  copperCap: '#6d8a7a',
  glassBright: '#72a3bf',
  glassSky: '#588aa8',
  glassMid: '#3d6985',
  glassDeep: '#284960',
  // Warm architectural & lantern night glow (BUCKET.GLOW)
  glowWarm: '#fce29c',
  glowAmber: '#f6c96c',
  glowSoft: '#fae9be',
  glowConservatory: '#f9e1a0',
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
 * Solid 3D box rotated in the XY plane around (cx, cy, cz) by angle rad.
 * Local u runs along the blade spar, v is perpendicular in XY, w is along Z.
 * Preserves right-hand outward CCW winding on all 6 faces.
 */
function addXYRotatedBox(b, cx, cy, cz, angle, u0, u1, v0, v1, w0, w1, hex, bucket = 0) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const pt = (u, v, w) => [cx + u * c - v * s, cy + u * s + v * c, cz + w];
  const p001 = pt(u0, v0, w1), p101 = pt(u1, v0, w1), p111 = pt(u1, v1, w1), p011 = pt(u0, v1, w1);
  const p000 = pt(u0, v0, w0), p100 = pt(u1, v0, w0), p110 = pt(u1, v1, w0), p010 = pt(u0, v1, w0);
  b.pushQuad(bucket, p001, p101, p111, p011, hex); // +w (+Z)
  b.pushQuad(bucket, p100, p000, p010, p110, hex); // -w (-Z)
  b.pushQuad(bucket, p101, p100, p110, p111, hex); // +u
  b.pushQuad(bucket, p000, p001, p011, p010, hex); // -u
  b.pushQuad(bucket, p011, p111, p110, p010, hex); // +v
  b.pushQuad(bucket, p000, p100, p101, p001, hex); // -v
}

/**
 * Solid 3D anchored window / curtainwall assembly with ZERO 2-tri open quads
 * and >= 30 mm plane separation between host wall, glass, glow, spandrels, and mullions.
 * Every glass pane and every warm interior glow pane is a closed 3D solid embedded
 * into the host wall with distinct front AND back planes.
 */
function addSolidWindowWall(b, {
  u0, u1, y0, y1, wallCoord,
  face = '+z',
  bays = 4,
  floors = 2,
  mullionHex = RURAL_PAL.cedarDark,
  spandrelHex = RURAL_PAL.cedarMid,
  glassHex = RURAL_PAL.glassSky,
  glowHex = RURAL_PAL.glowWarm,
  litMask = null,
  mullionProj = 0.20,
  spandrelProj = 0.14,
  mullionHalfW = 0.08,
  spandrelH = 0.32,
} = {}) {
  const isZ = face === '+z' || face === '-z';
  const sign = (face === '+z' || face === '+x') ? 1 : -1;
  const bayW = (u1 - u0) / bays;
  const floorH = (y1 - y0) / floors;

  const pushSolid = (ua, ub, va, vb, backEmbed, frontProj, hex, bucket = BUCKET.MATTE, withBottom = true) => {
    const c0 = wallCoord - sign * backEmbed;
    const c1 = wallCoord + sign * frontProj;
    const opts = withBottom ? { bottom: true } : {};
    if (isZ) addBox(b, ua, ub, va, vb, Math.min(c0, c1), Math.max(c0, c1), hex, bucket, opts);
    else addBox(b, Math.min(c0, c1), Math.max(c0, c1), va, vb, ua, ub, hex, bucket, opts);
  };

  // Solid recessed glazing slab embedded 0.030 m into host wall, proud +0.042 m
  pushSolid(u0, u1, y0, y1, 0.030, 0.042, glassHex, BUCKET.MATTE, true);

  // Horizontal 3D spandrel beams & solid warm interior glow panes (+0.078 m proud, >= 36 mm clear of glass)
  for (let f = 0; f < floors; f++) {
    const fy0 = y0 + f * floorH;
    const fy1 = fy0 + floorH;
    if (f > 0) {
      pushSolid(u0 + 0.03, u1 - 0.03, fy0 - spandrelH * 0.5, fy0 + spandrelH * 0.5, 0.095, spandrelProj, spandrelHex, BUCKET.MATTE, true);
    }
    const gBot = f === 0 ? fy0 + 0.18 : fy0 + spandrelH * 0.5 + 0.12;
    const gTop = f === floors - 1 ? fy1 - 0.18 : fy1 - spandrelH * 0.5 - 0.12;
    for (let i = 0; i < bays; i++) {
      const lit = litMask ? litMask(f, i, bays, floors) : (f === 0 || (i + f) % 2 === 0);
      if (lit && gTop > gBot + 0.22) {
        const bu0 = u0 + i * bayW + mullionHalfW * 0.55;
        const bu1 = u0 + (i + 1) * bayW - mullionHalfW * 0.55;
        if (bu1 > bu0 + 0.16) {
          // Back plane at -0.062 m (>= 32 mm from glass back -0.030 m), front at +0.078 m (>= 36 mm from glass front +0.042 m)
          pushSolid(bu0, bu1, gBot, gTop, 0.062, 0.078, glowHex, BUCKET.GLOW, true);
        }
      }
    }
  }

  // Solid vertical mullions (-0.128 m back, +mullionProj front, top/bottom capped by header/sill)
  for (let i = 0; i <= bays; i++) {
    const mu = u0 + i * bayW;
    const c0 = wallCoord - sign * 0.128;
    const c1 = wallCoord + sign * mullionProj;
    if (isZ) addPillar(b, mu - mullionHalfW, mu + mullionHalfW, y0, y1, Math.min(c0, c1), Math.max(c0, c1), mullionHex, BUCKET.MATTE);
    else addPillar(b, Math.min(c0, c1), Math.max(c0, c1), y0, y1, mu - mullionHalfW, mu + mullionHalfW, mullionHex, BUCKET.MATTE);
  }
  // Top and bottom frame sill/header bars (-0.128 m back, +spandrelProj front)
  pushSolid(u0 - mullionHalfW, u1 + mullionHalfW, y0 - 0.10, y0 + 0.06, 0.128, spandrelProj + 0.04, mullionHex, BUCKET.MATTE, true);
  pushSolid(u0 - mullionHalfW, u1 + mullionHalfW, y1 - 0.06, y1 + 0.10, 0.128, spandrelProj + 0.04, mullionHex, BUCKET.MATTE, true);
}

/**
 * Grounded rural timber bench. Backrest plank intersects vertical posts by 25 mm (zero air gap)
 * while maintaining >= 30 mm plane separation on parallel faces.
 */
function addRuralBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.74;
    addLocalBox(b, xf, lx - 0.06, lx + 0.06, y, y + 0.44, -0.25, 0.25, RURAL_PAL.timberBeam, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y + 0.44, y + 0.84, -0.32, -0.22, RURAL_PAL.timberBeam, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.52, -0.24, 0.24, RURAL_PAL.cedarBright, BUCKET.MATTE, { bottom: true });
  // Backrest plank overlaps post front (-0.25..-0.15 embeds 3 cm into post -0.32..-0.22, faces distinct by >= 70 mm)
  addLocalBox(b, xf, -hl, hl, y + 0.58, y + 0.80, -0.25, -0.15, RURAL_PAL.cedarLight, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded warm timber/stone garden path lantern bollard with enclosed glowing lantern section.
 */
function addPathLantern(b, { x = 0, z = 0, y = 0, height = 1.08, postHex = RURAL_PAL.cedarDark, capHex = RURAL_PAL.alpineSlateDark } = {}) {
  const h = height;
  // Solid capped post seals top face cleanly so glow lantern seats at 0.00 mm gap (0 detached shells)
  addBox(b, x - 0.11, x + 0.11, y, y + h - 0.28, z - 0.11, z + 0.11, postHex, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + h - 0.28, y + h - 0.07, z - 0.08, z + 0.08, RURAL_PAL.glowWarm, BUCKET.GLOW);
  addBox(b, x - 0.16, x + 0.16, y + h - 0.07, y + h, z - 0.16, z + 0.16, capHex, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded stone/timber steps starting flush at yBot (zero 2 cm slits).
 */
function addGroundedSteps(b, {
  x0, x1, zTop, zBot, yBot = 0.0, yTop = 0.60, solidBottomY = yBot, steps = 3,
  stepHex = RURAL_PAL.graniteBright,
  altHex = RURAL_PAL.graniteLight,
  cheekHex = RURAL_PAL.fieldstoneMid,
  withCheeks = true,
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
    addBox(b, x0, x1, solidBottomY, sy1, sz0, sz1, hex, BUCKET.MATTE);
  }
  if (withCheeks) {
    for (const sx of [-1, 1]) {
      const cx0 = sx < 0 ? x0 - 0.36 : x1;
      const cx1 = sx < 0 ? x0 : x1 + 0.36;
      addBox(b, cx0, cx1, solidBottomY, yTop + 0.14, zTop, zBot + 0.08, cheekHex, BUCKET.MATTE);
    }
  }
}

/**
 * Grounded white-painted split-rail pasture fence segment along either X or Z.
 * Vertical posts are 0.16 m wide; horizontal rails are 0.08 m wide (40 mm inset
 * from post faces -> zero Z-fighting and solid intersection at every post).
 */
function addSplitRailFence(b, {
  x0, z0, x1, z1, y = 0.0, posts = 4,
  postHex = RURAL_PAL.fenceWhite,
  railHex = RURAL_PAL.fenceShadow,
  height = 1.18,
  skipFirstPost = false,
  skipLastPost = false,
} = {}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.4) return;
  const ry = Math.atan2(-dz, dx);
  const xf = makeLocalXf(x0, z0, ry);
  const nPosts = Math.max(2, posts);
  for (let i = 0; i < nPosts; i++) {
    if (i === 0 && skipFirstPost) continue;
    if (i === nPosts - 1 && skipLastPost) continue;
    const lx = (i / (nPosts - 1)) * len;
    addLocalBox(b, xf, lx - 0.08, lx + 0.08, y, y + height, -0.08, 0.08, postHex, BUCKET.MATTE);
  }
  // Two horizontal rails cleanly embedded into post cores (trimmed 45 mm at skipped corners to avoid perpendicular rail overlap)
  const r0 = skipFirstPost ? 0.045 : 0.0;
  const r1 = skipLastPost ? len - 0.045 : len;
  addLocalBox(b, xf, r0, r1, y + height * 0.36, y + height * 0.48, -0.04, 0.04, railHex, BUCKET.MATTE, { bottom: true });
  addLocalBox(b, xf, r0, r1, y + height * 0.72, y + height * 0.84, -0.04, 0.04, railHex, BUCKET.MATTE, { bottom: true });
}

/**
 * Grounded highland alpine conifer (Korean fir/spruce) with continuous tapered
 * trunk penetrating deeply through 3 closed-bottom layered conical foliage tiers.
 */
function addAlpineConifer(b, { x = 0, z = 0, y = 0, scale = 1.0 } = {}) {
  const s = scale;
  // Continuous trunk from ground (-0.08 m) all the way up inside top foliage cone
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.08, y1: y + 5.6 * s, r0: 0.24 * s, r1: 0.08 * s, sides: 5, hex: RURAL_PAL.cedarDark, capTop: false });
  // 3 stacked closed-bottom foliage cones (capBot: true, zero floating canopies)
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.35 * s, y1: y + 3.65 * s, r0: 1.78 * s, r1: 0.56 * s, sides: 5, hex: RURAL_PAL.coniferShade, altHex: RURAL_PAL.coniferMid, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.85 * s, y1: y + 5.05 * s, r0: 1.42 * s, r1: 0.38 * s, sides: 5, hex: RURAL_PAL.coniferMid, altHex: RURAL_PAL.coniferSun, capTop: false, capBot: true });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 4.25 * s, y1: y + 6.45 * s, r0: 0.98 * s, r1: 0.04 * s, sides: 5, hex: RURAL_PAL.coniferSun, altHex: RURAL_PAL.coniferMid, capTop: false, capBot: true });
}

/**
 * Grounded deciduous broadleaf / camellia / zelkova tree (optional granite planter).
 * Continuous tapered trunk and angled limbs pierce deep into every foliage blob (0.00 mm gap).
 */
function addAnchoredBroadleafTree(b, {
  x = 0, z = 0, y = 0, scale = 0.92, seed = 1,
  withPlanter = true, planterW = 2.2, planterH = 0.42,
  shadeHex = PALETTE.zelkovaShade, midHex = PALETTE.zelkovaMid, sunHex = PALETTE.zelkovaSun,
  crownY = 4.3, crownRx = 1.95, crownRy = 1.15,
} = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (withPlanter) {
    const hw = planterW * 0.5;
    addBox(b, x - hw, x + hw, y, y + planterH, z - hw, z + hw, RURAL_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.06, x + hw + 0.06, y + planterH - 0.08, y + planterH + 0.06, z - hw - 0.06, z + hw + 0.06, RURAL_PAL.graniteBright, BUCKET.MATTE, { bottom: true });
    addBox(b, x - hw + 0.16, x + hw - 0.16, y + planterH - 0.02, y + planterH + 0.07, z - hw + 0.16, z + hw - 0.16, RURAL_PAL.soilDark, BUCKET.MATTE);
    by = y + planterH + 0.04;
  }

  addPolyFrustum(b, { cx: x, cz: z, y0: by - 0.12, y1: by + crownY * s, r0: 0.24 * s, r1: 0.12 * s, sides: 5, hex: '#5b4b3c' });
  addBlob(b, {
    x, y: by + (crownY + 0.10) * s, z,
    rx: crownRx * s, ry: crownRy * s, rz: (crownRx * 0.96) * s,
    shadeHex, midHex, sunHex, jit: 0.14, sub: 0, flattenBottom: 0.64, seed: seed + 17,
  });

  const a0 = rng() * 0.9;
  const ca = Math.cos(a0);
  const sa = Math.sin(a0);
  const pMid = [x, by + crownY * 0.50 * s, z];
  const limbs = [
    { dx: 1.12, dy: crownY * 0.30, dz: 0.52, rx: crownRx * 0.72, ry: crownRy * 0.76 },
  ];
  for (let i = 0; i < limbs.length; i++) {
    const lb = limbs[i];
    const rx = (lb.dx * ca - lb.dz * sa) * s;
    const rz = (lb.dx * sa + lb.dz * ca) * s;
    const tip = [pMid[0] + rx, pMid[1] + lb.dy * s, pMid[2] + rz];
    addStrut(b, pMid, tip, 0.10 * s, '#6c5a49', BUCKET.MATTE);
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.08 * s, z: tip[2],
      rx: lb.rx * s, ry: lb.ry * s, rz: (lb.rx * 0.94) * s,
      shadeHex, midHex, sunHex, jit: 0.14, sub: 0, flattenBottom: 0.64, seed: seed + 41 + i * 29,
    });
  }
}

/**
 * Thick closed-soffit steep gabled roof (ridge runs along either Z or X).
 * Returns exact analytic { topY, botY } at any cross-section coordinate so every
 * post, column, and gable closure caps strictly inside (botY + 0.04, topY - 0.04).
 */
function addClosedGabledRoof(b, {
  cx, cz, spanCross, spanRidge, eaveY, ridgeY, thick = 0.32,
  ridgeAxis = 'z',
  roofHex = RURAL_PAL.alpineSlate,
  roofAltHex = RURAL_PAL.alpineSlateDark,
  soffitHex = RURAL_PAL.cedarMid,
  fasciaHex = RURAL_PAL.timberBeam,
  ridgeBeamHex = RURAL_PAL.alpineSlateDark,
} = {}) {
  const halfC = spanCross * 0.5;
  const halfR = spanRidge * 0.5;
  const rise = ridgeY - eaveY;
  const topAt = (uAbs) => ridgeY - rise * (uAbs / halfC);
  const botAt = (uAbs) => topAt(uAbs) - thick;

  const pt = (u, y, v) => ridgeAxis === 'z' ? [cx + u, y, cz + v] : [cx + v, y, cz + u];
  const pushQ = (a, ptB, c, d, hex) => {
    if (ridgeAxis === 'z') b.pushQuad(BUCKET.MATTE, a, ptB, c, d, hex);
    else b.pushQuad(BUCKET.MATTE, d, c, ptB, a, hex);
  };

  // Left (-u) and Right (+u) thick roof slopes (top + closed soffit + outer eave fascia + front/rear rake fascias)
  const tL = eaveY, bL = eaveY - thick;
  const t0 = ridgeY, b0 = ridgeY - thick;
  const v0 = -halfR, v1 = halfR;

  // Left slope (u: -halfC -> 0)
  pushQ(pt(-halfC, tL, v1), pt(0, t0, v1), pt(0, t0, v0), pt(-halfC, tL, v0), roofHex); // top (+Y/-u outward)
  pushQ(pt(-halfC, bL, v0), pt(0, b0, v0), pt(0, b0, v1), pt(-halfC, bL, v1), soffitHex); // bottom (-Y/+u outward)
  pushQ(pt(-halfC, bL, v0), pt(-halfC, bL, v1), pt(-halfC, tL, v1), pt(-halfC, tL, v0), fasciaHex); // outer -u eave
  pushQ(pt(-halfC, bL, v1), pt(0, b0, v1), pt(0, t0, v1), pt(-halfC, tL, v1), fasciaHex); // front +v rake
  pushQ(pt(0, b0, v0), pt(-halfC, bL, v0), pt(-halfC, tL, v0), pt(0, t0, v0), fasciaHex); // rear -v rake

  // Right slope (u: 0 -> +halfC)
  pushQ(pt(0, t0, v1), pt(halfC, tL, v1), pt(halfC, tL, v0), pt(0, t0, v0), roofAltHex); // top (+Y/+u outward)
  pushQ(pt(0, b0, v0), pt(halfC, bL, v0), pt(halfC, bL, v1), pt(0, b0, v1), soffitHex); // bottom (-Y/-u outward)
  pushQ(pt(halfC, bL, v1), pt(halfC, bL, v0), pt(halfC, tL, v0), pt(halfC, tL, v1), fasciaHex); // outer +u eave
  pushQ(pt(0, b0, v1), pt(halfC, bL, v1), pt(halfC, tL, v1), pt(0, t0, v1), fasciaHex); // front +v rake
  pushQ(pt(halfC, bL, v0), pt(0, b0, v0), pt(0, t0, v0), pt(halfC, tL, v0), fasciaHex); // rear -v rake

  // Solid ridge cap beam cleanly sealing the apex
  if (ridgeAxis === 'z') {
    addBox(b, cx - 0.16, cx + 0.16, ridgeY - 0.08, ridgeY + 0.10, cz - halfR - 0.04, cz + halfR + 0.04, ridgeBeamHex, BUCKET.MATTE, { bottom: true });
  } else {
    addBox(b, cx - halfR - 0.04, cx + halfR + 0.04, ridgeY - 0.08, ridgeY + 0.10, cz - 0.16, cz + 0.16, ridgeBeamHex, BUCKET.MATTE, { bottom: true });
  }

  return { topAt, botAt };
}

/**
 * Closed triangular gable wall infill on both ends of a gabled building,
 * embedded cleanly into the roof slab thickness so there is 0.00 mm gap and 0 protrusion.
 */
function addClosedGableTriangles(b, {
  cx, cz, wallHalfCross, wallHalfRidge, wallTopY, roofTopAt, roofBotAt,
  ridgeAxis = 'z', hex = RURAL_PAL.cedarLight,
} = {}) {
  const yEdge = roofBotAt(wallHalfCross) + 0.08;
  const yPeak = roofBotAt(0) + 0.10;
  // Make sure peak and edge stay strictly below topAt - 0.05
  const yE = Math.min(yEdge, roofTopAt(wallHalfCross) - 0.06);
  const yP = Math.min(yPeak, roofTopAt(0) - 0.06);
  if (yP <= wallTopY + 0.05) return;

  if (ridgeAxis === 'z') {
    const zF = cz + wallHalfRidge;
    const zB = cz - wallHalfRidge;
    const xL = cx - wallHalfCross;
    const xR = cx + wallHalfCross;
    // Lower rectangular spandrel if yE > wallTopY, then gable triangle (+Z outward CCW)
    if (yE > wallTopY + 0.02) {
      b.pushQuad(BUCKET.MATTE, [xL, wallTopY, zF], [xR, wallTopY, zF], [xR, yE, zF], [xL, yE, zF], hex);
      b.pushQuad(BUCKET.MATTE, [xR, wallTopY, zB], [xL, wallTopY, zB], [xL, yE, zB], [xR, yE, zB], hex);
    }
    const base = Math.max(wallTopY, yE);
    b.pushTri(BUCKET.MATTE, [xL, base, zF], [xR, base, zF], [cx, yP, zF], hex); // +Z outward CCW
    b.pushTri(BUCKET.MATTE, [xR, base, zB], [xL, base, zB], [cx, yP, zB], hex); // -Z outward CCW
  } else {
    const xF = cx + wallHalfRidge;
    const xB = cx - wallHalfRidge;
    const zL = cz - wallHalfCross;
    const zR = cz + wallHalfCross;
    if (yE > wallTopY + 0.02) {
      b.pushQuad(BUCKET.MATTE, [xF, wallTopY, zR], [xF, wallTopY, zL], [xF, yE, zL], [xF, yE, zR], hex);
      b.pushQuad(BUCKET.MATTE, [xB, wallTopY, zL], [xB, wallTopY, zR], [xB, yE, zR], [xB, yE, zL], hex);
    }
    const base = Math.max(wallTopY, yE);
    b.pushTri(BUCKET.MATTE, [xF, base, zR], [xF, base, zL], [xF, yP, cz], hex); // +X outward CCW
    b.pushTri(BUCKET.MATTE, [xB, base, zL], [xB, base, zR], [xB, yP, cz], hex); // -X outward CCW
  }
}

/**
 * Thick closed-soffit curved octagonal Korean pavilion roof (palmo-jibung).
 * Emits outward CCW top giwa tiles, outward CCW bottom ceiling soffit,
 * outward CCW eave fascia, 8 corner hip rafters, and a 3-tier ceramic finial.
 * Zero floating 2-tri glow quads.
 */
function addClosedOctagonalPavilionRoof(b, {
  cx = 0, cz = 0, eaveR = 4.25, eaveY = 6.45, apexY = 9.95,
  thick = 0.30, sides = 8, rings = 2, eaveLift = 0.26,
  finialTopY = 11.00,
} = {}) {
  const n = Math.max(6, Math.round(sides));
  const off = Math.PI / n;
  const pt = (i, r, y) => {
    const a = off + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
  };
  const topYAtU = (u) => eaveY + (apexY - eaveY) * Math.pow(1 - u, 1.40) + eaveLift * Math.pow(u, 2.5);
  const botYAtU = (u) => topYAtU(u) - thick;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const r0 = Math.max(0.16, u0 * eaveR);
      const r1 = u1 * eaveR;
      const t0 = topYAtU(u0), t1 = topYAtU(u1);
      const b0 = botYAtU(u0), b1 = botYAtU(u1);
      const tileHex = (i + k) % 2 === 0 ? RURAL_PAL.giwaDark : RURAL_PAL.giwaMid;
      // Top roof slope (+Y outward CCW)
      b.pushQuad(BUCKET.MATTE, pt(j, r1, t1), pt(i, r1, t1), pt(i, r0, t0), pt(j, r0, t0), tileHex);
      // Closed bottom timber ceiling soffit (-Y outward CCW)
      b.pushQuad(BUCKET.MATTE, pt(i, r1, b1), pt(j, r1, b1), pt(j, r0, b0), pt(i, r0, b0), RURAL_PAL.cedarMid);
    }
    // Outer eave fascia closing top-to-bottom gap cleanly
    const tE = topYAtU(1);
    const bE = botYAtU(1);
    b.pushQuad(BUCKET.MATTE, pt(j, eaveR, bE), pt(i, eaveR, bE), pt(i, eaveR, tE), pt(j, eaveR, tE), RURAL_PAL.giwaEave);

    // Corner hip rafter struts anchored cleanly along the ridge hips
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const p0 = pt(i, Math.max(0.14, u0 * eaveR), topYAtU(u0) + 0.04);
      const p1 = pt(i, u1 * eaveR, topYAtU(u1) + 0.04);
      addStrut(b, p0, p1, 0.09, '#252b33', BUCKET.MATTE);
    }
  }

  // Close inner apex ceiling hole cleanly (-Y outward)
  const bApex = botYAtU(0);
  const apexCenter = [cx, bApex, cz];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.pushTri(BUCKET.MATTE, apexCenter, pt(i, 0.16, bApex), pt(j, 0.16, bApex), RURAL_PAL.cedarDark);
  }

  // 3-tier ceramic jeolbyeongtong lotus finial peaking at exact finialTopY
  const fBase = apexY - 0.12;
  const fH = Math.max(0.40, finialTopY - fBase);
  addPolyFrustum(b, { cx, cz, y0: fBase, y1: fBase + fH * 0.34, r0: 0.42, r1: 0.30, sides: 6, hex: RURAL_PAL.giwaDark, capTop: true });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.32, y1: fBase + fH * 0.68, r0: 0.28, r1: 0.34, sides: 6, hex: RURAL_PAL.giwaMid, capTop: true });
  addPolyFrustum(b, { cx, cz, y0: fBase + fH * 0.66, y1: finialTopY, r0: 0.24, r1: 0.03, sides: 6, hex: RURAL_PAL.copperCap, capTop: true });

  return {
    topYAtR: (r) => topYAtU(Math.min(1, Math.max(0, r / eaveR))),
    botYAtR: (r) => botYAtU(Math.min(1, Math.max(0, r / eaveR))),
  };
}

// ============================================================================
// Archetype 1: shared-kr-highland-ranch.glb
// Highland Ranch Steep-Gabled Timber Observatory Lodge & Windmill Hillock
// Footprint: 38.0 x 28.0 m | Height: 15.50 m | Deep Skirt: minY = -6.50 m
// ============================================================================

function buildHighlandRanch() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.97, 0.80, 0.45],
    seed: 6101,
  });

  // 1) Highland Meadow Plinth & Deep Fieldstone Retaining Skirt (38.0 x 28.0 m, minY = -6.50 m)
  addTerrainPlinthSkirt(b, {
    x0: -18.4, x1: 18.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: RURAL_PAL.meadowBright,
    sideHex: RURAL_PAL.fieldstoneDark,
    copingHex: RURAL_PAL.fieldstoneMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded non-overlapping gravel/flagstone meadow walkways seated flush at y = 0.0..0.045 m (zero hovering sheets)
  addBox(b, -4.4, 4.4, 0.0, 0.045, 6.4, 13.0, RURAL_PAL.gravelPath, BUCKET.MATTE);
  addBox(b, -13.4, 12.6, 0.0, 0.045, 3.0, 6.4, RURAL_PAL.gravelPath, BUCKET.MATTE);
  addBox(b, 8.6, 13.2, 0.0, 0.045, -1.6, 3.0, RURAL_PAL.gravelPath, BUCKET.MATTE);

  // Central Elevated Timber & Stone Meadow Overlook Platform (x: -2.4..5.2, z: -9.8..-4.6)
  addBox(b, -2.4, 5.2, 0.0, 0.42, -9.8, -4.6, RURAL_PAL.fieldstoneMid, BUCKET.MATTE);
  addBox(b, -2.2, 5.0, 0.42, 0.50, -9.6, -4.8, RURAL_PAL.cedarBright, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: -0.6, x1: 3.4, zTop: -4.6, zBot: -3.2, yBot: 0.0, yTop: 0.48, steps: 2,
    stepHex: RURAL_PAL.cedarLight, altHex: RURAL_PAL.cedarMid, cheekHex: RURAL_PAL.fieldstoneDark,
    withCheeks: false,
  });
  // Overlook north wooden safety railing (posts + embedded top/mid rails)
  addSplitRailFence(b, {
    x0: -2.0, z0: -9.4, x1: 4.8, z1: -9.4, y: 0.50, posts: 3,
    postHex: RURAL_PAL.cedarDark, railHex: RURAL_PAL.cedarLight, height: 1.05,
  });

  // 2) West Steep-Gabled Alpine Ranch Observatory Lodge (inside coll [-15.0, -4.0, -8.5, 2.5, 11.0])
  const lxC = -9.5;
  const lzC = -3.0;
  // Grounded fieldstone podium (y: 0.0..0.60 m) + broad front entrance steps flush at y = 0.0
  addBox(b, -14.8, -4.2, 0.0, 0.60, -8.3, 2.4, RURAL_PAL.fieldstoneDark, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: -12.2, x1: -6.8, zTop: 2.4, zBot: 3.8, yBot: 0.0, yTop: 0.60, steps: 2,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneMid,
  });
  // Lower rusticated river-stone ground story (x: -14.3..-4.7, z: -7.8..1.2, y: 0.60..3.95 m)
  addBox(b, -14.3, -4.7, 0.60, 3.95, -7.8, 1.2, RURAL_PAL.fieldstoneLight, BUCKET.MATTE);
  // Upper warm honey-cedar timber story (x: -14.1..-4.9, z: -7.6..1.0, y: 3.95..6.85 m)
  addBox(b, -14.1, -4.9, 3.95, 6.85, -7.6, 1.0, RURAL_PAL.cedarLight, BUCKET.MATTE);

  // Anchored solid 3D windows on ground & second stories (+Z front, +X east pasture side)
  addSolidWindowWall(b, {
    u0: -13.3, u1: -5.7, y0: 0.95, y1: 3.55, wallCoord: 1.20,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RURAL_PAL.timberBeam, spandrelHex: RURAL_PAL.cedarDark,
    glassHex: RURAL_PAL.glassSky, glowHex: RURAL_PAL.glowWarm,
    litMask: () => true,
  });
  addSolidWindowWall(b, {
    u0: -12.9, u1: -6.1, y0: 4.30, y1: 6.45, wallCoord: 1.00,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RURAL_PAL.timberBeam, spandrelHex: RURAL_PAL.cedarDark,
    glassHex: RURAL_PAL.glassBright, glowHex: RURAL_PAL.glowSoft,
    litMask: () => true,
  });
  addSolidWindowWall(b, {
    u0: -6.4, u1: -0.2, y0: 4.30, y1: 6.45, wallCoord: -4.90,
    face: '+x', bays: 1, floors: 1,
    mullionHex: RURAL_PAL.timberBeam, spandrelHex: RURAL_PAL.cedarDark,
    glassHex: RURAL_PAL.glassMid, glowHex: RURAL_PAL.glowWarm,
    litMask: () => true,
  });

  // Cantilevered second-floor timber viewing balcony (x: -14.5..-4.5, z: 1.0..2.45, y: 3.84..4.12 m)
  addBox(b, -14.5, -4.5, 3.84, 4.12, 0.92, 2.45, RURAL_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  // Lower veranda support posts grounded on stone podium (y: 0.60..3.90 m, embedded 6 cm into balcony deck)
  for (const px of [-13.9, -11.0, -8.0, -5.1]) {
    addPillar(b, px - 0.16, px + 0.16, 0.60, 3.90, 1.98, 2.30, RURAL_PAL.timberBeam, BUCKET.MATTE);
  }
  // Balcony timber safety rail along front edge (z = 2.30, y: 4.12..5.14 m)
  addSplitRailFence(b, {
    x0: -14.2, z0: 2.30, x1: -4.8, z1: 2.30, y: 4.12, posts: 4,
    postHex: RURAL_PAL.timberBeam, railHex: RURAL_PAL.cedarBright, height: 1.00,
  });
  // Downward warm balcony soffit light recessed flush inside timber housing ({ top: false, bottom: true })
  addBox(b, -11.4, -7.6, 3.74, 3.86, 1.48, 1.96, RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
  addBox(b, -11.1, -7.9, 3.68, 3.76, 1.54, 1.90, RURAL_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // Thick Steep Alpine Gabled Roof (ridge along Z, eaveY = 6.55 m, ridgeY = 10.90 m, ridge cap = 11.00 m)
  const lodgeRoof = addClosedGabledRoof(b, {
    cx: lxC, cz: lzC + 0.25,
    spanCross: 11.2, spanRidge: 11.5,
    eaveY: 6.55, ridgeY: 10.90, thick: 0.34,
    ridgeAxis: 'z',
    roofHex: RURAL_PAL.alpineRedRoof,
    roofAltHex: RURAL_PAL.alpineRedDark,
    soffitHex: RURAL_PAL.cedarMid,
    fasciaHex: RURAL_PAL.timberBeam,
    ridgeBeamHex: RURAL_PAL.alpineSlateDark,
  });
  // Closed triangular gable walls reaching cleanly inside roof slab thickness (0.00 mm gap, 0 protrusion)
  addClosedGableTriangles(b, {
    cx: lxC, cz: -3.3, wallHalfCross: 4.6, wallHalfRidge: 4.3,
    wallTopY: 6.85, roofTopAt: lodgeRoof.topAt, roofBotAt: lodgeRoof.botAt,
    ridgeAxis: 'z', hex: RURAL_PAL.cedarLight,
  });
  // Upper front gable balcony support posts capped strictly inside (botAt + 0.08, topAt - 0.08)
  for (const px of [-13.9, -11.0, -8.0, -5.1]) {
    const uAbs = Math.abs(px - lxC);
    const postTop = Math.min(lodgeRoof.topAt(uAbs) - 0.08, lodgeRoof.botAt(uAbs) + 0.12);
    addPillar(b, px - 0.14, px + 0.14, 4.10, postTop, 2.00, 2.28, RURAL_PAL.timberBeam, BUCKET.MATTE);
  }
  // Upper front gable accent timber window box embedded cleanly in gable wall (y: 7.45..9.15 m)
  addBox(b, lxC - 1.45, lxC + 1.45, 7.45, 9.15, 0.94, 1.18, RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
  addBox(b, lxC - 1.25, lxC + 1.25, 7.65, 8.95, 1.12, 1.23, RURAL_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  // Fieldstone alpine chimney stack rising solidly through west roof slope
  addBox(b, -13.6, -12.3, 0.60, 10.35, -5.4, -4.1, RURAL_PAL.fieldstoneMid, BUCKET.MATTE);
  addBox(b, -13.75, -12.15, 10.35, 10.62, -5.55, -3.95, RURAL_PAL.alpineSlateDark, BUCKET.MATTE, { bottom: true });

  // 3) East Iconic Tapered Highland Ranch Windmill Tower (cx = 11.0, cz = -5.0, peak = 15.50 m)
  // Fits strictly inside coll [7.5, 14.5, -8.5, -1.5, 15.5]
  const wx = 11.0;
  const wz = -5.0;
  // Stepped fieldstone mound base (y: 0.0..1.60 m) + south stone entrance steps
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 0.0, y1: 0.80, r0: 3.45, r1: 3.15, sides: 8, hex: RURAL_PAL.fieldstoneDark, altHex: RURAL_PAL.fieldstoneMid });
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 0.80, y1: 1.60, r0: 2.95, r1: 2.68, sides: 8, hex: RURAL_PAL.fieldstoneMid, altHex: RURAL_PAL.fieldstoneLight });
  addGroundedSteps(b, {
    x0: wx - 1.15, x1: wx + 1.15, zTop: wz + 2.35, zBot: wz + 3.65, yBot: 0.0, yTop: 1.56, steps: 3,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneDark,
  });
  // Lower battered fieldstone tower drum (y: 1.60..5.60 m)
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 1.60, y1: 5.60, r0: 2.45, r1: 1.98, sides: 8, hex: RURAL_PAL.fieldstoneLight, altHex: RURAL_PAL.fieldstoneMid });
  // Mid cream-plaster & cedar-banded octagonal tower shaft (exact seam at 5.60 and 8.95 m -> zero overlapping slopes)
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 5.60, y1: 8.95, r0: 1.98, r1: 1.64, sides: 8, hex: RURAL_PAL.plasterCream, altHex: RURAL_PAL.plasterWarm });
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 8.95, y1: 11.65, r0: 1.64, r1: 1.38, sides: 8, hex: RURAL_PAL.cedarLight, altHex: RURAL_PAL.cedarMid });
  // Projecting cedar collar gallery ring at y = 8.85..9.15 m
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 8.85, y1: 9.15, r0: 2.02, r1: 2.02, sides: 8, hex: RURAL_PAL.timberBeam, capBot: true });
  // Grounded timber entrance portal & upper windmill tower glowing lantern windows (+Z & -Z)
  addBox(b, wx - 0.72, wx + 0.72, 1.56, 3.65, wz + 1.80, wz + 2.42, RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
  addBox(b, wx - 0.50, wx + 0.50, 1.78, 3.40, wz + 2.34, wz + 2.48, RURAL_PAL.glowWarm, BUCKET.GLOW, { bottom: true });
  for (const sgn of [-1, 1]) {
    const wy0 = 6.50, wy1 = 7.85;
    const zNear = wz + sgn * 1.48;
    const zFrame = wz + sgn * 1.88;
    const zGlow0 = wz + sgn * 1.82;
    const zGlow1 = wz + sgn * 1.94;
    addBox(b, wx - 0.46, wx + 0.46, wy0, wy1, Math.min(zNear, zFrame), Math.max(zNear, zFrame), RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
    addBox(b, wx - 0.30, wx + 0.30, wy0 + 0.16, wy1 - 0.16, Math.min(zGlow0, zGlow1), Math.max(zGlow0, zGlow1), RURAL_PAL.glowAmber, BUCKET.GLOW, { bottom: true });
  }
  // Steep octagonal dark-slate conical windmill cap roof (y: 11.55..13.85 m, capBot: true) + copper finial
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 11.55, y1: 13.85, r0: 1.76, r1: 0.16, sides: 8, hex: RURAL_PAL.alpineSlate, altHex: RURAL_PAL.alpineSlateDark, capBot: true });
  addPolyFrustum(b, { cx: wx, cz: wz, y0: 13.80, y1: 14.35, r0: 0.16, r1: 0.04, sides: 6, hex: RURAL_PAL.copperCap });

  // Horizontal Windmill Nacelle & Rotor Hub projecting cleanly forward (+Z) with >= 500 mm tower clearance!
  // Tower radius at y = 11.95 m is <= 1.40 m (z_front <= -3.60 m). Rotor hub sits at z = -2.85 m (750 mm clear!).
  const hubY = 11.95;
  const hubZ = wz + 2.15; // = -2.85 m
  addBox(b, wx - 0.46, wx + 0.46, hubY - 0.46, hubY + 0.46, wz - 0.40, hubZ - 0.12, RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
  addBox(b, wx - 0.36, wx + 0.36, hubY - 0.36, hubY + 0.36, hubZ - 0.24, hubZ + 0.24, RURAL_PAL.steelDark, BUCKET.MATTE, { bottom: true });

  // 4 Angled Wooden Windmill Blades in X-pose (45, 135, 225, 315 deg -> exact peak = 15.50 m!)
  const bladeLen = 4.355;
  for (let i = 0; i < 4; i++) {
    const ang = (i * 0.5 + 0.25) * Math.PI;
    // Solid main wooden spar penetrating deep into hub (u: -0.10..bladeLen, v: -0.09..+0.09, w: -0.09..+0.09)
    addXYRotatedBox(b, wx, hubY, hubZ, ang, -0.10, bladeLen, -0.09, 0.09, -0.09, 0.09, RURAL_PAL.timberBeam, BUCKET.MATTE);
    // Solid outer sail edge rail connected to main spar by 2 transverse lattice crossbars
    addXYRotatedBox(b, wx, hubY, hubZ, ang, 0.95, bladeLen - 0.08, 0.64, 0.74, -0.045, 0.045, RURAL_PAL.cedarDark, BUCKET.MATTE);
    for (const ru of [1.02, 4.22]) {
      addXYRotatedBox(b, wx, hubY, hubZ, ang, ru - 0.06, ru + 0.06, 0.04, 0.70, -0.045, 0.045, RURAL_PAL.cedarDark, BUCKET.MATTE);
    }
    // Warm ivory-cream wooden sail slat panel embedded inside crossbars (w: -0.02..+0.02 -> 25 mm distinct from crossbars)
    addXYRotatedBox(b, wx, hubY, hubZ, ang, 1.10, bladeLen - 0.16, 0.12, 0.62, -0.02, 0.02, RURAL_PAL.fenceWhite, BUCKET.MATTE);
  }

  // 4) Iconic White Split-Rail Pasture Fences Framing Open Meadow Corridors (corner posts emitted once)
  addSplitRailFence(b, { x0: -17.6, z0: 12.6, x1: -5.4, z1: 12.6, y: 0.0, posts: 3 });
  addSplitRailFence(b, { x0: 5.4, z0: 12.6, x1: 17.6, z1: 12.6, y: 0.0, posts: 3 });
  addSplitRailFence(b, { x0: -17.6, z0: 12.6, x1: -17.6, z1: 2.2, y: 0.0, posts: 3, skipFirstPost: true });
  addSplitRailFence(b, { x0: 17.6, z0: 12.6, x1: 17.6, z1: 0.4, y: 0.0, posts: 3, skipFirstPost: true });
  addSplitRailFence(b, { x0: -17.6, z0: -12.4, x1: 17.6, z1: -12.4, y: 0.0, posts: 5 });

  // Grounded Timber Ranch Trail Signboard on South-East Plaza (board trimmed strictly inside flanking posts)
  const sx = 6.2, sz = 9.4;
  addBox(b, sx - 1.35, sx - 1.17, 0.0, 2.45, sz - 0.09, sz + 0.09, RURAL_PAL.timberBeam, BUCKET.MATTE);
  addBox(b, sx + 1.17, sx + 1.35, 0.0, 2.45, sz - 0.09, sz + 0.09, RURAL_PAL.timberBeam, BUCKET.MATTE);
  addBox(b, sx - 1.55, sx + 1.55, 2.38, 2.66, sz - 0.24, sz + 0.24, RURAL_PAL.alpineRedDark, BUCKET.MATTE, { bottom: true });
  addBox(b, sx - 1.17, sx + 1.17, 1.12, 2.28, sz - 0.05, sz + 0.05, RURAL_PAL.plasterWarm, BUCKET.MATTE, { bottom: true });

  // 5) Grounded Alpine Conifers, Timber Benches & Warm Meadow Path Lanterns
  addAlpineConifer(b, { x: -16.2, z: -10.0, y: 0.0, scale: 1.05 });
  addAlpineConifer(b, { x: -16.0, z: 7.8, y: 0.0, scale: 0.92 });
  addAlpineConifer(b, { x: 16.0, z: -10.2, y: 0.0, scale: 1.02 });
  addAlpineConifer(b, { x: 15.6, z: 8.6, y: 0.0, scale: 0.96 });

  addRuralBench(b, { x: -6.8, z: 9.2, y: 0.0, ry: 0.0, length: 2.3 });
  addRuralBench(b, { x: 12.6, z: 9.2, y: 0.0, ry: 0.0, length: 2.3 });

  for (const [lx, lz] of [
    [-4.8, 11.4], [4.8, 11.4], [-4.8, 5.2], [4.8, 5.2],
  ]) {
    addPathLantern(b, { x: lx, z: lz, y: 0.0, postHex: RURAL_PAL.timberBeam });
  }

  return b;
}

// ============================================================================
// Archetype 2: shared-kr-tea-terrace-pavilion.glb
// Stepped Contour Green Tea Terraces, Octagonal Viewing Pavilion & Tea Shelter
// Footprint: 36.0 x 26.0 m | Height: 11.00 m | Deep Skirt: minY = -6.50 m
// ============================================================================

/**
 * Sculpted rounded-top evergreen tea hedge row seated solidly on its terrace bench.
 * Base prism + chamfered crown prism give rich Boseong/Hadong contour striping.
 */
function addTeaHedgeRow(b, { x0, x1, zCenter, yBase, halfW = 0.62, height = 0.78, shadeHex = RURAL_PAL.teaShade, topHex = RURAL_PAL.teaSun } = {}) {
  const xa = Math.min(x0, x1);
  const xb = Math.max(x0, x1);
  if (xb - xa < 0.8) return;
  const hLow = height * 0.58;
  // Grounded solid hedge lower body overlapping terrace top by 4 cm (top covered by chamfered crown)
  addBox(b, xa, xb, yBase - 0.04, yBase + hLow, zCenter - halfW, zCenter + halfW, shadeHex, BUCKET.MATTE, { top: false });
  // Chamfered sunlit crown mound sitting solidly on top of lower body
  addTaperedBox(
    b,
    xa, xb, zCenter - halfW, zCenter + halfW,
    xa + 0.16, xb - 0.16, zCenter - halfW * 0.62, zCenter + halfW * 0.62,
    yBase + hLow, yBase + height,
    topHex, true, BUCKET.MATTE
  );
}

function buildTeaTerracePavilion() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.68, metal: 0.08 },
    emissive: [0.97, 0.81, 0.46],
    seed: 6201,
  });

  // 1) Contour Hillside Tea Plinth & Deep Stone Skirt (36.0 x 26.0 m, minY = -6.50 m)
  addTerrainPlinthSkirt(b, {
    x0: -17.4, x1: 17.4, z0: -12.4, z1: 12.4,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: RURAL_PAL.meadowMid,
    sideHex: RURAL_PAL.fieldstoneDark,
    copingHex: RURAL_PAL.fieldstoneMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // South entry stone landing seated flush at y = 0.0..0.05 m
  addBox(b, -4.6, 4.6, 0.0, 0.05, 8.8, 12.1, RURAL_PAL.flagstoneLight, BUCKET.MATTE);

  // 2) Stepped Hillside Earth Terraces & Layered Evergreen Tea Hedge Contours
  // Terraces rise smoothly from south (+Z) to north (-Z), split around central staircase corridor (x: -2.6..+2.8)
  // Solid non-overlapping stone-faced earth terrace benches (south tiers full width outside central stair; north ridge behind buildings)
  // West lower terraces (z: 4.8..9.6 at y=0.55, z: 1.6..4.8 at y=1.10)
  addBox(b, -16.8, -3.2, 0.0, 0.55, 4.8, 9.6, RURAL_PAL.soilTerrace, BUCKET.MATTE);
  addBox(b, -16.8, -3.2, 0.0, 1.10, 1.8, 4.8, RURAL_PAL.soilTerrace, BUCKET.MATTE);
  // West north-rear upper ridge terrace behind tea-house (z: -11.8..-8.4 at y=2.10)
  addBox(b, -16.8, -3.2, 0.0, 2.10, -11.8, -8.4, RURAL_PAL.soilTerrace, BUCKET.MATTE);
  // East lower terraces (z: 4.8..9.6 at y=0.55, z: 0.8..4.8 at y=1.10)
  addBox(b, 3.4, 16.8, 0.0, 0.55, 4.8, 9.6, RURAL_PAL.soilTerrace, BUCKET.MATTE);
  addBox(b, 3.4, 16.8, 0.0, 1.10, 0.8, 4.8, RURAL_PAL.soilTerrace, BUCKET.MATTE);
  // East north-rear upper ridge terrace behind pavilion (z: -11.8..-7.6 at y=2.20)
  addBox(b, 3.4, 16.8, 0.0, 2.20, -11.8, -7.6, RURAL_PAL.soilTerrace, BUCKET.MATTE);

  // Sculpted evergreen green tea hedge rows on every open terrace bench (>= 0.45 m picking aisles, zero Z-fighting)
  // Front-south ground-level contour strips (z = 10.9, y = 0.0)
  addTeaHedgeRow(b, { x0: -16.4, x1: -5.4, zCenter: 10.9, yBase: 0.0, halfW: 0.62, height: 0.76, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });
  addTeaHedgeRow(b, { x0: 5.4, x1: 16.4, zCenter: 10.9, yBase: 0.0, halfW: 0.62, height: 0.76, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });
  // Tier 1 (y = 0.55): two rhythmic tea rows per side (z = 8.4 and z = 6.2)
  for (const [tz, sHex, tHex] of [[8.4, RURAL_PAL.teaMid, RURAL_PAL.teaSun], [6.2, RURAL_PAL.teaShade, RURAL_PAL.teaMid]]) {
    addTeaHedgeRow(b, { x0: -16.2, x1: -3.8, zCenter: tz, yBase: 0.55, halfW: 0.62, height: 0.78, shadeHex: sHex, topHex: tHex });
    addTeaHedgeRow(b, { x0: 4.0, x1: 16.2, zCenter: tz, yBase: 0.55, halfW: 0.62, height: 0.78, shadeHex: sHex, topHex: tHex });
  }
  // Tier 2 (y = 1.10): tea rows along z = 3.5 (and east z = 1.8)
  addTeaHedgeRow(b, { x0: -16.2, x1: -11.8, zCenter: 3.4, yBase: 1.10, halfW: 0.60, height: 0.76, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });
  addTeaHedgeRow(b, { x0: 4.0, x1: 16.2, zCenter: 3.4, yBase: 1.10, halfW: 0.60, height: 0.76, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });
  addTeaHedgeRow(b, { x0: 12.2, x1: 16.2, zCenter: 1.7, yBase: 1.10, halfW: 0.52, height: 0.72, shadeHex: RURAL_PAL.teaMid, topHex: RURAL_PAL.teaSun });
  // Upper North Ridge Contours (y = 2.10 west, y = 2.20 east): sweeping tea rows along z = -9.6 and z = -11.0
  addTeaHedgeRow(b, { x0: -16.2, x1: -3.8, zCenter: -10.1, yBase: 2.10, halfW: 0.66, height: 0.80, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });
  addTeaHedgeRow(b, { x0: 4.0, x1: 16.2, zCenter: -9.8, yBase: 2.20, halfW: 0.66, height: 0.82, shadeHex: RURAL_PAL.teaShade, topHex: RURAL_PAL.teaSun });

  // 3) Central Stone-and-Timber Garden Stairway Ascending Monotonically from y = 0.0 to Upper Ridge Deck (y = 2.20 m)
  // Flight 1: y = 0.0 -> 0.75 m (z: 8.8 -> 6.2), Landing 1 (z: 6.2 -> 4.2, y = 0.75)
  addGroundedSteps(b, {
    x0: -2.2, x1: 2.4, zTop: 6.2, zBot: 8.8, yBot: 0.0, yTop: 0.75, solidBottomY: 0.0, steps: 3,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneMid,
  });
  addBox(b, -2.56, 2.76, 0.0, 0.75, 4.2, 6.2, RURAL_PAL.graniteLight, BUCKET.MATTE);
  // Flight 2: y = 0.75 -> 1.50 m (z: 4.2 -> 1.4, treads [1.00, 1.25, 1.50]), Landing 2 (z: 1.4 -> -1.4, y = 1.50)
  addGroundedSteps(b, {
    x0: -2.2, x1: 2.4, zTop: 1.4, zBot: 4.2, yBot: 0.75, yTop: 1.50, solidBottomY: 0.0, steps: 3,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneMid,
    withCheeks: false,
  });
  addBox(b, -2.56, 2.76, 0.0, 1.50, -1.4, 1.4, RURAL_PAL.graniteLight, BUCKET.MATTE);
  // Flight 3: y = 1.50 -> 2.20 m (z: -1.4 -> -4.2, treads [1.73, 1.97, 2.20]), Upper Ridge Viewing Deck (z: -11.4 -> -4.2, y = 2.20)
  addGroundedSteps(b, {
    x0: -2.2, x1: 2.4, zTop: -4.2, zBot: -1.4, yBot: 1.50, yTop: 2.20, solidBottomY: 0.0, steps: 3,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneMid,
    withCheeks: false,
  });
  addBox(b, -2.6, 2.8, 0.0, 2.20, -11.2, -4.2, RURAL_PAL.fieldstoneMid, BUCKET.MATTE);
  addBox(b, -2.4, 2.6, 2.20, 2.28, -11.0, -4.4, RURAL_PAL.cedarBright, BUCKET.MATTE);
  addSplitRailFence(b, {
    x0: -2.2, z0: -10.8, x1: 2.4, z1: -10.8, y: 2.28, posts: 3,
    postHex: RURAL_PAL.timberBeam, railHex: RURAL_PAL.cedarLight, height: 1.02,
  });

  // 4) East Ridge Elevated Octagonal Korean Timber Viewing Pavilion (cx = 10.2, cz = -3.5, peak = 11.00 m)
  // Fits strictly inside coll [6.5, 14.0, -7.5, 0.5, 11.0]
  const px = 10.2;
  const pz = -3.5;
  // Grounded octagonal granite stylobate rising cleanly from y = 0.0 to y = 2.85 m
  addPolyFrustum(b, { cx: px, cz: pz, y0: 0.0, y1: 1.55, r0: 3.72, r1: 3.55, sides: 8, hex: RURAL_PAL.graniteDark, altHex: RURAL_PAL.graniteMid });
  addPolyFrustum(b, { cx: px, cz: pz, y0: 1.55, y1: 2.85, r0: 3.52, r1: 3.36, sides: 8, hex: RURAL_PAL.graniteMid, altHex: RURAL_PAL.graniteBright });
  // Timber maru floor deck (y: 2.85..3.08 m)
  addPolyFrustum(b, { cx: px, cz: pz, y0: 2.85, y1: 3.08, r0: 3.32, r1: 3.32, sides: 8, hex: RURAL_PAL.cedarBright });
  // West access stairs connecting central landing (y = 1.50 m) cleanly up to pavilion deck (y = 2.85 m)
  addBox(b, 2.76, 6.90, 0.0, 1.50, -4.6, -2.4, RURAL_PAL.graniteMid, BUCKET.MATTE);
  for (let s = 0; s < 3; s++) {
    const sy1 = 1.50 + ((s + 1) / 3) * (2.85 - 1.50);
    const sx0 = 4.50 + s * 0.80;
    const sx1 = sx0 + 0.80;
    addBox(b, sx0, sx1, 1.50, sy1, -4.45, -2.55, s % 2 === 0 ? RURAL_PAL.graniteBright : RURAL_PAL.graniteLight, BUCKET.MATTE);
  }

  // Thick Closed-Soffit Curved Octagonal Korean Pavilion Roof (peaking cleanly at exact 11.00 m!)
  const octRoof = addClosedOctagonalPavilionRoof(b, {
    cx: px, cz: pz, eaveR: 4.28, eaveY: 6.45, apexY: 9.96,
    thick: 0.30, sides: 8, rings: 2, eaveLift: 0.26, finialTopY: 11.00,
  });

  // 8 Cylindrical Timber Columns on Stone Bases (colR = 2.72 m), capped strictly inside triangulated octagonal roof slab
  // Inner soffit rises to ~7.313 m and outer roof top drops to ~7.448 m -> colTopY = 7.365 m gives > +50 mm embed AND > +80 mm top clearance
  const colR = 2.72;
  const colTopY = 7.365;
  const offOct = Math.PI / 8;
  const colPts = [];
  for (let i = 0; i < 8; i++) {
    const a = offOct + (i / 8) * Math.PI * 2;
    const cxCol = px + Math.cos(a) * colR;
    const czCol = pz + Math.sin(a) * colR;
    colPts.push([cxCol, czCol, a]);
    // Stone column base (juchutdol)
    addPolyFrustum(b, { cx: cxCol, cz: czCol, y0: 3.06, y1: 3.34, r0: 0.25, r1: 0.20, sides: 5, hex: RURAL_PAL.graniteBright });
    // Tapered timber column reaching strictly inside closed roof soffit (0.00 mm gap, 0 protrusion)
    addPolyFrustum(b, { cx: cxCol, cz: czCol, y0: 3.30, y1: colTopY, r0: 0.16, r1: 0.145, sides: 5, hex: RURAL_PAL.cedarMid, capTop: false });
  }
  // Upper octagonal timber ring lintel (changbang), railing panels (7 sides, leaving west stair bay open), and solid under-eave warm lantern blocks
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const [xA, zA] = colPts[i];
    const [xB, zB] = colPts[j];
    const midX = (xA + xB) * 0.5;
    const midZ = (zA + zB) * 0.5;
    const segLen = Math.hypot(xB - xA, zB - zA);
    const rySeg = Math.atan2(-(zB - zA), xB - xA);
    const xfSeg = makeLocalXf(midX, midZ, rySeg);
    // Upper structural ring beam cleanly tying columns together (+-0.075 m leaves >= 44 mm clear of pentagon column faces)
    addLocalBox(b, xfSeg, -segLen * 0.5, segLen * 0.5, 6.08, 6.44, -0.075, 0.075, RURAL_PAL.timberBeam, BUCKET.MATTE, { bottom: true });
    // Solid downward-facing warm lantern diffuser recessed cleanly on ring beam underside (+-0.050 m leaves 25 mm inset from beam sides)
    if (i % 2 === 0) {
      addLocalBox(b, xfSeg, -segLen * 0.34, segLen * 0.34, 6.00, 6.09, -0.050, 0.050, RURAL_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });
    }
    // Carved wooden balustrade on 7 sides (skip west stair entry side where midX < px - 2.0)
    if (midX > px - 2.0) {
      addLocalBox(b, xfSeg, -segLen * 0.48, segLen * 0.48, 3.16, 3.80, -0.06, 0.06, RURAL_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
    }
  }

  // 5) West Terrace Cedar Tea-House Rest Shelter (inside coll [-14.5, -4.5, -8.5, 1.5, 8.5])
  const txC = -9.5;
  const tzC = -3.4;
  // Grounded granite foundation (y: 0.0..1.10 m) & front steps flush at y = 0.0 rising to veranda deck (1.24 m)
  addBox(b, -14.2, -4.8, 0.0, 1.10, -8.2, 1.4, RURAL_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -14.0, -5.0, 1.10, 1.24, -0.2, 1.38, RURAL_PAL.cedarBright, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: -11.4, x1: -7.6, zTop: 1.4, zBot: 3.1, yBot: 0.0, yTop: 1.24, steps: 3,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneDark,
  });
  // Warm cream-plaster & cedar timber tea-house walls (x: -13.6..-5.4, z: -7.6..-0.2, y: 1.10..4.60 m; top sealed by aligned gable cap below)
  addBox(b, -13.6, -5.4, 1.10, 4.60, -7.6, -0.2, RURAL_PAL.plasterCream, BUCKET.MATTE, { top: false });
  // Anchored traditional Korean lattice-style glazed tea-room facade (+Z & +X)
  addSolidWindowWall(b, {
    u0: -12.8, u1: -6.2, y0: 1.40, y1: 4.10, wallCoord: -0.20,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RURAL_PAL.cedarDark, spandrelHex: RURAL_PAL.timberBeam,
    glassHex: RURAL_PAL.glassSky, glowHex: RURAL_PAL.glowWarm,
    litMask: () => true,
  });
  addSolidWindowWall(b, {
    u0: -6.4, u1: -1.4, y0: 1.45, y1: 4.05, wallCoord: -5.40,
    face: '+x', bays: 1, floors: 1,
    mullionHex: RURAL_PAL.cedarDark, spandrelHex: RURAL_PAL.timberBeam,
    glassHex: RURAL_PAL.glassMid, glowHex: RURAL_PAL.glowSoft,
    litMask: () => true,
  });
  // Thick Pitched Korean Giwa Gabled Roof (ridge along X at z = tzC = -3.4, eaveY = 4.45 m, ridgeY = 8.30 m, ridge cap = 8.40 m)
  const teaRoof = addClosedGabledRoof(b, {
    cx: txC, cz: tzC,
    spanCross: 10.2, spanRidge: 9.8,
    eaveY: 4.45, ridgeY: 8.30, thick: 0.30,
    ridgeAxis: 'x',
    roofHex: RURAL_PAL.giwaDark,
    roofAltHex: RURAL_PAL.giwaMid,
    soffitHex: RURAL_PAL.cedarMid,
    fasciaHex: RURAL_PAL.giwaEave,
    ridgeBeamHex: '#252b33',
  });
  // Closed manifold tea-house gable infill aligned exactly to roof ridge z = tzC = -3.4 (+100 mm inside soffit, -200 mm below outer tiles)
  const gWallY = 4.60;
  const yNorth = teaRoof.botAt(Math.abs(-7.6 - tzC)) + 0.10;
  const yRidge = teaRoof.botAt(0) + 0.10;
  const ySouth = teaRoof.botAt(Math.abs(-0.2 - tzC)) + 0.10;
  // East (+X at -5.4) two outward-CCW quads
  b.pushQuad(BUCKET.MATTE, [-5.4, gWallY, tzC], [-5.4, gWallY, -7.6], [-5.4, yNorth, -7.6], [-5.4, yRidge, tzC], RURAL_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [-5.4, gWallY, -0.2], [-5.4, gWallY, tzC], [-5.4, yRidge, tzC], [-5.4, ySouth, -0.2], RURAL_PAL.plasterWarm);
  // West (-X at -13.6) two outward-CCW quads
  b.pushQuad(BUCKET.MATTE, [-13.6, gWallY, -7.6], [-13.6, gWallY, tzC], [-13.6, yRidge, tzC], [-13.6, yNorth, -7.6], RURAL_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [-13.6, gWallY, tzC], [-13.6, gWallY, -0.2], [-13.6, ySouth, -0.2], [-13.6, yRidge, tzC], RURAL_PAL.plasterWarm);
  // North (-Z at -7.6) & South (+Z at -0.2) upper wall extensions sealing seamlessly into roof soffit
  b.pushQuad(BUCKET.MATTE, [-5.4, gWallY, -7.6], [-13.6, gWallY, -7.6], [-13.6, yNorth, -7.6], [-5.4, yNorth, -7.6], RURAL_PAL.plasterCream);
  b.pushQuad(BUCKET.MATTE, [-13.6, gWallY, -0.2], [-5.4, gWallY, -0.2], [-5.4, ySouth, -0.2], [-13.6, ySouth, -0.2], RURAL_PAL.plasterCream);
  // Embedded top attic slope caps closing the tea-house prism watertight inside the roof cavity (200 mm below outer roof tiles)
  b.pushQuad(BUCKET.MATTE, [-5.4, yNorth, -7.6], [-13.6, yNorth, -7.6], [-13.6, yRidge, tzC], [-5.4, yRidge, tzC], RURAL_PAL.plasterWarm);
  b.pushQuad(BUCKET.MATTE, [-13.6, ySouth, -0.2], [-5.4, ySouth, -0.2], [-5.4, yRidge, tzC], [-13.6, yRidge, tzC], RURAL_PAL.plasterWarm);

  // Front veranda timber posts at z = 0.96..1.24 capped strictly inside inner soffit (+37 mm) and outer roof top (-52 mm)
  const vU = Math.abs(1.10 - tzC);
  const vPostTop = Math.min(teaRoof.topAt(vU + 0.14) - 0.052, teaRoof.botAt(vU - 0.14) + 0.08);
  for (const vx of [-13.4, -10.8, -8.2, -5.6]) {
    addPillar(b, vx - 0.14, vx + 0.14, 1.22, vPostTop, 0.96, 1.24, RURAL_PAL.timberBeam, BUCKET.MATTE);
  }
  // Veranda lintel beam (>= 50 mm clear of post faces) + recessed downward soffit lantern light ({ top: false, bottom: true })
  addBox(b, -13.64, -5.36, vPostTop - 0.42, vPostTop - 0.14, 0.90, 1.30, RURAL_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  addBox(b, -10.50, -8.50, vPostTop - 0.50, vPostTop - 0.40, 1.02, 1.18, RURAL_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // 6) Grounded Camellia & Pine Trees, Cedar Benches & Step-Guide Stone Lanterns
  addAnchoredBroadleafTree(b, {
    x: -15.4, z: -9.8, y: 2.10, scale: 0.84, seed: 6211, withPlanter: false,
    shadeHex: RURAL_PAL.camelliaShade, midHex: RURAL_PAL.camelliaMid, sunHex: RURAL_PAL.camelliaSun,
    crownY: 3.6, crownRx: 1.65, crownRy: 1.05,
  });
  addAnchoredBroadleafTree(b, {
    x: 15.2, z: -9.8, y: 2.20, scale: 0.86, seed: 6229, withPlanter: false,
    shadeHex: RURAL_PAL.camelliaShade, midHex: RURAL_PAL.camelliaMid, sunHex: RURAL_PAL.camelliaSun,
    crownY: 3.7, crownRx: 1.65, crownRy: 1.05,
  });
  addAnchoredBroadleafTree(b, {
    x: -15.2, z: 7.4, y: 0.55, scale: 0.82, seed: 6247, withPlanter: false,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    crownY: 3.8, crownRx: 1.75, crownRy: 0.88,
  });
  addAnchoredBroadleafTree(b, {
    x: 15.2, z: 7.4, y: 0.55, scale: 0.82, seed: 6263, withPlanter: false,
    shadeHex: PALETTE.pineShade, midHex: PALETTE.pineMid, sunHex: PALETTE.pineSun,
    crownY: 3.8, crownRx: 1.75, crownRy: 0.88,
  });

  addRuralBench(b, { x: -3.2, z: 10.6, y: 0.05, ry: Math.PI * 0.5, length: 2.0 });
  addRuralBench(b, { x: 0.1, z: -8.6, y: 2.28, ry: 0.0, length: 2.4 });

  // Warm stone step-guide lanterns along central ascending stairway & upper ridge deck
  for (const [lx, lz, ly] of [
    [-2.9, 9.2, 0.0], [3.1, 9.2, 0.0],
    [-2.2, -5.2, 2.28], [2.4, -5.2, 2.28],
  ]) {
    addPathLantern(b, { x: lx, z: lz, y: ly, height: 1.02, postHex: RURAL_PAL.graniteMid, capHex: RURAL_PAL.graniteDark });
  }

  return b;
}

// ============================================================================
// Archetype 3: shared-kr-rural-eco-park.glb
// Arched Steel-and-Glass Botanical Greenhouse, Cedar Visitor Center & Deck
// Footprint: 40.0 x 28.0 m | Height: 13.50 m | Deep Skirt: minY = -6.00 m
// ============================================================================

/**
 * Low octagonal granite seasonal flower-planter ring with dark garden soil
 * and clustered bloom mounds embedded cleanly into the soil (zero floating blobs).
 */
function addFlowerPlanterRing(b, { cx, cz, y = 0.0, radius = 2.15, bloomHex = RURAL_PAL.lavenderBloom, accentHex = RURAL_PAL.marigoldBloom } = {}) {
  addPolyFrustum(b, { cx, cz, y0: y, y1: y + 0.48, r0: radius, r1: radius + 0.06, sides: 6, hex: RURAL_PAL.graniteMid, altHex: RURAL_PAL.graniteLight });
  addPolyFrustum(b, { cx, cz, y0: y + 0.44, y1: y + 0.52, r0: radius - 0.18, r1: radius - 0.18, sides: 6, hex: RURAL_PAL.soilDark });
  // Central 2-tier faceted foliage-and-bloom mound seated solidly into soil (outward flat normals, zero inverted norms)
  addPolyFrustum(b, { cx, cz, y0: y + 0.48, y1: y + 0.96, r0: radius * 0.54, r1: radius * 0.36, sides: 6, hex: RURAL_PAL.teaMid, altHex: RURAL_PAL.teaShade, capTop: false });
  addPolyFrustum(b, { cx, cz, y0: y + 0.96, y1: y + 1.32, r0: radius * 0.36, r1: 0.12, sides: 6, hex: bloomHex, altHex: accentHex, capTop: true });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const bx = cx + Math.cos(a) * radius * 0.56;
    const bz = cz + Math.sin(a) * radius * 0.56;
    addPolyFrustum(b, {
      cx: bx, cz: bz, y0: y + 0.48, y1: y + 0.94,
      r0: 0.44, r1: 0.14, sides: 4,
      hex: i % 2 === 0 ? bloomHex : accentHex,
      capTop: true,
    });
  }
}

function buildRuralEcoPark() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.58, metal: 0.14 },
    emissive: [0.96, 0.81, 0.46],
    seed: 6301,
  });

  // 1) Botanical Eco Park Granite-and-Turf Plinth & Deep Skirt (40.0 x 28.0 m, minY = -6.00 m)
  addTerrainPlinthSkirt(b, {
    x0: -19.4, x1: 19.4, z0: -13.4, z1: 13.4,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: RURAL_PAL.flagstoneLight,
    sideHex: RURAL_PAL.graniteDark,
    copingHex: RURAL_PAL.graniteMid,
    batter: 0.60,
    courses: 3,
    topSurface: true,
  });

  // Grounded park turf beds & timber scenic promenade deck (flush at y = 0.0..0.045 m)
  addBox(b, -18.8, -7.4, 0.0, 0.045, 3.6, 12.8, RURAL_PAL.meadowBright, BUCKET.MATTE);
  addBox(b, 7.4, 18.8, 0.0, 0.045, 3.6, 12.8, RURAL_PAL.meadowBright, BUCKET.MATTE);
  addBox(b, -7.4, 7.4, 0.0, 0.045, 2.8, 9.2, RURAL_PAL.graniteBright, BUCKET.MATTE);

  // Elevated Cantilevered Timber Scenic Viewing Deck along South Garden Edge (x: -6.8..6.8, z: 9.0..13.2)
  addBox(b, -6.8, 6.8, 0.0, 0.44, 9.0, 13.2, RURAL_PAL.fieldstoneMid, BUCKET.MATTE);
  addBox(b, -6.6, 6.6, 0.44, 0.52, 9.1, 13.1, RURAL_PAL.cedarBright, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: -3.2, x1: 3.2, zTop: 9.0, zBot: 7.8, yBot: 0.0, yTop: 0.50, steps: 2,
    stepHex: RURAL_PAL.cedarLight, altHex: RURAL_PAL.cedarMid, cheekHex: RURAL_PAL.fieldstoneDark,
    withCheeks: false,
  });
  addSplitRailFence(b, {
    x0: -6.3, z0: 12.9, x1: 6.3, z1: 12.9, y: 0.52, posts: 5,
    postHex: RURAL_PAL.timberBeam, railHex: RURAL_PAL.cedarLight, height: 1.00,
  });

  // 2) West-Center Faceted Arched Steel-and-Glass Botanical Greenhouse (inside coll [-16.5, 5.5, -9.5, 2.5, 13.5])
  const gx0 = -16.0;
  const gx1 = 5.0;
  const gz0 = -9.0;
  const gz1 = 2.0;
  const gzMid = (gz0 + gz1) * 0.5; // -3.5 m
  const archHalfSpan = (gz1 - gz0) * 0.5; // 5.5 m
  const springY = 4.65;
  const archRise = 7.65; // outer vault apex = 12.30 m; raised ridge monitor peaks at exact 13.50 m
  const vaultThick = 0.28;

  // Grounded granite greenhouse stem-wall podium (y: 0.0..1.45 m)
  addBox(b, gx0 - 0.2, gx1 + 0.2, 0.0, 1.45, gz0 - 0.2, gz1 + 0.2, RURAL_PAL.graniteMid, BUCKET.MATTE);
  // Lower vertical glazed greenhouse core walls (y: 1.45..4.65 m)
  addBox(b, gx0, gx1, 1.45, springY, gz0, gz1, RURAL_PAL.glassMid, BUCKET.MATTE);
  // Anchored glazed curtainwall with white steel mullions & conservatory glow on South (+Z) & North (-Z)
  addSolidWindowWall(b, {
    u0: gx0 + 0.6, u1: gx1 - 0.6, y0: 1.55, y1: 4.50, wallCoord: gz1,
    face: '+z', bays: 3, floors: 1,
    mullionHex: RURAL_PAL.steelWhite, spandrelHex: RURAL_PAL.steelLight,
    glassHex: RURAL_PAL.glassBright, glowHex: RURAL_PAL.glowConservatory,
    litMask: (f, i) => i === 0 || i === 2,
    mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.09,
  });
  addSolidWindowWall(b, {
    u0: gx0 + 0.6, u1: gx1 - 0.6, y0: 1.55, y1: 4.50, wallCoord: gz0,
    face: '-z', bays: 3, floors: 1,
    mullionHex: RURAL_PAL.steelWhite, spandrelHex: RURAL_PAL.steelLight,
    glassHex: RURAL_PAL.glassSky, glowHex: RURAL_PAL.glowSoft,
    litMask: (f, i) => i % 2 === 0,
    mullionProj: 0.20, spandrelProj: 0.14, mullionHalfW: 0.09,
  });

  // Projecting Steel-and-Glass South Entrance Vestibule (x: -8.2..-2.8, z: 1.8..3.1, y: 0.0..5.10 m)
  addBox(b, -8.2, -2.8, 0.0, 0.55, 2.0, 3.1, RURAL_PAL.graniteLight, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: -7.6, x1: -3.4, zTop: 3.1, zBot: 4.2, yBot: 0.0, yTop: 0.55, steps: 2,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.graniteDark,
  });
  addBox(b, -8.0, -3.0, 0.55, 4.75, 1.85, 2.95, RURAL_PAL.steelDark, BUCKET.MATTE);
  addSolidWindowWall(b, {
    u0: -7.6, u1: -3.4, y0: 0.72, y1: 4.45, wallCoord: 2.95,
    face: '+z', bays: 2, floors: 1,
    mullionHex: RURAL_PAL.steelWhite, spandrelHex: RURAL_PAL.steelLight,
    glassHex: RURAL_PAL.glassBright, glowHex: RURAL_PAL.glowWarm,
    litMask: () => true,
  });
  addBox(b, -8.35, -2.65, 4.72, 5.18, 1.75, 3.58, RURAL_PAL.steelWhite, BUCKET.MATTE, { bottom: true });
  // Downward ceiling diffuser shifted strictly forward of vestibule header (z <= 3.13) & mullions (z <= 3.15) for 100% unobstructed > 4.0 m clearance
  addBox(b, -7.6, -3.4, 4.66, 4.74, 3.24, 3.48, RURAL_PAL.glowWarm, BUCKET.GLOW, { top: false, bottom: true });

  // Closed Faceted Barrel-Vault Greenhouse Roof (6 arch segments across Z, outer + inner soffit + closed east/west gables)
  const nArch = 6;
  const archOuter = [];
  const archInner = [];
  for (let i = 0; i <= nArch; i++) {
    const theta = (i / nArch) * Math.PI; // 0 = +Z eave, PI = -Z eave
    const czPt = gzMid + Math.cos(theta) * archHalfSpan;
    const cyPt = springY + Math.sin(theta) * archRise;
    archOuter.push([czPt, cyPt]);
    const czIn = gzMid + Math.cos(theta) * (archHalfSpan - vaultThick);
    const cyIn = springY + Math.sin(theta) * (archRise - vaultThick);
    archInner.push([czIn, cyIn]);
  }

  for (let i = 0; i < nArch; i++) {
    const [z0o, y0o] = archOuter[i];
    const [z1o, y1o] = archOuter[i + 1];
    const [z0i, y0i] = archInner[i];
    const [z1i, y1i] = archInner[i + 1];
    const glassHex = i % 2 === 0 ? RURAL_PAL.glassBright : RURAL_PAL.glassSky;
    // Outer barrel-vault glass skin (+Y / outward radial CCW)
    b.pushQuad(BUCKET.MATTE, [gx0, y0o, z0o], [gx1, y0o, z0o], [gx1, y1o, z1o], [gx0, y1o, z1o], glassHex);
    // Inner barrel-vault closed soffit (-Y / inward radial CCW)
    b.pushQuad(BUCKET.MATTE, [gx1, y0i, z0i], [gx0, y0i, z0i], [gx0, y1i, z1i], [gx1, y1i, z1i], RURAL_PAL.steelLight);
    // Closed West (-X) and East (+X) vaulted glass gable fan infill (outward CCW)
    b.pushTri(BUCKET.MATTE, [gx0, springY, gzMid], [gx0, y0o, z0o], [gx0, y1o, z1o], RURAL_PAL.glassSky); // -X outward
    b.pushTri(BUCKET.MATTE, [gx1, springY, gzMid], [gx1, y1o, z1o], [gx1, y0o, z0o], RURAL_PAL.glassSky); // +X outward
  }

  // 5 External Structural White-Steel Arch Ribs cleanly penetrating vault outer shell (zero gaps, zero Z-fighting)
  const ribXs = [-15.6, -10.5, -5.5, -0.5, 4.6];
  for (const rx of ribXs) {
    for (let i = 0; i < nArch; i++) {
      const [z0o, y0o] = archOuter[i];
      const [z1o, y1o] = archOuter[i + 1];
      addStrut(b, [rx, y0o + 0.06, z0o], [rx, y1o + 0.06, z1o], 0.14, RURAL_PAL.steelWhite, BUCKET.MATTE);
    }
  }
  // West & East vertical gable steel mullions & warm conservatory glow panes embedded inside gable faces
  for (const [gxFace, faceDir] of [[gx0, '-x'], [gx1, '+x']]) {
    addSolidWindowWall(b, {
      u0: gz0 + 1.0, u1: gz1 - 1.0, y0: 1.65, y1: 6.40, wallCoord: gxFace,
      face: faceDir, bays: 2, floors: 1,
      mullionHex: RURAL_PAL.steelWhite, spandrelHex: RURAL_PAL.steelLight,
      glassHex: RURAL_PAL.glassBright, glowHex: RURAL_PAL.glowConservatory,
      litMask: () => true,
      mullionProj: 0.22, spandrelProj: 0.14, mullionHalfW: 0.10,
    });
  }
  // Raised Ventilated Conservatory Skylight Ridge Monitor cresting cleanly at exact 13.50 m!
  addBox(b, gx0 + 1.6, gx1 - 1.6, 12.05, 13.22, gzMid - 1.35, gzMid + 1.35, RURAL_PAL.steelWhite, BUCKET.MATTE, { bottom: true });
  addBox(b, gx0 + 1.3, gx1 - 1.3, 13.22, 13.50, gzMid - 1.62, gzMid + 1.62, RURAL_PAL.steelDark, BUCKET.MATTE, { bottom: true });
  // Solid warm conservatory ridge lantern strip embedded cleanly in monitor sides (+Z and -Z)
  addBox(b, gx0 + 2.2, gx1 - 2.2, 12.36, 12.96, gzMid + 1.28, gzMid + 1.42, RURAL_PAL.glowConservatory, BUCKET.GLOW, { bottom: true });
  addBox(b, gx0 + 2.2, gx1 - 2.2, 12.36, 12.96, gzMid - 1.42, gzMid - 1.28, RURAL_PAL.glowConservatory, BUCKET.GLOW, { bottom: true });

  // 3) East Warm Cedar-and-Stone Rural Visitor Center Wing (inside coll [8.5, 16.5, -8.5, 3.0, 9.0])
  addBox(b, 8.6, 16.4, 0.0, 0.60, -8.4, 2.8, RURAL_PAL.fieldstoneDark, BUCKET.MATTE);
  addGroundedSteps(b, {
    x0: 10.2, x1: 14.8, zTop: 2.8, zBot: 3.9, yBot: 0.0, yTop: 0.60, steps: 2,
    stepHex: RURAL_PAL.graniteBright, altHex: RURAL_PAL.graniteLight, cheekHex: RURAL_PAL.fieldstoneMid,
  });
  // Main stone-and-cedar visitor center block (x: 8.8..16.2, z: -8.2..2.2, y: 0.60..6.55 m)
  addBox(b, 8.8, 16.2, 0.60, 6.55, -8.2, 2.2, RURAL_PAL.cedarLight, BUCKET.MATTE);
  // Sloped Architectural Shed Clerestory Roof (west high = 8.95 m, east low = 6.95 m, thick = 0.34 m)
  const shedX0 = 8.3;
  const shedX1 = 16.8;
  const shedZ0 = -8.6;
  const shedZ1 = 3.1;
  const shedThick = 0.34;
  const shedTopAt = (x) => 8.95 - ((x - shedX0) / (shedX1 - shedX0)) * 2.00;
  const shedBotAt = (x) => shedTopAt(x) - shedThick;

  // Upper sloped clerestory wall closure reaching strictly inside shed roof slab (0.00 mm gap, 0 protrusion)
  const yCLW = shedBotAt(8.8) + 0.10;
  const yCLE = shedBotAt(16.2) + 0.10;
  b.pushQuad(BUCKET.MATTE, [8.8, 6.55, 2.2], [16.2, 6.55, 2.2], [16.2, yCLE, 2.2], [8.8, yCLW, 2.2], RURAL_PAL.cedarMid); // +Z
  b.pushQuad(BUCKET.MATTE, [16.2, 6.55, -8.2], [8.8, 6.55, -8.2], [8.8, yCLW, -8.2], [16.2, yCLE, -8.2], RURAL_PAL.cedarMid); // -Z
  b.pushQuad(BUCKET.MATTE, [8.8, 6.55, -8.2], [8.8, 6.55, 2.2], [8.8, yCLW, 2.2], [8.8, yCLW, -8.2], RURAL_PAL.glassSky); // -X clerestory
  b.pushQuad(BUCKET.MATTE, [16.2, 6.55, 2.2], [16.2, 6.55, -8.2], [16.2, yCLE, -8.2], [16.2, yCLE, 2.2], RURAL_PAL.cedarLight); // +X

  // Closed thick shed roof slab (all 6 faces outward CCW)
  const sTW = shedTopAt(shedX0), sTE = shedTopAt(shedX1);
  const sBW = shedBotAt(shedX0), sBE = shedBotAt(shedX1);
  b.pushQuad(BUCKET.MATTE, [shedX0, sTW, shedZ1], [shedX1, sTE, shedZ1], [shedX1, sTE, shedZ0], [shedX0, sTW, shedZ0], RURAL_PAL.alpineSlate); // top
  b.pushQuad(BUCKET.MATTE, [shedX0, sBW, shedZ0], [shedX1, sBE, shedZ0], [shedX1, sBE, shedZ1], [shedX0, sBW, shedZ1], RURAL_PAL.cedarMid); // bottom soffit
  b.pushQuad(BUCKET.MATTE, [shedX0, sBW, shedZ1], [shedX1, sBE, shedZ1], [shedX1, sTE, shedZ1], [shedX0, sTW, shedZ1], RURAL_PAL.timberBeam); // +Z
  b.pushQuad(BUCKET.MATTE, [shedX1, sBE, shedZ0], [shedX0, sBW, shedZ0], [shedX0, sTW, shedZ0], [shedX1, sTE, shedZ0], RURAL_PAL.timberBeam); // -Z
  b.pushQuad(BUCKET.MATTE, [shedX0, sBW, shedZ0], [shedX0, sBW, shedZ1], [shedX0, sTW, shedZ1], [shedX0, sTW, shedZ0], RURAL_PAL.timberBeam); // -X
  b.pushQuad(BUCKET.MATTE, [shedX1, sBE, shedZ1], [shedX1, sBE, shedZ0], [shedX1, sTE, shedZ0], [shedX1, sTE, shedZ1], RURAL_PAL.timberBeam); // +X

  // Visitor center south canopy posts capped strictly inside shed roof slab!
  for (const vx of [9.2, 12.5, 15.8]) {
    const colTop = Math.min(shedTopAt(vx) - 0.08, shedBotAt(vx) + 0.12);
    addPillar(b, vx - 0.16, vx + 0.16, 0.60, colTop, 2.38, 2.70, RURAL_PAL.timberBeam, BUCKET.MATTE);
  }
  // Visitor center anchored curtainwall glazing (+Z south plaza & -X greenhouse breezeway side)
  addSolidWindowWall(b, {
    u0: 9.6, u1: 15.4, y0: 0.90, y1: 5.95, wallCoord: 2.20,
    face: '+z', bays: 2, floors: 2,
    mullionHex: RURAL_PAL.timberBeam, spandrelHex: RURAL_PAL.cedarDark,
    glassHex: RURAL_PAL.glassBright, glowHex: RURAL_PAL.glowWarm,
    litMask: (f, i) => f === 0 || i === 0,
  });
  addSolidWindowWall(b, {
    u0: -6.8, u1: 0.8, y0: 1.00, y1: 5.85, wallCoord: 8.80,
    face: '-x', bays: 2, floors: 2,
    mullionHex: RURAL_PAL.timberBeam, spandrelHex: RURAL_PAL.cedarDark,
    glassHex: RURAL_PAL.glassSky, glowHex: RURAL_PAL.glowSoft,
    litMask: (f) => f === 0,
  });

  // 4) Shaded Cedar Breezeway Pergola Linking Greenhouse & Visitor Center (x: 5.0..8.8, z: -4.4..0.8)
  for (const pzP of [-4.0, -1.6, 0.6]) {
    addPillar(b, 5.45, 5.75, 0.0, 4.18, pzP - 0.15, pzP + 0.15, RURAL_PAL.timberBeam, BUCKET.MATTE);
    addPillar(b, 8.05, 8.35, 0.0, 4.18, pzP - 0.15, pzP + 0.15, RURAL_PAL.timberBeam, BUCKET.MATTE);
    // Transverse pergola rafters penetrating cleanly >= 150 mm into flanking walls (zero near-coplanar faces)
    addBox(b, 4.82, 8.98, 4.12, 4.38, pzP - 0.11, pzP + 0.11, RURAL_PAL.cedarDark, BUCKET.MATTE, { bottom: true });
  }
  // Longitudinal pergola carrier beams inset >= 40 mm inside post faces (zero near-coplanar faces)
  addBox(b, 5.49, 5.71, 3.94, 4.18, -4.35, 0.95, RURAL_PAL.cedarMid, BUCKET.MATTE, { bottom: true });
  addBox(b, 8.09, 8.31, 3.94, 4.18, -4.35, 0.95, RURAL_PAL.cedarMid, BUCKET.MATTE, { bottom: true });

  // 5) Granite Flower-Planter Rings, Anchored Metasequoia/Zelkova Trees, Benches & Warm Garden Bollards
  addFlowerPlanterRing(b, { cx: -11.4, cz: 7.8, y: 0.04, radius: 2.15, bloomHex: RURAL_PAL.lavenderBloom, accentHex: RURAL_PAL.roseBloom });
  addFlowerPlanterRing(b, { cx: 11.4, cz: 7.8, y: 0.04, radius: 2.15, bloomHex: RURAL_PAL.marigoldBloom, accentHex: RURAL_PAL.roseBloom });

  // Tall Metasequoia conifers & broadleaf eco-park trees at outer plaza corners
  addAlpineConifer(b, { x: -17.4, z: 10.6, y: 0.04, scale: 1.06 });
  addAlpineConifer(b, { x: 17.4, z: 10.6, y: 0.04, scale: 1.06 });
  addAnchoredBroadleafTree(b, { x: -17.6, z: -11.2, y: 0.0, scale: 0.90, seed: 6361, withPlanter: false });
  addAnchoredBroadleafTree(b, { x: 17.8, z: -10.8, y: 0.0, scale: 0.90, seed: 6379, withPlanter: false });

  addRuralBench(b, { x: -4.2, z: 11.2, y: 0.52, ry: 0.0, length: 2.3 });
  addRuralBench(b, { x: 4.2, z: 11.2, y: 0.52, ry: 0.0, length: 2.3 });

  for (const [lx, lz, ly] of [
    [-6.6, 8.2, 0.04], [6.6, 8.2, 0.04],
    [-6.2, 12.4, 0.52], [6.2, 12.4, 0.52],
  ]) {
    addPathLantern(b, { x: lx, z: lz, y: ly, postHex: RURAL_PAL.steelDark, capHex: RURAL_PAL.steelDark });
  }

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  'highland-ranch': {
    id: 'shared-kr-highland-ranch',
    prefix: 'kr_rural_highland_ranch',
    name: 'Korean Highland Ranch Observatory Lodge and Windmill Archetype (한국 고원 목장 목조 전망대와 풍차 언덕 아키타입)',
    origin: [128.7525, 37.6885],
    exR: 22,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.18,
    treePrefix: '고원목장',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean highland ranch observatories with meadow plinth and deep -6.5 m fieldstone retaining skirt, steep-gabled cedar and fieldstone observatory lodge with cantilevered viewing balcony, tapered timber and stone ranch windmill tower with four angled wooden sail blades, white split-rail pasture fences, elevated timber overlook platform, trail signboard, anchored alpine conifers, benches, and warm path lanterns without commercial brands (est, approxFacade, approxDims).',
    build: buildHighlandRanch,
    makeBaseColl: (h) => [
      [-15.0, -4.0, -8.5, 2.5, 11.0],
      [7.5, 14.5, -8.5, -1.5, +h.toFixed(2)],
    ],
  },
  'tea-terrace': {
    id: 'shared-kr-tea-terrace-pavilion',
    prefix: 'kr_rural_tea_terrace',
    name: 'Korean Terraced Green Tea Field Pavilion and Rest Shelter Archetype (한국 계단식 녹차밭 전망정자와 다원 쉼터 아키타입)',
    origin: [127.07796, 34.71585],
    exR: 22,
    tcR: 25,
    near: 1400,
    pre: 280,
    ev: 560,
    emissiveNight: 1.18,
    treePrefix: '녹차다원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean terraced green tea and herb gardens with contour-stepped earth terraces and deep -6.5 m stone skirt, sculpted evergreen tea hedge rows, ascending central granite and timber garden stairway, elevated octagonal Korean timber viewing pavilion with thick closed-soffit curved giwa roof and warm under-eave lantern lighting, west cedar tea-house rest shelter with pitched giwa roof, anchored camellia and pine trees, benches, and stone step-guide lanterns without commercial brands (est, approxFacade, approxDims).',
    build: buildTeaTerracePavilion,
    makeBaseColl: (h) => [
      [-14.5, -4.5, -8.5, 1.5, 8.5],
      [6.5, 14.0, -7.5, 0.5, +h.toFixed(2)],
    ],
  },
  'rural-eco-park': {
    id: 'shared-kr-rural-eco-park',
    prefix: 'kr_rural_eco_park',
    name: 'Korean Rural Eco Theme Park Botanical Greenhouse and Viewing Deck Archetype (한국 농촌 생태테마공원 온실 광장과 풍경 데크 아키타입)',
    origin: [127.51012, 34.92662],
    exR: 23,
    tcR: 26,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.25,
    treePrefix: '농촌공원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean rural eco theme parks with granite and meadow plaza plinth and deep -6.0 m retaining skirt, faceted arched steel-and-glass botanical greenhouse pavilion with structural ribs and illuminated ridge monitor, warm cedar and stone rural visitor center with sloped clerestory roof, shaded cedar breezeway pergola, cantilevered timber scenic viewing deck, octagonal granite flower-planter rings with seasonal blooms, anchored metasequoia and zelkova trees, benches, and garden bollards without commercial brands (est, approxFacade, approxDims).',
    build: buildRuralEcoPark,
    makeBaseColl: (h) => [
      [-16.5, 5.5, -9.5, 2.5, +h.toFixed(2)],
      [8.5, 16.5, -8.5, 3.0, 9.0],
    ],
  },
};

// ============================================================================
// 18 Pre-Verified Regional Rural Ranch, Tea Garden & Eco Park Sites
// Split: 6 highland-ranch, 5 tea-terrace, 7 rural-eco-park
// Outside Seoul 25-gu & baked chunks; >= 250 m clearance; DEM-slope verified
// ============================================================================

const RURAL_RANCHES_TEA_SITES = [
  {
    id: 'ranch-pyeongchang-daegwallyeong',
    variant: 'highland-ranch',
    name: '평창 대관령 양떼목장',
    enName: 'Daegwallyeong Sheep Farm, Pyeongchang',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.6885,
    lon: 128.7525,
    scale: 1.04,
    ry: 0.25,
    tcLabel: '고원목장 평창 대관령 양떼목장',
  },
  {
    id: 'ranch-pyeongchang-sky',
    variant: 'highland-ranch',
    name: '평창 하늘목장',
    enName: 'Pyeongchang Sky Ranch',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.70576,
    lon: 128.72083,
    scale: 1.02,
    ry: -0.4,
    tcLabel: '고원목장 평창 하늘목장',
  },
  {
    id: 'ranch-seosan-hanwoo',
    variant: 'highland-ranch',
    name: '서산 한우목장 전망대',
    enName: 'Seosan Korean Cattle Ranch Observatory',
    gu: '충남 서산시',
    enGu: 'Seosan, Chungnam',
    lat: 36.792,
    lon: 126.582,
    scale: 1.0,
    ry: 0.5,
    tcLabel: '고원목장 서산 한우목장 전망대',
  },
  {
    id: 'ranch-gochang-farm',
    variant: 'highland-ranch',
    name: '고창 농촌테마목장',
    enName: 'Gochang Rural Theme Ranch',
    gu: '전북 고창군',
    enGu: 'Gochang, Jeonbuk',
    lat: 35.4472,
    lon: 126.4535,
    scale: 1.0,
    ry: -0.3,
    tcLabel: '고원목장 고창 농촌테마목장',
  },
  {
    id: 'tea-hadong-wild-tea',
    variant: 'tea-terrace',
    name: '하동 야생차밭 다원',
    enName: 'Hadong Wild Tea Field Garden',
    gu: '경남 하동군',
    enGu: 'Hadong, Gyeongnam',
    lat: 35.214,
    lon: 127.639,
    scale: 1.0,
    ry: -0.5,
    tcLabel: '녹차다원 하동 야생차밭 다원',
  },
  {
    id: 'tea-jeju-seogwang',
    variant: 'tea-terrace',
    name: '제주 서광 녹차밭 다원',
    enName: 'Jeju Seogwang Green Tea Field Garden',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.3058,
    lon: 126.2895,
    scale: 1.04,
    ry: 0.35,
    tcLabel: '녹차다원 제주 서광 녹차밭 다원',
  },
  {
    id: 'rural-yeongdong-wine',
    variant: 'rural-eco-park',
    name: '영동 와인터널 광장',
    enName: 'Yeongdong Wine Tunnel Plaza',
    gu: '충북 영동군',
    enGu: 'Yeongdong, Chungbuk',
    lat: 36.178,
    lon: 127.7782,
    scale: 1.0,
    ry: 0.6,
    tcLabel: '농촌공원 영동 와인터널 광장',
  },
  {
    id: 'rural-sangju-gyeongcheonseom',
    variant: 'rural-eco-park',
    name: '상주 경천섬 수변공원',
    enName: 'Sangju Gyeongcheonseom Waterside Park',
    gu: '경북 상주시',
    enGu: 'Sangju, Gyeongbuk',
    lat: 36.4472,
    lon: 128.2582,
    scale: 1.02,
    ry: -0.25,
    tcLabel: '농촌공원 상주 경천섬 수변공원',
  },
  {
    id: 'rural-damyang-metasequoia',
    variant: 'rural-eco-park',
    name: '담양 메타세쿼이아 가로수광장',
    enName: 'Damyang Metasequoia Tree-Lined Plaza',
    gu: '전남 담양군',
    enGu: 'Damyang, Jeonnam',
    lat: 35.3242,
    lon: 127.0052,
    scale: 1.02,
    ry: 0.45,
    tcLabel: '농촌공원 담양 메타세쿼이아 가로수광장',
  },
  {
    id: 'rural-suncheon-garden-east',
    variant: 'rural-eco-park',
    name: '순천만 국가정원 동문광장',
    enName: 'Suncheonman National Garden East Gate Plaza',
    gu: '전남 순천시',
    enGu: 'Suncheon, Jeonnam',
    lat: 34.92662,
    lon: 127.51012,
    scale: 1.06,
    ry: -0.15,
    tcLabel: '농촌공원 순천만 국가정원 동문광장',
  },
  {
    id: 'rural-hampyeong-eco-park',
    variant: 'rural-eco-park',
    name: '함평 자연생태공원',
    enName: 'Hampyeong Natural Ecology Park',
    gu: '전남 함평군',
    enGu: 'Hampyeong, Jeonnam',
    lat: 35.137,
    lon: 126.5326,
    scale: 1.02,
    ry: -0.45,
    tcLabel: '농촌공원 함평 자연생태공원',
  },
  {
    id: 'rural-taean-herb',
    variant: 'tea-terrace',
    name: '태안 허브농원',
    enName: 'Taean Herb Garden',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.6822,
    lon: 126.316,
    scale: 0.98,
    ry: 0.1,
    tcLabel: '녹차다원 태안 허브농원',
  },
  {
    id: 'rural-ulleung-nari',
    variant: 'tea-terrace',
    name: '울릉 나리분지 쉼터',
    enName: 'Ulleung Nari Basin Rest Pavilion',
    gu: '경북 울릉군',
    enGu: 'Ulleung, Gyeongbuk',
    lat: 37.52053,
    lon: 130.87126,
    scale: 0.96,
    ry: 0.55,
    tcLabel: '녹차다원 울릉 나리분지 쉼터',
  },
  {
    id: 'ranch-jeju-songdang',
    variant: 'highland-ranch',
    name: '제주 송당 목장 전망대',
    enName: 'Jeju Songdang Ranch Observatory',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.46628,
    lon: 126.77517,
    scale: 1.0,
    ry: -0.2,
    tcLabel: '고원목장 제주 송당 목장 전망대',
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
  const ownIds = new Set(RURAL_RANCHES_TEA_SITES.map(s => s.id));
  const ownNames = new Set(RURAL_RANCHES_TEA_SITES.map(s => s.name));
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
  for (const s of RURAL_RANCHES_TEA_SITES) {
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
      category: 'rural-ranch-tea-garden',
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/rural-ranches-tea-gardens.json');
  const catalogDoc = {
    catalog: 'reusable-kr-rural-ranches-tea-gardens',
    batch: 'reusable-kr-rural-ranches-tea-gardens',
    testFile: 'tests/reusable-kr-rural-ranches-tea-gardens.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-rural-ranches-tea-gardens] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-rural-ranches-tea-gardens] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/rural-ranches-tea-gardens.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
