// Procedural GLB + manifest + batch generator for M5:
// Capital-Rim and Gangwon UNESCO Tombs and Dolmen Parks (3 sites):
// 1. ganghwa-bugeunri-dolmen (Ganghwa Bugeun-ri Dolmen Park)
// 2. hwaseong-yunggeolleung (Hwaseong Yungneung and Geolleung Pine Forest Park)
// 3. yeongwol-jangneung (Yeongwol Jangneung Royal Tomb of King Danjong)

import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { bugeunri } from './lib/bugeunri.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUCKET,
  PALETTE,
  createHeritageBuilder,
  exportHeritageGlb,
  addBox,
  addPillar,
  addTaperedBox,
  addStrut,
  addPolyFrustum,
  addEntasisPillar,
  addMatbaeRoof,
  addStonePodium,
  addDancheongBand,
  addHongsalmun,
  addTumulusMound,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addWillowTree,
  addStoneWall,
  addStoneLantern,
  addLotusPond,
  addFlagstoneWalkway,
  addJeongjaPavilion,
  addMemorialStele,
  addParkBench,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_m5_gg_gw';

// ============================================================================
// Shared Architectural Helpers for M5 Heritage Sites
// ============================================================================

/**
 * Helper: Sculpted tilted multi-faceted megalith capstone (deopgaedol)
 * built from an irregular octagonal/faceted granite hull so dolmens look
 * authentically megalithic rather than flat cubes.
 */
function addDolmenCapstone(b, {
  cx = 0, cz = 0, baseY = 2.4,
  rx = 3.55, rz = 2.75, thick = 1.25,
  tiltX = 0.07, tiltZ = -0.04, ry = 0.08,
  topHex = '#b2aca0', midHex = '#9e988c', underHex = '#7c766c', lichenHex = '#8d917e',
} = {}) {
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const xf = (lx, ly, lz) => {
    const dy = lx * tiltX + lz * tiltZ;
    return [
      cx + lx * cosR + lz * sinR,
      baseY + ly + dy,
      cz - lx * sinR + lz * cosR,
    ];
  };

  // Irregular 10-sided megalith contour (natural granite fracture profile)
  const contour = [
    [1.00, 0.02],
    [0.86, 0.62],
    [0.42, 0.96],
    [-0.18, 1.00],
    [-0.74, 0.80],
    [-1.02, 0.24],
    [-0.96, -0.38],
    [-0.56, -0.88],
    [0.12, -0.98],
    [0.72, -0.72],
  ];
  const n = contour.length;

  const ringPts = (scaleXY, yOff, domeY = 0) =>
    contour.map(([ux, uz], idx) => {
      const ridgeVar = ((idx * 37) % 7 - 3) * 0.025;
      return xf(ux * rx * scaleXY, yOff + domeY * (1 - 0.15 * Math.abs(ux)) + ridgeVar, uz * rz * scaleXY);
    });

  const rBot = ringPts(0.84, 0.0, 0);
  const rMidLow = ringPts(1.00, thick * 0.36, 0);
  const rMidHigh = ringPts(0.94, thick * 0.78, 0.04);
  const rTop = ringPts(0.62, thick * 1.00, 0.10);
  const botCenter = xf(0, 0.06, 0);
  const topCenter = xf(-0.08 * rx, thick * 1.12, 0.04 * rz);

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const bandColA = i % 3 === 0 ? lichenHex : (i % 2 === 0 ? midHex : '#948e82');
    const bandColB = i % 2 === 0 ? topHex : '#a6a094';
    // Lower bevel (underside overhang)
    b.pushQuad(0, rBot[j], rBot[i], rMidLow[i], rMidLow[j], underHex);
    // Main rugged vertical-ish edge face
    b.pushQuad(0, rMidLow[j], rMidLow[i], rMidHigh[i], rMidHigh[j], bandColA);
    // Upper chamfer shoulder
    b.pushQuad(0, rMidHigh[j], rMidHigh[i], rTop[i], rTop[j], bandColB);
    // Top cap fan
    b.pushTri(0, topCenter, rTop[j], rTop[i], i % 4 === 0 ? lichenHex : topHex);
    // Bottom underside cap fan (visible looking into dolmen chamber)
    b.pushTri(0, botCenter, rBot[i], rBot[j], '#676259');
  }
}

/**
 * Helper: Sculpted upright granite megalith slab (goyimdol) supporting a dolmen capstone.
 */
function addDolmenSupportSlab(b, {
  cx = 0, cz = 0, y0 = 0, y1 = 2.55,
  halfX = 2.35, halfZ = 0.28, leanZ = 0, ry = 0,
  hex = '#979185', darkHex = '#7c766c',
} = {}) {
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const xf = (lx, y, lz) => [
    cx + lx * cosR + lz * sinR,
    y,
    cz - lx * sinR + lz * cosR,
  ];
  const ym = y0 + (y1 - y0) * 0.55;
  const botX = halfX * 1.06;
  const midX = halfX * 1.01;
  const topX = halfX * 0.90;
  const zB = halfZ * 1.15;
  const zM = halfZ * 1.02;
  const zT = halfZ * 0.85;

  const rings = [
    [
      xf(-botX, y0, zB),
      xf(botX, y0, zB),
      xf(botX, y0, -zB),
      xf(-botX, y0, -zB),
    ],
    [
      xf(-midX, ym, zM + leanZ * 0.5),
      xf(midX, ym, zM + leanZ * 0.5),
      xf(midX, ym, -zM + leanZ * 0.5),
      xf(-midX, ym, -zM + leanZ * 0.5),
    ],
    [
      xf(-topX, y1, zT + leanZ),
      xf(topX, y1, zT + leanZ),
      xf(topX, y1, -zT + leanZ),
      xf(-topX, y1, -zT + leanZ),
    ],
  ];

  for (let r = 0; r < 2; r++) {
    const col = r === 0 ? darkHex : hex;
    const a = rings[r];
    const e = rings[r + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.pushQuad(0, a[i], a[j], e[j], e[i], col);
    }
  }
  const top = rings[2];
  b.pushQuad(0, top[0], top[1], top[2], top[3], '#a8a296');
}

/**
 * Helper: Authentic T-shaped Joseon Royal Tomb Ceremonial Shrine (Jeongjagak).
 * Consists of a 3-bay E-W main sanctuary hall + 2-bay N-S projecting south porch
 * (baewicheong) on a stepped granite podium with twin ceremonial stone stairs
 * (east royal stairs + west spirit stairs), vermilion pillars, lattice doors with
 * warm glow panels, dancheong frieze, and intersecting matbae giwa roofs.
 */
function addJeongjagakShrine(b, {
  cx = 0, cz = 0, y = 0,
  mainHalfX = 5.2, mainHalfZ = 2.6,
  porchHalfX = 2.3, porchLen = 3.1,
  podiumH = 1.05, colH = 3.25,
  mainRidgeH = 6.75, porchRidgeH = 6.05,
} = {}) {
  const yFloor = y + podiumH;
  const yColTop = yFloor + colH;
  const porchCenterZ = cz + mainHalfZ + porchLen * 0.5;
  const porchSouthZ = cz + mainHalfZ + porchLen;

  // 1) Main sanctuary podium (north hall) with northern and side access steps
  addStonePodium(b, {
    cx, cz,
    halfX: mainHalfX, halfZ: mainHalfZ,
    y0: y, height: podiumH,
    stairs: [
      { side: 'N', offset: 0, width: 2.0, steps: 4, run: 1.15 },
    ],
  });

  // 2) Projecting south porch podium (T-stem) with twin ceremonial stairs (east king, west spirit)
  addStonePodium(b, {
    cx, cz: porchCenterZ,
    halfX: porchHalfX, halfZ: porchLen * 0.5 + 0.15,
    y0: y, height: podiumH,
    stairs: [
      { side: 'E', offset: 0.15, width: 1.65, steps: 5, run: 1.25 },
      { side: 'W', offset: 0.15, width: 1.65, steps: 5, run: 1.25 },
    ],
  });

  // Pine maru wooden floor deck across both wings
  addBox(b, cx - mainHalfX + 0.25, cx + mainHalfX - 0.25, yFloor, yFloor + 0.10, cz - mainHalfZ + 0.25, cz + mainHalfZ - 0.25, PALETTE.pineMaru, 0);
  addBox(b, cx - porchHalfX + 0.20, cx + porchHalfX - 0.20, yFloor, yFloor + 0.10, cz + mainHalfZ - 0.25, porchSouthZ - 0.20, PALETTE.pineMaru, 0);

  // 3) Main sanctuary hall enclosed plaster walls, timber framing, and warm glowing lattice panels
  const wallHX = mainHalfX - 0.45;
  const wallHZ = mainHalfZ - 0.45;
  // Back (North), East, and West solid lime plaster walls with dark walnut wainscot
  addBox(b, cx - wallHX, cx + wallHX, yFloor + 0.10, yFloor + 0.95, cz - wallHZ, cz - wallHZ + 0.20, '#6a4830', 0);
  addBox(b, cx - wallHX, cx + wallHX, yFloor + 0.95, yColTop - 0.25, cz - wallHZ, cz - wallHZ + 0.18, PALETTE.plaster, 0);
  for (const sx of [-1, 1]) {
    const wx0 = sx > 0 ? cx + wallHX - 0.18 : cx - wallHX;
    const wx1 = sx > 0 ? cx + wallHX : cx - wallHX + 0.18;
    addBox(b, wx0, wx1, yFloor + 0.10, yFloor + 0.95, cz - wallHZ, cz + wallHZ, '#6a4830', 0);
    addBox(b, wx0, wx1, yFloor + 0.95, yColTop - 0.25, cz - wallHZ, cz + wallHZ, PALETTE.plaster, 0);
    // Warm sanctuary window panel on east and west bays
    const gx = sx > 0 ? wx1 + 0.02 : wx0 - 0.02;
    if (sx > 0) {
      b.pushQuad(BUCKET.GLOW, [gx, yFloor + 1.15, cz + 0.95], [gx, yFloor + 1.15, cz - 0.95], [gx, yColTop - 0.55, cz - 0.95], [gx, yColTop - 0.55, cz + 0.95], PALETTE.glowSoft);
    } else {
      b.pushQuad(BUCKET.GLOW, [gx, yFloor + 1.15, cz - 0.95], [gx, yFloor + 1.15, cz + 0.95], [gx, yColTop - 0.55, cz + 0.95], [gx, yColTop - 0.55, cz - 0.95], PALETTE.glowSoft);
    }
  }

  // South face of main hall flanking the porch: ceremonial lattice doors with warm sanctuary glow
  for (const sx of [-1, 1]) {
    const xA = sx > 0 ? cx + porchHalfX - 0.15 : cx - wallHX + 0.18;
    const xB = sx > 0 ? cx + wallHX - 0.18 : cx - porchHalfX + 0.15;
    addBox(b, xA, xB, yFloor + 0.10, yFloor + 0.85, cz + wallHZ - 0.18, cz + wallHZ, '#6a4830', 0);
    addBox(b, xA, xB, yFloor + 0.85, yColTop - 0.28, cz + wallHZ - 0.16, cz + wallHZ - 0.02, '#5a3a25', 0);
    b.pushQuad(BUCKET.GLOW, [xA + 0.16, yFloor + 0.96, cz + wallHZ + 0.01], [xB - 0.16, yFloor + 0.96, cz + wallHZ + 0.01], [xB - 0.16, yColTop - 0.42, cz + wallHZ + 0.01], [xA + 0.16, yColTop - 0.42, cz + wallHZ + 0.01], PALETTE.glowWarm);
  }
  // Central altar screen glowing gently through the open porch
  b.pushQuad(BUCKET.GLOW, [cx - 1.55, yFloor + 0.95, cz + 0.20], [cx + 1.55, yFloor + 0.95, cz + 0.20], [cx + 1.55, yColTop - 0.45, cz + 0.20], [cx - 1.55, yColTop - 0.45, cz + 0.20], PALETTE.glowWarm);

  // 4) Vermilion entasis columns on granite chuseok bases (main hall 4x2 + porch 2x2)
  const mainXs = [-wallHX, -porchHalfX + 0.35, porchHalfX - 0.35, wallHX];
  const mainZs = [-wallHZ, wallHZ];
  for (const lx of mainXs) {
    for (const lz of mainZs) {
      addPolyFrustum(b, { cx: cx + lx, cz: cz + lz, y0: yFloor + 0.04, y1: yFloor + 0.26, r0: 0.25, r1: 0.20, sides: 6, hex: '#b6b0a4' });
      addEntasisPillar(b, cx + lx, cz + lz, yFloor + 0.26, yColTop, 0.17, 0.19, 0.15, PALETTE.crimson, 8);
    }
  }
  const porchZs = [cz + mainHalfZ + porchLen * 0.45, porchSouthZ - 0.38];
  for (const sx of [-1, 1]) {
    const px = cx + sx * (porchHalfX - 0.35);
    for (const pz of porchZs) {
      addPolyFrustum(b, { cx: px, cz: pz, y0: yFloor + 0.04, y1: yFloor + 0.26, r0: 0.24, r1: 0.19, sides: 6, hex: '#b6b0a4' });
      addEntasisPillar(b, px, pz, yFloor + 0.26, yColTop - 0.22, 0.16, 0.18, 0.14, PALETTE.crimson, 8);
    }
  }
  // Low red timber balustrades along the front edge of the porch
  const pFrontZ = porchSouthZ - 0.38;
  addStrut(b, [cx - porchHalfX + 0.35, yFloor + 0.72, pFrontZ], [cx + porchHalfX - 0.35, yFloor + 0.72, pFrontZ], 0.055, PALETTE.crimson, 0);
  addStrut(b, [cx - porchHalfX + 0.35, yFloor + 0.38, pFrontZ], [cx + porchHalfX - 0.35, yFloor + 0.38, pFrontZ], 0.04, '#7d4d2c', 0);

  // 5) Dancheong bracket friezes on main hall + porch
  addDancheongBand(b, {
    cx, cz,
    halfX: wallHX + 0.08, halfZ: wallHZ + 0.08,
    y0: yColTop - 0.20, height: 0.78,
    dapoCountX: 7, dapoCountZ: 3,
  });
  addDancheongBand(b, {
    cx, cz: porchCenterZ - 0.15,
    halfX: porchHalfX - 0.25, halfZ: porchLen * 0.5,
    y0: yColTop - 0.42, height: 0.68,
    dapoCountX: 3, dapoCountZ: 3,
    plaque: { side: 'S', width: 1.45, height: 0.62, lit: true },
  });

  // 6) Intersecting T-shaped matbae giwa roofs
  addMatbaeRoof(b, {
    cx, cz,
    ridgeHalf: mainHalfX + 1.15,
    slopeHalf: mainHalfZ + 1.10,
    eaveH: yColTop + 0.42,
    ridgeH: y + mainRidgeH,
    topH: y + mainRidgeH + 0.45,
    axis: 'x',
    rSegs: 4,
    sSegs: 3,
    addGlow: true,
    addJapsang: true,
  });
  addMatbaeRoof(b, {
    cx, cz: cz + mainHalfZ * 0.5 + porchLen * 0.55,
    ridgeHalf: porchLen * 0.5 + mainHalfZ * 0.55 + 0.75,
    slopeHalf: porchHalfX + 0.78,
    eaveH: yColTop + 0.16,
    ridgeH: y + porchRidgeH,
    topH: y + porchRidgeH + 0.36,
    axis: 'z',
    rSegs: 3,
    sSegs: 2,
    capNeg: false,
    capPos: true,
    addGlow: true,
    addJapsang: true,
  });
}

/**
 * Helper: Joseon Royal Tomb Sanctuary Stone Sculptures & Enclosures
 * (nanganseok balustrade ring, honryuseok stone altar table, muninseok civil officials,
 * seokyang/seokho stone sheep & tigers, and curved gokjang enclosing wall).
 */
function addRoyalTombSanctuary(b, {
  cx = 0, cz = -13.0, y = 1.4,
  moundR = 5.2, moundH = 3.7,
  withByeongpungseok = true,
  seed = 10,
} = {}) {
  // 1) Grassy Royal Tumulus Mound + Granite Retaining Ring
  addTumulusMound(b, {
    x: cx, z: cz, y,
    rx: moundR, rz: moundR, h: moundH,
    segs: 20, rings: 6,
    baseCurb: true,
    curbH: withByeongpungseok ? 0.74 : 0.48,
    curbHex: '#a9a398',
    sink: 0.35,
    seed,
  });

  // Carved radial byeongpungseok stone buttress panels (for Yungneung)
  if (withByeongpungseok) {
    const nButt = 12;
    for (let i = 0; i < nButt; i++) {
      const a = (i / nButt) * Math.PI * 2;
      const bx = cx + Math.cos(a) * (moundR + 0.22);
      const bz = cz + Math.sin(a) * (moundR + 0.22);
      addPolyFrustum(b, { cx: bx, cz: bz, y0: y - 0.1, y1: y + 0.78, r0: 0.20, r1: 0.16, sides: 6, hex: '#bbb5a8' });
    }
  }

  // 2) Octagonal-to-12-sided Granite Nanganseok Balustrade Posts & Rails around mound
  const railR = moundR + 0.85;
  const nPosts = 12;
  const postPts = [];
  for (let i = 0; i < nPosts; i++) {
    const a = (i / nPosts) * Math.PI * 2;
    const px = cx + Math.cos(a) * railR;
    const pz = cz + Math.sin(a) * railR;
    postPts.push([px, pz]);
    addPolyFrustum(b, { cx: px, cz: pz, y0: y - 0.05, y1: y + 1.05, r0: 0.14, r1: 0.12, sides: 6, hex: '#b8b2a6' });
    addPolyFrustum(b, { cx: px, cz: pz, y0: y + 1.05, y1: y + 1.24, r0: 0.15, r1: 0.04, sides: 6, hex: '#cac4b8' });
  }
  for (let i = 0; i < nPosts; i++) {
    const j = (i + 1) % nPosts;
    addStrut(b, [postPts[i][0], y + 0.78, postPts[i][1]], [postPts[j][0], y + 0.78, postPts[j][1]], 0.065, '#b2aca0', 0);
    addStrut(b, [postPts[i][0], y + 0.36, postPts[i][1]], [postPts[j][0], y + 0.36, postPts[j][1]], 0.045, '#9d978c', 0);
  }

  // 3) Honryuseok (Stone Spirit Table) directly south of mound
  const altZ = cz + moundR + 1.85;
  addBox(b, cx - 1.35, cx + 1.35, y, y + 0.18, altZ - 0.85, altZ + 0.85, '#9c968b', 0);
  for (const sx of [-0.85, 0.85]) {
    for (const sz of [-0.42, 0.42]) {
      addPolyFrustum(b, { cx: cx + sx, cz: altZ + sz, y0: y + 0.18, y1: y + 0.68, r0: 0.24, r1: 0.22, sides: 8, hex: '#aba59a' });
    }
  }
  addBox(b, cx - 1.28, cx + 1.28, y + 0.68, y + 0.96, altZ - 0.76, altZ + 0.76, '#c4beb2', 0);

  // 4) Jangmyeongdeung Stone Lantern south of Honryuseok
  addStoneLantern(b, {
    x: cx, z: altZ + 1.65, y,
    scale: 0.84, glow: true, style: 'seokdeung',
  });

  // 5) Carved Stone Guardian Figures flanking the tomb terrace:
  //    Muninseok (civil officials) + Seokyang/Seokho (stone sheep & tigers) + Mangjuseok pillars
  for (const sx of [-1, 1]) {
    // Tall Mangjuseok beacon pillar
    const mx = cx + sx * (moundR + 2.05);
    const mz = cz + moundR + 0.85;
    addPolyFrustum(b, { cx: mx, cz: mz, y0: y, y1: y + 0.30, r0: 0.32, r1: 0.26, sides: 8, hex: '#9e988d' });
    addPolyFrustum(b, { cx: mx, cz: mz, y0: y + 0.30, y1: y + 2.35, r0: 0.16, r1: 0.13, sides: 8, hex: '#b6b0a4' });
    addPolyFrustum(b, { cx: mx, cz: mz, y0: y + 2.35, y1: y + 2.68, r0: 0.22, r1: 0.04, sides: 8, hex: '#c6c0b4' });

    // Muninseok (civil official statue) on the lower fore-court flanks
    const fx = cx + sx * (moundR - 0.65);
    const fz = altZ + 1.35;
    addBox(b, fx - 0.36, fx + 0.36, y, y + 0.24, fz - 0.36, fz + 0.36, '#969085', 0);
    addTaperedBox(b, fx - 0.30, fx + 0.30, fz - 0.24, fz + 0.24, fx - 0.24, fx + 0.24, fz - 0.20, fz + 0.20, y + 0.24, y + 1.62, '#b0aaa0', true, 0);
    addPolyFrustum(b, { cx: fx, cz: fz, y0: y + 1.62, y1: y + 2.04, r0: 0.21, r1: 0.17, sides: 8, hex: '#bbb5aa' });
    addBox(b, fx - 0.24, fx + 0.24, y + 2.02, y + 2.24, fz - 0.20, fz + 0.20, '#8d877d', 0);

    // Stone Sheep & Tiger guardians (Seokyang + Seokho) beside mound
    for (const [oz, len] of [[-1.6, 0.92], [1.4, 1.05]]) {
      const gx = cx + sx * (moundR + 1.65);
      const gz = cz + oz;
      addBox(b, gx - 0.32, gx + 0.32, y, y + 0.22, gz - len * 0.5, gz + len * 0.5, '#969085', 0);
      addBox(b, gx - 0.26, gx + 0.26, y + 0.22, y + 0.86, gz - len * 0.42, gz + len * 0.42, '#b2aca0', 0);
      addPolyFrustum(b, { cx: gx, cz: gz + len * 0.32, y0: y + 0.72, y1: y + 1.14, r0: 0.20, r1: 0.14, sides: 6, hex: '#beb8ac' });
    }
  }

  // 6) Curved Crescent Gokjang Enclosing Wall behind the mound (5 hanok-wall segments)
  const gokR = moundR + 2.35;
  const startA = -Math.PI * 0.92;
  const endA = -Math.PI * 0.08;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const a0 = startA + (i / segs) * (endA - startA);
    const a1 = startA + ((i + 1) / segs) * (endA - startA);
    addStoneWall(b, {
      x0: cx + Math.cos(a0) * gokR,
      z0: cz + Math.sin(a0) * gokR,
      x1: cx + Math.cos(a1) * gokR,
      z1: cz + Math.sin(a1) * gokR,
      y,
      height: 1.48,
      thick: 0.46,
      style: 'hanok',
    });
  }
}

/**
 * Helper: Raised two-tier Joseon Royal Tomb Chamdo Spirit Road
 * (higher western shindo spirit lane + lower eastern eodo royal lane).
 */
function addChamdoSpiritRoad(b, { cx = 0, zStart = 16.8, zEnd = 6.2, y = 0 } = {}) {
  const zMin = Math.min(zStart, zEnd);
  const zMax = Math.max(zStart, zEnd);
  // Base gravel apron
  addBox(b, cx - 1.55, cx + 1.55, y, y + 0.04, zMin, zMax, '#9d978c', 0);
  // Higher western Shindo (spirit lane)
  addFlagstoneWalkway(b, {
    x0: cx - 0.62, z0: zMax, x1: cx - 0.62, z1: zMin,
    width: 1.12, y: y + 0.12, slabLen: 1.15, border: true, seed: 301,
  });
  // Slightly lower eastern Eodo (king's lane)
  addFlagstoneWalkway(b, {
    x0: cx + 0.62, z0: zMax, x1: cx + 0.62, z1: zMin,
    width: 1.12, y: y + 0.05, slabLen: 1.15, border: true, seed: 307,
  });
}

// ============================================================================
// Landmark 1: Ganghwa Bugeun-ri Table Dolmen Park (ganghwa-bugeunri-dolmen)
// ============================================================================

async function buildGanghwaDolmen() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.78, 0.60, 0.30],
    seed: 501,
  });

  // 1) Prehistoric meadow plinth + terrain skirt (DEM dropBelowCenter = 2.03 m -> skirtDepth = 3.6 m)
  addTerrainPlinthSkirt(b, {
    x0: -16.0, x1: 16.0, z0: -14.5, z1: 14.5,
    topY: 0, skirtDepth: 3.6,
    topHex: '#5d763c', sideHex: '#7d776e', copingHex: '#9d968a',
    batter: 0.45, courses: 2,
  });

  bugeunri(b);

  // 4 warm bronze monument uplights illuminating the Great Dolmen at night
  for (const [ux, uz] of [[-5.6, 1.4], [2.6, 1.4], [-5.6, -4.4], [2.6, -4.4]]) {
    addBox(b, ux - 0.18, ux + 0.18, 0, 0.32, uz - 0.18, uz + 0.18, '#3d3b37', 0);
    addBox(b, ux - 0.13, ux + 0.13, 0.32, 0.40, uz - 0.13, uz + 0.13, PALETTE.glowWarm, BUCKET.GLOW);
  }

  // 4) Secondary Prehistoric Dolmens and Megaliths across the meadow
  // Eastern capstone dolmen
  addDolmenSupportSlab(b, { cx: 9.2, cz: -3.45, y0: 0, y1: 1.18, halfX: 0.95, halfZ: 0.22, ry: 0.22 });
  addDolmenSupportSlab(b, { cx: 9.2, cz: -2.15, y0: 0, y1: 1.12, halfX: 0.92, halfZ: 0.22, ry: 0.20 });
  addDolmenCapstone(b, {
    cx: 9.2, cz: -2.8, baseY: 1.08,
    rx: 1.75, rz: 1.30, thick: 0.68,
    tiltX: -0.05, tiltZ: 0.04, ry: 0.25,
    topHex: '#a9a397', midHex: '#948e83',
  });

  // Northwestern small table dolmen
  addDolmenSupportSlab(b, { cx: -10.8, cz: -4.75, y0: 0, y1: 1.05, halfX: 0.80, halfZ: 0.20, ry: -0.18 });
  addDolmenSupportSlab(b, { cx: -10.8, cz: -3.65, y0: 0, y1: 1.00, halfX: 0.78, halfZ: 0.20, ry: -0.16 });
  addDolmenCapstone(b, {
    cx: -10.8, cz: -4.2, baseY: 0.96,
    rx: 1.45, rz: 1.08, thick: 0.58,
    tiltX: 0.04, tiltZ: -0.03, ry: -0.22,
    topHex: '#ada79b', midHex: '#979186',
  });

  // Southwestern low megalith boulder cluster
  addDolmenCapstone(b, {
    cx: -10.6, cz: 4.8, baseY: 0.05,
    rx: 1.15, rz: 0.85, thick: 0.62,
    tiltX: 0.03, tiltZ: 0.02, ry: 0.55,
    topHex: '#a39d92', midHex: '#8d877c',
  });

  // 5) Flagstone Park Plaza, Walkways & Stepping-Stone Trails
  // Southern entry promenade
  addFlagstoneWalkway(b, { x0: -1.5, z0: 14.2, x1: -1.5, z1: 9.8, width: 3.4, y: 0.01, slabLen: 1.25, border: true, seed: 511 });
  // East-West central park promenade in front of the viewing deck
  addFlagstoneWalkway(b, { x0: -11.5, z0: 10.6, x1: 10.5, z1: 10.6, width: 2.3, y: 0.01, slabLen: 1.2, border: true, seed: 513 });
  // Viewing promenade looping between main dolmen and timber deck
  addFlagstoneWalkway(b, { x0: -8.5, z0: 4.5, x1: 7.2, z1: 4.5, width: 2.1, y: 0.01, slabLen: 1.15, border: true, seed: 515 });
  // East loop path up toward the eastern dolmen & pavilion
  addFlagstoneWalkway(b, { x0: 6.8, z0: 10.2, x1: 6.8, z1: -1.5, width: 1.9, y: 0.01, slabLen: 1.15, border: true, seed: 517 });
  // Stepping stones leading to the NW dolmen
  addFlagstoneWalkway(b, { x0: -7.8, z0: 4.5, x1: -10.2, z1: -2.2, width: 1.4, y: 0.01, stepping: true, slabLen: 0.95, seed: 519 });

  // 6) Timber Viewing Deck & Interpretive Plaque facing the Great Dolmen
  addBox(b, -5.2, 2.4, 0.0, 0.28, 6.2, 9.2, '#5a4533', 0);
  // Cedar deck planks
  for (let i = 0; i < 6; i++) {
    const z0 = 6.24 + i * 0.49;
    const z1 = z0 + 0.45;
    addBox(b, -5.15, 2.35, 0.28, 0.34, z0, z1, i % 2 === 0 ? PALETTE.pineMaru : '#875e38', 0);
  }
  // Access steps on south side of deck
  addBox(b, -2.6, -0.2, 0.0, 0.17, 9.2, 9.65, '#8c643c', 0);
  // Low timber viewing rail on deck corners (leaving center open)
  for (const [rx0, rx1] of [[-5.1, -3.0], [0.2, 2.3]]) {
    addStrut(b, [rx0, 0.34, 6.28], [rx0, 1.05, 6.28], 0.05, '#593d28', 0);
    addStrut(b, [rx1, 0.34, 6.28], [rx1, 1.05, 6.28], 0.05, '#593d28', 0);
    addStrut(b, [rx0, 1.02, 6.28], [rx1, 1.02, 6.28], 0.045, '#6e4c32', 0);
  }
  // Interpretive heritage sign kiosk on deck
  addBox(b, -4.6, -3.4, 0.34, 1.08, 6.55, 6.90, '#423b34', 0);
  b.pushQuad(BUCKET.GLOW, [-4.52, 0.72, 6.92], [-3.48, 0.72, 6.92], [-3.48, 1.02, 6.92], [-4.52, 1.02, 6.92], PALETTE.glowSoft);
  addParkBench(b, { x: -3.2, z: 8.35, y: 0.34, ry: Math.PI, length: 1.85, style: 'timber' });
  addParkBench(b, { x: 0.4, z: 8.35, y: 0.34, ry: Math.PI, length: 1.85, style: 'timber' });

  // 7) 6-Sided Heritage Viewing Pavilion (Jeongja) at SE meadow overlook
  addJeongjaPavilion(b, {
    x: 11.4, z: 6.4, y: 0.0,
    radius: 2.55, sides: 6, ry: Math.PI / 6,
    podiumH: 0.58, colH: 2.45, roofH: 1.95, openBay: 2, glow: true,
  });

  // 8) Carved Granite Heritage Stele near southern entrance
  addMemorialStele(b, { x: -7.6, z: 8.4, y: 0.0, ry: 0.15, scale: 0.94, withPavilion: false, glow: true });

  // Low granite terrace boundary walls along northern backdrop edge
  addStoneWall(b, { x0: -15.4, z0: -13.6, x1: 15.4, z1: -13.6, y: 0, height: 1.05, thick: 0.52, style: 'terrace' });
  addStoneWall(b, { x0: -15.4, z0: -13.6, x1: -15.4, z1: -4.5, y: 0, height: 1.00, thick: 0.48, style: 'terrace' });

  // 9) Lush Korean Red Pine & Zelkova Backdrop Grove framing north and west meadow edges
  const pines = [
    { x: -12.8, z: -10.8, scale: 1.24, leanX: 0.35, leanZ: 0.30, seed: 521 },
    { x: -7.2, z: -10.4, scale: 1.34, leanX: -0.25, leanZ: 0.35, seed: 523 },
    { x: -1.0, z: -10.6, scale: 1.28, leanX: 0.22, leanZ: 0.28, seed: 527 },
    { x: 5.5, z: -10.5, scale: 1.22, leanX: -0.32, leanZ: 0.25, seed: 529 },
    { x: 12.2, z: -9.8, scale: 1.15, leanX: -0.40, leanZ: 0.30, seed: 531 },
    { x: -13.2, z: 0.6, scale: 1.08, leanX: 0.42, leanZ: -0.12, seed: 533 },
  ];
  for (const p of pines) addKoreanPine(b, { ...p, y: 0, detail: 'medium' });

  addZelkovaTree(b, { x: 12.6, z: -3.2, y: 0, scale: 1.06, seed: 541, detail: 'medium' });
  addZelkovaTree(b, { x: -12.4, z: 10.4, y: 0, scale: 1.08, seed: 547, detail: 'medium' });

  // 10) Park Trail Lanterns, Traditional Entrance Stone Lanterns, and Meadow Benches
  addStoneLantern(b, { x: -4.1, z: 13.0, y: 0, scale: 0.85, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 1.1, z: 13.0, y: 0, scale: 0.85, glow: true, style: 'seokdeung' });
  for (const [lx, lz] of [[-9.6, 11.8], [5.2, 11.8], [8.2, 2.2], [-8.0, 3.1], [4.8, -5.2]]) {
    addStoneLantern(b, { x: lx, z: lz, y: 0, scale: 0.92, glow: true, style: 'park' });
  }
  addParkBench(b, { x: 4.5, z: 12.1, y: 0, ry: Math.PI, length: 1.8, style: 'granite' });
  addParkBench(b, { x: -5.2, z: 12.1, y: 0, ry: Math.PI, length: 1.8, style: 'granite' });
  addParkBench(b, { x: 8.6, z: 1.4, y: 0, ry: -Math.PI / 2, length: 1.75, style: 'timber' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/ganghwa-bugeunri-dolmen.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'ganghwa_dolmen', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('ganghwa-bugeunri-dolmen', outPath);
  return stats;
}

// ============================================================================
// Landmark 2: Hwaseong Yungneung and Geolleung Pine Forest Park
//             (hwaseong-yunggeolleung) - WATER SITE (Gonshinji Lotus Pond)
// ============================================================================

async function buildHwaseongYunggeolleung() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    waterOpts: { rough: 0.12, metal: 0.18 },
    emissive: [0.76, 0.58, 0.28],
    seed: 601,
  });

  // 1) Sanctuary plinth & deep terrain skirt (DEM dropBelowCenter = 6.25 m -> skirtDepth = 6.0 m, yOff = -0.45)
  addTerrainPlinthSkirt(b, {
    x0: -17.0, x1: 17.0, z0: -21.0, z1: 21.0,
    topY: 0, skirtDepth: 6.0,
    topHex: '#59713b', sideHex: '#7d776e', copingHex: '#9d978b',
    batter: 0.55, courses: 3,
  });

  // 2) Southern Ceremonial Entrance: Red Hongsalmun Gate + Granite Panwi Worship Terrace
  addHongsalmun(b, { cx: -1.8, cz: 17.8, y: 0.02, width: 4.0, height: 4.8, spikes: 9 });
  // Panwi (square worship terrace immediately west of Hongsalmun)
  addBox(b, -6.2, -4.0, 0.0, 0.24, 15.6, 17.8, '#b2aca0', 0);
  addBox(b, -6.35, -3.85, 0.0, 0.12, 15.45, 17.95, '#958f84', 0);

  // 3) Raised Two-Level Granite Chamdo Spirit Road (Hongsalmun -> Jeongjagak)
  addChamdoSpiritRoad(b, { cx: -1.8, zStart: 17.4, zEnd: 6.2, y: 0.0 });
  // Southern entry flagstone apron + east branch walkway toward Gonshinji lotus pond
  addFlagstoneWalkway(b, { x0: -1.8, z0: 20.6, x1: -1.8, z1: 17.9, width: 3.4, y: 0.01, slabLen: 1.0, border: true, seed: 611 });
  addFlagstoneWalkway(b, { x0: -0.2, z0: 11.4, x1: 4.8, z1: 11.4, width: 2.0, y: 0.01, slabLen: 1.1, border: true, seed: 613 });
  addFlagstoneWalkway(b, { x0: 4.8, z0: 16.5, x1: 4.8, z1: 3.2, width: 1.9, y: 0.01, slabLen: 1.15, border: true, seed: 615 });

  // 4) T-Shaped Jeongjagak Ceremonial Shrine on the main N-S axis
  addJeongjagakShrine(b, {
    cx: -1.8, cz: 0.4, y: 0.0,
    mainHalfX: 5.2, mainHalfZ: 2.6,
    porchHalfX: 2.3, porchLen: 3.0,
    podiumH: 1.05, colH: 3.25,
    mainRidgeH: 6.75, porchRidgeH: 6.05,
  });

  // 5) Bigak Stele Pavilion east of Jeongjagak
  addMemorialStele(b, { x: 8.2, z: -0.6, y: 0.0, ry: 0, scale: 1.0, withPavilion: true, glow: true });
  addFlagstoneWalkway(b, { x0: 4.2, z0: 0.4, x1: 6.4, z1: -0.4, width: 1.5, y: 0.01, slabLen: 0.9, border: false, seed: 617 });

  // 6) Glossy Gonshinji Lotus Pond (WATER BUCKET) on the SE Sanctuary Lawn
  //    Traditional square-pond round-island (bangji-wondo) with lotus pads, blossoms & pine islet
  addLotusPond(b, {
    cx: 10.6, cz: 10.8, rx: 4.6, rz: 4.3, y: 0.02,
    shape: 'rect', withIsland: true, islandRadius: 1.55,
    withBridge: false, lotusCount: 18, seed: 621,
  });
  // Timber viewing deck edge along the western shore of Gonshinji pond
  addBox(b, 4.9, 5.9, 0.02, 0.32, 8.6, 13.0, PALETTE.pineMaru, 0);
  addStrut(b, [5.82, 0.32, 8.7], [5.82, 0.95, 8.7], 0.05, '#5a3e28', 0);
  addStrut(b, [5.82, 0.32, 12.9], [5.82, 0.95, 12.9], 0.05, '#5a3e28', 0);
  addStrut(b, [5.82, 0.92, 8.7], [5.82, 0.92, 12.9], 0.045, '#6d4c31', 0);

  // 7) Raised Northern Royal Tomb Terrace (Yungneung with carved byeongpungseok & guardians)
  const terraceY = 1.45;
  addBox(b, -12.8, 9.8, 0.0, terraceY, -20.2, -6.4, '#5a733b', 0);
  // Battered granite terrace retaining walls flanking the central ceremonial steps
  addStoneWall(b, { x0: -12.8, z0: -6.3, x1: -3.5, z1: -6.3, y: 0.0, height: terraceY + 0.08, thick: 0.56, style: 'terrace' });
  addStoneWall(b, { x0: -0.1, z0: -6.3, x1: 9.8, z1: -6.3, y: 0.0, height: terraceY + 0.08, thick: 0.56, style: 'terrace' });
  addStoneWall(b, { x0: -12.8, z0: -20.2, x1: -12.8, z1: -6.3, y: 0.0, height: terraceY + 0.06, thick: 0.50, style: 'terrace' });
  addStoneWall(b, { x0: 9.8, z0: -20.2, x1: 9.8, z1: -6.3, y: 0.0, height: terraceY + 0.06, thick: 0.50, style: 'terrace' });

  // Central granite staircase ascending from Jeongjagak rear courtyard to royal tomb terrace
  const nSteps = 6;
  for (let i = 0; i < nSteps; i++) {
    const f0 = i / nSteps;
    const f1 = (i + 1) / nSteps;
    const sy = terraceY * (1 - f0);
    const sz0 = -6.3 + f0 * 2.1;
    const sz1 = -6.3 + f1 * 2.1;
    addBox(b, -3.4, -0.2, 0.0, sy, sz0, sz1, i % 2 === 0 ? '#bfb9ad' : '#aba599', 0);
  }
  for (const sx of [-3.55, -0.05]) {
    addBox(b, sx - 0.14, sx + 0.14, 0.0, terraceY + 0.18, -6.3, -5.2, '#b8b2a6', 0);
    addBox(b, sx - 0.14, sx + 0.14, 0.0, terraceY * 0.58, -5.2, -4.15, '#b8b2a6', 0);
  }

  addRoyalTombSanctuary(b, {
    cx: -1.8, cz: -13.6, y: terraceY,
    moundR: 5.0, moundH: 3.75,
    withByeongpungseok: true,
    seed: 630,
  });

  // 8) Ancient Korean Red Pine Forest Park (Songnim) + Weeping Willow by Gonshinji Pond
  const pines = [
    // Upper royal tomb ridge pines
    { x: -13.8, z: -17.5, y: 0, scale: 1.38, leanX: 0.38, leanZ: 0.25, seed: 641 },
    { x: 12.6, z: -17.2, y: 0, scale: 1.34, leanX: -0.35, leanZ: 0.22, seed: 643 },
    { x: -13.6, z: -8.2, y: 0, scale: 1.28, leanX: 0.30, leanZ: 0.15, seed: 647 },
    { x: 13.0, z: -7.8, y: 0, scale: 1.24, leanX: -0.32, leanZ: 0.18, seed: 653 },
    // Western pine grove flanking the chamdo & shrine
    { x: -13.2, z: 1.5, y: 0, scale: 1.26, leanX: 0.40, leanZ: -0.10, seed: 659 },
    { x: -12.6, z: 9.8, y: 0, scale: 1.22, leanX: 0.35, leanZ: 0.20, seed: 661 },
    { x: -11.4, z: 17.2, y: 0, scale: 1.16, leanX: 0.28, leanZ: -0.25, seed: 667 },
    // Eastern pine accents
    { x: 13.4, z: 1.4, y: 0, scale: 1.18, leanX: -0.34, leanZ: 0.20, seed: 673 },
    { x: 5.4, z: 18.0, y: 0, scale: 1.12, leanX: -0.25, leanZ: -0.30, seed: 677 },
  ];
  for (const p of pines) addKoreanPine(b, { ...p, detail: 'medium' });

  // Graceful weeping willow overhanging the SE shore of Gonshinji lotus pond
  addWillowTree(b, { x: 14.4, z: 16.4, y: 0, scale: 1.05, seed: 683, detail: 'medium' });

  // 9) Heritage Park Lanterns & Resting Benches
  addStoneLantern(b, { x: -4.4, z: 13.2, y: 0, scale: 0.86, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 1.0, z: 13.2, y: 0, scale: 0.86, glow: true, style: 'seokdeung' });
  for (const [lx, lz] of [[4.2, 6.2], [4.2, 16.2], [14.8, 5.4], [-8.8, 6.4]]) {
    addStoneLantern(b, { x: lx, z: lz, y: 0, scale: 0.92, glow: true, style: 'park' });
  }
  addParkBench(b, { x: 3.4, z: 9.2, y: 0, ry: -Math.PI / 2, length: 1.8, style: 'timber' });
  addParkBench(b, { x: 3.4, z: 13.6, y: 0, ry: -Math.PI / 2, length: 1.8, style: 'timber' });
  addParkBench(b, { x: -8.6, z: 14.5, y: 0, ry: Math.PI / 2, length: 1.8, style: 'granite' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/hwaseong-yunggeolleung.glb');
  return exportHeritageGlb(b, { prefix: 'hwaseong_yunggeolleung', outPath });
}

// ============================================================================
// Landmark 3: Yeongwol Jangneung Royal Tomb of King Danjong
//             (yeongwol-jangneung) - SLOPED HILLSIDE SITE
// ============================================================================

async function buildYeongwolJangneung() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.76, 0.58, 0.28],
    seed: 701,
  });

  // 1) Lower hillside plinth & generous slope skirt (DEM dropBelowCenter = 2.41 m, sloped -> skirtDepth = 4.8 m)
  addTerrainPlinthSkirt(b, {
    x0: -16.0, x1: 16.0, z0: -20.0, z1: 20.0,
    topY: 0, skirtDepth: 4.8,
    topHex: '#5a733b', sideHex: '#79736a', copingHex: '#9c968b',
    batter: 0.52, courses: 3,
  });

  // 2) Lower Southern Courtyard (y = 0): Hongsalmun Gate, Panwi, Chamdo Spirit Road
  addHongsalmun(b, { cx: 0.0, cz: 17.6, y: 0.02, width: 3.8, height: 4.6, spikes: 7 });
  addBox(b, -4.4, -2.4, 0.0, 0.24, 15.6, 17.6, '#b2aca0', 0);
  addChamdoSpiritRoad(b, { cx: 0.0, zStart: 17.2, zEnd: 9.0, y: 0.0 });
  addFlagstoneWalkway(b, { x0: 0.0, z0: 19.6, x1: 0.0, z1: 17.8, width: 3.2, y: 0.01, slabLen: 0.9, border: true, seed: 711 });
  // East & West courtyard connecting paths
  addFlagstoneWalkway(b, { x0: -8.6, z0: 11.4, x1: 9.2, z1: 11.4, width: 1.9, y: 0.01, slabLen: 1.15, border: true, seed: 713 });
  addFlagstoneWalkway(b, { x0: -8.6, z0: 11.0, x1: -8.6, z1: 7.4, width: 1.7, y: 0.01, slabLen: 1.0, border: false, seed: 715 });

  // 3) T-Shaped Jeongjagak Ceremonial Shrine (lower terrace)
  addJeongjagakShrine(b, {
    cx: 0.0, cz: 3.6, y: 0.0,
    mainHalfX: 4.8, mainHalfZ: 2.4,
    porchHalfX: 2.15, porchLen: 2.8,
    podiumH: 0.98, colH: 3.10,
    mainRidgeH: 6.45, porchRidgeH: 5.80,
  });

  // 4) Bigak Stele Pavilion & Baesikdan Memorial Altar on East Courtyard
  addMemorialStele(b, { x: 8.8, z: 3.8, y: 0.0, ry: 0, scale: 0.95, withPavilion: true, glow: true });
  // Low stone Baesikdan altar honoring King Danjong's loyal retainers
  addBox(b, 7.6, 10.6, 0.0, 0.34, 12.6, 14.8, '#a7a196', 0);
  addBox(b, 8.2, 10.0, 0.34, 0.84, 13.1, 14.3, '#bbb5a9', 0);

  // 5) Yeongcheon Stone Spirit Well (영천) on West Courtyard (matte stone well + small roofed frame)
  const wx = -8.6;
  const wz = 5.8;
  addBox(b, wx - 1.55, wx + 1.55, 0.0, 0.24, wz - 1.55, wz + 1.55, '#a6a094', 0);
  // Square granite wellhead curb around dark recessed stone basin
  addBox(b, wx - 0.88, wx + 0.88, 0.24, 0.86, wz + 0.62, wz + 0.88, '#bab4a8', 0);
  addBox(b, wx - 0.88, wx + 0.88, 0.24, 0.86, wz - 0.88, wz - 0.62, '#bab4a8', 0);
  addBox(b, wx - 0.88, wx - 0.62, 0.24, 0.86, wz - 0.62, wz + 0.62, '#b0aaa0', 0);
  addBox(b, wx + 0.62, wx + 0.88, 0.24, 0.86, wz - 0.62, wz + 0.62, '#b0aaa0', 0);
  addBox(b, wx - 0.62, wx + 0.62, 0.24, 0.42, wz - 0.62, wz + 0.62, '#3d4547', 0);
  // 4 crimson timber posts + protective small matbae giwa well roof
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPillar(b, wx + sx * 1.18 - 0.08, wx + sx * 1.18 + 0.08, 0.24, 2.38, wz + sz * 1.18 - 0.08, wz + sz * 1.18 + 0.08, PALETTE.crimson, 0);
    }
  }
  addMatbaeRoof(b, {
    cx: wx, cz: wz,
    ridgeHalf: 1.75, slopeHalf: 1.70,
    eaveH: 2.32, ridgeH: 3.32, topH: 3.58,
    axis: 'x', rSegs: 2, sSegs: 2, addGlow: true, addJapsang: false,
  });

  // 6) Hillside Retaining Embankment & Grand Stepped Granite Ascent Stairway (y = 0 -> 2.5 m)
  const hillY = 2.50;
  // Upper hilltop turf terrace plateau behind the retaining wall
  addBox(b, -15.6, 15.6, 0.0, hillY, -19.6, -5.8, '#587139', 0);
  // Battered granite hillside retaining wall on west & east flanks of the central stairway
  addStoneWall(b, { x0: -15.6, z0: -5.6, x1: -2.0, z1: -5.6, y: 0.0, height: hillY + 0.14, thick: 0.66, style: 'terrace' });
  addStoneWall(b, { x0: 2.0, z0: -5.6, x1: 15.6, z1: -5.6, y: 0.0, height: hillY + 0.14, thick: 0.66, style: 'terrace' });
  addStoneWall(b, { x0: -15.6, z0: -19.6, x1: -15.6, z1: -5.6, y: 0.0, height: hillY + 0.10, thick: 0.52, style: 'terrace' });
  addStoneWall(b, { x0: 15.6, z0: -19.6, x1: 15.6, z1: -5.6, y: 0.0, height: hillY + 0.10, thick: 0.52, style: 'terrace' });
  addStoneWall(b, { x0: -15.6, z0: -19.6, x1: 15.6, z1: -19.6, y: 0.0, height: hillY + 0.10, thick: 0.52, style: 'terrace' });

  // 11-step grand granite hillside stairway (3.6 m wide, fully walkable center axis)
  const nSteps = 11;
  const stairLen = 4.6;
  for (let i = 0; i < nSteps; i++) {
    const f0 = i / nSteps;
    const f1 = (i + 1) / nSteps;
    const sy = hillY * (1 - f0);
    const sz0 = -5.8 + f0 * stairLen;
    const sz1 = -5.8 + f1 * stairLen;
    addBox(b, -1.8, 1.8, 0.0, sy, sz0, sz1, i % 2 === 0 ? '#c0bab0' : '#aba599', 0);
  }
  // Stepped granite cheek parapets flanking the ascent stairs
  for (const sx of [-1.95, 1.95]) {
    addBox(b, sx - 0.16, sx + 0.16, 0.0, hillY + 0.25, -5.8, -4.2, '#b6b0a4', 0);
    addBox(b, sx - 0.16, sx + 0.16, 0.0, hillY * 0.68, -4.2, -2.6, '#b6b0a4', 0);
    addBox(b, sx - 0.16, sx + 0.16, 0.0, hillY * 0.36, -2.6, -1.1, '#b6b0a4', 0);
  }

  // 7) Upper Hilltop Royal Tomb of King Danjong (mound + nanganseok + guardians + gokjang)
  addRoyalTombSanctuary(b, {
    cx: 0.0, cz: -13.6, y: hillY,
    moundR: 4.5, moundH: 3.45,
    withByeongpungseok: false,
    seed: 730,
  });

  // 8) Iconic Bowed Korean Red Pine Sanctuary Forest (leaning inward toward King Danjong's tomb!)
  const upperPines = [
    { x: -11.8, z: -17.0, scale: 1.28, seed: 741 },
    { x: 11.8, z: -17.0, scale: 1.24, seed: 743 },
    { x: -12.4, z: -10.8, scale: 1.20, seed: 747 },
    { x: 12.4, z: -10.8, scale: 1.22, seed: 751 },
    { x: -8.6, z: -7.4, scale: 1.06, seed: 757 },
    { x: 8.6, z: -7.4, scale: 1.08, seed: 761 },
  ];
  for (const p of upperPines) {
    // Compute gentle inward bow vector toward King Danjong's mound at (0, -13.6)
    const dx = 0.0 - p.x;
    const dz = -13.6 - p.z;
    const d = Math.hypot(dx, dz) || 1;
    addKoreanPine(b, {
      x: p.x, z: p.z, y: hillY,
      scale: p.scale,
      leanX: (dx / d) * 0.72,
      leanZ: (dz / d) * 0.72,
      seed: p.seed,
      detail: 'medium',
    });
  }

  // Lower courtyard red pines + southern entrance zelkova accent trees
  const lowerPines = [
    { x: -13.0, z: -0.8, scale: 1.22, leanX: 0.42, leanZ: -0.35, seed: 769 },
    { x: 13.0, z: -0.6, scale: 1.20, leanX: -0.42, leanZ: -0.35, seed: 773 },
    { x: -12.6, z: 12.4, scale: 1.12, leanX: 0.35, leanZ: -0.20, seed: 779 },
    { x: 12.8, z: 10.0, scale: 1.10, leanX: -0.32, leanZ: -0.22, seed: 781 },
  ];
  for (const p of lowerPines) addKoreanPine(b, { ...p, y: 0, detail: 'medium' });

  addZelkovaTree(b, { x: -11.6, z: 16.8, y: 0, scale: 1.02, seed: 787, detail: 'medium' });
  addZelkovaTree(b, { x: 11.4, z: 17.0, y: 0, scale: 1.04, seed: 791, detail: 'medium' });

  // 9) Warm Stone Lanterns, Park Trail Lamps, and Lower Courtyard Benches
  addStoneLantern(b, { x: -2.8, z: -0.8, y: 0, scale: 0.85, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 2.8, z: -0.8, y: 0, scale: 0.85, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -2.9, z: 14.8, y: 0, scale: 0.82, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 2.9, z: 14.8, y: 0, scale: 0.82, glow: true, style: 'seokdeung' });
  for (const [lx, lz] of [[-5.6, 10.0], [5.8, 10.0], [-10.8, 4.2], [11.2, 6.4]]) {
    addStoneLantern(b, { x: lx, z: lz, y: 0, scale: 0.90, glow: true, style: 'park' });
  }
  addParkBench(b, { x: -5.4, z: 12.8, y: 0, ry: Math.PI, length: 1.8, style: 'timber' });
  addParkBench(b, { x: 5.4, z: 12.8, y: 0, ry: Math.PI, length: 1.8, style: 'timber' });
  addParkBench(b, { x: -5.6, z: 7.4, y: 0, ry: Math.PI / 2, length: 1.75, style: 'granite' });

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/yeongwol-jangneung.glb');
  return exportHeritageGlb(b, { prefix: 'yeongwol_jangneung', outPath });
}

// ============================================================================
// Main Pipeline: Generate GLBs, Sample 5-Point DEM, Write Manifests & Batch
// ============================================================================

async function main() {
  const siteSpecs = [
    {
      id: 'ganghwa-bugeunri-dolmen',
      name: '강화 부근리 지석묘 공원',
      enName: 'Ganghwa Bugeun-ri Dolmen Park',
      gu: '인천 강화군',
      enGu: 'Ganghwa, Incheon',
      lat: 37.77306,
      lon: 126.43750,
      hx: 16.0,
      hz: 14.5,
      yOff: -0.25,
      coll: [
        [-5.4, 2.5, -4.5, 1.5, 4.4],
        [7.4, 11.0, -4.2, -1.4, 2.0],
        [-12.3, -9.3, -5.4, -3.0, 1.8],
        [8.7, 14.1, 3.7, 9.1, 7.6],
        [-8.5, -6.7, 7.6, 9.2, 3.0],
      ],
      notes: 'Original procedural GLB exterior of Ganghwa Bugeun-ri Table Dolmen Park (UNESCO World Heritage Dolmen Sites, Historic Site No. 137) in Ganghwa, Incheon, generated by scripts/gen-gyeonggi-gangwon-unesco-parks.mjs. Bugeun-ri granite table dolmen (6.5 x 5.2 m cap, 2.6 m overall height per https://ko.wikipedia.org/wiki/강화_부근리_지석묘) modeled with scripts/lib/bugeunri.mjs. Inclined supports, fractures and overhang estimated from https://commons.wikimedia.org/wiki/File:Ganghwa_Bugeun-ri_dolmen.jpg and https://commons.wikimedia.org/wiki/File:Dolmen_at_Ganghwa_Island.jpg without photo pixels. The soil bed and night lighting, secondary prehistoric meadow dolmens, cedar timber viewing deck, hexagonal jeongja viewing pavilion, carved granite heritage stele, flagstone plaza walkways, Korean red pine and zelkova backdrop grove, park trail lanterns, and dressed terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildGanghwaDolmen,
    },
    {
      id: 'hwaseong-yunggeolleung',
      name: '화성 융릉과 건릉 송림공원',
      enName: 'Hwaseong Yungneung and Geolleung Pine Forest Park',
      gu: '경기 화성시',
      enGu: 'Hwaseong, Gyeonggi',
      lat: 37.21165,
      lon: 126.99386,
      hx: 17.0,
      hz: 21.0,
      yOff: -0.45,
      coll: [
        [-7.2, 3.6, -2.5, 6.2, 7.4],
        [6.3, 10.1, -2.5, 1.3, 5.0],
        [-8.2, 4.6, -19.4, -7.8, 6.2],
        [5.8, 15.4, 6.3, 15.3, 2.0],
      ],
      notes: 'Original procedural GLB exterior of Hwaseong Yungneung and Geolleung Royal Tombs Pine Forest Park (UNESCO World Heritage Royal Tombs of the Joseon Dynasty, Historic Site No. 206) in Hwaseong, Gyeonggi, generated by scripts/gen-gyeonggi-gangwon-unesco-parks.mjs. Ceremonial south-to-north sanctuary featuring red Hongsalmun spiked spirit gate, granite panwi worship terrace, two-level chamdo spirit road, T-shaped Jeongjagak ceremonial shrine with intersecting matbae giwa roofs and warm evening sanctuary glow, bigak stele pavilion, glossy Gonshinji lotus pond with central pine islet and weeping willow, raised royal tumulus terrace with byeongpungseok retaining stones, nanganseok balustrade, stone altar and guardians, ancient Korean red pine forest, lanterns, and slope-calibrated terrain plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildHwaseongYunggeolleung,
    },
    {
      id: 'yeongwol-jangneung',
      name: '영월 장릉 단종 능원',
      enName: 'Yeongwol Jangneung Royal Tomb of King Danjong',
      gu: '강원 영월군',
      enGu: 'Yeongwol, Gangwon',
      lat: 37.19627,
      lon: 128.45256,
      hx: 16.0,
      hz: 20.0,
      yOff: -0.35,
      coll: [
        [-5.2, 5.2, 0.9, 8.9, 7.0],
        [6.9, 10.7, 1.9, 5.7, 4.8],
        [-10.2, -7.0, 4.2, 7.4, 3.8],
        [-6.2, 6.2, -19.0, -8.6, 6.8],
        [-15.4, -2.2, -6.2, -5.0, 3.0],
        [2.2, 15.4, -6.2, -5.0, 3.0],
      ],
      notes: 'Original procedural GLB exterior of Yeongwol Jangneung Royal Tomb of King Danjong (UNESCO World Heritage Royal Tombs of the Joseon Dynasty, Historic Site No. 196) in Yeongwol, Gangwon, generated by scripts/gen-gyeonggi-gangwon-unesco-parks.mjs. Two-tier hillside royal tomb sanctuary featuring lower courtyard red Hongsalmun gate, granite chamdo spirit road, T-shaped Jeongjagak ceremonial shrine with warm night glow, bigak stele pavilion, Baesikdan memorial altar, Yeongcheon stone spirit well with roofed timber shelter, grand central granite stairway ascending the stone-revetted hillside to the upper royal tumulus mound with nanganseok balustrade, stone guardians, crescent gokjang wall, iconic bowed Korean red pine sanctuary forest, zelkova entrance trees, lanterns, and hillside plinth skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
      build: buildYeongwolJangneung,
    },
  ];

  // Sample 5 DEM points (center + 4 footprint corners) per landmark in one batch call
  const demPts = [];
  for (const s of siteSpecs) {
    const [cx, cz] = latLonToXZ(s.lat, s.lon, REPO_ROOT);
    demPts.push(
      [cx, cz],
      [cx - s.hx, cz - s.hz],
      [cx + s.hx, cz - s.hz],
      [cx - s.hx, cz + s.hz],
      [cx + s.hx, cz + s.hz]
    );
  }
  const demVals = sampleDemPoints(demPts, DEM_CACHE);

  const batchLandmarks = [];
  for (let i = 0; i < siteSpecs.length; i++) {
    const s = siteSpecs[i];
    const stats = await s.build();
    const subDem = demVals.slice(i * 5, i * 5 + 5);
    const centerDemY = Number(subDem[0].toFixed(2));
    const minCornerDem = Math.min(...subDem);
    const maxCornerDem = Math.max(...subDem);

    const halfDiag = Math.hypot(stats.spanX, stats.spanZ) / 2;
    const hVal = Number(stats.maxY.toFixed(1));
    const rVal = Math.ceil(halfDiag) + 2;
    const exclR = Math.ceil(halfDiag) + 2;
    const treeClearR = Math.ceil(halfDiag) + 4;

    // Write contributions/assets/<id>.json (origin is [lon, lat], longitude FIRST!)
    const manifestDoc = {
      id: s.id,
      kind: 'landmark',
      name: `${s.enName} (${s.name})`,
      files: [`models/heroes/${s.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [s.lon, s.lat],
      notes: s.notes,
    };
    const manifestPath = path.join(REPO_ROOT, 'contributions/assets', `${s.id}.json`);
    fs.writeFileSync(manifestPath, JSON.stringify(manifestDoc, null, 2) + '\n', 'utf8');

    batchLandmarks.push({
      hero: {
        id: s.id,
        name: s.name,
        gu: s.gu,
        lat: s.lat,
        lon: s.lon,
        h: hVal,
        exclusionRadius: exclR,
        kr: 1,
        est: 1,
      },
      demY: centerDemY,
      meta: {
        id: s.id,
        r: rVal,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${s.id}.glb`,
        ry: 0,
        coll: s.coll,
        yOff: s.yOff,
      },
      treeClear: [s.lat, s.lon, treeClearR, `지방 랜드마크 ${s.name}`],
      i18n: {
        [s.name]: s.enName,
        [s.gu]: s.enGu,
      },
    });

    console.log(
      `[OK] ${s.id}: tris=${stats.triangles}, bytes=${stats.bytes}, draws=${stats.drawCalls}, `
      + `span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, `
      + `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], h=${hVal}, `
      + `demY=${centerDemY} (corners ${minCornerDem.toFixed(2)}..${maxCornerDem.toFixed(2)}), r=${rVal}`
    );
  }

  // Write declarative batch manifest outside public/data/
  const batchDoc = {
    batch: 'gyeonggi-gangwon-unesco-parks',
    testFile: 'tests/gyeonggi-gangwon-unesco-parks.mjs',
    landmarks: batchLandmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/gyeonggi-gangwon-unesco-parks.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

if(process.argv.includes('--ganghwa-only')) console.log(await buildGanghwaDolmen());
else await main();
