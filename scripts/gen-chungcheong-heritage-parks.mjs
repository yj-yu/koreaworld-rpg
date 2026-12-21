// Generator for M4: Chungcheong UNESCO Baekje, Seowon and Scenic River Parks (4 targets).
// Produces 4 vertex-colored GLBs under public/models/heroes/, 4 CC-BY-SA-4.0 manifests under
// contributions/assets/, and the batch manifest scripts/regional-landmarks/batches/chungcheong-heritage-parks.json.
import {tablet,hallJoinery} from './lib/seowon-joinery.mjs';
import {markHeritageGlb} from './lib/heritage-watermark.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  addEntasisPillar,
  addBlob,
  addPaljakRoof,
  addMatbaeRoof,
  addStonePodium,
  addDancheongBand,
  addHongsalmun,
  addTumulusMound,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addCherryTree,
  addWillowTree,
  addStoneWall,
  addStoneLantern,
  addLotusPond,
  addArchedBridge,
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
const DEM_CACHE = process.env.TERRARIUM_CACHE || '/tmp/terrarium_m4_chungcheong';

function sampleSiteDem(lat, lon, halfX, halfZ) {
  const [cx, cz] = latLonToXZ(lat, lon, REPO_ROOT);
  const pts = [
    [cx, cz],
    [cx - halfX, cz - halfZ],
    [cx + halfX, cz - halfZ],
    [cx - halfX, cz + halfZ],
    [cx + halfX, cz + halfZ],
  ];
  const ys = sampleDemPoints(pts, DEM_CACHE);
  const centerY = ys[0];
  const rels = ys.slice(1).map(v => v - centerY);
  const minRel = Math.min(...rels);
  const maxRel = Math.max(...rels);
  const skirtDepth = Math.min(6.0, Math.max(2.6, +(Math.abs(Math.min(0, minRel)) + 1.0).toFixed(2)));
  return {
    demY: +centerY.toFixed(2),
    minRel: +minRel.toFixed(2),
    maxRel: +maxRel.toFixed(2),
    skirtDepth,
  };
}

function addLotusCluster(b, cx, cz, waterY, count, radius, seed) {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.65;
    const d = radius * (0.20 + 0.80 * Math.sqrt(rng()));
    const px = cx + Math.cos(a) * d;
    const pz = cz + Math.sin(a) * d;
    const padR = 0.24 + rng() * 0.20;
    const py = waterY + 0.025 + (i % 2) * 0.006;
    const padHex = i % 3 === 0 ? '#3c6b35' : (i % 3 === 1 ? '#4a7b3d' : '#588946');
    const pc = [px, py, pz];
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2;
      const a1 = ((k + 1) / 6) * Math.PI * 2;
      b.pushTri(
        BUCKET.MATTE,
        pc,
        [px + Math.cos(a1) * padR, py, pz + Math.sin(a1) * padR],
        [px + Math.cos(a0) * padR, py, pz + Math.sin(a0) * padR],
        padHex,
        [0, 1, 0]
      );
    }
    if (i % 2 === 0) {
      const petalHex = i % 4 === 0 ? '#f3a9c2' : '#fcf1f5';
      const innerHex = '#f5d472';
      addPolyFrustum(b, {
        cx: px, cz: pz, y0: py, y1: py + 0.14,
        r0: 0.13, r1: 0.08, sides: 6, hex: petalHex, capTop: false,
      });
      addPolyFrustum(b, {
        cx: px, cz: pz, y0: py + 0.10, y1: py + 0.24,
        r0: 0.08, r1: 0.015, sides: 6, hex: innerHex, capTop: false,
      });
    }
  }
}

function addShoreBoulder(b, x, z, y, rx, ry, rz, seed) {
  addBlob(b, {
    x, y, z, rx, ry, rz,
    shadeHex: '#6c6860',
    midHex: '#8d887e',
    sunHex: '#aba59a',
    jit: 0.18,
    sub: 1,
    flattenBottom: 0.55,
    skyBias: 0.22,
    seed,
  });
}

// ============================================================================
// 1. Buyeo Gungnamji Pond and Poryongjeong Park
// ============================================================================
function buildBuyeoGungnamji(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    waterOpts: { rough: 0.10, metal: 0.20 },
    emissive: [0.80, 0.62, 0.30],
    seed: 4101,
  });

  // Ground embankment and terrain plinth skirt (44 m x 38 m).
  addTerrainPlinthSkirt(b, {
    x0: -22.0, x1: 22.0, z0: -19.0, z1: 19.0,
    topY: 0.0,
    skirtDepth: dem.skirtDepth,
    topHex: '#5c7542',
    sideHex: '#7c766d',
    copingHex: '#aaa498',
    batter: 0.45,
    courses: 3,
    topSurface: true,
  });

  // Dressed-granite lakeside promenade paths around all four sides.
  addFlagstoneWalkway(b, { x0: -19.2, z0: 15.8, x1: 19.2, z1: 15.8, width: 3.4, y: 0.02, slabLen: 1.4, seed: 411 });
  addFlagstoneWalkway(b, { x0: -19.2, z0: -16.4, x1: 19.2, z1: -16.4, width: 2.6, y: 0.02, slabLen: 1.4, seed: 412 });
  addFlagstoneWalkway(b, { x0: -19.2, z0: -16.4, x1: -19.2, z1: 15.8, width: 2.6, y: 0.02, slabLen: 1.4, seed: 413 });
  addFlagstoneWalkway(b, { x0: 19.2, z0: -16.4, x1: 19.2, z1: 15.8, width: 2.6, y: 0.02, slabLen: 1.4, seed: 414 });
  // South entrance bridgehead viewing terrace apron.
  addFlagstoneWalkway(b, { x0: 0, z0: 12.2, x1: 0, z1: 18.6, width: 4.8, y: 0.04, slabLen: 1.1, seed: 415 });

  // Expansive oval Baekje lotus pond (BUCKET.WATER).
  const pondCx = 0.0;
  const pondCz = -0.8;
  const pondRx = 15.6;
  const pondRz = 12.8;
  addLotusPond(b, {
    cx: pondCx, cz: pondCz, rx: pondRx, rz: pondRz, y: 0.0,
    shape: 'oval', withIsland: false, withBridge: false, lotusCount: 42, seed: 4102,
  });

  // Rich lotus blossom clusters framing the western, eastern, and northern coves.
  addLotusCluster(b, -9.8, 3.8, 0.04, 14, 3.2, 4121);
  addLotusCluster(b, 9.8, 3.6, 0.04, 14, 3.2, 4122);
  addLotusCluster(b, -9.4, -5.6, 0.04, 12, 3.0, 4123);
  addLotusCluster(b, 9.6, -5.2, 0.04, 12, 3.0, 4124);
  addLotusCluster(b, 0.4, -9.4, 0.04, 10, 2.5, 4125);

  // Sculptural granite shore boulders tucking naturally into the water rim.
  const boulders = [
    [-14.6, 2.2, 1.1, 0.65, 0.9, 4131],
    [-12.2, -8.8, 1.2, 0.72, 1.0, 4132],
    [13.4, -7.8, 1.15, 0.68, 0.95, 4133],
    [14.8, 1.8, 1.05, 0.60, 0.85, 4134],
    [4.4, -12.6, 1.1, 0.58, 0.85, 4135],
    [-4.8, -12.4, 1.0, 0.56, 0.80, 4136],
  ];
  for (const [bx, bz, rx, ry, rz, sd] of boulders) {
    addShoreBoulder(b, bx, bz, 0.16, rx, ry, rz, sd);
  }

  // Stone-revetted central Baekje royal islet rising from the lotus pond.
  const isletX = 0.0;
  const isletZ = -0.8;
  addPolyFrustum(b, {
    cx: isletX, cz: isletZ, y0: -0.35, y1: 0.42,
    r0: 6.1, r1: 5.55, sides: 12, hex: '#8b857b', altHex: '#7e786e',
  });
  addPolyFrustum(b, {
    cx: isletX, cz: isletZ, y0: 0.42, y1: 0.58,
    r0: 5.72, r1: 5.65, sides: 12, hex: '#b5afa4', altHex: '#a9a398',
  });
  addPolyFrustum(b, {
    cx: isletX, cz: isletZ, y0: 0.58, y1: 0.72,
    r0: 5.35, r1: 4.80, sides: 12, hex: '#5f7a42',
  });
  // Islet shore pine accent + twin low stone lanterns flanking the pavilion steps.
  addKoreanPine(b, { x: -3.6, z: -3.6, y: 0.66, scale: 0.68, leanX: -0.5, leanZ: -0.3, seed: 4141, detail: 'low' });
  addKoreanPine(b, { x: 3.7, z: -3.4, y: 0.66, scale: 0.62, leanX: 0.5, leanZ: -0.2, seed: 4142, detail: 'low' });
  addStoneLantern(b, { x: -2.15, z: 3.45, y: 0.60, scale: 0.66, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 2.15, z: 3.45, y: 0.60, scale: 0.66, glow: true, style: 'seokdeung' });

  // Hexagonal wooden Poryongjeong pavilion on the central islet.
  addJeongjaPavilion(b, {
    x: isletX, z: isletZ, y: 0.66,
    radius: 3.65, sides: 6, ry: Math.PI / 6,
    podiumH: 1.02, colH: 3.45, roofH: 3.15,
    openBay: 1, glow: true,
  });
  // Lit front signboard plaque under the south eaves of Poryongjeong.
  addBox(b, -0.82, 0.82, 4.58, 5.16, 2.34, 2.46, '#231f1c', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    [-0.72, 4.64, 2.48], [0.72, 4.64, 2.48],
    [0.72, 5.10, 2.48], [-0.72, 5.10, 2.48],
    '#fbe29e'
  );

  // Sweeping arched wooden footbridge connecting the south promenade to the central islet.
  addArchedBridge(b, {
    x: 0.0, z: 8.2, y: 0.04,
    span: 11.8, width: 2.8, archRise: 1.38,
    ry: Math.PI / 2, style: 'timber', segs: 12,
  });
  // Crimson bridgehead lantern posts flanking the south landing.
  for (const sx of [-1.65, 1.65]) {
    addBox(b, sx - 0.16, sx + 0.16, 0.04, 1.55, 13.75, 14.07, PALETTE.crimson, BUCKET.MATTE);
    addBox(b, sx - 0.13, sx + 0.13, 1.55, 1.92, 13.78, 14.04, PALETTE.glowWarm, BUCKET.GLOW);
    addPolyFrustum(b, { cx: sx, cz: 13.91, y0: 1.92, y1: 2.16, r0: 0.26, r1: 0, sides: 4, hex: '#2e343c', capTop: false });
  }

  // Graceful weeping willows draping over the granite shore.
  const willows = [
    [-16.4, 8.6, 1.05, 4151],
    [16.6, 8.4, 1.08, 4152],
    [-16.8, -4.6, 1.00, 4153],
    [16.8, -5.2, 1.04, 4154],
    [-10.4, -14.8, 0.96, 4155],
    [10.8, -14.6, 1.02, 4156],
  ];
  for (const [wx, wz, sc, sd] of willows) {
    addWillowTree(b, { x: wx, z: wz, y: 0.0, scale: sc, seed: sd, detail: 'medium' });
  }

  // Sculptural Korean red pines anchoring the four outer park corners.
  const pines = [
    [-19.8, 12.6, 1.05, 0.5, -0.3, 4161],
    [19.8, 12.2, 1.02, -0.5, -0.3, 4162],
    [-19.6, -13.2, 1.12, 0.4, 0.4, 4163],
    [19.6, -13.4, 1.08, -0.4, 0.4, 4164],
  ];
  for (const [px, pz, sc, lx, lz, sd] of pines) {
    addKoreanPine(b, { x: px, z: pz, y: 0.0, scale: sc, leanX: lx, leanZ: lz, seed: sd, detail: 'medium' });
  }

  // Baekje-style stone lanterns, park lamps, benches, and lakeside memorial stele.
  addStoneLantern(b, { x: -4.2, z: 14.2, y: 0.04, scale: 0.95, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 4.2, z: 14.2, y: 0.04, scale: 0.95, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -17.4, z: 0.4, y: 0.02, scale: 0.92, glow: true, style: 'park' });
  addStoneLantern(b, { x: 17.4, z: 0.4, y: 0.02, scale: 0.92, glow: true, style: 'park' });
  addStoneLantern(b, { x: -3.8, z: -14.9, y: 0.02, scale: 0.88, glow: true, style: 'park' });
  addStoneLantern(b, { x: 3.8, z: -14.9, y: 0.02, scale: 0.88, glow: true, style: 'park' });

  addParkBench(b, { x: -8.6, z: 14.3, y: 0.04, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 8.6, z: 14.3, y: 0.04, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: -17.5, z: -2.6, y: 0.02, ry: Math.PI / 2, length: 1.9, style: 'timber' });
  addParkBench(b, { x: 17.5, z: -2.6, y: 0.02, ry: -Math.PI / 2, length: 1.9, style: 'timber' });

  addMemorialStele(b, { x: 14.6, z: 14.2, y: 0.04, ry: -0.35, scale: 0.92, withPavilion: false });

  return b;
}

// ============================================================================
// 2. Gongju Tomb of King Muryeong and Royal Tombs Park
// ============================================================================
function buildGongjuMuryeong(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.78, 0.60, 0.28],
    seed: 4201,
  });

  // Main hillside park plinth skirt (44 m x 38 m).
  addTerrainPlinthSkirt(b, {
    x0: -22.0, x1: 22.0, z0: -19.0, z1: 19.0,
    topY: 0.0,
    skirtDepth: dem.skirtDepth,
    topHex: '#56723b',
    sideHex: '#7d776d',
    copingHex: '#a8a296',
    batter: 0.48,
    courses: 3,
    topSurface: true,
  });

  // Upper royal tumuli terrace platform rising gently on the north half.
  const upperY = 0.88;
  addBox(b, -20.8, 20.8, -0.05, upperY, -18.0, 3.8, '#5c783f', BUCKET.MATTE);
  // Retaining granite terrace wall split cleanly for central ceremonial steps.
  addStoneWall(b, { x0: -20.8, z0: 3.9, x1: -6.8, z1: 3.9, y: 0.0, height: 1.05, thick: 0.55, style: 'terrace' });
  addStoneWall(b, { x0: -2.2, z0: 3.9, x1: 20.8, z1: 3.9, y: 0.0, height: 1.05, thick: 0.55, style: 'terrace' });
  // Granite ceremonial steps ascending from lower forecourt to upper tumuli terrace.
  for (let s = 0; s < 5; s++) {
    const f0 = s / 5;
    const f1 = (s + 1) / 5;
    const sy = upperY * (1 - f0);
    addBox(b, -6.6, -2.4, 0.0, sy, 3.8 + f0 * 1.9, 3.8 + f1 * 1.9, s % 2 === 0 ? '#bdb7ab' : '#aca69b', BUCKET.MATTE);
  }
  addBox(b, -6.92, -6.58, 0.0, upperY + 0.26, 3.8, 5.7, '#b4aea2', BUCKET.MATTE);
  addBox(b, -2.42, -2.08, 0.0, upperY + 0.26, 3.8, 5.7, '#b4aea2', BUCKET.MATTE);

  // Ceremonial flagstone walkway network (completely open and walkable).
  addFlagstoneWalkway(b, { x0: -4.5, z0: 5.7, x1: -4.5, z1: 18.6, width: 3.4, y: 0.02, slabLen: 1.25, seed: 421 });
  addFlagstoneWalkway(b, { x0: -16.8, z0: 8.6, x1: 8.0, z1: 8.6, width: 2.6, y: 0.02, slabLen: 1.3, seed: 422 });
  addFlagstoneWalkway(b, { x0: -4.5, z0: 1.0, x1: -4.5, z1: 3.9, width: 3.2, y: upperY + 0.01, slabLen: 1.0, seed: 423 });
  addFlagstoneWalkway(b, { x0: -11.6, z0: 2.2, x1: 11.4, z1: 2.2, width: 2.2, y: upperY + 0.01, slabLen: 1.2, seed: 424 });

  // 1) Primary King Muryeong Royal Tomb mound (largest central-west tumulus).
  addTumulusMound(b, {
    x: -4.5, z: -7.2, y: upperY,
    rx: 8.2, rz: 7.8, h: 5.5,
    exponent: 0.72, segs: 24, rings: 7,
    baseCurb: true, curbH: 0.56,
    grassHex: '#587539', sunHex: '#73914a', shadeHex: '#3c5327',
    curbHex: '#9d978c', seed: 4211,
  });

  // Distinctive Baekje lotus-brick arched royal tomb entrance portal on King Muryeong's mound.
  const px = -4.5;
  const pz = 0.35;
  // Granite framing wing walls & lintel portal.
  addBox(b, px - 2.35, px - 1.15, upperY, upperY + 2.35, pz - 0.9, pz + 0.65, '#9d978b', BUCKET.MATTE);
  addBox(b, px + 1.15, px + 2.35, upperY, upperY + 2.35, pz - 0.9, pz + 0.65, '#9d978b', BUCKET.MATTE);
  addBox(b, px - 2.48, px + 2.48, upperY + 2.35, upperY + 2.62, pz - 1.0, pz + 0.75, '#bab4a8', BUCKET.MATTE);
  // Brick-vaulted arch ring and recessed warm tomb chamber glow.
  addBox(b, px - 1.15, px + 1.15, upperY + 1.85, upperY + 2.35, pz - 0.85, pz + 0.60, '#5a5c62', BUCKET.MATTE);
  addBox(b, px - 1.02, px + 1.02, upperY + 0.05, upperY + 1.85, pz - 0.75, pz - 0.35, '#3b3c40', BUCKET.MATTE);
  b.pushQuad(
    BUCKET.GLOW,
    [px - 0.86, upperY + 0.22, pz - 0.30], [px + 0.86, upperY + 0.22, pz - 0.30],
    [px + 0.86, upperY + 1.68, pz - 0.30], [px - 0.86, upperY + 1.68, pz - 0.30],
    '#f6d58a'
  );
  // Ceremonial stone altar slab (sangseok) in front of the tomb portal.
  addBox(b, px - 1.05, px + 1.05, upperY, upperY + 0.42, pz + 0.82, pz + 1.48, '#a6a094', BUCKET.MATTE);
  addBox(b, px - 1.16, px + 1.16, upperY + 0.42, upperY + 0.56, pz + 0.74, pz + 1.56, '#c2bcb0', BUCKET.MATTE);

  // 2) Tomb No. 6 (eastern major tumulus).
  addTumulusMound(b, {
    x: 10.6, z: -6.8, y: upperY,
    rx: 6.7, rz: 6.5, h: 4.6,
    exponent: 0.74, segs: 20, rings: 6,
    baseCurb: true, curbH: 0.48,
    grassHex: '#557137', sunHex: '#6f8d47', shadeHex: '#3a5026',
    curbHex: '#989287', seed: 4212,
  });

  // 3) Tomb No. 5 (southeastern lower mound).
  addTumulusMound(b, {
    x: 13.4, z: 9.8, y: 0.0,
    rx: 5.5, rz: 5.3, h: 3.7,
    exponent: 0.76, segs: 18, rings: 5,
    baseCurb: true, curbH: 0.42,
    grassHex: '#587439', sunHex: '#718f48', shadeHex: '#3c5227',
    curbHex: '#9a9489', seed: 4213,
  });

  // 4) Western royal mound (Songsan-ri tombs 1-4 cluster).
  addTumulusMound(b, {
    x: -14.8, z: -11.4, y: upperY,
    rx: 5.4, rz: 5.2, h: 3.9,
    exponent: 0.75, segs: 18, rings: 5,
    baseCurb: true, curbH: 0.42,
    grassHex: '#546f36', sunHex: '#6d8b46', shadeHex: '#394f25',
    curbHex: '#989287', seed: 4214,
  });

  // Sungdeokjeon Memorial Gate Pavilion (formal 3-bay ceremonial entrance framing the south axis).
  const gx = -4.5;
  const gz = 14.2;
  // Split stone podiums leaving a 3.4 m walkable central gateway.
  addBox(b, gx - 5.4, gx - 1.85, 0.0, 0.48, gz - 1.8, gz + 1.8, '#a6a094', BUCKET.MATTE);
  addBox(b, gx + 1.85, gx + 5.4, 0.0, 0.48, gz - 1.8, gz + 1.8, '#a6a094', BUCKET.MATTE);
  // 8 entasis crimson pillars supporting the tall gate pavilion roof.
  const colXs = [gx - 4.8, gx - 2.1, gx + 2.1, gx + 4.8];
  for (const cx of colXs) {
    for (const sz of [-1.25, 1.25]) {
      addPolyFrustum(b, { cx, cz: gz + sz, y0: 0.48, y1: 0.72, r0: 0.28, r1: 0.22, sides: 6, hex: '#b6b0a4' });
      addEntasisPillar(b, cx, gz + sz, 0.72, 4.45, 0.20, 0.22, 0.17, PALETTE.crimson, 8);
    }
  }
  // Side bay dark timber double doors + plaster side walls.
  addBox(b, gx - 4.65, gx - 2.25, 0.48, 3.85, gz - 0.14, gz + 0.14, '#5f3b26', BUCKET.MATTE);
  addBox(b, gx + 2.25, gx + 4.65, 0.48, 3.85, gz - 0.14, gz + 0.14, '#5f3b26', BUCKET.MATTE);
  addBox(b, gx - 4.92, gx - 4.68, 0.48, 4.15, gz - 1.15, gz + 1.15, PALETTE.plaster, BUCKET.MATTE);
  addBox(b, gx + 4.68, gx + 4.92, 0.48, 4.15, gz - 1.15, gz + 1.15, PALETTE.plaster, BUCKET.MATTE);
  // Dancheong frieze + lit ceremonial signboard plaque.
  addDancheongBand(b, {
    cx: gx, cz: gz, halfX: 5.0, halfZ: 1.45, y0: 4.38, height: 0.84,
    dapoCountX: 7, dapoCountZ: 3,
    plaque: { side: 'S', width: 1.9, height: 0.78, y0: 3.72, lit: true },
  });
  // Sweeping paljak giwa roof over Sungdeokjeon gate pavilion.
  addPaljakRoof(b, {
    cx: gx, cz: gz,
    eaveX: 6.4, eaveZ: 3.05, ridgeX: 4.1,
    eaveH: 5.18, ridgeH: 7.75, topH: 8.38,
    xSegs: 4, zSegs: 2, addGlow: true,
  });

  // Flanking hanok heritage walls extending from Sungdeokjeon gate pavilion.
  addStoneWall(b, { x0: -17.6, z0: 14.2, x1: -9.8, z1: 14.2, y: 0.0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 0.8, z0: 14.2, x1: 6.6, z1: 14.2, y: 0.0, height: 1.85, thick: 0.48, style: 'hanok' });

  // Memorial stele on the east forecourt lawn.
  addMemorialStele(b, { x: 4.4, z: 11.4, y: 0.0, ry: -0.25, scale: 0.96, withPavilion: false });

  // Korean red pines framing the northern tumuli ridge (tall royal backdrop ~10.0 m).
  const pines = [
    [-19.2, -16.0, 1.38, 0.6, 0.3, 4251],
    [-8.6, -16.4, 1.50, -0.4, 0.3, 4252],
    [3.8, -16.2, 1.46, 0.5, 0.2, 4253],
    [18.8, -15.4, 1.34, -0.5, 0.3, 4254],
    [-19.4, -2.4, 1.15, 0.4, -0.2, 4255],
    [19.2, -0.6, 1.12, -0.4, -0.2, 4256],
  ];
  for (const [px2, pz2, sc, lx, lz, sd] of pines) {
    addKoreanPine(b, { x: px2, z: pz2, y: upperY, scale: sc, leanX: lx, leanZ: lz, seed: sd, detail: 'medium' });
  }

  // Spring cherry blossom trees framing the southern memorial plaza and western lawn.
  const cherries = [
    [-16.4, 11.2, 0.98, 'pink', 4261],
    [-12.2, 16.4, 0.92, 'white', 4262],
    [2.6, 16.6, 0.96, 'pink', 4263],
    [18.2, 15.8, 0.94, 'white', 4264],
    [-18.6, 6.2, 0.90, 'pink', 4265],
  ];
  for (const [cx2, cz2, sc, tint, sd] of cherries) {
    addCherryTree(b, { x: cx2, z: cz2, y: 0.0, scale: sc, blossomTint: tint, seed: sd, detail: 'medium' });
  }

  // Warm heritage lanterns and carved granite benches.
  addStoneLantern(b, { x: -7.4, z: 5.8, y: 0.02, scale: 0.94, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -1.6, z: 5.8, y: 0.02, scale: 0.94, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -7.2, z: 17.2, y: 0.02, scale: 0.90, glow: true, style: 'park' });
  addStoneLantern(b, { x: -1.8, z: 17.2, y: 0.02, scale: 0.90, glow: true, style: 'park' });
  addStoneLantern(b, { x: -14.2, z: 7.1, y: 0.02, scale: 0.88, glow: true, style: 'park' });
  addStoneLantern(b, { x: 6.2, z: 7.1, y: 0.02, scale: 0.88, glow: true, style: 'park' });

  addParkBench(b, { x: -11.4, z: 10.2, y: 0.02, ry: Math.PI, length: 1.9, style: 'granite' });
  addParkBench(b, { x: 1.8, z: 10.2, y: 0.02, ry: Math.PI, length: 1.9, style: 'granite' });
  addParkBench(b, { x: -10.4, z: 3.0, y: upperY, ry: Math.PI, length: 1.8, style: 'granite' });
  addParkBench(b, { x: 5.8, z: 3.0, y: upperY, ry: Math.PI, length: 1.8, style: 'granite' });

  return b;
}

// ============================================================================
// 3. Nonsan Donam Seowon Eungdodang and Grounds (UNESCO Seowon)
// ============================================================================
function buildNonsanDonamseowon(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    emissive: [0.80, 0.62, 0.30],
    seed: 4301,
  });

  // Seowon compound terrace & terrain plinth skirt (40 m x 42 m).
  addTerrainPlinthSkirt(b, {
    x0: -20.0, x1: 20.0, z0: -21.0, z1: 21.0,
    topY: 0.0,
    skirtDepth: dem.skirtDepth,
    topHex: '#637a45',
    sideHex: '#827c72',
    copingHex: '#ada79b',
    batter: 0.42,
    courses: 3,
    topSurface: true,
  });

  // Tamped sandy-earth scholarly courtyard (madang) inside the kkotdam enclosure + forecourt.
  addBox(b, -13.6, 13.6, -0.02, 0.03, -15.4, 7.4, '#c9bfa8', BUCKET.MATTE);
  addBox(b, -12.6, 12.6, -0.02, 0.025, 7.4, 19.6, '#c2b8a2', BUCKET.MATTE);

  // Ceremonial flagstone walkway axis from Hongsalmun through Sanangnu to Eungdodang.
  addFlagstoneWalkway(b, { x0: 0.0, z0: -2.4, x1: 0.0, z1: 20.2, width: 3.0, y: 0.035, slabLen: 1.2, seed: 431 });
  addFlagstoneWalkway(b, { x0: -6.8, z0: -2.4, x1: 6.8, z1: -2.4, width: 2.4, y: 0.035, slabLen: 1.15, seed: 432 });
  addFlagstoneWalkway(b, { x0: 1.6, z0: 14.4, x1: 7.4, z1: 14.4, width: 1.8, y: 0.035, slabLen: 1.1, seed: 433 });

  // 1) Monumental Eungdodang Lecture Hall (Treasure No. 1569) at cx=0, cz=-9.2.
  const ex = 0.0;
  const ez = -9.2;
  const podTop = addStonePodium(b, {
    cx: ex, cz: ez, halfX: 9.2, halfZ: 4.8, y0: 0.03, height: 1.15,
    stairs: [
      { side: 'S', offset: -4.2, width: 2.3, steps: 5, run: 1.35 },
      { side: 'S', offset: 4.2, width: 2.3, steps: 5, run: 1.35 },
    ],
  });
  // Elevated pine maru veranda floor deck.
  addBox(b, ex - 8.75, ex + 8.75, podTop, podTop + 0.16, ez - 4.35, ez + 4.35, PALETTE.pineMaru, BUCKET.MATTE);

  // 5x3-bay timber hall columns (stately entasis pillars).
  const hallColXs = [-8.2, -4.92, -1.64, 1.64, 4.92, 8.2];
  const hallColZs = [ez - 3.85, ez + 3.85];
  const colTopY = podTop + 3.85;
  for (const cx of hallColXs) {
    for (const cz of hallColZs) {
      addPolyFrustum(b, { cx, cz, y0: podTop + 0.14, y1: podTop + 0.36, r0: 0.27, r1: 0.22, sides: 8, hex: '#b6b0a4' });
      addEntasisPillar(b, cx, cz, podTop + 0.36, colTopY, 0.21, 0.24, 0.18, '#6a4028', 8);
    }
  }
  // Intermediate gable-end columns on west and east flanks.
  for (const cx of [-8.2, 8.2]) {
    for (const dz of [-1.3, 1.3]) {
      addEntasisPillar(b, cx, ez + dz, podTop + 0.36, colTopY, 0.19, 0.21, 0.17, '#6a4028', 8);
    }
  }
  // Lime-plaster side & rear enclosure walls + recessed inner maru sanctuary wall.
  addBox(b, ex - 8.32, ex - 8.08, podTop + 0.16, colTopY - 0.10, ez - 3.85, ez + 2.45, PALETTE.plaster, BUCKET.MATTE);
  addBox(b, ex + 8.08, ex + 8.32, podTop + 0.16, colTopY - 0.10, ez - 3.85, ez + 2.45, PALETTE.plaster, BUCKET.MATTE);
  addBox(b, ex - 8.2, ex + 8.2, podTop + 0.16, colTopY - 0.10, ez - 3.96, ez - 3.74, PALETTE.plaster, BUCKET.MATTE);
  // Warm interior changhoji paper doors on the recessed study wall + timber mullions.
  addBox(b, ex - 7.8, ex + 7.8, podTop + 0.16, podTop + 1.05, ez + 1.65, ez + 1.88, PALETTE.plasterShade, BUCKET.MATTE);
  for (let i = 0; i < 5; i++) {
    const x0 = hallColXs[i] + 0.24;
    const x1 = hallColXs[i + 1] - 0.24;
    const xm = (x0 + x1) * 0.5;
    // Recessed wooden door frame.
    addBox(b, x0 - 0.08, x1 + 0.08, podTop + 1.02, colTopY - 0.42, ez + 1.68, ez + 1.88, '#583824', BUCKET.MATTE);
    // Warm amber glowing changhoji hanji panels (BUCKET.GLOW).
    b.pushQuad(
      BUCKET.GLOW,
      [x0 + 0.08, podTop + 1.12, ez + 1.90], [xm - 0.06, podTop + 1.12, ez + 1.90],
      [xm - 0.06, colTopY - 0.54, ez + 1.90], [x0 + 0.08, colTopY - 0.54, ez + 1.90],
      '#f7dc96'
    );
    b.pushQuad(
      BUCKET.GLOW,
      [xm + 0.06, podTop + 1.12, ez + 1.90], [x1 - 0.08, podTop + 1.12, ez + 1.90],
      [x1 - 0.08, colTopY - 0.54, ez + 1.90], [xm + 0.06, colTopY - 0.54, ez + 1.90],
      '#f7dc96'
    );
  }
  // Low carved wooden railing along outer east/west maru edges.
  for (const sx of [-1, 1]) {
    const rx = ex + sx * 8.45;
    addStrut(b, [rx, podTop + 0.85, ez + 2.4], [rx, podTop + 0.85, ez + 3.95], 0.055, '#6c4429', BUCKET.MATTE);
    addStrut(b, [rx, podTop + 0.48, ez + 2.4], [rx, podTop + 0.48, ez + 3.95], 0.045, '#6c4429', BUCKET.MATTE);
  }
  // Dancheong-inspired lintel band + lit Eungdodang signboard plaque.
  addDancheongBand(b, {
    cx: ex, cz: ez, halfX: 8.35, halfZ: 3.95, y0: colTopY - 0.12, height: 0.78,
    dapoCountX: 9, dapoCountZ: 5,
  });
  // Monumental overhanging Matbae (gable) giwa roof of Eungdodang.
  addMatbaeRoof(b, {
    cx: ex, cz: ez,
    ridgeHalf: 10.6, slopeHalf: 6.35,
    eaveH: colTopY + 0.58, ridgeH: 9.85, topH: 10.75,
    axis: 'x', ridgeLift: 0.22, eaveLift: 0.28,
    rSegs: 6, sSegs: 4, tileHexB: '#353b44', addGlow: false, addJapsang: false,
  });

  tablet(b,4.57,-4.86,1);
  tablet(b,5.18,9.59,1);
  hallJoinery(b,hallColXs,ez+3.85,1,podTop+.16,colTopY,colTopY+.58,.28,10.6);
  // Eungdodang's gable-end rain shelters (nunseop roofs).
  for(const sign of [-1,1]){
    const x=sign*8.31;
    for(let j=0;j<18;j++){
      const z=ez-4.05+j*.45;
      b.pushQuad(0,[x,4.93,z],[x+sign*1.48,4.49,z],[x+sign*1.48,4.49,z+.45],[x,4.93,z+.45],
        j%2?'#393e45':'#45494e');
      addStrut(b,[x,4.93,z],[x+sign*1.48,4.49,z],.055,'#282d34',0);
    }
    for(const dz of [-3.85,-1.3,1.3,3.85])
      addStrut(b,[x,3.71,ez+dz],[x+sign*1.19,4.51,ez+dz],.083,'#633e29',0);
  }
  // 2) Sanangnu 2-Story Entrance Gate Pavilion (cx=0, cz=7.4) with walkable central bay.
  const sx = 0.0;
  const sz = 7.4;
  // Lower flanking stone footings & timber gate bays (clear 4.0 m central passage x in [-2.0, 2.0]).
  addBox(b, -5.6, -2.15, 0.02, 0.42, sz - 1.95, sz + 1.95, '#a49e92', BUCKET.MATTE);
  addBox(b, 2.15, 5.6, 0.02, 0.42, sz - 1.95, sz + 1.95, '#a49e92', BUCKET.MATTE);
  // 8 lower stout stone/timber pillars lifting the 2nd-story pavilion deck.
  const nuXs = [-5.1, -2.35, 2.35, 5.1];
  const nuFloorY = 2.85;
  for (const nx of nuXs) {
    for (const nz of [sz - 1.55, sz + 1.55]) {
      addPolyFrustum(b, { cx: nx, cz: nz, y0: 0.40, y1: 1.15, r0: 0.26, r1: 0.22, sides: 6, hex: '#9e988d' });
      addEntasisPillar(b, nx, nz, 1.15, nuFloorY, 0.19, 0.21, 0.18, '#663d26', 8);
    }
  }
  // Flanking side wooden gate doors in outer lower bays.
  addBox(b, -4.95, -2.50, 0.42, nuFloorY - 0.15, sz - 0.12, sz + 0.12, '#5c3924', BUCKET.MATTE);
  addBox(b, 2.50, 4.95, 0.42, nuFloorY - 0.15, sz - 0.12, sz + 0.12, '#5c3924', BUCKET.MATTE);
  // Upper cantilevered pine maru floor deck + wooden balustrade on all 4 sides.
  addBox(b, -5.75, 5.75, nuFloorY, nuFloorY + 0.24, sz - 2.15, sz + 2.15, PALETTE.pineMaru, BUCKET.MATTE);
  const nuColTop = nuFloorY + 2.75;
  for (const nx of nuXs) {
    for (const nz of [sz - 1.65, sz + 1.65]) {
      addEntasisPillar(b, nx, nz, nuFloorY + 0.24, nuColTop, 0.17, 0.19, 0.15, PALETTE.crimson, 8);
    }
  }
  // Upper-story carved balustrade rails and balusters.
  const balTop = nuFloorY + 0.96;
  const balMid = nuFloorY + 0.56;
  for (const bz of [sz - 2.02, sz + 2.02]) {
    addStrut(b, [-5.62, balTop, bz], [5.62, balTop, bz], 0.055, '#72462a', BUCKET.MATTE);
    addStrut(b, [-5.62, balMid, bz], [5.62, balMid, bz], 0.042, '#643d25', BUCKET.MATTE);
    for (let i = -5; i <= 5; i++) {
      addStrut(b, [i * 1.05, nuFloorY + 0.24, bz], [i * 1.05, balTop, bz], 0.032, '#6d4429', BUCKET.MATTE);
    }
  }
  for (const bx of [-5.62, 5.62]) {
    addStrut(b, [bx, balTop, sz - 2.02], [bx, balTop, sz + 2.02], 0.055, '#72462a', BUCKET.MATTE);
    addStrut(b, [bx, balMid, sz - 2.02], [bx, balMid, sz + 2.02], 0.042, '#643d25', BUCKET.MATTE);
  }
  // Hanging warm lantern inside upper Sanangnu pavilion.
  addStrut(b, [0, nuColTop - 0.1, sz], [0, nuColTop - 0.55, sz], 0.03, '#3b281c', BUCKET.MATTE);
  addPolyFrustum(b, { cx: 0, cz: sz, y0: nuColTop - 1.02, y1: nuColTop - 0.55, r0: 0.26, r1: 0.22, sides: 6, hex: '#fce3a0', bucket: BUCKET.GLOW });
  // Dancheong frieze + Sanangnu signboard plaque + Paljak giwa roof.
  addDancheongBand(b, {
    cx: sx, cz: sz, halfX: 5.3, halfZ: 1.80, y0: nuColTop - 0.14, height: 0.72,
    dapoCountX: 7, dapoCountZ: 3,
  });
  addPaljakRoof(b, {
    cx: sx, cz: sz,
    eaveX: 7.05, eaveZ: 3.45, ridgeX: 4.55,
    eaveH: nuColTop + 0.52, ridgeH: 8.15, topH: 8.75,
    xSegs: 4, zSegs: 2, tileHexB: '#353b44', addGlow: false,
  });

  // 3) Signature Donam Seowon flower-patterned walls (kkotdam) enclosing the courtyard.
  addStoneWall(b, { x0: -13.6, z0: -15.4, x1: -13.6, z1: 7.4, y: 0.0, height: 1.98, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: 13.6, z0: -15.4, x1: 13.6, z1: 7.4, y: 0.0, height: 1.98, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: -13.6, z0: -15.4, x1: 13.6, z1: -15.4, y: 0.0, height: 1.98, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: -13.6, z0: 7.4, x1: -5.4, z1: 7.4, y: 0.0, height: 1.98, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: 5.4, z0: 7.4, x1: 13.6, z1: 7.4, y: 0.0, height: 1.98, thick: 0.50, style: 'kkotdam' });

  // 4) Red Hongsalmun spirit gate at the outer south approach.
  addHongsalmun(b, { cx: 0.0, cz: 17.8, y: 0.02, ry: 0, width: 4.4, height: 4.85, spikes: 9 });

  // 5) Memorial stele pavilion (bigak) off to the east side of the forecourt.
  addMemorialStele(b, { x: 9.8, z: 14.4, y: 0.02, ry: 0, scale: 1.02, withPavilion: true, glow: true });

  // Scholarly Korean red pine grove and ancient forecourt zelkova tree.
  const pines = [
    [-16.8, -17.6, 1.24, 0.5, 0.3, 4351],
    [0.6, -18.2, 1.32, -0.4, 0.2, 4352],
    [16.8, -17.4, 1.22, -0.5, 0.3, 4353],
    [-16.8, -3.2, 1.12, 0.4, -0.2, 4354],
    [16.8, -2.6, 1.14, -0.4, -0.2, 4355],
    [16.6, 11.4, 1.06, -0.4, 0.3, 4356],
  ];
  for (const [px2, pz2, sc, lx, lz, sd] of pines) {
    addKoreanPine(b, { x: px2, z: pz2, y: 0.0, scale: sc, leanX: lx, leanZ: lz, seed: sd, detail: 'medium' });
  }
  addZelkovaTree(b, { x: -12.6, z: 14.6, y: 0.0, scale: 1.10, seed: 4361, detail: 'medium' });

  // Courtyard and forecourt stone lanterns and wooden resting benches.
  addStoneLantern(b, { x: -8.6, z: -2.2, y: 0.03, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 8.6, z: -2.2, y: 0.03, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -3.2, z: 12.2, y: 0.03, scale: 0.90, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 3.2, z: 12.2, y: 0.03, scale: 0.90, glow: true, style: 'seokdeung' });

  addParkBench(b, { x: -9.8, z: 3.4, y: 0.03, ry: Math.PI / 2, length: 1.9, style: 'timber' });
  addParkBench(b, { x: 9.8, z: 3.4, y: 0.03, ry: -Math.PI / 2, length: 1.9, style: 'timber' });
  addParkBench(b, { x: -6.4, z: 16.0, y: 0.03, ry: Math.PI, length: 1.9, style: 'timber' });

  return b;
}

// ============================================================================
// 4. Danyang Dodamsambong Peaks and Samdojeong Pavilion (Scenic Site No. 44)
// ============================================================================
function addLimestonePeak(b, { cx, cz, y0, tiers, buttresses = [], seed = 1 }) {
  const rng = mulberry32(seed);
  const strata = ['#64625c', '#7c786f', '#948e81', '#a8a08f', '#878176', '#b3aa98'];
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const hexA = strata[i % strata.length];
    const hexB = strata[(i + 2) % strata.length];
    addPolyFrustum(b, {
      cx: cx + (t.dx ?? 0),
      cz: cz + (t.dz ?? 0),
      y0: t.y0,
      y1: t.y1,
      r0: t.r0,
      r1: t.r1,
      sides: t.sides ?? 9,
      hex: hexA,
      altHex: hexB,
      capTop: t.capTop ?? (i === tiers.length - 1),
      capBot: false,
      angleOff: (t.off ?? 0) + (rng() - 0.5) * 0.25,
    });
  }
  for (let i = 0; i < buttresses.length; i++) {
    const bt = buttresses[i];
    addPolyFrustum(b, {
      cx: cx + bt.dx,
      cz: cz + bt.dz,
      y0: bt.y0 ?? y0,
      y1: bt.y1,
      r0: bt.r0,
      r1: bt.r1,
      sides: bt.sides ?? 6,
      hex: strata[(i + 1) % strata.length],
      altHex: strata[(i + 3) % strata.length],
      capTop: true,
      angleOff: bt.off ?? (i * 0.7),
    });
  }
}

function buildDanyangDodamsambong(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    waterOpts: { rough: 0.09, metal: 0.22 },
    emissive: [0.80, 0.62, 0.30],
    seed: 4401,
  });

  // Riverbed & limestone embankment terrain plinth skirt (42 m x 34 m).
  addTerrainPlinthSkirt(b, {
    x0: -21.0, x1: 21.0, z0: -17.0, z1: 17.0,
    topY: -0.10,
    skirtDepth: dem.skirtDepth,
    topHex: '#244b54',
    sideHex: '#5e5c57',
    copingHex: '#7d7a72',
    batter: 0.45,
    courses: 3,
    topSurface: true,
  });

  // Expansive glossy emerald Namhangang river water surface (BUCKET.WATER) across z in [-16.6, 7.6].
  const waterY = 0.08;
  const xSteps = 8;
  const zSteps = 6;
  const wx0 = -20.8, wx1 = 20.8, wz0 = -16.6, wz1 = 7.6;
  const wPos = [], wNorm = [], wCol = [], wIdx = [];
  const cDeep = [0.032, 0.115, 0.138];
  const cMid = [0.055, 0.175, 0.198];
  const cEdge = [0.095, 0.245, 0.258];
  for (let iz = 0; iz <= zSteps; iz++) {
    const vz = iz / zSteps;
    const pz = wz0 + vz * (wz1 - wz0);
    for (let ix = 0; ix <= xSteps; ix++) {
      const vx = ix / xSteps;
      const px = wx0 + vx * (wx1 - wx0);
      wPos.push(px, waterY, pz);
      wNorm.push(0, 1, 0);
      // Shallower luminous emerald tone near the three karst peaks and southern quay.
      const dPeaks = Math.min(
        Math.hypot(px - 0.0, pz + 5.2),
        Math.hypot(px - 10.4, pz + 3.8),
        Math.hypot(px + 9.8, pz + 2.2)
      );
      const nearQuay = Math.max(0, 1 - Math.abs(pz - wz1) / 5.0);
      const nearPeak = Math.max(0, 1 - dPeaks / 7.5);
      const k = Math.min(1, Math.max(nearQuay * 0.85, nearPeak * 0.95));
      const col = k < 0.5
        ? [
            cDeep[0] + (cMid[0] - cDeep[0]) * (k * 2),
            cDeep[1] + (cMid[1] - cDeep[1]) * (k * 2),
            cDeep[2] + (cMid[2] - cDeep[2]) * (k * 2),
          ]
        : [
            cMid[0] + (cEdge[0] - cMid[0]) * ((k - 0.5) * 2),
            cMid[1] + (cEdge[1] - cMid[1]) * ((k - 0.5) * 2),
            cMid[2] + (cEdge[2] - cMid[2]) * ((k - 0.5) * 2),
          ];
      wCol.push(col[0], col[1], col[2]);
    }
  }
  const stride = xSteps + 1;
  for (let iz = 0; iz < zSteps; iz++) {
    for (let ix = 0; ix < xSteps; ix++) {
      const a = iz * stride + ix;
      const c = a + stride;
      wIdx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  b.pushIndexedMesh(BUCKET.WATER, wPos, wNorm, wCol, wIdx);

  // Walkable southern dressed-granite riverside viewing quay and lantern plaza (z in [7.2, 17.0]).
  const quayY = 0.56;
  addTaperedBox(b, -21.0, 21.0, 6.8, 17.0, -20.8, 20.8, 7.2, 16.9, -0.30, quayY, '#8b857b', true, BUCKET.MATTE);
  addBox(b, -20.9, 20.9, quayY - 0.14, quayY + 0.04, 7.12, 16.95, '#b6b0a4', BUCKET.MATTE);
  // Central projecting stone overlook terrace facing the three peaks.
  addTaperedBox(b, -5.8, 5.8, 5.8, 7.6, -5.4, 5.4, 6.1, 7.4, -0.30, quayY + 0.06, '#969086', true, BUCKET.MATTE);
  addBox(b, -5.5, 5.5, quayY - 0.08, quayY + 0.08, 6.02, 7.55, '#c2bcb0', BUCKET.MATTE);
  // Wide flagstone promenade paving along the quay.
  addFlagstoneWalkway(b, { x0: -19.4, z0: 11.4, x1: 19.4, z1: 11.4, width: 4.8, y: quayY + 0.04, slabLen: 1.35, seed: 441 });
  addFlagstoneWalkway(b, { x0: 0.0, z0: 6.4, x1: 0.0, z1: 16.4, width: 4.6, y: quayY + 0.07, slabLen: 1.15, seed: 442 });

  // Low stone riverside safety coping bollards with generous viewing gaps along the quay rim.
  for (const bx of [-18.2, -13.8, -9.4, -5.1, 5.1, 9.4, 13.8, 18.2]) {
    addBox(b, bx - 0.24, bx + 0.24, quayY + 0.04, quayY + 0.78, 7.22, 7.62, '#a49e92', BUCKET.MATTE);
    addBox(b, bx - 0.28, bx + 0.28, quayY + 0.78, quayY + 0.90, 7.18, 7.66, '#bfb9ad', BUCKET.MATTE);
  }
  for (const [x0, x1] of [[-18.0, -14.0], [-13.6, -9.6], [-9.2, -5.3], [5.3, 9.2], [9.6, 13.6], [14.0, 18.0]]) {
    addStrut(b, [x0, quayY + 0.68, 7.42], [x1, quayY + 0.68, 7.42], 0.045, '#4b4742', BUCKET.MATTE);
  }

  // 1) Central Janggunbong (Husband Peak) rising boldly out of Namhangang + Samdojeong pavilion.
  addLimestonePeak(b, {
    cx: 0.0, cz: -5.4, y0: -0.35, seed: 4411,
    tiers: [
      { y0: -0.35, y1: 1.45, r0: 5.2, r1: 4.35, sides: 10, dx: 0.0, dz: 0.0 },
      { y0: 1.45, y1: 3.40, r0: 4.55, r1: 3.85, sides: 9, dx: 0.15, dz: -0.10 },
      { y0: 3.40, y1: 5.55, r0: 4.05, r1: 3.35, sides: 9, dx: -0.10, dz: 0.05 },
      { y0: 5.55, y1: 7.45, r0: 3.45, r1: 2.95, sides: 8, dx: 0.05, dz: -0.05 },
      { y0: 7.45, y1: 8.35, r0: 3.10, r1: 2.85, sides: 8, dx: 0.0, dz: 0.0, capTop: true },
    ],
    buttresses: [
      { dx: -2.8, dz: 1.6, y0: -0.35, y1: 4.2, r0: 2.1, r1: 0.9, sides: 6 },
      { dx: 3.0, dz: 1.1, y0: -0.35, y1: 5.1, r0: 2.3, r1: 1.0, sides: 6 },
      { dx: -2.4, dz: -2.4, y0: -0.35, y1: 6.2, r0: 2.2, r1: 0.85, sides: 6 },
      { dx: 2.2, dz: -2.5, y0: -0.35, y1: 5.4, r0: 2.0, r1: 0.85, sides: 6 },
      { dx: 0.4, dz: 2.9, y0: -0.35, y1: 2.6, r0: 1.9, r1: 1.1, sides: 6 },
    ],
  });

  // Hexagonal wooden Samdojeong pavilion perched atop central Janggunbong summit!
  addJeongjaPavilion(b, {
    x: 0.0, z: -5.4, y: 8.30,
    radius: 2.52, sides: 6, ry: Math.PI / 6,
    podiumH: 0.45, colH: 2.40, roofH: 2.15,
    openBay: 1, glow: true,
  });

  // Gnarled cliffside red pines clinging to Janggunbong rock ledges.
  addKoreanPine(b, { x: -3.1, z: -3.8, y: 4.05, scale: 0.62, leanX: -0.95, leanZ: 0.35, seed: 4421, detail: 'low' });
  addKoreanPine(b, { x: 3.2, z: -4.4, y: 4.95, scale: 0.56, leanX: 0.90, leanZ: 0.25, seed: 4422, detail: 'low' });

  // 2) Eastern Cheobong (Wife Peak) rising gracefully on the east flank.
  addLimestonePeak(b, {
    cx: 10.4, cz: -3.8, y0: -0.35, seed: 4412,
    tiers: [
      { y0: -0.35, y1: 1.75, r0: 4.2, r1: 3.3, sides: 9, dx: 0.0, dz: 0.0 },
      { y0: 1.75, y1: 4.15, r0: 3.45, r1: 2.45, sides: 8, dx: -0.20, dz: 0.10 },
      { y0: 4.15, y1: 6.55, r0: 2.55, r1: 1.45, sides: 7, dx: -0.35, dz: 0.15 },
      { y0: 6.55, y1: 8.75, r0: 1.50, r1: 0.32, sides: 6, dx: -0.45, dz: 0.18, capTop: true },
    ],
    buttresses: [
      { dx: 2.2, dz: 1.5, y0: -0.35, y1: 3.6, r0: 1.8, r1: 0.75, sides: 6 },
      { dx: -2.0, dz: -1.4, y0: -0.35, y1: 4.8, r0: 1.7, r1: 0.65, sides: 6 },
      { dx: 1.4, dz: -2.1, y0: -0.35, y1: 3.2, r0: 1.6, r1: 0.70, sides: 6 },
    ],
  });
  addKoreanPine(b, { x: 12.1, z: -2.5, y: 3.45, scale: 0.58, leanX: 0.85, leanZ: 0.3, seed: 4423, detail: 'low' });

  // 3) Western Cheopbong (Concubine Peak) tilted expressively on the west flank.
  addLimestonePeak(b, {
    cx: -9.8, cz: -2.2, y0: -0.35, seed: 4413,
    tiers: [
      { y0: -0.35, y1: 1.55, r0: 3.65, r1: 2.85, sides: 8, dx: 0.0, dz: 0.0 },
      { y0: 1.55, y1: 3.75, r0: 2.95, r1: 1.95, sides: 7, dx: -0.25, dz: -0.15 },
      { y0: 3.75, y1: 6.35, r0: 2.05, r1: 0.38, sides: 6, dx: -0.45, dz: -0.22, capTop: true },
    ],
    buttresses: [
      { dx: -1.8, dz: 1.4, y0: -0.35, y1: 2.9, r0: 1.55, r1: 0.65, sides: 6 },
      { dx: 1.9, dz: -1.1, y0: -0.35, y1: 3.5, r0: 1.45, r1: 0.60, sides: 6 },
    ],
  });
  addKoreanPine(b, { x: -11.4, z: -1.1, y: 2.75, scale: 0.52, leanX: -0.85, leanZ: 0.2, seed: 4424, detail: 'low' });

  // Partially submerged limestone river shoal boulders around the three peaks.
  const shoals = [
    [-5.6, -1.2, 1.35, 0.72, 1.05, 4431],
    [5.8, -1.6, 1.45, 0.78, 1.10, 4432],
    [0.8, -10.8, 1.65, 0.85, 1.25, 4433],
    [-13.8, -5.8, 1.25, 0.68, 0.95, 4434],
    [14.8, -6.2, 1.30, 0.70, 1.00, 4435],
  ];
  for (const [bx, bz, rx, ry, rz, sd] of shoals) {
    addShoreBoulder(b, bx, bz, 0.14, rx, ry, rz, sd);
  }

  // Riverside viewing quay pines, warm stone lanterns, benches, and scenic memorial stele.
  addKoreanPine(b, { x: -18.8, z: 14.8, y: quayY + 0.04, scale: 1.05, leanX: 0.5, leanZ: -0.4, seed: 4441, detail: 'medium' });
  addKoreanPine(b, { x: 18.8, z: 14.8, y: quayY + 0.04, scale: 1.08, leanX: -0.5, leanZ: -0.4, seed: 4442, detail: 'medium' });
  addKoreanPine(b, { x: -15.6, z: 15.4, y: quayY + 0.04, scale: 0.88, leanX: 0.3, leanZ: -0.3, seed: 4443, detail: 'low' });
  addKoreanPine(b, { x: 15.6, z: 15.4, y: quayY + 0.04, scale: 0.92, leanX: -0.3, leanZ: -0.3, seed: 4444, detail: 'low' });

  addStoneLantern(b, { x: -4.4, z: 6.7, y: quayY + 0.08, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 4.4, z: 6.7, y: quayY + 0.08, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -12.6, z: 8.4, y: quayY + 0.04, scale: 0.90, glow: true, style: 'park' });
  addStoneLantern(b, { x: 12.6, z: 8.4, y: quayY + 0.04, scale: 0.90, glow: true, style: 'park' });
  addStoneLantern(b, { x: -7.8, z: 15.0, y: quayY + 0.04, scale: 0.88, glow: true, style: 'park' });
  addStoneLantern(b, { x: 7.8, z: 15.0, y: quayY + 0.04, scale: 0.88, glow: true, style: 'park' });

  addParkBench(b, { x: -10.8, z: 13.6, y: quayY + 0.04, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: -5.4, z: 13.6, y: quayY + 0.04, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 5.4, z: 13.6, y: quayY + 0.04, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 10.8, z: 13.6, y: quayY + 0.04, ry: Math.PI, length: 2.0, style: 'timber' });

  addMemorialStele(b, { x: -14.2, z: 14.0, y: quayY + 0.04, ry: 0.35, scale: 0.90, withPavilion: false });

  return b;
}

// ============================================================================
// Target Catalog, Manifests, and Batch Generation
// ============================================================================
const TARGETS = [
  {
    id: 'buyeo-gungnamji-poryongjeong',
    prefix: 'gungnamji',
    name: '부여 궁남지 포룡정 연못공원',
    enName: 'Buyeo Gungnamji Poryongjeong Pond Park',
    gu: '충남 부여군',
    enGu: 'Buyeo, Chungnam',
    lat: 36.26969,
    lon: 126.91216,
    halfX: 22,
    halfZ: 19,
    yOff: -0.25,
    build: buildBuyeoGungnamji,
    makeColl: topH => [
      [-15.2, -2.2, -13.0, 11.4, 1.5],
      [2.2, 15.2, -13.0, 11.4, 1.5],
      [-2.2, 2.2, -13.0, -6.4, 1.5],
      [-3.8, 3.8, -4.6, 3.0, topH],
    ],
    notes: 'Original procedural GLB of Buyeo Gungnamji Pond and Poryongjeong Park (Historic Site No. 135, Baekje Sabi Royal Garden) in Buyeo, Chungnam, generated by scripts/gen-chungcheong-heritage-parks.mjs. Dressed granite-rimmed oval glossy lotus pond dotted with lotus pads and blossoms, stone-revetted central islet, hexagonal wooden Poryongjeong pavilion with upturned giwa eaves and warm evening illumination, arched timber footbridge, lakeside flagstone promenade, weeping willows, Korean red pines, Baekje stone lanterns, benches, memorial stele, and terrain plinth skirt are estimated from public heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'gongju-muryeong-royal-tombs',
    prefix: 'muryeong',
    name: '공주 무령왕릉과 왕릉원 공원',
    enName: 'Gongju Royal Tomb of King Muryeong and Tombs Park',
    gu: '충남 공주시',
    enGu: 'Gongju, Chungnam',
    lat: 36.46214,
    lon: 127.11394,
    halfX: 22,
    halfZ: 19,
    yOff: -0.25,
    build: buildGongjuMuryeong,
    makeColl: topH => [
      [-12.2, 3.2, -14.8, 0.6, 6.5],
      [4.2, 17.0, -13.0, -0.4, 5.6],
      [8.2, 18.6, 4.6, 14.8, 3.8],
      [-19.8, -9.6, -16.4, -6.4, 4.9],
      [-17.8, -6.3, 12.6, 15.8, topH],
      [-2.7, 6.8, 12.6, 15.8, topH],
    ],
    notes: 'Original procedural GLB of Gongju Royal Tomb of King Muryeong and Tombs Park (UNESCO Baekje Historic Areas, Historic Site No. 13) in Gongju, Chungnam, generated by scripts/gen-chungcheong-heritage-parks.mjs. Terraced emerald hillside park with four hemispherical Baekje royal earthen tumuli mounds and granite retaining curbs, brick-vaulted arched tomb portal and stone offering altar on King Muryeong Tomb, Sungdeokjeon memorial gate pavilion with dancheong frieze and warm lanterns, flanking hanok walls, ceremonial flagstone walkways, red pine and cherry blossom groves, granite benches, stele, and terrain plinth skirt are estimated from public heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'nonsan-donamseowon',
    prefix: 'donam',
    name: '논산 돈암서원 응도당과 정원',
    enName: 'Nonsan Donamseowon Eungdodang and Garden',
    gu: '충남 논산시',
    enGu: 'Nonsan, Chungnam',
    lat: 36.20910,
    lon: 127.18055,
    halfX: 20,
    halfZ: 21,
    yOff: 0.025,
    build: buildNonsanDonamseowon,
    makeColl: topH => [
      [-9.5, 9.5, -14.2, -4.1, topH],
      [-13.9, -2.0, 5.4, 9.4, 8.8],
      [2.0, 13.9, 5.4, 9.4, 8.8],
      [-14.0, -13.2, -15.6, 5.4, 2.2],
      [13.2, 14.0, -15.6, 5.4, 2.2],
      [-14.0, 14.0, -15.8, -15.0, 2.2],
      [7.6, 12.0, 12.2, 16.6, 5.0],
    ],
    notes: 'Original procedural GLB of Nonsan Donamseowon Eungdodang and Garden (UNESCO Seowon, Treasure No. 1569) in Nonsan, Chungnam, generated by scripts/gen-chungcheong-heritage-parks.mjs. Monumental five-bay Eungdodang lecture hall on a dressed granite podium with wide overhanging matbae gable giwa roof and side rain shelters and warm hanji paper-door glow, two-story Sanangnu entrance gate pavilion with walkable central passage, flower-patterned kkotdam courtyard walls, red Hongsalmun spirit gate, protective bigak stele pavilion, ceremonial flagstone walkways, Korean red pine grove, forecourt zelkova tree, stone lanterns, benches, and terrain plinth skirt are estimated from public heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'danyang-dodamsambong',
    prefix: 'dodam',
    name: '단양 도담삼봉과 삼도정',
    enName: 'Danyang Dodamsambong Peaks and Samdojeong Pavilion',
    gu: '충북 단양군',
    enGu: 'Danyang, Chungbuk',
    lat: 37.00012,
    lon: 128.34389,
    halfX: 21,
    halfZ: 17,
    yOff: -0.20,
    build: buildDanyangDodamsambong,
    makeColl: topH => [
      [-5.4, 5.4, -10.8, 0.2, topH],
      [6.0, 15.0, -8.8, 1.2, 9.0],
      [-13.8, -5.8, -6.8, 2.2, 6.6],
      [-20.4, 20.4, -16.4, -9.2, 1.5],
      [-20.4, -13.8, -9.2, 5.6, 1.5],
      [15.0, 20.4, -9.2, 5.6, 1.5],
      [-13.8, 15.0, 2.2, 5.6, 1.5],
    ],
    notes: 'Original procedural GLB of Danyang Dodamsambong Peaks and Samdojeong Pavilion (Scenic Site No. 44) in Danyang, Chungbuk, generated by scripts/gen-chungcheong-heritage-parks.mjs. Expansive emerald glossy Namhangang river water platform with triad of sculptural stratified limestone river peaks (central Janggunbong, eastern Cheobong, western Cheopbong), hexagonal wooden Samdojeong pavilion with warm evening glow atop Janggunbong, gnarled cliffside Korean red pines, walkable southern dressed-granite viewing quay and lantern plaza with benches and memorial stele, and riverbed terrain plinth skirt are estimated from public heritage descriptions (est, approxFacade, approxDims).',
  },
];

async function main() {
  const batchLandmarks = [];
  const summary = [];

  for (const t of TARGETS) {
    const dem = sampleSiteDem(t.lat, t.lon, t.halfX, t.halfZ);
    if (t.id === 'nonsan-donamseowon') dem.demY = sampleDemPoints([[17870,150600]], DEM_CACHE)[0];
    const builder = t.build(dem);
    const glbRel = `models/heroes/${t.id}.glb`;
    const outPath = path.join(REPO_ROOT, 'public', glbRel);
    const stat = await exportHeritageGlb(builder, { prefix: t.prefix, outPath, millimetres: t.id === 'nonsan-donamseowon' });
    if (t.id === 'nonsan-donamseowon') stat.bytes = markHeritageGlb(t.id, outPath);

    const heroH = +stat.maxY.toFixed(2);
    const halfDiag = Math.hypot(stat.spanX, stat.spanZ) / 2;
    const metaR = Math.ceil(halfDiag) + 1;
    const exclusionRadius = Math.ceil(halfDiag) + 2;
    const treeClearR = Math.ceil(halfDiag) + 4;
    const coll = t.makeColl(heroH);

    // Write CC-BY-SA-4.0 contribution manifest (origin is [lon, lat]).
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${t.id}.json`);
    const contribDoc = {
      id: t.id,
      kind: 'landmark',
      name: `${t.enName} (${t.name})`,
      files: [glbRel],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [t.lon, t.lat],
      notes: t.notes,
    };
    fs.mkdirSync(path.dirname(contribPath), { recursive: true });
    fs.writeFileSync(contribPath, JSON.stringify(contribDoc, null, 2) + '\n', 'utf8');

    batchLandmarks.push({
      hero: {
        id: t.id,
        name: t.name,
        gu: t.gu,
        lat: t.lat,
        lon: t.lon,
        h: heroH,
        exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: dem.demY,
      meta: {
        id: t.id,
        r: metaR,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: glbRel,
        ry: 0,
        coll,
        yOff: t.yOff,
      },
      treeClear: [t.lat, t.lon, treeClearR, `지방 랜드마크 ${t.name}`],
      i18n: {
        [t.name]: t.enName,
        [t.gu]: t.enGu,
      },
    });

    summary.push({
      id: t.id,
      tris: stat.triangles,
      kb: +(stat.bytes / 1024).toFixed(1),
      draws: stat.drawCalls,
      spanX: +stat.spanX.toFixed(1),
      spanZ: +stat.spanZ.toFixed(1),
      minY: +stat.minY.toFixed(2),
      maxY: heroH,
      demY: dem.demY,
      yOff: t.yOff,
      r: metaR,
      collBoxes: coll.length,
    });
  }

  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/chungcheong-heritage-parks.json');
  const batchDoc = {
    batch: 'chungcheong-heritage-parks',
    testFile: 'tests/chungcheong-heritage-parks.mjs',
    landmarks: batchLandmarks,
  };
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');

  console.log('[gen-chungcheong-heritage-parks] Generated 4 Chungcheong heritage park GLBs, manifests, and batch file:');
  console.table(summary);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
