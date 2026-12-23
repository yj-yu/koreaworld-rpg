// Generator for 3 reusable Korean National Park entrance and trailhead plaza GLB archetypes
// plus a declarative placement catalog covering all 23 official South Korean National Parks.
// Produces:
//   - public/models/heroes/shared-kr-npark-iljumun.glb
//   - public/models/heroes/shared-kr-npark-visitor.glb
//   - public/models/heroes/shared-kr-npark-trailhead.glb
//   - contributions/assets/shared-kr-npark-{iljumun,visitor,trailhead}.json
//   - scripts/regional-landmarks/reusable/nparks.json
import fs from 'node:fs';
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
  addStrut,
  addPolyFrustum,
  addBlob,
  addPaljakRoof,
  addMatbaeRoof,
  addOctagonalRoof,
  addDancheongBand,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addCherryTree,
  addStoneWall,
  getManifestOrigin,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_nparks';

// ============================================================================
// Lean, High-Craft National Park Plaza Sub-Components (target 50-80 KB per GLB)
// ============================================================================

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
 * Natural granite Korean National Park monument boulder (pyojiseok) on a stone curb bed.
 */
function addMonumentBoulder(b, {
  x = 0, z = 0, y = 0, ry = 0, scale = 1, seed = 101,
} = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);

  // Low granite planter curb + stepping base.
  addLocalBox(b, xf, -1.72 * s, 1.72 * s, y, y + 0.24 * s, -1.06 * s, 1.06 * s, '#9c968b', BUCKET.MATTE);
  addLocalBox(b, xf, -1.16 * s, 1.16 * s, y + 0.24 * s, y + 0.44 * s, -0.66 * s, 0.66 * s, '#b4aea2', BUCKET.MATTE);

  // Sculpted natural granite monolith (3 overlapping faceted granite rock lobes).
  const cMain = xf(0, y + 1.30 * s, 0);
  addBlob(b, {
    x: cMain[0], y: cMain[1], z: cMain[2],
    rx: 1.04 * s, ry: 1.08 * s, rz: 0.56 * s,
    shadeHex: '#7c776f', midHex: '#9c968c', sunHex: '#bbb5aa',
    jit: 0.16, sub: 1, flattenBottom: 0.45, skyBias: 0.25, seed,
  });
  const cLeft = xf(-0.68 * s, y + 0.86 * s, -0.05 * s);
  addBlob(b, {
    x: cLeft[0], y: cLeft[1], z: cLeft[2],
    rx: 0.58 * s, ry: 0.60 * s, rz: 0.45 * s,
    shadeHex: '#736e66', midHex: '#928c82', sunHex: '#afa99e',
    jit: 0.18, sub: 0, flattenBottom: 0.45, skyBias: 0.22, seed: seed + 13,
  });
  const cRight = xf(0.70 * s, y + 0.78 * s, 0.04 * s);
  addBlob(b, {
    x: cRight[0], y: cRight[1], z: cRight[2],
    rx: 0.54 * s, ry: 0.50 * s, rz: 0.43 * s,
    shadeHex: '#767169', midHex: '#969086', sunHex: '#b2aca0',
    jit: 0.18, sub: 0, flattenBottom: 0.45, skyBias: 0.22, seed: seed + 29,
  });

  // Polished dark-granite engraved inscription face on +Z side + subtle carved gold/cream bands.
  addLocalBox(b, xf, -0.60 * s, 0.60 * s, y + 0.78 * s, y + 1.86 * s, 0.36 * s, 0.56 * s, '#36393f', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.46 * s, y + 1.54 * s, 0.57 * s),
    xf(0.46 * s, y + 1.54 * s, 0.57 * s),
    xf(0.46 * s, y + 1.66 * s, 0.57 * s),
    xf(-0.46 * s, y + 1.66 * s, 0.57 * s),
    '#dfd7c2'
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.34 * s, y + 1.24 * s, 0.57 * s),
    xf(0.34 * s, y + 1.24 * s, 0.57 * s),
    xf(0.34 * s, y + 1.34 * s, 0.57 * s),
    xf(-0.34 * s, y + 1.34 * s, 0.57 * s),
    '#c9b27a'
  );

  // Subtle warm recessed ground uplight bar lighting the monument face at dusk.
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.50 * s, y + 0.46 * s, 0.62 * s),
    xf(0.50 * s, y + 0.46 * s, 0.62 * s),
    xf(0.50 * s, y + 0.56 * s, 0.58 * s),
    xf(-0.50 * s, y + 0.56 * s, 0.58 * s),
    PALETTE.glowWarm
  );
}

/**
 * Lean Korean National Park timber trail map kiosk with pitched dark-slate/giwa canopy and warm roof light.
 */
function addTrailMapKiosk(b, {
  x = 0, z = 0, y = 0, ry = 0, scale = 1,
} = {}) {
  const s = scale;
  const xf = makeLocalXf(x, z, ry);

  addLocalBox(b, xf, -1.42 * s, 1.42 * s, y, y + 0.18 * s, -0.54 * s, 0.54 * s, '#a49e93', BUCKET.MATTE);
  for (const sx of [-1, 1]) {
    const px = sx * 1.10 * s;
    addLocalBox(b, xf, px - 0.10 * s, px + 0.10 * s, y + 0.18 * s, y + 2.52 * s, -0.10 * s, 0.10 * s, '#6d4429', BUCKET.MATTE, { top: false });
  }
  // Display cabinet + warm glowing trail map panel + dark forest-green title header.
  addLocalBox(b, xf, -1.02 * s, 1.02 * s, y + 0.90 * s, y + 2.16 * s, -0.11 * s, 0.11 * s, '#4b3424', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.90 * s, y + 1.00 * s, 0.125 * s),
    xf(0.90 * s, y + 1.00 * s, 0.125 * s),
    xf(0.90 * s, y + 1.92 * s, 0.125 * s),
    xf(-0.90 * s, y + 1.92 * s, 0.125 * s),
    '#f6e3b0'
  );
  b.pushQuad(
    BUCKET.MATTE,
    xf(-0.92 * s, y + 1.92 * s, 0.125 * s),
    xf(0.92 * s, y + 1.92 * s, 0.125 * s),
    xf(0.92 * s, y + 2.08 * s, 0.125 * s),
    xf(-0.92 * s, y + 2.08 * s, 0.125 * s),
    '#2c5a40'
  );

  // Warm under-canopy roof light strip.
  b.pushQuad(
    BUCKET.GLOW,
    xf(-0.82 * s, y + 2.44 * s, 0.26 * s),
    xf(0.82 * s, y + 2.44 * s, 0.26 * s),
    xf(0.82 * s, y + 2.52 * s, 0.26 * s),
    xf(-0.82 * s, y + 2.52 * s, 0.26 * s),
    PALETTE.glowWarm
  );

  // Clean pitched dark-slate/giwa gable roof canopy (compact 2-slope cap).
  const rw = 1.56 * s;
  const rd = 0.84 * s;
  const ey = y + 2.46 * s;
  const ryTop = y + 3.04 * s;
  b.pushQuad(BUCKET.MATTE, xf(-rw, ey, rd), xf(rw, ey, rd), xf(rw, ryTop, 0), xf(-rw, ryTop, 0), '#313740');
  b.pushQuad(BUCKET.MATTE, xf(rw, ey, -rd), xf(-rw, ey, -rd), xf(-rw, ryTop, 0), xf(rw, ryTop, 0), '#3b424c');
  b.pushTri(BUCKET.MATTE, xf(rw, ey, rd), xf(rw, ey, -rd), xf(rw, ryTop, 0), '#dfd8ca');
  b.pushTri(BUCKET.MATTE, xf(-rw, ey, -rd), xf(-rw, ey, rd), xf(-rw, ryTop, 0), '#dfd8ca');
  addLocalBox(b, xf, -rw - 0.04, rw + 0.04, ryTop - 0.04, ryTop + 0.08, -0.07, 0.07, '#242930', BUCKET.MATTE);
}

/**
 * Lean Korean stone temple lantern (seokdeung, ~36 tris) with carved granite pedestal, glowing firebox, and upturned cap.
 */
function addLeanSeokdeung(b, { x = 0, z = 0, y = 0, scale = 1 } = {}) {
  const s = scale;
  addBox(b, x - 0.42 * s, x + 0.42 * s, y, y + 0.24 * s, z - 0.42 * s, z + 0.42 * s, '#9c968b', BUCKET.MATTE);
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.24 * s, y1: y + 1.48 * s, r0: 0.24 * s, r1: 0.16 * s, sides: 6, hex: '#b4aea2', capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.48 * s, y1: y + 1.72 * s, r0: 0.18 * s, r1: 0.36 * s, sides: 6, hex: '#bbb5aa' });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.72 * s, y1: y + 2.22 * s, r0: 0.24 * s, r1: 0.24 * s, sides: 6, hex: PALETTE.glowWarm, bucket: BUCKET.GLOW, capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.22 * s, y1: y + 2.54 * s, r0: 0.52 * s, r1: 0.14 * s, sides: 6, hex: '#aba599' });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.54 * s, y1: y + 2.76 * s, r0: 0.12 * s, r1: 0.01, sides: 4, hex: '#c0bab0', capTop: false });
}

/**
 * Lean Korean National Park bronze/granite trail lamp (~22 tris).
 */
function addLeanParkLamp(b, { x = 0, z = 0, y = 0, scale = 1 } = {}) {
  const s = scale;
  addBox(b, x - 0.18 * s, x + 0.18 * s, y, y + 0.26 * s, z - 0.18 * s, z + 0.18 * s, '#8e887d', BUCKET.MATTE);
  addPillar(b, x - 0.065 * s, x + 0.065 * s, y + 0.26 * s, y + 1.98 * s, z - 0.065 * s, z + 0.065 * s, '#363431', BUCKET.MATTE);
  addPillar(b, x - 0.14 * s, x + 0.14 * s, y + 1.98 * s, y + 2.38 * s, z - 0.14 * s, z + 0.14 * s, PALETTE.glowWarm, BUCKET.GLOW);
  addTaperedBox(b, x - 0.26 * s, x + 0.26 * s, z - 0.26 * s, z + 0.26 * s, x - 0.04 * s, x + 0.04 * s, z - 0.04 * s, z + 0.04 * s, y + 2.38 * s, y + 2.60 * s, '#2e2c29', true, BUCKET.MATTE);
}

/**
 * Lean cedar park bench (~28 tris, rich timber-and-bronze look without excess struts).
 */
function addLeanBench(b, { x = 0, z = 0, y = 0, ry = 0, length = 1.9 } = {}) {
  const hl = length * 0.5;
  const xf = makeLocalXf(x, z, ry);
  for (const sx of [-1, 1]) {
    const lx = sx * hl * 0.76;
    addLocalBox(b, xf, lx - 0.05, lx + 0.05, y, y + 0.44, -0.24, 0.24, '#33312e', BUCKET.MATTE, { top: false });
    addLocalBox(b, xf, lx - 0.04, lx + 0.04, y + 0.44, y + 0.84, -0.32, -0.24, '#33312e', BUCKET.MATTE);
  }
  addLocalBox(b, xf, -hl, hl, y + 0.44, y + 0.51, -0.22, 0.22, PALETTE.cedarLight, BUCKET.MATTE);
  addLocalBox(b, xf, -hl, hl, y + 0.62, y + 0.84, -0.31, -0.23, PALETTE.cedarDark, BUCKET.MATTE);
}

/**
 * Korean National Park wooden trail directional signpost (ijeongpyo).
 */
function addTrailSignpost(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const xf = makeLocalXf(x, z, ry);
  addLocalBox(b, xf, -0.17, 0.17, y, y + 0.24, -0.17, 0.17, '#969085', BUCKET.MATTE);
  addLocalBox(b, xf, -0.085, 0.085, y + 0.24, y + 2.68, -0.085, 0.085, '#5c3c26', BUCKET.MATTE);
  addLocalBox(b, xf, 0.085, 0.88, y + 2.22, y + 2.44, -0.035, 0.035, '#b07b48', BUCKET.MATTE);
  addLocalBox(b, xf, -0.84, -0.085, y + 1.92, y + 2.14, -0.035, 0.035, '#9a683a', BUCKET.MATTE);
  addLocalBox(b, xf, -0.035, 0.035, y + 1.64, y + 1.86, 0.085, 0.82, '#b8834d', BUCKET.MATTE);
}

/**
 * Autumn-tinted Korean mountain maple tree (danpungnamu) with slender dark trunk and crimson/amber canopy.
 */
function addAutumnMapleTree(b, {
  x = 0, z = 0, y = 0, scale = 1, seed = 1, tone = 'crimson',
} = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const bark = '#4a3a32';
  const shadeHex = tone === 'amber' ? '#8f3f16' : '#7a1f18';
  const midHex = tone === 'amber' ? '#cc6220' : '#bc3422';
  const sunHex = tone === 'amber' ? '#eb9434' : '#e05a2c';

  const lx = (rng() - 0.5) * 0.42 * s;
  const lz = (rng() - 0.5) * 0.42 * s;
  const fork = [x + lx, y + 2.1 * s, z + lz];

  addPolyFrustum(b, {
    cx: x, cz: z, y0: y - 0.10 * s, y1: y + 2.15 * s,
    r0: 0.20 * s, r1: 0.12 * s, sides: 5, hex: bark, capTop: false,
  });

  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = (1.28 + rng() * 0.32) * s;
    const tip = [
      fork[0] + Math.cos(a) * dist,
      y + (3.25 + rng() * 0.45) * s,
      fork[2] + Math.sin(a) * dist,
    ];
    addStrut(b, fork, tip, 0.06 * s, bark, BUCKET.MATTE);
    const rr = (1.40 + rng() * 0.26) * s;
    addBlob(b, {
      x: tip[0], y: tip[1] + 0.25 * s, z: tip[2],
      rx: rr, ry: rr * 0.62, rz: rr * 0.90,
      shadeHex, midHex, sunHex,
      jit: 0.18, sub: 0, flattenBottom: 0.68, seed: seed + 19 + i * 29,
    });
  }
  addBlob(b, {
    x: fork[0], y: y + 4.25 * s, z: fork[2],
    rx: 1.60 * s, ry: 0.96 * s, rz: 1.50 * s,
    shadeHex, midHex, sunHex,
    jit: 0.16, sub: 0, flattenBottom: 0.72, seed: seed + 131,
  });
}

/**
 * Lean traditional hexagonal Korean rest pavilion (yukgak jeongja) with granite podium,
 * entry steps, pine maru floor, 6 crimson columns, wooden railings, dancheong frieze,
 * hanging glowing lantern, and curved hexagonal giwa roof (~18 KB instead of 51 KB).
 */
function addLeanHexJeongja(b, {
  x = 0, z = 0, y = 0, radius = 3.1, ry = Math.PI / 6,
  podiumH = 0.72, colH = 2.80, roofH = 2.65,
} = {}) {
  const nSides = 6;
  const off = ry + Math.PI / nSides;
  const pt = (i, r, py) => {
    const a = off + (i / nSides) * Math.PI * 2;
    return [x + Math.cos(a) * r, py, z + Math.sin(a) * r];
  };

  const yDeck = y + podiumH;
  // Granite podium + overhanging cap + pine maru floor.
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: yDeck - 0.12, r0: radius * 1.05, r1: radius * 1.00, sides: nSides, hex: '#9e988d', altHex: '#928c81', angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yDeck - 0.12, y1: yDeck, r0: radius * 1.05, r1: radius * 1.05, sides: nSides, hex: '#bdb7ab', angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yDeck, y1: yDeck + 0.08, r0: radius * 0.92, r1: radius * 0.92, sides: nSides, hex: PALETTE.pineMaru, angleOff: off });

  // Entry stone steps on west-southwest side facing the plaza walkway (bay 2).
  const openIdx = 2;
  const aMid = off + ((openIdx + 0.5) / nSides) * Math.PI * 2;
  const sc = Math.cos(aMid), ss = Math.sin(aMid);
  const tx = -ss, tz = sc;
  const stepW = radius * 0.36;
  const apothem = radius * Math.cos(Math.PI / nSides);
  for (let s = 0; s < 3; s++) {
    const f = s / 3;
    const r0 = apothem * 0.96 + f * 0.74;
    const r1 = apothem * 0.96 + (f + 1 / 3) * 0.74;
    const sy = y + podiumH * (1 - f);
    const p00 = [x + sc * r0 - tx * stepW, sy, z + ss * r0 - tz * stepW];
    const p10 = [x + sc * r0 + tx * stepW, sy, z + ss * r0 + tz * stepW];
    const p11 = [x + sc * r1 + tx * stepW, sy, z + ss * r1 + tz * stepW];
    const p01 = [x + sc * r1 - tx * stepW, sy, z + ss * r1 - tz * stepW];
    b.pushQuad(BUCKET.MATTE, p11, p01, p00, p10, '#c0bab0');
    b.pushQuad(BUCKET.MATTE, [p11[0], y, p11[2]], [p01[0], y, p01[2]], p01, p11, '#9a9489');
  }

  // 6 crimson columns + lean wooden handrail panels on the 5 closed bays.
  const colR = radius * 0.84;
  const yColTop = yDeck + colH;
  for (let i = 0; i < nSides; i++) {
    const cp = pt(i, colR, yDeck);
    addPolyFrustum(b, { cx: cp[0], cz: cp[2], y0: yDeck + 0.06, y1: yColTop, r0: 0.14, r1: 0.12, sides: 5, hex: PALETTE.crimson, capTop: false });
    if (i !== openIdx) {
      const j = (i + 1) % nSides;
      const pA = pt(i, colR, yDeck);
      const pB = pt(j, colR, yDeck);
      // Clean thin wood rail panel + top handrail bar (only 2 quads per bay!).
      b.pushQuad(BUCKET.MATTE, [pA[0], yDeck + 0.22, pA[2]], [pB[0], yDeck + 0.22, pB[2]], [pB[0], yDeck + 0.68, pB[2]], [pA[0], yDeck + 0.68, pA[2]], '#7a4d30');
      addStrut(b, [pA[0], yDeck + 0.74, pA[2]], [pB[0], yDeck + 0.74, pB[2]], 0.05, '#5f3a23', BUCKET.MATTE);
    }
  }

  // 3-band dancheong eaves frieze.
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop - 0.16, y1: yColTop + 0.04, r0: colR * 1.04, r1: colR * 1.04, sides: nSides, hex: PALETTE.crimson, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop + 0.04, y1: yColTop + 0.22, r0: colR * 1.10, r1: colR * 1.10, sides: nSides, hex: PALETTE.celadon, capTop: false, angleOff: off });
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop + 0.22, y1: yColTop + 0.34, r0: colR * 1.14, r1: colR * 1.14, sides: nSides, hex: PALETTE.ochre, capTop: false, angleOff: off });

  // Hanging warm traditional lantern under ceiling.
  addPolyFrustum(b, { cx: x, cz: z, y0: yColTop - 0.84, y1: yColTop - 0.40, r0: 0.25, r1: 0.21, sides: 6, hex: '#fce3a0', bucket: BUCKET.GLOW });

  // Sweeping curved hexagonal giwa roof with warm eave glow + bronze finial.
  const eaveY = yColTop + 0.28;
  addOctagonalRoof(b, {
    cx: x, cz: z,
    eaveR: radius * 1.32,
    eaveY,
    apexY: eaveY + roofH,
    sides: nSides,
    rings: 2,
    angleOff: off,
    addGlow: true,
  });
}

// ============================================================================
// Archetype 1: Temple-Approach Iljumun and Trailhead Plaza (~24 m x 18 m, ~10.8 m)
// ============================================================================
function buildIljumunPlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.82, 0.64, 0.30],
    seed: 9101,
  });

  // 1) Deep mountain-slope granite retaining skirt down to -6.0 m (24 m x 18 m outer footprint).
  addTerrainPlinthSkirt(b, {
    x0: -11.6, x1: 11.6, z0: -8.6, z1: 8.6,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: '#b4aa97',
    sideHex: '#7d776e',
    copingHex: '#afa89b',
    batter: 0.40,
    courses: 3,
    topSurface: true,
  });

  // Natural mossy shoulder planting beds flanking the central granite plaza.
  addBox(b, -11.3, -4.6, 0.0, 0.14, -8.3, 8.3, '#58713c', BUCKET.MATTE);
  addBox(b, 4.6, 11.3, 0.0, 0.14, -8.3, 8.3, '#58713c', BUCKET.MATTE);

  // 2) Broad granite ceremonial approach walkway + stepped stone approach stairs.
  b.pushQuad(BUCKET.MATTE, [-2.7, 0.03, 8.5], [2.7, 0.03, 8.5], [2.7, 0.03, -8.5], [-2.7, 0.03, -8.5], '#b5afa4');
  for (const sx of [-2.82, 2.82]) {
    addBox(b, sx - 0.12, sx + 0.12, 0.0, 0.11, -8.5, 8.5, '#938d82', BUCKET.MATTE);
  }
  // Broad stepped stone dais beneath the Iljumun gate.
  addBox(b, -4.5, 4.5, 0.0, 0.16, -3.9, 3.5, '#b7b1a5', BUCKET.MATTE);
  addBox(b, -4.4, 4.4, 0.16, 0.32, -3.3, 2.9, '#aaa498', BUCKET.MATTE);
  addBox(b, -4.3, 4.3, 0.32, 0.46, -2.7, 2.3, '#beb8ac', BUCKET.MATTE);
  const daisY = 0.46;

  // 3) Grand Traditional Korean Iljumun One-Pillar-Row Temple Gate (center z = -0.2).
  const gateZ = -0.2;
  const colSpanX = 3.15;
  const colTop = 6.35;
  for (const sx of [-1, 1]) {
    const px = sx * colSpanX;
    // Carved granite pedestal (jidaeseok + chuseok).
    addBox(b, px - 0.60, px + 0.60, daisY, daisY + 0.34, gateZ - 0.60, gateZ + 0.60, '#a8a296', BUCKET.MATTE);
    addPolyFrustum(b, {
      cx: px, cz: gateZ, y0: daisY + 0.34, y1: daisY + 0.72,
      r0: 0.48, r1: 0.36, sides: 6, hex: '#bdb7ab', altHex: '#b1aba0',
    });
    // Tall crimson entasis-tapered main column (6-sided smooth timber silhouette).
    addPolyFrustum(b, {
      cx: px, cz: gateZ, y0: daisY + 0.72, y1: colTop,
      r0: 0.31, r1: 0.26, sides: 6, hex: PALETTE.crimson, capTop: false,
    });
    // Twin flanking auxiliary brace posts (hwalju) on stone bases front and back.
    for (const sz of [-1, 1]) {
      const hz = gateZ + sz * 1.02;
      addBox(b, px - 0.24, px + 0.24, daisY, daisY + 0.34, hz - 0.24, hz + 0.24, '#a49e93', BUCKET.MATTE);
      addPillar(b, px - 0.12, px + 0.12, daisY + 0.34, colTop - 0.35, hz - 0.12, hz + 0.12, '#7f281f', BUCKET.MATTE);
    }
    // Cross tie-beam linking front/rear hwalju to main pillar.
    addBox(b, px - 0.11, px + 0.11, colTop - 0.84, colTop - 0.56, gateZ - 1.02, gateZ + 1.02, PALETTE.crimson, BUCKET.MATTE);
  }
  // Ornate multi-tier dancheong bracket frieze + backlit front calligraphy signboard (hyeonpan).
  addDancheongBand(b, {
    cx: 0, cz: gateZ,
    halfX: 4.15, halfZ: 0.90,
    y0: colTop - 0.30, height: 1.08,
    dapoCountX: 5, dapoCountZ: 2,
    plaque: { side: 'S', width: 2.35, height: 0.90, y0: colTop - 0.80, lit: true },
  });
  // Matching rear calligraphy signboard facing departing hikers.
  addBox(b, -1.05, 1.05, colTop - 0.76, colTop + 0.04, gateZ - 1.26, gateZ - 1.14, '#23201d', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    [0.95, colTop - 0.68, gateZ - 1.27],
    [-0.95, colTop - 0.68, gateZ - 1.27],
    [-0.95, colTop - 0.04, gateZ - 1.27],
    [0.95, colTop - 0.04, gateZ - 1.27],
    '#f7e0a0'
  );

  // Sweeping curved hip-and-gable paljak giwa tile roof rising to 10.80 m.
  addPaljakRoof(b, {
    cx: 0, cz: gateZ,
    eaveX: 6.45, eaveZ: 3.05, ridgeX: 4.15,
    eaveH: colTop + 0.74, ridgeH: 10.22, topH: 10.80,
    eaveLift: 0.64, ridgeLift: 0.26,
    xSegs: 4, zSegs: 2,
    addGlow: true, glowHex: '#f6d486',
  });

  // Low flanking traditional temple courtyard wing walls framing the gate edges.
  addStoneWall(b, { x0: -11.2, z0: -1.4, x1: -5.3, z1: -1.4, y: 0.14, height: 1.50, thick: 0.42, style: 'hanok' });
  addStoneWall(b, { x0: 5.3, z0: -1.4, x1: 11.2, z1: -1.4, y: 0.14, height: 1.50, thick: 0.42, style: 'hanok' });

  // 4) Large natural granite National Park monument boulder on left forecourt.
  addMonumentBoulder(b, { x: -7.2, z: 4.7, y: 0.14, ry: 0.24, scale: 1.06, seed: 9121 });

  // 5) Timber trail map kiosk with warm roof light on right forecourt.
  addTrailMapKiosk(b, { x: 7.4, z: 4.5, y: 0.14, ry: -0.28, scale: 1.02 });

  // 6) Lean granite stone lanterns flanking front and rear approaches + resting benches.
  addLeanSeokdeung(b, { x: -4.1, z: 5.6, y: 0.02, scale: 0.86 });
  addLeanSeokdeung(b, { x: 4.1, z: 5.6, y: 0.02, scale: 0.86 });
  addLeanSeokdeung(b, { x: -4.1, z: -5.8, y: 0.02, scale: 0.82 });
  addLeanSeokdeung(b, { x: 4.1, z: -5.8, y: 0.02, scale: 0.82 });
  addLeanBench(b, { x: -6.8, z: 1.4, y: 0.14, ry: 0, length: 2.0 });
  addLeanBench(b, { x: 6.8, z: 1.4, y: 0.14, ry: 0, length: 2.0 });

  // 7) Lush Korean red pine + autumn-tinted maple tree clusters (tucked inside 24 x 18 m envelope).
  addKoreanPine(b, { x: -8.8, z: -5.0, y: 0.14, scale: 0.92, leanX: 0.45, leanZ: 0.25, seed: 9131, detail: 'low' });
  addKoreanPine(b, { x: 8.8, z: -5.0, y: 0.14, scale: 0.88, leanX: -0.45, leanZ: 0.25, seed: 9132, detail: 'low' });
  addKoreanPine(b, { x: -9.0, z: 5.6, y: 0.14, scale: 0.78, leanX: 0.35, leanZ: -0.20, seed: 9133, detail: 'low' });
  addAutumnMapleTree(b, { x: -6.0, z: -5.6, y: 0.14, scale: 0.92, seed: 9141, tone: 'crimson' });
  addAutumnMapleTree(b, { x: 6.2, z: -5.4, y: 0.14, scale: 0.88, seed: 9142, tone: 'amber' });
  addAutumnMapleTree(b, { x: 9.0, z: 5.6, y: 0.14, scale: 0.80, seed: 9143, tone: 'crimson' });

  return b;
}

// ============================================================================
// Archetype 2: Modern National Park Visitor Center and Timber Deck (~26 m x 18 m, ~8.8 m)
// ============================================================================
function buildVisitorCenterPlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.06 },
    emissive: [0.85, 0.68, 0.34],
    seed: 9201,
  });

  // 1) Deep mountain-slope stone terrace skirt down to -6.0 m (26 m x 18 m outer footprint).
  addTerrainPlinthSkirt(b, {
    x0: -12.6, x1: 12.6, z0: -8.6, z1: 8.6,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: '#b2aa9a',
    sideHex: '#7c766d',
    copingHex: '#aea79a',
    batter: 0.40,
    courses: 3,
    topSurface: true,
  });

  // Landscaped perimeter planting beds.
  addBox(b, -12.3, -8.2, 0.0, 0.14, -8.3, 8.3, '#556e3b', BUCKET.MATTE);
  addBox(b, -8.2, 12.3, 0.0, 0.14, -8.3, -6.4, '#556e3b', BUCKET.MATTE);
  addBox(b, 7.2, 12.3, 0.0, 0.14, 4.6, 8.3, '#556e3b', BUCKET.MATTE);

  // Clean flagstone plaza approaches.
  b.pushQuad(BUCKET.MATTE, [-2.4, 0.03, 8.5], [2.4, 0.03, 8.5], [2.4, 0.03, 0.6], [-2.4, 0.03, 0.6], '#b8b2a6');
  b.pushQuad(BUCKET.MATTE, [-7.6, 0.025, 4.9], [6.6, 0.025, 4.9], [6.6, 0.025, 2.2], [-7.6, 0.025, 2.2], '#ada79b');

  // 2) Modern Korean Wood-and-Stone National Park Visitor Center (x: -7.4..+4.0, z: -6.2..+0.2).
  const vx0 = -7.4;
  const vx1 = 4.0;
  const vz0 = -6.2;
  const vz1 = 0.2;
  const vCx = (vx0 + vx1) * 0.5;
  const vCz = (vz0 + vz1) * 0.5;
  const podY = 0.65;
  // Granite terrace podium + broad south entry steps.
  addBox(b, vx0 - 0.35, vx1 + 0.35, 0.0, podY, vz0 - 0.35, vz1 + 0.35, '#a49e93', BUCKET.MATTE);
  addBox(b, -2.5, 1.5, 0.0, 0.44, vz1 + 0.35, vz1 + 0.90, '#b5afa3', BUCKET.MATTE);
  addBox(b, -2.5, 1.5, 0.0, 0.22, vz1 + 0.90, vz1 + 1.45, '#c2bcb0', BUCKET.MATTE);

  const wallTop = 4.95;
  // Granite masonry corner piers and north/west eco-wall core.
  addBox(b, vx0, vx0 + 1.45, podY, wallTop, vz0, vz1, '#8f897e', BUCKET.MATTE);
  addBox(b, vx1 - 1.15, vx1, podY, wallTop, vz0, vz0 + 1.45, '#8f897e', BUCKET.MATTE);
  addBox(b, vx0 + 1.45, vx1 - 1.15, podY, wallTop, vz0, vz0 + 0.50, '#9d978b', BUCKET.MATTE);
  // Warm vertical cedar timber upper frieze + western timber cladding accent.
  addBox(b, vx0 - 0.08, vx1 + 0.08, wallTop - 0.72, wallTop, vz0 - 0.08, vz1 + 0.08, '#7b4f2d', BUCKET.MATTE);
  b.pushQuad(BUCKET.MATTE, [vx0 - 0.02, podY + 1.1, vz1 - 0.4], [vx0 - 0.02, podY + 1.1, vz0 + 0.4], [vx0 - 0.02, wallTop - 0.72, vz0 + 0.4], [vx0 - 0.02, wallTop - 0.72, vz1 - 0.4], '#8e5c34');

  // Lower stone dado wall beneath panoramic south and east glazing.
  addBox(b, vx0 + 1.45, -1.65, podY, podY + 0.92, vz1 - 0.24, vz1, '#9b958a', BUCKET.MATTE);
  addBox(b, 1.45, vx1, podY, podY + 0.92, vz1 - 0.24, vz1, '#9b958a', BUCKET.MATTE);
  addBox(b, vx1 - 0.24, vx1, podY, podY + 0.92, vz0 + 1.45, vz1, '#9b958a', BUCKET.MATTE);

  // Wide glazed facade with warm interior glow (BUCKET.GLOW) on south and east facades.
  b.pushQuad(BUCKET.GLOW, [vx0 + 1.48, podY + 0.92, vz1 - 0.06], [-1.68, podY + 0.92, vz1 - 0.06], [-1.68, wallTop - 0.74, vz1 - 0.06], [vx0 + 1.48, wallTop - 0.74, vz1 - 0.06], '#fbe29e');
  b.pushQuad(BUCKET.GLOW, [-1.58, podY + 0.04, vz1 - 0.10], [1.38, podY + 0.04, vz1 - 0.10], [1.38, wallTop - 0.74, vz1 - 0.10], [-1.58, wallTop - 0.74, vz1 - 0.10], '#f9dd92');
  b.pushQuad(BUCKET.GLOW, [1.48, podY + 0.92, vz1 - 0.06], [vx1 - 0.06, podY + 0.92, vz1 - 0.06], [vx1 - 0.06, wallTop - 0.74, vz1 - 0.06], [1.48, wallTop - 0.74, vz1 - 0.06], '#fbe29e');
  b.pushQuad(BUCKET.GLOW, [vx1 - 0.06, podY + 0.92, vz1 - 0.10], [vx1 - 0.06, podY + 0.92, vz0 + 1.48], [vx1 - 0.06, wallTop - 0.74, vz0 + 1.48], [vx1 - 0.06, wallTop - 0.74, vz1 - 0.10], '#f8dd94');

  // Crisp dark bronze window mullions and transom bar (quad strips for ultra-lean bytes!).
  for (const mx of [-5.85, -3.75, -1.62, -0.10, 1.42, 2.72, 3.94]) {
    b.pushQuad(BUCKET.MATTE, [mx - 0.06, podY, vz1 + 0.02], [mx + 0.06, podY, vz1 + 0.02], [mx + 0.06, wallTop - 0.72, vz1 + 0.02], [mx - 0.06, wallTop - 0.72, vz1 + 0.02], '#2d2f33');
  }
  b.pushQuad(BUCKET.MATTE, [vx0 + 1.45, podY + 2.55, vz1 + 0.03], [vx1, podY + 2.55, vz1 + 0.03], [vx1, podY + 2.68, vz1 + 0.03], [vx0 + 1.45, podY + 2.68, vz1 + 0.03], '#2d2f33');
  for (const mz of [-4.2, -2.2, -0.2]) {
    b.pushQuad(BUCKET.MATTE, [vx1 + 0.02, podY + 0.90, mz + 0.06], [vx1 + 0.02, podY + 0.90, mz - 0.06], [vx1 + 0.02, wallTop - 0.72, mz - 0.06], [vx1 + 0.02, wallTop - 0.72, mz + 0.06], '#2d2f33');
  }
  b.pushQuad(BUCKET.MATTE, [vx1 + 0.03, podY + 2.55, vz1], [vx1 + 0.03, podY + 2.55, vz0 + 1.45], [vx1 + 0.03, podY + 2.68, vz0 + 1.45], [vx1 + 0.03, podY + 2.68, vz1], '#2d2f33');

  // Timber entry porch canopy + backlit Visitor Center fascia sign.
  for (const px of [-2.45, 2.25]) {
    addPillar(b, px - 0.15, px + 0.15, podY, 3.85, 1.48, 1.78, '#6d4429', BUCKET.MATTE);
  }
  addBox(b, -2.85, 2.65, 3.74, 4.18, 0.15, 2.20, '#363c44', BUCKET.MATTE);
  addBox(b, -1.55, 1.35, 3.76, 4.16, 2.20, 2.30, '#274434', BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-1.42, 3.84, 2.32], [1.22, 3.84, 2.32], [1.22, 4.08, 2.32], [-1.42, 4.08, 2.32], '#f8e6b4');

  // Sweeping neo-hanok pitched dark-slate/giwa roof rising to 8.80 m.
  addPaljakRoof(b, {
    cx: vCx, cz: vCz,
    eaveX: 7.45, eaveZ: 4.80, ridgeX: 5.10,
    eaveH: wallTop - 0.04, ridgeH: 8.24, topH: 8.80,
    eaveLift: 0.42, ridgeLift: 0.18,
    xSegs: 4, zSegs: 2,
    tileHexA: '#2e343d', tileHexB: '#383f49',
    addGlow: true, glowHex: '#f5d488',
  });

  // 3) Cantilevered Timber Observation Deck and Rest Shelter (x: +4.1..+11.5, z: -5.6..+3.2).
  const dx0 = 4.1;
  const dx1 = 11.5;
  const dz0 = -5.6;
  const dz1 = 3.2;
  const deckY = podY;
  // Support stone piers + warm cedar deck slab.
  for (const px of [5.4, 11.0]) {
    for (const pz of [-5.0, 2.6]) {
      addPillar(b, px - 0.18, px + 0.18, 0.0, deckY - 0.14, pz - 0.18, pz + 0.18, '#6e6961', BUCKET.MATTE);
    }
  }
  addBox(b, dx0, dx1, deckY - 0.16, deckY + 0.06, dz0, dz1, '#98693e', BUCKET.MATTE);
  // Crisp deck perimeter safety railings (north, east, and partial south leaving stairs open).
  const railH = deckY + 1.00;
  addBox(b, dx0, dx1, railH - 0.08, railH, dz0 - 0.05, dz0 + 0.05, '#5b3922', BUCKET.MATTE);
  addBox(b, dx1 - 0.05, dx1 + 0.05, railH - 0.08, railH, dz0, dz1, '#5b3922', BUCKET.MATTE);
  addBox(b, 6.8, dx1, railH - 0.08, railH, dz1 - 0.05, dz1 + 0.05, '#5b3922', BUCKET.MATTE);
  // Mid safety rail bars.
  b.pushQuad(BUCKET.MATTE, [dx0, deckY + 0.48, dz0], [dx1, deckY + 0.48, dz0], [dx1, deckY + 0.56, dz0], [dx0, deckY + 0.56, dz0], '#6e472b');
  b.pushQuad(BUCKET.MATTE, [dx1, deckY + 0.48, dz0], [dx1, deckY + 0.48, dz1], [dx1, deckY + 0.56, dz1], [dx1, deckY + 0.56, dz0], '#6e472b');
  b.pushQuad(BUCKET.MATTE, [6.8, deckY + 0.48, dz1], [dx1, deckY + 0.48, dz1], [dx1, deckY + 0.56, dz1], [6.8, deckY + 0.56, dz1], '#6e472b');
  for (const [px, pz] of [[4.2, dz0], [7.8, dz0], [dx1, dz0], [dx1, -1.2], [dx1, dz1], [6.8, dz1]]) {
    addPillar(b, px - 0.06, px + 0.06, deckY, railH + 0.04, pz - 0.06, pz + 0.06, '#523420', BUCKET.MATTE);
  }
  // Stepped wooden deck stairs descending south to plaza.
  addBox(b, 4.4, 6.7, 0.0, 0.44, dz1, dz1 + 0.55, '#96683e', BUCKET.MATTE);
  addBox(b, 4.4, 6.7, 0.0, 0.22, dz1 + 0.55, dz1 + 1.10, '#855a34', BUCKET.MATTE);
  // Timber sun-shade pergola over rear half of observation deck.
  for (const px of [6.2, 10.6]) {
    for (const pz of [-4.8, -1.6]) {
      addPillar(b, px - 0.10, px + 0.10, deckY, deckY + 2.82, pz - 0.10, pz + 0.10, '#5e3b24', BUCKET.MATTE);
    }
  }
  for (let i = 0; i < 4; i++) {
    const bz = -4.9 + i * 1.15;
    addBox(b, 5.8, 11.0, deckY + 2.78, deckY + 2.94, bz - 0.07, bz + 0.07, '#754b2c', BUCKET.MATTE);
  }
  addLeanBench(b, { x: 8.4, z: -3.2, y: deckY + 0.06, ry: 0, length: 2.1 });
  addLeanBench(b, { x: 9.8, z: 0.6, y: deckY + 0.06, ry: Math.PI / 2, length: 2.1 });

  // 4) Timber Trailhead Arch Sign at south plaza entrance (x: -2.8..+2.8, z: +6.5, walkable).
  const archZ = 6.5;
  for (const sx of [-1, 1]) {
    const ax = sx * 2.55;
    addBox(b, ax - 0.40, ax + 0.40, 0.0, 0.84, archZ - 0.40, archZ + 0.40, '#948e83', BUCKET.MATTE);
    addPillar(b, ax - 0.18, ax + 0.18, 0.84, 4.22, archZ - 0.18, archZ + 0.18, '#6d4429', BUCKET.MATTE);
  }
  addBox(b, -3.15, 3.15, 3.80, 4.30, archZ - 0.22, archZ + 0.22, '#4d321f', BUCKET.MATTE);
  addBox(b, -1.85, 1.85, 3.62, 4.22, archZ + 0.20, archZ + 0.28, '#243d2f', BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-1.72, 3.72, archZ + 0.30], [1.72, 3.72, archZ + 0.30], [1.72, 4.12, archZ + 0.30], [-1.72, 4.12, archZ + 0.30], '#fae4a8');
  // Pitched dark-slate cap roof over arch sign.
  b.pushQuad(BUCKET.MATTE, [-3.55, 4.28, archZ + 0.86], [3.55, 4.28, archZ + 0.86], [3.55, 4.96, archZ], [-3.55, 4.96, archZ], '#313740');
  b.pushQuad(BUCKET.MATTE, [3.55, 4.28, archZ - 0.86], [-3.55, 4.28, archZ - 0.86], [-3.55, 4.96, archZ], [3.55, 4.96, archZ], '#3b424c');
  b.pushTri(BUCKET.MATTE, [3.55, 4.28, archZ + 0.86], [3.55, 4.28, archZ - 0.86], [3.55, 4.96, archZ], '#dfd8ca');
  b.pushTri(BUCKET.MATTE, [-3.55, 4.28, archZ - 0.86], [-3.55, 4.28, archZ + 0.86], [-3.55, 4.96, archZ], '#dfd8ca');

  // 5) Granite park monument boulder, 2 trail map boards, bench, and park lamps.
  addMonumentBoulder(b, { x: -6.4, z: 6.2, y: 0.02, ry: 0.28, scale: 1.04, seed: 9221 });
  addTrailMapKiosk(b, { x: 6.4, z: 6.2, y: 0.02, ry: -0.32, scale: 0.94 });
  addTrailMapKiosk(b, { x: -5.4, z: 2.0, y: 0.02, ry: 0.18, scale: 0.84 });
  addLeanBench(b, { x: -9.0, z: 3.4, y: 0.14, ry: Math.PI / 2, length: 1.9 });
  addLeanParkLamp(b, { x: -3.6, z: 5.2, y: 0.02, scale: 0.92 });
  addLeanParkLamp(b, { x: 3.6, z: 5.2, y: 0.02, scale: 0.92 });
  addLeanParkLamp(b, { x: 4.8, z: 1.8, y: 0.02, scale: 0.88 });

  // 6) Surrounding pine and zelkova grove (tucked cleanly within 26 x 18 m envelope).
  addZelkovaTree(b, { x: -9.6, z: -4.4, y: 0.14, scale: 0.86, seed: 9231, detail: 'low' });
  addKoreanPine(b, { x: -9.8, z: 0.6, y: 0.14, scale: 0.84, leanX: 0.40, leanZ: 0.20, seed: 9232, detail: 'low' });
  addKoreanPine(b, { x: -9.6, z: 5.8, y: 0.14, scale: 0.76, leanX: 0.35, leanZ: -0.20, seed: 9233, detail: 'low' });
  addZelkovaTree(b, { x: 9.6, z: 5.8, y: 0.14, scale: 0.78, seed: 9234, detail: 'low' });
  addKoreanPine(b, { x: 8.6, z: -6.4, y: 0.14, scale: 0.74, leanX: -0.35, leanZ: 0.20, seed: 9235, detail: 'low' });

  return b;
}

// ============================================================================
// Archetype 3: Mountain/Coastal Trailhead Arch and Hexagonal Pavilion (~22 m x 18 m, ~8.2 m)
// ============================================================================
function buildTrailheadPavilionPlaza() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.84, 0.66, 0.32],
    seed: 9301,
  });

  // 1) Deep slope/coastal granite retaining skirt down to -6.0 m (22 m x 18 m outer footprint).
  addTerrainPlinthSkirt(b, {
    x0: -10.6, x1: 10.6, z0: -8.6, z1: 8.6,
    topY: 0.0,
    skirtDepth: 6.0,
    topHex: '#b4ac9c',
    sideHex: '#7b756c',
    copingHex: '#afa89c',
    batter: 0.40,
    courses: 3,
    topSurface: true,
  });

  // Landscaped perimeter turf & granite gravel beds.
  addBox(b, -10.3, -2.6, 0.0, 0.14, -8.3, 8.3, '#58723d', BUCKET.MATTE);
  addBox(b, 2.6, 10.3, 0.0, 0.14, -8.3, 8.3, '#58723d', BUCKET.MATTE);

  // 2) Stepped Wooden Boardwalk Deck Trail Entrance (S -> N at x: -2.0..+2.0).
  addBox(b, -2.02, 2.02, 0.0, 0.18, -1.2, 8.4, '#92653b', BUCKET.MATTE);
  for (const sx of [-2.02, 2.02]) {
    addBox(b, sx - 0.09, sx + 0.09, 0.14, 0.30, -1.2, 8.4, '#664125', BUCKET.MATTE);
  }
  // Subtle cross-plank tonal bands across the south boardwalk.
  for (let i = 0; i < 5; i++) {
    const z0 = -0.6 + i * 1.85;
    b.pushQuad(BUCKET.MATTE, [-1.92, 0.195, z0 + 0.82], [1.92, 0.195, z0 + 0.82], [1.92, 0.195, z0], [-1.92, 0.195, z0], '#835933');
  }
  // Stepped ascending wooden boardwalk rising toward the northern trail departure (z: -1.2..-8.4).
  for (let i = 0; i < 4; i++) {
    const z0 = -1.2 - (i + 1) * 1.78;
    const z1 = -1.2 - i * 1.78;
    const sy = 0.24 + (i + 1) * 0.20;
    addBox(b, -1.85, 1.85, 0.0, sy, z0, z1, i % 2 === 0 ? '#9a6b40' : '#8a5f37', BUCKET.MATTE);
  }
  // Trailside wooden handrail posts & rails along the ascending northern boardwalk steps.
  for (const sx of [-1.92, 1.92]) {
    addStrut(b, [sx, 1.08, -1.2], [sx, 1.92, -8.2], 0.045, '#5d3b24', BUCKET.MATTE);
    for (let i = 0; i < 3; i++) {
      const pz = -1.5 - i * 3.1;
      const py = 0.22 + i * 0.36;
      addPillar(b, sx - 0.06, sx + 0.06, 0.0, py + 0.96, pz - 0.06, pz + 0.06, '#523420', BUCKET.MATTE);
    }
  }
  // Connecting flagstone branch path to the eastern hexagonal rest pavilion.
  b.pushQuad(BUCKET.MATTE, [1.9, 0.16, 1.2], [4.4, 0.16, 0.4], [4.4, 0.16, -1.6], [1.9, 0.16, -0.8], '#b4aea2');

  // 3) Sturdy Timber-and-Stone National Park Trailhead Gateway Arch (z = +3.6, walkable center).
  const gZ = 3.6;
  for (const sx of [-1, 1]) {
    const gx = sx * 2.75;
    addTaperedBox(
      b,
      gx - 0.60, gx + 0.60, gZ - 0.60, gZ + 0.60,
      gx - 0.46, gx + 0.46, gZ - 0.46, gZ + 0.46,
      0.0, 2.02, '#8e887d', true, BUCKET.MATTE
    );
    addBox(b, gx - 0.52, gx + 0.52, 2.02, 2.18, gZ - 0.52, gZ + 0.52, '#b8b2a6', BUCKET.MATTE);
    addPillar(b, gx - 0.18, gx + 0.18, 2.18, 4.68, gZ - 0.24, gZ + 0.24, '#6c4327', BUCKET.MATTE);
    addStrut(b, [gx, 3.62, gZ], [gx - sx * 0.82, 4.46, gZ], 0.085, '#59361f', BUCKET.MATTE);
  }
  addBox(b, -3.45, 3.45, 4.40, 4.90, gZ - 0.32, gZ + 0.32, '#4d321f', BUCKET.MATTE);
  addBox(b, -1.95, 1.95, 4.14, 4.82, gZ + 0.30, gZ + 0.38, '#223b2d', BUCKET.MATTE);
  b.pushQuad(BUCKET.GLOW, [-1.82, 4.24, gZ + 0.40], [1.82, 4.24, gZ + 0.40], [1.82, 4.72, gZ + 0.40], [-1.82, 4.72, gZ + 0.40], '#fbe4a8');
  addMatbaeRoof(b, {
    cx: 0, cz: gZ,
    ridgeHalf: 4.12, slopeHalf: 1.32,
    eaveH: 4.84, ridgeH: 6.14, topH: 6.34,
    axis: 'x', rSegs: 2, sSegs: 2,
    addGlow: true, glowHex: '#f6d486', addJapsang: false,
  });

  // 4) Traditional Hexagonal Rest Pavilion (Yukgak-Jeongja) on raised stone overlook terrace (~8.20 m peak).
  addPolyFrustum(b, {
    cx: 6.0, cz: -2.4, y0: 0.0, y1: 0.78,
    r0: 3.75, r1: 3.48, sides: 6, hex: '#8e887d', altHex: '#827c72', angleOff: Math.PI / 6,
  });
  addLeanHexJeongja(b, {
    x: 6.0, z: -2.4, y: 0.78,
    radius: 3.08, ry: Math.PI / 6,
    podiumH: 0.72, colH: 2.82, roofH: 2.88,
  });

  // 5) Monumental engraved granite boulder (pyojiseok) on west-front lawn.
  addMonumentBoulder(b, { x: -6.2, z: 4.6, y: 0.14, ry: 0.34, scale: 1.05, seed: 9321 });

  // 6) Wooden trail signposts, trail map kiosk, park lamps, and timber benches.
  addTrailSignpost(b, { x: -2.8, z: -2.4, y: 0.14, ry: 0.15 });
  addTrailSignpost(b, { x: 2.8, z: 6.2, y: 0.14, ry: -0.35 });
  addTrailMapKiosk(b, { x: -6.2, z: -1.6, y: 0.14, ry: 0.42, scale: 0.90 });
  addLeanBench(b, { x: 6.2, z: 4.6, y: 0.14, ry: -0.25, length: 2.0 });
  addLeanBench(b, { x: -5.4, z: 1.4, y: 0.14, ry: Math.PI / 2, length: 1.9 });
  addLeanParkLamp(b, { x: -3.2, z: 6.2, y: 0.14, scale: 0.90 });
  addLeanParkLamp(b, { x: 3.4, z: 1.8, y: 0.14, scale: 0.88 });

  // 7) Low natural stone garden boundary walls along west and rear borders.
  addStoneWall(b, { x0: -9.8, z0: -7.8, x1: -9.8, z1: 7.4, y: 0.14, height: 1.02, thick: 0.42, style: 'terrace' });
  addStoneWall(b, { x0: -9.8, z0: -7.8, x1: -2.6, z1: -7.8, y: 0.14, height: 1.02, thick: 0.42, style: 'terrace' });
  addStoneWall(b, { x0: 2.6, z0: -7.8, x1: 9.8, z1: -7.8, y: 0.14, height: 1.02, thick: 0.42, style: 'terrace' });

  // 8) Korean red pine and cherry blossom tree clusters (tucked cleanly within 22 x 18 m envelope).
  addKoreanPine(b, { x: -7.8, z: -5.0, y: 0.14, scale: 0.86, leanX: 0.40, leanZ: 0.25, seed: 9331, detail: 'low' });
  addKoreanPine(b, { x: -8.0, z: 6.0, y: 0.14, scale: 0.74, leanX: 0.30, leanZ: -0.20, seed: 9332, detail: 'low' });
  addCherryTree(b, { x: -7.6, z: 1.2, y: 0.14, scale: 0.80, blossomTint: 'pink', seed: 9333, detail: 'low' });
  addCherryTree(b, { x: 8.0, z: 5.4, y: 0.14, scale: 0.82, blossomTint: 'pink', seed: 9334, detail: 'low' });
  addKoreanPine(b, { x: 8.2, z: -6.2, y: 0.14, scale: 0.76, leanX: -0.35, leanZ: 0.20, seed: 9335, detail: 'low' });

  return b;
}

// ============================================================================
// Archetype Definitions (3 Shared GLBs + 3 CC-BY-SA-4.0 Manifests)
// ============================================================================
const ARCHETYPES = {
  iljumun: {
    id: 'shared-kr-npark-iljumun',
    prefix: 'npark_iljumun',
    name: 'Korean National Park Temple Iljumun and Trailhead Plaza (국립공원 사찰 일주문과 탐방로 광장)',
    origin: [128.4857, 38.1731],
    build: buildIljumunPlaza,
    makeBaseColl: topH => [
      [-4.2, -2.3, -1.6, 1.2, topH],
      [2.3, 4.2, -1.6, 1.2, topH],
      [-11.2, -5.2, -1.8, -1.0, 1.8],
      [5.2, 11.2, -1.8, -1.0, 1.8],
      [-9.0, -5.4, 3.4, 6.0, 2.6],
      [5.8, 9.0, 3.6, 5.4, 3.4],
    ],
    notes: 'Original reusable procedural GLB of a traditional Korean National Park temple-approach Iljumun one-pillar-row gate and trailhead plaza, generated by scripts/gen-reusable-kr-nparks.mjs and reused across temple-approach entrances in scripts/regional-landmarks/reusable/nparks.json. Features a 6.0 m deep mountain-slope granite retaining skirt, stepped stone approach, crimson timber columns on granite plinths, dancheong bracket frieze, curved paljak giwa roof, monument boulder, trail map kiosk with warm roof light, stone lanterns, wing walls, benches, and Korean red pine and autumn maple clusters (est, approxFacade, approxDims).',
  },
  visitor: {
    id: 'shared-kr-npark-visitor',
    prefix: 'npark_visitor',
    name: 'Korean National Park Visitor Center and Timber Observation Deck (국립공원 탐방안내소와 목재 데크 쉼터)',
    origin: [127.0072, 37.6612],
    build: buildVisitorCenterPlaza,
    makeBaseColl: topH => [
      [-7.6, 4.2, -6.4, 0.4, topH],
      [4.2, 11.6, -5.7, 3.3, 3.6],
      [-3.1, -2.0, 6.0, 7.0, 5.1],
      [2.0, 3.1, 6.0, 7.0, 5.1],
      [-8.2, -4.6, 5.0, 7.4, 2.6],
      [5.0, 7.8, 5.4, 7.0, 3.2],
    ],
    notes: 'Original reusable procedural GLB of a modern Korean wood-and-stone National Park Visitor Center and cantilevered timber observation deck, generated by scripts/gen-reusable-kr-nparks.mjs and reused across visitor center entrances in scripts/regional-landmarks/reusable/nparks.json. Features a 6.0 m deep stone terrace skirt, granite-and-cedar visitor center with warm glowing panoramic glazing and neo-hanok pitched roof, cantilevered observation deck with safety rails and pergola, timber trailhead arch sign, monument boulder, trail map boards, rest benches, park lamps, and pine and zelkova grove (est, approxFacade, approxDims).',
  },
  trailhead: {
    id: 'shared-kr-npark-trailhead',
    prefix: 'npark_trailhead',
    name: 'Korean National Park Trailhead Arch and Hexagonal Rest Pavilion (국립공원 산악 해안 탐방로 입구와 정자 쉼터)',
    origin: [127.67301, 35.37246],
    build: buildTrailheadPavilionPlaza,
    makeBaseColl: topH => [
      [-3.5, -2.0, 2.9, 4.3, 6.4],
      [2.0, 3.5, 2.9, 4.3, 6.4],
      [2.6, 9.6, -6.0, 1.2, topH],
      [-8.0, -4.4, 3.4, 5.8, 2.6],
      [-7.8, -4.6, -2.5, -0.7, 3.1],
      [-10.1, -9.4, -8.0, 7.5, 1.4],
    ],
    notes: 'Original reusable procedural GLB of a Korean National Park mountain and coastal trailhead entrance plaza with hexagonal rest pavilion, generated by scripts/gen-reusable-kr-nparks.mjs and reused across trailhead entrances in scripts/regional-landmarks/reusable/nparks.json. Features a 6.0 m deep slope and coastal granite skirt, stepped wooden boardwalk entrance, timber-and-stone trailhead gateway arch, elevated hexagonal jeongja rest pavilion with warm evening glow, monument boulder, wooden trail signposts, map kiosk, low stone garden wall, benches, and pine and cherry blossom clusters (est, approxFacade, approxDims).',
  },
};

// ============================================================================
// All 23 Official South Korean National Parks (Declarative Placement Table)
// ============================================================================
const NPARK_SITES = [
  {
    park: 'seoraksan',
    id: 'npark-seoraksan-sogongwon',
    variant: 'iljumun',
    name: '설악산 국립공원 소공원 입구',
    enName: 'Seoraksan National Park Sogongwon Entrance',
    gu: '강원 속초시',
    enGu: 'Sokcho, Gangwon',
    lat: 38.17310,
    lon: 128.48570,
    ry: 0.42,
    scale: 1.08,
  },
  {
    park: 'jirisan',
    id: 'npark-jirisan-baekmudong',
    variant: 'trailhead',
    name: '지리산 국립공원 백무동 탐방입구',
    enName: 'Jirisan National Park Baekmudong Trailhead',
    gu: '경남 함양군',
    enGu: 'Hamyang, Gyeongnam',
    lat: 35.37246,
    lon: 127.67301,
    ry: 2.85,
    scale: 1.06,
  },
  {
    park: 'hallasan',
    id: 'npark-hallasan-seongpanak',
    variant: 'visitor',
    name: '한라산 국립공원 성판악 탐방안내소',
    enName: 'Hallasan National Park Seongpanak Visitor Center',
    gu: '제주 제주시',
    enGu: 'Jeju City, Jeju',
    lat: 33.38520,
    lon: 126.61970,
    ry: 1.57,
    scale: 1.04,
  },
  {
    park: 'bukhansan',
    id: 'npark-bukhansan-ui',
    variant: 'visitor',
    name: '북한산 국립공원 우이 탐방안내소',
    enName: 'Bukhansan National Park Ui Visitor Center',
    gu: '서울 강북구',
    enGu: 'Gangbuk-gu, Seoul',
    lat: 37.66295,
    lon: 127.00770,
    ry: -0.92,
    scale: 1.00,
  },
  {
    park: 'odaesan',
    id: 'npark-odaesan-woljeongsa',
    variant: 'iljumun',
    name: '오대산 국립공원 월정사 탐방안내소',
    enName: 'Odaesan National Park Woljeongsa Entrance',
    gu: '강원 평창군',
    enGu: 'Pyeongchang, Gangwon',
    lat: 37.72396,
    lon: 128.59871,
    ry: 0.18,
    scale: 1.02,
  },
  {
    park: 'chiaksan',
    id: 'npark-chiaksan-guryong',
    variant: 'visitor',
    name: '치악산 국립공원 구룡 탐방지원센터',
    enName: 'Chiaksan National Park Guryong Visitor Center',
    gu: '강원 원주시',
    enGu: 'Wonju, Gangwon',
    lat: 37.40572,
    lon: 128.04589,
    ry: -2.45,
    scale: 0.96,
  },
  {
    park: 'taebaeksan',
    id: 'npark-taebaeksan-danggol',
    variant: 'visitor',
    name: '태백산 국립공원 당골 탐방안내소',
    enName: 'Taebaeksan National Park Danggol Visitor Center',
    gu: '강원 태백시',
    enGu: 'Taebaek, Gangwon',
    lat: 37.11854,
    lon: 128.94964,
    ry: 1.12,
    scale: 0.98,
  },
  {
    park: 'sobaeksan',
    id: 'npark-sobaeksan-huibang',
    variant: 'visitor',
    name: '소백산 국립공원 희방 탐방지원센터',
    enName: 'Sobaeksan National Park Huibang Visitor Center',
    gu: '경북 영주시',
    enGu: 'Yeongju, Gyeongbuk',
    lat: 36.91376,
    lon: 128.45701,
    ry: -0.58,
    scale: 0.94,
  },
  {
    park: 'woraksan',
    id: 'npark-woraksan-songgye',
    variant: 'trailhead',
    name: '월악산 국립공원 송계 탐방지원센터',
    enName: 'Woraksan National Park Songgye Trailhead Center',
    gu: '충북 제천시',
    enGu: 'Jecheon, Chungbuk',
    lat: 36.86762,
    lon: 128.08777,
    ry: 0.74,
    scale: 0.96,
  },
  {
    park: 'songnisan',
    id: 'npark-songnisan-beopjusa',
    variant: 'iljumun',
    name: '속리산 국립공원 법주사 탐방안내소',
    enName: 'Songnisan National Park Beopjusa Entrance',
    gu: '충북 보은군',
    enGu: 'Boeun, Chungbuk',
    lat: 36.53308,
    lon: 127.82229,
    ry: -0.45,
    scale: 1.06,
  },
  {
    park: 'gyeryongsan',
    id: 'npark-gyeryongsan-donghaksa',
    variant: 'iljumun',
    name: '계룡산 국립공원 동학사 탐방안내소',
    enName: 'Gyeryongsan National Park Donghaksa Entrance',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.35858,
    lon: 127.23892,
    ry: 1.32,
    scale: 1.00,
  },
  {
    park: 'deogyusan',
    id: 'npark-deogyusan-gucheondong',
    variant: 'visitor',
    name: '덕유산 국립공원 구천동 탐방안내소',
    enName: 'Deogyusan National Park Gucheondong Visitor Center',
    gu: '전북 무주군',
    enGu: 'Muju, Jeonbuk',
    lat: 35.89368,
    lon: 127.77207,
    ry: 2.15,
    scale: 1.02,
  },
  {
    park: 'naejangsan',
    id: 'npark-naejangsan-naejangsa',
    variant: 'iljumun',
    name: '내장산 국립공원 내장사 탐방안내소',
    enName: 'Naejangsan National Park Naejangsa Entrance',
    gu: '전북 정읍시',
    enGu: 'Jeongeup, Jeonbuk',
    lat: 35.48936,
    lon: 126.90264,
    ry: -1.18,
    scale: 1.10,
  },
  {
    park: 'gayasan',
    id: 'npark-gayasan-baekundong',
    variant: 'trailhead',
    name: '가야산 국립공원 백운동 탐방지원센터',
    enName: 'Gayasan National Park Baekundong Trailhead Center',
    gu: '경북 성주군',
    enGu: 'Seongju, Gyeongbuk',
    lat: 35.81141,
    lon: 128.15888,
    ry: 1.88,
    scale: 0.98,
  },
  {
    park: 'juwangsan',
    id: 'npark-juwangsan-daejeonsa',
    variant: 'iljumun',
    name: '주왕산 국립공원 대전사 탐방안내소',
    enName: 'Juwangsan National Park Daejeonsa Entrance',
    gu: '경북 청송군',
    enGu: 'Cheongsong, Gyeongbuk',
    lat: 36.39150,
    lon: 129.14189,
    ry: -1.48,
    scale: 0.96,
  },
  {
    park: 'gyeongju',
    id: 'npark-gyeongju-namsan-samneung',
    variant: 'trailhead',
    name: '경주 국립공원 남산 삼릉 탐방입구',
    enName: 'Gyeongju National Park Namsan Samneung Trailhead',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 35.78890,
    lon: 129.20220,
    ry: -1.52,
    scale: 1.00,
  },
  {
    park: 'wolchulsan',
    id: 'npark-wolchulsan-cheonhwang',
    variant: 'trailhead',
    name: '월출산 국립공원 천황 탐방안내소',
    enName: 'Wolchulsan National Park Cheonhwang Trailhead',
    gu: '전남 영암군',
    enGu: 'Yeongam, Jeonnam',
    lat: 34.77863,
    lon: 126.72111,
    ry: 2.58,
    scale: 0.94,
  },
  {
    park: 'mudeungsan',
    id: 'npark-mudeungsan-jeungsimsa',
    variant: 'visitor',
    name: '무등산 국립공원 증심사 탐방안내소',
    enName: 'Mudeungsan National Park Jeungsimsa Visitor Center',
    gu: '광주 동구',
    enGu: 'Dong-gu, Gwangju',
    lat: 35.13410,
    lon: 126.95620,
    ry: -0.78,
    scale: 1.04,
  },
  {
    park: 'palgongsan',
    id: 'npark-palgongsan-donghwasa',
    variant: 'iljumun',
    name: '팔공산 국립공원 동화사 탐방안내소',
    enName: 'Palgongsan National Park Donghwasa Entrance',
    gu: '대구 동구',
    enGu: 'Dong-gu, Daegu',
    lat: 35.98468,
    lon: 128.69909,
    ry: 0.32,
    scale: 1.04,
  },
  {
    park: 'byeonsanbando',
    id: 'npark-byeonsanbando-naesosa',
    variant: 'iljumun',
    name: '변산반도 국립공원 내소사 탐방입구',
    enName: 'Byeonsanbando National Park Naesosa Entrance',
    gu: '전북 부안군',
    enGu: 'Buan, Jeonbuk',
    lat: 35.61012,
    lon: 126.59001,
    ry: 0.08,
    scale: 0.94,
  },
  {
    park: 'taeanhaean',
    id: 'npark-taeanhaean-mallipo',
    variant: 'visitor',
    name: '태안해안 국립공원 만리포 탐방안내소',
    enName: 'Taeanhaean National Park Mallipo Visitor Center',
    gu: '충남 태안군',
    enGu: 'Taean, Chungnam',
    lat: 36.78660,
    lon: 126.14300,
    ry: 1.72,
    scale: 0.92,
  },
  {
    park: 'hallyeohaesang',
    id: 'npark-hallyeohaesang-mireuksan',
    variant: 'trailhead',
    name: '한려해상 국립공원 미륵산 탐방입구',
    enName: 'Hallyeohaesang National Park Mireuksan Trailhead',
    gu: '경남 통영시',
    enGu: 'Tongyeong, Gyeongnam',
    lat: 34.82978,
    lon: 128.41775,
    ry: 2.25,
    scale: 1.02,
  },
  {
    park: 'dadohaehaesang',
    id: 'npark-dadohaehaesang-wando',
    variant: 'trailhead',
    name: '다도해해상 국립공원 완도 탐방안내소',
    enName: 'Dadohaehaesang National Park Wando Trailhead',
    gu: '전남 완도군',
    enGu: 'Wando, Jeonnam',
    lat: 34.31680,
    lon: 126.75250,
    ry: -2.05,
    scale: 0.92,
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

  // 2) Sample Terrarium DEM elevations for all 23 National Park sites in a single call.
  const ptsXZ = NPARK_SITES.map(s => latLonToXZ(s.lat, s.lon, REPO_ROOT));
  const demYs = sampleDemPoints(ptsXZ, DEM_CACHE);

  // 3) Validate clearance (>= 250 m from all existing heroLandmarks and from each other) and build placement entries.
  const landmarks = [];
  const siteSummary = [];
  const ownIds = new Set(NPARK_SITES.map(s => s.id));
  const existingIds = new Set(existingHeroes.filter(h => !ownIds.has(h.id)).map(h => h.id));

  for (let i = 0; i < NPARK_SITES.length; i++) {
    const s = NPARK_SITES[i];
    const arch = archStats[s.variant];
    if (!arch) throw new Error(`Unknown variant "${s.variant}" for ${s.id}`);
    if (existingIds.has(s.id)) throw new Error(`ID collision with world-static.json: ${s.id}`);

    const demY = demYs[i];
    if (!Number.isFinite(demY)) throw new Error(`Invalid DEM elevation for ${s.id}: ${demY}`);

    // Clearance vs all existing heroLandmarks.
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
    if (nearestHeroDist < 250) {
      throw new Error(`${s.id}: too close to existing landmark ${nearestHeroId} (${nearestHeroDist.toFixed(1)} m < 250 m)`);
    }

    // Clearance vs all other sites in this catalog.
    for (let j = 0; j < NPARK_SITES.length; j++) {
      if (i === j) continue;
      const d = distM(s.lat, s.lon, NPARK_SITES[j].lat, NPARK_SITES[j].lon);
      if (d < 250) {
        throw new Error(`${s.id}: too close to sibling ${NPARK_SITES[j].id} (${d.toFixed(1)} m < 250 m)`);
      }
    }

    // Ensure gu i18n matches existing en.json if present.
    if (Object.prototype.hasOwnProperty.call(enJson, s.gu) && enJson[s.gu] !== s.enGu) {
      throw new Error(`${s.id}: enGu "${s.enGu}" conflicts with existing en.json "${enJson[s.gu]}" for "${s.gu}"`);
    }

    const scaledH = +(arch.baseHeight * s.scale).toFixed(2);
    const scaledHalfDiag = arch.halfDiag * s.scale;
    const metaR = Math.ceil(scaledHalfDiag) + 1;
    const exclusionRadius = Math.min(20, Math.max(16, Math.round(scaledHalfDiag + 2)));
    const treeClearR = Math.ceil(scaledHalfDiag) + 4;
    const coll = scaleColl(arch.baseColl, s.scale);

    landmarks.push({
      park: s.park,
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
      treeClear: [s.lat, s.lon, treeClearR, `국립공원 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    siteSummary.push({
      park: s.park,
      variant: s.variant,
      scale: s.scale,
      ry: s.ry,
      demY: +demY.toFixed(1),
      h: scaledH,
      exR: exclusionRadius,
      nearestM: Math.round(nearestHeroDist),
    });
  }

  const catalogPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/reusable/nparks.json');
  const catalogDoc = {
    catalog: 'reusable-kr-nparks',
    batch: 'reusable-kr-nparks',
    testFile: 'tests/reusable-kr-nparks.mjs',
    archetypes: archetypeCatalog,
    landmarks,
  };
  fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
  fs.writeFileSync(catalogPath, JSON.stringify(withoutOwn(catalogDoc, catalogPath), null, 2) + '\n', 'utf8');

  console.log('[gen-reusable-kr-nparks] Generated 3 reusable National Park archetype GLBs:');
  console.table(archetypeCatalog.map(a => ({
    id: a.id,
    tris: a.triangles,
    kb: +(a.bytes / 1024).toFixed(1),
    draws: a.drawCalls,
    minY: a.minY,
    height: a.baseHeight,
    footprint: a.footprint.join('x'),
  })));
  console.log(`[gen-reusable-kr-nparks] Wrote declarative catalog with ${landmarks.length} National Parks to scripts/regional-landmarks/reusable/nparks.json:`);
  console.table(siteSummary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
