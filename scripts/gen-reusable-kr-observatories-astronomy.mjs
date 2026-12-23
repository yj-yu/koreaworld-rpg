// Generator for 3 reusable Korean Astronomical Observatory & Dark-Sky Park GLB
// archetypes plus a declarative 18-site nationwide placement catalog (outside Seoul 25-gu).
// Produces:
//   - public/models/heroes/shared-kr-astro-summit-dome.glb
//   - public/models/heroes/shared-kr-astro-planetarium.glb
//   - public/models/heroes/shared-kr-astro-starlight-park.glb
//   - contributions/assets/shared-kr-astro-{summit-dome,planetarium,starlight-park}.json
//   - scripts/regional-landmarks/reusable/observatories-astronomy.json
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
import { templeName } from '../public/journey/bell-core.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium_kr_observatories_astronomy');
const DEM_BATCH_SIZE = 6;
const MIN_CLEARANCE_M = 250;

function isInsideSeoul25Gu(lat, lon) {
  return lat > 37.413 && lat < 37.715 && lon > 126.734 && lon < 127.269;
}

// ============================================================================
// Shared Palette & Lean Procedural Helpers (Strict 2 Draw Calls: panel + glow)
// ============================================================================

const ASTRO_PAL = Object.freeze({
  // Observatory domes, silver geodesic panels & architectural white concrete
  domeWhite: '#f2f5f8',
  domeLight: '#e3e8ee',
  domeSilver: '#d3dbe3',
  domeShade: '#bcc6d0',
  concreteLight: '#cfd4da',
  concreteMid: '#a9b0b8',
  concreteDark: '#7c838c',
  // Granite, mountain rock & limestone
  limestoneLight: '#dfd7c8',
  limestoneMid: '#c9bfb0',
  graniteLight: '#c4c0b8',
  graniteMid: '#9e9a92',
  graniteDark: '#73706a',
  rockMid: '#68645d',
  rockDark: '#4f4c46',
  slateDark: '#2a323c',
  slateMid: '#434e5c',
  // Structural steel, shutter tracks & telescope optics
  steelDark: '#232b34',
  steelMid: '#465362',
  steelLight: '#7b8997',
  zincRoof: '#35404c',
  shutterDark: '#1c232b',
  // Deep night sky glass (in BUCKET.MATTE for strict 2 draw calls)
  glassNight: '#243c54',
  glassMid: '#325270',
  glassSky: '#446d8f',
  // Timber decks, cedar cladding & benches
  cedarLight: '#bc8850',
  cedarMid: '#966535',
  cedarDark: '#6b4523',
  // Bronze armillary sphere (Honcheoneui) & brass trim
  bronzeDark: '#594226',
  bronzeMid: '#8a6939',
  bronzeGold: '#b8914e',
  // Grounded birch bark & eco turf
  birchBark: '#e5e1d8',
  birchStripe: '#56524d',
  turfDark: '#3c532a',
  turfMid: '#516d36',
  // Warm dark-sky amber & interior instrument glow (BUCKET.GLOW)
  glowAmber: '#f7b955',
  glowWarm: '#fae096',
  glowSoft: '#f6d482',
  glowRing: '#ffd98a',
  glowRed: '#ff704d',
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
 * Low dark-sky hooded amber bollard lantern (night-vision friendly).
 */
function addDarkSkyBollard(b, { x = 0, z = 0, y = 0, height = 0.90 } = {}) {
  const h = height;
  addBox(b, x - 0.13, x + 0.13, y, y + 0.10, z - 0.13, z + 0.13, ASTRO_PAL.graniteDark, BUCKET.MATTE);
  addPillar(b, x - 0.08, x + 0.08, y + 0.10, y + h - 0.24, z - 0.08, z + 0.08, ASTRO_PAL.steelDark, BUCKET.MATTE);
  // Recessed glowing amber diffuser cylinder (proud by 0.015 m over inner core, shielded by dark hood)
  addPillar(b, x - 0.095, x + 0.095, y + h - 0.24, y + h - 0.09, z - 0.095, z + 0.095, ASTRO_PAL.glowAmber, BUCKET.GLOW);
  addBox(b, x - 0.14, x + 0.14, y + h - 0.09, y + h, z - 0.14, z + 0.14, ASTRO_PAL.slateDark, BUCKET.MATTE);
}

/**
 * Timber or granite observation bench.
 */
function addBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 2.2, style = 'timber' } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  if (style === 'granite') {
    for (const sx of [-1, 1]) {
      const lx = sx * hl * 0.68;
      addLocalBox(b, xf, lx - 0.16, lx + 0.16, y, y + 0.42, -0.26, 0.26, ASTRO_PAL.graniteDark, BUCKET.MATTE, { top: false });
    }
    addLocalBox(b, xf, -hl, hl, y + 0.42, y + 0.54, -0.32, 0.32, ASTRO_PAL.graniteLight, BUCKET.MATTE);
    return;
  }
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.43, -0.24, 0.24, ASTRO_PAL.steelDark, BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.80, -0.34, -0.26, ASTRO_PAL.steelDark, BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, ASTRO_PAL.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.25, -0.17, ASTRO_PAL.cedarMid, BUCKET.MATTE);
}

/**
 * Curved reclined cedar wooden stargazing lounger for dark-sky parks.
 */
function addStargazingLounger(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  // Twin dark-steel side cradle rails
  for (const sx of [-0.38, 0.38]) {
    addLocalBox(b, xf, sx - 0.04, sx + 0.04, y, y + 0.34, -0.76, -0.58, ASTRO_PAL.steelDark, BUCKET.MATTE);
    addLocalBox(b, xf, sx - 0.04, sx + 0.04, y, y + 0.46, 0.45, 0.65, ASTRO_PAL.steelDark, BUCKET.MATTE);
  }
  // Curved reclined cedar lounge deck (3 angled slat segments rising toward headrest at -Z)
  const segs = [
    { z0: 0.78, y0: y + 0.34, z1: 0.22, y1: y + 0.48, hex: ASTRO_PAL.cedarMid },
    { z0: 0.22, y0: y + 0.48, z1: -0.35, y1: y + 0.58, hex: ASTRO_PAL.cedarLight },
    { z0: -0.35, y0: y + 0.58, z1: -0.92, y1: y + 0.94, hex: ASTRO_PAL.cedarLight },
  ];
  for (const s of segs) {
    const p0 = xf(-0.44, s.y0, s.z0);
    const p1 = xf(0.44, s.y0, s.z0);
    const p2 = xf(0.44, s.y1, s.z1);
    const p3 = xf(-0.44, s.y1, s.z1);
    const q0 = xf(-0.44, s.y0 - 0.07, s.z0);
    const q1 = xf(0.44, s.y0 - 0.07, s.z0);
    const q2 = xf(0.44, s.y1 - 0.07, s.z1);
    const q3 = xf(-0.44, s.y1 - 0.07, s.z1);
    // Top face (outward +Y)
    b.pushQuad(BUCKET.MATTE, p0, p1, p2, p3, s.hex);
    // Bottom face (outward -Y)
    b.pushQuad(BUCKET.MATTE, q1, q0, q3, q2, ASTRO_PAL.cedarDark);
    // Side edges (outward -X and +X)
    b.pushQuad(BUCKET.MATTE, q3, q0, p0, p3, ASTRO_PAL.cedarDark);
    b.pushQuad(BUCKET.MATTE, q1, q2, p2, p1, ASTRO_PAL.cedarDark);
  }
}

/**
 * Grounded Korean Red Pine with trunks and boughs penetrating >= 0.5 m into every canopy lobe.
 */
function addGroundedPine(b, { x = 0, z = 0, y = 0, scale = 0.92, leanX = 0.28, leanZ = 0.14, planter = true, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  let by = y;
  if (planter) {
    const hw = 1.40 * Math.min(1.05, s + 0.08);
    addBox(b, x - hw, x + hw, y, y + 0.42, z - hw, z + hw, ASTRO_PAL.graniteMid, BUCKET.MATTE);
    addBox(b, x - hw - 0.06, x + hw + 0.06, y + 0.38, y + 0.50, z - hw - 0.06, z + hw + 0.06, ASTRO_PAL.graniteLight, BUCKET.MATTE);
    addBox(b, x - hw + 0.14, x + hw - 0.14, y + 0.44, y + 0.54, z - hw + 0.14, z + hw - 0.14, ASTRO_PAL.turfDark, BUCKET.MATTE);
    by = y + 0.46;
  }

  const basePt = [x, by - 0.12, z];
  const forkPt = [x + leanX * 0.72 * s, by + 3.15 * s, z + leanZ * 0.72 * s];
  const crownPt = [x + leanX * 1.02 * s, by + 4.45 * s, z + leanZ * 1.02 * s];

  // Lower trunk embedded into soil/planter, upper trunk segmented cleanly at forkPt into crown blob center
  addPolyFrustum(b, { cx: x, cz: z, y0: basePt[1], y1: by + 1.90 * s, r0: 0.23 * s, r1: 0.18 * s, sides: 5, hex: PALETTE.pineBarkBase, capTop: false });
  addStrut(b, [x, by + 1.85 * s, z], forkPt, 0.15 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
  addStrut(b, forkPt, crownPt, 0.105 * s, PALETTE.pineBarkTop, BUCKET.MATTE);

  // Crown lobe centered AT crownPt (trunk tip penetrates > 0.65 * s into lobe)
  addBlob(b, {
    x: crownPt[0],
    y: crownPt[1] - 0.05 * s,
    z: crownPt[2],
    rx: 2.05 * s,
    ry: 0.72 * s,
    rz: 1.88 * s,
    shadeHex: PALETTE.pineShade,
    midHex: PALETTE.pineMid,
    sunHex: PALETTE.pineSun,
    jit: 0.10,
    sub: 0,
    flattenBottom: 0.62,
    seed: seed + 11,
  });

  // 2 lateral boughs extending directly into the centers of 2 side needle pads (>= 0.55 * s penetration)
  const a0 = rng() * Math.PI * 2;
  const sidePads = [
    { a: a0, dist: 1.32, dy: 3.55, rx: 1.55, ry: 0.58, rz: 1.42 },
    { a: a0 + 2.85, dist: 1.24, dy: 3.72, rx: 1.48, ry: 0.55, rz: 1.36 },
  ];
  for (let i = 0; i < sidePads.length; i++) {
    const sp = sidePads[i];
    const tip = [
      forkPt[0] + Math.cos(sp.a) * sp.dist * s,
      by + sp.dy * s,
      forkPt[2] + Math.sin(sp.a) * sp.dist * s,
    ];
    addStrut(b, [forkPt[0], by + 2.95 * s, forkPt[2]], tip, 0.095 * s, PALETTE.pineBarkTop, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0],
      y: tip[1] + 0.02 * s,
      z: tip[2],
      rx: sp.rx * s,
      ry: sp.ry * s,
      rz: sp.rz * s,
      shadeHex: PALETTE.pineShade,
      midHex: PALETTE.pineMid,
      sunHex: PALETTE.pineSun,
      jit: 0.10,
      sub: 0,
      flattenBottom: 0.62,
      seed: seed + 37 + i * 29,
    });
  }
}

/**
 * Grounded Korean Birch or Zelkova tree with trunks & boughs penetrating >= 0.55 m into every foliage lobe.
 */
function addGroundedDeciduous(b, { x = 0, z = 0, y = 0, scale = 0.90, birch = true, seed = 1 } = {}) {
  const s = scale;
  const rng = mulberry32(seed);
  const barkHex = birch ? ASTRO_PAL.birchBark : '#5c5145';
  const shadeHex = birch ? '#3a5d34' : PALETTE.zelkovaShade;
  const midHex = birch ? '#588242' : PALETTE.zelkovaMid;
  const sunHex = birch ? '#7ca554' : PALETTE.zelkovaSun;

  const forkY = y + 2.55 * s;
  const topY = y + 4.85 * s;
  // Grounded vertical trunk rising all the way into the central crown lobe
  addPolyFrustum(b, { cx: x, cz: z, y0: y - 0.14, y1: topY, r0: 0.21 * s, r1: 0.09 * s, sides: 5, hex: barkHex, capTop: false });
  if (birch) {
    // Dark bark lenticel accent collar bands (proud by >= 0.025 m over tapered trunk)
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.95 * s, y1: y + 1.12 * s, r0: 0.22 * s, r1: 0.215 * s, sides: 5, hex: ASTRO_PAL.birchStripe, capTop: false });
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.85 * s, y1: y + 2.00 * s, r0: 0.195 * s, r1: 0.19 * s, sides: 5, hex: ASTRO_PAL.birchStripe, capTop: false });
  }

  // Central crown blob deeply penetrated by trunk (blob center below topY)
  addBlob(b, {
    x,
    y: topY - 0.15 * s,
    z,
    rx: 1.85 * s,
    ry: 1.25 * s,
    rz: 1.80 * s,
    shadeHex,
    midHex,
    sunHex,
    jit: 0.12,
    sub: 0,
    flattenBottom: 0.68,
    seed: seed + 17,
  });

  // 3 ascending boughs penetrating straight into 3 outer crown lobes
  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * Math.PI * 2;
    const dist = 1.15 * s;
    const tipY = y + (3.85 + (i % 2) * 0.30) * s;
    const tip = [x + Math.cos(a) * dist, tipY, z + Math.sin(a) * dist];
    addStrut(b, [x, forkY, z], tip, 0.08 * s, barkHex, BUCKET.MATTE);
    addBlob(b, {
      x: tip[0],
      y: tip[1] + 0.08 * s,
      z: tip[2],
      rx: 1.42 * s,
      ry: 0.96 * s,
      rz: 1.38 * s,
      shadeHex,
      midHex,
      sunHex,
      jit: 0.12,
      sub: 0,
      flattenBottom: 0.66,
      seed: seed + 53 + i * 31,
    });
  }
}

/**
 * Faceted hemispherical astronomical observatory dome with outward-verified normals,
 * proud arched dark-steel shutter track ribs, recessed shutter channel, warm interior
 * instrument glow, and peeking optical telescope tube.
 */
function addObservatoryDome(b, {
  cx = 0, cz = 0, baseY = 8.0, radius = 6.0,
  sides = 12, rings = 5, apexCapH = 0.20,
  shutterHalfW = 0.85, ribWidth = 0.24,
  domeHex = ASTRO_PAL.domeWhite, altHex = ASTRO_PAL.domeLight,
} = {}) {
  // 1) Faceted hemispherical white dome rings via addPolyFrustum (guaranteed outward radial normals)
  for (let k = 0; k < rings; k++) {
    const phi0 = (k / rings) * (Math.PI * 0.5);
    const phi1 = ((k + 1) / rings) * (Math.PI * 0.5);
    const y0 = baseY + radius * Math.sin(phi0);
    const y1 = baseY + radius * Math.sin(phi1);
    const r0 = radius * Math.cos(phi0);
    const r1 = k === rings - 1 ? 0 : radius * Math.cos(phi1);
    addPolyFrustum(b, {
      cx, cz, y0, y1, r0, r1,
      sides,
      hex: k % 2 === 0 ? domeHex : altHex,
      altHex: k % 2 === 0 ? altHex : ASTRO_PAL.domeSilver,
      capTop: false,
      capBot: false,
      angleOff: Math.PI / sides,
    });
  }

  // Subtle top zenith vent cap reaching baseY + radius + apexCapH cleanly
  if (apexCapH > 0) {
    addPolyFrustum(b, {
      cx, cz,
      y0: baseY + radius - 0.08,
      y1: baseY + radius + apexCapH,
      r0: Math.min(0.68, radius * 0.12),
      r1: Math.min(0.44, radius * 0.08),
      sides: 8,
      hex: ASTRO_PAL.steelMid,
      capTop: true,
    });
  }

  // 2) Arched twin shutter track ribs & recessed dark-steel shutter slit facing +Z
  // Radial offsets are strictly >= 0.04 m proud of the dome sphere surface to prevent Z-fighting.
  const archSteps = 6;
  const phiStart = 0.06;
  const phiEnd = Math.PI * 0.56;
  const ribDepth = Math.min(0.28, Math.max(0.14, radius * 0.046));
  const rInner = radius + 0.05;
  const rGlow = radius + Math.min(0.13, Math.max(0.09, ribDepth * 0.48));
  const rRibOut = radius + ribDepth;
  const shutterCloseStep = 4; // Upper segment closed with dark shutter hood

  const ptOnMeridian = (xVal, rVal, phi) => [
    xVal,
    baseY + rVal * Math.sin(phi),
    cz + rVal * Math.cos(phi),
  ];

  for (let i = 0; i < archSteps; i++) {
    const pA = phiStart + (i / archSteps) * (phiEnd - phiStart);
    const pB = phiStart + ((i + 1) / archSteps) * (phiEnd - phiStart);

    // Left (-X) and Right (+X) raised shutter track ribs
    for (const side of [-1, 1]) {
      const xIn = side < 0 ? cx - shutterHalfW - ribWidth : cx + shutterHalfW;
      const xOut = side < 0 ? cx - shutterHalfW : cx + shutterHalfW + ribWidth;

      // Outer arch face (outward radial along +Y/+Z)
      const o00 = ptOnMeridian(xIn, rRibOut, pA);
      const o10 = ptOnMeridian(xOut, rRibOut, pA);
      const o11 = ptOnMeridian(xOut, rRibOut, pB);
      const o01 = ptOnMeridian(xIn, rRibOut, pB);
      b.pushQuad(BUCKET.MATTE, o00, o10, o11, o01, ASTRO_PAL.domeSilver);

      // Left (-X) cheek wall of rib
      const i00 = ptOnMeridian(xIn, rInner - 0.02, pA);
      const i01 = ptOnMeridian(xIn, rInner - 0.02, pB);
      b.pushQuad(BUCKET.MATTE, i00, o00, o01, i01, ASTRO_PAL.slateMid);

      // Right (+X) cheek wall of rib
      const i10 = ptOnMeridian(xOut, rInner - 0.02, pA);
      const i11 = ptOnMeridian(xOut, rInner - 0.02, pB);
      b.pushQuad(BUCKET.MATTE, o10, i10, i11, o11, ASTRO_PAL.slateMid);
    }

    // Center shutter slit channel between the twin ribs
    const sx0 = cx - shutterHalfW + 0.015;
    const sx1 = cx + shutterHalfW - 0.015;
    if (i < shutterCloseStep) {
      // Dark recessed optical slit backing at rInner
      const b00 = ptOnMeridian(sx0, rInner, pA);
      const b10 = ptOnMeridian(sx1, rInner, pA);
      const b11 = ptOnMeridian(sx1, rInner, pB);
      const b01 = ptOnMeridian(sx0, rInner, pB);
      b.pushQuad(BUCKET.MATTE, b00, b10, b11, b01, ASTRO_PAL.shutterDark);

      // Warm interior instrument glow strip centered inside slit at rGlow (+0.08 m proud of backing)
      const gx0 = cx - shutterHalfW * 0.62;
      const gx1 = cx + shutterHalfW * 0.62;
      const g00 = ptOnMeridian(gx0, rGlow, pA);
      const g10 = ptOnMeridian(gx1, rGlow, pA);
      const g11 = ptOnMeridian(gx1, rGlow, pB);
      const g01 = ptOnMeridian(gx0, rGlow, pB);
      b.pushQuad(BUCKET.GLOW, g00, g10, g11, g01, i === 0 ? ASTRO_PAL.glowAmber : ASTRO_PAL.glowWarm);
    } else {
      // Retracted dark-steel shutter door resting over the top of the dome at rRibOut - 0.04
      const d00 = ptOnMeridian(sx0, rRibOut - 0.04, pA);
      const d10 = ptOnMeridian(sx1, rRibOut - 0.04, pA);
      const d11 = ptOnMeridian(sx1, rRibOut - 0.04, pB);
      const d01 = ptOnMeridian(sx0, rRibOut - 0.04, pB);
      b.pushQuad(BUCKET.MATTE, d00, d10, d11, d01, ASTRO_PAL.slateDark);
    }
  }

  // Cap front bottom end of both shutter ribs cleanly
  for (const side of [-1, 1]) {
    const xIn = side < 0 ? cx - shutterHalfW - ribWidth : cx + shutterHalfW;
    const xOut = side < 0 ? cx - shutterHalfW : cx + shutterHalfW + ribWidth;
    const b0 = ptOnMeridian(xIn, rInner - 0.02, phiStart);
    const b1 = ptOnMeridian(xOut, rInner - 0.02, phiStart);
    const t1 = ptOnMeridian(xOut, rRibOut, phiStart);
    const t0 = ptOnMeridian(xIn, rRibOut, phiStart);
    b.pushQuad(BUCKET.MATTE, b0, b1, t1, t0, ASTRO_PAL.slateDark);
  }

  // Sleek dark-steel optical telescope tube stub peeking out of the open slit
  const scopeBase = [cx, baseY + radius * 0.42, cz + radius * 0.45];
  const scopeTip = [cx, baseY + radius * 0.78, cz + radius * 0.86];
  addStrut(b, scopeBase, scopeTip, Math.max(0.24, shutterHalfW * 0.34), ASTRO_PAL.steelDark, BUCKET.MATTE);
}

/**
 * Tilted silver-white geodesic planetarium dome (Cheonche-tuyeonggwan) encircled by
 * a proud dark-steel collar and warm starlight LED ring.
 */
function addTiltedGeodesicDome(b, {
  cx = -8.0, cy = 3.90, cz = -3.0, radius = 6.90,
  tiltX = 0.22, sides = 14, rings = 6,
} = {}) {
  const ct = Math.cos(tiltX);
  const st = Math.sin(tiltX);
  const rot = (lx, ly, lz) => [
    cx + lx,
    cy + ly * ct - lz * st,
    cz + ly * st + lz * ct,
  ];

  // Lower latitude starts at -0.28 rad so sphere embeds solidly inside its concrete base cradle.
  const phiMin = -0.28;
  const phiMax = Math.PI * 0.5;
  const makeRing = (phi, rScale = 1.0) => {
    const r = radius * rScale * Math.cos(phi);
    const ly = radius * rScale * Math.sin(phi);
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      pts.push(rot(Math.cos(a) * r, ly, Math.sin(a) * r));
    }
    return pts;
  };

  const ringPts = [];
  for (let k = 0; k <= rings; k++) {
    const phi = phiMin + (k / rings) * (phiMax - phiMin);
    ringPts.push(k === rings ? null : makeRing(phi, 1.0));
  }
  const apexPt = rot(0, radius, 0);

  for (let k = 0; k < rings; k++) {
    const bot = ringPts[k];
    const top = ringPts[k + 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const col = (i + k) % 2 === 0 ? ASTRO_PAL.domeWhite : ASTRO_PAL.domeSilver;
      if (top) {
        // Same outward winding as addPolyFrustum: bot[j], bot[i], top[i], top[j]
        b.pushQuad(BUCKET.MATTE, bot[j], bot[i], top[i], top[j], col);
      } else {
        b.pushTri(BUCKET.MATTE, bot[j], bot[i], apexPt, col);
      }
    }
  }

  // Proud equatorial dark-steel ring collar (rScale = 1.035 -> ~24 cm proud of sphere)
  const collarBot = makeRing(-0.04, 1.035);
  const collarTop = makeRing(0.05, 1.035);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushQuad(BUCKET.MATTE, collarBot[j], collarBot[i], collarTop[i], collarTop[j], ASTRO_PAL.slateDark);
  }

  // Warm starlight LED ring proud of the steel collar (rScale = 1.048 -> ~9 cm proud of steel collar)
  const ledBot = makeRing(-0.015, 1.048);
  const ledTop = makeRing(0.025, 1.048);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    b.pushQuad(BUCKET.GLOW, ledBot[j], ledBot[i], ledTop[i], ledTop[j], ASTRO_PAL.glowRing);
  }
}

/**
 * Bronze Armillary Sphere sculpture (Honcheoneui) on a stepped granite pedestal.
 */
function addArmillarySphere(b, { cx = -12.0, cz = 8.0, baseY = 0.0 } = {}) {
  // Stepped dark-and-light granite octagonal pedestal (y: baseY..baseY+1.25 m)
  addPolyFrustum(b, { cx, cz, y0: baseY, y1: baseY + 0.36, r0: 1.72, r1: 1.56, sides: 8, hex: ASTRO_PAL.graniteDark });
  addPolyFrustum(b, { cx, cz, y0: baseY + 0.36, y1: baseY + 1.18, r0: 1.24, r1: 1.14, sides: 8, hex: ASTRO_PAL.graniteMid });
  addPolyFrustum(b, { cx, cz, y0: baseY + 1.18, y1: baseY + 1.32, r0: 1.30, r1: 1.22, sides: 8, hex: ASTRO_PAL.graniteLight });
  // Subtle warm bronze-uplight ring strip (proud by 0.03 m around pedestal waist)
  addPolyFrustum(b, { cx, cz, y0: baseY + 1.04, y1: baseY + 1.16, r0: 1.19, r1: 1.19, sides: 8, hex: ASTRO_PAL.glowAmber, bucket: BUCKET.GLOW, capTop: false });

  // 4 Bronze cradle legs rising from pedestal to the horizon ring
  const sphereY = baseY + 2.75;
  const ringR = 1.25;
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
    const p0 = [cx + Math.cos(a) * 0.78, baseY + 1.28, cz + Math.sin(a) * 0.78];
    const p1 = [cx + Math.cos(a) * ringR, sphereY, cz + Math.sin(a) * ringR];
    addStrut(b, p0, p1, 0.065, ASTRO_PAL.bronzeDark, BUCKET.MATTE);
  }

  // Helper to emit a lean 10-segment octagonal bronze celestial hoop
  const addRingHoop = (segs, radius, ptFn, hex, tubeR = 0.052) => {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      addStrut(b, ptFn(a0, radius), ptFn(a1, radius), tubeR, hex, BUCKET.MATTE);
    }
  };

  // 1) Horizon bronze ring (horizontal XZ plane)
  addRingHoop(10, ringR, (a, r) => [cx + Math.cos(a) * r, sphereY, cz + Math.sin(a) * r], ASTRO_PAL.bronzeMid, 0.058);
  // 2) Meridian bronze ring (vertical YZ plane)
  addRingHoop(10, ringR * 0.94, (a, r) => [cx, sphereY + Math.sin(a) * r, cz + Math.cos(a) * r], ASTRO_PAL.bronzeGold, 0.052);
  // 3) Tilted ecliptic ring (23.5 deg obliquity + 37 deg Korean latitude tilt)
  const eclTilt = 0.56;
  const ce = Math.cos(eclTilt);
  const se = Math.sin(eclTilt);
  addRingHoop(10, ringR * 0.86, (a, r) => {
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r;
    return [cx + lx, sphereY + lz * se, cz + lz * ce];
  }, ASTRO_PAL.bronzeGold, 0.048);
  // Bronze solstice & equinox pins connecting inner ecliptic ring solidly to meridian and horizon rings
  for (const sgn of [-1, 1]) {
    addStrut(
      b,
      [cx, sphereY + sgn * ringR * 0.83 * se, cz + sgn * ringR * 0.83 * ce],
      [cx, sphereY + sgn * ringR * 0.96 * se, cz + sgn * ringR * 0.96 * ce],
      0.036,
      ASTRO_PAL.bronzeDark,
      BUCKET.MATTE
    );
    addStrut(
      b,
      [cx + sgn * ringR * 0.83, sphereY, cz],
      [cx + sgn * ringR * 1.01, sphereY, cz],
      0.036,
      ASTRO_PAL.bronzeDark,
      BUCKET.MATTE
    );
  }

  // Polar axis rod pointing toward Polaris (~37 deg altitude) + central bronze celestial globe
  const polTilt = 0.65;
  const axLen = ringR * 1.15;
  addStrut(
    b,
    [cx, sphereY - Math.sin(polTilt) * axLen, cz - Math.cos(polTilt) * axLen],
    [cx, sphereY + Math.sin(polTilt) * axLen, cz + Math.cos(polTilt) * axLen],
    0.04,
    ASTRO_PAL.bronzeDark,
    BUCKET.MATTE
  );
  addPolyFrustum(b, { cx, cz, y0: sphereY - 0.24, y1: sphereY + 0.24, r0: 0.24, r1: 0.24, sides: 6, hex: ASTRO_PAL.bronzeGold });
}

/**
 * Compact amateur/public reflector telescope on a steel pier for open observation decks.
 */
function addDeckTelescope(b, { x = 0, z = 0, y = 0, ry = 0, scale = 1.0 } = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.18 * s, r0: 0.14 * s, r1: 0.11 * s, sides: 6, hex: ASTRO_PAL.steelDark });
  addLocalBox(b, xf, -0.16 * s, 0.16 * s, y + 1.16 * s, y + 1.38 * s, -0.14 * s, 0.14 * s, ASTRO_PAL.steelMid, BUCKET.MATTE);
  // Tilted colinear mirror cell + optical tube aiming up toward the sky (non-overlapping end-to-end, 0 Z-fighting)
  const axLen = Math.hypot(0.71, 0.97);
  const dy = 0.71 / axLen;
  const dz = 0.97 / axLen;
  const jY = y + 1.28 * s;
  const jZ = -0.30 * s;
  const pRear = xf(0, jY - 0.22 * s * dy, jZ - 0.22 * s * dz);
  const pJoin = xf(0, jY, jZ);
  const pFront = xf(0, jY + 1.14 * s * dy, jZ + 1.14 * s * dz);
  addStrut(b, pRear, pJoin, 0.135 * s, ASTRO_PAL.slateDark, BUCKET.MATTE);
  addStrut(b, pJoin, pFront, 0.100 * s, ASTRO_PAL.domeWhite, BUCKET.MATTE);
}

// ============================================================================
// Archetype 1: Korean Summit Large Observatory Dome & Control Wing
// (36.0 x 26.0 x 14.50 m, cliff-safe rock skirt minY = -7.00 m, 2 draw calls)
// ============================================================================
function buildSummitDome() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.62, metal: 0.14 },
    emissive: [0.94, 0.72, 0.34],
    seed: 9401,
  });

  // 1) Reinforced Summit Concrete-and-Granite Terrace with Extra-Deep Cliff-Safe Skirt (-7.0..0)
  // Outer base footprint = 36.0 x 26.0 m, minY = -7.00 m.
  addTerrainPlinthSkirt(b, {
    x0: -17.3, x1: 17.3, z0: -12.3, z1: 12.3,
    topY: 0.0,
    skirtDepth: 7.0,
    topHex: ASTRO_PAL.concreteLight,
    sideHex: ASTRO_PAL.rockMid,
    copingHex: ASTRO_PAL.graniteMid,
    batter: 0.70,
    courses: 3,
    topSurface: true,
  });

  // Subtle dark-granite terrace apron trim & walkway paving (offset +0.025 m above topY)
  b.pushQuad(BUCKET.MATTE, [-16.9, 0.025, 11.9], [16.9, 0.025, 11.9], [16.9, 0.025, -11.9], [-16.9, 0.025, -11.9], ASTRO_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-15.8, 0.05, 4.8], [15.8, 0.05, 4.8], [15.8, 0.05, -9.8], [-15.8, 0.05, -9.8], ASTRO_PAL.concreteMid);

  // 2) Cylindrical White Observation Drum + Hemispherical Telescope Dome (cx = -5.0, cz = -2.0)
  // Footprint sits inside coll [-11.5, 1.5, -8.5, 4.5, 14.5]
  const dmX = -5.0;
  const dmZ = -2.0;
  // Stepped granite foundation plinth
  addPolyFrustum(b, { cx: dmX, cz: dmZ, y0: 0.04, y1: 0.92, r0: 6.45, r1: 6.32, sides: 12, hex: ASTRO_PAL.graniteDark });
  // Cylindrical white observation drum with vertical architectural panel alternation
  addPolyFrustum(b, { cx: dmX, cz: dmZ, y0: 0.92, y1: 7.52, r0: 6.18, r1: 6.18, sides: 12, hex: ASTRO_PAL.domeWhite, altHex: ASTRO_PAL.domeLight, capTop: false });
  // Warm amber architectural night ring beneath the upper observation catwalk (proud by 0.08 m)
  addPolyFrustum(b, { cx: dmX, cz: dmZ, y0: 7.42, y1: 7.62, r0: 6.26, r1: 6.26, sides: 12, hex: ASTRO_PAL.glowAmber, bucket: BUCKET.GLOW, capTop: false });
  // Dark-slate cantilevered steel maintenance catwalk & dome rotation ring (y: 7.62..8.10 m)
  addPolyFrustum(b, { cx: dmX, cz: dmZ, y0: 7.62, y1: 8.10, r0: 6.55, r1: 6.62, sides: 12, hex: ASTRO_PAL.slateDark });
  // Slender steel catwalk safety handrail ring at y = 8.95 m
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const a1 = ((i + 1) / 12) * Math.PI * 2 + Math.PI / 12;
    const rx0 = dmX + Math.cos(a0) * 6.54;
    const rz0 = dmZ + Math.sin(a0) * 6.54;
    const rx1 = dmX + Math.cos(a1) * 6.54;
    const rz1 = dmZ + Math.sin(a1) * 6.54;
    addStrut(b, [rx0, 8.10, rz0], [rx0, 8.96, rz0], 0.045, ASTRO_PAL.steelLight, BUCKET.MATTE);
    addStrut(b, [rx0, 8.94, rz0], [rx1, 8.94, rz1], 0.04, ASTRO_PAL.steelLight, BUCKET.MATTE);
  }

  // Faceted White Hemispherical Telescope Dome (baseY = 8.10, radius = 6.20, cap = 0.20 -> apex = 14.50 m!)
  addObservatoryDome(b, {
    cx: dmX, cz: dmZ, baseY: 8.10, radius: 6.20,
    sides: 12, rings: 5, apexCapH: 0.20,
    shutterHalfW: 0.92, ribWidth: 0.26,
  });

  // Front Entrance Vestibule on the Drum (+Z face, z: 3.4..4.45)
  addBox(b, dmX - 2.1, dmX + 2.1, 0.05, 3.65, 3.2, 4.45, ASTRO_PAL.slateDark, BUCKET.MATTE);
  addBox(b, dmX - 2.3, dmX + 2.3, 3.65, 4.05, 3.1, 4.85, ASTRO_PAL.domeSilver, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [dmX - 1.65, 0.22, 4.48], [dmX + 1.65, 0.22, 4.48], [dmX + 1.65, 3.30, 4.48], [dmX - 1.65, 3.30, 4.48], ASTRO_PAL.glowWarm);
  addPillar(b, dmX - 0.08, dmX + 0.08, 0.20, 3.45, 4.44, 4.56, ASTRO_PAL.steelDark, BUCKET.MATTE);

  // 3) Connected 2-Story Control & Exhibition Wing (x: 1.5..14.5, z: -6.5..4.5, height 8.20 m)
  // Enclosed glazed bridge linking dome drum to control wing
  addBox(b, 0.5, 2.2, 0.05, 6.40, -3.6, 0.8, ASTRO_PAL.concreteMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [0.75, 3.60, 0.83], [1.95, 3.60, 0.83], [1.95, 5.65, 0.83], [0.75, 5.65, 0.83], ASTRO_PAL.glowSoft);

  // Main 2-story control & exhibition block
  addBox(b, 1.6, 14.4, 0.05, 0.45, -6.4, 4.4, ASTRO_PAL.graniteDark, BUCKET.MATTE);
  addBox(b, 1.7, 14.3, 0.45, 7.82, -6.3, 4.3, ASTRO_PAL.domeWhite, BUCKET.MATTE);
  // Horizontal slate-steel floor belt & rooftop parapet cornice (reaching 8.20 m)
  addBox(b, 1.62, 14.38, 3.88, 4.32, -6.38, 4.38, ASTRO_PAL.slateMid, BUCKET.MATTE);
  addBox(b, 1.56, 14.44, 7.80, 8.20, -6.48, 4.48, ASTRO_PAL.slateDark, BUCKET.MATTE);

  // Ribbon night observation windows on Front (+Z) & Rear (-Z) facades (offset +0.03 m proud)
  for (let i = 0; i < 4; i++) {
    const wx0 = 2.45 + i * 2.85;
    const wx1 = wx0 + 2.40;
    const lit1 = i !== 3;
    const lit2 = i === 0 || i === 2;
    // +Z Front facade 1F & 2F ribbon bays
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [wx0, 1.45, 4.33], [wx1, 1.45, 4.33], [wx1, 3.35, 4.33], [wx0, 3.35, 4.33], lit1 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassNight);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [wx0, 4.95, 4.33], [wx1, 4.95, 4.33], [wx1, 7.05, 4.33], [wx0, 7.05, 4.33], lit2 ? ASTRO_PAL.glowAmber : ASTRO_PAL.glassMid);
    // -Z Rear facade 1F & 2F ribbon bays
    b.pushQuad(!lit1 ? BUCKET.GLOW : BUCKET.MATTE, [wx1, 1.45, -6.33], [wx0, 1.45, -6.33], [wx0, 3.35, -6.33], [wx1, 3.35, -6.33], !lit1 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassNight);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [wx1, 4.95, -6.33], [wx0, 4.95, -6.33], [wx0, 7.05, -6.33], [wx1, 7.05, -6.33], lit2 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassNight);
    // Dark vertical structural louver fins between ribbon bays (stop cleanly below parapet at y = 7.78)
    addPillar(b, wx0 - 0.16, wx0 - 0.02, 0.46, 7.78, 4.28, 4.42, ASTRO_PAL.steelDark, BUCKET.MATTE);
  }
  // East (+X) control room observation bay window
  b.pushQuad(BUCKET.GLOW, [14.33, 4.95, 2.4], [14.33, 4.95, -4.4], [14.33, 7.05, -4.4], [14.33, 7.05, 2.4], ASTRO_PAL.glowSoft);

  // Rooftop Weather Mast with Anemometer Crossbars & Glowing Obstruction Beacon (x = 12.2, z = -4.0)
  const wmX = 12.2;
  const wmZ = -4.0;
  addBox(b, wmX - 0.45, wmX + 0.45, 8.20, 8.55, wmZ - 0.45, wmZ + 0.45, ASTRO_PAL.concreteMid, BUCKET.MATTE);
  addPolyFrustum(b, { cx: wmX, cz: wmZ, y0: 8.55, y1: 12.30, r0: 0.13, r1: 0.07, sides: 6, hex: ASTRO_PAL.domeSilver, capTop: false });
  addBox(b, wmX - 0.90, wmX + 0.90, 11.15, 11.24, wmZ - 0.04, wmZ + 0.04, ASTRO_PAL.steelLight, BUCKET.MATTE);
  addBox(b, wmX - 0.04, wmX + 0.04, 11.55, 11.64, wmZ - 0.72, wmZ + 0.72, ASTRO_PAL.steelLight, BUCKET.MATTE);
  addPolyFrustum(b, { cx: wmX, cz: wmZ, y0: 12.30, y1: 12.62, r0: 0.14, r1: 0.09, sides: 6, hex: ASTRO_PAL.glowRed, bucket: BUCKET.GLOW });

  // Rooftop Parabolic Telemetry Dish on Tripod Pedestal (x = 5.4, z = -3.4)
  const dsX = 5.4;
  const dsZ = -3.4;
  addPolyFrustum(b, { cx: dsX, cz: dsZ, y0: 8.20, y1: 9.65, r0: 0.52, r1: 0.24, sides: 6, hex: ASTRO_PAL.steelMid });
  // Double-walled octagonal parabolic dish bowl (outer shell + upward-facing concave inner reflector + rim collar)
  const dishCz = dsZ + 0.28;
  const dishSides = 8;
  const dishOff = Math.PI / dishSides;
  addPolyFrustum(b, { cx: dsX, cz: dishCz, y0: 9.55, y1: 10.65, r0: 0.42, r1: 1.52, sides: dishSides, hex: ASTRO_PAL.domeWhite, altHex: ASTRO_PAL.domeSilver, capTop: false, capBot: true, angleOff: dishOff });
  const dishRing = (yVal, rVal) => {
    const pts = [];
    for (let i = 0; i < dishSides; i++) {
      const a = dishOff + (i / dishSides) * Math.PI * 2;
      pts.push([dsX + Math.cos(a) * rVal, yVal, dishCz + Math.sin(a) * rVal]);
    }
    return pts;
  };
  const inBot = dishRing(9.61, 0.38);
  const inTop = dishRing(10.65, 1.42);
  const outTop = dishRing(10.65, 1.52);
  const inBotCenter = [dsX, 9.61, dishCz];
  for (let i = 0; i < dishSides; i++) {
    const j = (i + 1) % dishSides;
    const innerCol = i % 2 === 0 ? ASTRO_PAL.domeLight : ASTRO_PAL.domeWhite;
    // Concave inner reflector bowl facing upward/inward (+Y)
    b.pushQuad(BUCKET.MATTE, inBot[i], inBot[j], inTop[j], inTop[i], innerCol);
    // Inner bottom dish floor cap facing straight upward (+Y)
    b.pushTri(BUCKET.MATTE, inBotCenter, inBot[j], inBot[i], ASTRO_PAL.domeLight);
    // Top rim collar sealing outer and inner shells (+Y)
    b.pushQuad(BUCKET.MATTE, inTop[j], outTop[j], outTop[i], inTop[i], ASTRO_PAL.domeSilver);
  }
  addStrut(b, [dsX, 9.60, dishCz], [dsX, 11.18, dishCz], 0.06, ASTRO_PAL.steelDark, BUCKET.MATTE);

  // 4) West Mechanical & Power Annex (x: -14.3..-11.6, z: -3.8..1.8, height 4.45 m)
  addBox(b, -14.3, -11.6, 0.05, 4.15, -3.8, 1.8, ASTRO_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, -14.4, -11.5, 4.15, 4.45, -3.9, 1.9, ASTRO_PAL.slateDark, BUCKET.MATTE);
  for (const lz of [-2.8, -1.5, -0.2, 1.0]) {
    addBox(b, -14.42, -14.28, 1.15, 3.35, lz - 0.18, lz + 0.18, ASTRO_PAL.steelMid, BUCKET.MATTE);
  }
  b.pushQuad(BUCKET.GLOW, [-13.6, 1.95, 1.83], [-12.3, 1.95, 1.83], [-12.3, 2.75, 1.83], [-13.6, 2.75, 1.83], ASTRO_PAL.glowAmber);

  // 5) Cantilevered Steel-and-Timber Stargazing Deck (+Z half, z: 5.0..12.0, OPEN & WALKABLE)
  addBox(b, -15.6, 15.6, 0.04, 0.22, 5.0, 12.0, ASTRO_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -15.45, 15.45, 0.22, 0.30, 5.12, 11.88, ASTRO_PAL.cedarLight, BUCKET.MATTE);
  // Perimeter steel stargazing guardrail posts & top bar along z = 11.80 m
  addBox(b, -15.5, 15.5, 1.18, 1.26, 11.74, 11.86, ASTRO_PAL.steelDark, BUCKET.MATTE);
  addBox(b, -15.5, 15.5, 0.72, 0.78, 11.76, 11.84, ASTRO_PAL.steelMid, BUCKET.MATTE);
  for (let i = 0; i <= 8; i++) {
    const px = -15.4 + i * 3.85;
    addPillar(b, px - 0.05, px + 0.05, 0.30, 1.22, 11.75, 11.85, ASTRO_PAL.steelDark, BUCKET.MATTE);
  }
  // 2 Public Stargazing Pier Telescopes + Timber Benches + Low Amber Dark-Sky Bollards
  addDeckTelescope(b, { x: -10.8, z: 9.6, y: 0.30, ry: 0.30, scale: 1.0 });
  addDeckTelescope(b, { x: 10.6, z: 9.6, y: 0.30, ry: -0.35, scale: 1.0 });
  addBench(b, { x: -4.2, z: 7.4, y: 0.30, ry: 0.0, length: 2.3, style: 'timber' });
  addBench(b, { x: 4.4, z: 7.4, y: 0.30, ry: 0.0, length: 2.3, style: 'timber' });
  for (const [bx, bz, by] of [
    [-14.6, 5.5, 0.30], [-7.2, 5.5, 0.30], [0.4, 5.5, 0.30], [8.2, 5.5, 0.30], [14.6, 5.5, 0.30],
    [-14.8, 11.1, 0.30], [14.8, 11.1, 0.30],
  ]) {
    addDarkSkyBollard(b, { x: bx, z: bz, y: by, height: 0.90 });
  }

  // 2 Wind-Sculpted Grounded Korean Red Pines in Rear Granite Planters
  addGroundedPine(b, { x: -15.0, z: -9.6, y: 0.04, scale: 0.86, leanX: 0.34, leanZ: 0.16, planter: true, seed: 9411 });
  addGroundedPine(b, { x: 15.0, z: -9.6, y: 0.04, scale: 0.84, leanX: -0.32, leanZ: 0.18, planter: true, seed: 9429 });

  return b;
}

// ============================================================================
// Archetype 2: Citizen Science Observatory, Geodesic Planetarium & Terrace
// (40.0 x 28.0 x 12.20 m, stepped concrete skirt minY = -6.50 m, 2 draw calls)
// ============================================================================
function buildPlanetarium() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.60, metal: 0.15 },
    emissive: [0.95, 0.76, 0.38],
    seed: 9501,
  });

  // 1) Citizen Observatory Plaza & Stepped Concrete Skirt (-6.5..0)
  // Outer base footprint = 40.0 x 28.0 m, minY = -6.50 m.
  addTerrainPlinthSkirt(b, {
    x0: -19.35, x1: 19.35, z0: -13.35, z1: 13.35,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: ASTRO_PAL.graniteLight,
    sideHex: ASTRO_PAL.concreteDark,
    copingHex: ASTRO_PAL.graniteMid,
    batter: 0.65,
    courses: 3,
    topSurface: true,
  });

  // Architectural stone terrace apron & inlaid celestial plaza paving (offset +0.025 m)
  b.pushQuad(BUCKET.MATTE, [-18.9, 0.025, 12.9], [18.9, 0.025, 12.9], [18.9, 0.025, -12.9], [-18.9, 0.025, -12.9], ASTRO_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [-17.4, 0.05, 5.2], [17.4, 0.05, 5.2], [17.4, 0.05, -11.4], [-17.4, 0.05, -11.4], ASTRO_PAL.concreteMid);

  // 2) Tilted Silver-White Geodesic Planetarium Dome (Cheonche-tuyeonggwan)
  // Centered at (-8.0, -3.0), fits inside coll [-15.5, -0.5, -10.5, 4.5, 10.8]
  const plX = -8.0;
  const plZ = -3.0;
  // Grounded cylindrical dark-slate concrete cradle anchoring the tilted sphere
  addPolyFrustum(b, { cx: plX, cz: plZ, y0: 0.05, y1: 2.35, r0: 7.35, r1: 7.15, sides: 14, hex: ASTRO_PAL.slateMid });
  addPolyFrustum(b, { cx: plX, cz: plZ, y0: 2.35, y1: 3.75, r0: 7.22, r1: 7.05, sides: 14, hex: ASTRO_PAL.concreteLight, capTop: false });
  // Tilted Geodesic Planetarium Sphere (cy = 3.90, R = 6.90 -> apex 10.80 m!) + starlight LED ring
  addTiltedGeodesicDome(b, {
    cx: plX, cy: 3.90, cz: plZ, radius: 6.90,
    tiltX: 0.22, sides: 14, rings: 6,
  });

  // 3) Glass-and-Limestone Atrium & Exhibition Hall (x: -0.5..15.5, z: -8.5..4.5)
  // Fits inside coll [-0.5, 15.5, -8.5, 4.5, 12.2]
  addBox(b, -0.6, 15.6, 0.05, 0.42, -8.6, 4.6, ASTRO_PAL.graniteDark, BUCKET.MATTE);
  // Warm limestone structural end piers & central exhibition frame
  addBox(b, -0.5, 1.9, 0.42, 8.45, -8.5, 4.5, ASTRO_PAL.limestoneLight, BUCKET.MATTE);
  addBox(b, 13.1, 15.5, 0.42, 8.45, -8.5, 4.5, ASTRO_PAL.limestoneLight, BUCKET.MATTE);
  // Floor slabs & dark-slate roof parapet (y: 8.45..8.85 m)
  addBox(b, 1.8, 13.2, 0.42, 0.78, -8.4, 4.4, ASTRO_PAL.concreteMid, BUCKET.MATTE);
  addBox(b, 1.8, 13.2, 4.35, 4.82, -8.52, 4.52, ASTRO_PAL.limestoneMid, BUCKET.MATTE);
  addBox(b, -0.6, 15.6, 8.42, 8.85, -8.6, 4.6, ASTRO_PAL.slateDark, BUCKET.MATTE);

  // 4 Double-Height Curtain-Wall Bays on Front (+Z) & Rear (-Z) with Warm Atrium Glow
  const nBays = 4;
  const bayW = (13.1 - 1.9) / nBays;
  for (let i = 0; i < nBays; i++) {
    const bx0 = 1.9 + i * bayW;
    const bx1 = bx0 + bayW;
    const g0 = bx0 + 0.14;
    const g1 = bx1 - 0.14;
    const lit1 = true;
    const lit2 = i === 1 || i === 2;
    // Front (+Z) curtain wall (at z = 4.44, proud of slab)
    b.pushQuad(lit1 ? BUCKET.GLOW : BUCKET.MATTE, [g0, 0.82, 4.44], [g1, 0.82, 4.44], [g1, 4.30, 4.44], [g0, 4.30, 4.44], ASTRO_PAL.glowWarm);
    b.pushQuad(lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g0, 4.86, 4.44], [g1, 4.86, 4.44], [g1, 8.36, 4.44], [g0, 8.36, 4.44], lit2 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassSky);
    // Rear (-Z) curtain wall (at z = -8.44)
    b.pushQuad(i % 2 === 0 ? BUCKET.GLOW : BUCKET.MATTE, [g1, 0.82, -8.44], [g0, 0.82, -8.44], [g0, 4.30, -8.44], [g1, 4.30, -8.44], i % 2 === 0 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassNight);
    b.pushQuad(!lit2 ? BUCKET.GLOW : BUCKET.MATTE, [g1, 4.86, -8.44], [g0, 4.86, -8.44], [g0, 8.36, -8.44], [g1, 8.36, -8.44], !lit2 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassMid);
    // Dark-steel curtain-wall mullions
    addPillar(b, bx0 - 0.09, bx0 + 0.09, 0.42, 8.42, 4.36, 4.54, ASTRO_PAL.steelDark, BUCKET.MATTE);
    addPillar(b, bx0 - 0.09, bx0 + 0.09, 0.42, 8.42, -8.54, -8.36, ASTRO_PAL.steelDark, BUCKET.MATTE);
  }
  addPillar(b, 13.01, 13.19, 0.42, 8.42, 4.36, 4.54, ASTRO_PAL.steelDark, BUCKET.MATTE);
  addPillar(b, 13.01, 13.19, 0.42, 8.42, -8.54, -8.36, ASTRO_PAL.steelDark, BUCKET.MATTE);

  // Projecting Atrium Entrance Canopy (+Z, x: 3.4..11.6, z: 4.5..6.4, y: 4.35..4.85)
  addBox(b, 3.4, 11.6, 4.36, 4.86, 4.5, 6.4, ASTRO_PAL.slateDark, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [3.9, 4.46, 6.43], [11.1, 4.46, 6.43], [11.1, 4.72, 6.43], [3.9, 4.72, 6.43], ASTRO_PAL.glowRing);
  for (const cx of [4.1, 10.9]) {
    addPillar(b, cx - 0.14, cx + 0.14, 0.05, 4.38, 5.95, 6.23, ASTRO_PAL.steelLight, BUCKET.MATTE);
  }

  // 4) Rooftop Telescope Turret & Sliding-Roof Observation Gallery (y: 8.85..12.20 m)
  // West-center compact cylindrical telescope dome turret peaking cleanly at 12.20 m!
  const rtX = 4.2;
  const rtZ = -2.0;
  addPolyFrustum(b, { cx: rtX, cz: rtZ, y0: 8.85, y1: 9.96, r0: 2.15, r1: 2.15, sides: 10, hex: ASTRO_PAL.domeWhite, altHex: ASTRO_PAL.domeLight, capTop: false });
  addPolyFrustum(b, { cx: rtX, cz: rtZ, y0: 9.96, y1: 10.12, r0: 2.24, r1: 2.26, sides: 10, hex: ASTRO_PAL.slateDark, capTop: true, capBot: true });
  addObservatoryDome(b, {
    cx: rtX, cz: rtZ, baseY: 10.12, radius: 1.98,
    sides: 10, rings: 4, apexCapH: 0.10,
    shutterHalfW: 0.36, ribWidth: 0.12,
  });

  // East rooftop sliding-roof auxiliary observatory bay (x: 8.0..14.8, z: -6.4..2.4)
  addBox(b, 8.0, 14.8, 8.85, 10.05, -6.4, -6.0, ASTRO_PAL.concreteLight, BUCKET.MATTE);
  addBox(b, 8.0, 14.8, 8.85, 10.05, 2.0, 2.4, ASTRO_PAL.concreteLight, BUCKET.MATTE);
  // Steel slide rails & retracted roof canopy parked on east side (x: 11.4..14.8)
  addBox(b, 7.9, 14.9, 10.05, 10.22, -6.32, -6.08, ASTRO_PAL.steelDark, BUCKET.MATTE);
  addBox(b, 7.9, 14.9, 10.05, 10.22, 2.08, 2.32, ASTRO_PAL.steelDark, BUCKET.MATTE);
  addTaperedBox(b, 11.5, 14.8, -6.45, 2.45, 11.9, 14.4, -5.8, 1.8, 10.22, 11.25, ASTRO_PAL.zincRoof, true, BUCKET.MATTE);
  // 2 Rooftop public reflector telescopes inside the open sliding-roof bay
  addDeckTelescope(b, { x: 9.6, z: -3.6, y: 8.85, ry: 0.25, scale: 0.92 });
  addDeckTelescope(b, { x: 9.6, z: -0.4, y: 8.85, ry: -0.20, scale: 0.92 });

  // 5) Broad Front Observation Terrace, Bronze Armillary Sphere (Honcheoneui), Benches & Pines
  // Warm timber observation terrace platform (+X/+Z front plaza, OPEN & WALKABLE)
  addBox(b, 0.2, 16.4, 0.03, 0.22, 6.2, 12.2, ASTRO_PAL.cedarLight, BUCKET.MATTE);
  // Low granite plaza border curb & recessed starlight strip along front edge
  addBox(b, -16.8, 16.8, 0.03, 0.42, 12.35, 12.95, ASTRO_PAL.graniteMid, BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-15.8, 0.44, 12.74], [15.8, 0.44, 12.74], [15.8, 0.44, 12.60], [-15.8, 0.44, 12.60], ASTRO_PAL.glowAmber);

  // Bronze Armillary Sphere Sculpture (Honcheoneui) at (-12.0, 8.0), matching coll [-13.8, -10.2, 6.2, 9.8, 4.2]
  addArmillarySphere(b, { cx: -12.0, cz: 8.0, baseY: 0.03 });

  // Plaza benches & low amber dark-sky bollards
  addBench(b, { x: -4.2, z: 10.6, y: 0.03, ry: 0.0, length: 2.4, style: 'granite' });
  addBench(b, { x: 4.5, z: 10.4, y: 0.22, ry: 0.0, length: 2.4, style: 'timber' });
  addBench(b, { x: 11.2, z: 10.4, y: 0.22, ry: 0.0, length: 2.4, style: 'timber' });
  for (const [bx, bz, by] of [
    [-16.4, 5.8, 0.03], [-6.8, 6.4, 0.03], [-1.0, 7.6, 0.03],
    [1.2, 11.4, 0.22], [8.2, 11.4, 0.22], [15.2, 11.4, 0.22],
  ]) {
    addDarkSkyBollard(b, { x: bx, z: bz, y: by, height: 0.92 });
  }

  // 3 Grounded Korean Red Pines in Granite Planters at Plaza Corners
  addGroundedPine(b, { x: -17.3, z: 10.5, y: 0.03, scale: 0.88, leanX: 0.30, leanZ: -0.14, planter: true, seed: 9511 });
  addGroundedPine(b, { x: 17.5, z: 10.5, y: 0.03, scale: 0.86, leanX: -0.28, leanZ: -0.16, planter: true, seed: 9527 });
  addGroundedPine(b, { x: 17.5, z: -10.4, y: 0.03, scale: 0.85, leanX: -0.30, leanZ: 0.16, planter: true, seed: 9543 });

  return b;
}

// ============================================================================
// Archetype 3: Dark-Sky Starlight Eco-Park Observatory Pavilion & Garden
// (34.0 x 26.0 x 9.80 m, stone-faced slope skirt minY = -6.50 m, 2 draw calls)
// ============================================================================
function buildStarlightPark() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.66, metal: 0.10 },
    emissive: [0.95, 0.72, 0.32],
    seed: 9601,
  });

  // 1) Dark-Sky Eco-Park Terrace with Stone-Faced Slope Skirt (-6.5..0)
  // Outer base footprint = 34.0 x 26.0 m, minY = -6.50 m.
  addTerrainPlinthSkirt(b, {
    x0: -16.35, x1: 16.35, z0: -12.35, z1: 12.35,
    topY: 0.0,
    skirtDepth: 6.5,
    topHex: ASTRO_PAL.graniteLight,
    sideHex: ASTRO_PAL.rockMid,
    copingHex: ASTRO_PAL.graniteMid,
    batter: 0.65,
    courses: 3,
    topSurface: true,
  });

  // Natural eco-park mossy turf margins framing central granite courtyard (offset +0.025 m)
  b.pushQuad(BUCKET.MATTE, [-15.9, 0.025, 11.9], [15.9, 0.025, 11.9], [15.9, 0.025, -11.9], [-15.9, 0.025, -11.9], ASTRO_PAL.turfMid);
  b.pushQuad(BUCKET.MATTE, [-11.4, 0.05, 11.4], [12.4, 0.05, 11.4], [12.4, 0.05, -10.2], [-11.4, 0.05, -10.2], ASTRO_PAL.graniteLight);

  // 2) Cedar-and-Stone Eco-Observatory Pavilion Crowned by Compact White Dome
  // Footprint inside coll [-10.5, 6.5, -9.5, 0.5, 9.8]
  // Stacked natural mountain-stone plinth & lower masonry base
  addBox(b, -10.4, 6.4, 0.05, 0.45, -9.4, 0.4, ASTRO_PAL.rockDark, BUCKET.MATTE);
  addBox(b, -10.2, 6.2, 0.45, 1.45, -9.2, 0.2, ASTRO_PAL.rockMid, BUCKET.MATTE);
  // Warm cedar timber gallery walls & side stone piers
  addBox(b, -10.2, -7.8, 1.45, 5.15, -9.2, 0.2, ASTRO_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, 3.8, 6.2, 1.45, 5.15, -9.2, 0.2, ASTRO_PAL.graniteMid, BUCKET.MATTE);
  addBox(b, -7.8, 3.8, 1.45, 5.15, -9.2, -7.6, ASTRO_PAL.cedarMid, BUCKET.MATTE);
  // Interior gallery ceiling slab & front cedar veranda deck
  addBox(b, -7.9, 3.9, 4.85, 5.20, -9.25, 0.35, ASTRO_PAL.cedarDark, BUCKET.MATTE);
  addBox(b, -9.8, 5.8, 0.05, 0.42, 0.2, 1.45, ASTRO_PAL.cedarLight, BUCKET.MATTE);

  // 4 Warm Glazed Eco-Gallery Curtain Bays facing +Z Starlight Courtyard
  for (let i = 0; i < 4; i++) {
    const gx0 = -7.6 + i * 2.82;
    const gx1 = gx0 + 2.52;
    const isLit = i !== 3;
    b.pushQuad(isLit ? BUCKET.GLOW : BUCKET.MATTE, [gx0, 1.52, 0.23], [gx1, 1.52, 0.23], [gx1, 4.78, 0.23], [gx0, 4.78, 0.23], isLit ? ASTRO_PAL.glowWarm : ASTRO_PAL.glassSky);
    // Rear (-Z) eco-gallery forest view windows
    b.pushQuad(i % 2 === 0 ? BUCKET.GLOW : BUCKET.MATTE, [gx1, 1.65, -9.23], [gx0, 1.65, -9.23], [gx0, 4.45, -9.23], [gx1, 4.45, -9.23], i % 2 === 0 ? ASTRO_PAL.glowSoft : ASTRO_PAL.glassNight);
    // Warm cedar timber structural mullions
    addPillar(b, gx0 - 0.14, gx0 - 0.02, 0.45, 5.15, 0.16, 0.36, ASTRO_PAL.cedarDark, BUCKET.MATTE);
  }
  addPillar(b, 3.66, 3.80, 0.45, 5.15, 0.16, 0.36, ASTRO_PAL.cedarDark, BUCKET.MATTE);

  // Low-Pitch Dark-Zinc Eco-Pavilion Roof with Deep Cedar Eaves (y: 5.15..5.85 m)
  addBox(b, -11.0, 7.0, 5.15, 5.45, -9.9, 1.45, ASTRO_PAL.cedarLight, BUCKET.MATTE);
  addTaperedBox(b, -11.1, 7.1, -10.0, 1.55, -10.2, 6.2, -9.2, 0.75, 5.45, 5.88, ASTRO_PAL.zincRoof, true, BUCKET.MATTE);
  // Warm linear eave soffit accent strip (+Z front overhang, offset +0.03 m)
  b.pushQuad(BUCKET.GLOW, [-9.8, 5.22, 1.48], [5.8, 5.22, 1.48], [5.8, 5.38, 1.48], [-9.8, 5.38, 1.48], ASTRO_PAL.glowAmber);

  // Compact White Hemispherical Observation Dome Crowning the Pavilion (cx = -2.0, cz = -4.5, apex = 9.80 m!)
  const sdX = -2.0;
  const sdZ = -4.5;
  addPolyFrustum(b, { cx: sdX, cz: sdZ, y0: 5.45, y1: 6.00, r0: 3.65, r1: 3.60, sides: 12, hex: ASTRO_PAL.domeLight, altHex: ASTRO_PAL.domeSilver, capTop: false });
  addPolyFrustum(b, { cx: sdX, cz: sdZ, y0: 6.00, y1: 6.18, r0: 3.72, r1: 3.74, sides: 12, hex: ASTRO_PAL.slateDark, capTop: true, capBot: true });
  addObservatoryDome(b, {
    cx: sdX, cz: sdZ, baseY: 6.18, radius: 3.48,
    sides: 12, rings: 5, apexCapH: 0.14,
    shutterHalfW: 0.56, ribWidth: 0.16,
  });

  // 3) Adjacent Open-Air Circular Telescope Deck with Low Parapet (cx = 10.5, cz = -2.5)
  // Fits inside coll [7.0, 14.0, -6.5, 1.5, 3.6]
  const tdX = 10.5;
  const tdZ = -2.5;
  addPolyFrustum(b, { cx: tdX, cz: tdZ, y0: 0.05, y1: 1.32, r0: 3.55, r1: 3.48, sides: 10, hex: ASTRO_PAL.rockMid });
  addPolyFrustum(b, { cx: tdX, cz: tdZ, y0: 1.32, y1: 1.42, r0: 3.58, r1: 3.58, sides: 10, hex: ASTRO_PAL.cedarLight });
  // Low circular parapet wall ring segments around deck rim (with opening facing west toward pavilion)
  for (let i = 0; i < 10; i++) {
    // Leave segment facing -X (i = 4, 5) open for entry steps
    if (i === 4 || i === 5) continue;
    const a0 = (i / 10) * Math.PI * 2;
    const a1 = ((i + 1) / 10) * Math.PI * 2;
    const rOut = 3.52;
    const rIn = 3.22;
    const p0 = [tdX + Math.cos(a0) * rOut, 1.42, tdZ + Math.sin(a0) * rOut];
    const p1 = [tdX + Math.cos(a1) * rOut, 1.42, tdZ + Math.sin(a1) * rOut];
    const p2 = [tdX + Math.cos(a1) * rOut, 2.26, tdZ + Math.sin(a1) * rOut];
    const p3 = [tdX + Math.cos(a0) * rOut, 2.26, tdZ + Math.sin(a0) * rOut];
    const q0 = [tdX + Math.cos(a0) * rIn, 1.42, tdZ + Math.sin(a0) * rIn];
    const q1 = [tdX + Math.cos(a1) * rIn, 1.42, tdZ + Math.sin(a1) * rIn];
    const q2 = [tdX + Math.cos(a1) * rIn, 2.26, tdZ + Math.sin(a1) * rIn];
    const q3 = [tdX + Math.cos(a0) * rIn, 2.26, tdZ + Math.sin(a0) * rIn];
    // Outer parapet face (outward radial)
    b.pushQuad(BUCKET.MATTE, p1, p0, p3, p2, ASTRO_PAL.graniteDark);
    // Inner parapet face (inward radial toward deck center)
    b.pushQuad(BUCKET.MATTE, q0, q1, q2, q3, ASTRO_PAL.graniteMid);
    // Top coping face (outward +Y)
    b.pushQuad(BUCKET.MATTE, q3, q2, p2, p3, ASTRO_PAL.graniteLight);
    // Warm amber inner dark-sky LED ring strip (offset 0.03 m inward from q face)
    const rLed = rIn - 0.03;
    const l0 = [tdX + Math.cos(a0) * rLed, 1.56, tdZ + Math.sin(a0) * rLed];
    const l1 = [tdX + Math.cos(a1) * rLed, 1.56, tdZ + Math.sin(a1) * rLed];
    const l2 = [tdX + Math.cos(a1) * rLed, 1.72, tdZ + Math.sin(a1) * rLed];
    const l3 = [tdX + Math.cos(a0) * rLed, 1.72, tdZ + Math.sin(a0) * rLed];
    b.pushQuad(BUCKET.GLOW, l0, l1, l2, l3, ASTRO_PAL.glowAmber);
  }
  // Timber access stairs connecting pavilion side to circular deck (x: 6.4..7.3)
  for (let s = 0; s < 4; s++) {
    const sy0 = 0.05 + s * 0.34;
    const sy1 = sy0 + 0.34;
    addBox(b, 6.3 + s * 0.24, 7.3, sy0, sy1, tdZ - 0.85, tdZ + 0.85, ASTRO_PAL.cedarMid, BUCKET.MATTE);
  }
  // Open-air public equatorial telescope centered on the circular deck (reaches ~3.55 m)
  addDeckTelescope(b, { x: tdX, z: tdZ, y: 1.42, ry: 0.45, scale: 1.08 });

  // 4) Star-Map Engraved Granite Courtyard & Curved Wooden Stargazing Loungers (OPEN & WALKABLE)
  const smX = -1.2;
  const smZ = 6.2;
  // Circular dark-granite celestial star-map medallion (offset +0.025 m above courtyard paving)
  addPolyFrustum(b, { cx: smX, cz: smZ, y0: 0.05, y1: 0.085, r0: 4.15, r1: 4.15, sides: 12, hex: ASTRO_PAL.slateDark });
  addPolyFrustum(b, { cx: smX, cz: smZ, y0: 0.085, y1: 0.11, r0: 3.45, r1: 3.45, sides: 12, hex: ASTRO_PAL.graniteDark });
  // Compass meridian & equatorial cross-inlays on the star-map (non-overlapping segments at y = 0.135)
  b.pushQuad(BUCKET.MATTE, [smX - 0.14, 0.135, smZ + 3.3], [smX + 0.14, 0.135, smZ + 3.3], [smX + 0.14, 0.135, smZ - 3.3], [smX - 0.14, 0.135, smZ - 3.3], ASTRO_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [smX - 3.3, 0.135, smZ + 0.14], [smX - 0.16, 0.135, smZ + 0.14], [smX - 0.16, 0.135, smZ - 0.14], [smX - 3.3, 0.135, smZ - 0.14], ASTRO_PAL.graniteLight);
  b.pushQuad(BUCKET.MATTE, [smX + 0.16, 0.135, smZ + 0.14], [smX + 3.3, 0.135, smZ + 0.14], [smX + 3.3, 0.135, smZ - 0.14], [smX + 0.16, 0.135, smZ - 0.14], ASTRO_PAL.graniteLight);
  // Subtle warm glowing Polaris center medallion emblem
  addPolyFrustum(b, { cx: smX, cz: smZ, y0: 0.11, y1: 0.155, r0: 0.48, r1: 0.42, sides: 6, hex: ASTRO_PAL.glowAmber, bucket: BUCKET.GLOW });

  // 4 Curved Wooden Stargazing Loungers arranged around the star-map courtyard
  addStargazingLounger(b, { x: -6.8, z: 5.4, y: 0.05, ry: 0.55 });
  addStargazingLounger(b, { x: -5.4, z: 9.2, y: 0.05, ry: 0.18 });
  addStargazingLounger(b, { x: 4.4, z: 5.4, y: 0.05, ry: -0.55 });
  addStargazingLounger(b, { x: 3.2, z: 9.2, y: 0.05, ry: -0.22 });

  // 6 Low Amber Dark-Sky Hooded Path Lanterns framing the courtyard walkways
  for (const [bx, bz] of [
    [-9.8, 2.4], [5.8, 2.4], [-9.4, 10.6], [-1.2, 11.1], [7.2, 10.6], [10.5, 2.6],
  ]) {
    addDarkSkyBollard(b, { x: bx, z: bz, y: 0.05, height: 0.84 });
  }

  // 5) Grounded Korean Red Pines & White-Barked Birch / Zelkova Eco-Clusters
  // West starlight grove corner planter (matches coll [-14.5, -10.5, 4.5, 8.5, 3.4])
  addBox(b, -14.4, -10.6, 0.03, 0.46, 4.6, 8.4, ASTRO_PAL.rockMid, BUCKET.MATTE);
  addGroundedPine(b, { x: -12.6, z: 6.4, y: 0.44, scale: 0.78, leanX: 0.22, leanZ: 0.14, planter: false, seed: 9611 });
  // Grounded mountain birch & zelkova clusters framing the eco-park perimeter
  addGroundedDeciduous(b, { x: -13.6, z: -8.0, y: 0.03, scale: 0.90, birch: true, seed: 9623 });
  addGroundedDeciduous(b, { x: -13.2, z: -2.2, y: 0.03, scale: 0.78, birch: false, seed: 9637 });
  addGroundedDeciduous(b, { x: 13.6, z: 8.2, y: 0.03, scale: 0.88, birch: true, seed: 9649 });
  addGroundedPine(b, { x: 13.8, z: -8.6, y: 0.03, scale: 0.82, leanX: -0.26, leanZ: 0.15, planter: false, seed: 9661 });

  return b;
}

// ============================================================================
// Archetype Definitions & Manifest Metadata (origin = [lon, lat]!)
// ============================================================================

const ARCHETYPES = {
  summit: {
    id: 'shared-kr-astro-summit-dome',
    prefix: 'kr_astro_summit',
    name: 'Korean Summit Astronomical Observatory Dome Archetype (한국 산정 대형 천문대 백색 돔 아키타입)',
    origin: [128.9767, 36.1647],
    exR: 21,
    tcR: 23,
    near: 1800,
    pre: 360,
    ev: 700,
    emissiveNight: 1.30,
    treePrefix: '산정천문대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean mountaintop astronomical observatories with an extra-deep cliff-safe rock retaining skirt, cylindrical white observation drum, faceted hemispherical telescope dome with recessed dark-steel shutter slit and warm interior instrument glow, connected two-story control and exhibition wing with weather mast and telemetry dish, and cantilevered timber stargazing deck with dark-sky amber bollards (est, approxFacade, approxDims).',
    build: buildSummitDome,
    makeBaseColl: (h) => [
      [-11.5, 1.5, -8.5, 4.5, +h.toFixed(2)],
      [1.5, 14.5, -6.5, 4.5, 8.20],
      [-14.5, -11.5, -4.0, 2.0, 4.50],
    ],
  },
  planetarium: {
    id: 'shared-kr-astro-planetarium',
    prefix: 'kr_astro_planetarium',
    name: 'Korean Citizen Observatory and Planetarium Archetype (한국 시민천문대 천체투영관 아키타입)',
    origin: [127.35589, 36.38157],
    exR: 22,
    tcR: 24,
    near: 1600,
    pre: 320,
    ev: 640,
    emissiveNight: 1.30,
    treePrefix: '시민천문대',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean citizen astronomical observatories featuring a tilted silver-white geodesic planetarium dome encircled by a warm starlight LED ring, glass-and-limestone exhibition atrium topped by a rooftop sliding-roof observation bay and white telescope turret, broad timber-and-granite stargazing terrace with a bronze armillary sphere sculpture, benches, and grounded pines (est, approxFacade, approxDims).',
    build: buildPlanetarium,
    makeBaseColl: (h) => [
      [-15.5, -0.5, -10.5, 4.5, 10.80],
      [-0.5, 15.5, -8.5, 4.5, +h.toFixed(2)],
      [-13.8, -10.2, 6.2, 9.8, 4.20],
    ],
  },
  starlight: {
    id: 'shared-kr-astro-starlight-park',
    prefix: 'kr_astro_starlight',
    name: 'Korean Dark-Sky Starlight Eco-Park Observatory Archetype (한국 별빛 생태공원 소형 관측돔 아키타입)',
    origin: [126.549, 33.4418],
    exR: 19,
    tcR: 21,
    near: 1500,
    pre: 300,
    ev: 600,
    emissiveNight: 1.25,
    treePrefix: '별빛공원',
    notes: 'Original CC-BY-SA-4.0 reusable procedural GLB representing Korean dark-sky starlight parks and eco-observatories combining a stone-faced slope terrace skirt, cedar-and-stone eco-observatory pavilion crowned by a compact white hemispherical telescope dome, adjacent open-air circular telescope deck with low parapet, star-map engraved granite courtyard with curved wooden stargazing loungers, dark-sky amber path bollards, and grounded red pines and birches (est, approxFacade, approxDims).',
    build: buildStarlightPark,
    makeBaseColl: (h) => [
      [-10.5, 6.5, -9.5, 0.5, +h.toFixed(2)],
      [7.0, 14.0, -6.5, 1.5, 3.60],
      [-14.5, -10.5, 4.5, 8.5, 3.40],
    ],
  },
};

// ============================================================================
// 18 Verified Korean Astronomical Observatories & Dark-Sky Parks
// (6 summit, 6 planetarium, 6 starlight; outside Seoul 25-gu; >= 250 m clearance)
// ============================================================================

const ASTRO_SITES = [
  {
    id: 'astro-yeongcheon-bohyunsan',
    variant: 'summit',
    name: '영천 보현산천문대',
    enName: 'Yeongcheon Bohyunsan Observatory',
    gu: '경북 영천시',
    enGu: 'Yeongcheon, Gyeongbuk',
    lat: 36.1647,
    lon: 128.9767,
    ry: 0.35,
    scale: 1.06,
  },
  {
    id: 'astro-danyang-sobaeksan',
    variant: 'summit',
    name: '단양 소백산천문대',
    enName: 'Danyang Sobaeksan Observatory',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 36.9344,
    lon: 128.46043,
    ry: 0.5,
    scale: 1.05,
  },
  {
    id: 'astro-yeongwol-byeolmaro',
    variant: 'summit',
    name: '영월 별마로천문대',
    enName: 'Yeongwol Byeolmaro Observatory',
    gu: '강원 영월군',
    enGu: 'Yeongwol, Gangwon',
    lat: 37.20035,
    lon: 128.49067,
    ry: 0.8,
    scale: 1.04,
  },
  {
    id: 'astro-gimhae',
    variant: 'planetarium',
    name: '김해천문대',
    enName: 'Gimhae Astronomical Observatory',
    gu: '경남 김해시',
    enGu: 'Gimhae, Gyeongnam',
    lat: 35.2498,
    lon: 128.8935,
    ry: 1.15,
    scale: 1.02,
  },
  {
    id: 'astro-daejeon-citizen',
    variant: 'planetarium',
    name: '대전시민천문대',
    enName: 'Daejeon Citizen Observatory',
    gu: '대전 유성구',
    enGu: 'Yuseong-gu, Daejeon',
    lat: 36.38157,
    lon: 127.35589,
    ry: 0.4,
    scale: 1.04,
  },
  {
    id: 'astro-yanggu-center',
    variant: 'starlight',
    name: '양구 국토정중앙천문대',
    enName: 'Yanggu Center of Korea Observatory',
    gu: '강원 양구군',
    enGu: 'Yanggu, Gangwon',
    lat: 38.05127,
    lon: 128.02781,
    ry: 0.2,
    scale: 1.02,
  },
  {
    id: 'astro-muju-bandibyeol',
    variant: 'planetarium',
    name: '무주 반디별천문과학관',
    enName: 'Muju Bandibyeol Observatory',
    gu: '전북 무주군',
    enGu: 'Muju, Jeonbuk',
    lat: 36.0005,
    lon: 127.781,
    ry: 0.65,
    scale: 1.02,
  },
  {
    id: 'astro-jeungpyeong-jwagusan',
    variant: 'starlight',
    name: '증평 좌구산천문대',
    enName: 'Jeungpyeong Jwagusan Observatory',
    gu: '충북 증평군',
    enGu: 'Jeungpyeong, Chungbuk',
    lat: 36.70617,
    lon: 127.66335,
    ry: 0.9,
    scale: 1.02,
  },
  {
    id: 'astro-yeongyang-firefly',
    variant: 'starlight',
    name: '영양 반딧불이천문대',
    enName: 'Yeongyang Firefly Observatory',
    gu: '경북 영양군',
    enGu: 'Yeongyang, Gyeongbuk',
    lat: 36.7745,
    lon: 129.2227,
    ry: 0.55,
    scale: 1.02,
  },
  {
    id: 'astro-yangju-songam',
    variant: 'summit',
    name: '양주 송암천문대',
    enName: 'Yangju Songam Observatory',
    gu: '경기 양주시',
    enGu: 'Yangju, Gyeonggi',
    lat: 37.73527,
    lon: 126.95432,
    ry: 1.05,
    scale: 1.02,
  },
  {
    id: 'astro-yangpyeong-jungmisan',
    variant: 'starlight',
    name: '양평 중미산천문대',
    enName: 'Yangpyeong Jungmisan Observatory',
    gu: '경기 양평군',
    enGu: 'Yangpyeong, Gyeonggi',
    lat: 37.58249,
    lon: 127.45839,
    ry: 0.75,
    scale: 1.0,
  },
  {
    id: 'astro-hwacheon-chokyungchul',
    variant: 'summit',
    name: '화천 조경철천문대',
    enName: 'Hwacheon Cho Kyung-chul Observatory',
    gu: '강원 화천군',
    enGu: 'Hwacheon, Gangwon',
    lat: 38.1173,
    lon: 127.43369,
    ry: 0.45,
    scale: 1.05,
  },
  {
    id: 'astro-miryang-arirang',
    variant: 'planetarium',
    name: '밀양 아리랑우주천문대',
    enName: 'Miryang Arirang Space Observatory',
    gu: '경남 밀양시',
    enGu: 'Miryang, Gyeongnam',
    lat: 35.5119,
    lon: 128.75892,
    ry: 1.25,
    scale: 1.04,
  },
  {
    id: 'astro-chungju-goguryeo',
    variant: 'planetarium',
    name: '충주 고구려천문과학관',
    enName: 'Chungju Goguryeo Astronomical Science Museum',
    gu: '충북 충주시',
    enGu: 'Chungju, Chungbuk',
    lat: 37.04557,
    lon: 127.8555,
    ry: 0.85,
    scale: 1.02,
  },
  {
    id: 'astro-cheongyang-chilgapsan',
    variant: 'planetarium',
    name: '청양 칠갑산천문대',
    enName: 'Cheongyang Chilgapsan Observatory',
    gu: '충남 청양군',
    enGu: 'Cheongyang, Chungnam',
    lat: 36.41723,
    lon: 126.86531,
    ry: 1.0,
    scale: 1.02,
  },
  {
    id: 'astro-uiryeong-hanusan',
    variant: 'summit',
    name: '의령 한우산 별빛전망대',
    enName: 'Uiryeong Hanusan Starlight Observatory',
    gu: '경남 의령군',
    enGu: 'Uiryeong, Gyeongnam',
    lat: 35.38158,
    lon: 128.20461,
    ry: 0.6,
    scale: 1.0,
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
  const ownIds = new Set(ASTRO_SITES.map(s => s.id));
  const ownNames = new Set(ASTRO_SITES.map(s => s.name));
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
  for (const s of ASTRO_SITES) {
    if (s.gu.startsWith('서울')) {
      throw new Error(`${s.id}: gu "${s.gu}" must be outside Seoul`);
    }
    if (templeName(s.name) !== null) {
      throw new Error(`${s.id}: name "${s.name}" triggered templeName() = "${templeName(s.name)}"`);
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
      category: 'observatory-astronomy',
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
      treeClear: [s.lat, s.lon, arch.tcR, `${arch.treePrefix} ${s.name}`],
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

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/observatories-astronomy.json');
  const catalogDoc = {
    catalog: 'reusable-kr-observatories-astronomy',
    batch: 'reusable-kr-observatories-astronomy',
    testFile: 'tests/reusable-kr-observatories-astronomy.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(catalogDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-observatories-astronomy] Generated 3 reusable archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-observatories-astronomy] Wrote declarative catalog with ${landmarks.length} regional sites to scripts/regional-landmarks/reusable/observatories-astronomy.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
