import { addGayaRidge } from './lib/gaya-ridges.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
// Procedural generator for M2 Yeongnam UNESCO heritage & scenic park landmarks:
//   1. gyeongju-yangdong-village   (경주 양동마을 관가정과 정원)
//   2. goryeong-jisan-tumuli       (고령 지산동 고분군 공원)
//   3. haman-marisan-tumuli        (함안 말이산 고분군 공원)
//   4. jinju-jinjuseong-chokseoknu (진주 진주성 촉석루와 남강공원)
//
// Run: TERRARIUM_CACHE=/tmp/terrarium_m2_yeongnam node scripts/gen-yeongnam-heritage-parks.mjs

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
  addBlob,
  addPaljakRoof,
  addMatbaeRoof,
  addStonePodium,
  addDancheongBand,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addCherryTree,
  addWillowTree,
  addStoneWall,
  addStoneLantern,
  addLotusPond,
  addFlagstoneWalkway,
  addJeongjaPavilion,
  addMemorialStele,
  addParkBench,
  addParkGate,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEM_CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_m2_yeongnam';

const round2 = v => Math.round(v * 100) / 100;

// Helper: traditional thatched-roof Korean village cottage (chogajip)
function addChogaCottage(b, {
  cx = 0, cz = 0, y = 0, halfX = 2.6, halfZ = 1.9,
  wallH = 2.15, roofH = 1.65, ry = 0, glow = true,
} = {}) {
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const xf = (lx, ly, lz) => [cx + lx * cosR + lz * sinR, y + ly, cz - lx * sinR + lz * cosR];

  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex, bk = 0) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(bk, p00, p10, p11, p01, hex);
    b.pushQuad(bk, q00, q10, q11, q01, hex);
    b.pushQuad(bk, p10, q00, q01, p11, hex);
    b.pushQuad(bk, q10, p00, p01, q11, hex);
    b.pushQuad(bk, p01, p11, q01, q11, hex);
  };

  // Stone-and-earth base foundation (gidan) + wooden toenmaru veranda strip.
  boxL(-halfX - 0.25, halfX + 0.25, -0.05, 0.34, -halfZ - 0.25, halfZ + 0.35, '#968f82');
  boxL(-halfX + 0.15, halfX - 0.15, 0.34, 0.44, halfZ - 0.05, halfZ + 0.42, PALETTE.pineMaru);

  // Warm clay-plaster walls (hyeokbyeok) + dark timber corner/bay posts.
  boxL(-halfX, halfX, 0.34, wallH, -halfZ, halfZ, '#d4c6ab');
  for (const sx of [-1, 0, 1]) {
    for (const sz of [-1, 1]) {
      const px = sx * (halfX - 0.06);
      const pz = sz * (halfZ - 0.06);
      boxL(px - 0.09, px + 0.09, 0.34, wallH + 0.05, pz - 0.09, pz + 0.09, PALETTE.walnut);
    }
  }

  // Timber header lintel + warm glowing hanji lattice windows on +Z front and ends.
  boxL(-halfX - 0.05, halfX + 0.05, wallH - 0.14, wallH + 0.04, -halfZ - 0.05, halfZ + 0.05, PALETTE.walnut);
  for (const wx of [-halfX * 0.48, halfX * 0.48]) {
    boxL(wx - 0.48, wx + 0.48, 0.72, 1.72, halfZ - 0.02, halfZ + 0.05, PALETTE.walnut);
    b.pushQuad(
      glow ? BUCKET.GLOW : 0,
      xf(wx - 0.38, 0.80, halfZ + 0.065),
      xf(wx + 0.38, 0.80, halfZ + 0.065),
      xf(wx + 0.38, 1.64, halfZ + 0.065),
      xf(wx - 0.38, 1.64, halfZ + 0.065),
      PALETTE.glowWarm
    );
  }

  // Rounded golden-straw thatched roof (choga-jibung) in 3 soft stepped courses + woven ridge cap (yongmaru).
  const ex = halfX + 0.68;
  const ez = halfZ + 0.68;
  const y0 = wallH - 0.14;
  const y1 = wallH + roofH * 0.42;
  const y2 = wallH + roofH * 0.80;
  const y3 = wallH + roofH;

  const tiers = [
    { bx: ex, bz: ez, tx: ex * 0.86, tz: ez * 0.78, ya: y0, yb: y1, hex: '#b69c66' },
    { bx: ex * 0.86, bz: ez * 0.78, tx: ex * 0.62, tz: ez * 0.42, ya: y1, yb: y2, hex: '#c5ab73' },
    { bx: ex * 0.62, bz: ez * 0.42, tx: ex * 0.38, tz: 0.24, ya: y2, yb: y3, hex: '#cfb67e' },
  ];
  for (const t of tiers) {
    const a0 = xf(-t.bx, t.ya, t.bz), a1 = xf(t.bx, t.ya, t.bz), a2 = xf(t.tx, t.yb, t.tz), a3 = xf(-t.tx, t.yb, t.tz);
    const c0 = xf(t.bx, t.ya, -t.bz), c1 = xf(-t.bx, t.ya, -t.bz), c2 = xf(-t.tx, t.yb, -t.tz), c3 = xf(t.tx, t.yb, -t.tz);
    b.pushQuad(0, a0, a1, a2, a3, t.hex);
    b.pushQuad(0, c0, c1, c2, c3, t.hex);
    b.pushQuad(0, a1, c0, c3, a2, '#a98f5a');
    b.pushQuad(0, c1, a0, a3, c2, '#a98f5a');
  }
  // Thick woven straw ridge cap (yongmaru) crowning the thatch.
  boxL(-ex * 0.42, ex * 0.42, y3 - 0.06, y3 + 0.24, -0.26, 0.26, '#9c834f');
}

// Helper: wooden hanok wing with columns, maru floor, plaster walls, lit hanji doors & railings.
function addHanokWing(b, {
  cx = 0, cz = 0, y = 0, halfX = 5.0, halfZ = 2.2,
  colH = 2.8, maruH = 0.48, openFront = false,
  withRailings = false, glow = true, doorSide = 'S',
  colHex = PALETTE.walnut, wallHex = PALETTE.plaster,
} = {}) {
  const yFloor = y + maruH;
  const yTop = yFloor + colH;

  // Stone sub-base + pine maru wooden deck.
  addBox(b, cx - halfX - 0.14, cx + halfX + 0.14, y, yFloor - 0.08, cz - halfZ - 0.14, cz + halfZ + 0.14, '#a59e92', 0);
  addBox(b, cx - halfX, cx + halfX, yFloor - 0.08, yFloor, cz - halfZ, cz + halfZ, PALETTE.pineMaru, 0);

  // Corner and bay timber columns on granite chuseok plinths.
  const nX = Math.max(2, Math.round(halfX));
  const nZ = Math.max(2, Math.round(halfZ));
  for (let ix = 0; ix <= nX; ix++) {
    const px = cx - halfX + (ix / nX) * (halfX * 2);
    for (let iz = 0; iz <= nZ; iz++) {
      if (ix > 0 && ix < nX && iz > 0 && iz < nZ) continue;
      const pz = cz - halfZ + (iz / nZ) * (halfZ * 2);
      addBox(b, px - 0.16, px + 0.16, yFloor, yFloor + 0.18, pz - 0.16, pz + 0.16, '#b5afa4', 0);
      addPillar(b, px - 0.10, px + 0.10, yFloor + 0.18, yTop, pz - 0.10, pz + 0.10, colHex, 0);
    }
  }

  // Timber lintel ring (changbang) + upper eaves beam.
  addBox(b, cx - halfX - 0.08, cx + halfX + 0.08, yTop - 0.24, yTop, cz - halfZ - 0.08, cz + halfZ + 0.08, '#5a3d2a', 0);

  // Solid interior plaster core (recessed slightly when openFront is true to reveal maru veranda).
  const frontInset = openFront ? 0.85 : 0.10;
  const wzMin = doorSide === 'N' ? cz - halfZ + frontInset : cz - halfZ + 0.10;
  const wzMax = doorSide === 'S' ? cz + halfZ - frontInset : cz + halfZ - 0.10;
  if (wzMax - wzMin > 0.35) {
    addBox(b, cx - halfX + 0.12, cx + halfX - 0.12, yFloor, yTop - 0.24, wzMin, wzMax, wallHex, 0);
  }

  // Warm lit hanji paper lattice sliding doors along the main facade.
  const nDoors = Math.max(2, Math.floor(halfX * 0.9));
  const doorZ = doorSide === 'S' ? wzMax + 0.025 : wzMin - 0.025;
  for (let i = 0; i < nDoors; i++) {
    const u = nDoors === 1 ? 0 : -0.72 + (i / (nDoors - 1)) * 1.44;
    const dx = cx + u * (halfX - 0.45);
    const dw = Math.min(0.68, (halfX * 1.3) / (nDoors * 2.1));
    addBox(b, dx - dw - 0.06, dx + dw + 0.06, yFloor + 0.22, yTop - 0.44, doorZ - 0.04, doorZ + 0.04, colHex, 0);
    if (doorSide === 'S') {
      b.pushQuad(
        glow ? BUCKET.GLOW : 0,
        [dx - dw, yFloor + 0.30, doorZ + 0.048],
        [dx + dw, yFloor + 0.30, doorZ + 0.048],
        [dx + dw, yTop - 0.52, doorZ + 0.048],
        [dx - dw, yTop - 0.52, doorZ + 0.048],
        PALETTE.glowWarm
      );
    } else {
      b.pushQuad(
        glow ? BUCKET.GLOW : 0,
        [dx + dw, yFloor + 0.30, doorZ - 0.048],
        [dx - dw, yFloor + 0.30, doorZ - 0.048],
        [dx - dw, yTop - 0.52, doorZ - 0.048],
        [dx + dw, yTop - 0.52, doorZ - 0.048],
        PALETTE.glowWarm
      );
    }
  }

  // Carved wooden veranda railings (nan-gan) on open numaru wings.
  if (withRailings) {
    const railY1 = yFloor + 0.72;
    const railY2 = yFloor + 0.38;
    const rz = doorSide === 'S' ? cz + halfZ - 0.06 : cz - halfZ + 0.06;
    addStrut(b, [cx - halfX + 0.12, railY1, rz], [cx + halfX - 0.12, railY1, rz], 0.048, '#6a462c', 0);
    addStrut(b, [cx - halfX + 0.12, railY2, rz], [cx + halfX - 0.12, railY2, rz], 0.036, '#5c3c25', 0);
    const nBal = Math.max(4, Math.floor(halfX * 2.2));
    for (let i = 1; i < nBal; i++) {
      const bx = cx - halfX + (i / nBal) * (halfX * 2);
      addStrut(b, [bx, yFloor, rz], [bx, railY1, rz], 0.028, '#6a462c', 0);
    }
  }
  return yTop;
}

// Helper: carved granite Gaya tomb monument marker stone.
function addTombMarkerStone(b, { x = 0, z = 0, y = 0, ry = 0 } = {}) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const xf = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const boxL = (lx0, lx1, ly0, ly1, lz0, lz1, hex) => {
    const p00 = xf(lx0, ly0, lz1), p10 = xf(lx1, ly0, lz1), p11 = xf(lx1, ly1, lz1), p01 = xf(lx0, ly1, lz1);
    const q00 = xf(lx1, ly0, lz0), q10 = xf(lx0, ly0, lz0), q11 = xf(lx0, ly1, lz0), q01 = xf(lx1, ly1, lz0);
    b.pushQuad(0, p00, p10, p11, p01, hex);
    b.pushQuad(0, q00, q10, q11, q01, hex);
    b.pushQuad(0, p10, q00, q01, p11, hex);
    b.pushQuad(0, q10, p00, p01, q11, hex);
    b.pushQuad(0, p01, p11, q01, q11, hex);
  };
  boxL(-0.42, 0.42, 0, 0.18, -0.26, 0.26, '#8f897e');
  boxL(-0.30, 0.30, 0.18, 1.12, -0.11, 0.11, '#b5afa4');
  boxL(-0.22, 0.22, 0.36, 0.96, 0.11, 0.14, '#43464b');
}

// ============================================================================
// 1. Gyeongju Yangdong Village: Gwangajeong Hanok Courtyard & Lotus Garden
// ============================================================================
async function buildYangdongVillage() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    waterOpts: { rough: 0.11, metal: 0.18 },
    emissive: [0.82, 0.62, 0.30],
    seed: 201,
  });

  // Sloped-terrain dressed granite & earthen village terrace plinth skirt (minY = -3.6 m).
  addTerrainPlinthSkirt(b, {
    x0: -18, x1: 18, z0: -15, z1: 15,
    topY: 0, skirtDepth: 3.6,
    topHex: '#b4ac9a', sideHex: '#7d776d', copingHex: '#a59e90',
    batter: 0.45, courses: 2, topSurface: true,
  });

  // Soft village lawn turf beds framing the lotus pond and cottage gardens.
  addBox(b, -17.4, -0.5, 0.0, 0.05, 1.8, 14.4, PALETTE.turfMid, 0);
  addBox(b, 6.2, 17.4, 0.0, 0.05, -14.2, 14.2, '#627a41', 0);
  addBox(b, -17.4, 6.2, 0.0, 0.05, -14.2, -9.8, PALETTE.turfShade, 0);

  // Gwangajeong stepped stone podium on the north-west upper terrace (cx = -3.8, cz = -4.6).
  const podTop = addStonePodium(b, {
    cx: -3.8, cz: -4.6, halfX: 8.2, halfZ: 5.6,
    y0: 0, height: 0.85, skirtDepth: 0.4,
    stairs: [
      { side: 'S', offset: -2.2, width: 2.2, steps: 4, run: 1.2 },
      { side: 'E', offset: 1.6, width: 1.8, steps: 4, run: 1.1 },
    ],
    addGlow: false,
  });

  // Packed earthen inner courtyard (madang) inside the ㅁ-shaped Gwangajeong.
  addBox(b, -10.8, 3.2, podTop, podTop + 0.05, -9.2, 0.2, '#c8beaa', 0);

  // North main Anchae residence wing (grand paljak roof).
  const anchaeTop = addHanokWing(b, {
    cx: -3.8, cz: -7.5, y: podTop, halfX: 6.4, halfZ: 1.9,
    colH: 2.85, maruH: 0.50, openFront: true, withRailings: false,
    glow: true, doorSide: 'S',
  });
  addPaljakRoof(b, {
    cx: -3.8, cz: -7.5,
    eaveX: 7.7, eaveZ: 3.15, ridgeX: 4.8,
    eaveH: anchaeTop - 0.08, ridgeH: anchaeTop + 2.45, topH: anchaeTop + 2.95,
    eaveLift: 0.52, ridgeLift: 0.24, xSegs: 4, zSegs: 2, addGlow: true,
  });

  // South-east elevated Sarangchae / Numaru pavilion wing overlooking the lotus garden.
  const sarangTop = addHanokWing(b, {
    cx: -1.6, cz: -1.2, y: podTop, halfX: 4.8, halfZ: 1.8,
    colH: 3.05, maruH: 0.72, openFront: true, withRailings: true,
    glow: true, doorSide: 'S',
  });
  addPaljakRoof(b, {
    cx: -1.6, cz: -1.2,
    eaveX: 6.1, eaveZ: 3.0, ridgeX: 3.6,
    eaveH: sarangTop - 0.08, ridgeH: sarangTop + 2.55, topH: sarangTop + 3.05,
    eaveLift: 0.56, ridgeLift: 0.26, xSegs: 4, zSegs: 2, addGlow: true,
  });

  // West connecting Haengnangchae wing completing the classic courtyard enclosure.
  const westTop = addHanokWing(b, {
    cx: -9.5, cz: -4.4, y: podTop, halfX: 1.6, halfZ: 3.8,
    colH: 2.45, maruH: 0.42, openFront: false, withRailings: false,
    glow: true, doorSide: 'S',
  });
  addMatbaeRoof(b, {
    cx: -9.5, cz: -4.4,
    ridgeHalf: 4.4, slopeHalf: 2.35,
    eaveH: westTop - 0.06, ridgeH: westTop + 1.65, topH: westTop + 2.02,
    axis: 'z', rSegs: 3, sSegs: 2, addGlow: true, addJapsang: false,
  });

  // 2 Traditional Thatched Choga Cottages in the eastern village cluster.
  addChogaCottage(b, {
    cx: 11.4, cz: -7.4, y: 0.05, halfX: 2.9, halfZ: 2.0,
    wallH: 2.15, roofH: 1.75, ry: -0.14, glow: true,
  });
  addChogaCottage(b, {
    cx: 12.0, cz: 5.4, y: 0.05, halfX: 2.7, halfZ: 1.9,
    wallH: 2.10, roofH: 1.68, ry: 0.20, glow: true,
  });

  // Stone-and-earth village doldamgil walls with wide open pedestrian entrances.
  addStoneWall(b, { x0: -17.4, z0: -14.2, x1: 17.4, z1: -14.2, y: 0, height: 1.75, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -17.4, z0: -14.2, x1: -17.4, z1: 3.2, y: 0, height: 1.65, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -17.4, z0: 14.2, x1: -4.2, z1: 14.2, y: 0, height: 1.50, thick: 0.46, style: 'hanok' });
  addStoneWall(b, { x0: 4.2, z0: 14.2, x1: 17.4, z1: 14.2, y: 0, height: 1.50, thick: 0.46, style: 'hanok' });
  addStoneWall(b, { x0: 17.4, z0: -14.2, x1: 17.4, z1: -1.5, y: 0, height: 1.55, thick: 0.46, style: 'hanok' });
  addStoneWall(b, { x0: 17.4, z0: 10.5, x1: 17.4, z1: 14.2, y: 0, height: 1.50, thick: 0.46, style: 'hanok' });

  // Village timber entry gate (sammun) flanking the south approach walkway.
  addParkGate(b, {
    x: 0.0, z: 13.8, y: 0, ry: 0, width: 5.6, height: 4.8, style: 'sammun', glow: true,
  });

  // Glossy Korean Lotus Pond (water bucket!) with stone rim, lotus pads, blossoms & pine islet.
  addLotusPond(b, {
    cx: -9.4, cz: 7.8, rx: 5.0, rz: 3.4, y: 0.04,
    shape: 'oval', withIsland: true, islandRadius: 1.35,
    withBridge: false, lotusCount: 16, seed: 202,
  });

  // Flagstone walkways connecting the south gate, Gwangajeong stairs, lotus pond, and thatched cottages.
  addFlagstoneWalkway(b, { x0: 0.0, z0: 14.4, x1: 0.0, z1: 2.2, width: 2.6, y: 0.02, seed: 203 });
  addFlagstoneWalkway(b, { x0: -6.0, z0: 2.6, x1: 8.6, z1: 2.6, width: 2.2, y: 0.02, seed: 204 });
  addFlagstoneWalkway(b, { x0: 6.4, z0: 2.6, x1: 6.4, z1: -7.4, width: 2.0, y: 0.02, seed: 205 });
  addFlagstoneWalkway(b, { x0: -2.0, z0: 8.0, x1: 6.0, z1: 8.0, width: 2.0, y: 0.02, stepping: true, seed: 206 });

  // Village UNESCO memorial stele plaza & timber resting benches.
  addBox(b, 2.2, 6.8, 0.0, 0.10, 6.2, 10.2, '#b9b3a7', 0);
  addMemorialStele(b, { x: 4.5, z: 8.2, y: 0.10, ry: -0.25, scale: 0.95, withPavilion: false, glow: true });
  addParkBench(b, { x: -2.6, z: 11.4, y: 0.05, ry: 0.22, length: 1.9, style: 'timber' });
  addParkBench(b, { x: 6.6, z: 11.2, y: 0.05, ry: -0.30, length: 1.9, style: 'timber' });

  // Scenic trees: weeping willows by lotus pond, ancient red pines behind Gwangajeong, guardian zelkova.
  addWillowTree(b, { x: -14.8, z: 10.6, y: 0.05, scale: 1.08, seed: 210, detail: 'medium' });
  addWillowTree(b, { x: -3.6, z: 11.6, y: 0.05, scale: 0.92, seed: 211, detail: 'low' });
  addKoreanPine(b, { x: -14.4, z: -11.2, y: 0.05, scale: 1.15, leanX: 0.7, leanZ: 0.4, seed: 212, detail: 'medium' });
  addKoreanPine(b, { x: 4.8, z: -11.6, y: 0.05, scale: 1.08, leanX: -0.6, leanZ: 0.5, seed: 213, detail: 'medium' });
  addKoreanPine(b, { x: 14.8, z: -11.4, y: 0.05, scale: 1.00, leanX: -0.5, leanZ: 0.4, seed: 214, detail: 'low' });
  addKoreanPine(b, { x: 15.2, z: 0.2, y: 0.05, scale: 0.96, leanX: -0.4, leanZ: -0.3, seed: 215, detail: 'low' });
  addZelkovaTree(b, { x: -14.6, z: -1.4, y: 0.05, scale: 1.02, seed: 216, detail: 'medium' });

  // Warm Korean stone lanterns illuminating the entry, courtyard approach, pond, and cottages.
  const lanterns = [
    [-2.4, 12.2], [2.4, 12.2], [-2.2, 4.2], [2.4, 4.2], [8.0, -3.2],
  ];
  for (const [lx, lz] of lanterns) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.05, scale: 0.88, glow: true, style: 'seokdeung' });
  }

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/gyeongju-yangdong-village.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'yangdong', outPath });
  return {
    id: 'gyeongju-yangdong-village',
    name: '경주 양동마을 관가정과 정원',
    enName: 'Yangdong Historic Village Gwangajeong & Garden',
    gu: '경북 경주시',
    enGu: 'Gyeongju, Gyeongbuk',
    lat: 36.00111,
    lon: 129.25333,
    halfX: 18,
    halfZ: 15,
    yOff: -0.2,
    exclusionRadius: 28,
    stats,
    coll: [
      [-12.0, 4.4, -10.2, 1.0, round2(stats.maxY)],
      [8.2, 14.6, -9.8, -5.0, 4.2],
      [9.0, 15.0, 3.2, 7.6, 4.1],
      [-14.6, -4.2, 4.2, 11.4, 1.2],
      [-17.7, 17.7, -14.6, -13.8, 2.0],
      [-17.7, -17.1, -14.2, 3.3, 1.9],
      [-17.7, -4.1, 13.8, 14.6, 1.8],
      [4.1, 17.7, 13.8, 14.6, 1.8],
    ],
    notes: 'Original procedural GLB exterior of Gyeongju Yangdong Historic Village Gwangajeong courtyard hanok and scenic garden (UNESCO Historic Villages of Korea) in Gyeongju, Gyeongbuk, generated by scripts/gen-yeongnam-heritage-parks.mjs. Stepped granite terrace with courtyard hanok wings, raised wooden numaru veranda, paljak and matbae giwa tile roofs, warm glowing hanji lattice windows, two earthen-wall thatched choga cottages, stone-and-earth doldamgil village walls with open pedestrian approaches, sammun entry gate, glossy oval lotus pond with pine islet and blossoms, weeping willows, ancient Korean red pines, zelkova tree, memorial stele plaza, timber benches, stone lanterns, and dressed-stone terrain plinth skirt measuring roughly 36 m x 30 m are estimated from public heritage descriptions (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 2. Goryeong Jisan-dong Gaya Tumuli Park (UNESCO Gaya Tumuli)
// ============================================================================
async function buildGoryeongJisanTumuli() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.80, 0.60, 0.28],
    seed: 221,
  });

  // Deep ridge embankment skirt calibrated for Jisan-dong mountain ridge slope (minY = -9.8 m).
  addTerrainPlinthSkirt(b, {
    x0: -19, x1: 19, z0: -14, z1: 14,
    topY: 0, skirtDepth: 9.8,
    topHex: '#59743a', sideHex: '#706a60', copingHex: '#8e887c',
    batter: 0.62, courses: 3, topSurface: true,
  });

  // Subtle ridge crest earth terrace under the upper tombs.
  addTaperedBox(b, -18.2, 18.2, -13.2, 1.5, -16.8, 16.8, -12.0, 0.5, 0.0, 0.45, '#526c34', true, 0);

  addGayaRidge(b, 'jisan');

  // Curved multi-segment flagstone ridge walkway weaving between the mounds.
  addFlagstoneWalkway(b, { x0: -17.6, z0: 12.2, x1: -6.4, z1: 6.2, width: 2.5, y: 0.02, seed: 227 });
  addFlagstoneWalkway(b, { x0: -6.4, z0: 6.2, x1: 1.5, z1: 4.4, width: 2.6, y: 0.02, seed: 228 });
  addFlagstoneWalkway(b, { x0: 1.5, z0: 4.4, x1: 8.6, z1: 1.6, width: 2.4, y: 0.02, seed: 229 });
  addFlagstoneWalkway(b, { x0: 8.6, z0: 1.6, x1: 17.6, z1: -0.8, width: 2.3, y: 0.02, seed: 230 });
  addFlagstoneWalkway(b, { x0: -6.4, z0: 6.2, x1: -4.2, z1: 11.4, width: 2.2, y: 0.02, seed: 231 });

  // Elevated timber viewing deck + hexagonal jeongja overlook pavilion (maxY ~ 9.1 m).
  const deckY = 1.15;
  addBox(b, -0.4, 8.6, 0.0, deckY - 0.14, 5.4, 12.6, '#8f897e', 0);
  addBox(b, -0.55, 8.75, deckY - 0.14, deckY, 5.25, 12.75, PALETTE.pineMaru, 0);
  // Timber deck perimeter railings on south & east overlook edges.
  addStrut(b, [-0.45, deckY + 0.85, 12.65], [8.65, deckY + 0.85, 12.65], 0.05, '#6d472c', 0);
  addStrut(b, [8.65, deckY + 0.85, 5.35], [8.65, deckY + 0.85, 12.65], 0.05, '#6d472c', 0);
  for (let i = 0; i <= 5; i++) {
    const rx = -0.45 + (i / 5) * 9.1;
    addStrut(b, [rx, deckY, 12.65], [rx, deckY + 0.90, 12.65], 0.04, '#5a3a24', 0);
  }
  for (let i = 0; i <= 4; i++) {
    const rz = 5.35 + (i / 4) * 7.3;
    addStrut(b, [8.65, deckY, rz], [8.65, deckY + 0.90, rz], 0.04, '#5a3a24', 0);
  }
  // West access stairs onto the viewing deck.
  for (let s = 0; s < 5; s++) {
    const f = s / 5;
    addBox(b, -1.8 + f * 1.4, -1.8 + (s + 1) * 0.28, 0.0, deckY * ((s + 1) / 5), 7.6, 10.2, s % 2 === 0 ? '#bdb7ab' : '#a8a296', 0);
  }
  addJeongjaPavilion(b, {
    x: 4.1, z: 9.0, y: deckY, radius: 3.15, sides: 6, ry: Math.PI / 6,
    podiumH: 0.65, colH: 3.05, roofH: 2.55, openBay: 3, glow: true,
  });

  // Stone tomb markers & UNESCO Daegaya memorial stele plaza.
  addBox(b, -6.6, -2.4, 0.0, 0.12, 9.6, 12.8, '#b5afa4', 0);
  addMemorialStele(b, { x: -4.5, z: 11.2, y: 0.12, ry: 0.15, scale: 1.0, withPavilion: false, glow: true });
  addTombMarkerStone(b, { x: -6.2, z: 2.2, y: 0.04, ry: 0.20 });
  addTombMarkerStone(b, { x: 6.2, z: -0.2, y: 0.04, ry: -0.35 });
  addTombMarkerStone(b, { x: -9.0, z: 10.2, y: 0.04, ry: 0.45 });

  // Park benches along the ridge trail.
  addParkBench(b, { x: -7.2, z: 8.4, y: 0.04, ry: 0.35, length: 1.9, style: 'timber' });
  addParkBench(b, { x: 11.6, z: 10.8, y: 0.04, ry: -0.25, length: 1.9, style: 'granite' });
  addParkBench(b, { x: 14.8, z: -2.6, y: 0.04, ry: 1.40, length: 1.8, style: 'timber' });

  // Hillside Korean red pines framing the royal tumuli skyline.
  const pines = [
    [-16.8, -11.2, 1.15, 0.6, 0.4, 'medium'],
    [2.6, -11.6, 1.20, -0.5, 0.5, 'medium'],
    [16.2, -10.8, 1.06, -0.7, 0.3, 'medium'],
    [-16.6, 1.0, 0.98, 0.5, -0.3, 'low'],
    [16.6, 10.4, 1.04, -0.5, -0.4, 'low'],
    [-11.8, 11.8, 0.92, 0.4, -0.3, 'low'],
  ];
  for (let i = 0; i < pines.length; i++) {
    const [px, pz, sc, lx, lz, detail] = pines[i];
    addKoreanPine(b, { x: px, z: pz, y: 0.04, scale: sc, leanX: lx, leanZ: lz, seed: 240 + i * 13, detail });
  }

  // Warm pathway trail lamps & traditional stone lanterns.
  const lamps = [
    [-14.2, 10.4, 'park'], [-6.6, 4.4, 'seokdeung'], [2.6, 3.2, 'seokdeung'],
    [9.8, 2.8, 'park'], [15.4, 0.8, 'park'], [-2.0, 12.2, 'seokdeung'],
  ];
  for (const [lx, lz, style] of lamps) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.04, scale: 0.92, glow: true, style });
  }

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/goryeong-jisan-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'jisan', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('goryeong-jisan-tumuli', outPath);
  return {
    id: 'goryeong-jisan-tumuli',
    name: '고령 지산동 고분군 공원',
    enName: 'Goryeong Jisan-dong Gaya Tumuli Park',
    gu: '경북 고령군',
    enGu: 'Goryeong, Gyeongbuk',
    lat: 35.72750,
    lon: 128.25194,
    halfX: 19,
    halfZ: 14,
    yOff: 0.025,
    exclusionRadius: 28,
    stats,
    coll: [
      [-8.2, 3.8, -9.8, 1.4, 5.9],
      [-16.6, -8.6, -9.9, -2.5, 3.87],
      [5.2, 14.4, -10.0, -1.6, 4.23],
      [-16.0, -8.8, 3.0, 9.8, 2.86],
      [9.7, 16.3, 1.9, 8.1, 2.53],
      [0.4, 7.8, 5.8, 12.2, round2(stats.maxY)],
    ],
    notes: 'Five ridge mounds. Original park-scale model generated by scripts/gen-yeongnam-heritage-parks.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons 2014-04-06_Goryeong_Jisan-dong_Tombs.jpg. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 3. Haman Marisan Gaya Tumuli Park (UNESCO Gaya Tumuli)
// ============================================================================
async function buildHamanMarisanTumuli() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.80, 0.60, 0.28],
    seed: 261,
  });

  // Sloped Aragaya ridge embankment plinth skirt (minY = -8.0 m).
  addTerrainPlinthSkirt(b, {
    x0: -19, x1: 19, z0: -13, z1: 13,
    topY: 0, skirtDepth: 8.0,
    topHex: '#5e793e', sideHex: '#736d63', copingHex: '#948e82',
    batter: 0.56, courses: 3, topSurface: true,
  });

  // Gentle stepped earthen ridge crown for the twin-and-triple Aragaya royal tombs.
  addTaperedBox(b, -18.0, 17.6, -12.0, 2.2, -16.8, 16.4, -10.8, 1.0, 0.0, 0.42, '#557036', true, 0);

  addGayaRidge(b, 'marisan');

  // Serpentine flagstone ridge promenade with generous clear walking corridor.
  addFlagstoneWalkway(b, { x0: -18.0, z0: 3.8, x1: -8.0, z1: 4.8, width: 2.7, y: 0.02, seed: 266 });
  addFlagstoneWalkway(b, { x0: -8.0, z0: 4.8, x1: 1.8, z1: 4.4, width: 2.7, y: 0.02, seed: 267 });
  addFlagstoneWalkway(b, { x0: 1.8, z0: 4.4, x1: 7.4, z1: 8.6, width: 2.6, y: 0.02, seed: 268 });
  addFlagstoneWalkway(b, { x0: 7.4, z0: 8.6, x1: 17.6, z1: 10.6, width: 2.5, y: 0.02, seed: 269 });
  addFlagstoneWalkway(b, { x0: -1.8, z0: 4.6, x1: -1.8, z1: 11.8, width: 2.4, y: 0.02, seed: 270 });

  // Octagonal heritage jeongja pavilion on raised granite overlook plaza (maxY ~ 9.2 m).
  const pavBaseY = 1.05;
  addStonePodium(b, {
    cx: -10.2, cz: 8.2, halfX: 4.2, halfZ: 3.8,
    y0: 0.0, height: pavBaseY, skirtDepth: 0.2,
    stairs: [{ side: 'E', offset: 0, width: 2.2, steps: 4, run: 1.1 }],
  });
  addJeongjaPavilion(b, {
    x: -10.2, z: 8.2, y: pavBaseY, radius: 3.1, sides: 8, ry: Math.PI / 8,
    podiumH: 0.65, colH: 3.15, roofH: 2.65, openBay: 0, glow: true,
  });

  // Low stone park boundary walls with generous open gateways.
  addStoneWall(b, { x0: -18.4, z0: 12.2, x1: -4.8, z1: 12.2, y: 0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: 3.6, z0: 12.2, x1: 14.2, z1: 12.2, y: 0, height: 1.05, thick: 0.44, style: 'terrace' });
  addStoneWall(b, { x0: -18.4, z0: -12.2, x1: -18.4, z1: 1.2, y: 0, height: 1.15, thick: 0.46, style: 'terrace' });
  addStoneWall(b, { x0: 18.4, z0: -12.2, x1: 18.4, z1: 1.8, y: 0, height: 1.15, thick: 0.46, style: 'terrace' });

  // Aragaya heritage memorial stele plaza, tomb marker stones & cedar/granite park benches.
  addBox(b, -0.4, 4.2, 0.0, 0.12, 7.6, 11.2, '#b9b3a7', 0);
  addMemorialStele(b, { x: 1.9, z: 9.4, y: 0.12, ry: -0.18, scale: 1.0, withPavilion: false, glow: true });
  addTombMarkerStone(b, { x: -5.4, z: 2.4, y: 0.04, ry: 0.12 });
  addTombMarkerStone(b, { x: 5.4, z: 2.2, y: 0.04, ry: -0.20 });

  addParkBench(b, { x: -4.2, z: 7.4, y: 0.04, ry: 0.25, length: 1.9, style: 'timber' });
  addParkBench(b, { x: 6.2, z: 5.2, y: 0.04, ry: -0.50, length: 1.9, style: 'granite' });
  addParkBench(b, { x: 10.6, z: 10.8, y: 0.04, ry: 0.12, length: 1.8, style: 'timber' });

  // Lush spring cherry blossom grove & northern Korean red pines.
  addCherryTree(b, { x: -16.4, z: 8.6, y: 0.04, scale: 1.08, seed: 280, blossomTint: 'pink', detail: 'medium' });
  addCherryTree(b, { x: -4.2, z: 10.2, y: 0.04, scale: 0.96, seed: 281, blossomTint: 'white', detail: 'medium' });
  addCherryTree(b, { x: 6.4, z: 10.8, y: 0.04, scale: 1.04, seed: 282, blossomTint: 'pink', detail: 'medium' });
  addCherryTree(b, { x: 16.4, z: 0.8, y: 0.04, scale: 0.94, seed: 283, blossomTint: 'pink', detail: 'low' });

  addKoreanPine(b, { x: -16.4, z: -9.8, y: 0.04, scale: 1.12, leanX: 0.6, leanZ: 0.4, seed: 285, detail: 'medium' });
  addKoreanPine(b, { x: -5.8, z: -10.6, y: 0.04, scale: 1.08, leanX: 0.3, leanZ: 0.5, seed: 286, detail: 'medium' });
  addKoreanPine(b, { x: 4.8, z: -10.4, y: 0.04, scale: 1.05, leanX: -0.5, leanZ: 0.4, seed: 287, detail: 'low' });
  addKoreanPine(b, { x: 15.8, z: -9.4, y: 0.04, scale: 1.10, leanX: -0.6, leanZ: 0.3, seed: 288, detail: 'medium' });

  // Warm trail stone lanterns along the serpentine promenade.
  const lanterns = [
    [-15.2, 5.2, 'park'], [-5.6, 3.6, 'seokdeung'], [2.4, 3.4, 'seokdeung'],
    [7.2, 6.8, 'park'], [13.8, 10.4, 'park'],
  ];
  for (const [lx, lz, style] of lanterns) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.04, scale: 0.90, glow: true, style });
  }

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/haman-marisan-tumuli.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'marisan', outPath, millimetres: true });
  stats.bytes = markHeritageGlb('haman-marisan-tumuli', outPath);
  return {
    id: 'haman-marisan-tumuli',
    name: '함안 말이산 고분군 공원',
    enName: 'Haman Marisan Gaya Tumuli Park',
    gu: '경남 함안군',
    enGu: 'Haman, Gyeongnam',
    lat: 35.26790,
    lon: 128.40812,
    halfX: 19,
    halfZ: 13,
    yOff: 0.025,
    exclusionRadius: 28,
    stats,
    coll: [
      [-15.6, -5.6, -8.2, 1.0, 4.02],
      [-6.3, 5.1, -9.2, 1.2, 5.15],
      [4.8, 14.0, -7.8, 1.0, 3.78],
      [10.0, 16.8, 2.4, 8.8, 2.49],
      [-14.4, -6.0, 4.4, 12.0, round2(stats.maxY)],
      [-18.6, -4.7, 11.9, 12.5, 1.3],
      [3.5, 14.3, 11.9, 12.5, 1.3],
    ],
    notes: 'Interlocking ridge and a southern mound. Original park-scale model generated by scripts/gen-yeongnam-heritage-parks.mjs and scripts/lib/gaya-ridges.mjs. Relief informed by Wikimedia Commons Hamangun-County_43_(16808307419).jpg. No photo pixels used. Layout, dimensions, landscaping, visitor structures and path lighting are estimates (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// 4. Jinju Jinjuseong Chokseoknu Pavilion & Namgang Cliff Park
// ============================================================================
async function buildJinjuChokseoknu() {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.05 },
    emissive: [0.84, 0.64, 0.30],
    seed: 301,
  });

  // Upper fortress cliff promenade terrace with deep granite cliff embankment skirt (minY = -5.5 m).
  addTerrainPlinthSkirt(b, {
    x0: -17.6, x1: 17.6, z0: -14.4, z1: 4.8,
    topY: 0, skirtDepth: 5.5,
    topHex: '#bab3a5', sideHex: '#7d776d', copingHex: '#a9a296',
    batter: 0.65, courses: 3, topSurface: true,
  });

  // Sculpted granite Namgang cliffside rocky shelf & craggy boulders below the fortress wall.
  addTaperedBox(b, -18.0, 18.0, 4.8, 14.2, -16.8, 16.8, 4.8, 11.8, -5.5, -2.4, '#6d685f', true, 0);
  const cliffRocks = [
    [-12.5, -2.0, 7.6, 4.6, 2.2, 3.2, 302],
    [-6.2, -1.8, 8.2, 4.2, 2.4, 3.4, 303],
    [8.8, -2.1, 7.8, 4.5, 2.3, 3.2, 304],
    [14.2, -2.4, 8.6, 3.6, 2.0, 3.0, 305],
    [-1.4, -2.3, 6.6, 3.8, 2.1, 2.6, 306],
  ];
  for (const [rx, ry, rz, sx, sy, sz, seed] of cliffRocks) {
    addBlob(b, {
      x: rx, y: ry, z: rz, rx: sx, ry: sy, rz: sz,
      shadeHex: '#5f5a52', midHex: '#7e786e', sunHex: '#9e978b',
      jit: 0.16, sub: 1, flattenBottom: 0.90, skyBias: 0.18, seed,
    });
  }

  // Sculptural Uiam (의암) River Rock Outcrop jutting out below Chokseoknu.
  addTaperedBox(b, -0.8, 5.2, 9.2, 14.0, 0.1, 4.3, 9.8, 13.0, -5.4, -0.35, '#7c766c', true, 0);
  addBlob(b, {
    x: 2.2, y: -1.1, z: 11.4, rx: 3.1, ry: 1.55, rz: 2.3,
    shadeHex: '#635e56', midHex: '#888277', sunHex: '#aba498',
    jit: 0.14, sub: 1, flattenBottom: 0.85, skyBias: 0.20, seed: 309,
  });
  // Flat memorial shelf + carved granite inscription marker on Uiam rock.
  addBox(b, 0.9, 3.5, -0.45, 0.28, 10.6, 12.2, '#a39d91', 0);
  addBox(b, 1.8, 2.6, 0.28, 0.88, 11.1, 11.6, '#56534e', 0);

  // Cliffside Jinjuseong fortress ramparts & battlements (yeojang) flanking Chokseoknu.
  addStoneWall(b, { x0: -17.5, z0: 4.2, x1: -7.6, z1: 4.2, y: 0, height: 2.45, thick: 0.95, style: 'fortress', skirtDepth: 2.0 });
  addStoneWall(b, { x0: 7.6, z0: 4.2, x1: 17.5, z1: 4.2, y: 0, height: 2.45, thick: 0.95, style: 'fortress', skirtDepth: 2.0 });
  addStoneWall(b, { x0: -17.5, z0: -14.0, x1: -17.5, z1: 4.2, y: 0, height: 2.25, thick: 0.85, style: 'fortress', skirtDepth: 1.5 });
  addStoneWall(b, { x0: 17.5, z0: -14.0, x1: 17.5, z1: 4.2, y: 0, height: 2.25, thick: 0.85, style: 'fortress', skirtDepth: 1.5 });

  // Cliffside stone stair flight descending from east bastion toward the Uiam overlook.
  for (let s = 0; s < 8; s++) {
    const sy = -s * 0.34;
    addBox(b, 7.6, 9.6, sy - 1.2, sy, 4.6 + s * 0.65, 5.3 + s * 0.65, s % 2 === 0 ? '#a8a296' : '#969085', 0);
  }

  // Grand 5x4-Bay Elevated Chokseoknu Pavilion (cx = 0, cz = -1.6) perched on the cliff rim.
  const pavCx = 0.0;
  const pavCz = -1.6;
  const podHalfX = 7.6;
  const podHalfZ = 5.4;
  const podTop = addStonePodium(b, {
    cx: pavCx, cz: pavCz, halfX: podHalfX, halfZ: podHalfZ,
    y0: 0, height: 1.45, skirtDepth: 2.6,
    stairs: [
      { side: 'N', offset: 0, width: 3.4, steps: 6, run: 1.8 },
      { side: 'W', offset: -0.6, width: 2.2, steps: 6, run: 1.6 },
    ],
    addGlow: false,
  });

  // Tall granite drum-plinths (jangchuseok) elevating Chokseoknu's grand wooden numaru deck.
  const deckY = podTop + 1.55; // 3.00 m
  const bayHalfX = 6.75;
  const bayHalfZ = 4.60;
  const colXs = [-bayHalfX, -bayHalfX * 0.6, -bayHalfX * 0.2, bayHalfX * 0.2, bayHalfX * 0.6, bayHalfX]; // 5 bays (6 cols)
  const colZs = [-bayHalfZ, -bayHalfZ * 0.5, 0, bayHalfZ * 0.5, bayHalfZ]; // 4 bays (5 cols)

  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isEdge = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      const isInnerCore = (ix === 1 || ix === 4) && (iz === 1 || iz === 3);
      if (!isEdge && !isInnerCore) continue;
      const px = pavCx + colXs[ix];
      const pz = pavCz + colZs[iz];
      // Tall granite base pier (jangchuseok).
      addPolyFrustum(b, {
        cx: px, cz: pz, y0: podTop, y1: deckY - 0.16,
        r0: 0.34, r1: 0.28, sides: 8, hex: '#b6b0a4', altHex: '#a59f93',
      });
      // Crimson-brown entasis timber column rising to eaves (y = 3.0..6.75).
      addEntasisPillar(b, px, pz, deckY, deckY + 3.75, 0.22, 0.24, 0.19, '#8b3224', 8);
    }
  }

  // Timber deck beams + lofty pine maru floor deck + wooden entry stair from podium to numaru.
  addBox(b, pavCx - bayHalfX - 0.45, pavCx + bayHalfX + 0.45, deckY - 0.26, deckY - 0.06, pavCz - bayHalfZ - 0.45, pavCz + bayHalfZ + 0.45, '#593b27', 0);
  addBox(b, pavCx - bayHalfX - 0.35, pavCx + bayHalfX + 0.35, deckY - 0.06, deckY + 0.08, pavCz - bayHalfZ - 0.35, pavCz + bayHalfZ + 0.35, PALETTE.pineMaru, 0);
  for (let s = 0; s < 5; s++) {
    const sy = podTop + ((s + 1) / 5) * (deckY - podTop);
    addBox(b, pavCx - 1.35, pavCx + 1.35, podTop, sy, pavCz - bayHalfZ - 0.95 + s * 0.20, pavCz - bayHalfZ - 0.75 + s * 0.20, PALETTE.pineMaru, 0);
  }

  // Carved wooden perimeter balustrade (gyejanan-gan) around the open pavilion floor.
  const railTop = deckY + 0.86;
  const railMid = deckY + 0.44;
  // South, East, West full railings + North split railings flanking the center entry stair.
  const railSegs = [
    [[-bayHalfX, bayHalfZ], [bayHalfX, bayHalfZ]],
    [[bayHalfX, -bayHalfZ], [bayHalfX, bayHalfZ]],
    [[-bayHalfX, -bayHalfZ], [-bayHalfX, bayHalfZ]],
    [[-bayHalfX, -bayHalfZ], [-1.5, -bayHalfZ]],
    [[1.5, -bayHalfZ], [bayHalfX, -bayHalfZ]],
  ];
  for (const [[x0, z0], [x1, z1]] of railSegs) {
    addStrut(b, [pavCx + x0, railTop, pavCz + z0], [pavCx + x1, railTop, pavCz + z1], 0.06, '#7a4429', 0);
    addStrut(b, [pavCx + x0, railMid, pavCz + z0], [pavCx + x1, railMid, pavCz + z1], 0.045, '#683a23', 0);
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nBal = Math.max(3, Math.floor(segLen / 0.85));
    for (let k = 1; k < nBal; k++) {
      const t = k / nBal;
      const bx = pavCx + x0 + (x1 - x0) * t;
      const bz = pavCz + z0 + (z1 - z0) * t;
      addStrut(b, [bx, deckY + 0.06, bz], [bx, railTop, bz], 0.032, '#734229', 0);
    }
  }

  // Interior coffered ceiling timber crossbeams + 3 glowing traditional palace lanterns.
  const colTop = deckY + 3.75; // 6.75 m
  addBox(b, pavCx - bayHalfX, pavCx + bayHalfX, colTop - 0.16, colTop + 0.06, pavCz - bayHalfZ, pavCz + bayHalfZ, '#523422', 0);
  for (const lx of [-3.6, 0.0, 3.6]) {
    addStrut(b, [pavCx + lx, colTop, pavCz], [pavCx + lx, colTop - 0.65, pavCz], 0.035, '#3b2619', 0);
    addPolyFrustum(b, { cx: pavCx + lx, cz: pavCz, y0: colTop - 1.25, y1: colTop - 0.65, r0: 0.34, r1: 0.28, sides: 6, hex: '#fce4a2', bucket: BUCKET.GLOW });
    addPolyFrustum(b, { cx: pavCx + lx, cz: pavCz, y0: colTop - 0.65, y1: colTop - 0.52, r0: 0.38, r1: 0.20, sides: 6, hex: '#4a3120', capTop: false });
  }

  // Rich multi-tier dancheong eaves frieze + Chokseoknu signboard plaques (south & north).
  const danTop = addDancheongBand(b, {
    cx: pavCx, cz: pavCz, halfX: bayHalfX + 0.05, halfZ: bayHalfZ + 0.05,
    y0: colTop - 0.05, height: 0.96, dapoCountX: 11, dapoCountZ: 7,
    plaque: { side: 'S', width: 2.4, height: 0.86, y0: colTop - 0.30, lit: true },
  });
  // Matching north-facing plaza signboard plaque.
  addBox(b, pavCx - 1.2, pavCx + 1.2, colTop - 0.30, colTop + 0.56, pavCz - bayHalfZ - 0.44, pavCz - bayHalfZ - 0.30, '#23201d', 0);
  b.pushQuad(
    BUCKET.GLOW,
    [pavCx + 1.10, colTop - 0.22, pavCz - bayHalfZ - 0.45],
    [pavCx - 1.10, colTop - 0.22, pavCz - bayHalfZ - 0.45],
    [pavCx - 1.10, colTop + 0.48, pavCz - bayHalfZ - 0.45],
    [pavCx + 1.10, colTop + 0.48, pavCz - bayHalfZ - 0.45],
    '#f7e0a0'
  );

  // Grand sweeping Chokseoknu paljak-jibung giwa roof (maxY ~ 12.5 m).
  addPaljakRoof(b, {
    cx: pavCx, cz: pavCz,
    eaveX: bayHalfX + 2.55, eaveZ: bayHalfZ + 2.45, ridgeX: bayHalfX * 0.78,
    eaveH: danTop - 0.06, ridgeH: danTop + 3.85, topH: danTop + 4.75,
    eaveLift: 0.76, ridgeLift: 0.32, xSegs: 6, zSegs: 3, addGlow: true,
  });

  // Broad granite promenade plaza walkways on the north fortress side.
  addFlagstoneWalkway(b, { x0: 0.0, z0: -14.2, x1: 0.0, z1: -8.6, width: 3.6, y: 0.02, seed: 311 });
  addFlagstoneWalkway(b, { x0: -14.6, z0: -11.4, x1: 14.6, z1: -11.4, width: 2.6, y: 0.02, seed: 312 });
  addFlagstoneWalkway(b, { x0: -12.2, z0: -11.4, x1: -12.2, z1: -2.2, width: 2.2, y: 0.02, seed: 313 });
  addFlagstoneWalkway(b, { x0: 11.4, z0: -11.4, x1: 11.4, z1: 3.0, width: 2.2, y: 0.02, seed: 314 });

  // Protective memorial stele bigak pavilion on the northwest fortress plaza.
  addMemorialStele(b, { x: -12.6, z: -7.8, y: 0.02, ry: 0.32, scale: 0.92, withPavilion: true, glow: true });

  // Granite & cedar benches along the fortress promenade.
  addParkBench(b, { x: -5.4, z: -13.2, y: 0.02, ry: 0, length: 2.0, style: 'granite' });
  addParkBench(b, { x: 5.4, z: -13.2, y: 0.02, ry: 0, length: 2.0, style: 'granite' });
  addParkBench(b, { x: 14.4, z: -6.2, y: 0.02, ry: -Math.PI / 2, length: 1.9, style: 'timber' });

  // Scenic riverside weeping willows & ancient Korean red pines.
  addWillowTree(b, { x: -14.0, z: 1.4, y: 0.02, scale: 1.05, seed: 320, detail: 'medium' });
  addWillowTree(b, { x: 14.2, z: 1.6, y: 0.02, scale: 1.02, seed: 321, detail: 'medium' });
  addKoreanPine(b, { x: 13.8, z: -9.8, y: 0.02, scale: 1.12, leanX: -0.6, leanZ: 0.4, seed: 322, detail: 'medium' });
  addKoreanPine(b, { x: -14.8, z: -12.6, y: 0.02, scale: 1.04, leanX: 0.5, leanZ: 0.4, seed: 323, detail: 'low' });
  addKoreanPine(b, { x: 8.6, z: -12.6, y: 0.02, scale: 0.96, leanX: -0.4, leanZ: 0.3, seed: 324, detail: 'low' });

  // Warm Korean stone lanterns flanking the Chokseoknu north stairs and fortress promenade.
  const lanterns = [
    [-2.8, -9.0], [2.8, -9.0], [-9.2, -10.0], [9.2, -10.0], [-9.6, 2.2], [9.6, 2.2],
  ];
  for (const [lx, lz] of lanterns) {
    addStoneLantern(b, { x: lx, z: lz, y: 0.02, scale: 0.92, glow: true, style: 'seokdeung' });
  }

  const outPath = path.join(REPO_ROOT, 'public/models/heroes/jinju-jinjuseong-chokseoknu.glb');
  const stats = await exportHeritageGlb(b, { prefix: 'chokseoknu', outPath });
  return {
    id: 'jinju-jinjuseong-chokseoknu',
    name: '진주 진주성 촉석루와 남강공원',
    enName: 'Jinju Jinjuseong Chokseoknu & Namgang Park',
    gu: '경남 진주시',
    enGu: 'Jinju, Gyeongnam',
    lat: 35.18944,
    lon: 128.08181,
    halfX: 18,
    halfZ: 15,
    yOff: -0.25,
    exclusionRadius: 28,
    stats,
    coll: [
      [-7.8, 7.8, -7.2, 4.0, round2(stats.maxY)],
      [-17.8, -7.6, 3.6, 4.8, 2.6],
      [7.6, 17.8, 3.6, 4.8, 2.6],
      [-18.0, -17.0, -14.2, 4.4, 2.4],
      [17.0, 18.0, -14.2, 4.4, 2.4],
      [-14.5, -10.7, -9.7, -5.9, 4.4],
      [-1.0, 5.4, 9.0, 14.0, 1.5],
    ],
    notes: 'Original procedural GLB exterior of Jinju Jinjuseong Chokseoknu Pavilion and Namgang Cliff Park (Historic Site No. 118) in Jinju, Gyeongnam, generated by scripts/gen-yeongnam-heritage-parks.mjs. Grand 5x4-bay elevated Chokseoknu pavilion with granite podium, tall jangchuseok drum-plinths, crimson-brown entasis columns, carved wooden balustrades, multi-tier dancheong eaves frieze with north and south signboard plaques, sweeping paljak giwa tile roof, warm hanging interior lanterns, cliffside Jinjuseong fortress ramparts and battlements, sculptural Uiam river rock outcrop and cliff boulders, granite promenade plaza, protective stele bigak pavilion, weeping willows, ancient Korean red pines, stone lanterns, and deep cliffside terrain plinth skirt measuring roughly 36 m x 30 m are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
  };
}

// ============================================================================
// Main: Build GLBs, 5-Point DEM Grounding, Contribution Manifests & Batch JSON
// ============================================================================
async function main() {
  const results = [
    await buildYangdongVillage(),
    await buildGoryeongJisanTumuli(),
    await buildHamanMarisanTumuli(),
    await buildJinjuChokseoknu(),
  ];

  // Sample 5 DEM points per site (center + 4 park footprint corners) via isolated TERRARIUM_CACHE.
  const demPts = [];
  for (const r of results) {
    const [cx, cz] = latLonToXZ(r.lat, r.lon, REPO_ROOT);
    demPts.push(
      [cx, cz],
      [cx - r.halfX, cz - r.halfZ],
      [cx + r.halfX, cz - r.halfZ],
      [cx - r.halfX, cz + r.halfZ],
      [cx + r.halfX, cz + r.halfZ]
    );
  }
  const demVals = sampleDemPoints(demPts, DEM_CACHE_DIR);

  const batchLandmarks = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const slice = demVals.slice(i * 5, i * 5 + 5);
    const centerDemY = round2(slice[0]);
    const corners = slice.slice(1);
    const cornerDrop = round2(slice[0] - Math.min(...corners));
    const cornerRise = round2(Math.max(...corners) - slice[0]);

    const h = round2(r.stats.maxY);
    const halfDiag = Math.hypot(r.stats.spanX, r.stats.spanZ) / 2;
    const metaR = Math.ceil(halfDiag) + 2;
    const treeClearR = Math.ceil(halfDiag + 3);

    // Write contributions/assets/<id>.json (origin is [lon, lat] longitude FIRST!)
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${r.id}.json`);
    const contribDoc = {
      id: r.id,
      kind: 'landmark',
      name: `${r.enName} (${r.name})`,
      files: [`models/heroes/${r.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [r.lon, r.lat],
      notes: r.notes,
    };
    fs.mkdirSync(path.dirname(contribPath), { recursive: true });
    fs.writeFileSync(contribPath, JSON.stringify(contribDoc, null, 2) + '\n', 'utf8');

    batchLandmarks.push({
      hero: {
        id: r.id,
        name: r.name,
        gu: r.gu,
        lat: r.lat,
        lon: r.lon,
        h,
        exclusionRadius: r.exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: centerDemY,
      meta: {
        id: r.id,
        r: metaR,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${r.id}.glb`,
        ry: 0,
        coll: r.coll,
        yOff: r.yOff,
      },
      treeClear: [r.lat, r.lon, treeClearR, `지방 랜드마크 ${r.name}`],
      i18n: {
        [r.name]: r.enName,
        [r.gu]: r.enGu,
      },
    });

    console.log(
      `[M2] ${r.id}: tris=${r.stats.triangles}, bytes=${r.stats.bytes}, draws=${r.stats.drawCalls}, `
      + `minY=${round2(r.stats.minY)}, maxY=${h}, span=${round2(r.stats.spanX)}x${round2(r.stats.spanZ)}m, `
      + `demY=${centerDemY}m (drop=${cornerDrop}m, rise=${cornerRise}m), yOff=${r.yOff}, r=${metaR}, treeClear=${treeClearR}m`
    );
  }

  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/yeongnam-heritage-parks.json');
  const batchDoc = {
    batch: 'yeongnam-heritage-parks',
    testFile: 'tests/yeongnam-heritage-parks.mjs',
    landmarks: batchLandmarks,
  };
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[M2] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

if (process.argv.includes('--tumuli-only')) {
  for (const build of [buildGoryeongJisanTumuli,buildHamanMarisanTumuli]) console.log((await build()).stats);
} else main().catch(err => {
  console.error(err);
  process.exit(1);
});
