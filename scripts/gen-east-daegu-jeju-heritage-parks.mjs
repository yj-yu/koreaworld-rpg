// Procedural 3D heritage park generator for M6:
//   1. daegu-dodongseowon         (대구 도동서원과 은행나무 정원, UNESCO Seowon, Treasure No. 350)
//   2. jeju-seongeup-folk-village (제주 성읍민속마을 남문과 느티나무 광장, National Folklore Heritage No. 188)
//   (gangneung-gyeongpodae is already provided upstream on main and preserved untouched.)
//
// Run:
//   TERRARIUM_CACHE=/tmp/terrarium_east_daegu_jeju node scripts/gen-east-daegu-jeju-heritage-parks.mjs

import {tablet,hallJoinery} from './lib/seowon-joinery.mjs';
import {markHeritageGlb} from './lib/heritage-watermark.mjs';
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
  addPaljakRoof,
  addMatbaeRoof,
  addStonePodium,
  addDancheongBand,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addGinkgoTree,
  addBlob,
  addStoneWall,
  addStoneLantern,
  addFlagstoneWalkway,
  addMemorialStele,
  addParkBench,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_m6_edj';

function rotXZ(x, z, cx, cz, ry) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return [cx + x * c + z * s, cz - x * s + z * c];
}

function addLocalBox(b, cx, cz, ry, lx0, lx1, y0, y1, lz0, lz1, hex, bucket = 0, top = true) {
  const xa = Math.min(lx0, lx1), xb = Math.max(lx0, lx1);
  const ya = Math.min(y0, y1), yb = Math.max(y0, y1);
  const za = Math.min(lz0, lz1), zb = Math.max(lz0, lz1);
  const xf = (x, y, z) => {
    const [wx, wz] = rotXZ(x, z, cx, cz, ry);
    return [wx, y, wz];
  };
  const p00 = xf(xa, ya, zb), p10 = xf(xb, ya, zb), p11 = xf(xb, yb, zb), p01 = xf(xa, yb, zb);
  const q00 = xf(xb, ya, za), q10 = xf(xa, ya, za), q11 = xf(xa, yb, za), q01 = xf(xb, yb, za);
  b.pushQuad(bucket, p00, p10, p11, p01, hex);
  b.pushQuad(bucket, q00, q10, q11, q01, hex);
  b.pushQuad(bucket, p10, q00, q01, p11, hex);
  b.pushQuad(bucket, q10, p00, p01, q11, hex);
  if (top) b.pushQuad(bucket, p01, p11, q01, q11, hex);
}

function addStairFlight(b, {
  cx = 0, zStart = 4.6, zEnd = 0.6, width = 4.8,
  yStart = 0.05, yEnd = 1.65, steps = 8,
  treadHex = '#c5bfb3', riserHex = '#a6a094', cheekHex = '#b2aca0',
} = {}) {
  const hw = width * 0.5;
  const dz = (zEnd - zStart) / steps;
  const dy = (yEnd - yStart) / steps;
  for (let i = 0; i < steps; i++) {
    const za = zStart + i * dz;
    const zb = zEnd;
    const ya = yStart + i * dy;
    const yb = yStart + (i + 1) * dy;
    addBox(b, cx - hw, cx + hw, ya, yb, Math.min(za, zb), Math.max(za, zb), i % 2 === 0 ? treadHex : riserHex, 0);
  }
  // Stepped granite cheek-walls (sometsdol) flanking stairs.
  const cheekW = 0.42;
  const zMin = Math.min(zStart, zEnd);
  const zMax = Math.max(zStart, zEnd);
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? cx - hw - cheekW : cx + hw;
    const x1 = sx < 0 ? cx - hw : cx + hw + cheekW;
    // Lower and upper cheek blocks following stair slope.
    addBox(b, x0, x1, yStart, yStart + (yEnd - yStart) * 0.55 + 0.25, zMin, zMax, cheekHex, 0);
    const midZ = (zStart + zEnd) * 0.5;
    const upZ0 = zEnd < zStart ? zEnd : midZ;
    const upZ1 = zEnd < zStart ? midZ : zEnd;
    addBox(b, x0, x1, yStart + (yEnd - yStart) * 0.55, yEnd + 0.28, upZ0, upZ1, '#bfb9ad', 0);
    // Coping cap along cheek slope.
    addStrut(
      b,
      [(x0 + x1) * 0.5, yStart + 0.42, zStart],
      [(x0 + x1) * 0.5, yEnd + 0.32, zEnd],
      0.16,
      '#cbc5b9',
      0
    );
  }
}

function addBalustradeRun(b, x0, z0, x1, z1, yBase, height = 0.78, postCount = 6, railHex = '#8c3c2c', postHex = '#6c4228') {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  // Top crimson handrail + mid rail + lower curb.
  addStrut(b, [x0, yBase + height, z0], [x1, yBase + height, z1], 0.065, railHex, 0);
  addStrut(b, [x0, yBase + height * 0.52, z0], [x1, yBase + height * 0.52, z1], 0.045, postHex, 0);
  addStrut(b, [x0, yBase + 0.10, z0], [x1, yBase + 0.10, z1], 0.055, '#593622', 0);
  for (let i = 0; i <= postCount; i++) {
    const t = i / postCount;
    const px = x0 + dx * t;
    const pz = z0 + dz * t;
    const hw = (i === 0 || i === postCount) ? 0.08 : 0.055;
    addBox(b, px - hw, px + hw, yBase, yBase + height + 0.06, pz - hw, pz + hw, postHex, 0);
  }
}

function addHangingLantern(b, x, y, z, scale = 1.0) {
  const r = 0.22 * scale;
  const h = 0.42 * scale;
  // Cord & wooden cap.
  addBox(b, x - 0.03 * scale, x + 0.03 * scale, y, y + 0.28 * scale, z - 0.03 * scale, z + 0.03 * scale, '#3b2c20', 0);
  addBox(b, x - r * 1.15, x + r * 1.15, y - 0.07 * scale, y, z - r * 1.15, z + r * 1.15, '#473022', 0);
  // Warm hanji lantern core in GLOW bucket.
  addBox(b, x - r, x + r, y - h, y - 0.07 * scale, z - r, z + r, PALETTE.glowWarm, BUCKET.GLOW, { top: false, bottom: true });
  // Bottom finial trim.
  addBox(b, x - r * 0.8, x + r * 0.8, y - h - 0.07 * scale, y - h, z - r * 0.8, z + r * 0.8, '#473022', 0);
}

// ============================================================================
// 1. Daegu Dodong Seowon & Ginkgo Garden (대구 도동서원과 은행나무 정원)
// ============================================================================
function addDormitoryWing(b, { cx, cz, y = 0.05, faceDir = 1 }) {
  // 3-bay scholar dormitory (Dongjae / Seojae) facing inward toward x = 0.
  const halfX = 1.85;
  const halfZ = 3.25;
  const yPlinth = addStonePodium(b, {
    cx, cz, halfX: halfX + 0.22, halfZ: halfZ + 0.22,
    y0: y, height: 0.58,
    baseHex: '#928c80', bodyHex: '#aba599', capHex: '#c4beb2', stairs: [],
  });
  const yWallTop = yPlinth + 2.35;
  // Plaster wall body + wooden toetmaru veranda strip on courtyard side.
  const vx0 = faceDir > 0 ? cx + halfX - 0.55 : cx - halfX;
  const vx1 = faceDir > 0 ? cx + halfX : cx - halfX + 0.55;
  addBox(b, vx0, vx1, yPlinth, yPlinth + 0.26, cz - halfZ, cz + halfZ, PALETTE.pineMaru, 0);
  const bx0 = faceDir > 0 ? cx - halfX : cx - halfX + 0.52;
  const bx1 = faceDir > 0 ? cx + halfX - 0.52 : cx + halfX;
  addBox(b, bx0, bx1, yPlinth, yWallTop, cz - halfZ + 0.12, cz + halfZ - 0.12, PALETTE.plaster, 0);

  // Dark walnut columns along courtyard & rear edges.
  for (const dz of [-3.1, -1.05, 1.05, 3.1]) {
    for (const dx of [-halfX + 0.08, halfX - 0.08]) {
      addPillar(b, cx + dx - 0.10, cx + dx + 0.10, yPlinth, yWallTop, cz + dz - 0.10, cz + dz + 0.10, PALETTE.walnut, 0);
    }
  }
  // Upper timber lintel band.
  addPillar(b, cx - halfX - 0.04, cx + halfX + 0.04, yWallTop - 0.24, yWallTop, cz - halfZ - 0.04, cz + halfZ + 0.04, '#5a3b26', 0);

  // Warm glowing hanji sliding lattice doors facing the inner courtyard.
  const doorX = faceDir > 0 ? bx1 + 0.02 : bx0 - 0.02;
  for (const dz of [-2.05, 0, 2.05]) {
    const zA = cz + dz - 0.58;
    const zB = cz + dz + 0.58;
    const dY0 = yPlinth + 0.34;
    const dY1 = yWallTop - 0.42;
    if (faceDir > 0) {
      b.pushQuad(BUCKET.GLOW, [doorX, dY0, zB], [doorX, dY0, zA], [doorX, dY1, zA], [doorX, dY1, zB], PALETTE.glowSoft);
    } else {
      b.pushQuad(BUCKET.GLOW, [doorX, dY0, zA], [doorX, dY0, zB], [doorX, dY1, zB], [doorX, dY1, zA], PALETTE.glowSoft);
    }
    // Wood muntin vertical frame bars.
    addBox(b, doorX - 0.03, doorX + 0.03, dY0, dY1, zA - 0.04, zA + 0.04, '#4d3221', 0);
    addBox(b, doorX - 0.03, doorX + 0.03, dY0, dY1, zB - 0.04, zB + 0.04, '#4d3221', 0);
  }

  // Gabled matbae roof aligned along Z axis.
  addMatbaeRoof(b, {
    cx, cz,
    ridgeHalf: halfZ + 0.72, slopeHalf: halfX + 0.92,
    eaveH: yWallTop - 0.08, ridgeH: yWallTop + 1.95, topH: yWallTop + 2.38,
    axis: 'z', rSegs: 3, sSegs: 2, tileHexB: '#353b44', addGlow: false, addJapsang: false,
  });
}

function buildDodongSeowon(skirtDepth) {
  const b = createHeritageBuilder({ seed: 631 });
  const yGround = 0.05;

  // Hillside terrace plinth skirt calibrated for north-sloping Nakdong River valley.
  addTerrainPlinthSkirt(b, {
    x0: -15.6, x1: 15.6, z0: -17.0, z1: 17.0,
    topY: yGround, skirtDepth,
    topHex: '#b9af9b', sideHex: '#7d776d', copingHex: '#aba497',
    batter: 0.46, courses: 3, topSurface: true,
  });

  // Subtle turf planting beds on front-flank & rear hillside margins.
  addBox(b, -15.2, -9.8, yGround, yGround + 0.04, -16.6, -6.5, '#7c8b5e', 0);
  addBox(b, 9.8, 15.2, yGround, yGround + 0.04, -16.6, -6.5, '#7c8b5e', 0);
  addBox(b, -15.2, 15.2, yGround, yGround + 0.04, 14.8, 16.7, '#6f7e55', 0);

  // Axial flagstone walkway from front ginkgo plaza (-Z) through Suwollu into inner courtyard.
  addFlagstoneWalkway(b, { x0: 0, z0: -16.6, x1: 0, z1: -2.2, width: 2.8, y: yGround + 0.02, border: true, seed: 632 });
  addFlagstoneWalkway(b, { x0: 0, z0: -2.2, x1: 0, z1: 4.8, width: 2.6, y: yGround + 0.02, border: true, seed: 633 });
  // Cross walkway in front ginkgo plaza toward monumental tree and stele.
  addFlagstoneWalkway(b, { x0: -9.0, z0: -10.0, x1: 8.5, z1: -10.0, width: 1.9, y: yGround + 0.02, border: true, seed: 634 });

  // Iconic 400-year monumental golden autumn ginkgo tree in front plaza with octagonal stone curb.
  const gkX = -5.4;
  const gkZ = -13.0;
  addPolyFrustum(b, {
    cx: gkX, cz: gkZ, y0: yGround, y1: yGround + 0.56,
    r0: 2.05, r1: 1.95, sides: 8, hex: '#aba498',
  });
  addPolyFrustum(b, {
    cx: gkX, cz: gkZ, y0: yGround + 0.50, y1: yGround + 0.58,
    r0: 1.72, r1: 1.72, sides: 8, hex: '#6c7a52',
  });
  addGinkgoTree(b, { x: gkX, z: gkZ, y: yGround + 0.54, scale: 1.28, autumn: true, seed: 635, detail: 'high' });
  // The old ginkgo has a broad spreading crown above the retaining ring.
  for(let i=0;i<13;i++){
    const a=i*2.4,r=2.7+.87*Math.sin(i*7.3);
    const x=gkX+Math.cos(a)*r,z=gkZ+Math.sin(a)*r,y=5.8+1.34*Math.cos(i*3.7);
    addStrut(b,[gkX,3.1+.1*i,gkZ],[x,y,z],.09,'#574738',0);
    addBlob(b,{x,y,z,rx:1.6,ry:1.21,rz:1.42,shadeHex:'#93611c',midHex:'#d5a22a',
      sunHex:'#f4d340',jit:.26,sub:1,flattenBottom:.72,seed:1307+i});
  }
  // Companion autumn ginkgo on east front plaza.
  addGinkgoTree(b, { x: 10.6, z: -13.6, y: yGround, scale: 0.96, autumn: true, seed: 636, detail: 'medium' });

  // Memorial stele & granite seating under the golden ginkgo plaza.
  addMemorialStele(b, { x: 6.2, z: -12.8, y: yGround, ry: Math.PI, scale: 1.05, withPavilion: false, glow: true });
  addParkBench(b, { x: -8.6, z: -12.6, y: yGround, ry: Math.PI * 0.45, length: 1.8, style: 'granite' });
  addParkBench(b, { x: 3.4, z: -12.4, y: yGround, ry: -0.25, length: 1.8, style: 'timber' });

  // Suwollu (수월루) 2-story gate pavilion at z = -4.8 (open central walkable passage x in [-1.8, 1.8]).
  const suCz = -4.8;
  const suHalfX = 5.4;
  const suHalfZ = 2.15;
  const ySuDeck = yGround + 2.55;
  const ySuTop = yGround + 5.30;

  // East & west lower dressed-granite wing bases leaving a 3.6 m wide central walkway.
  addStonePodium(b, { cx: -3.85, cz: suCz, halfX: 1.75, halfZ: 2.25, y0: yGround, height: 0.82 });
  addStonePodium(b, { cx: 3.85, cz: suCz, halfX: 1.75, halfZ: 2.25, y0: yGround, height: 0.82 });
  // Lower gate timber columns & elevated upper pavilion columns.
  for (const lx of [-5.2, -2.25, 2.25, 5.2]) {
    for (const lz of [-1.95, 1.95]) {
      const yBase = Math.abs(lx) > 2.1 ? yGround + 0.82 : yGround;
      addPolyFrustum(b, { cx: lx, cz: suCz + lz, y0: yBase, y1: yBase + 0.25, r0: 0.28, r1: 0.22, sides: 8, hex: '#b6b0a4' });
      addEntasisPillar(b, lx, suCz + lz, yBase + 0.25, ySuTop, 0.20, 0.21, 0.18, PALETTE.walnut, 8);
    }
  }
  // Upper open maru floor deck & carved wooden balustrades on Suwollu.
  addBox(b, -suHalfX - 0.15, suHalfX + 0.15, ySuDeck - 0.20, ySuDeck + 0.12, suCz - suHalfZ - 0.15, suCz + suHalfZ + 0.15, '#6b4328', 0);
  addBox(b, -suHalfX - 0.08, suHalfX + 0.08, ySuDeck + 0.12, ySuDeck + 0.20, suCz - suHalfZ - 0.08, suCz + suHalfZ + 0.08, PALETTE.pineMaru, 0);
  addBalustradeRun(b, -suHalfX, suCz - suHalfZ, suHalfX, suCz - suHalfZ, ySuDeck + 0.20, 0.72, 8, '#7a3b29', '#5a3822');
  addBalustradeRun(b, -suHalfX, suCz + suHalfZ, suHalfX, suCz + suHalfZ, ySuDeck + 0.20, 0.72, 8, '#7a3b29', '#5a3822');
  addBalustradeRun(b, -suHalfX, suCz - suHalfZ, -suHalfX, suCz + suHalfZ, ySuDeck + 0.20, 0.72, 4, '#7a3b29', '#5a3822');
  addBalustradeRun(b, suHalfX, suCz - suHalfZ, suHalfX, suCz + suHalfZ, ySuDeck + 0.20, 0.72, 4, '#7a3b29', '#5a3822');

  // Restrained timber/dancheong lintel band + Suwollu north-facing plaque.
  const ySuBandTop = addDancheongBand(b, {
    cx: 0, cz: suCz, halfX: suHalfX + 0.05, halfZ: suHalfZ + 0.05,
    y0: ySuTop - 0.18, height: 0.72, dapoCountX: 7, dapoCountZ: 3,
  });
  addPaljakRoof(b, {
    cx: 0, cz: suCz,
    eaveX: 7.0, eaveZ: 3.65, ridgeX: 4.1,
    eaveH: ySuBandTop - 0.06, ridgeH: 8.10, topH: 8.70,
    eaveLift: 0.55, ridgeLift: 0.22, xSegs: 5, zSegs: 2,
    tileHexB: '#353b44', addGlow: false, glowHex: PALETTE.glowWarm,
  });
  addHangingLantern(b, 0, ySuDeck - 0.18, suCz, 0.95);
  addHangingLantern(b, -3.5, ySuTop - 0.24, suCz, 0.85);
  addHangingLantern(b, 3.5, ySuTop - 0.24, suCz, 0.85);

  // Signature striped tile-and-earth kkotdam perimeter walls (Treasure No. 350!).
  const wallX = 12.6;
  addStoneWall(b, { x0: -wallX, z0: suCz, x1: -5.5, z1: suCz, y: yGround, height: 2.05, thick: 0.56, style: 'kkotdam' });
  addStoneWall(b, { x0: 5.5, z0: suCz, x1: wallX, z1: suCz, y: yGround, height: 2.05, thick: 0.56, style: 'kkotdam' });
  addStoneWall(b, { x0: -wallX, z0: suCz, x1: -wallX, z1: 15.0, y: yGround, height: 2.05, thick: 0.56, style: 'kkotdam' });
  addStoneWall(b, { x0: wallX, z0: suCz, x1: wallX, z1: 15.0, y: yGround, height: 2.05, thick: 0.56, style: 'kkotdam' });
  addStoneWall(b, { x0: -wallX, z0: 15.0, x1: wallX, z1: 15.0, y: yGround, height: 2.15, thick: 0.58, style: 'kkotdam' });

  // Inner courtyard flanking East & West Dormitory Wings (Dongjae / Seojae).
  addDormitoryWing(b, { cx: -9.2, cz: 1.5, y: yGround, faceDir: 1 });
  addDormitoryWing(b, { cx: 9.2, cz: 1.5, y: yGround, faceDir: -1 });

  // Elevated Jungjeongdang (중정당, Treasure No. 350) Lecture Hall Terrace & Hall.
  const hallCz = 10.4;
  const hallHalfX = 7.8;
  const hallHalfZ = 3.8;
  // Stepped granite retaining podium (famous multi-course stone terrace of Dodong Seowon).
  const yHallTerr = addStonePodium(b, {
    cx: 0, cz: hallCz, halfX: 8.8, halfZ: 4.5,
    y0: yGround, height: 1.65,
    baseHex: '#8d877c', bodyHex: '#a7a095', capHex: '#c4beb2', stairs: [],
  });
  // Decorative kkotdam wing walls flanking the lecture terrace step-up.
  addStoneWall(b, { x0: -12.4, z0: 6.2, x1: -8.6, z1: 6.2, y: yGround, height: 1.90, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: 8.6, z0: 6.2, x1: 12.4, z1: 6.2, y: yGround, height: 1.90, thick: 0.50, style: 'kkotdam' });

  // Stepped granite ascent staircase from inner courtyard up to Jungjeongdang terrace.
  addStairFlight(b, {
    cx: 0, zStart: 4.5, zEnd: 6.0, width: 4.0,
    yStart: yGround + 0.04, yEnd: yHallTerr, steps: 7,
  });

  // Main Jungjeongdang timber hall on second stone plinth course.
  const yHallBase = yHallTerr + 0.45;
  const yHallTop = yHallBase + 3.45; // 5.60 m
  addBox(b, -hallHalfX - 0.15, hallHalfX + 0.15, yHallTerr, yHallBase, hallCz - hallHalfZ - 0.15, hallCz + hallHalfZ + 0.15, '#aba498', 0);
  // Front wooden toetmaru veranda facing north (-Z) toward courtyard.
  addBox(b, -hallHalfX, hallHalfX, yHallBase, yHallBase + 0.28, hallCz - hallHalfZ, hallCz - hallHalfZ + 1.15, PALETTE.pineMaru, 0);
  // Cream plaster scholar hall walls set behind the veranda.
  addBox(b, -hallHalfX + 0.18, hallHalfX - 0.18, yHallBase, yHallTop, hallCz - hallHalfZ + 1.05, hallCz + hallHalfZ - 0.15, PALETTE.plaster, 0);

  // Entasis timber columns across front (6 columns = 5 bays) and rear.
  const hColXs = [-7.6, -4.56, -1.52, 1.52, 4.56, 7.6];
  for (const cx of hColXs) {
    addEntasisPillar(b, cx, hallCz - hallHalfZ + 0.12, yHallBase, yHallTop, 0.21, 0.22, 0.19, PALETTE.walnut, 8);
    addEntasisPillar(b, cx, hallCz + hallHalfZ - 0.12, yHallBase, yHallTop, 0.20, 0.21, 0.18, PALETTE.walnut, 8);
  }
  for (const cz of [hallCz - 1.2, hallCz + 1.2]) {
    addEntasisPillar(b, -hallHalfX + 0.12, cz, yHallBase, yHallTop, 0.20, 0.21, 0.18, PALETTE.walnut, 8);
    addEntasisPillar(b, hallHalfX - 0.12, cz, yHallBase, yHallTop, 0.20, 0.21, 0.18, PALETTE.walnut, 8);
  }

  // Warm hanji lattice doors & transoms across all 5 front bays (facing -Z).
  const zDoor = hallCz - hallHalfZ + 1.03;
  for (let i = 0; i < 5; i++) {
    const xA = hColXs[i] + 0.42;
    const xB = hColXs[i + 1] - 0.42;
    const dY0 = yHallBase + 0.36;
    const dY1 = yHallTop - 0.56;
    b.pushQuad(BUCKET.GLOW, [xB, dY0, zDoor], [xA, dY0, zDoor], [xA, dY1, zDoor], [xB, dY1, zDoor], PALETTE.glowWarm);
    // Lattice wood frames.
    const xm = (xA + xB) * 0.5;
    addBox(b, xm - 0.04, xm + 0.04, dY0, dY1, zDoor - 0.04, zDoor + 0.04, '#4e3322', 0);
    addBox(b, xA, xB, (dY0 + dY1) * 0.5 - 0.04, (dY0 + dY1) * 0.5 + 0.04, zDoor - 0.04, zDoor + 0.04, '#4e3322', 0);
  }

  // Dancheong & bracket frieze with Jungjeongdang north-facing calligraphy plaque.
  const yHallBandTop = addDancheongBand(b, {
    cx: 0, cz: hallCz, halfX: hallHalfX + 0.08, halfZ: hallHalfZ + 0.08,
    y0: yHallTop - 0.16, height: 0.84, dapoCountX: 9, dapoCountZ: 5,
  });

  // Jungjeongdang has a gabled matbae roof, with two tablets over the centre bay.
  tablet(b,5.41,-7.39,-1);
  tablet(b,5.66,6.11,-1);
  tablet(b,4.83,6.11,-1,.93);
  hallJoinery(b,hColXs,6.72,-1,yHallBase+.28,yHallTop,yHallBandTop-.08,.37,9.65);
  // White paper bands around the front columns honour Kim Goeng-pil.
  for(const cx of hColXs) addPolyFrustum(b, {
    cx,cz:6.72,y0:yHallTop-.92,y1:yHallTop-.71,r0:.224,r1:.222,sides:8,hex:'#e5dbc3',
  });
  // Jointed stone blocks across the retaining wall, leaving the stair clear.
  for(const sign of [-1,1]) for(let row=0;row<4;row++){
    let edge=2.04;
    for(let i=0;edge<8.74;i++){
      const next=Math.min(8.75,edge+.83+.54*(1+Math.sin(i*17+row*3)));
      const y=yGround+.4*row;
      addBox(b,sign>0?edge:-next,sign>0?next:-edge,y,y+.38,5.81,5.98,['#938875','#b3a697','#a69881'][(i+row)%3]);
      edge=next+.016;
    }
  }
  addMatbaeRoof(b, {
    cx:0, cz:hallCz, ridgeHalf:9.65, slopeHalf:5.55,
    eaveH:yHallBandTop-.08, ridgeH:10.96, topH:11.4,
    eaveLift:.37, ridgeLift:.26, rSegs:8, sSegs:5, tileHexB:'#353b44', addGlow:false, addJapsang:false,
  });

  // Warm stone lanterns illuminating front plaza & inner seowon courtyard.
  addStoneLantern(b, { x: -2.4, z: -15.4, y: yGround, scale: 1.0, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 2.4, z: -15.4, y: yGround, scale: 1.0, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -3.4, z: -0.6, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 3.4, z: -0.6, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -3.2, z: 4.1, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 3.2, z: 4.1, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });

  // Hillside Korean red pine backdrop framing Dodong Seowon.
  addKoreanPine(b, { x: -13.6, z: 15.6, y: yGround, scale: 1.05, leanX: 0.6, leanZ: -0.4, seed: 641, detail: 'medium' });
  addKoreanPine(b, { x: -5.2, z: 16.0, y: yGround, scale: 1.10, leanX: 0.3, leanZ: -0.5, seed: 642, detail: 'medium' });
  addKoreanPine(b, { x: 5.4, z: 16.0, y: yGround, scale: 1.08, leanX: -0.4, leanZ: -0.5, seed: 643, detail: 'medium' });
  addKoreanPine(b, { x: 13.8, z: 15.6, y: yGround, scale: 1.04, leanX: -0.6, leanZ: -0.4, seed: 644, detail: 'medium' });
  addKoreanPine(b, { x: -14.2, z: -8.2, y: yGround, scale: 0.92, leanX: 0.5, leanZ: 0.3, seed: 645, detail: 'medium' });

  return b;
}

// ============================================================================
// 2. Jeju Seongeup Folk Village South Gate & Zelkova Plaza
//    (제주 성읍민속마을 남문과 느티나무 광장)
// ============================================================================
function addDolhareubang(b, x, z, y = 0.05, scale = 1.0, ry = 0) {
  const s = scale;
  const basaltA = '#45484c';
  const basaltB = '#54575c';
  const basaltDark = '#34373b';
  // Stepped volcanic basalt pedestal.
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 0.36 * s, r0: 0.68 * s, r1: 0.56 * s, sides: 8, hex: basaltDark });
  // Lower robe / rounded torso.
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 0.36 * s, y1: y + 1.48 * s, r0: 0.48 * s, r1: 0.54 * s, sides: 8, hex: basaltA });
  // Broad hunched shoulders.
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.42 * s, y1: y + 1.66 * s, r0: 0.54 * s, r1: 0.36 * s, sides: 8, hex: basaltB });
  // Folded arms & staggered hands resting on belly (signature Dolhareubang gesture).
  addLocalBox(b, x, z, ry, -0.50 * s, -0.04 * s, y + 0.98 * s, y + 1.24 * s, 0.34 * s, 0.54 * s, basaltB);
  addLocalBox(b, x, z, ry, 0.02 * s, 0.50 * s, y + 0.84 * s, y + 1.10 * s, 0.34 * s, 0.54 * s, basaltB);
  // Head cylinder.
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.62 * s, y1: y + 2.26 * s, r0: 0.38 * s, r1: 0.40 * s, sides: 8, hex: basaltA });
  // Carved facial features: bulbous eyes, broad nose bridge, stout ears.
  addLocalBox(b, x, z, ry, -0.09 * s, 0.09 * s, y + 1.82 * s, y + 2.08 * s, 0.36 * s, 0.49 * s, basaltB);
  addLocalBox(b, x, z, ry, -0.26 * s, -0.11 * s, y + 1.98 * s, y + 2.13 * s, 0.35 * s, 0.46 * s, basaltDark);
  addLocalBox(b, x, z, ry, 0.11 * s, 0.26 * s, y + 1.98 * s, y + 2.13 * s, 0.35 * s, 0.46 * s, basaltDark);
  addLocalBox(b, x, z, ry, -0.46 * s, -0.35 * s, y + 1.84 * s, y + 2.08 * s, -0.08 * s, 0.10 * s, basaltB);
  addLocalBox(b, x, z, ry, 0.35 * s, 0.46 * s, y + 1.84 * s, y + 2.08 * s, -0.08 * s, 0.10 * s, basaltB);
  // Iconic broad mushroom-dome volcanic stone hat (beonggeoji).
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.24 * s, y1: y + 2.40 * s, r0: 0.54 * s, r1: 0.58 * s, sides: 10, hex: basaltB });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.40 * s, y1: y + 2.74 * s, r0: 0.56 * s, r1: 0.30 * s, sides: 10, hex: basaltA });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.74 * s, y1: y + 2.86 * s, r0: 0.30 * s, r1: 0.10 * s, sides: 10, hex: basaltB });
}

function addJeongnangGate(b, cx, cz, y = 0.05, ry = 0, width = 2.0) {
  const hw = width * 0.5;
  // Two notched volcanic basalt posts (jeongjuseok).
  for (const sx of [-1, 1]) {
    addLocalBox(b, cx, cz, ry, sx * hw - 0.14, sx * hw + 0.14, y, y + 1.15, -0.14, 0.14, '#43464b');
  }
  // 2 horizontal timber bars (traditional Jeju code: host is nearby!).
  addLocalBox(b, cx, cz, ry, -hw - 0.12, hw + 0.12, y + 0.34, y + 0.44, -0.05, 0.05, '#7c5636');
  addLocalBox(b, cx, cz, ry, -hw - 0.12, hw + 0.12, y + 0.72, y + 0.82, -0.05, 0.05, '#7c5636');
}

function addJejuChoga(b, { cx, cz, y = 0.05, width = 7.0, depth = 4.4, ry = 0 }) {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const wallH = 2.05;
  // Low volcanic basalt stone foundation & walls.
  addLocalBox(b, cx, cz, ry, -hw - 0.25, hw + 0.25, y, y + 0.32, -hd - 0.25, hd + 0.25, '#3d4045');
  addLocalBox(b, cx, cz, ry, -hw, hw, y + 0.32, y + wallH, -hd, hd, '#4d5056');
  // Front wooden maru veranda facing +Z in local coords.
  addLocalBox(b, cx, cz, ry, -hw + 0.35, hw - 0.35, y + 0.32, y + 0.58, hd - 0.04, hd + 0.62, PALETTE.pineMaru);
  // Warm plaster & timber doorway frame on front facade.
  addLocalBox(b, cx, cz, ry, -hw + 0.55, hw - 0.55, y + 0.58, y + wallH - 0.12, hd - 0.08, hd + 0.04, '#d8ceb9');
  // Timber veranda posts supporting thatch eave.
  for (const fx of [-hw + 0.45, -hw * 0.34, hw * 0.34, hw - 0.45]) {
    addLocalBox(b, cx, cz, ry, fx - 0.08, fx + 0.08, y + 0.58, y + wallH + 0.12, hd + 0.46, hd + 0.62, '#623e26');
  }
  // Warm glowing hanji lattice windows & doors on front wall.
  for (const fx of [-hw * 0.52, 0, hw * 0.52]) {
    addLocalBox(b, cx, cz, ry, fx - 0.48, fx + 0.48, y + 0.72, y + wallH - 0.42, hd + 0.02, hd + 0.07, PALETTE.glowWarm, BUCKET.GLOW, false);
    addLocalBox(b, cx, cz, ry, fx - 0.52, fx - 0.46, y + 0.70, y + wallH - 0.40, hd + 0.02, hd + 0.09, '#533522');
    addLocalBox(b, cx, cz, ry, fx + 0.46, fx + 0.52, y + 0.70, y + wallH - 0.40, hd + 0.02, hd + 0.09, '#533522');
  }

  // Signature Jeju curved turtle-back reed-thatched roof (5 rounded tiers + straw rope net ridge).
  const tiers = [
    { h0: wallH - 0.18, h1: wallH + 0.45, ex: hw + 0.85, ez: hd + 0.92, hex: '#9e824d' },
    { h0: wallH + 0.45, h1: wallH + 1.05, ex: hw + 0.52, ez: hd + 0.55, hex: '#b3965e' },
    { h0: wallH + 1.05, h1: wallH + 1.56, ex: hw * 0.86, ez: hd * 0.72, hex: '#c2a66d' },
    { h0: wallH + 1.56, h1: wallH + 1.98, ex: hw * 0.58, ez: hd * 0.40, hex: '#b69960' },
    { h0: wallH + 1.98, h1: wallH + 2.26, ex: hw * 0.34, ez: hd * 0.14, hex: '#c9ae76' },
  ];
  for (let i = 0; i < tiers.length; i++) {
    const t0 = tiers[i];
    const t1 = tiers[Math.min(i + 1, tiers.length - 1)];
    const bx = t0.ex, bz = t0.ez;
    const tx = i === tiers.length - 1 ? hw * 0.24 : t1.ex;
    const tz = i === tiers.length - 1 ? 0.08 : t1.ez;
    const xf = (lx, ly, lz) => {
      const [wx, wz] = rotXZ(lx, lz, cx, cz, ry);
      return [wx, y + ly, wz];
    };
    const b0 = xf(-bx, t0.h0, bz), b1 = xf(bx, t0.h0, bz), b2 = xf(bx, t0.h0, -bz), b3 = xf(-bx, t0.h0, -bz);
    const u0 = xf(-tx, t0.h1, tz), u1 = xf(tx, t0.h1, tz), u2 = xf(tx, t0.h1, -tz), u3 = xf(-tx, t0.h1, -tz);
    b.pushQuad(0, b0, b1, u1, u0, t0.hex);
    b.pushQuad(0, b2, b3, u3, u2, t0.hex);
    b.pushQuad(0, b1, b2, u2, u1, '#987c49');
    b.pushQuad(0, b3, b0, u0, u3, '#987c49');
    if (i === tiers.length - 1) {
      b.pushQuad(0, u0, u1, u2, u3, '#d2b982');
    }
  }
  // Criss-cross sae straw rope lashing crest along ridge.
  const [rx0, rz0] = rotXZ(-hw * 0.30, 0, cx, cz, ry);
  const [rx1, rz1] = rotXZ(hw * 0.30, 0, cx, cz, ry);
  addStrut(b, [rx0, y + wallH + 2.26, rz0], [rx1, y + wallH + 2.26, rz1], 0.14, '#8b6f3d', 0);
}

function addBasaltFortressWall(b, { x0, x1, z, y = 0.05, height = 2.85, thick = 1.35 }) {
  const xa = Math.min(x0, x1);
  const xb = Math.max(x0, x1);
  const ht = thick * 0.5;
  const wallH = height * 0.76;
  // Battered dark volcanic basalt rampart courses.
  addTaperedBox(b, xa, xb, z - ht - 0.28, z + ht + 0.28, xa, xb, z - ht, z + ht, y, y + wallH - 0.16, '#3d4045', false, 0);
  addBox(b, xa - 0.06, xb + 0.06, y + wallH - 0.16, y + wallH, z - ht - 0.08, z + ht + 0.08, '#55595e', 0);
  // Volcanic basalt merlons (crenellations) on south-facing outer edge.
  const len = xb - xa;
  const nMerlons = Math.max(2, Math.floor(len / 2.1));
  const seg = len / nMerlons;
  for (let i = 0; i < nMerlons; i++) {
    const mx0 = xa + i * seg + 0.16;
    const mx1 = xa + (i + 1) * seg - 0.16;
    addBox(b, mx0, mx1, y + wallH, y + height - 0.12, z + ht - 0.36, z + ht + 0.04, '#484b50', 0);
    addBox(b, mx0 - 0.04, mx1 + 0.04, y + height - 0.12, y + height, z + ht - 0.40, z + ht + 0.08, '#323539', 0);
  }
}

function buildSeongeupFolkVillage(skirtDepth) {
  const b = createHeritageBuilder({ seed: 661 });
  const yGround = 0.05;

  // Volcanic basalt terrain plinth skirt.
  addTerrainPlinthSkirt(b, {
    x0: -16.4, x1: 16.4, z0: -14.8, z1: 14.8,
    topY: yGround, skirtDepth,
    topHex: '#9d9685', sideHex: '#43464b', copingHex: '#595d62',
    batter: 0.42, courses: 2, topSurface: true,
  });

  // Subtle green Jeju meadow strips behind cottages & outside fortress wall.
  addBox(b, -16.0, 16.0, yGround, yGround + 0.04, -14.5, -10.5, '#728454', 0);
  addBox(b, -16.0, -5.0, yGround, yGround + 0.04, 11.4, 14.5, '#778858', 0);
  addBox(b, 5.0, 16.0, yGround, yGround + 0.04, 11.4, 14.5, '#778858', 0);

  // Volcanic flagstone village plaza walkways from south approach through South Gate to zelkova square.
  addFlagstoneWalkway(b, { x0: 0, z0: 14.4, x1: 0, z1: 2.2, width: 3.1, y: yGround + 0.02, border: true, seed: 662 });
  addFlagstoneWalkway(b, { x0: -6.8, z0: 2.8, x1: 7.4, z1: 2.8, width: 2.2, y: yGround + 0.02, border: true, seed: 663 });
  addFlagstoneWalkway(b, { x0: -4.2, z0: -2.8, x1: -6.8, z1: -5.4, width: 1.8, y: yGround + 0.02, border: false, seed: 664 });
  addFlagstoneWalkway(b, { x0: 4.2, z0: -2.6, x1: 7.0, z1: -4.8, width: 1.8, y: yGround + 0.02, border: false, seed: 665 });

  // Jeongeuihyeonseong South Gate (정의현성 남문) at (0, 9.2):
  // Authentic dark volcanic-basalt arched bastion + upper 3-bay timber paljak gatehouse.
  const gateCz = 9.2;
  const gateHW = 5.1;
  const gateHD = 2.2;
  const archHW = 1.65;
  const bastionH = 3.55;
  const archH = 2.85;
  const yBastTop = yGround + bastionH;

  // Left & right volcanic basalt piers flanking the 3.3 m wide vaulted passage.
  addTaperedBox(b, -gateHW - 0.25, -archHW, gateCz - gateHD - 0.20, gateCz + gateHD + 0.20, -gateHW, -archHW, gateCz - gateHD, gateCz + gateHD, yGround, yBastTop, '#3e4146', true, 0);
  addTaperedBox(b, archHW, gateHW + 0.25, gateCz - gateHD - 0.20, gateCz + gateHD + 0.20, archHW, gateHW, gateCz - gateHD, gateCz + gateHD, yGround, yBastTop, '#3e4146', true, 0);
  // Spandrel stone deck over arch crown.
  addBox(b, -archHW - 0.05, archHW + 0.05, yGround + archH, yBastTop, gateCz - gateHD, gateCz + gateHD, '#4a4d52', 0);
  // Vaulted basalt arch soffit ring.
  const archSegs = 8;
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const ax0 = Math.cos(a0) * archHW;
    const ax1 = Math.cos(a1) * archHW;
    const ay0 = yGround + archH * 0.56 + Math.sin(a0) * (archH * 0.44);
    const ay1 = yGround + archH * 0.56 + Math.sin(a1) * (archH * 0.44);
    b.pushQuad(0, [ax1, ay1, gateCz - gateHD], [ax0, ay0, gateCz - gateHD], [ax0, ay0, gateCz + gateHD], [ax1, ay1, gateCz + gateHD], '#303338');
  }
  // Basalt stone coping & front battlements atop bastion.
  addBox(b, -gateHW - 0.14, gateHW + 0.14, yBastTop - 0.18, yBastTop, gateCz - gateHD - 0.14, gateCz + gateHD + 0.14, '#5a5e64', 0);
  for (const sx of [-1, 1]) {
    const mx = sx * 3.45;
    addBox(b, mx - 1.35, mx + 1.35, yBastTop, yBastTop + 0.62, gateCz + gateHD - 0.34, gateCz + gateHD + 0.06, '#484b50', 0);
  }

  // Upper 3-bay timber gatehouse pavilion (munru) atop basalt bastion.
  const pavW = 4.25;
  const pavD = 1.48;
  const yPavTop = yBastTop + 2.48; // 6.08 m
  for (const lx of [-pavW, -1.42, 1.42, pavW]) {
    for (const lz of [-pavD, pavD]) {
      addEntasisPillar(b, lx, gateCz + lz, yBastTop, yPavTop, 0.17, 0.18, 0.15, PALETTE.crimson, 8);
    }
  }
  addBalustradeRun(b, -pavW, gateCz + pavD, pavW, gateCz + pavD, yBastTop + 0.04, 0.68, 6);
  addBalustradeRun(b, -pavW, gateCz - pavD, pavW, gateCz - pavD, yBastTop + 0.04, 0.68, 6);
  const yGateBandTop = addDancheongBand(b, {
    cx: 0, cz: gateCz, halfX: pavW + 0.06, halfZ: pavD + 0.06,
    y0: yPavTop - 0.16, height: 0.72, dapoCountX: 7, dapoCountZ: 3,
    plaque: { side: 'S', width: 1.9, height: 0.72, y0: yPavTop - 0.28, lit: true },
  });
  addPaljakRoof(b, {
    cx: 0, cz: gateCz,
    eaveX: 5.85, eaveZ: 3.45, ridgeX: 3.35,
    eaveH: yGateBandTop - 0.08, ridgeH: 8.95, topH: 9.55,
    eaveLift: 0.54, ridgeLift: 0.24, xSegs: 5, zSegs: 2,
    addGlow: true, glowHex: PALETTE.glowWarm,
  });
  // Warm lantern glow inside vaulted basalt gate arch & upper gatehouse.
  addHangingLantern(b, 0, yGround + archH - 0.12, gateCz, 0.85);
  addHangingLantern(b, -2.5, yPavTop - 0.20, gateCz, 0.82);
  addHangingLantern(b, 2.5, yPavTop - 0.20, gateCz, 0.82);

  // Crenellated black-basalt fortress walls extending east and west from South Gate.
  addBasaltFortressWall(b, { x0: -15.6, x1: -gateHW + 0.1, z: gateCz, y: yGround, height: 2.95, thick: 1.38 });
  addBasaltFortressWall(b, { x0: gateHW - 0.1, x1: 15.6, z: gateCz, y: yGround, height: 2.95, thick: 1.38 });
  // Corner watch bastions at west and east wall ends.
  addBox(b, -16.0, -14.6, yGround, yGround + 3.10, gateCz - 1.1, gateCz + 1.1, '#414449', 0);
  addBox(b, 14.6, 16.0, yGround, yGround + 3.10, gateCz - 1.1, gateCz + 1.1, '#414449', 0);

  // Pair of iconic carved volcanic-basalt Dolhareubang guardian statues flanking the South Gate entrance.
  addDolhareubang(b, -3.25, 13.0, yGround, 1.08, 0.12);
  addDolhareubang(b, 3.25, 13.0, yGround, 1.08, -0.12);

  // Ancient Zelkova Tree (Natural Monument No. 161) shading the central village square.
  const zelkX = 0;
  const zelkZ = -0.5;
  addPolyFrustum(b, {
    cx: zelkX, cz: zelkZ, y0: yGround, y1: yGround + 0.56,
    r0: 2.15, r1: 2.02, sides: 10, hex: '#4b4e54',
  });
  addPolyFrustum(b, {
    cx: zelkX, cz: zelkZ, y0: yGround + 0.50, y1: yGround + 0.58,
    r0: 1.78, r1: 1.78, sides: 10, hex: '#6f7f52',
  });
  addZelkovaTree(b, { x: zelkX, z: zelkZ, y: yGround + 0.54, scale: 1.12, seed: 666, detail: 'high' });

  // 3 Authentic Jeju Reed-Thatched Cottages (Choga) with volcanic basalt olle walls & jeongnang posts.
  // Cottage 1 (Northwest Main Anchae)
  addJejuChoga(b, { cx: -9.5, cz: -8.2, y: yGround, width: 7.2, depth: 4.4, ry: 0.08 });
  addStoneWall(b, { x0: -14.8, z0: -11.4, x1: -4.2, z1: -11.4, y: yGround, height: 1.35, thick: 0.52, style: 'basalt' });
  addStoneWall(b, { x0: -14.8, z0: -11.4, x1: -14.8, z1: -4.6, y: yGround, height: 1.35, thick: 0.52, style: 'basalt' });
  addStoneWall(b, { x0: -14.8, z0: -4.6, x1: -9.8, z1: -4.6, y: yGround, height: 1.25, thick: 0.50, style: 'basalt' });
  addStoneWall(b, { x0: -7.4, z0: -4.6, x1: -4.2, z1: -4.6, y: yGround, height: 1.25, thick: 0.50, style: 'basalt' });
  addJeongnangGate(b, -8.6, -4.6, yGround, 0, 2.0);

  // Cottage 2 (Northeast Bakkeori)
  addJejuChoga(b, { cx: 9.5, cz: -7.6, y: yGround, width: 6.8, depth: 4.2, ry: -0.10 });
  addStoneWall(b, { x0: 4.4, z0: -11.0, x1: 14.8, z1: -11.0, y: yGround, height: 1.35, thick: 0.52, style: 'basalt' });
  addStoneWall(b, { x0: 14.8, z0: -11.0, x1: 14.8, z1: -4.2, y: yGround, height: 1.35, thick: 0.52, style: 'basalt' });
  addStoneWall(b, { x0: 4.4, z0: -4.2, x1: 7.2, z1: -4.2, y: yGround, height: 1.25, thick: 0.50, style: 'basalt' });
  addStoneWall(b, { x0: 9.6, z0: -4.2, x1: 14.8, z1: -4.2, y: yGround, height: 1.25, thick: 0.50, style: 'basalt' });
  addJeongnangGate(b, 8.4, -4.2, yGround, 0, 2.0);

  // Cottage 3 (West Village Choga facing east toward central square)
  addJejuChoga(b, { cx: -10.8, cz: 1.8, y: yGround, width: 5.6, depth: 3.8, ry: Math.PI * 0.5 });
  addStoneWall(b, { x0: -14.8, z0: -2.2, x1: -14.8, z1: 5.6, y: yGround, height: 1.30, thick: 0.50, style: 'basalt' });
  addStoneWall(b, { x0: -14.8, z0: 5.6, x1: -7.2, z1: 5.6, y: yGround, height: 1.25, thick: 0.50, style: 'basalt' });
  addJeongnangGate(b, -7.2, 2.6, yGround, Math.PI * 0.5, 1.9);

  // Village heritage stele, plaza benches, companion trees & warm evening lanterns.
  addMemorialStele(b, { x: 8.6, z: 3.4, y: yGround, ry: -0.4, scale: 0.95, withPavilion: false, glow: true });
  addParkBench(b, { x: -3.4, z: 1.8, y: yGround, ry: -0.45, length: 1.8, style: 'timber' });
  addParkBench(b, { x: 3.6, z: 1.8, y: yGround, ry: 0.45, length: 1.8, style: 'timber' });
  addParkBench(b, { x: 4.2, z: -2.2, y: yGround, ry: 2.6, length: 1.8, style: 'granite' });

  addZelkovaTree(b, { x: 12.2, z: 2.2, y: yGround, scale: 0.88, seed: 667, detail: 'medium' });
  addKoreanPine(b, { x: -1.8, z: -12.8, y: yGround, scale: 0.94, leanX: 0.4, leanZ: 0.3, seed: 668, detail: 'medium' });
  addKoreanPine(b, { x: 3.2, z: -12.6, y: yGround, scale: 0.90, leanX: -0.4, leanZ: 0.3, seed: 669, detail: 'medium' });

  addStoneLantern(b, { x: -2.2, z: 13.8, y: yGround, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 2.2, z: 13.8, y: yGround, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -3.2, z: 5.4, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 3.2, z: 5.4, y: yGround, scale: 0.96, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -3.8, z: -3.2, y: yGround, scale: 0.90, glow: true, style: 'park' });
  addStoneLantern(b, { x: 4.0, z: -3.2, y: yGround, scale: 0.90, glow: true, style: 'park' });

  return b;
}

// ============================================================================
// Main Pipeline: DEM Sampling, GLB Export, CC-BY-SA-4.0 Manifests & Batch JSON
// ============================================================================
const SITES = [
  {
    id: 'daegu-dodongseowon',
    prefix: 'dodongseowon',
    name: '대구 도동서원과 은행나무 정원',
    enName: 'Daegu Dodongseowon Academy and Ginkgo Garden',
    gu: '대구 달성군',
    enGu: 'Dalseong, Daegu',
    lat: 35.70092,
    lon: 128.37190,
    sampleRx: 16,
    sampleRz: 17,
    minSkirt: 4.8,
    yOff: 0.025,
    exclusionRadius: 25,
    build: buildDodongSeowon,
    makeColl: h => [
      [-8.4, 8.4, 6.2, 14.8, h],
      [-5.8, -2.0, -7.2, -2.4, 8.7],
      [2.0, 5.8, -7.2, -2.4, 8.7],
      [-11.3, -7.1, -1.9, 5.0, 5.6],
      [7.1, 11.3, -1.9, 5.0, 5.6],
      [-7.4, -3.4, -15.0, -11.0, 9.8],
    ],
    notes: 'Original procedural GLB exterior of Daegu Dodongseowon Academy and Ginkgo Garden (UNESCO Seowon, Historic Site No. 488, Treasure No. 350) in Dalseong, Daegu, generated by scripts/gen-east-daegu-jeju-heritage-parks.mjs. Axial hillside composition featuring the 400-year golden autumn ginkgo tree plaza, memorial stele, two-story Suwollu gate pavilion with open central archway, signature striped tile-and-earth kkotdam perimeter walls, east and west scholar dormitory wings, stepped granite ascent stairs, elevated gable-roofed Jungjeongdang lecture hall with warm hanji lattice doors and paired tablets, red pine hillside backdrop, warm stone lanterns, and terrain retaining skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'jeju-seongeup-folk-village',
    prefix: 'seongeup',
    name: '제주 성읍민속마을 남문과 느티나무 광장',
    enName: 'Jeju Seongeup Folk Village South Gate and Zelkova Plaza',
    gu: '제주 서귀포시',
    enGu: 'Seogwipo, Jeju',
    lat: 33.38688,
    lon: 126.80157,
    sampleRx: 16.5,
    sampleRz: 15,
    minSkirt: 2.6,
    yOff: -0.15,
    exclusionRadius: 25,
    build: buildSeongeupFolkVillage,
    makeColl: h => [
      [-15.8, -1.8, 7.0, 11.4, h],
      [1.8, 15.8, 7.0, 11.4, h],
      [-2.1, 2.1, -2.6, 1.6, 8.8],
      [-13.4, -5.6, -10.8, -5.4, 4.6],
      [5.8, 13.2, -10.2, -5.0, 4.5],
      [-13.2, -8.2, -1.2, 4.8, 4.4],
    ],
    notes: 'Original procedural GLB exterior of Jeju Seongeup Folk Village South Gate and Zelkova Plaza (National Folklore Cultural Heritage No. 188) in Seogwipo, Jeju, generated by scripts/gen-east-daegu-jeju-heritage-parks.mjs. Dark volcanic black-basalt Jeongeuihyeonseong South Gate arched bastion with crenellated ramparts and upper paljak gatehouse pavilion, paired carved basalt Dolhareubang guardian statues, central flagstone village plaza shaded by the ancient zelkova tree, three Jeju reed-thatched choga cottages enclosed by volcanic basalt olle walls with jeongnang entrance posts, warm evening lanterns, and basalt terrain skirt are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
  },
];

async function main() {
  const landmarks = [];

  for (const site of SITES) {
    const [cx, cz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
    const samplePts = [
      site.id === 'daegu-dodongseowon' ? [122990,206990] : [cx,cz],
      [cx - site.sampleRx, cz - site.sampleRz],
      [cx + site.sampleRx, cz - site.sampleRz],
      [cx - site.sampleRx, cz + site.sampleRz],
      [cx + site.sampleRx, cz + site.sampleRz],
    ];
    const demYs = sampleDemPoints(samplePts, CACHE_DIR);
    const centerDemY = Number(demYs[0].toFixed(2));
    const minDrop = Math.min(...demYs.map(y => y - demYs[0]));
    const calibratedSkirt = Math.min(5.85, Math.max(site.minSkirt, Math.ceil((Math.abs(minDrop) + 0.85) * 10) / 10));

    const builder = site.build(calibratedSkirt);
    const relGlb = `models/heroes/${site.id}.glb`;
    const outPath = path.join(REPO_ROOT, 'public', relGlb);
    const stats = await exportHeritageGlb(builder, { prefix: site.prefix, outPath, millimetres: site.id === 'daegu-dodongseowon' });
    if (site.id === 'daegu-dodongseowon') stats.bytes = markHeritageGlb(site.id, outPath);

    const h = Number(stats.maxY.toFixed(1));
    const halfDiag = Math.hypot(stats.spanX, stats.spanZ) / 2;
    const metaR = Math.ceil(halfDiag) + 2;
    const treeClearR = Math.ceil(halfDiag) + 4;
    const coll = site.makeColl(h);

    // Write CC-BY-SA-4.0 contribution manifest (origin is [lon, lat] - longitude first).
    const manifestPath = path.join(REPO_ROOT, 'contributions/assets', `${site.id}.json`);
    const manifest = {
      id: site.id,
      kind: 'landmark',
      name: `${site.enName} (${site.name})`,
      files: [relGlb],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [site.lon, site.lat],
      notes: site.notes,
    };
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    landmarks.push({
      hero: {
        id: site.id,
        name: site.name,
        gu: site.gu,
        lat: site.lat,
        lon: site.lon,
        h,
        exclusionRadius: site.exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: centerDemY,
      meta: {
        id: site.id,
        r: metaR,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: relGlb,
        ry: 0,
        coll,
        yOff: site.yOff,
      },
      treeClear: [site.lat, site.lon, treeClearR, `지방 랜드마크 ${site.name}`],
      i18n: {
        [site.name]: site.enName,
        [site.gu]: site.enGu,
      },
    });

    const collArea = coll.reduce((s, [x0, x1, z0, z1]) => s + (x1 - x0) * (z1 - z0), 0);
    const glbArea = stats.spanX * stats.spanZ;
    console.log(
      `[OK] ${site.id}: tris=${stats.triangles}, bytes=${(stats.bytes / 1024).toFixed(1)}KB, `
      + `draws=${stats.drawCalls}, minY=${stats.minY.toFixed(2)}, maxY=${stats.maxY.toFixed(2)} (h=${h}), `
      + `span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, demY=${centerDemY}m (minDrop=${minDrop.toFixed(2)}m), `
      + `r=${metaR}, yOff=${site.yOff}, coll=${coll.length} boxes (${((collArea / glbArea) * 100).toFixed(1)}%)`
    );
  }

  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/east-daegu-jeju-heritage-parks.json');
  const batchDoc = {
    batch: 'east-daegu-jeju-heritage-parks',
    testFile: 'tests/east-daegu-jeju-heritage-parks.mjs',
    landmarks,
  };
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[OK] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
